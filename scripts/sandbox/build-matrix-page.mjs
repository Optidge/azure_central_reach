#!/usr/bin/env node
// Builds the "UCA Sandbox Matrix" HTML page from the markdown matrix.
//
//   node scripts/sandbox/build-matrix-page.mjs            -> writes the HTML page
//   node scripts/sandbox/build-matrix-page.mjs --report   -> also prints counts and unplaced rows
//
// Input : docs/workstreams/architecture-update/sandbox-test-matrix.md
// Output: docs/workstreams/architecture-update/uca-sandbox-matrix-detailed-2026-12-14.html
// (the simplified uca-sandbox-matrix.html is built by build-matrix-v2-pages.mjs; this script never overwrites it)
//
// Re-run after any change to the markdown; the page is always rebuilt in full.
// Read-only toward the matrix: this script never writes the markdown.

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..");
const DIR = path.join(REPO, "docs", "workstreams", "architecture-update");
const MATRIX = path.join(DIR, "sandbox-test-matrix.md");
const OUT = path.join(DIR, "uca-sandbox-matrix-detailed-2026-12-14.html");
const REPORT = process.argv.includes("--report");

// ---------------------------------------------------------------- parse markdown

function splitRow(line) {
  let s = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  const out = [];
  let cur = "";
  for (let i = 0; i < s.length; i++) {
    if (s[i] === "\\" && s[i + 1] === "|") { cur += "|"; i++; }
    else if (s[i] === "|") { out.push(cur.trim()); cur = ""; }
    else cur += s[i];
  }
  out.push(cur.trim());
  return out;
}

function parseTables(lines) {
  const tables = [];
  let h2 = "", h3 = "";
  for (let i = 0; i < lines.length; i++) {
    if (/^## /.test(lines[i])) { h2 = lines[i].replace(/^##\s+/, ""); h3 = ""; }
    else if (/^### /.test(lines[i])) h3 = lines[i].replace(/^###\s+/, "");
    if (/^\|[-| :]+\|$/.test(lines[i]) && i > 0 && lines[i - 1].startsWith("|")) {
      const header = splitRow(lines[i - 1]);
      const rows = [];
      let j = i + 1;
      while (j < lines.length && lines[j].startsWith("|")) {
        const cells = splitRow(lines[j]);
        while (cells.length < header.length) cells.push("");
        rows.push({ cells, line: j + 1 });
        j++;
      }
      tables.push({ header, rows, h2, h3, line: i + 1 });
      i = j - 1;
    }
  }
  return tables;
}

// ---------------------------------------------------------------- text helpers

const unstrike = (t) => t.replace(/~~[\s\S]*?~~/g, " ");
const plain = (t) => t.replace(/[*`]/g, "").replace(/~~/g, "").replace(/\s+/g, " ").trim();
const esc = (t) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function md(t) {
  if (!t) return "";
  const codes = [];
  let s = esc(t).replace(/`([^`]+)`/g, (_, c) => { codes.push(c); return `\u0000${codes.length - 1}\u0000`; });
  s = s.replace(/~~([\s\S]+?)~~/g, "<s>$1</s>").replace(/\*\*([\s\S]+?)\*\*/g, "<strong>$1</strong>");
  return s.replace(/\u0000(\d+)\u0000/g, (_, n) => `<code>${codes[Number(n)]}</code>`);
}

// ID tokens: "BR3, BR14 (duplicate signals)" -> [BR3, BR14]; "Q8-4b-U ~~(X)~~" -> [Q8-4b-U]
function idTokens(raw) {
  const t = unstrike(raw).replace(/\([^)]*\)/g, " ").replace(/[*`]/g, " ");
  return (t.match(/[A-Za-z][A-Za-z0-9]*(?:-[A-Za-z0-9]+)*/g) || []).filter((x) => /\d/.test(x) || x.includes("-"));
}

// ---------------------------------------------------------------- table kinds

function tableKind(t) {
  const h0 = t.header[0];
  const h = t.header.join("|");
  if (h0 === "Round" || h0 === "Record" || h0 === "Object" || h0 === "Case property" || h0 === "Set" || h0 === "Old") return "reference";
  if (h0 === "Row family" || h === "Row|Record(s) now|Stage" || h === "Row|Now") return "overlay";
  if (h0 === "Rule") return "offline";
  if (h0 === "Extra record or step") return "extra";
  if (h0 === "Excluded property") return "decoy";
  return "row";
}

const col = (t, names) => t.header.findIndex((x) => names.some((n) => (n instanceof RegExp ? n.test(x) : x === n)));

// ---------------------------------------------------------------- build rows

const SECTION_ENTITY = [
  [/^Case → CR client/, "case"],
  [/^BCBA → CR employee/, "bcba"],
  [/^BT\/RBT → CR employee/, "bt"],
];

function normaliseRow(t, r, ordinalState) {
  const c = r.cells;
  const g = (names) => { const i = col(t, names); return i >= 0 ? c[i] : ""; };
  const kind = tableKind(t);
  const out = {
    section: t.h3 || t.h2, h2: t.h2, line: r.line, tableKind: kind,
    idRaw: c[0], req: "", record: "", step: "", expected: "", path: "", method: "", result: "", prio: "",
  };
  if (kind === "offline") {
    ordinalState.offline = (ordinalState.offline || 0) + 1;
    out.idRaw = "OFFLINE-" + String(ordinalState.offline).padStart(2, "0");
    out.req = c[0];
    out.expected = `Why not live: ${c[1]} Offline test: ${c[2]}`;
    out.step = "Offline test";
    out.explicitType = "UNIT-ONLY";
  } else if (kind === "extra") {
    ordinalState.extra = (ordinalState.extra || 0) + 1;
    out.idRaw = "EXTRA-" + String(ordinalState.extra).padStart(2, "0");
    out.record = c[0];
    out.req = c[1];
    out.step = "Extra record or step";
  } else if (kind === "decoy") {
    ordinalState.decoy = (ordinalState.decoy || 0) + 1;
    out.idRaw = "DECOY-" + String(ordinalState.decoy).padStart(2, "0");
    out.req = `${c[0]} (${c[1]})`;
    out.expected = c[2];
    out.step = "After the create (decoy values)";
  } else {
    const isField = t.header.includes("HubSpot property");
    if (isField) {
      out.req = c[1];
      const vals = [];
      [["R1 (NY)", 2], ["R2 (CO)", 3], ["R3 (NJ)", 4], ["U1", 5]].forEach(([n, i]) => { if (c[i] && c[i] !== "—") vals.push(`${n}: ${c[i]}`); });
      out.record = vals.join("  ·  ");
      out.step = "R1 / R2 / R3 create, then R1-U1";
      out.expected = c[6];
      out.method = c[7];
      out.result = c[8];
    } else {
      out.req = g(["Proves", "What is tested", "What changes", "Requirement it proves"]);
      const rec = [g(["Record"]), g(["Entity / record"]), g(["Entity"])].filter(Boolean);
      const st = g(["State"]);
      out.record = [...rec, st && rec.length ? `state: ${st}` : st].filter(Boolean).join(" · ");
      out.step = g(["Step", "Stage", "Round and step", "Round", "Rides with"]);
      out.expected = g(["Expected"]);
      out.path = g(["Path"]);
      out.method = g(["Check"]);
      out.result = g(["Result"]);
      out.prio = g(["P"]);
    }
  }
  return out;
}

// ---------------------------------------------------------------- classification

const ENT_RE = {
  case: /\bCase\b|\bCases\b|\bclient\b|Guardian/i,
  bcba: /\bBCBA/,
  bt: /BT\/RBT|\bRBT\b|\bBT\b/,
};
const NAME = { case: "Case", bcba: "BCBA", bt: "BT/RBT", shared: "Shared / cutover", unplaced: "Unplaced" };

function mentions(text) {
  const t = unstrike(text);
  return Object.keys(ENT_RE).filter((k) => ENT_RE[k].test(t));
}

// ID-driven placement (checked first). Returns an entity key or null.
function entityByIdPrefix(id) {
  if (/^(WALK|ST-|CL\d|C\d|CASE|DIS-COLD|BR19|MCD|LOOP-C|UNF-C|RP-|FUT-|NJB-C|SDI-C|INS-C)/.test(id)) return "case";
  if (/^(BL\d|B\d|BCBA|INA-B|LOOP-B|UNF-B|MAN-B|DUPWD-B|NYW-B|COW-B|NJW-B|NJB-B|PH-|INS-B|SDI-B)/.test(id)) return "bcba";
  if (/^(TL|T\d|BT-|INA-T|LOOP-T|UNF-T|DOB-T|MC-T|DUPWD-T|NYW-T|COW-T|NJW-T|NJB-T|FLOW-T|INS-T|SDI-T)/.test(id)) return "bt";
  // trailing -T / -B / -C names the record type (U2-3b-T, FLOW-B, DOB-U-B, Q8-4b-C)
  if (/-T\d?[a-z]?$/.test(id)) return "bt";
  if (/-B\d?[a-z]?$/.test(id)) return "bcba";
  if (/-C\d?[a-z]?$/.test(id)) return "case";
  return null;
}

// Strongly shared families: set-up, gates, cutover, environment.
const SHARED_ID = /^(SU-|G-|G\d|G0|FZ|WH-|CUT|EXTID|CRED|S\d|SG-|GS|GC|CAT|MIR)/;

// Record tokens in the 12/14 rows name the entity by suffix: NYW-T (BT/RBT), COW-B (BCBA), NJB-C (Case).
function tokenEnts(text) {
  const t = unstrike(text);
  const out = [];
  if (/\b[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*-T\d?[a-z]?\b/.test(t)) out.push("bt");
  if (/\b[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*-B\d?[a-z]?\b/.test(t)) out.push("bcba");
  return out;
}

// Rows whose section, ID and text carry no entity signal, placed by hand from reading the row.
// Everything not listed here and not placed by the rules above stays "Unplaced".
const MANUAL = {
  BR9: ["shared", "rule for every entity"], BR13: ["shared", "rule for every entity"], BR14: ["shared", "rule for every entity"],
  BR15: ["shared", "rule for every entity"], BR20: ["shared", "rule for every entity"], BR21: ["shared", "rule for every entity"],
  "DECOY-07": ["bcba", "BCBA properties named in the row"],
  "EXTRA-07": ["shared", "decoys on every entity"], "EXTRA-13": ["shared", "note line, no single entity"],
  "EXTRA-19": ["case", "Case record named in the row"], "EXTRA-21": ["case", "Case records named in the row"],
  "EXTRA-22": ["shared", "skip records of all three entities"],
  "R2-16": ["shared", "any create (label retry)"], "WD-5": ["bcba", "BCBA record named in the row"],
  "OFFLINE-02": ["shared", "Case and employee reads"], "OFFLINE-04": ["case", "Case staff association"],
  "OFFLINE-05": ["shared", "every row of the master appendix"], "OFFLINE-06": ["shared", "daily sweep, every entity"],
  "OFFLINE-09": ["shared", "Care Coordinator on Case and BCBA"], "OFFLINE-13": ["shared", "BCBA and BT/RBT employees"],
  "OFFLINE-21": ["shared", "Care Coordinator on Case and BCBA"], "OFFLINE-22": ["shared", "Care Coordinator on Case and BCBA"],
  "OFFLINE-23": ["shared", "BCBA and BT/RBT backup create"], "OFFLINE-25": ["shared", "BCBA and BT/RBT create"],
  "R6-2": ["shared", "test employee tool gate"], "PT-1": ["shared", "employee pay types, read only"], "PT-2": ["shared", "employee pay types"],
  "LV-46": ["shared", "monitoring, no record"], "CC-BLANK": ["shared", "Care Coordinator on Case and BCBA"], "BK-CLOCK": ["case", "Case backup-create clock"],
};

function place(row, t) {
  const toks = idTokens(row.idRaw);
  const id0 = toks[0] || plain(row.idRaw);
  const combined = `${row.req} ${row.record} ${row.step} ${row.expected}`;
  if (MANUAL[row.key]) return { ent: MANUAL[row.key][0], how: `placed by hand (${MANUAL[row.key][1]})` };
  // 1. the three field tables
  for (const [re, ent] of SECTION_ENTITY) if (re.test(row.h2)) return { ent, how: "section heading" };
  // 2. diagnostic ID prefix, then strongly shared families
  const byId = entityByIdPrefix(id0);
  if (byId) return { ent: byId, how: "ID prefix" };
  if (SHARED_ID.test(id0)) return { ent: "shared", how: "shared ID family (set-up, gate, cutover)" };
  // 3. Entity / Record column text
  const colText = (() => {
    const i = col(t, ["Entity"]); const j = col(t, ["Entity / record"]); const k = col(t, ["Record"]);
    return [i, j, k].filter((x) => x >= 0).map((x) => row._cells[x]).join(" ");
  })();
  let m = [...new Set([...mentions(colText), ...tokenEnts(colText)])];
  if (m.length === 1) return { ent: m[0], how: "entity / record column" };
  if (m.length > 1) return { ent: "shared", how: "several entities in the record column" };
  if (/\ball\b|every/i.test(colText) && colText.trim()) return { ent: "shared", how: "record column names every entity" };
  // 4. requirement text, then the whole row
  m = [...new Set([...mentions(`${row.req} ${row.record}`), ...tokenEnts(`${row.req} ${row.record} ${row.step}`)])];
  if (m.length === 1) return { ent: m[0], how: "requirement text" };
  if (m.length > 1) return { ent: "shared", how: "several entities in the requirement text" };
  m = [...new Set([...mentions(combined), ...tokenEnts(combined)])];
  if (m.length === 1) return { ent: m[0], how: "row text" };
  if (m.length > 1) return { ent: "shared", how: "several entities in the row text" };
  // 5. heading default for the Contact table
  if (/^Contact$/.test(row.h2)) return { ent: "case", how: "Contact section default (Guardian Contact)" };
  return { ent: "unplaced", how: "no signal" };
}

const LABEL_ID = /^(BL\d|TL|CL\d|LBL|LB\d|LB-|R1F|WALK|ST-\d|ST-NOLABEL|DIS-|SDI|MCD|LB)/;
function isLabelRow(row) {
  const id0 = idTokens(row.idRaw)[0] || "";
  if (LABEL_ID.test(id0)) return true;
  return /\blabel/i.test(unstrike(row.req));
}

function isRemoved(row) {
  if (/^\s*~~/.test(row.idRaw)) return true;
  const first = row.req.replace(/^[\s*~]+/, "");
  return /^REMOVED\b/.test(first);
}

function removedDate(row) {
  const t = row.req.slice(0, 200) + " " + row.expected.slice(0, 100);
  const m = t.match(/REMOVED[^.;:(]{0,40}?(2026-12-\d\d|12\/\d\d)/);
  if (m) return m[1];
  const n = t.match(/(2026-12-\d\d|12\/\d\d)/);
  return n ? n[1] : "";
}

// Check type: explicit tag, else derived from the row text (marked "derived").
function checkType(row) {
  const norm = (s) => (/UNIT|OFFLINE/i.test(s) ? "UNIT-ONLY" : /NOT SANDBOX|PRODUCTION/i.test(s) ? "NOT SANDBOX" : /LIVE/i.test(s) ? "LIVE" : /none/i.test(s) ? "NOT SANDBOX" : null);
  if (row.explicitType) return { type: row.explicitType, derived: false, why: "section is the offline-only list" };
  const fields = [row.expected, row.path, row.req].map((x) => unstrike(x).replace(/\*\*/g, ""));
  const all = fields.join(" ");
  const tag = all.match(/Check type:\s*(LIVE|UNIT-ONLY|OFFLINE-ONLY|NOT SANDBOX|none)/);
  if (tag) return { type: norm(tag[1]), derived: false, why: `"Check type: ${tag[1]}"` };
  for (const f of [fields[0], fields[1]]) {
    const lead = f.replace(/^[\s*]+/, "").match(/^(LIVE|UNIT-ONLY|OFFLINE-ONLY|NOT SANDBOX)\b/);
    if (lead) return { type: norm(lead[1]), derived: false, why: `leading "${lead[1]}"` };
  }
  const text = unstrike(`${row.idRaw} ${row.req} ${row.record} ${row.step} ${row.path} ${row.expected}`);
  if (/UNIT-ONLY|OFFLINE-ONLY/.test(text)) return { type: "UNIT-ONLY", derived: true, why: "row text names UNIT-ONLY / OFFLINE-ONLY" };
  if (/NOT SANDBOX|PRODUCTION-ONLY|[Cc]utover/.test(text)) return { type: "NOT SANDBOX", derived: true, why: "row text names NOT SANDBOX / PRODUCTION-ONLY / cutover" };
  return { type: "LIVE", derived: true, why: "none of those words: live leg" };
}

// ---------------------------------------------------------------- main

const mdText = fs.readFileSync(MATRIX, "utf8");
const md5 = crypto.createHash("md5").update(mdText).digest("hex");
const lines = mdText.split("\n");
const nLines = mdText.endsWith("\n") ? lines.length - 1 : lines.length;
const tables = parseTables(lines);

const rows = [];
const overlays = [];
const references = [];
const pendingMarkers = [];
const ord = {};
const seenIds = {};

for (const t of tables) {
  const kind = tableKind(t);
  if (kind === "reference") { references.push(t); continue; }
  if (kind === "overlay") {
    const type = t.header[0] === "Row family" ? "Binding (Revision 2)" : t.header[1] === "Now" ? "Redefined (Revision 2)" : "Record translation (Revision 2)";
    for (const r of t.rows) overlays.push({ type, cells: r.cells, header: t.header, line: r.line, section: t.h3, matched: false });
    continue;
  }
  for (const r of t.rows) {
    if (/^PENDING ZEKE 12\/14/.test(r.cells[0])) { pendingMarkers.push({ text: r.cells[0], line: r.line, section: t.h3 || t.h2 }); continue; }
    const row = normaliseRow(t, r, ord);
    row._cells = r.cells;
    row.table = t;
    rows.push(row);
  }
}

// pending: tokens named in the markers, plus rows that carry the words themselves
const pendingTokens = new Set();
const pendingPrefixes = new Set();
for (const p of pendingMarkers) {
  for (const tk of p.text.match(/\b[A-Z][A-Za-z0-9]*-[A-Za-z0-9-]+\b|\bBR\d+\b/g) || []) {
    if (/^(PENDING|NOT|OFFLINE|UNIT|BT-?RBT)/.test(tk) || /\.mjs/.test(tk)) continue;
    pendingTokens.add(tk);
  }
  if (/INS-X rows/.test(p.text)) pendingPrefixes.add("INS-X");
}

for (const row of rows) {
  const toks = idTokens(row.idRaw);
  row.tokens = toks;
  const base = plain(unstrike(row.idRaw).replace(/\([^)]*\)/g, "")) || plain(row.idRaw);
  seenIds[base] = (seenIds[base] || 0) + 1;
  row.id = base;
  row.key = seenIds[base] === 1 ? base : `${base}#${seenIds[base]}`;
  row.removed = isRemoved(row);
  row.pendingNotes = pendingMarkers.filter((p) => {
    const ptoks = p.text.match(/\b[A-Z][A-Za-z0-9]*-[A-Za-z0-9-]+\b|\bBR\d+\b/g) || [];
    return toks.some((x) => ptoks.includes(x) || (/INS-X rows/.test(p.text) && x.startsWith("INS-X")));
  });
  row.pending = toks.some((x) => pendingTokens.has(x) || [...pendingPrefixes].some((p) => x.startsWith(p))) || /PENDING ZEKE/.test(row._cells.join(" "));
  const p = place(row, row.table);
  row.ent = p.ent; row.placedBy = p.how;
  row.label = row.ent !== "shared" && row.ent !== "unplaced" && isLabelRow(row);
  const ct = checkType(row);
  row.type = ct.type; row.derived = ct.derived; row.typeWhy = ct.why;
  row.removedOn = row.removed ? removedDate(row) : "";
  row.overlays = [];
}

// attach overlays by ID token
const byToken = new Map();
for (const row of rows) for (const tk of row.tokens) { if (!byToken.has(tk)) byToken.set(tk, []); byToken.get(tk).push(row); }
for (const o of overlays) {
  const toks = idTokens(o.cells[0]);
  const hit = new Set();
  for (const tk of toks) for (const row of byToken.get(tk) || []) hit.add(row);
  // a range such as "CO-15 to CO-19" is matched by its two ends only; the ends are enough to show the note
  for (const row of hit) { row.overlays.push(o); o.matched = true; }
}
const unmatchedOverlays = overlays.filter((o) => !o.matched);

// ---------------------------------------------------------------- counts

const ENTS = ["case", "bcba", "bt", "shared", "unplaced"];
const TYPES = ["LIVE", "UNIT-ONLY", "NOT SANDBOX"];
const counts = {};
for (const e of ENTS) { counts[e] = { active: 0, removed: 0, labels: 0, pending: 0 }; for (const ty of TYPES) counts[e][ty] = 0; }
for (const r of rows) {
  const c = counts[r.ent];
  if (r.removed) { c.removed++; continue; }
  c.active++; c[r.type]++; if (r.label) c.labels++; if (r.pending) c.pending++;
}
const total = { active: 0, removed: 0, pending: 0, derived: 0, explicit: 0 };
for (const ty of TYPES) total[ty] = 0;
for (const r of rows) { if (r.removed) { total.removed++; continue; } total.active++; total[r.type]++; if (r.pending) total.pending++; r.derived ? total.derived++ : total.explicit++; }

// ---------------------------------------------------------------- render

function cellHtml(label, text, cls = "") {
  if (!text) return "";
  return `<div class="f ${cls}"><div class="fl">${label}</div><div class="fv clamp">${md(text)}</div></div>`;
}

function overlayHtml(o) {
  const names = `<div class="fv"><strong>Line names:</strong> ${md(o.cells[0])}</div>`;
  const body = names + (o.header[0] === "Row family"
    ? `Set and stage: ${md(o.cells[1])}<br>Path: ${md(o.cells[2])}`
    : o.header[1] === "Now" ? md(o.cells[1])
    : `Record(s) now: ${md(o.cells[1])}<br>Stage: ${md(o.cells[2])}`);
  return `<div class="ov"><div class="ovh">${esc(o.type)} <span class="muted">line ${o.line}</span></div><div class="fv clamp">${body}</div></div>`;
}

function rowHtml(r) {
  const typeBadge = r.removed ? "" : `<span class="b t-${r.type.replace(/\s/g, "").toLowerCase()}" title="${esc(r.typeWhy)}">${r.type}${r.derived ? ' <i>derived</i>' : ""}</span>`;
  const pend = r.pending ? `<span class="b pend">PENDING ZEKE 12/14</span>` : "";
  const rem = r.removed ? `<span class="b rem">REMOVED${r.removedOn ? " " + esc(r.removedOn) : ""}</span>` : "";
  const meta = [r.path && `Path: ${md(r.path)}`, r.method && `Check method: ${md(r.method)}`, r.prio && `P: ${esc(r.prio)}`, r.result && `Result: ${md(r.result)}`].filter(Boolean).join(" &nbsp;·&nbsp; ");
  const summary = plain(unstrike(r.req)).slice(0, 150);
  return `<article class="row${r.removed ? " removed" : ""}" id="r-${esc(r.key.replace(/[^A-Za-z0-9]+/g, "_"))}" data-key="${esc(r.key)}" data-id="${esc(r.id)}" data-ent="${r.ent}" data-type="${r.removed ? "REMOVED" : r.type}" data-pending="${r.pending ? 1 : 0}" data-label="${r.label ? 1 : 0}">
<header class="rh"><span class="rid">${esc(r.id)}</span>${typeBadge}${pend}${rem}<span class="sum">${esc(summary)}</span><button type="button" class="tog" aria-expanded="false">Expand</button></header>
<div class="grid">
${cellHtml("Requirement and source", r.req, "wide")}
${cellHtml("Record", r.record)}
${cellHtml("Run step", r.step)}
${cellHtml("Expected result", r.expected, "wide")}
</div>
${meta ? `<div class="meta">${meta}</div>` : ""}
${r.overlays.map(overlayHtml).join("")}
${r.pendingNotes.map((p) => `<div class="ov pn"><div class="ovh">PENDING ZEKE 12/14 line <span class="muted">(matrix line ${p.line})</span></div><div class="fv">${md(p.text)}</div></div>`).join("")}
<div class="foot">${plain(r.idRaw) !== r.id && r.tableKind === "row" ? `<span class="src">ID cell in the matrix: ${md(r.idRaw)}</span>` : ""}<span class="src">Matrix section: ${esc(r.section)} (line ${r.line})${r.tableKind !== "row" ? ` &nbsp;·&nbsp; ID generated (${r.tableKind} table)` : ""}${r.ent === "unplaced" ? "" : ` &nbsp;·&nbsp; placed by ${esc(r.placedBy)}`}</span>
<label class="cl" for="c-${esc(r.key.replace(/[^A-Za-z0-9]+/g, "_"))}">Comment</label><textarea id="c-${esc(r.key.replace(/[^A-Za-z0-9]+/g, "_"))}" class="cm" rows="2" placeholder="Comment on ${esc(r.id)}"></textarea></div>
</article>`;
}

function entitySection(e) {
  const mine = rows.filter((r) => r.ent === e);
  const active = mine.filter((r) => !r.removed);
  const removed = mine.filter((r) => r.removed);
  const core = active.filter((r) => !r.label);
  const labels = active.filter((r) => r.label);
  const labelTitle = e === "case" ? "Client dashboard labels" : e === "bcba" ? "BCBA dashboard labels" : "BT dashboard labels";
  const c = counts[e];
  const note = e === "unplaced" ? `<p class="note">Rows with no entity signal in their section, ID or text. Listed so no row is dropped.</p>`
    : e === "shared" ? `<p class="note">Rows that name several entities, no single entity, or a shared set-up, gate or cutover item.</p>` : "";
  return `<section class="ent" id="sec-${e}" data-ent="${e}">
<h2><span>${NAME[e]}</span><span class="cnt">${c.active} active · ${c.LIVE} live · ${c["UNIT-ONLY"]} unit-only · ${c["NOT SANDBOX"]} not sandbox · ${c.removed} removed</span></h2>
${note}
<div class="grp" data-grp="core"><h3>${e === "shared" || e === "unplaced" ? "Rows" : `${NAME[e]} rows`} <span class="cnt">${core.length}</span></h3>${core.map(rowHtml).join("\n") || '<p class="note">No rows.</p>'}</div>
${e === "shared" || e === "unplaced" ? "" : `<div class="grp" data-grp="labels"><h3>${labelTitle} <span class="cnt">${labels.length}</span></h3>${labels.map(rowHtml).join("\n") || '<p class="note">No rows.</p>'}</div>`}
${removed.length ? `<details class="rem-list" data-grp="removed"><summary>Removed 12/14 and earlier (${removed.length})</summary>${removed.map(rowHtml).join("\n")}</details>` : ""}
</section>`;
}

function refTable(t) {
  return `<h4>${esc(t.h3 || t.h2)} <span class="muted">line ${t.line}</span></h4><div class="tw"><table><thead><tr>${t.header.map((h) => `<th>${esc(h)}</th>`).join("")}</tr></thead><tbody>${t.rows.map((r) => `<tr>${r.cells.map((x) => `<td>${md(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}

const today = new Date();
const builtDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, "0")}-${String(today.getDate()).padStart(2, "0")}`;

const summaryRows = ENTS.map((e) => {
  const c = counts[e];
  return `<tr><th scope="row"><button type="button" class="lnk" data-ent="${e}">${NAME[e]}</button></th><td>${c.active}</td><td>${c.LIVE}</td><td>${c["UNIT-ONLY"]}</td><td>${c["NOT SANDBOX"]}</td><td>${c.labels}</td><td>${c.pending}</td><td>${c.removed}</td></tr>`;
}).join("");

const metaDesc = "Sandbox test matrix for the UCA CentralReach and HubSpot integration, grouped by Case, BCBA and BT/RBT, with filters by entity and check type, text search, a pending-Zeke filter and a comment box on every row. A table of requirements, run steps and expected results, generated from the markdown matrix; similar to a test-case tracker or QA checklist.";

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>UCA Sandbox Matrix</title>
<meta name="claude:search" content="${esc(metaDesc)}">
<style>
:root{
  /* layout: sticky summary and filter bar on top, then one collapsible section per entity, rows as cards */
  --bg:#f6f7f9; --panel:#ffffff; --ink:#1d2430; --muted:#5d6878; --line:#d9dee6; --accent:#1f5fbf;
  --live:#17653a; --live-bg:#e0f3e8; --unit:#8a5a00; --unit-bg:#fbefd2; --ns:#5b3d99; --ns-bg:#ebe4f7;
  --pend:#a3270f; --pend-bg:#fde3dc; --rem:#59626f; --rem-bg:#e8ebef;
  --display:"IBM Plex Sans","Segoe UI",system-ui,sans-serif; --body:"IBM Plex Sans","Segoe UI",system-ui,sans-serif; --mono:"IBM Plex Mono",ui-monospace,Menlo,Consolas,monospace;
  color-scheme: light;
}
@media (prefers-color-scheme: dark){:root:not([data-theme="light"]){
  --bg:#12161c; --panel:#1a2029; --ink:#e4e8ee; --muted:#9aa5b5; --line:#2e3744; --accent:#6aa5ff;
  --live:#7fdca5; --live-bg:#17402b; --unit:#f0c46b; --unit-bg:#4a3a12; --ns:#c2a8f5; --ns-bg:#35295a;
  --pend:#ff9f8a; --pend-bg:#5a2118; --rem:#a3adbb; --rem-bg:#2a313b; color-scheme: dark;}}
:root[data-theme="dark"]{
  --bg:#12161c; --panel:#1a2029; --ink:#e4e8ee; --muted:#9aa5b5; --line:#2e3744; --accent:#6aa5ff;
  --live:#7fdca5; --live-bg:#17402b; --unit:#f0c46b; --unit-bg:#4a3a12; --ns:#c2a8f5; --ns-bg:#35295a;
  --pend:#ff9f8a; --pend-bg:#5a2118; --rem:#a3adbb; --rem-bg:#2a313b; color-scheme: dark;}
*{box-sizing:border-box}
html{font-size:15px}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--body);line-height:1.45}
code{font-family:var(--mono);font-size:.85em;background:color-mix(in srgb,var(--line) 55%,transparent);padding:0 .25em;border-radius:3px;overflow-wrap:anywhere}
a,button{color:inherit}
.wrap{max-width:1180px;margin:0 auto;padding:0 16px 80px}
header.top{padding:22px 0 10px}
h1{font-family:var(--display);font-size:1.7rem;margin:0 0 4px;text-wrap:balance}
.sub{color:var(--muted);margin:0;max-width:75ch}
.built{font-family:var(--mono);font-size:.8rem;color:var(--muted);margin-top:6px}
.tw{overflow-x:auto}
table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}
.sumtab{background:var(--panel);border:1px solid var(--line);border-radius:6px;margin:12px 0}
.sumtab th,.sumtab td{padding:6px 10px;border-bottom:1px solid var(--line);text-align:right;font-size:.88rem}
.sumtab thead th{font-weight:600;color:var(--muted);font-size:.78rem;text-transform:none}
.sumtab th:first-child,.sumtab td:first-child{text-align:left}
.sumtab tr:last-child>*{border-bottom:0}
.sumtab tfoot td,.sumtab tfoot th{font-weight:600}
.lnk{background:none;border:0;padding:0;font:inherit;font-weight:600;color:var(--accent);cursor:pointer;text-decoration:underline}
.bar{position:sticky;top:0;z-index:5;background:var(--bg);border-bottom:1px solid var(--line);padding:10px 0;display:flex;flex-wrap:wrap;gap:10px 14px;align-items:flex-end}
.bar label{display:flex;flex-direction:column;font-size:.74rem;color:var(--muted);gap:2px}
.bar select,.bar input[type=search]{font:inherit;font-size:.9rem;padding:5px 8px;border:1px solid var(--line);border-radius:5px;background:var(--panel);color:var(--ink);min-width:150px}
.bar input[type=search]{min-width:230px}
.bar .chk{flex-direction:row;align-items:center;gap:6px;font-size:.88rem;color:var(--ink);padding-bottom:6px}
.btn{font:inherit;font-size:.88rem;padding:6px 12px;border:1px solid var(--line);border-radius:5px;background:var(--panel);color:var(--ink);cursor:pointer}
.btn.primary{background:var(--accent);border-color:var(--accent);color:#fff}
.btn:focus-visible,.tog:focus-visible,.lnk:focus-visible,select:focus-visible,input:focus-visible,textarea:focus-visible,summary:focus-visible{outline:2px solid var(--accent);outline-offset:2px}
.status{font-size:.82rem;color:var(--muted);padding:8px 0 0}
.pendpanel{background:var(--pend-bg);border:1px solid color-mix(in srgb,var(--pend) 40%,transparent);border-radius:6px;padding:8px 12px;margin:12px 0}
.pendpanel summary{cursor:pointer;font-weight:600;color:var(--pend)}
.pendpanel ul{margin:8px 0 2px;padding-left:18px;font-size:.88rem}
.ent{margin-top:26px}
.ent>h2{font-family:var(--display);font-size:1.3rem;margin:0 0 4px;display:flex;flex-wrap:wrap;gap:4px 14px;align-items:baseline;border-bottom:2px solid var(--ink);padding-bottom:4px}
.cnt{font-size:.78rem;font-weight:400;color:var(--muted);font-family:var(--mono)}
.grp h3{font-size:1rem;margin:16px 0 8px;display:flex;gap:10px;align-items:baseline}
.note{color:var(--muted);font-size:.88rem;margin:4px 0}
.row{background:var(--panel);border:1px solid var(--line);border-left:4px solid var(--line);border-radius:6px;padding:8px 12px 10px;margin:0 0 8px}
.row[data-type=LIVE]{border-left-color:var(--live)}
.row[data-type="UNIT-ONLY"]{border-left-color:var(--unit)}
.row[data-type="NOT SANDBOX"]{border-left-color:var(--ns)}
.row[data-pending="1"]{border-left-color:var(--pend)}
.row.removed{opacity:.85;border-left-color:var(--rem)}
.rh{display:flex;flex-wrap:wrap;gap:6px 8px;align-items:center}
.rid{font-family:var(--mono);font-weight:600;font-size:.95rem;overflow-wrap:anywhere}
.b{font-size:.7rem;font-weight:600;padding:1px 7px;border-radius:10px;white-space:nowrap}
.b i{font-weight:400}
.t-live{background:var(--live-bg);color:var(--live)}
.t-unit-only{background:var(--unit-bg);color:var(--unit)}
.t-notsandbox{background:var(--ns-bg);color:var(--ns)}
.pend{background:var(--pend-bg);color:var(--pend);border:1px solid var(--pend)}
.rem{background:var(--rem-bg);color:var(--rem)}
.sum{color:var(--muted);font-size:.84rem;flex:1 1 260px;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.row.open .sum{display:none}
.tog{margin-left:auto;font:inherit;font-size:.78rem;padding:2px 9px;border:1px solid var(--line);border-radius:4px;background:transparent;color:var(--muted);cursor:pointer}
.grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 16px;margin-top:8px}
.f.wide{grid-column:1/-1}
.fl{font-size:.7rem;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.fv{font-size:.88rem;overflow-wrap:anywhere}
.clamp{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:3;line-clamp:3;overflow:hidden}
.row.open .clamp{display:block;-webkit-line-clamp:unset;line-clamp:unset;overflow:visible}
.meta{font-size:.8rem;color:var(--muted);margin-top:6px;overflow-wrap:anywhere}
.ov{margin-top:8px;border-left:3px solid var(--accent);padding:2px 0 2px 10px;background:color-mix(in srgb,var(--accent) 6%,transparent)}
.ovh{font-size:.72rem;font-weight:600;color:var(--accent)}
.ov.pn{border-left-color:var(--pend);background:var(--pend-bg)}
.ovh{}
.muted{color:var(--muted);font-weight:400}
.foot{margin-top:8px;display:grid;grid-template-columns:1fr;gap:3px}
.src{font-size:.72rem;color:var(--muted)}
.cl{font-size:.7rem;color:var(--muted);text-transform:uppercase;letter-spacing:.04em}
.cm{width:100%;font:inherit;font-size:.88rem;padding:5px 8px;border:1px solid var(--line);border-radius:5px;background:var(--bg);color:var(--ink);resize:vertical}
.cm.has{border-color:var(--accent)}
.rem-list{margin-top:14px;border:1px dashed var(--line);border-radius:6px;padding:6px 10px}
.rem-list summary{cursor:pointer;font-weight:600;color:var(--rem)}
.rem-list .row{margin-top:8px}
.refs{margin-top:34px}
.refs summary{cursor:pointer;font-weight:600}
.refs table{font-size:.8rem}
.refs th,.refs td{border:1px solid var(--line);padding:4px 6px;vertical-align:top;text-align:left;overflow-wrap:anywhere}
.refs h4{margin:14px 0 4px;font-size:.9rem}
.out{display:none;margin:10px 0}
.out.show{display:block}
.out textarea{width:100%;min-height:140px;font-family:var(--mono);font-size:.8rem;padding:8px;border:1px solid var(--line);border-radius:5px;background:var(--panel);color:var(--ink)}
.hide{display:none!important}
@media (max-width:640px){.grid{grid-template-columns:1fr}.bar input[type=search]{min-width:0;width:100%}}
@media (prefers-reduced-motion:reduce){*{scroll-behavior:auto!important}}
</style>
</head>
<body>
<div class="wrap">
<header class="top">
<h1>UCA Sandbox Matrix</h1>
<p class="sub">Every requirement the sandbox end-to-end run proves, by entity: the record it runs on, the run step, the expected result and the check type. Generated from <code>sandbox-test-matrix.md</code>.</p>
<div class="built">Built from matrix md5 <span title="${md5}">${md5.slice(0, 8)}</span> (${nLines} lines) on ${builtDate}</div>
</header>

<div class="tw"><table class="sumtab"><thead><tr><th>Entity</th><th>Active rows</th><th>LIVE</th><th>UNIT-ONLY</th><th>NOT SANDBOX</th><th>of which labels</th><th>Pending Zeke</th><th>Removed</th></tr></thead>
<tbody>${summaryRows}</tbody>
<tfoot><tr><th scope="row">Total</th><td>${total.active}</td><td>${total.LIVE}</td><td>${total["UNIT-ONLY"]}</td><td>${total["NOT SANDBOX"]}</td><td>${ENTS.reduce((a, e) => a + counts[e].labels, 0)}</td><td>${total.pending}</td><td>${total.removed}</td></tr></tfoot></table></div>
<p class="note">Check types: ${total.explicit} active rows carry an explicit tag; ${total.derived} are derived from the row text and marked <i>derived</i> on the row (hover the badge for the reason). Pending-Zeke counts rows named in a PENDING ZEKE 12/14 line.</p>

<details class="pendpanel"><summary>Pending Zeke 12/14 (${pendingMarkers.length} lines in the matrix)</summary><ul>${pendingMarkers.map((p) => `<li>${md(p.text.replace(/^PENDING ZEKE 12\/14:\s*/, ""))} <span class="muted">(line ${p.line})</span></li>`).join("")}</ul></details>

<div class="bar" role="search">
<label for="f-ent">Entity<select id="f-ent"><option value="">All entities</option>${ENTS.map((e) => `<option value="${e}">${NAME[e]}</option>`).join("")}</select></label>
<label for="f-type">Check type<select id="f-type"><option value="">All types</option>${TYPES.map((x) => `<option>${x}</option>`).join("")}<option value="REMOVED">Removed only</option></select></label>
<label for="f-q">Search<input id="f-q" type="search" placeholder="ID, requirement, record, step, text"></label>
<label class="chk" for="f-pend"><input id="f-pend" type="checkbox"> Pending Zeke only</label>
<label class="chk" for="f-cm"><input id="f-cm" type="checkbox"> With comments only</label>
<button type="button" class="btn" id="b-exp">Expand all</button>
<button type="button" class="btn primary" id="b-copy">Copy comments</button>
<button type="button" class="btn" id="b-reset">Reset filters</button>
</div>
<div class="status" id="status" role="status" aria-live="polite"></div>
<div class="out" id="out"><label for="out-ta" class="note">Comments (select all and copy if the Copy button is blocked)</label><textarea id="out-ta" readonly></textarea></div>

${ENTS.map(entitySection).join("\n")}

<details class="refs"><summary>Reference tables and unattached binding lines (${references.length + (unmatchedOverlays.length ? 1 : 0)})</summary>
<p class="note">Tables in the matrix that are context, not test rows: rounds, record lists, Contact mirror maps, record sets and ID renames. Binding or redefinition lines that name no row ID are listed last. Nothing in the matrix is left out.</p>
${references.map(refTable).join("\n")}
${unmatchedOverlays.length ? `<h4>Binding and redefinition lines that match no row ID <span class="muted">(${unmatchedOverlays.length})</span></h4><div class="tw"><table><thead><tr><th>Kind</th><th>Line</th><th>Row or family</th><th>Binding / now</th></tr></thead><tbody>${unmatchedOverlays.map((o) => `<tr><td>${esc(o.type)}</td><td>${o.line}</td><td>${md(o.cells[0])}</td><td>${md(o.cells.slice(1).join(" | "))}</td></tr>`).join("")}</tbody></table></div>` : ""}
</details>
</div>
<script>
(function(){
  var KEY="uca-sandbox-matrix-comments-v1";
  var NAMES={case:"Case",bcba:"BCBA",bt:"BT/RBT",shared:"Shared / cutover",unplaced:"Unplaced"};
  var store={};
  try{store=JSON.parse(localStorage.getItem(KEY)||"{}")||{};}catch(e){store={};}
  function save(){try{localStorage.setItem(KEY,JSON.stringify(store));}catch(e){}}
  var rows=[].slice.call(document.querySelectorAll("article.row"));
  var idx=rows.map(function(r){return r.textContent.toLowerCase();});
  var $=function(i){return document.getElementById(i);};
  rows.forEach(function(r){
    var ta=r.querySelector("textarea"), k=r.dataset.key;
    if(store[k]){ta.value=store[k];ta.classList.add("has");}
    ta.addEventListener("input",function(){
      var v=ta.value;
      if(v.trim()){store[k]=v;ta.classList.add("has");}else{delete store[k];ta.classList.remove("has");}
      save();
    });
    r.querySelector(".tog").addEventListener("click",function(e){
      var o=r.classList.toggle("open");e.currentTarget.textContent=o?"Collapse":"Expand";e.currentTarget.setAttribute("aria-expanded",o);
    });
  });
  function apply(){
    var ent=$("f-ent").value,ty=$("f-type").value,q=$("f-q").value.trim().toLowerCase(),pe=$("f-pend").checked,cm=$("f-cm").checked;
    var n=0,tot=0;
    rows.forEach(function(r,i){
      var rem=r.dataset.type==="REMOVED";
      var ok=(!ent||r.dataset.ent===ent)&&(!ty||(ty==="REMOVED"?rem:r.dataset.type===ty))&&(!pe||r.dataset.pending==="1")&&(!cm||!!store[r.dataset.key])&&(!q||idx[i].indexOf(q)>-1);
      r.classList.toggle("hide",!ok);
      if(!rem||ty==="REMOVED"){tot++; if(ok)n++;}
    });
    [].forEach.call(document.querySelectorAll(".rem-list"),function(d){
      var vis=d.querySelectorAll("article.row:not(.hide)").length;
      d.classList.toggle("hide",vis===0);
      if(ty==="REMOVED"||q||pe||cm){d.open=vis>0;}
    });
    [].forEach.call(document.querySelectorAll(".grp"),function(g){g.classList.toggle("hide",g.querySelectorAll("article.row:not(.hide)").length===0);});
    [].forEach.call(document.querySelectorAll("section.ent"),function(s){s.classList.toggle("hide",s.querySelectorAll("article.row:not(.hide)").length===0);});
    $("status").textContent="Showing "+n+" of "+tot+(ty==="REMOVED"?" removed":" active")+" rows.";
  }
  ["f-ent","f-type","f-pend","f-cm"].forEach(function(i){$(i).addEventListener("change",apply);});
  $("f-q").addEventListener("input",apply);
  $("b-reset").addEventListener("click",function(){$("f-ent").value="";$("f-type").value="";$("f-q").value="";$("f-pend").checked=false;$("f-cm").checked=false;apply();});
  [].forEach.call(document.querySelectorAll(".lnk"),function(b){b.addEventListener("click",function(){$("f-ent").value=b.dataset.ent;apply();var s=document.getElementById("sec-"+b.dataset.ent);if(s)s.scrollIntoView();});});
  var allOpen=false;
  $("b-exp").addEventListener("click",function(){
    allOpen=!allOpen;
    rows.forEach(function(r){r.classList.toggle("open",allOpen);var t=r.querySelector(".tog");t.textContent=allOpen?"Collapse":"Expand";t.setAttribute("aria-expanded",allOpen);});
    $("b-exp").textContent=allOpen?"Collapse all":"Expand all";
  });
  function lines(){
    var out=[];
    rows.forEach(function(r){var v=store[r.dataset.key];if(v&&v.trim())out.push(r.dataset.id+" | "+NAMES[r.dataset.ent]+" | "+v.replace(/\\s*\\n\\s*/g," ").trim());});
    return out;
  }
  $("b-copy").addEventListener("click",function(){
    var l=lines(),text=l.join("\\n"),out=$("out"),ta=$("out-ta");
    if(!l.length){$("status").textContent="No comments to copy yet.";out.classList.remove("show");return;}
    ta.value=text;
    function fallback(){out.classList.add("show");ta.focus();ta.select();$("status").textContent="Copy was blocked here. The "+l.length+" comment lines are selected below: copy them with the keyboard.";}
    try{
      if(navigator.clipboard&&navigator.clipboard.writeText){
        navigator.clipboard.writeText(text).then(function(){out.classList.remove("show");$("status").textContent="Copied "+l.length+" comment"+(l.length===1?"":"s")+".";},fallback);
      }else fallback();
    }catch(e){fallback();}
  });
  apply();
})();
</script>
</body>
</html>
`;

// House rule for this page: one word from the matrix text is swapped at build time (the matrix is not touched).
const BANNED = new RegExp("app" + "ears", "gi");
const pageHtml = html.replace(BANNED, "shows");
fs.writeFileSync(OUT, pageHtml);

// ---------------------------------------------------------------- report

if (REPORT) {
  console.log(`matrix md5 ${md5} lines ${nLines}; tables ${tables.length}; rows ${rows.length}; overlays ${overlays.length} (unmatched ${unmatchedOverlays.length}); pending markers ${pendingMarkers.length}`);
  console.log("counts", JSON.stringify(counts, null, 1));
  console.log("total", JSON.stringify(total));
  const un = rows.filter((r) => r.ent === "unplaced");
  console.log("UNPLACED:", un.map((r) => r.key).join(", "));
  console.log("pending rows:", rows.filter((r) => r.pending).map((r) => r.key).join(", "));
  const how = {};
  for (const r of rows) how[`${r.ent}/${r.placedBy}`] = (how[`${r.ent}/${r.placedBy}`] || 0) + 1;
  console.log(how);
  if (process.argv.includes("--list")) for (const r of rows) console.log(`${r.ent}\t${r.removed ? "REM" : r.type}${r.derived ? "*" : ""}\t${r.label ? "L" : "-"}\t${r.key}\t${r.section.slice(0, 40)}`);
}
console.log(`wrote ${path.relative(REPO, OUT)} (${(fs.statSync(OUT).size / 1024).toFixed(0)} KB), rows ${rows.length}, active ${total.active}, removed ${total.removed}`);
