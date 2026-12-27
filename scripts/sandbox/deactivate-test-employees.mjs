// Sets the CentralReach (CR) TEST employees (BCBA and BT/RBT) that the UCA sandbox runs created to
// Inactive, so the client is not billed for them (Zeke 12/22). Reusable: pass 1 ran 2026-12-22, pass 2
// runs at the end of Round 2. Dry run by default; --send writes.
//
// STEP 1  candidates (read-only): every 5xxxxxx number in docs/workstreams/architecture-update/sandbox-rounds
//         (round files, e2e files, logs, archive-* folders), every `employee_id` on sandbox HubSpot BCBA
//         (2-72890322) and BT/RBT (2-72890325) records (archived too), and the API probe employee 5338681.
// STEP 2  confirm, each candidate (GET only). Confirmed only when ALL hold:
//           (a) GET /contacts/employee/{id} answers an employee;
//           (b) its ExternalSystemId is a record ID in sandbox 52311591, BCBA or BT/RBT (archived counts);
//           (c) that ID is NOT a live (non-archived) record in production 50317927 (GET only).
//         5338681 is confirmed by Zeke's scope: only (a) is enforced (b and c are still read and printed).
//         A candidate that fails any check goes to "excluded" with the reason and is never written.
// STEP 3  --send only: for each confirmed employee that is Active, PUT /contacts/employee/{id} with the
//         integration's own body (updateBodyFromRead({ isActive: false }, read): the whole fresh read with
//         isActive false, ExternalSystemId and PrimaryEmail exactly as read). The first record is proved by a
//         before/after diff of its GET: anything other than isActive changing stops the run.
// STEP 4  GET each again: isActive false = PASS. Results go to RESULTS_PATH (--send only).
//
// WRITES: CentralReach PUT /contacts/employee/{id} for confirmed employees only. HubSpot: GET only (sandbox
// and production). No Azure, Cosmos, Google, git.
// PRINTS: IDs, roles and statuses only. Never a token, secret, email, name or phone number.
//
// Usage (repo root; sandbox needs NODE_USE_ENV_PROXY=1 and hosts api.hubapi.com, login.centralreach.com, *.centralreach.com):
//   NODE_USE_ENV_PROXY=1 node scripts/sandbox/deactivate-test-employees.mjs           dry run
//   NODE_USE_ENV_PROXY=1 node scripts/sandbox/deactivate-test-employees.mjs --send    deactivate
//   [--extra 5338681,...]  more candidate CR IDs;  [--out path]  results file (default RESULTS_PATH)
import { readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { pathToFileURL } from "node:url";
import axios from "axios";
import { checkHeldSsnSendable } from "../../src/lib/centralReachClient.mjs";
import { updateBodyFromRead } from "../../src/lib/mappedState.mjs";
import { redactedBodyText } from "../../src/lib/safeLog.mjs";

export const SANDBOX_PORTAL = "52311591";
export const PROD_PORTAL = "50317927";
export const SANDBOX_TYPES = Object.freeze({ "2-72890322": "BCBA", "2-72890325": "BT/RBT" });
export const PROD_TYPES = Object.freeze({ "2-48354212": "BCBA", "2-48354559": "BT/RBT" });
export const API_PROBE_EMPLOYEE = "5338681";
export const ROUNDS_DIR = "docs/workstreams/architecture-update/sandbox-rounds";
export const RESULTS_PATH = `${ROUNDS_DIR}/cr-test-employee-deactivation-2026-12-22.json`;
const HUBSPOT_BASE = "https://api.hubapi.com";
const EMPLOYEE_ID_PROPERTY = "employee_id";
const TOKEN_REFRESH_MS = 50 * 60 * 1000; // CR token lasts about 85 minutes; refresh well before 60.
const VOLATILE_KEY = /modif|updated|cachedtime/i; // read keys CR may stamp itself; listed, not blocking

// ---- Pure helpers (no test file yet: deactivate-test-employees.test.mjs was never added) ----

export function parseArgs(argv) {
  const args = { send: false, sweep: false, task1: [], extra: [], out: RESULTS_PATH };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--send") args.send = true;
    else if (argv[i] === "--sweep") args.sweep = true;
    else if (argv[i] === "--task1") args.task1 = String(argv[++i] ?? "").split(",").map((x) => x.trim()).filter(Boolean);
    else if (argv[i] === "--extra") args.extra = String(argv[++i] ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    else if (argv[i] === "--out") args.out = argv[++i];
    else throw new Error(`Unknown argument ${JSON.stringify(argv[i])}`);
  }
  for (const id of [...args.extra, ...args.task1]) if (!/^\d{5,9}$/.test(id)) throw new Error("--extra takes CR employee IDs (digits)");
  return args;
}

// CR IDs written in a text (round files, logs): 7 digits starting with 5, not part of a longer number.
export function crIdsInText(text) {
  return [...new Set(String(text).match(/(?<![\d.])5\d{6}(?![\d])/g) ?? [])];
}

export function readContact(answer) {
  const contact = answer?.contact;
  return contact && typeof contact === "object" && !Array.isArray(contact) ? contact : null;
}

// The PUT body: the integration's own (updateBodyFromRead) with only isActive laid over the fresh read.
// dateOfBirth is not carried from a read (notCarriedFromRead), so a held date is sent back as the
// integration rebuilds it (YYYY-MM-DDT00:00:00.000Z), so the PUT cannot blank it.
export function deactivationBody(contact) {
  const body = updateBodyFromRead({ isActive: false }, contact);
  const dob = String(contact?.dateOfBirth ?? "").trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(dob)) body.dateOfBirth = `${dob.slice(0, 10)}T00:00:00.000Z`;
  return body;
}

// Keys whose value differs between two reads, as { key, volatile }.
export function changedKeys(before, after) {
  const keys = new Set([...Object.keys(before ?? {}), ...Object.keys(after ?? {})]);
  return [...keys]
    .filter((key) => JSON.stringify(before?.[key] ?? null) !== JSON.stringify(after?.[key] ?? null))
    .map((key) => ({ key, volatile: VOLATILE_KEY.test(key) }));
}

// Proof for the first record: the active flag changed, and nothing else (volatile stamps listed apart).
export function onlyActiveFlagChanged(before, after) {
  const changes = changedKeys(before, after);
  const real = changes.filter((c) => !c.volatile).map((c) => c.key);
  return {
    ok: real.length === 1 && real[0] === "isActive" && before?.isActive === true && after?.isActive === false,
    changed: real,
    volatile: changes.filter((c) => c.volatile).map((c) => c.key)
  };
}

export function safeText(value, max = 600) {
  const text = typeof value === "string" ? value : JSON.stringify(value ?? "");
  return redactedBodyText(text, max);
}

// ---- Sweep: test naming convention (pure; no test file yet: deactivate-test-employees.test.mjs was never added) ----
// A name OR an email match = test record. Patterns: last/any name part contains "Azure Test";
// email local part contains "azure_test" or starts with "zeke+". Values are never printed or saved.
export function conventionMatches({ name = "", email = "", firstName = "", lastName = "" } = {}) {
  const hits = [];
  if (/^jane$/i.test(String(firstName).trim()) && /^swanson/i.test(String(lastName).trim())) hits.push("name:Jane Swanson");
  if (/azure[\s_-]*test/i.test(String(name))) hits.push("name:Azure Test");
  const local = String(email).trim().toLowerCase().split("@")[0];
  if (local.includes("azure_test")) hits.push("email:azure_test");
  if (local.startsWith("zeke+")) hits.push("email:zeke+");
  return hits;
}

// Weaker hint only: the word "test" in a name or email with no convention pattern. Reported, never written.
export function weakTestHint({ name = "", email = "" } = {}) {
  return /\btest/i.test(String(name)) || /test/i.test(String(email).split("@")[0]);
}

export function listedName(entry) {
  return [entry?.firstName, entry?.middleInitial, entry?.lastName].filter(Boolean).join(" ");
}

export function contactName(contact) {
  return [contact?.firstName, contact?.middleName ?? contact?.middleInitial, contact?.lastName].filter(Boolean).join(" ");
}

export function contactEmail(contact) {
  return String(contact?.primaryEmail ?? contact?.PrimaryEmail ?? "").trim();
}

// ---- Settings ----

function loadSettings() {
  const values = JSON.parse(readFileSync(new URL("../../local.settings.json", import.meta.url), "utf8"))?.Values || {};
  const need = ["CR_CLIENT_ID", "CR_CLIENT_SECRET", "CR_API_KEY", "CR_BASE_URL", "CR_TOKEN_URL", "HUBSPOT_PRIVATE_APP_TOKEN"];
  const missing = need.filter((name) => !String(values[name] ?? "").trim());
  if (missing.length) throw new Error(`Missing in local.settings.json Values: ${missing.join(", ")}`);
  if (String(values.HUBSPOT_PORTAL_ID ?? "").trim() !== SANDBOX_PORTAL) {
    throw new Error(`HUBSPOT_PORTAL_ID in local.settings.json is not sandbox ${SANDBOX_PORTAL}: stopped`);
  }
  const t = (name) => String(values[name]).trim();
  return {
    cr: { clientId: t("CR_CLIENT_ID"), clientSecret: t("CR_CLIENT_SECRET"), apiKey: t("CR_API_KEY"), baseUrl: t("CR_BASE_URL"), tokenUrl: t("CR_TOKEN_URL") },
    sandboxToken: t("HUBSPOT_PRIVATE_APP_TOKEN")
  };
}

// HUBSPOT_PRIVATE_APP_TOKEN_PROD from the environment, else from .env (one key, never printed).
function loadProdToken() {
  let token = String(process.env.HUBSPOT_PRIVATE_APP_TOKEN_PROD ?? "").trim();
  if (!token) {
    try {
      const line = readFileSync(new URL("../../.env", import.meta.url), "utf8").split(/\r?\n/)
        .find((l) => /^\s*(?:export\s+)?HUBSPOT_PRIVATE_APP_TOKEN_PROD\s*=/.test(l));
      token = line ? line.replace(/^[^=]*=/, "").trim().replace(/^["']|["']$/g, "") : "";
    } catch { /* handled below */ }
  }
  if (!token || !/^[A-Za-z0-9\-._~+/]+=*$/.test(token)) throw new Error("HUBSPOT_PRIVATE_APP_TOKEN_PROD not loaded or malformed: stopped");
  return token;
}

// ---- HubSpot (GET only) ----

function hubspotReader(token, expectedPortal) {
  const http = axios.create({ baseURL: HUBSPOT_BASE, timeout: 20000, headers: { Authorization: `Bearer ${token}` }, validateStatus: () => true });
  const get = async (path, params) => {
    for (let attempt = 0; attempt < 4; attempt += 1) {
      const res = await http.request({ method: "GET", url: path, params }); // the only method this reader sends
      if (res.status === 429 || res.status >= 500) { await sleep(800 * (attempt + 1)); continue; }
      return res;
    }
    throw new Error(`HubSpot GET ${path.split("?")[0]} kept failing`);
  };
  return {
    get,
    async confirmPortal() {
      const res = await get("/account-info/v3/details");
      if (res.status !== 200 || String(res.data?.portalId) !== expectedPortal) {
        throw new Error(`HubSpot token does not answer for portal ${expectedPortal} (HTTP ${res.status}): stopped`);
      }
    }
  };
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Sandbox BCBA and BT/RBT records (archived too) that carry an employee_id.
async function listSandboxLinked(sandbox) {
  const linked = [];
  for (const [typeId, role] of Object.entries(SANDBOX_TYPES)) {
    for (const archived of [false, true]) {
      let after;
      do {
        const res = await sandbox.get(`/crm/v3/objects/${typeId}`, { limit: 100, archived, properties: EMPLOYEE_ID_PROPERTY, ...(after ? { after } : {}) });
        if (res.status !== 200) throw new Error(`Sandbox list ${role} archived=${archived} answered HTTP ${res.status}: stopped`);
        for (const rec of res.data?.results ?? []) {
          const value = String(rec.properties?.[EMPLOYEE_ID_PROPERTY] ?? "").trim();
          if (/^\d{5,9}$/.test(value)) linked.push({ crId: value, role, sandboxRecordId: String(rec.id), archived, source: `sandbox HubSpot ${role} ${EMPLOYEE_ID_PROPERTY}` });
        }
        after = res.data?.paging?.next?.after;
      } while (after);
    }
  }
  return linked;
}

// The record with this ID in a portal: { role, archived } or null. Archived records count.
async function findRecord(reader, types, id) {
  if (!/^\d{5,15}$/.test(String(id ?? ""))) return null;
  for (const [typeId, role] of Object.entries(types)) {
    for (const archived of [false, true]) {
      const res = await reader.get(`/crm/v3/objects/${typeId}/${id}`, { archived });
      if (res.status === 200) return { role, archived };
      if (res.status !== 404) throw new Error(`HubSpot GET ${role} ${id} answered HTTP ${res.status}: stopped`);
    }
  }
  return null;
}

// ---- Candidates ----

function filesUnder(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

function collectFromFiles(roundsDir) {
  const found = new Map(); // crId -> Set(source file)
  for (const file of filesUnder(roundsDir)) {
    if (!/\.(json|jsonl|md|txt|kql)$/i.test(file)) continue;
    for (const id of crIdsInText(readFileSync(file, "utf8"))) {
      if (!found.has(id)) found.set(id, new Set());
      found.get(id).add(relative(roundsDir, file));
    }
  }
  return found;
}

function mergeCandidates(fileIds, linked, extra) {
  const all = new Map();
  const add = (id) => { if (!all.has(id)) all.set(id, { crId: id, sources: new Set(), sandboxHubspot: [] }); return all.get(id); };
  for (const [id, files] of fileIds) for (const f of files) add(id).sources.add(f);
  for (const item of linked) { const c = add(item.crId); c.sources.add(item.source); c.sandboxHubspot.push(item); }
  for (const id of extra) add(id).sources.add("Zeke scope (API probe employee)");
  return [...all.values()].sort((a, b) => Number(a.crId) - Number(b.crId));
}

// ---- CentralReach ----

function crSession(cr) {
  const http = axios.create({ baseURL: cr.baseUrl, headers: { "Content-Type": "application/json", "x-api-key": cr.apiKey }, timeout: 20000, validateStatus: () => true });
  let token = null;
  let tokenAt = 0;
  async function freshToken(force = false) {
    if (!force && token && Date.now() - tokenAt < TOKEN_REFRESH_MS) return token;
    const body = new URLSearchParams({ grant_type: "client_credentials", client_id: cr.clientId, client_secret: cr.clientSecret, scope: "cr-api" });
    const res = await axios.post(cr.tokenUrl, body.toString(), { headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" }, timeout: 20000, validateStatus: () => true });
    if (res.status !== 200 || !res.data?.access_token) throw new Error(`CentralReach token request answered HTTP ${res.status}: stopped`);
    token = res.data.access_token;
    tokenAt = Date.now();
    return token;
  }
  // GET retries on 5xx / network (twice); a 401 gets one new token and one retry for any method.
  async function request(method, path, data) {
    let refreshed = false;
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const bearer = await freshToken(false);
      let res;
      try {
        res = await http.request({ method, url: path, data, headers: { Authorization: `Bearer ${bearer}` } });
      } catch (error) {
        if (method === "GET" && attempt < 2) { await sleep(500 * (attempt + 1)); continue; }
        throw new Error(`CentralReach ${method} ${path} got no answer (${error?.code ?? "error"})`);
      }
      if (res.status === 401 && !refreshed) { refreshed = true; await freshToken(true); attempt -= 1; continue; }
      if (method === "GET" && res.status >= 500 && attempt < 2) { await sleep(500 * (attempt + 1)); continue; }
      return res;
    }
    throw new Error(`CentralReach ${method} ${path} kept failing`);
  }
  return { listEmployees: (query) => request("GET", `/contacts/employees?${query}`), get: (id) => request("GET", `/contacts/employee/${id}`), put: (id, body) => request("PUT", `/contacts/employee/${id}`, body) };
}

// ---- Step 2: confirm ----

async function confirmCandidate(candidate, { cr, sandbox, prod }) {
  const id = candidate.crId;
  const probe = id === API_PROBE_EMPLOYEE;
  const read = await cr.get(id);
  const contact = readContact(read.data);
  if (read.status !== 200 || !contact || String(contact.contactId) !== id || String(contact.type ?? "").toLowerCase() !== "employee") {
    return { ...candidate, outcome: "excluded", code: "NOT_AN_EMPLOYEE", reason: `GET /contacts/employee/${id} answered HTTP ${read.status}, not an employee (client, other or unknown ID)` };
  }
  const externalId = String(contact.externalSystemId ?? "").trim();
  const sandboxRecord = externalId ? await findRecord(sandbox, SANDBOX_TYPES, externalId) : null;
  const prodRecord = externalId ? await findRecord(prod, PROD_TYPES, externalId) : null;
  const prodLive = Boolean(prodRecord && !prodRecord.archived);
  const base = { ...candidate, contact, externalId, role: sandboxRecord?.role ?? null, sandboxRecordId: sandboxRecord ? externalId : null, sandboxArchived: sandboxRecord?.archived ?? null, prodLive };
  if (probe) return { ...base, outcome: "confirmed", basis: "Zeke scope (API probe employee); check (a) passed", role: base.role ?? "UNKNOWN (its ExternalSystemId is not a sandbox BCBA or BT/RBT record)" };
  if (!externalId) return { ...base, outcome: "excluded", code: "NO_EXTERNAL_SYSTEM_ID", reason: "employee holds no ExternalSystemId" };
  if (!sandboxRecord) return { ...base, outcome: "excluded", code: "EXTERNAL_ID_NOT_SANDBOX_RECORD", reason: "ExternalSystemId is not a BCBA or BT/RBT record ID in sandbox 52311591 (archived included)" };
  if (prodLive) return { ...base, outcome: "excluded", code: "EXTERNAL_ID_LIVE_IN_PRODUCTION", reason: `ExternalSystemId is also a live ${prodRecord.role} record ID in production 50317927` };
  return { ...base, outcome: "confirmed", basis: "checks a, b and c passed" };
}

// ---- Main ----

const iso = () => new Date().toISOString();
const sourceLabel = (sources) => [...sources].slice(0, 3).join("; ") + (sources.size > 3 ? ` (+${sources.size - 3} more)` : "");

async function main() {
  const args = parseArgs(process.argv.slice(2));
  if (args.sweep) return sweepMain(args);
  const settings = loadSettings();
  const sandbox = hubspotReader(settings.sandboxToken, SANDBOX_PORTAL);
  const prod = hubspotReader(loadProdToken(), PROD_PORTAL);
  await sandbox.confirmPortal();
  await prod.confirmPortal();
  console.log(`Mode: ${args.send ? "SEND" : "dry run (reads only)"}. HubSpot sandbox ${SANDBOX_PORTAL} and production ${PROD_PORTAL} tokens confirmed (GET only).`);

  const linked = await listSandboxLinked(sandbox);
  const candidates = mergeCandidates(collectFromFiles(ROUNDS_DIR), linked, [API_PROBE_EMPLOYEE, ...args.extra]);
  console.log(`Step 1: ${candidates.length} candidate IDs (${linked.length} from sandbox HubSpot employee_id).`);

  const cr = crSession(settings.cr);
  const checked = [];
  for (const candidate of candidates) {
    candidate.sources = new Set(candidate.sources);
    checked.push(await confirmCandidate(candidate, { cr, sandbox, prod }));
  }
  const confirmed = checked.filter((c) => c.outcome === "confirmed");
  const excluded = checked.filter((c) => c.outcome === "excluded");
  const notEmployees = excluded.filter((c) => c.code === "NOT_AN_EMPLOYEE");
  console.log(`Step 2: confirmed ${confirmed.length}, excluded ${excluded.length} (of which not an employee: ${notEmployees.length}).`);
  for (const c of confirmed) console.log(`  CONFIRMED ${c.crId} ${c.role} sandbox ${c.sandboxRecordId ?? "-"} isActive=${c.contact.isActive} | ${sourceLabel(c.sources)}`);
  for (const c of excluded.filter((e) => e.code !== "NOT_AN_EMPLOYEE")) console.log(`  EXCLUDED ${c.crId}: ${c.code}: ${c.reason}`);
  for (const c of notEmployees) console.log(`  not-employee ${c.crId}: ${c.reason}`);

  if (!args.send) {
    const toDo = confirmed.filter((c) => c.contact.isActive !== false).length;
    console.log(`Dry run: nothing written. ${toDo} would be deactivated, ${confirmed.length - toDo} already inactive. Add --send.`);
    return;
  }

  const startedAt = iso();
  console.log(`SEND started ${startedAt}`);
  const results = [];
  let proof = null;
  for (const c of confirmed) {
    const before = c.contact;
    const entry = { crId: c.crId, role: c.role, sandboxRecordId: c.sandboxRecordId, source: sourceLabel(c.sources), before: { isActive: before.isActive }, action: null, after: null, verdict: null, utc: null, note: null };
    results.push(entry);
    if (before.isActive === false) { entry.action = "ALREADY_INACTIVE"; console.log(`  ${c.crId} ALREADY_INACTIVE`); continue; }
    // Re-read right before the write so the body is built from the freshest values, and re-check (a).
    const fresh = await cr.get(c.crId);
    const held = readContact(fresh.data);
    if (fresh.status !== 200 || !held || String(held.contactId) !== c.crId || String(held.externalSystemId ?? "").trim() !== c.externalId) {
      entry.action = "SKIPPED_FRESH_READ_MISMATCH"; entry.verdict = "FAIL"; entry.note = `fresh GET answered HTTP ${fresh.status} or changed identity`; entry.utc = iso();
      console.log(`  ${c.crId} SKIPPED: ${entry.note}`);
      continue;
    }
    checkHeldSsnSendable("employee", held);
    const put = await cr.put(c.crId, deactivationBody(held));
    entry.action = `PUT isActive=false -> HTTP ${put.status}`;
    entry.utc = iso();
    if (put.status < 200 || put.status > 299) entry.note = `PUT error body: ${safeText(put.data)}`;
    console.log(`  ${c.crId} PUT HTTP ${put.status}`);
    if (!proof) {
      const after = readContact((await cr.get(c.crId)).data);
      proof = onlyActiveFlagChanged(held, after);
      entry.firstRecordDiff = proof;
      console.log(`  first-record diff (${c.crId}): only isActive changed = ${proof.ok}; changed keys: ${proof.changed.join(", ") || "none"}; volatile: ${proof.volatile.join(", ") || "none"}`);
      if (!proof.ok) {
        entry.verdict = "FAIL"; entry.note = `${entry.note ?? ""} first-record diff showed more than the active flag; run stopped`.trim();
        writeResults(args.out, { startedAt, endedAt: iso(), stoppedAfterFirstRecord: true, confirmed, excluded, results });
        throw new Error(`STOPPED: the first-record diff for ${c.crId} was not only isActive: ${proof.changed.join(", ")}`);
      }
    }
  }

  // Step 4: verify every confirmed employee.
  for (const entry of results) {
    const read = await cr.get(entry.crId);
    const contact = readContact(read.data);
    entry.after = { isActive: contact?.isActive ?? null, httpStatus: read.status };
    if (!entry.verdict) entry.verdict = contact?.isActive === false ? "PASS" : "FAIL";
    if (entry.verdict === "FAIL" && !entry.note) entry.note = `read-back HTTP ${read.status}, isActive=${contact?.isActive ?? "unreadable"}`;
    entry.utc = entry.utc ?? iso();
  }
  const endedAt = iso();
  writeResults(args.out, { startedAt, endedAt, confirmed, excluded, results });
  const count = (fn) => results.filter(fn).length;
  console.log(`SEND ended ${endedAt}. confirmed ${results.length}; already inactive ${count((r) => r.action === "ALREADY_INACTIVE")}; deactivated PASS ${count((r) => r.verdict === "PASS" && r.action !== "ALREADY_INACTIVE")}; FAIL ${count((r) => r.verdict === "FAIL")}; excluded ${excluded.length}. Results: ${args.out}`);
  if (count((r) => r.verdict === "FAIL")) process.exitCode = 1;
}


// ---- Sweep: every CR employee, matched against the naming convention in memory (CR only; no HubSpot) ----

async function listAllEmployees(cr) {
  const res = await cr.listEmployees("take=10000");
  const all = res.data?.employees;
  if (res.status !== 200 || !Array.isArray(all)) throw new Error(`CentralReach employee list answered HTTP ${res.status}: stopped`);
  // Paging check: the same list through Take/Offset pages (Offset starts at 1) must hold the same IDs.
  const paged = new Set();
  for (let page = 1; page <= 50; page += 1) {
    const r = await cr.listEmployees(`Take=200&Offset=${page}`);
    const rows = r.data?.employees ?? [];
    if (r.status !== 200) throw new Error(`CentralReach employee page ${page} answered HTTP ${r.status}: stopped`);
    const before = paged.size;
    for (const row of rows) paged.add(String(row.contactId));
    if (rows.length < 200 || paged.size === before) break;
  }
  const single = new Set(all.map((e) => String(e.contactId)));
  return { all, singleCount: single.size, pagedCount: paged.size, listsAgree: single.size === paged.size && [...single].every((id) => paged.has(id)) };
}

async function sweepMain(args) {
  const settings = loadSettings();
  const cr = crSession(settings.cr);
  console.log(`Mode: SWEEP ${args.send ? "SEND" : "dry run (reads only)"}. CentralReach only; no HubSpot calls.`);

  const listing = await listAllEmployees(cr);
  const all = listing.all;
  const active = all.filter((e) => e.isActive !== false);
  console.log(`Scanned ${all.length} employees (Active ${active.length}, Inactive ${all.length - active.length}); take=10000 list ${listing.singleCount} IDs, paged list ${listing.pagedCount} IDs, agree=${listing.listsAgree}.`);

  // Name match from the list (all employees). Email needs a GET, done for every Active employee not matched by name.
  const matches = new Map(); // crId -> { crId, patterns, listedActive, type }
  const possible = new Map();
  for (const e of all) {
    const id = String(e.contactId);
    const hits = conventionMatches({ name: listedName(e), firstName: e.firstName, lastName: e.lastName });
    if (hits.length) matches.set(id, { crId: id, patterns: hits, listedActive: e.isActive !== false, type: e.type ?? null });
    else if (weakTestHint({ name: listedName(e) })) possible.set(id, "name:test");
  }
  let emailReads = 0;
  let unreadable = 0;
  for (const e of active) {
    const id = String(e.contactId);
    if (matches.has(id) && matches.get(id).patterns.some((p) => p.startsWith("email:"))) continue;
    const read = await cr.get(id);
    emailReads += 1;
    const contact = readContact(read.data);
    if (read.status !== 200 || !contact) { unreadable += 1; continue; }
    const hits = conventionMatches({ name: contactName(contact), email: contactEmail(contact), firstName: contact.firstName, lastName: contact.lastName });
    if (hits.length) {
      const known = matches.get(id);
      matches.set(id, { crId: id, patterns: [...new Set([...(known?.patterns ?? []), ...hits])], listedActive: true, type: e.type ?? null });
    } else if (weakTestHint({ name: contactName(contact), email: contactEmail(contact) })) possible.set(id, "name-or-email:test");
  }
  // Inactive employees can only match by name (email is not read: nothing to write for them).
  const found = [...matches.values()].sort((a, b) => Number(a.crId) - Number(b.crId));
  const toDeactivate = found.filter((m) => m.listedActive);
  console.log(`Active employees read for email: ${emailReads} (unreadable ${unreadable}). Convention matches ${found.length}: Active ${toDeactivate.length}, already Inactive ${found.length - toDeactivate.length}.`);
  for (const m of found) console.log(`  MATCH ${m.crId} type=${m.type} active=${m.listedActive} patterns=${m.patterns.join("+")}`);
  for (const [id, why] of possible) console.log(`  POSSIBLE (not written) ${id} ${why}`);

  const task1 = [];
  for (const id of args.task1) {
    const read = await cr.get(id);
    const contact = readContact(read.data);
    const hits = contact ? conventionMatches({ name: contactName(contact), email: contactEmail(contact), firstName: contact.firstName, lastName: contact.lastName }) : [];
    const entry = { crId: id, httpStatus: read.status, isActiveBefore: contact?.isActive ?? null, patterns: hits, outcome: null };
    if (!contact) entry.outcome = "not readable";
    else if (!hits.length) entry.outcome = "left as is: no convention match";
    else if (contact.isActive === false) entry.outcome = "convention match, already Inactive";
    else entry.outcome = "convention match, Active: to deactivate";
    task1.push(entry);
    console.log(`  TASK1 ${id}: ${entry.outcome}${hits.length ? ` (${hits.join("+")})` : ""}`);
  }

  const targets = new Map(found.map((m) => [m.crId, m]));
  for (const t of task1) if (t.outcome.endsWith("to deactivate") && !targets.has(t.crId)) targets.set(t.crId, { crId: t.crId, patterns: t.patterns, listedActive: true, type: null });

  if (!args.send) { console.log(`Dry run: nothing written. ${[...targets.values()].filter((m) => m.listedActive).length} Active matches would be deactivated (${targets.size} matches in all; a fresh GET skips any already Inactive). Add --send.`); return; }

  const startedAt = iso();
  console.log(`SEND started ${startedAt}`);
  const results = [];
  let proof = null;
  for (const m of [...targets.values()].sort((a, b) => Number(a.crId) - Number(b.crId))) {
    const entry = { crId: m.crId, type: m.type, patterns: m.patterns, before: { isActive: true }, action: null, after: null, verdict: null, utc: null, note: null };
    results.push(entry);
    const fresh = await cr.get(m.crId);
    const held = readContact(fresh.data);
    if (fresh.status !== 200 || !held || String(held.contactId) !== m.crId) { entry.action = "SKIPPED_FRESH_READ_MISMATCH"; entry.verdict = "FAIL"; entry.note = `fresh GET answered HTTP ${fresh.status}`; entry.utc = iso(); continue; }
    if (conventionMatches({ name: contactName(held), email: contactEmail(held), firstName: held.firstName, lastName: held.lastName }).length === 0) { entry.action = "SKIPPED_NO_MATCH_ON_FRESH_READ"; entry.verdict = "FAIL"; entry.utc = iso(); continue; }
    entry.before = { isActive: held.isActive };
    if (held.isActive === false) { entry.action = "ALREADY_INACTIVE"; continue; }
    checkHeldSsnSendable("employee", held);
    const put = await cr.put(m.crId, deactivationBody(held));
    entry.action = `PUT isActive=false -> HTTP ${put.status}`;
    entry.utc = iso();
    if (put.status < 200 || put.status > 299) entry.note = `PUT error body: ${safeText(put.data)}`;
    console.log(`  ${m.crId} PUT HTTP ${put.status}`);
    const after = readContact((await cr.get(m.crId)).data);
    const diff = onlyActiveFlagChanged(held, after);
    entry.onlyIsActiveChanged = diff.ok;
    if (!diff.ok && put.status >= 200 && put.status < 300) { entry.note = `${entry.note ?? ""} diff beyond isActive: ${diff.changed.join(", ")}`.trim(); }
    if (!proof) {
      proof = diff;
      console.log(`  first-record diff (${m.crId}): only isActive changed = ${diff.ok}; changed keys: ${diff.changed.join(", ") || "none"}`);
      if (!diff.ok) { entry.verdict = "FAIL"; writeSweep(args.out, { startedAt, endedAt: iso(), listing, found, possible, task1, results, stopped: true }); throw new Error(`STOPPED: first-record diff for ${m.crId} was not only isActive: ${diff.changed.join(", ")}`); }
    }
  }
  for (const entry of results) {
    const read = await cr.get(entry.crId);
    const contact = readContact(read.data);
    entry.after = { isActive: contact?.isActive ?? null, httpStatus: read.status };
    if (!entry.verdict) entry.verdict = contact?.isActive === false ? "PASS" : "FAIL";
    if (entry.verdict === "FAIL" && !entry.note) entry.note = `read-back HTTP ${read.status}, isActive=${contact?.isActive ?? "unreadable"}; ${safeText(read.status === 200 ? "" : read.data)}`;
    entry.utc = entry.utc ?? iso();
  }
  const endedAt = iso();
  writeSweep(args.out, { startedAt, endedAt, listing, found, possible, task1, results, stopped: false });
  const n = (fn) => results.filter(fn).length;
  console.log(`SEND ended ${endedAt}. targets ${results.length}; PASS ${n((r) => r.verdict === "PASS" && r.action !== "ALREADY_INACTIVE")}; FAIL ${n((r) => r.verdict === "FAIL")}. Results: ${args.out} (key "sweep")`);
  if (n((r) => r.verdict === "FAIL")) process.exitCode = 1;
}

function writeSweep(path, { startedAt, endedAt, listing, found, possible, task1, results, stopped }) {
  let existing = {};
  try { existing = JSON.parse(readFileSync(path, "utf8")); } catch { /* new file */ }
  const all = listing.all;
  existing.sweep = {
    script: "scripts/sandbox/deactivate-test-employees.mjs --sweep",
    patterns: ["name:Azure Test", "name:Jane Swanson", "email:azure_test", "email:zeke+"],
    sendStartedUtc: startedAt,
    sendEndedUtc: endedAt,
    stopped,
    scanned: { total: all.length, active: all.filter((e) => e.isActive !== false).length, inactive: all.filter((e) => e.isActive === false).length, listsAgree: listing.listsAgree },
    conventionMatches: found.length,
    matchesAlreadyInactive: found.filter((m) => !m.listedActive).length,
    matches: found.map((m) => ({ crId: m.crId, type: m.type, patterns: m.patterns, listedActive: m.listedActive })),
    possibleNotWritten: [...possible].map(([crId, hint]) => ({ crId, hint })),
    task1,
    results
  };
  writeFileSync(path, `${JSON.stringify(existing, null, 2)}\n`);
}

function writeResults(path, { startedAt, endedAt, stoppedAfterFirstRecord = false, confirmed, excluded, results }) {
  const count = (fn) => results.filter(fn).length;
  const out = {
    script: "scripts/sandbox/deactivate-test-employees.mjs",
    sendStartedUtc: startedAt,
    sendEndedUtc: endedAt,
    stoppedAfterFirstRecord,
    counts: {
      candidates: confirmed.length + excluded.length,
      confirmed: confirmed.length,
      alreadyInactive: count((r) => r.action === "ALREADY_INACTIVE"),
      deactivatedPass: count((r) => r.verdict === "PASS" && r.action !== "ALREADY_INACTIVE"),
      fail: count((r) => r.verdict === "FAIL"),
      excluded: excluded.length
    },
    results,
    excluded: excluded.map((c) => ({ crId: c.crId, code: c.code, reason: c.reason, source: sourceLabel(c.sources), externalSystemIdIsSandboxRecord: Boolean(c.sandboxRecordId), liveInProduction: c.prodLive ?? null, isActive: c.contact?.isActive ?? null, externalSystemIdShape: c.externalId ? `${c.externalId.length} digits${/^\d+$/.test(c.externalId) ? "" : " (not all digits)"}` : null }))
  };
  writeFileSync(path, `${JSON.stringify(out, null, 2)}\n`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.log(`STOPPED: ${safeText(String(error?.message ?? error), 400)}`);
    process.exitCode = 1;
  });
}
