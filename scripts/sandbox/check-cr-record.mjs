// Checks CentralReach records against the E2E plan (scripts/sandbox/e2e-plan.mjs) after a push:
// the sandbox test matrix rows "Case -> CR client" (C, CL), "BCBA" (B, BL), "BT/RBT" (T, TL). Every
// expected value comes from expected(set, record, step) in the plan module, built from the same values
// create-test-records.mjs writes, so a create value and its check can never drift (spec rule 7).
//
// READ-ONLY, AND IT READS PRODUCTION. CentralReach has no sandbox: every call here is production.
// Every request goes through guardedFetch, which refuses any method but GET. The one exception is
// the token request: a POST, and only to CR_TOKEN_URL. No HubSpot or Azure call is made. It reads only
// records the run created (its set and hand-made files), the SU-9 lookups and, for --fresh-label-read,
// one fresh test employee given with --cr-id (its last name must hold "Azure Test"). The test records made
// before today (employee 5338681, client 5384589) are never read (Zeke 2026-11-25: fresh records only).
//
// It prints field names, requirement IDs, PASS / FAIL / SKIP, and the expected and actual values of
// the test record's own fields. It never prints a token, a header, a settings value or a raw response,
// and never an SSN value (the SSN line prints its shape only). Before any value is printed it confirms
// the CR record is a test record: the lookup by External System ID = the HubSpot record ID finds it,
// or its last name holds "Azure Test". The coordinator email is compared and printed as a hash only.
//
// Usage (from the repo root; NODE_USE_ENV_PROXY=1):
//   node scripts/sandbox/check-cr-record.mjs --e2e <CHECK>            one check of the run sheet (or E9-*, E10-*):
//       one token; per record: lookup, test-record check, contact, labels (fresh read), metadata,
//       compared with expected(set, record, step); `unmapped` checks run --unmapped save / compare.
//   node scripts/sandbox/check-cr-record.mjs --e2e-workday-check      SU-9: no CR employee holds the Workday values the update steps set
//       (12/04: as an External System ID, the older employees' form, or in field 148668 of a CR employee this run recorded)
//   node scripts/sandbox/check-cr-record.mjs --round N --record bt1|bt2|bcba|case [--step <step>] [--keys]
//       [--cr-id <id>] [--unmapped save|compare]
//       One record. An E2E round (3, 6, 8, 10) takes any step of the plan module (create, u1 or a
//       push ID); a legacy round (1, 2, 4) takes create only. 12/04 (rule 2): an employee is always looked up by
//       External System ID = its HubSpot record ID; its Workday ID is read from field 148668 (the B2 / T2 148668 rows).
//       --workday-id is removed.
//   node scripts/sandbox/check-cr-record.mjs --fresh-label-read [--run] [--cr-id <id>]   row R6-1
// --unmapped save | compare (UW-1, UW-2; risk N1): baselines of the keys the integration does not map,
// shapes and short SHA-256 only, mode-600 file in the OS temp folder; prints the SSN shape line (UW-3).
// Every mode ends with one SUMMARY line (spec rule 6). Exit code 1 when any row FAILs or the run stops.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { createHash } from "node:crypto";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { unsendableSsnKey } from "../../src/lib/mappedState.mjs";
import * as P from "./e2e-plan.mjs";

const TEST_MARKER = "Azure Test";
// E2E_ROUNDS_DIR: the offline tests point it at a temporary folder.
const ROUNDS_DIR = process.env.E2E_ROUNDS_DIR || "docs/workstreams/architecture-update/sandbox-rounds";
const readRoundJson = (file) => {
  try {
    return JSON.parse(readFileSync(resolve(ROUNDS_DIR, file), "utf8"));
  } catch {
    return null;
  }
};

// ---- Settings (names only are ever printed) ----
const SETTING_NAMES = ["CR_CLIENT_ID", "CR_CLIENT_SECRET", "CR_API_KEY", "CR_BASE_URL", "CR_TOKEN_URL"];
function loadSettings() {
  let values;
  try {
    values = JSON.parse(readFileSync(resolve("local.settings.json"), "utf8"))?.Values || {};
  } catch {
    // The parser's own message can quote the file, so it is not passed on.
    throw new Error("local.settings.json could not be read as JSON (run from the repo root).");
  }
  const missing = SETTING_NAMES.filter((name) => !String(values[name] ?? "").trim());
  if (missing.length) throw new Error(`Missing in local.settings.json Values: ${missing.join(", ")}`);
  return Object.fromEntries(SETTING_NAMES.map((name) => [name, String(values[name]).trim()]));
}

// ---- Read-only HTTP ----
let SETTINGS;
let token;
let crCalls = 0;

// The only door to the network. GET anywhere; POST only to the token URL; nothing else.
export function guardedFetch(url, init = {}) {
  const method = String(init.method || "GET").toUpperCase();
  const isTokenRequest = method === "POST" && Boolean(SETTINGS?.CR_TOKEN_URL) && url === SETTINGS.CR_TOKEN_URL;
  if (method !== "GET" && !isTokenRequest) {
    throw new Error(`Refused a ${method}: this script is read-only (CentralReach is production).`);
  }
  // A fetch error can quote the URL (a settings value), so only a plain message goes on.
  crCalls += 1;
  return fetch(url, { ...init, method }).catch(() => {
    throw new Error(`A ${method} got no answer (network, proxy or URL; is NODE_USE_ENV_PROXY=1 set?).`);
  });
}

async function getToken() {
  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: SETTINGS.CR_CLIENT_ID,
    client_secret: SETTINGS.CR_CLIENT_SECRET,
    scope: "cr-api"
  });
  const res = await guardedFetch(SETTINGS.CR_TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: body.toString()
  });
  const data = res.ok ? await res.json().catch(() => null) : null;
  if (!data?.access_token) throw new Error(`Token request failed (HTTP ${res.status}).`);
  return data.access_token;
}

// pathTemplate is what an error names (no IDs from settings, no body). 404 gives null.
// extraHeaders: the fresh label read's no-cache headers (src/lib/centralReachClient.mjs).
export async function crGet(path, pathTemplate, extraHeaders = {}) {
  // PHASE C: a path naming a record from before today (employee 5338681, client 5384589) is never read.
  if (P.NEVER_TOUCH_CR_IDS.some((id) => new RegExp(`(^|/)${id}(/|\\?|$)`).test(path))) throw new Error(`Refused GET ${pathTemplate}: a test record from before today is never touched (Zeke 2026-11-25).`);
  const url = `${SETTINGS.CR_BASE_URL.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
  const res = await guardedFetch(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}`, "x-api-key": SETTINGS.CR_API_KEY, Accept: "application/json", ...extraHeaders }
  });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`GET ${pathTemplate} -> HTTP ${res.status}`);
  const text = await res.text();
  try {
    return text ? JSON.parse(text) : null;
  } catch {
    throw new Error(`GET ${pathTemplate} answered with a body that is not JSON.`);
  }
}

// ---- --unmapped (UW-1, UW-2; risk N1) ----
// The keys of `contact` the integration maps (read spelling, camelCase). Everything else is "unmapped".
const MAPPED_READ_KEYS = {
  employee: ["contactId", "externalSystemId", "firstName", "lastName", "gender", "dateOfBirth", "primaryEmail",
    "addressLine1", "addressLine2", "city", "stateProvince", "zipPostalCode", "phoneCell"],
  client: ["contactId", "externalSystemId", "firstName", "lastName", "gender", "dateOfBirth", "primaryEmail",
    "phoneCell", "addressLine1", "addressLine2", "city", "stateProvince", "zipPostalCode", "guardianFirstName",
    "guardianLastName"]
};
function shapeOf(value) {
  if (value === null || value === undefined) return "null";
  if (Array.isArray(value)) return `list(${value.length})`;
  if (typeof value === "object") return `object(${Object.keys(value).length})`;
  if (typeof value === "string") return `text(${value.length})`;
  return typeof value;
}
const isEmpty = (v) => v === null || v === undefined || v === "" || (Array.isArray(v) && !v.length);

// Row UW-3 (the SSN guard, apply-recheck 2026-11-24): the same rule as the build's guard
// (unsendableSsnKey, src/lib/mappedState.mjs). Prints the result only, never the value: absent,
// blank, sendable (9 digits or 3-2-4), or NOT SENDABLE (every core update of this record would end
// `error` CR_EMPLOYEE_READ_FAILED / CR_CLIENT_READ_FAILED naming contact.ssn: stop, tell Zeke).
function ssnShapeLine(kind, c) {
  const keys = Object.keys(c).filter((k) => k.toLowerCase() === "ssn");
  if (!keys.length) return "SSN shape: absent (sendable)";
  if (keys.every((k) => c[k] === null || c[k] === undefined || c[k] === "")) return "SSN shape: blank (sendable)";
  const bad = unsendableSsnKey(c);
  return bad
    ? `SSN shape: NOT SENDABLE (contact.${bad}, ${shapeOf(c[bad])}): a core update would end error ` +
      `${kind === "client" ? "CR_CLIENT_READ_FAILED" : "CR_EMPLOYEE_READ_FAILED"}. STOP (run sheet S0, UW-3)`
    : "SSN shape: filled, 9 digits or 3-2-4 (sendable)";
}
const digest = (v) => createHash("sha256").update(JSON.stringify(v ?? null)).digest("hex").slice(0, 16);

function unmappedCheck(kind, crId, contactAnswer, mode) {
  const c = contactAnswer?.contact && typeof contactAnswer.contact === "object" ? contactAnswer.contact : contactAnswer || {};
  const mapped = new Set(MAPPED_READ_KEYS[kind].map((k) => k.toLowerCase()));
  const now = Object.fromEntries(Object.entries(c).filter(([k]) => !mapped.has(k.toLowerCase()))
    .map(([k, v]) => [k, { shape: shapeOf(v), hash: digest(v), empty: isEmpty(v) }]));
  const file = join(tmpdir(), `cr-unmapped-baseline-${kind}-${crId}.json`);
  console.log(ssnShapeLine(kind, c));
  if (mode === "save") {
    writeFileSync(file, JSON.stringify(now, null, 2), { mode: 0o600 });
    const filled = Object.entries(now).filter(([, x]) => !x.empty).map(([k, x]) => `${k}:${x.shape}`);
    console.log(`Baseline of ${Object.keys(now).length} unmapped keys saved (shapes and short hashes only): ${file}`);
    console.log(`Filled now: ${filled.join(", ") || "none"}`);
    if (!filled.length) {
      console.log("No unmapped key holds a value: set the markers on the CR screen first (UW-1 / UW-2), then save again.");
      process.exitCode = 1;
    }
    return;
  }
  if (!existsSync(file)) throw new Error(`No baseline for ${kind} ${crId}: run --unmapped save before the push.`);
  const before = JSON.parse(readFileSync(file, "utf8"));
  let lost = 0;
  console.log("key | result | shape before -> after");
  for (const key of [...new Set([...Object.keys(before), ...Object.keys(now)])].sort()) {
    const b = before[key];
    const a = now[key];
    let result = "equal";
    if (!a) result = b.empty ? "equal (absent, was empty)" : "ABSENT";
    else if (!b) result = "new key";
    else if (b.hash !== a.hash) result = !b.empty && a.empty ? "BLANKED" : "CHANGED";
    if (["ABSENT", "BLANKED", "CHANGED"].includes(result)) lost += 1;
    console.log(`  ${key} | ${result} | ${b?.shape ?? "-"} -> ${a?.shape ?? "-"}`);
  }
  console.log(`\nUNMAPPED_KEPT = ${lost ? "no" : "yes"}${lost ? ` (${lost} key(s) blanked, changed or absent: STOP, run sheet stop rule N1)` : ""}`);
  if (lost) process.exitCode = 1;
}

// ---- Reading the answers ----
// Other spellings tried for a core field. The employee GET is known to use camelCase under
// `contact` (contact.externalSystemId, contact.primaryEmail). The client read is not known (O-35).
const ALIASES = {
  phonecell: ["cellphone", "mobilephone"],
  zippostalcode: ["zipcode", "postalcode", "zip"],
  stateprovince: ["state"],
  addressline1: ["address1"],
  addressline2: ["address2"],
  dateofbirth: ["dob", "birthdate"],
  primaryemail: ["email"]
};

// Every primitive in the answer as { path, key, value }.
function flatten(node, path = "", out = []) {
  if (Array.isArray(node)) node.forEach((item, i) => flatten(item, `${path}[${i}]`, out));
  else if (node && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) {
      const next = path ? `${path}.${key}` : key;
      if (value !== null && typeof value === "object") flatten(value, next, out);
      else out.push({ path: next, key, value });
    }
  }
  return out;
}

// Key names only, arrays collapsed to [], no values.
function keyPaths(node, path = "", out = new Set()) {
  if (Array.isArray(node)) {
    out.add(`${path}[]`);
    node.forEach((item) => keyPaths(item, `${path}[]`, out));
  } else if (node && typeof node === "object") {
    for (const [key, value] of Object.entries(node)) {
      const next = path ? `${path}.${key}` : key;
      out.add(next);
      keyPaths(value, next, out);
    }
  }
  return out;
}

// The field with this name (any case, or an alias), on the shortest path. null when absent.
export function findField(answer, field) {
  const names = [field.toLowerCase(), ...(ALIASES[field.toLowerCase()] || [])];
  const leaves = flatten(answer).filter((leaf) => !leaf.path.includes("["));
  for (const name of names) {
    const hits = leaves.filter((leaf) => leaf.key.toLowerCase() === name);
    if (hits.length) return hits.sort((a, b) => a.path.length - b.path.length)[0];
  }
  return null;
}

// GET /contacts/{id}/labels. Same reading as readLabelIds in src/lib/centralReachClient.mjs.
export function readLabelIds(data) {
  const list = Array.isArray(data) ? data : data?.labels ?? data?.labelIds ?? data?.results;
  if (!Array.isArray(list)) return null;
  const ids = list.map((item) => Number(item && typeof item === "object" ? item.labelId : item));
  return ids.every((id) => Number.isInteger(id) && id > 0) ? ids : null;
}

// The metadata answer's shape is not confirmed. Any object with a fieldId (or a direct child that
// has one) and a key holding "value" is read as one field. Returns a Map, or null when none found.
function readMetadata(data) {
  const fields = new Map();
  const idOf = (node) => {
    const own = Object.keys(node).find((k) => /^(fieldid|metadatafieldid)$/i.test(k));
    if (own) return node[own];
    const child = Object.values(node).find((v) => v && typeof v === "object" && !Array.isArray(v) &&
      Object.keys(v).some((k) => /^(fieldid|metadatafieldid)$/i.test(k)));
    return child ? idOf(child) : undefined;
  };
  const valueOf = (node) => {
    let seen;
    for (const [key, value] of Object.entries(node)) {
      if (!/value$/i.test(key) || /default/i.test(key)) continue;
      const text = value && typeof value === "object" ? valueOf(value) : value == null ? "" : String(value);
      if (text !== undefined) seen = seen && seen.trim() ? seen : text;
    }
    return seen;
  };
  const walk = (node) => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== "object") return;
    const id = idOf(node);
    const value = valueOf(node);
    // The outer object is read first and wins over a nested definition of the same field.
    if (/^\d+$/.test(String(id ?? "")) && value !== undefined && !fields.has(Number(id))) {
      fields.set(Number(id), value);
    }
    Object.values(node).forEach(walk);
  };
  walk(data);
  return fields.size ? fields : null;
}

// ---- Comparing ----
const STATE_CODES = { "new york": "ny", colorado: "co", "new jersey": "nj" };
// C10 / B11 (finding M5): every line of a 138851 / 140495 value that is not a plain name (any "@", ".",
// digit or other mark) becomes "sha256:<hash of that exact line>", before the compare and before printing.
const COORDINATOR_FIELDS = new Set([138851, 140495]);
const hashEmailLines = (value) => String(value ?? "").split("\n")
  .map((line) => (/^[A-Za-z' -]{0,40}$/.test(line) ? line : `sha256:${createHash("sha256").update(line).digest("hex")}`)).join("\n");
// PHASE C (FZ-1 leg; ledger F-07d): the SHA-256 of a whole 138851 / 140495 value (CRLF read as LF), against the read-back's
// valueHash of the value src sends for a non-test owner. Only the hash is ever printed.
export const fullValueHash = (value) => `sha256:${createHash("sha256").update(String(value ?? "").replace(/\r\n/g, "\n")).digest("hex")}`;
function normalize(value, kind) {
  if (kind === "exact" || kind === "coordinator") return String(value ?? ""); // line breaks and spaces kept
  const text = String(value ?? "").trim().replace(/\s+/g, " ");
  if (kind === "ci") return text.toLowerCase();
  // The code sends exactly the 10 digits (decision 46), so a leading 1 in CR is a FAIL.
  if (kind === "digits") return text.replace(/\D+/g, "");
  if (kind === "state") return STATE_CODES[text.toLowerCase()] || text.toLowerCase();
  if (kind === "gender") return ({ m: "male", f: "female" })[text.toLowerCase()] || text.toLowerCase();
  if (kind === "date") {
    const ms = text.match(/\/Date\((-?\d+)/); // ServiceStack date form
    if (ms) return new Date(Number(ms[1])).toISOString().slice(0, 10);
    const us = text.match(/^(\d{2})\/(\d{2})\/(\d{4})/);
    if (us) return `${us[3]}-${us[1]}-${us[2]}`;
    return text.slice(0, 10);
  }
  return text;
}


const EXCLUDED_TOTALS = ["18", "12", "24", "2"]; // C20: never an excluded total
const counts = { PASS: 0, FAIL: 0, SKIP: 0, "NOT PROVEN": 0, "NOT RUN": 0 }; // FIX PASS M5: NOT PROVEN (set-up changed) is its own count
const rowCounts = new Map();
const touched = new Set();
// One line per (row, record): `STATUS <row> <where> <text>`. `row` feeds the per-row summary.
const report = (status, row, text, where = "") => {
  counts[status] += 1;
  const c = rowCounts.get(row) ?? { PASS: 0, FAIL: 0, SKIP: 0, "NOT PROVEN": 0, "NOT RUN": 0 };
  c[status] += 1;
  rowCounts.set(row, c);
  console.log(`${status} ${row}${where ? ` ${where}` : ""} ${text}`);
};

export function checkValue(id, label, rowIn, found, where) {
  let row = rowIn;
  const raw = found === null || found === undefined ? "" : String(found);
  if (row.kind === "coordinatorHash") {
    const got = raw === "" ? "" : fullValueHash(raw);
    report(got === row.want ? "PASS" : "FAIL", id, `${label}: expected "${row.want}" actual "${got}" (full-value hash)`, where);
    return;
  }
  const coordinator = row.kind === "coordinator" || COORDINATOR_FIELDS.has(row.fieldId);
  const got = coordinator ? hashEmailLines(raw) : raw; // never print the address
  if (coordinator) row = { ...row, kind: "coordinator" };
  const pass = normalize(got, row.kind) === normalize(row.want, row.kind);
  const note = row.kind === "hours" && EXCLUDED_TOTALS.includes(got.trim()) ? " (an excluded total)" : "";
  report(pass ? "PASS" : "FAIL", id, `${label}: expected "${row.want}" actual "${got}"${note}`, where);
}

function checkLabels(id, held, row, where) {
  const heldSet = new Set(held);
  const missing = row.want.filter((x) => !heldSet.has(x));
  const unexpected = row.group.filter((x) => !row.want.includes(x) && heldSet.has(x));
  const text = `labels: expected [${row.want.join(", ")}] actual [${row.group.filter((x) => heldSet.has(x)).concat(row.want.filter((x) => heldSet.has(x) && !row.group.includes(x))).join(", ")}]` +
    (missing.length ? ` missing [${missing.join(", ")}]` : "") + (unexpected.length ? ` must not hold [${unexpected.join(", ")}]` : "");
  report(missing.length || unexpected.length ? "FAIL" : "PASS", id, text, where);
}

function summary(mode, id) {
  if (rowCounts.size) {
    console.log("\nPer row:");
    for (const [row, c] of rowCounts) console.log(`  ${row}: PASS ${c.PASS} / FAIL ${c.FAIL} / SKIP ${c.SKIP}${c["NOT PROVEN"] ? ` / NOT PROVEN ${c["NOT PROVEN"]}` : ""}${c["NOT RUN"] ? ` / NOT RUN ${c["NOT RUN"]}` : ""}`);
  }
  const code = counts.FAIL || process.exitCode ? 1 : 0;
  console.log(`\nSUMMARY ${mode} ${id ?? "-"}: PASS ${counts.PASS}, FAIL ${counts.FAIL}, SKIP ${counts.SKIP}, NOT PROVEN ${counts["NOT PROVEN"]}, NOT RUN ${counts["NOT RUN"]}; records [${[...touched].join(", ")}]; ` +
    `HubSpot calls 0; CentralReach calls ${crCalls}; exit ${code}`);
  process.exitCode = code;
}

// ---- --fresh-label-read (row R6-1) ----
// The integration's fresh label read (src/lib/centralReachClient.mjs FRESH_LABEL_READ_HEADERS and
// readContactLabelIds: both headers and a throwaway `_t` on ONE request). Copied, not imported: that
// module is not exported this constant. Only a fresh test employee given with --cr-id.
const FRESH_LABEL_READ_HEADERS = { "Cache-Control": "no-cache", Pragma: "no-cache" };
async function freshLabelRead(args) {
  const crIdArg = args.includes("--cr-id") ? args[args.indexOf("--cr-id") + 1] : undefined;
  if (crIdArg !== undefined && !/^\d+$/.test(crIdArg)) throw new Error("--cr-id must be digits.");
  if (crIdArg === undefined) throw new Error("--fresh-label-read needs --cr-id <fresh test employee> (E3.5: the NY-W BT/RBT 1); 5338681 is not used (fresh records only).");
  if (P.NEVER_TOUCH_CR_IDS.includes(crIdArg)) throw new Error(`CR ${crIdArg} is a test record from before today: never touched (Zeke 2026-11-25).`);
  // M3 (review 2): the --cr-id must be recorded as the CR ID of one of this run's employee records.
  const binding = bindCrIdToRun(crIdArg);
  if (binding.problems.length) throw new Error(binding.problems.join("; "));
  const target = crIdArg;
  if (!args.includes("--run")) {
    console.log(`DRY RUN (R6-1): would request a token${crIdArg ? ", confirm employee " + target + " is a test record (last name holds Azure Test)" : ""}, then ONE GET /contacts/${target}/labels?_t=<ms> ` +
      "with Cache-Control: no-cache and Pragma: no-cache (2 CentralReach calls, read-only). Nothing was sent. " +
      "Label testing resumed (the client, 2026-11-25: \"resume\"); add --run at E3.5.");
    return;
  }
  SETTINGS = loadSettings();
  token = await getToken();
  if (crIdArg) {
    const contact = await crGet(`/contacts/employee/${target}`, "/contacts/employee/{id}");
    const root = contact?.contact && typeof contact.contact === "object" ? contact : { contact };
    const esid = String(findField(root, "externalSystemId")?.value ?? "");
    if (!String(findField(root, "lastName")?.value ?? "").includes(TEST_MARKER) || !binding.match.esids.includes(esid)) {
      report("FAIL", "R6-1", `CR ${target} is not confirmed as this run's test employee ${binding.match.key} (marker and External System ID): no label read, nothing printed`);
      return;
    }
  }
  const url = `${SETTINGS.CR_BASE_URL.replace(/\/+$/, "")}/contacts/${target}/labels?_t=${Date.now()}`;
  const res = await guardedFetch(url, {
    method: "GET",
    headers: { Authorization: `Bearer ${token}`, "x-api-key": SETTINGS.CR_API_KEY, Accept: "application/json",
      ...FRESH_LABEL_READ_HEADERS }
  });
  const body = res.ok ? await res.json().catch(() => null) : null;
  const held = readLabelIds(body);
  const pass = res.status === 200 && held !== null;
  report(pass ? "PASS" : "FAIL", "R6-1", `combined fresh label read (headers + _t) on test employee ${target}: ` +
    `HTTP ${res.status}, ${held ? `labels [${held.join(", ")}]` : "answer is not a readable label list"}`);
  console.log("R6-2 (the screen-edit case) runs at E3.5 with test-cr-label-read-lag.mjs --part 2 --run --cr-id <same> (label testing resumed).");
  if (!pass) process.exitCode = 1;
}

// ---- PHASE C: decoys never reach CentralReach (guide exclusions; matrix "Exclusions", C10, B5, B13) ----
// The round file saves the decoy property NAMES a set's --decoys PATCHes wrote (out.decoys[record].done). The values
// with a unique text are judged: care_coordinator_name "Azt Decoy Coordinator <N>", dob 3/9/1975 (the BCBA's real date
// is never 1975-03-09), and any text decoy "AzT decoy <N>". Option / date / number / boolean decoys have no unique value:
// their own field rows judge them. Values are never printed, only the property names.
export function decoyNeedles(round, decoys) {
  if (!decoys || typeof decoys !== "object") return {};
  const n = String(round);
  const special = ["care_coordinator_name", "dob"];
  return Object.fromEntries(Object.entries(decoys).map(([record, d]) => {
    const done = Array.isArray(d?.done) ? d.done : [];
    return [record, [
      ...(done.includes("care_coordinator_name") ? [{ label: "care_coordinator_name", re: new RegExp(`\\bazt decoy coordinator ${n}\\b`, "i") }] : []),
      ...(done.includes("dob") ? [{ label: "dob", date: "1975-03-09" }] : []),
      ...(done.some((x) => !special.includes(x)) ? [{ label: "decoy text", re: new RegExp(`\\bazt decoy ${n}\\b`, "i") }] : [])]];
  }));
}
const leafStrings = (v, out = []) => {
  if (v instanceof Map) for (const x of v.values()) leafStrings(x, out);
  else if (Array.isArray(v)) for (const x of v) leafStrings(x, out);
  else if (v && typeof v === "object") for (const x of Object.values(v)) leafStrings(x, out);
  else if (v !== null && v !== undefined) out.push(String(v));
  return out;
};
// The needle labels found anywhere in the contact answer or the metadata values; [] = none.
export function decoyHits(contactRoot, metadata, needles = []) {
  const values = [...leafStrings(contactRoot), ...leafStrings(metadata)];
  return needles.filter((d) => values.some((v) => (d.re ? d.re.test(v) : normalize(v, "date") === d.date))).map((d) => d.label);
}
// CAT-NONE on a hand-made record that reaches CentralReach (matrix CAT-NONE: "each hand-made record that reaches
// CentralReach"): none of the 56 non-sendable catalogue IDs; Admin 1052549 allowed on a BCBA (its contact form). No FZ-2
// write touches a hand-made record.
export function handmadeCatNoneRow(object) {
  const group = P.CAT_NONE_IDS.filter((id) => !(object === "bcba" && id === P.CAT_NONE_ADMIN));
  return { type: "labels", want: [], group, src: ["CAT-NONE"] };
}

// ---- One CR record against its rows ----
const KIND = { deal: "client", case: "client", bcba: "employee", bt1: "employee", bt2: "employee", bt: "employee" };
export const freshLabels = (crId) => crGet(`/contacts/${crId}/labels?_t=${Date.now()}`, "/contacts/{id}/labels", FRESH_LABEL_READ_HEADERS);

// Lookup, test-record check, reads, compare. `rows` is a function of nothing (already built) or null
// (unmapped save only). Returns false when the record is not confirmed (nothing compared).
// 12/04 (rule 2): externalId is the HubSpot record ID (P.externalIdOf); no Workday-ID lookup any more.
// FIX PASS M5: a pre-read row (CentralReach isActive before an Active-expecting leg). want true: anything else is NOT PROVEN
// (set-up changed), saved for the leg's checks; want "record": created Inactive on purpose, recorded only.
// REBIND M8: every pre-read is logged (row, time, verdict): create-test-records refuses the leg without a log entry
// newer than the last push write.
function logPreRead(row, verdict, check) {
  const log = readRoundJson(P.PREREAD_LOG_FILE) ?? {};
  log[row] = { at: new Date().toISOString(), verdict, check };
  mkdirSync(resolve(ROUNDS_DIR), { recursive: true });
  writeFileSync(resolve(ROUNDS_DIR, P.PREREAD_LOG_FILE), JSON.stringify(log, null, 2));
}
function preReadRow(id, row, found, at) {
  const got = String(found ?? "").trim().toLowerCase();
  if (row.preRead.want === "chain") {
    // FINAL M9 (W-CHAIN-T): RECORDED; found Inactive, any isActive verdict of the leg's checks is NOT PROVEN (saved), the leg still runs.
    // 12/15 (E13-PRE-SIG): chainWant "false": the set-up value is isActive false (NJW-T before INS-X1 / INS-X2); anything else
    // makes those rows NOT PROVEN the same way.
    const chainWant = String(row.preRead.chainWant ?? "true");
    logPreRead(row.preRead.row, "RECORDED", row.preRead.check);
    if (got !== chainWant) {
      const saved = readRoundJson(P.PREREAD_FILE) ?? {};
      saved[row.preRead.key] = P.preReadEntry({ push: row.preRead.check, row: row.preRead.row, source: "CentralReach isActive", legChecks: row.preRead.legChecks,
        ...(chainWant !== "true" ? { found: `isActive "${got}", not ${chainWant}` } : {}) });
      mkdirSync(resolve(ROUNDS_DIR), { recursive: true });
      writeFileSync(resolve(ROUNDS_DIR, P.PREREAD_FILE), JSON.stringify(saved, null, 2));
    }
    return report("SKIP", id, `RECORDED isActive "${got}" before ${row.preRead.row} (${chainWant === "true" ? "W-CHAIN-T" : `set-up value ${chainWant}`}: recorded, not judged${got !== chainWant ? `; isActive rows of ${row.preRead.legChecks.join(", ")} are NOT PROVEN (set-up changed)` : ""})`, at);
  }
  if (row.preRead.want === "record") {
    logPreRead(row.preRead.row, "RECORDED", row.preRead.check);
    return report("SKIP", id, `RECORDED isActive "${got}" before ${row.preRead.row} (created Inactive on purpose; the HubSpot \`inactive\` pre-read decides)`, at);
  }
  if (got === "true") {
    logPreRead(row.preRead.row, "PASS", row.preRead.check);
    return report("PASS", id, `isActive "true" before ${row.preRead.row} (the leg may run)`, at);
  }
  logPreRead(row.preRead.row, "NOT PROVEN", row.preRead.check);
  const saved = readRoundJson(P.PREREAD_FILE) ?? {};
  saved[row.preRead.key] = P.preReadEntry({ push: row.preRead.check, row: row.preRead.row, source: "CentralReach isActive", legChecks: row.preRead.legChecks });
  mkdirSync(resolve(ROUNDS_DIR), { recursive: true });
  writeFileSync(resolve(ROUNDS_DIR, P.PREREAD_FILE), JSON.stringify(saved, null, 2));
  report("NOT PROVEN", id, `isActive "${got}" before ${row.preRead.row}: set-up changed; the isActive rows of ${row.preRead.legChecks.join(", ")} are NOT PROVEN (recorded)`, at);
}
async function checkRecord({ kind, hsId, externalId, crIdOverride, rows, unmapped, where, showKeys = false, decoys = [], activeDowngrade = null }) {
  const lookup = await crGet(`/contacts/${kind}/byExternalSystemId?ExternalSystemId=${encodeURIComponent(externalId)}`, `/contacts/${kind}/byExternalSystemId`);
  const lookedUpId = /^\d+$/.test(String(lookup?.contact?.contactId ?? "")) ? String(lookup.contact.contactId) : null;
  const crId = crIdOverride || lookedUpId;
  const at = `${where} hs:${hsId} cr:${crId ?? "-"}`;
  if (!crId) {
    report("FAIL", kind === "client" ? "C5" : "B2/T2", `no CR ${kind} holds External System ID ${externalId}`, `${where} hs:${hsId} cr:-`);
    return false;
  }
  // S4: the lookup hit is decided BEFORE the contact GET: a --cr-id the lookup does not return is never read.
  if (lookedUpId === null || lookedUpId !== crId) {
    report("FAIL", "test-record", `CR ${crId} is not the record the External System ID lookup returns: not read, nothing compared, no value printed`, at);
    return false;
  }
  touched.add(`cr:${crId}`);
  const contact = await crGet(`/contacts/${kind}/${crId}`, `/contacts/${kind}/{id}`);
  if (!contact) { report("FAIL", "read", `GET /contacts/${kind}/{id} answered 404`, at); return false; }
  const root = contact?.contact && typeof contact.contact === "object" ? contact : { contact };
  const lastName = findField(root, kind === "client" ? "LastName" : "lastName");
  // Review 2a finding 2: BOTH the External System ID lookup hit (it returns this CR record) AND the "Azure
  // Test" marker in the last name, before any value is compared or printed. A lookup hit without the
  // marker could be a real person: only that fact is printed (no name, no value) and the row FAILs.
  const lookupHit = lookedUpId !== null && lookedUpId === crId;
  const hasMarker = String(lastName?.value ?? "").includes(TEST_MARKER);
  if (!lookupHit || !hasMarker) {
    report("FAIL", "test-record", !lookupHit
      ? `CR ${crId} is not the record the External System ID lookup returns: not confirmed as a test record; nothing compared, no value printed`
      : `the External System ID lookup found a CR ${kind} without the "${TEST_MARKER}" marker: not a confirmed test record; nothing compared, no value printed`, at);
    return false;
  }
  if (unmapped) {
    console.log(`${where} cr:${crId} --unmapped ${unmapped}:`);
    unmappedCheck(kind, crId, contact, unmapped);
  }
  if (!rows) return true;
  const labelAnswer = await freshLabels(crId);
  let metaAnswer = await crGet(`/contacts/${crId}/metadata`, "/contacts/{id}/metadata");
  if (metaAnswer === null && kind === "client") metaAnswer = await crGet(`/contacts/client/${crId}/metadata`, "/contacts/client/{id}/metadata");
  const held = readLabelIds(labelAnswer);
  const metadata = readMetadata(metaAnswer);
  // PHASE C: the set's decoys (round file) never reach CentralReach; names only, no value printed.
  if (decoys.length) {
    const hits = decoyHits(root, metadata, decoys);
    report(hits.length ? "FAIL" : metadata ? "PASS" : "SKIP", "decoys (guide exclusions)", hits.length
      ? `decoy value of ${hits.join(", ")} found in CentralReach (value not printed)`
      : `no decoy value (${decoys.map((d) => d.label).join(", ")}) in the ${kind} answer${metadata ? " or its metadata" : "; metadata answer not read"}`, at);
  }
  let keys = showKeys || !metadata || !held;
  for (const [id, list] of Object.entries(rows)) {
    for (const row of Array.isArray(list) ? list : [list]) {
      if (row.type === "skip") report("SKIP", id, row.reason, at);
      else if (row.type === "screen") report("SKIP", id, `SCREEN: ${row.reason}`, at);
      else if (row.type === "lookup") report(lookedUpId === crId ? "PASS" : "FAIL", id, `lookup by External System ID ${externalId}: expected "${crId}" actual "${lookedUpId ?? ""}"`, at);
      else if (row.type === "core") {
        const hit = findField(root, row.field);
        if (!hit) { keys = true; report(row.field === "isActive" ? "NOT PROVEN" : "SKIP", id, `${row.field}: no such key in the ${kind} answer (see the key names)`, at); }
        else if (row.preRead) preReadRow(id, row, hit.value, at);
        else if (row.field === "isActive" && activeDowngrade) {
          // FIX PASS M5: an Active-expecting row on an employee a pre-read (or HubSpot `inactive`) showed Inactive.
          const got = String(hit.value ?? "");
          const verdict = P.activeVerdict(normalize(got, row.kind) === normalize(row.want, row.kind), row.want, activeDowngrade);
          report(verdict, id, `isActive: expected "${row.want}" actual "${got}"${verdict === "NOT PROVEN" ? `; ${activeDowngrade.reason}` : ""}`, at);
        } else checkValue(id, row.field, row, hit.value, at);
      } else if (row.type === "meta") {
        if (!metadata) report("SKIP", id, `Meta ${row.fieldId}: metadata answer not read`, at);
        else checkValue(id, `Meta ${row.fieldId}`, row, metadata.get(row.fieldId), at);
      } else if (row.type === "labels") {
        if (!held) report("SKIP", id, "labels answer not read", at);
        else checkLabels(id, held, row, at);
      }
    }
  }
  if (held) {
    const all = Object.values(rows).flat().filter((r) => r?.type === "labels");
    const expectedIds = new Set(all.flatMap((r) => r.want));
    const checked = new Set(all.flatMap((r) => r.group));
    const extra = held.filter((x) => !expectedIds.has(x));
    console.log(`  ${at} labels held [${held.join(", ")}]; extra in a checked group [${extra.filter((x) => checked.has(x)).join(", ")}]; ` +
      `extra, not checked [${extra.filter((x) => !checked.has(x)).join(", ")}]`);
  }
  if (keys) {
    for (const [name, answer] of [[`GET /contacts/${kind}/{id}`, contact], ["GET /contacts/{id}/labels", labelAnswer], ["GET /contacts/{id}/metadata", metaAnswer]]) {
      console.log(`  Key names of ${name} (no values):`);
      console.log(answer === null ? "    (404 or empty)" : [...keyPaths(answer)].map((k) => `    ${k}`).join("\n"));
    }
  }
  return true;
}

export async function openSession() {
  if (token) return;
  SETTINGS = loadSettings();
  token = await getToken();
}

// ---- --e2e <CHECK> (spec 5.1) ----
async function e2eCheck(checkId) {
  const check = P.CHECKS[checkId];
  const logCtx = P.pushLogContext(readRoundJson("e2e-pushes.json"));
  const handmade = readRoundJson("handmade-e2e.json")?.ids ?? {};
  // Spec 5.2: case_status / staffing_status / active_cases_count as HubSpot holds them (saved by --e2e-status).
  const held = readRoundJson("e2e-hubspot-state.json") ?? {};
  const preReads = readRoundJson(P.PREREAD_FILE) ?? {}; // FIX PASS M5
  // 12/15 (item 5): a PROMOTE-TICK FAIL saved by --e2e-status at an earlier check: the record is not judged here (NOT
  // PROVEN, set-up changed; no CentralReach call for it).
  const promoteTicks = readRoundJson(P.PROMOTE_TICK_FILE) ?? {};
  const hubspotStateOf = (setId) => Object.fromEntries(Object.entries(held).filter(([k]) => k.startsWith(`${setId}.`)).map(([k, v]) => [k.split(".")[1], v]));
  console.log(`\nCheck ${checkId} (step ${check.step}). Read-only GETs.`);
  const failsBefore = counts.FAIL;
  await openSession();
  const unmappedFor = (r) => (check.unmapped && (check.unmappedRecords ?? check.records).some((u) => u.set === r.set && u.record === r.record) ? check.unmapped : null);
  // G0-18 false (12/16): the rows whose leg HubSpot cannot hold are recorded NOT RUN, with the reason.
  for (const n of check.notRun ?? []) report("NOT RUN", n.row, n.text);
  for (const r of check.records) {
    if (r.set) {
      const set = P.setById(r.set);
      const roundFile = readRoundJson(`round-${set.round}.json`);
      if (roundFile && roundFile.set !== r.set) { report("FAIL", r.set, `round-${set.round}.json is not an E2E set file (fresh records only)`); continue; }
      const hsId = roundFile?.ids?.[r.record];
      const where = `${r.set}/${r.record}`;
      if (!hsId) { report("SKIP", where, `round-${set.round}.json has no ID yet`); continue; }
      touched.add(`hs:${hsId}`);
      const promoteBlock = P.promoteSetUpBlock(promoteTicks[`${r.set}.${r.record}`], checkId);
      if (promoteBlock) { report("NOT PROVEN", where, promoteBlock); continue; }
      const externalId = P.externalIdOf(r.set, r.record, hsId, check.step);
      // FIX PASS M5: a pre-read record is judged on CentralReach isActive only.
      const rows = r.pre ? { [`${r.pre.row} pre-read`]: [{ ...P.isActiveRow(true), preRead: { ...r.pre, key: `${r.set}.${r.record}`, check: checkId } }] }
        : check.unmapped === "save" ? null : P.expected(r.set, r.record, check.step,
          { roundFile, ids: roundFile.ids, resolved: logCtx.resolved, applied: logCtx.applied, hubspotState: hubspotStateOf(r.set) });
      // REBIND N1: a check that needs a case_status read back (LB13-COLD Cold, the CO-W U1 Warm) judges no label of a
      // Case that HubSpot holds otherwise: NOT RUN (recorded), as the row says.
      const csGate = P.caseStatusGate(check, r, held[`${r.set}.${r.record}`]);
      if (csGate) { report("NOT RUN", csGate.row, csGate.text, where); continue; }
      const activeDowngrade = P.activeDowngrade({ entry: preReads[`${r.set}.${r.record}`], hubspotInactive: held[`${r.set}.${r.record}`]?.inactive, checkId,
        object: P.objectOfRecord(r.record) });
      await checkRecord({ kind: KIND[r.record], hsId, externalId, rows, unmapped: unmappedFor(r), where,
        decoys: decoyNeedles(set.round, roundFile.decoys)[r.record] ?? [], activeDowngrade });
      continue;
    }
    // Hand-made records: by their HubSpot ID (the External System ID of a create), expected absent or present.
    const key = r.handmade;
    const object = P.HANDMADE[key].object;
    const hsId = handmade[key];
    const where = `HM ${key}`;
    if (!hsId) { report("SKIP", key, "no saved HubSpot ID", where); continue; }
    touched.add(`hs:${hsId}`);
    const promoteBlock = r.cr === "absent" ? null : P.promoteSetUpBlock(promoteTicks[`HM.${key}`], checkId);
    if (promoteBlock) { report("NOT PROVEN", P.HANDMADE[key]?.row ?? key, promoteBlock, `${where} hs:${hsId}`); continue; }
    const kind = object === "deal" ? "client" : "employee";
    const esid = hsId; // 12/04 (rule 2): the HubSpot record ID; the old `workday:` lookup is removed
    const lookup = await crGet(`/contacts/${kind}/byExternalSystemId?ExternalSystemId=${encodeURIComponent(esid)}`, `/contacts/${kind}/byExternalSystemId`);
    const crId = /^\d+$/.test(String(lookup?.contact?.contactId ?? "")) ? String(lookup.contact.contactId) : null;
    if (r.cr === "absent") report(crId ? "FAIL" : "PASS", P.HANDMADE[key]?.row ?? key, `lookup by HubSpot ID: expected none actual ${crId ? `cr:${crId} (stop rule 1)` : "none"}`, `${where} hs:${hsId}`);
    else {
      if (crId) touched.add(`cr:${crId}`);
      const contact = crId ? await crGet(`/contacts/${kind}/${crId}`, `/contacts/${kind}/{id}`) : null;
      const root = contact?.contact && typeof contact.contact === "object" ? contact : { contact };
      const marker = String(findField(root, "lastName")?.value ?? "").includes(TEST_MARKER);
      report(crId && marker ? "PASS" : "FAIL", P.HANDMADE[key]?.row ?? key,
        `lookup by HubSpot ID: expected one test employee actual ${crId ? `cr:${crId}${marker ? "" : " (no Azure Test marker)"}` : "none"}`, `${where} hs:${hsId}`);
      // REBIND M8: a hand-made pre-read record (U2-3b-T, LV-32a, PH-NY-B) is judged on CentralReach isActive only.
      if (crId && marker && r.pre) {
        const hit = findField(root, "isActive");
        const id = `${r.pre.row} pre-read`;
        if (!hit) report("NOT PROVEN", id, "isActive: no such key in the employee answer (unchecked: the leg must not run)", `${where} cr:${crId}`);
        else preReadRow(id, { preRead: { ...r.pre, key: `HM.${key}`, check: checkId } }, hit.value, `${where} cr:${crId}`);
        continue;
      }
      // PHASE C (matrix CAT-NONE): every hand-made record that reaches CentralReach, by a fresh label read.
      if (crId && marker) {
        const hmHeld = readLabelIds(await freshLabels(crId));
        const hmRow = `${P.HANDMADE[key]?.row ?? key} CAT-NONE`;
        if (!hmHeld) report("SKIP", hmRow, "labels answer not read", `${where} cr:${crId}`);
        else checkLabels(hmRow, hmHeld, handmadeCatNoneRow(object), `${where} cr:${crId}`);
      }
      // M5 blanks: CR keeps the primary email (kept = the record's original email; record first, Zeke 2026-11-25); Meta cleared.
      if (crId && marker && r.expect) {
        const row = P.HANDMADE[key]?.row ?? key;
        const hmDowngrade = P.activeDowngrade({ entry: preReads[`HM.${key}`], hubspotInactive: held[`HM.${key}`]?.inactive, checkId, object });
        for (const [field, wanted] of Object.entries(r.expect.core ?? {})) {
          // 12/02 Zeke (Q-058): a BCBA's primary email comes from `ucaba_email_address`; a BT/RBT's from `email`.
          const want = wanted === "kept" ? P.handmadeProps(key)[object === "bcba" ? "ucaba_email_address" : "email"] ?? "" : wanted;
          const hit = findField(root, field);
          // FIX PASS (review SHOULD-FIX 6): a missing isActive key is unchecked: NOT PROVEN, and a HARD GATE on it stops.
          if (!hit) report(field === "isActive" ? "NOT PROVEN" : "SKIP", row, `${field}: no such key in the ${kind} answer${field === "isActive" ? " (unchecked: a HARD GATE on this row is a STOP)" : ""}`, `${where} cr:${crId}`);
          else if (field === "isActive" && hmDowngrade) {
            // FIX PASS M5 / REBIND: the hand-made Active-expecting legs (U2-3b-T, LV-32a, PH-NY-B) under a pre-read or HubSpot `inactive`.
            const verdict = P.activeVerdict(normalize(hit.value, "ci") === normalize(want, "ci"), want, hmDowngrade);
            report(verdict, row, `isActive: expected "${want}" actual "${hit.value}"${verdict === "NOT PROVEN" ? `; ${hmDowngrade.reason}` : ""}`, `${where} cr:${crId}`);
          }
          else checkValue(row, field, { want, kind: "ci" }, hit.value, `${where} cr:${crId}`);
        }
        if (r.expect.meta) {
          const metadata = readMetadata(await crGet(`/contacts/${crId}/metadata`, "/contacts/{id}/metadata"));
          for (const [fieldId, want] of Object.entries(r.expect.meta)) {
            if (!metadata) report("SKIP", row, `Meta ${fieldId}: metadata answer not read`, `${where} cr:${crId}`);
            else checkValue(row, `Meta ${fieldId}`, { want, kind: "text" }, metadata.get(Number(fieldId)), `${where} cr:${crId}`);
          }
        }
      }
    }
  }
  // Last-fix review (a): the CentralReach result of this check, recorded locally next to the HubSpot one (12/16: no
  // run-order guard reads it any more). A local file only; no CentralReach write.
  recordCheck(checkId, counts.FAIL === failsBefore);
}

function recordCheck(checkId, pass) {
  const checks = readRoundJson(P.E2E_CHECKS_FILE) ?? {};
  checks[checkId] = { ...(checks[checkId] ?? {}), centralReach: { pass, at: new Date().toISOString() } };
  mkdirSync(resolve(ROUNDS_DIR), { recursive: true });
  writeFileSync(resolve(ROUNDS_DIR, P.E2E_CHECKS_FILE), JSON.stringify(checks, null, 2));
}

// ---- --e2e-workday-check (spec 5.3, SU-9) ----
// 12/04 (rule 2): a Workday ID now lives in CentralReach employee field 148668; older employees still hold theirs as the
// External System ID. SU-9 checks both places CentralReach can be read in, GET only:
//   (a) the External System ID lookup of each value (an older employee holding it);
//   (b) field 148668 of every CR employee this run recorded (e2e-hubspot-state.json, written by --e2e-status): FAIL when
//       one holds a planned value that is not the one planned for that record.
// A CR employee holding a value only in 148668 with no record of this run cannot be found: no CentralReach search by a
// metadata field is known (NOT PROVEN); the SU-9 file records that scope.
const WORKDAY_FIELD = 148668;
async function workdayCheck() {
  await openSession();
  const held = {};
  for (const value of P.SU9_WORKDAY_VALUES) {
    const lookup = await crGet(`/contacts/employee/byExternalSystemId?ExternalSystemId=${encodeURIComponent(value)}`, "/contacts/employee/byExternalSystemId");
    const crId = /^\d+$/.test(String(lookup?.contact?.contactId ?? "")) ? String(lookup.contact.contactId) : null;
    if (crId) held[value] = crId;
    report(crId ? "FAIL" : "PASS", "SU-9", crId ? `${value}: held as External System ID by cr:${crId}` : `${value}: no CR employee holds it as External System ID`);
  }
  // (b) 148668 of this run's own CR employees (IDs recorded for the run's records; never 5338681 / 5384589).
  const planned = { ...Object.fromEntries(P.SETS.flatMap((set) => Object.entries(set.workday).map(([record, value]) => [`${set.id}.${record}`, value]))), ...P.MANUAL_WORKDAY_VALUES };
  const state = readRoundJson("e2e-hubspot-state.json") ?? {};
  let read = 0;
  for (const [key, st] of Object.entries(state)) {
    const crId = String(st?.crId ?? "");
    const isEmployee = /\.(bcba|bcba2|bt1|bt2)$/.test(key) || ["bcba", "bt"].includes(P.HANDMADE[key.replace(/^HM\./, "")]?.object);
    if (!isEmployee || !/^\d+$/.test(crId) || P.NEVER_TOUCH_CR_IDS.includes(crId)) continue;
    read += 1;
    const metadata = readMetadata(await crGet(`/contacts/${crId}/metadata`, "/contacts/{id}/metadata"));
    const value = String(metadata?.get(WORKDAY_FIELD) ?? "").trim();
    const conflict = value && P.SU9_WORKDAY_VALUES.includes(value) && planned[key] !== value;
    if (conflict) held[value] = crId;
    report(conflict ? "FAIL" : "PASS", "SU-9", `${key} cr:${crId} field ${WORKDAY_FIELD}: ${!metadata ? "metadata not read" : conflict ? `holds ${value}, planned for another record` : "no other record's planned value"}`);
  }
  console.log(`NOTE SU-9: ${read} CR employee(s) of this run read for field ${WORKDAY_FIELD}. A value held only in ${WORKDAY_FIELD} by a CR employee ` +
    "outside this run cannot be searched (NOT PROVEN that CentralReach can search a metadata field).");
  // S3: create-test-records.mjs refuses every workday_id write (and HM-DUPWD's create) unless this record shows today's PASS.
  const record = { at: new Date().toISOString(), pass: Object.keys(held).length === 0, values: [...P.SU9_WORKDAY_VALUES], held,
    scope: ["externalSystemId lookup", `field ${WORKDAY_FIELD} of this run's CR employees (${read})`] };
  mkdirSync(resolve(ROUNDS_DIR), { recursive: true });
  writeFileSync(resolve(ROUNDS_DIR, P.SU9_FILE), JSON.stringify(record, null, 2));
  if (!record.pass) {
    console.log(`STOP (ruling d): ${Object.keys(held).join(", ")} already held in CentralReach. The client: "Just start a new test if there are any duplicate Workday IDs." ` +
      "Give a new value (7 digits starting 1 or 2) for each in scripts/sandbox/e2e-plan.mjs (SETS workday / the push values), then rerun --e2e-workday-check. No workday_id write runs until it passes.");
  }
}

// M3: a --cr-id bound to one of this run's employee records (P.crIdBinding over the run's local files).
function bindCrIdToRun(crId) {
  const setFiles = Object.fromEntries(P.SETS.map((s) => [s.id, readRoundJson(`round-${s.round}.json`)]));
  return P.crIdBinding({ crId, runFile: readRoundJson("e2e-run.json"), setFiles, handmadeIds: readRoundJson("handmade-e2e.json")?.ids ?? {},
    hubspotState: readRoundJson("e2e-hubspot-state.json") ?? {} });
}

// ---- --round N --record X (one record) ----
async function oneRecord(args, argValue) {
  const round = Number(argValue("--round"));
  const recordName = argValue("--record");
  const step = argValue("--step") || "create";
  const crIdOverride = argValue("--cr-id");
  const unmapped = argValue("--unmapped");
  if (!Number.isInteger(round) || round < 1 || round > 99 || !["bt1", "bt2", "bcba", "case"].includes(recordName)) throw new Error("Give --round N (1 to 99) and --record bt1|bt2|bcba|case.");
  if (args.includes("--unmapped") && !["save", "compare"].includes(unmapped)) throw new Error("--unmapped is save or compare.");
  if (crIdOverride !== undefined && !/^\d+$/.test(crIdOverride)) throw new Error("--cr-id must be digits.");
  if (P.NEVER_TOUCH_CR_IDS.includes(crIdOverride)) throw new Error(`CR ${crIdOverride} is a test record from before today: never touched (Zeke 2026-11-25).`);
  if (args.includes("--workday-id")) throw new Error("--workday-id is removed (12/04 rule 2): the External System ID is the HubSpot record ID; the Workday ID is read from field 148668.");
  const set = P.setByRound(round);
  // S4: legacy rounds (1, 2, 4) hold records from before today: never read (fresh records only).
  if (!set) throw new Error(`Round ${round} is not an E2E set (${P.E2E_ROUNDS.join(", ")}): legacy rounds are refused (fresh records only).`);
  const roundFile = readRoundJson(`round-${round}.json`);
  if (!roundFile) throw new Error(`round-${round}.json not found.`);
  const record = recordName === "case" ? "deal" : recordName;
  const hsId = roundFile.ids?.[record];
  if (!hsId) throw new Error(`round-${round}.json has no HubSpot ID for ${recordName}.`);
  const externalId = set ? P.externalIdOf(set.id, record, hsId, step) : hsId; // 12/04 (rule 2): always the HubSpot record ID
  const logCtx = P.pushLogContext(readRoundJson("e2e-pushes.json"));
  const rows = unmapped ? null : set
    ? P.expected(set.id, record, step, { roundFile, ids: roundFile.ids, resolved: logCtx.resolved, applied: logCtx.applied })
    : P.expectedLegacy(round, record, { roundFile });
  console.log(`Round ${round}${set ? ` (${set.id})` : " (legacy)"}, ${recordName} (HubSpot ${hsId}), step ${step}. External System ID expected: ${externalId}. Read-only GETs.`);
  touched.add(`hs:${hsId}`);
  await openSession();
  await checkRecord({ kind: KIND[record], hsId, externalId, crIdOverride, rows, unmapped,
    where: `${set?.id ?? `R${round}`}/${record}`, showKeys: args.includes("--keys"), decoys: set ? decoyNeedles(set.round, roundFile.decoys)[record] ?? [] : [] });
}

export async function main(args = process.argv.slice(2)) {
  const argValue = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  if (args.includes("--fresh-label-read")) { await freshLabelRead(args); return summary("fresh-label-read", "R6-1"); }
  if (args.includes("--e2e-workday-check")) { await workdayCheck(); return summary("e2e-workday-check", "SU-9"); }
  if (args.includes("--e2e")) {
    const ids = P.checkIds(argValue("--e2e") ?? "");
    for (const id of ids) await e2eCheck(id);
    return summary("e2e", argValue("--e2e"));
  }
  await oneRecord(args, argValue);
  return summary("record", argValue("--round"));
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((e) => {
    console.error(`Stopped: ${e.message}`);
    counts.FAIL += 1;
    summary("stopped", "-");
  });
}
