#!/usr/bin/env node
// Reads the HubSpot property history behind each test record's CentralReach labels and Case staffing status, and
// saves it as a JSON snapshot that build-matrix-v2-pages.mjs reads for the Run Ledger "Label and staffing history".
// The build itself makes no HubSpot calls; re-run this script, then the build, to refresh the history.
//
//   NODE_USE_ENV_PROXY=1 node scripts/sandbox/read-label-staffing-history.mjs
//
// SANDBOX ONLY, GET only. Before any record read it checks the token belongs to portal 52311591 and the account is a
// SANDBOX; otherwise it stops. Allowed paths: /account-info/v3/details, /crm/v3/properties/{type}/{name},
// /crm/v3/pipelines/{type}, /crm/v3/objects/{type}/{id}. Every other method or path is refused before it is sent.
// The token is HUBSPOT_PRIVATE_APP_TOKEN from local.settings.json, read at run time, never printed.
//
// Records: every Case, BCBA and BT/RBT in matrix-v2/ledger-results.json `records` (the set records and the hand-made
// ones). Output: sandbox-rounds/label-staffing-history.json. Only the properties in HISTORY_PROPERTIES are read; they
// hold statuses, stages, states, flags, IDs and times, no personal data. A CRM_UI change keeps its source type only
// (no user ID, no name).
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { HISTORY_FILE, HISTORY_PROPERTIES, HISTORY_TYPES } from "./label-staffing-history.mjs";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, "..", "..");
const DOCS = path.join(REPO, "docs", "workstreams", "architecture-update");
const RESULTS = path.join(DOCS, "matrix-v2", "ledger-results.json");
const OUT = path.join(DOCS, "sandbox-rounds", HISTORY_FILE);
const SANDBOX_PORTAL = "52311591";
const BASE = "https://api.hubapi.com";
const TYPE_IDS = Object.values(HISTORY_TYPES).join("|");
const ALLOWED = [
  /^\/account-info\/v3\/details$/,
  new RegExp(`^/crm/v3/properties/(${TYPE_IDS})/[a-z0-9_]+$`),
  new RegExp(`^/crm/v3/pipelines/(${TYPE_IDS})$`),
  new RegExp(`^/crm/v3/objects/(${TYPE_IDS})/\\d+$`),
];
const ALLOWED_QUERY = new Set(["properties", "propertiesWithHistory", "archived"]);
// The source types whose label is an app or workflow name; any other source keeps its type only.
const NAMED_SOURCES = new Set(["INTEGRATION", "WORKFLOW", "AUTOMATION_PLATFORM", "API", "IMPORT", "CALCULATED"]);

function loadToken() {
  const settings = JSON.parse(fs.readFileSync(path.join(REPO, "local.settings.json"), "utf8"));
  const token = settings?.Values?.HUBSPOT_PRIVATE_APP_TOKEN;
  if (!token) throw new Error("HUBSPOT_PRIVATE_APP_TOKEN is not in local.settings.json");
  return token;
}

let calls = 0;
async function hsGet(token, pathWithQuery, { allow404 = false } = {}) {
  const url = new URL(pathWithQuery, BASE);
  if (!ALLOWED.some((re) => re.test(url.pathname)) || ![...url.searchParams.keys()].every((k) => ALLOWED_QUERY.has(k))) {
    throw new Error(`Refused GET ${url.pathname}: path not allowed.`);
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    await new Promise((r) => setTimeout(r, 120));
    calls += 1;
    const res = await fetch(url, { method: "GET", headers: { Authorization: `Bearer ${token}` } });
    if (res.status === 429 || res.status >= 500) { await new Promise((r) => setTimeout(r, 1000 * 2 ** attempt)); continue; }
    if (allow404 && res.status === 404) return null;
    const text = await res.text();
    if (!res.ok) throw new Error(`GET ${url.pathname} -> HTTP ${res.status}`);
    return text ? JSON.parse(text) : {};
  }
  throw new Error(`GET ${url.pathname}: gave up after retries`);
}

// One history version, kept to what the ledger shows: value, time, source type, and the source ID / label only for an
// app or workflow source.
export function slimVersion(v) {
  const named = NAMED_SOURCES.has(v.sourceType);
  const sourceId = named && v.sourceId && !String(v.sourceId).includes("@") ? String(v.sourceId) : "";
  return { value: v.value ?? "", timestamp: v.timestamp, sourceType: v.sourceType ?? "", sourceId, sourceLabel: named ? v.sourceLabel ?? "" : "" };
}

// The records to read: { hubspotId: { object, keys } } from ledger-results.json `records` (current IDs only).
export function recordsToRead(records, objectOfKey) {
  const out = {};
  for (const [key, rec] of Object.entries(records)) {
    const object = objectOfKey(key);
    if (!HISTORY_TYPES[object] || !/^\d+$/.test(String(rec.hubspotId ?? ""))) continue;
    out[rec.hubspotId] ??= { object, keys: [] };
    out[rec.hubspotId].keys.push(key);
  }
  return out;
}

async function main() {
  const { objectOfKey } = await import("./build-matrix-v2-pages.mjs");
  const token = loadToken();
  const acct = await hsGet(token, "/account-info/v3/details");
  if (String(acct.portalId) !== SANDBOX_PORTAL || acct.accountType !== "SANDBOX") {
    throw new Error(`Portal ${acct.portalId} (${acct.accountType}) is not sandbox ${SANDBOX_PORTAL}. Stopped.`);
  }
  console.log(`Sandbox ${acct.portalId} confirmed. GET only.`);

  // Which history properties exist on each object (a missing one is left out of the record reads and reported).
  const properties = {}, missing = {};
  for (const [object, typeId] of Object.entries(HISTORY_TYPES)) {
    properties[object] = [];
    for (const name of HISTORY_PROPERTIES[object]) {
      const def = await hsGet(token, `/crm/v3/properties/${typeId}/${name}`, { allow404: true });
      if (def) properties[object].push(name); else (missing[object] ??= []).push(name);
    }
  }
  const stageNames = {};
  for (const [object, typeId] of Object.entries(HISTORY_TYPES)) {
    const pipelines = await hsGet(token, `/crm/v3/pipelines/${typeId}`);
    for (const p of pipelines.results ?? []) for (const s of p.stages ?? []) stageNames[`${object}|${s.id}`] = s.label;
  }

  const results = JSON.parse(fs.readFileSync(RESULTS, "utf8"));
  const toRead = recordsToRead(results.records ?? {}, objectOfKey);
  const records = {};
  for (const [id, { object, keys }] of Object.entries(toRead)) {
    const names = properties[object].join(",");
    const rec = await hsGet(token, `/crm/v3/objects/${HISTORY_TYPES[object]}/${id}?propertiesWithHistory=${names}&archived=false`, { allow404: true });
    if (!rec) { records[id] = { object, keys, missing: true }; continue; }
    const history = {};
    for (const name of properties[object]) history[name] = (rec.propertiesWithHistory?.[name] ?? []).map(slimVersion);
    records[id] = { object, keys, history };
  }
  const out = { readAt: new Date().toISOString(), portal: SANDBOX_PORTAL, source: "GET /crm/v3/objects/{type}/{id}?propertiesWithHistory (sandbox, read-only)",
    properties, missingProperties: missing, stageNames, records };
  fs.writeFileSync(OUT, `${JSON.stringify(out, null, 2)}\n`);
  const gone = Object.values(records).filter((r) => r.missing).length;
  console.log(`Records read: ${Object.keys(records).length} (${gone} not found or archived). Missing properties: ${JSON.stringify(missing)}`);
  console.log(`Wrote ${path.relative(REPO, OUT)}. HubSpot calls: ${calls} (all GET).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((e) => { console.error(`Stopped: ${e.message}`); console.error(`HubSpot calls: ${calls} (all GET).`); process.exit(1); });
}
