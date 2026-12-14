// READ-ONLY reads of HubSpot PRODUCTION (portal 50317927) automations (workflow definitions only).
// Only GET on /automation/v4/flows, /automation/v4/flows/{id} and /account-info/v3/details can be sent;
// anything else is refused before sending. No CRM records are read.
// Loads ONE key (HUBSPOT_SERVICE_KEY) from the given .env file and never prints it.
// Prints counts, flow IDs, names, enabled flag and object type only. Raw JSON is saved to the output directory.
// Run from the repo root:
//   NODE_USE_ENV_PROXY=1 node scripts/sandbox/prod-workflow-reads.mjs .env <output-dir>
import { readFileSync, mkdirSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const PRODUCTION = "50317927";
const KEY = "HUBSPOT_SERVICE_KEY";
const BASE = "https://api.hubapi.com";
const [envPath, outDir] = process.argv.slice(2);
if (!envPath || !outDir) { console.error("Usage: node scripts/sandbox/prod-workflow-reads.mjs <path-to-.env> <output-dir>"); process.exit(1); }

function loadToken() {
  for (const line of readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && m[1] === KEY) return m[2].replace(/^["']|["']$/g, "").trim();
  }
  return "";
}
const token = loadToken();
if (!token) { console.error(`${KEY} not loaded. Nothing was called.`); process.exit(1); }

const GETS = [/^\/account-info\/v3\/details$/, /^\/automation\/v4\/flows$/, /^\/automation\/v4\/flows\/[0-9]+$/];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let calls = 0;
async function get(path) {
  const pathname = path.split("?")[0];
  if (!GETS.some((re) => re.test(pathname))) throw new Error(`REFUSED before sending: GET ${pathname}`);
  for (let attempt = 0; attempt < 8; attempt++) {
    calls++;
    const res = await fetch(BASE + path, { method: "GET", headers: { Authorization: `Bearer ${token}` } });
    let json = null; try { json = await res.json(); } catch { /* no body */ }
    if ((res.status === 429 || res.status >= 500) && attempt === 7) return { status: res.status, json };
    if (res.status === 429 || res.status >= 500) { await sleep(Math.min(30000, 1000 * 2 ** attempt)); continue; }
    await sleep(120);
    return { status: res.status, json };
  }
  throw new Error(`gave up: GET ${pathname}`);
}

mkdirSync(outDir, { recursive: true });
const account = await get("/account-info/v3/details");
if (account.status === 200) {
  if (String(account.json?.portalId) !== PRODUCTION) { console.error(`STOPPED: portal ${account.json?.portalId}.`); process.exit(1); }
  console.log(`Portal check ok: ${PRODUCTION}`);
} else {
  console.log(`account-info/v3/details: HTTP ${account.status}; portal will be confirmed from the flows response.`);
}

const list = [];
let after;
for (;;) {
  const r = await get(`/automation/v4/flows?limit=100${after ? `&after=${encodeURIComponent(after)}` : ""}`);
  if (r.status !== 200) { console.error(`STOPPED: GET /automation/v4/flows HTTP ${r.status}`); process.exit(1); }
  list.push(...(r.json.results ?? []));
  after = r.json.paging?.next?.after;
  if (!after) break;
}
writeFileSync(join(outDir, "_list.json"), JSON.stringify(list, null, 1));
console.log(`Flows listed: ${list.length}`);

let fetched = 0, failed = 0;
const rows = [];
for (const f of list) {
  const file = join(outDir, `${f.id}.json`);
  if (existsSync(file)) { // resume: reuse a flow already saved by an earlier run
    const saved = JSON.parse(readFileSync(file, "utf8"));
    fetched++; rows.push(`${saved.id}\t${saved.isEnabled ? "ON" : "off"}\t${saved.objectTypeId ?? ""}\t${saved.name}`); continue;
  }
  const r = await get(`/automation/v4/flows/${f.id}`);
  if (r.status !== 200) { failed++; console.log(`  flow ${f.id}: HTTP ${r.status}`); continue; }
  fetched++;
  writeFileSync(join(outDir, `${f.id}.json`), JSON.stringify(r.json, null, 1));
  rows.push(`${r.json.id}\t${r.json.isEnabled ? "ON" : "off"}\t${r.json.objectTypeId ?? ""}\t${r.json.name}`);
}
console.log(`Flows fetched: ${fetched}, failed: ${failed}`);
console.log("id\tenabled\tobjectTypeId\tname");
console.log(rows.join("\n"));
console.log(`HubSpot production calls: ${calls} (GET only). Nothing was written.`);
