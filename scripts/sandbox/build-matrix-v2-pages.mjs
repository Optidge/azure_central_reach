#!/usr/bin/env node
// Builds the two UCA sandbox pages from the reviewed matrix-v2 JSON:
//
//   docs/workstreams/architecture-update/uca-sandbox-matrix.html  "UCA Sandbox Matrix": the requirements reference
//   docs/workstreams/architecture-update/uca-run-ledger.html      "UCA Run Ledger": the outcome of every row per record
//
//   node scripts/sandbox/build-matrix-v2-pages.mjs
//
// Inputs, read fresh on every run (re-run after any edit):
//   matrix-v2/case.json, bcba.json, bt.json   requirements, one file per entity
//   matrix-v2/ledger-results.json             run outcomes, typed in by the operator (shape below)
//   sandbox-rounds/e2e-step-ledger.jsonl      step windows written by scripts/sandbox/settle.mjs (optional)
//   sandbox-rounds/step-kql/*.kql             the KQL file each step line names (optional)
//
// ledger-results.json = { "records": {...}, "results": {...} }
//   records["<entity>|<recordKey>"]               = { hubspotId, crId, createdAt }
//   results["<entity>|<round>|<recordKey>|<rowId>"] = { hubspot, centralreach, verdict, settleMinutes, note, checkedAt }
//     entity    : case | bcba | bt
//     round     : 1 | 2
//     recordKey : a key from RECORDS below (case/bcba: NY-W, CO-W, NJ-W; bt: NY-W-1, NY-W-2, ..., NJ-B-1),
//                 or "checks" for the entity's behaviour checks of that round
//     rowId     : the row id in the entity JSON (CF-01, CL-01, BK-03, ...)
//     verdict   : PASS | FAIL | NOT PROVEN | NOT RUN. A row with no result shows NOT RUN, or NOT PROVEN when unitOnly.
//
// The pages are self-contained: data embedded as JSON, a small inline render script, no external requests.
// Read-only toward every input.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { createValues, RUN_CUTOFF, RUN_TAG, RECORD_GATE, BCBA_CREATE_PHONE } from "./e2e-plan.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..");
export const DOCS_DIR = path.join(REPO, "docs", "workstreams", "architecture-update");
export const MATRIX_DIR = path.join(DOCS_DIR, "matrix-v2");
export const ROUNDS_DIR = path.join(DOCS_DIR, "sandbox-rounds");
export const RESULTS_FILE = "ledger-results.json";
export const STEP_LEDGER_FILE = "e2e-step-ledger.jsonl";
export const STEP_KQL_DIR = "step-kql";
export const MATRIX_OUT = path.join(DOCS_DIR, "uca-sandbox-matrix.html");
export const LEDGER_OUT = path.join(DOCS_DIR, "uca-run-ledger.html");
export const APP_INSIGHTS_APP_ID = "df1c0c8f-12fe-41b7-a022-e3e5f1989f2e";

export const ENTITIES = [
  { key: "case", file: "case.json", name: "Case" },
  { key: "bcba", file: "bcba.json", name: "BCBA" },
  { key: "bt", file: "bt.json", name: "BT/RBT" },
];
export const ROUNDS = [
  { round: "1", title: "Round 1: creates of brand-new records in NY, CO and NJ" },
  { round: "2", title: "Round 2: updates on the same records" },
];
export const VERDICTS = ["PASS", "FAIL", "NOT PROVEN", "NOT RUN"];
export const CHECKS_KEY = "checks";

const STATES = ["NY", "CO", "NJ"];
const wSet = (noun) => STATES.map((s) => ({ key: `${s}-W`, state: s, name: `${s}-W ${noun}` }));
const btWSet = () => STATES.flatMap((s) => [
  { key: `${s}-W-1`, state: s, name: `${s}-W BT/RBT 1 (BT)` },
  { key: `${s}-W-2`, state: s, name: `${s}-W BT/RBT 2 (RBT)` },
]);
// The test records of each round. BT/RBT: two per state; NJ-B BT/RBT 1 is a Round 1 create with no Round 2 update.
export const RECORDS = {
  case: { 1: wSet("Case"), 2: wSet("Case") },
  bcba: { 1: wSet("BCBA"), 2: wSet("BCBA") },
  bt: { 1: [...btWSet(), { key: "NJ-B-1", state: "NJ", name: "NJ-B BT/RBT 1 (BT, backup set)" }], 2: btWSet() },
};

// ---------------------------------------------------------------- load

function readJson(file) {
  try { return JSON.parse(fs.readFileSync(file, "utf8")); }
  catch (err) { throw new Error(`Cannot read ${path.relative(REPO, file)}: ${err.message}`); }
}

export function loadStore(file) {
  if (!fs.existsSync(file)) return { records: {}, results: {} };
  const store = readJson(file);
  if (typeof store.records !== "object" || typeof store.results !== "object") {
    throw new Error(`${path.basename(file)} must hold { "records": {}, "results": {} }`);
  }
  for (const [key, r] of Object.entries(store.results)) {
    if (r.verdict !== undefined && !VERDICTS.includes(r.verdict)) {
      throw new Error(`${path.basename(file)} results["${key}"].verdict "${r.verdict}" is not one of ${VERDICTS.join(", ")}`);
    }
  }
  return store;
}

function readKql(roundsDir, kqlFile) {
  if (!kqlFile) return "";
  const candidates = [path.resolve(roundsDir, kqlFile), path.join(roundsDir, STEP_KQL_DIR, path.basename(kqlFile))];
  const found = candidates.find((f) => fs.existsSync(f));
  return found ? fs.readFileSync(found, "utf8") : "";
}

export function loadSteps(roundsDir) {
  const file = path.join(roundsDir, STEP_LEDGER_FILE);
  if (!fs.existsSync(file)) return [];
  return fs.readFileSync(file, "utf8").split("\n").map((line, i) => [line.trim(), i + 1]).filter(([line]) => line)
    .map(([line, n]) => {
      let step;
      try { step = JSON.parse(line); } catch (err) { throw new Error(`${STEP_LEDGER_FILE} line ${n}: ${err.message}`); }
      return { ...step, kqlName: step.kqlFile ? path.basename(step.kqlFile) : "", kqlText: readKql(roundsDir, step.kqlFile) };
    });
}

export function loadInputs({ matrixDir = MATRIX_DIR, roundsDir = ROUNDS_DIR } = {}) {
  const entities = ENTITIES.map((e) => ({ ...e, data: readJson(path.join(matrixDir, e.file)) }));
  return { entities, store: loadStore(path.join(matrixDir, RESULTS_FILE)), steps: loadSteps(roundsDir) };
}

// ---------------------------------------------------------------- model

const isChecks = (table) => table.kind === "checks";
const checkInRound = (row, round) => String(row.round) === round || String(row.round) === "both";

// Test values per entity, generated from e2e-plan.mjs createValues() so the table is what the scripts write.
// Convention: SANDBOX-TEST-PLAN.md "Record convention"; Drive guide [G20] "11/20 - Sandbox test record requirements".
const TEST_SETS = [["NY-W", "NYW"], ["CO-W", "COW"], ["NJ-W", "NJW"], ["NJ-B", "NJB"]];
const blank = (v) => (v === undefined || v === null || v === "" ? "(blank by design)" : String(v));
export function buildTestValues() {
  const sets = TEST_SETS.map(([key, id]) => ({ key, v: createValues(id) }));
  const round = (v) => String(v.round);
  const cols = ["State record", "Round", "First name", "Last name", "Email(s)", "Phone", "Display name"];
  const g = ({ key, v }) => [key, round(v), v.guardianContact.firstname, v.guardianContact.lastname, blank(v.guardianContact.email), blank(v.guardianContact.phone), `Case: ${v.deal.dealname}`];
  const b = ({ key, v }) => [key, round(v), v.bcba.first_name, v.bcba.last_name,
    [v.bcba.email, v.bcba.personal_email].join("; "), `${v.bcba.phone_number} (${BCBA_CREATE_PHONE})`, v.bcba.bcba_name];
  const t = (n) => ({ key, v }) => [`${key} BT/RBT ${n}`, round(v), v[`bt${n}`].first_name, v[`bt${n}`].last_name, v[`bt${n}`].email, "none at create (Contact phone is set later)", v[`bt${n}`].bt_name];
  const mk = (rows) => ({ columns: cols, rows });
  return {
    rules: [
      `${RECORD_GATE} = true on every record.`,
      "A state is set on every record.",
      "No Workday ID at create.",
      "Names end in \"R<N>\" (round number), never \"#N\".",
      `B3: every BCBA create carries first name, last name and phone (${BCBA_CREATE_PHONE}; employee_phone is a read-only mirror).`,
      `Run cutoff ${RUN_CUTOFF} and the _${RUN_TAG} email tag on every email: records made before the cutoff are ignored.`,
    ],
    source: "Values generated from scripts/sandbox/e2e-plan.mjs createValues(). Convention: SANDBOX-TEST-PLAN.md \"Record convention\"; Drive guide [G20] 11/20 Sandbox test record requirements.",
    case: mk(sets.map(g)), bcba: mk(sets.map(b)), bt: mk(sets.flatMap((x) => [t(1)(x), t(2)(x)])),
  };
}

export function buildMatrixModel({ entities }) {
  return {
    testValues: buildTestValues(),
    entities: entities.map(({ key, name, data }) => ({
      key, name, builtAt: data.builtAt ?? "", review: data.review ? { reviewer: data.review.reviewer, reviewedAt: data.review.reviewedAt } : null,
      sources: data.sources ?? {},
      tables: data.tables.map((t) => ({ id: t.id, title: t.title, kind: t.kind, rows: t.rows.map(matrixRow) })),
      notMapped: data.notMapped ?? [],
    })),
  };
}

function matrixRow(r) {
  const { round1, round2, ...rest } = r;
  return { ...rest, reqIds: r.reqIds ?? [] };
}

function rowDefs(data) {
  const defs = {};
  for (const t of data.tables) for (const r of t.rows) {
    defs[r.id] = { id: r.id, reqIds: r.reqIds ?? [], requirement: r.requirement, table: t.title, kind: t.kind,
      hubspot: r.hubspot ?? null, centralreach: r.centralreach ?? null, howTested: r.howTested ?? "", expected: r.expected ?? "",
      unitOnly: Boolean(r.unitOnly), unitTest: r.unitTest ?? "" };
  }
  return defs;
}

export function ledgerRow({ entity, round, recordKey, row, expected, store }) {
  const result = store.results[`${entity}|${round}|${recordKey}|${row.id}`] ?? {};
  const unitNote = row.unitOnly ? `End-to-end not proven: unit-only${row.unitTest ? ` (${row.unitTest})` : ""}` : "";
  return {
    rowId: row.id, expected: expected ?? "",
    hubspot: result.hubspot ?? "", centralreach: result.centralreach ?? "",
    verdict: result.verdict ?? (row.unitOnly ? "NOT PROVEN" : "NOT RUN"),
    settleMinutes: result.settleMinutes ?? "", note: result.note ?? unitNote, checkedAt: result.checkedAt ?? "",
  };
}

export function countVerdicts(rows) {
  const counts = Object.fromEntries(VERDICTS.map((v) => [v, 0]));
  for (const r of rows) counts[r.verdict] += 1;
  return { ...counts, total: rows.length };
}

function ledgerRecord(entity, round, rec, data, store) {
  const info = store.records[`${entity}|${rec.key}`] ?? {};
  const rows = data.tables.filter((t) => !isChecks(t)).flatMap((t) => t.rows.map((row) =>
    ledgerRow({ entity, round, recordKey: rec.key, row, expected: row[`round${round}`]?.[rec.state], store })));
  return { ...rec, hubspotId: info.hubspotId ?? "", crId: info.crId ?? "", createdAt: info.createdAt ?? "", rows, counts: countVerdicts(rows) };
}

function ledgerChecks(entity, round, data, store) {
  const rows = data.tables.filter(isChecks).flatMap((t) => t.rows.filter((r) => checkInRound(r, round)).map((row) =>
    ledgerRow({ entity, round, recordKey: CHECKS_KEY, row, expected: row.expected, store })));
  return { rows, counts: countVerdicts(rows) };
}

export function buildLedgerModel({ entities, store, steps }) {
  return {
    appId: APP_INSIGHTS_APP_ID,
    entities: entities.map(({ key, name, data }) => ({
      key, name, defs: rowDefs(data),
      rounds: ROUNDS.map(({ round, title }) => {
        const records = RECORDS[key][round].map((rec) => ledgerRecord(key, round, rec, data, store));
        const checks = ledgerChecks(key, round, data, store);
        return { round, title, records, checks, counts: countVerdicts([...records.flatMap((r) => r.rows), ...checks.rows]) };
      }),
    })),
    steps: steps.map(({ script, run, step, stageUpdate, hubspotIds, crIds, startUtc, endUtc, settled, settleMinutes, waitedMinutes,
      verdict, problems, kqlName, kqlText }) => ({ script, run, step, stageUpdate, hubspotIds: hubspotIds ?? [], crIds: crIds ?? [],
      startUtc, endUtc, settled, settleMinutes, waitedMinutes, verdict, problems: problems ?? [], kqlName, kqlText })),
  };
}

// Result keys that match no ledger row: typos or rows since removed from the JSON.
export function orphanResults(model, store) {
  const known = new Set();
  for (const e of model.entities) for (const r of e.rounds) {
    for (const rec of r.records) for (const row of rec.rows) known.add(`${e.key}|${r.round}|${rec.key}|${row.rowId}`);
    for (const row of r.checks.rows) known.add(`${e.key}|${r.round}|${CHECKS_KEY}|${row.rowId}`);
  }
  return Object.keys(store.results).filter((k) => !known.has(k));
}

// ---------------------------------------------------------------- render (shared)

const LS = String.fromCharCode(0x2028), PS = String.fromCharCode(0x2029);
const embed = (data) => JSON.stringify(data).replace(/</g, "\\u003c").replaceAll(LS, "\\u" + "2028").replaceAll(PS, "\\u" + "2029");

const CSS = String.raw`
:root{color-scheme:light dark;--bg:light-dark(#fff,#0e1116);--ink:light-dark(#0b0d10,#eef1f4);--mute:light-dark(#56606c,#a0aab6);
--line:light-dark(#e2e5e9,#272d34);--panel:light-dark(#f3f5f7,#161b21);--blue:light-dark(#0a5cff,#4d85ff);--red:#e6261f;--amber:#ffb400;--green:#00a05a;--grey:light-dark(#c9ced4,#3a414a)}
:root[data-theme=light]{color-scheme:light}:root[data-theme=dark]{color-scheme:dark}
*{box-sizing:border-box;min-width:0}
html{scroll-padding-top:72px}
body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.55 Figtree,Inter,system-ui,-apple-system,"Segoe UI",sans-serif;overflow-x:clip}
.band{padding-block:clamp(24px,3.5vw,52px);padding-left:max(5vw,16px);padding-right:max(5vw,16px)}
.in{max-width:1240px;margin:0 auto}
header.band{background:#0a5cff;color:#fff}
header a{color:#fff}
h1{font-size:clamp(32px,5vw,50px);line-height:1.05;margin:0 0 12px;font-weight:800}
h2{font-size:clamp(24px,3vw,32px);line-height:1.1;margin:0 0 6px;font-weight:800}
h3{font-size:19px;margin:28px 0 8px}
h4{font-size:17px;margin:0}
p{max-width:70ch;margin:0 0 10px}
.lead{font-size:17px}
.small,.meta,.src{font-size:13px;color:var(--mute)}
header .small{color:#dfe8ff}
.src{margin-top:4px}
code{font:13px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;overflow-wrap:anywhere}
pre{overflow-x:auto;background:var(--panel);border:1px solid var(--line);padding:12px;border-radius:6px;font:13px/1.45 ui-monospace,SFMono-Regular,Menlo,monospace;margin:8px 0 0}
.scroll{overflow-x:auto}
nav.band{padding-block:10px;border-bottom:1px solid var(--line);background:var(--bg)}
nav .in{display:flex;flex-wrap:wrap;gap:6px 18px;align-items:center}
nav a{color:var(--blue);font-weight:700;text-decoration:none;padding:10px 0}
table{border-collapse:collapse;width:100%;font-size:14px}
th{text-align:left;font-size:13px;color:var(--mute);font-weight:700;border-bottom:2px solid var(--ink);padding:6px 8px;vertical-align:bottom}
td{border-bottom:1px solid var(--line);padding:8px;vertical-align:top}
tr.grp td{background:var(--panel);font-weight:700;font-size:13px}
.badge{display:inline-block;font-size:12px;font-weight:700;padding:1px 7px;border-radius:10px;background:var(--amber);color:#111;white-space:nowrap}
.v{display:inline-block;font-size:12px;font-weight:800;padding:2px 8px;border-radius:10px;white-space:nowrap}
.v-PASS{background:var(--green);color:#fff}.v-FAIL{background:var(--red);color:#fff}
.v-NOT-PROVEN{background:var(--amber);color:#111}.v-NOT-RUN{background:var(--grey);color:var(--ink)}
details{margin:14px 0}
summary{cursor:pointer;font-weight:700;min-height:32px}
section.ent{border-top:6px solid var(--blue)}
section.ent+section.ent{border-top-color:var(--ink)}
.bars{display:grid;gap:8px;margin-top:18px}
.bar{display:grid;grid-template-columns:minmax(0,11em) minmax(0,1fr) auto;gap:10px;align-items:center;font-size:14px}
.track{display:flex;height:16px;background:rgba(255,255,255,.25);border-radius:3px;overflow:hidden}
.track span{display:block;height:100%}
.chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}
.card{border:1px solid var(--line);border-radius:8px;padding:14px;margin:14px 0}
.ids{display:flex;flex-wrap:wrap;gap:4px 18px;font-size:14px;margin:4px 0 8px}
.controls{display:flex;flex-wrap:wrap;gap:10px;align-items:end}
.controls label{display:grid;font-size:13px;color:var(--mute);gap:2px}
select,input,button{font:16px Figtree,system-ui,sans-serif;min-height:44px;padding:6px 10px;border:1px solid var(--line);border-radius:6px;background:var(--bg);color:var(--ink)}
input[type=search]{min-width:16em}
button{cursor:pointer;font-weight:700}
.tabs{display:flex;flex-wrap:wrap;gap:6px}
.tabs button[aria-pressed=true]{background:var(--ink);color:var(--bg);border-color:var(--ink)}
:focus-visible{outline:3px solid var(--amber);outline-offset:2px}
ul.rules{margin:8px 0 0;padding-left:20px;max-width:75ch}
@media(min-width:601px){table.wide{min-width:1080px}}
@media(max-width:600px){table{font-size:13px}.stack thead{display:none}.stack tr{display:grid;padding-block:10px}.stack td{display:flow-root;border:0;padding:3px 0;padding-inline-start:8em;text-align:start}.stack td::before{content:attr(data-l);float:inline-start;width:7.5em;margin-inline-start:-8em;white-space:normal;color:var(--mute)}.stack td:empty{display:none}.stack tr.grp td{padding-inline-start:0}.stack tr.grp td::before{content:none}.bar{grid-template-columns:minmax(0,1fr) auto}.bar .track{grid-column:1/-1;grid-row:2}}
`;

const STACK_LABELS = "new MutationObserver(()=>{for(const c of document.querySelectorAll('.stack td:not([data-l])')){let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}).observe(document,{childList:true,subtree:true})";

const CLIENT_COMMON = String.raw`
const D=JSON.parse(document.getElementById('data').textContent);
const MAP={'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'};
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return MAP[c]})}
function ids(r){return '<span>'+esc(r.id)+(r.reqIds&&r.reqIds.length?' · '+esc(r.reqIds.join(', ')):'')+'</span>'+(r.unitOnly?' <span class="badge">unit-only</span>':'')}
function hsCell(h){return h?'<b>'+esc(h.label||'(no label)')+'</b><div><code>'+esc(h.internalName)+'</code></div><div class="src">'+esc(h.object)+'</div>':''}
function crCell(c){return c?'<b>'+esc(c.field)+'</b><div class="src">'+esc(c.where)+'</div>':''}
`;

function page({ title, search, body, data, script }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<meta name="claude:search" content="${search}">
<style>${CSS}</style>
<script>${STACK_LABELS}</script>
</head>
<body>
${body}
<script type="application/json" id="data">${embed(data)}</script>
<script>{${CLIENT_COMMON}${script}}</script>
</body>
</html>
`;
}

// ---------------------------------------------------------------- render-matrix

const MATRIX_BODY = `<header class="band"><div class="in">
<h1>UCA sandbox matrix</h1>
<p class="lead">The requirements each sandbox test checks, by entity: the HubSpot property, the CentralReach property it lands in, and the rule. Case, BCBA and BT/RBT each have their field table, their dashboard-label table and their behaviour checks.</p>
<p class="small">Sources: the Requirements Doc and the Changelog Doc (read 2026-12-15), Sara's metadata workbook (field and dashboard-label sheets), the run sheet and the code as of 2026-12-15; each entity lists its own below. Outcomes of every run, per record and per round, are in the page named <b>UCA Run Ledger</b>.</p>
<div class="bars" id="figs"></div>
</div></header>
<nav class="band"><div class="in" id="nav"></div></nav>
<main id="out"></main>`;

const MATRIX_SCRIPT = String.raw`
function flat(v){if(v==null)return '';if(typeof v!=='object')return String(v);if(Array.isArray(v))return v.map(flat).join('; ');return Object.keys(v).map(function(k){return k+': '+flat(v[k])}).join('; ')}
function fieldRow(r){return '<tr><td>'+esc(r.requirement)+'<div class="meta">'+ids(r)+'</div></td><td>'+hsCell(r.hubspot)+'</td><td>'+crCell(r.centralreach)+'</td><td>'+esc(r.rule)+(r.source?'<div class="src">Source: '+esc(r.source)+'</div>':'')+(r.unitTest?'<div class="src">Unit test: '+esc(r.unitTest)+'</div>':'')+'</td></tr>'}
function checkRow(r){return '<tr><td>'+esc(r.requirement)+'<div class="meta">'+ids(r)+'</div>'+(r.source?'<div class="src">Source: '+esc(r.source)+'</div>':'')+'</td><td>'+esc(r.howTested)+'</td><td>'+esc(r.expected)+(r.unitTest?'<div class="src">Unit test: '+esc(r.unitTest)+'</div>':'')+'</td><td>'+esc(r.round==='both'?'1 and 2':r.round)+'</td></tr>'}
function table(t){var head=t.kind==='checks'?['Requirement','How tested','Expected','Round']:['Requirement','HubSpot property','CentralReach property','Rule'];
 return '<h3 id="'+esc(t.id)+'">'+esc(t.title)+' <span class="small">('+t.rows.length+' rows)</span></h3><div class="scroll"><table class="stack"><thead><tr>'+head.map(function(h){return '<th>'+h+'</th>'}).join('')+'</tr></thead><tbody>'+t.rows.map(t.kind==='checks'?checkRow:fieldRow).join('')+'</tbody></table></div>'}
function notMapped(e){return '<details><summary>Not mapped ('+e.notMapped.length+')</summary><div class="scroll"><table class="stack"><thead><tr><th>Item</th><th>Why</th><th>Source</th></tr></thead><tbody>'+e.notMapped.map(function(n){return '<tr><td>'+esc(n.item)+'</td><td>'+esc(n.why)+'</td><td class="src">'+esc(n.source)+'</td></tr>'}).join('')+'</tbody></table></div></details>'}
function sources(e){return '<details><summary>Sources for '+esc(e.name)+'</summary><ul class="rules">'+Object.keys(e.sources).map(function(k){return '<li><b>'+esc(k)+'</b>: <span class="small">'+esc(flat(e.sources[k]))+'</span></li>'}).join('')+'</ul></details>'}
function testValues(e){var t=D.testValues&&D.testValues[e.key];if(!t)return '';return '<h3 id="'+esc(e.key)+'-test-values">Test values <span class="small">('+t.rows.length+' records)</span></h3>'+(e.key==='case'?'<ul class="rules">'+D.testValues.rules.map(function(r){return '<li>'+esc(r)+'</li>'}).join('')+'</ul><p class="small">'+esc(D.testValues.source)+'</p>':'<p class="small">Same rules as the Case table.</p>')+'<div class="scroll"><table class="stack"><thead><tr>'+t.columns.map(function(h){return '<th>'+esc(h)+'</th>'}).join('')+'</tr></thead><tbody>'+t.rows.map(function(r){return '<tr>'+r.map(function(c){return '<td>'+esc(c)+'</td>'}).join('')+'</tr>'}).join('')+'</tbody></table></div>'}
function section(e){return '<section class="ent band" id="'+esc(e.key)+'"><div class="in"><h2>'+esc(e.name)+'</h2><p class="small">Built '+esc(e.builtAt)+(e.review?'; reviewed '+esc(e.review.reviewedAt):'')+'</p>'+sources(e)+testValues(e)+e.tables.map(table).join('')+notMapped(e)+'</div></section>'}
document.getElementById('nav').innerHTML=D.entities.map(function(e){return '<a href="#'+esc(e.key)+'">'+esc(e.name)+'</a>'}).join('');
document.getElementById('figs').innerHTML=D.entities.map(function(e){return '<div class="bar"><b>'+esc(e.name)+'</b><span>'+e.tables.map(function(t){return esc(t.title)+' '+t.rows.length}).join(' · ')+'</span><span></span></div>'}).join('');
document.getElementById('out').innerHTML=D.entities.map(section).join('');
`;

export function renderMatrix(model) {
  return page({
    title: "UCA sandbox matrix",
    search: "A requirements reference for a HubSpot to CentralReach integration sandbox test, split by Case, BCBA and BT/RBT. Each table lists the requirement, the HubSpot property, the CentralReach property and the rule, with behaviour checks and a not-mapped list per entity. A plain test matrix or field mapping sheet.",
    body: MATRIX_BODY, data: model, script: MATRIX_SCRIPT,
  });
}

// ---------------------------------------------------------------- render-ledger

const LEDGER_BODY = `<header class="band"><div class="in">
<h1>UCA run ledger</h1>
<p class="lead">The outcome of every field, label and behaviour check, per test record and per round: Round 1 creates brand-new records in NY, CO and NJ, Round 2 updates the same records. Requirements and rules are in the page named <b>UCA Sandbox Matrix</b>.</p>
<p><b>Run rules</b></p>
<ul class="rules">
<li>After every stage update, wait 5 minutes, then re-check every 5 minutes, up to 20 minutes.</li>
<li>Not settled at 20 minutes = FAIL, with the time recorded.</li>
<li>One stage update at a time per record.</li>
<li>Verdicts are PASS, FAIL, NOT PROVEN or NOT RUN. A unit-only row is NOT PROVEN end-to-end.</li>
</ul>
<div class="bars" id="figs"></div>
</div></header>
<nav class="band"><div class="in"><div class="controls">
<div class="tabs" id="tabs" role="group" aria-label="Entity"></div>
<label for="f-round">Round<select id="f-round"><option value="">Both</option><option value="1">Round 1</option><option value="2">Round 2</option></select></label>
<label for="f-state">State<select id="f-state"><option value="">All</option><option>NY</option><option>CO</option><option>NJ</option></select></label>
<label for="f-verdict">Verdict<select id="f-verdict"><option value="">All</option><option>PASS</option><option>FAIL</option><option>NOT PROVEN</option><option>NOT RUN</option></select></label>
<label for="f-q">Search<input type="search" id="f-q" placeholder="Property, row ID, text"></label>
</div></div></nav>
<main class="band"><div class="in" id="out"></div></main>
<section class="band" id="steps-sec"><div class="in">
<h2>Step windows for App Insights</h2>
<p class="small">One line per step from the settle script's step ledger: the UTC window, the record IDs and the KQL ready to paste. Zeke opens the logs himself in Application Insights (appId <code>${APP_INSIGHTS_APP_ID}</code>).</p>
<div id="steps"></div>
</div></section>`;

const LEDGER_SCRIPT = String.raw`
var VERDICTS=['PASS','FAIL','NOT PROVEN','NOT RUN'];var COLORS={'PASS':'var(--green)','FAIL':'var(--red)','NOT PROVEN':'var(--amber)','NOT RUN':'var(--grey)'};
var F={entity:'case',round:'',state:'',verdict:'',q:''};
function vb(v,label){return '<span class="v v-'+String(v).replace(/ /g,'-').replace(/[^A-Za-z-]/g,'')+'">'+esc(label==null?v:label)+'</span>'}
function chips(c){return '<div class="chips">'+VERDICTS.map(function(v){return vb(v,v+' '+c[v])}).join('')+'</div>'}
function track(c){return '<div class="track">'+VERDICTS.map(function(v){return c[v]?'<span style="width:'+(100*c[v]/c.total)+'%;background:'+COLORS[v]+'" title="'+v+' '+c[v]+'"></span>':''}).join('')+'</div>'}
function hay(def,row){return [def.id,def.reqIds.join(' '),def.requirement,def.table,def.howTested,def.hubspot&&def.hubspot.label,def.hubspot&&def.hubspot.internalName,def.centralreach&&def.centralreach.field,row.expected,row.hubspot,row.centralreach,row.note,row.verdict].join(' ').toLowerCase()}
function keep(def,row){return (!F.verdict||row.verdict===F.verdict)&&(!F.q||hay(def,row).indexOf(F.q)>=0)}
function cells(row){return '<td>'+esc(row.hubspot)+'</td><td>'+esc(row.centralreach)+'</td><td>'+vb(row.verdict)+(row.checkedAt?'<div class="src">'+esc(row.checkedAt)+'</div>':'')+'</td><td>'+esc(row.settleMinutes)+'</td><td>'+esc(row.note)+'</td>'}
var FHEAD=['Requirement','HubSpot property','CentralReach property','Expected','HubSpot actual','CentralReach actual','Verdict','Settle min','Note'];
var CHEAD=['Requirement','How tested','Expected','HubSpot actual','CentralReach actual','Verdict','Settle min','Note'];
function thead(h){return '<thead><tr>'+h.map(function(x){return '<th>'+x+'</th>'}).join('')+'</tr></thead>'}
function fieldRows(e,rows){var last='',out='';rows.forEach(function(row){var d=e.defs[row.rowId];if(!keep(d,row))return;if(d.table!==last){last=d.table;out+='<tr class="grp"><td colspan="9">'+esc(d.table)+'</td></tr>'}
 out+='<tr><td>'+esc(d.requirement)+'<div class="meta">'+ids(d)+'</div></td><td>'+hsCell(d.hubspot)+'</td><td>'+crCell(d.centralreach)+'</td><td>'+esc(row.expected)+'</td>'+cells(row)+'</tr>'});return out}
function checkRows(e,rows){return rows.filter(function(row){return keep(e.defs[row.rowId],row)}).map(function(row){var d=e.defs[row.rowId];return '<tr><td>'+esc(d.requirement)+'<div class="meta">'+ids(d)+'</div></td><td>'+esc(d.howTested)+'</td><td>'+esc(row.expected)+'</td>'+cells(row)+'</tr>'}).join('')}
function idCell(label,v){return '<span>'+label+': '+(v?'<code>'+esc(v)+'</code>':'<span class="small">not yet</span>')+'</span>'}
function record(e,rec){var body=fieldRows(e,rec.rows);if(!body)return '';return '<div class="card"><h4>'+esc(rec.name)+'</h4><div class="ids">'+idCell('HubSpot ID',rec.hubspotId)+idCell('CentralReach ID',rec.crId)+(rec.createdAt?'<span class="small">Created '+esc(rec.createdAt)+'</span>':'')+'</div>'+chips(rec.counts)+'<div class="scroll"><table class="stack wide">'+thead(FHEAD)+'<tbody>'+body+'</tbody></table></div></div>'}
function checks(e,r){var body=checkRows(e,r.checks.rows);if(!body)return '';return '<div class="card"><h4>'+esc(e.name)+' behaviour checks, Round '+esc(r.round)+'</h4>'+chips(r.checks.counts)+'<div class="scroll"><table class="stack wide">'+thead(CHEAD)+'<tbody>'+body+'</tbody></table></div></div>'}
function round(e,r){var recs=r.records.filter(function(x){return !F.state||x.state===F.state}).map(function(x){return record(e,x)}).join('');var c=checks(e,r);if(!recs&&!c)return '';return '<h3>'+esc(e.name)+' · '+esc(r.title)+'</h3>'+chips(r.counts)+recs+c}
function render(){var html=D.entities.filter(function(e){return F.entity==='all'||e.key===F.entity}).map(function(e){var rs=e.rounds.filter(function(r){return !F.round||r.round===F.round}).map(function(r){return round(e,r)}).join('');return rs?'<section id="ent-'+esc(e.key)+'"><h2>'+esc(e.name)+'</h2>'+rs+'</section>':''}).join('');
 document.getElementById('out').innerHTML=html||'<p>No rows match these filters.</p>';
 Array.prototype.forEach.call(document.querySelectorAll('#tabs button'),function(b){b.setAttribute('aria-pressed',String(b.dataset.k===F.entity))})}
function step(s){var kql=s.kqlText?'<div class="controls" style="margin-top:8px"><button type="button" data-copy="1">Copy KQL</button><span class="small">'+esc(s.kqlName)+'</span></div><pre>'+esc(s.kqlText)+'</pre>':'<p class="small">No KQL file for this step.</p>';
 return '<div class="card"><h4>'+esc(s.step)+' '+vb(s.verdict||'NOT RUN')+'</h4><div class="ids"><span>Run '+esc(s.run)+'</span><span>Script '+esc(s.script)+'</span>'+(s.stageUpdate?'<span>Stage update '+esc(s.stageUpdate)+'</span>':'')+'</div>'
 +'<div class="ids"><span>Start <code>'+esc(s.startUtc)+'</code></span><span>End <code>'+esc(s.endUtc)+'</code></span><span>Settled '+esc(s.settled)+'</span><span>Settle min '+esc(s.settleMinutes)+'</span><span>Waited min '+esc(s.waitedMinutes)+'</span></div>'
 +'<div class="ids"><span>HubSpot IDs '+esc((s.hubspotIds||[]).join(', ')||'none')+'</span><span>CentralReach IDs '+esc((s.crIds||[]).join(', ')||'none')+'</span></div>'
 +((s.problems||[]).length?'<ul class="rules">'+s.problems.map(function(p){return '<li>'+esc(typeof p==='string'?p:JSON.stringify(p))+'</li>'}).join('')+'</ul>':'')+kql+'</div>'}
function steps(){var el=document.getElementById('steps');el.innerHTML=D.steps.length?D.steps.map(step).join(''):'<p>No step lines yet. Each stage update run through the settle script adds one here with its window and KQL.</p>';
 el.addEventListener('click',function(ev){var b=ev.target.closest('button[data-copy]');if(!b)return;var pre=b.parentNode.nextElementSibling;
  try{navigator.clipboard.writeText(pre.textContent).then(function(){b.textContent='Copied'},function(){b.textContent='Copy refused: select the text'})}catch(err){b.textContent='Copy refused: select the text'}})}
function figs(){document.getElementById('figs').innerHTML=D.entities.map(function(e){return e.rounds.map(function(r){var c=r.counts;return '<div class="bar"><b>'+esc(e.name)+' · Round '+esc(r.round)+'</b>'+track(c)+'<span class="small">'+VERDICTS.map(function(v){return v+' '+c[v]}).join(' · ')+'</span></div>'}).join('')}).join('')}
function fromHash(){var h=location.hash.slice(1);if(h==='all'||D.entities.some(function(e){return e.key===h}))F.entity=h}
document.getElementById('tabs').innerHTML=[{key:'all',name:'All'}].concat(D.entities).map(function(e){return '<button type="button" data-k="'+esc(e.key)+'">'+esc(e.name)+'</button>'}).join('');
document.getElementById('tabs').addEventListener('click',function(ev){var b=ev.target.closest('button');if(!b)return;F.entity=b.dataset.k;try{history.replaceState(null,'','#'+F.entity)}catch(err){}render()});
['round','state','verdict'].forEach(function(k){document.getElementById('f-'+k).addEventListener('change',function(ev){F[k]=ev.target.value;render()})});
document.getElementById('f-q').addEventListener('input',function(ev){F.q=ev.target.value.trim().toLowerCase();render()});
window.addEventListener('hashchange',function(){fromHash();render()});
fromHash();figs();steps();render();
`;

export function renderLedger(model) {
  return page({
    title: "UCA run ledger",
    search: "A test run ledger for a HubSpot to CentralReach integration sandbox. For each entity, round and test record it lists every field, label and behaviour check with the expected value, the actual values read and a PASS, FAIL, NOT PROVEN or NOT RUN verdict, with filters and search. Also lists step time windows with copyable App Insights KQL.",
    body: LEDGER_BODY, data: model, script: LEDGER_SCRIPT,
  });
}

// ---------------------------------------------------------------- main

function summary(matrix, ledger, orphans) {
  const lines = [];
  for (const e of matrix.entities) lines.push(`${e.name}: ${e.tables.map((t) => `${t.id} ${t.rows.length}`).join(", ")}; not mapped ${e.notMapped.length}`);
  for (const e of ledger.entities) for (const r of e.rounds) {
    lines.push(`${e.name} round ${r.round}: ${r.records.map((x) => x.key).join(", ")} + ${r.checks.rows.length} checks; ` +
      VERDICTS.map((v) => `${v} ${r.counts[v]}`).join(", "));
  }
  lines.push(`Step lines: ${ledger.steps.length}`);
  if (orphans.length) lines.push(`WARNING: ${orphans.length} result key(s) match no row: ${orphans.join(", ")}`);
  return lines.join("\n");
}

export function main() {
  const inputs = loadInputs();
  const matrix = buildMatrixModel(inputs);
  const ledger = buildLedgerModel(inputs);
  fs.writeFileSync(MATRIX_OUT, renderMatrix(matrix));
  fs.writeFileSync(LEDGER_OUT, renderLedger(ledger));
  console.log(summary(matrix, ledger, orphanResults(ledger, inputs.store)));
  console.log(`Wrote ${path.relative(REPO, MATRIX_OUT)} and ${path.relative(REPO, LEDGER_OUT)}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
