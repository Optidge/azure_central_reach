// Label and staffing history per test record, for the Run Ledger (build-matrix-v2-pages.mjs). No network, writes nothing.
//
// One timeline per HubSpot record ID, oldest first, one row per change, built from files already on disk:
//   sandbox-rounds/label-staffing-history.json  HubSpot property history (read-label-staffing-history.mjs, GET only)
//   sandbox-rounds/e2e-pushes.json              what each test push wrote, by record and time
//   sandbox-rounds/e2e-checks.json              the time of each check, to name the check that read the CR labels
//   matrix-v2/ledger-results.json               the CentralReach label sets the checks read (label rows)
//   docs/.../cr-catalog-snapshot.json           label names by ID
//
// "Label" = a CentralReach label on the client or employee. "Staffing status" = the Case property staffing_status
// (Case only: BCBA and BT/RBT have no such property). CentralReach keeps no label history, so label rows are the
// differences between the label sets the checks read; HubSpot rows come from HubSpot's own property history.
import fs from "node:fs";
import path from "node:path";
import { CENTRAL_REACH_SENDABLE_LABEL_IDS } from "../../src/constants/centralReach.mjs";
import * as PLAN from "./e2e-plan.mjs";

export const HISTORY_FILE = "label-staffing-history.json";
export const PUSHES_FILE = "e2e-pushes.json";
export const CHECKS_FILE = "e2e-checks.json";
export const CATALOG_FILE = "cr-catalog-snapshot.json";
export const HISTORY_TYPES = Object.freeze({ deal: "0-3", bcba: "2-72890322", bt: "2-72890325" });
const SYNC = ["last_sync_at", "last_sync_status"];
export const HISTORY_PROPERTIES = Object.freeze({
  deal: ["staffing_status", "case_status", "dealstage", "location", "specific_home_location", "enter_in_central_reach", "client_id_number", ...SYNC],
  bcba: ["staffing_status", "hs_pipeline_stage", "send_to_onboarding", "inactive", "location", "assign_states", "lba_licensure__ny",
    "ny_insurance_labels", "co_insurance_labels", "nj_insurance_labels", "cr_billing_hold_label", "work_status", "employee_id", "entered_in_centralreach", ...SYNC],
  bt: ["staffing_status", "hs_pipeline_stage", "send_to_onboarding", "inactive", "location", "bt_rbt_type", "employee_id", "entered_in_centralreach", ...SYNC],
});

// The integration's own HubSpot writes (src/lib/writebackAllowlist.mjs plus the CR ID property).
const INTEGRATION_WRITES = new Set(["client_id_number", "employee_id", "entered_in_centralreach", ...SYNC]);
// Properties a HubSpot workflow owns; no test script writes them (e2e-plan.mjs WORKFLOW_OWNED).
const WORKFLOW_OWNED = PLAN.WORKFLOW_OWNED ?? { deal: ["staffing_status", "case_status"], bcba: ["ny_insurance_labels", "co_insurance_labels", "nj_insurance_labels"], bt: [] };
const STAGE_PROPS = new Set(["dealstage", "hs_pipeline_stage"]);
const CR_ID_PROPS = new Set(["client_id_number", "employee_id"]);
const PUSH_MATCH_MS = 15000;
const CHECK_MATCH_MS = 120000;
const LABEL_READ = /CR (client|employee) (\d+) labels \[([0-9, ]*)\]/;

export const BY = Object.freeze({
  push: "test push (e2e-push)",
  create: "test push (record create)",
  integration: "integration (Azure write-back)",
  workflowInferred: "HubSpot workflow custom code (inferred: shared private app, no test push then, not an integration write)",
  workflow: "HubSpot workflow",
  calculated: "HubSpot calculated property (from the associated Contact)",
  hand: "hand step (HubSpot UI)",
  privateApp: "private app (integration, test script or workflow code: not told apart)",
  labelPost: "integration label POST",
  crOwn: "CentralReach itself (not an integration label)",
});

const readJsonIf = (file) => (fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : null);

export function loadHistoryInputs({ roundsDir, docsDir }) {
  const catalog = readJsonIf(path.join(docsDir, CATALOG_FILE));
  return {
    snapshot: readJsonIf(path.join(roundsDir, HISTORY_FILE)),
    pushes: readJsonIf(path.join(roundsDir, PUSHES_FILE))?.entries ?? [],
    checks: readJsonIf(path.join(roundsDir, CHECKS_FILE)) ?? {},
    labelNames: Object.fromEntries((catalog?.labels ?? []).map((l) => [String(l.labelId), String(l.name).trim()])),
  };
}

const ms = (t) => Date.parse(t ?? "");
const shown = (v) => (v === undefined || v === null || v === "" ? "(blank)" : String(v));

function displayValue(object, prop, value, stageNames) {
  if (STAGE_PROPS.has(prop) && value) {
    const n = String(stageNames?.[`${object}|${value}`] ?? "").replace(/\p{Extended_Pictographic}|\uFE0F/gu, "").trim();
    return n ? `${n} (${value})` : String(value);
  }
  return shown(value);
}

// The push edits that touched one record: { at, step, props, create }.
export function pushEditsFor(pushes, hubspotId) {
  const out = [];
  for (const p of pushes) for (const e of p.edits ?? []) {
    if (String(e.hsId) !== String(hubspotId)) continue;
    const props = e.props ?? [];
    out.push({ at: e.time ?? p.at, step: `${p.push}${p.part ? ` part ${p.part}` : ""}${e.row ? ` (${e.row})` : ""}`, props, create: props.length === 0 });
  }
  return out.sort((a, b) => ms(a.at) - ms(b.at));
}

// Who wrote one HubSpot history version.
export function writerOf({ object, prop, version, createMs, edits }) {
  const t = ms(version.timestamp);
  switch (version.sourceType) {
    case "AUTOMATION_PLATFORM": case "WORKFLOW": return { by: BY.workflow };
    case "CALCULATED": return { by: BY.calculated };
    case "CRM_UI": return { by: BY.hand };
    case "INTEGRATION": case "API": break;
    default: return { by: version.sourceType ? `HubSpot (${version.sourceType})` : "unknown" };
  }
  const edit = edits.find((e) => !e.create && e.props.includes(prop) && Math.abs(ms(e.at) - t) <= PUSH_MATCH_MS);
  if (edit) return { by: BY.push, edit };
  if (t === createMs) return { by: BY.create, edit: edits.find((e) => e.create) };
  if (INTEGRATION_WRITES.has(prop)) return { by: BY.integration };
  if ((WORKFLOW_OWNED[object] ?? []).includes(prop)) return { by: BY.workflowInferred };
  return { by: BY.privateApp };
}

// HubSpot rows for one record: create, pushes, staffing status, label drivers, integration syncs. Versions with the same
// value as the one before are not changes and are skipped.
export function hubspotRows({ object, history, edits, stageNames, createdAt }) {
  const changes = Object.entries(history ?? {}).flatMap(([prop, list]) => [...list].sort((a, b) => ms(a.timestamp) - ms(b.timestamp))
    .map((v, i, arr) => ({ prop, version: v, old: i ? arr[i - 1].value : "" })))
    .filter((x) => x.version.value !== x.old);
  const integrationTimes = changes.filter((x) => ["INTEGRATION", "API"].includes(x.version.sourceType)).map((x) => ms(x.version.timestamp));
  const createMs = integrationTimes.length ? Math.min(...integrationTimes) : NaN;
  const statuses = history?.last_sync_status ?? [];
  // The status written in the same write as the sync time (within 1 s); a sync that wrote none says so.
  const statusAt = (t) => statuses.find((v) => Math.abs(ms(v.timestamp) - ms(t)) <= 1000)?.value ?? "not written in this sync";

  const rows = [], perEdit = new Map(), createParts = [];
  for (const { prop, version, old } of changes) {
    if (prop === "last_sync_status") continue; // shown on the sync row of the same write
    const w = writerOf({ object, prop, version, createMs, edits });
    const change = `${prop}: ${displayValue(object, prop, old, stageNames)} → ${displayValue(object, prop, version.value, stageNames)}`;
    if (w.by === BY.create) { createParts.push(`${prop} ${displayValue(object, prop, version.value, stageNames)}`); continue; }
    if (w.by === BY.push) { if (!perEdit.has(w.edit)) perEdit.set(w.edit, []); perEdit.get(w.edit).push(change); continue; }
    const kind = prop === "staffing_status" ? "staffing" : prop === "last_sync_at" ? "sync" : CR_ID_PROPS.has(prop) ? "sync" : "driver";
    const text = prop === "last_sync_at" ? `Integration sync ran (last_sync_status ${shown(statusAt(version.timestamp))}); labels are posted in a sync when the managed set differs`
      : CR_ID_PROPS.has(prop) && !old ? `CentralReach record created and linked: ${prop} → ${version.value}` : change;
    rows.push({ at: version.timestamp, step: "", change: text, by: w.by, evidence: `HubSpot history (${prop})`, kind });
  }
  const createEdit = edits.find((e) => e.create);
  if (createParts.length || createEdit) {
    rows.push({ at: Number.isFinite(createMs) ? new Date(createMs).toISOString() : createEdit?.at ?? createdAt ?? "", step: createEdit?.step ?? "create",
      change: `Record created${createParts.length ? ` with ${createParts.join("; ")}` : ""}`, by: BY.create, evidence: createParts.length ? "HubSpot history (create values)" : "e2e-pushes.json", kind: "push" });
  }
  for (const e of edits.filter((x) => !x.create)) {
    const parts = perEdit.get(e) ?? [];
    const unread = e.props.filter((p) => !parts.some((c) => c.startsWith(`${p}:`)));
    rows.push({ at: e.at, step: e.step, change: `Test push sets ${[...parts, ...unread.map((p) => `${p} (value not in the history read)`)].join("; ")}`,
      by: BY.push, evidence: parts.length ? "e2e-pushes.json + HubSpot history" : "e2e-pushes.json", kind: "push" });
  }
  return rows;
}

// The CentralReach label sets the checks read for one record, oldest first: [{ at, crId, ids }].
export function labelReads(store, hubspotId) {
  const keys = Object.entries(store.records ?? {}).filter(([, r]) => String(r.hubspotId) === String(hubspotId)).map(([k]) => k);
  const reads = new Map();
  for (const [k, r] of Object.entries(store.results ?? {})) {
    const [entity, , recordKey] = k.split("|");
    if (!keys.includes(`${entity}|${recordKey}`)) continue;
    const m = String(r.centralreach ?? "").match(LABEL_READ);
    if (!m || !r.checkedAt || reads.has(r.checkedAt)) continue;
    reads.set(r.checkedAt, { at: r.checkedAt, crId: m[2], ids: m[3].split(",").map((s) => s.trim()).filter(Boolean) });
  }
  return [...reads.values()].sort((a, b) => ms(a.at) - ms(b.at));
}

// The check whose CentralReach read is closest to a time (within 2 minutes), from e2e-checks.json.
export function checkAt(checks, at) {
  let best = null;
  for (const [id, c] of Object.entries(checks ?? {})) {
    const d = Math.abs(ms(c?.centralReach?.at) - ms(at));
    if (d <= CHECK_MATCH_MS && (!best || d < best.d)) best = { id, d };
  }
  return best?.id ?? "";
}

export function labelRows({ reads, checks, labelNames, syncTimes }) {
  const rows = [];
  const name = (id) => `${labelNames[id] ?? "label"} (${id})`;
  let prev = null;
  for (const read of reads) {
    const check = checkAt(checks, read.at);
    const step = check ? `check ${check}` : "check";
    const evidence = `${check ? `${check}: ` : ""}CentralReach labels GET (ledger-results.json label rows)`;
    const lastSync = syncTimes.filter((t) => ms(t) <= ms(read.at)).sort().pop();
    const by = (id) => (CENTRAL_REACH_SENDABLE_LABEL_IDS.includes(Number(id))
      ? `${BY.labelPost}${lastSync ? ` (sync at or before ${lastSync})` : ""}` : BY.crOwn);
    const added = read.ids.filter((id) => !prev || !prev.includes(id));
    const removed = prev ? prev.filter((id) => !read.ids.includes(id)) : [];
    for (const id of added) rows.push({ at: read.at, step, change: `Label added: ${name(id)}${prev ? "" : " (held at the first CentralReach read)"}`, by: by(id), evidence, kind: "label" });
    for (const id of removed) rows.push({ at: read.at, step, change: `Label removed: ${name(id)}`, by: by(id), evidence, kind: "label" });
    if (prev && !added.length && !removed.length) rows.push({ at: read.at, step, change: `Labels read again: no change (${read.ids.length} held)`, by: "", evidence, kind: "label" });
    prev = read.ids;
  }
  return rows;
}

// { readAt, source, missingProperties, byId: { "<hubspotId>": { rows, note } } } for every record in the store.
export function buildHistories({ snapshot = null, pushes = [], checks = {}, labelNames = {}, store = { records: {}, results: {} }, objectOfKey }) {
  const byId = {};
  for (const [key, rec] of Object.entries(store.records ?? {})) {
    const id = String(rec.hubspotId ?? "");
    const object = objectOfKey(key);
    if (!HISTORY_TYPES[object] || !/^\d+$/.test(id) || byId[id]) continue;
    const snap = snapshot?.records?.[id];
    const edits = pushEditsFor(pushes, id);
    const hs = snap?.history ? hubspotRows({ object, history: snap.history, edits, stageNames: snapshot.stageNames, createdAt: rec.createdAt }) : [];
    const syncTimes = (snap?.history?.last_sync_at ?? []).map((v) => v.timestamp);
    const rows = [...hs, ...labelRows({ reads: labelReads(store, id), checks, labelNames, syncTimes })]
      .map((r, i) => ({ ...r, i })).sort((a, b) => ms(a.at) - ms(b.at) || a.i - b.i).map(({ i, ...r }) => r);
    const note = !snapshot ? "No HubSpot history snapshot yet: run read-label-staffing-history.mjs."
      : !snap ? `Not in the HubSpot history read of ${snapshot.readAt} (record added since: re-run the read).`
        : snap.missing ? `Not found in HubSpot at ${snapshot.readAt} (archived or deleted).` : "";
    byId[id] = { object, rows, note };
  }
  return { readAt: snapshot?.readAt ?? "", source: snapshot?.source ?? "", missingProperties: snapshot?.missingProperties ?? {}, byId };
}
