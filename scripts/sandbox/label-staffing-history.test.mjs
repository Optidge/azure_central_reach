// Offline checks of scripts/sandbox/label-staffing-history.mjs: writer attribution, push merging and label diffs.
// No network, writes nothing.
import test from "node:test";
import assert from "node:assert/strict";
import * as H from "./label-staffing-history.mjs";

const v = (value, timestamp, sourceType = "INTEGRATION") => ({ value, timestamp, sourceType, sourceId: "61797839", sourceLabel: "" });
const objectOfKey = (key) => (key.startsWith("case|") ? "deal" : key.split("|")[0]);
const PUSHES = [
  { push: "E2-SETS", part: "NYW", at: "2026-12-16T20:56:14.000Z", edits: [{ row: "E2.1", hsId: "1", props: [], time: "2026-12-16T20:56:14.000Z" }] },
  { push: "E3-ENTER-W", part: "1", at: "2026-12-16T21:26:01.000Z", edits: [{ row: "NYW-C", hsId: "1", props: ["enter_in_central_reach"], time: "2026-12-16T21:26:01.000Z" }] },
];
const HISTORY = {
  dealstage: [v("1213681739", "2026-12-16T20:56:18.000Z")],
  case_status: [v("Warm", "2026-12-16T20:56:18.000Z")],
  location: [v("New York", "2026-12-16T20:56:20.000Z", "CALCULATED")],
  staffing_status: [v("97151 Services", "2026-12-16T20:56:55.000Z"), v("Staffed 97153", "2026-12-17T10:00:00.000Z", "CRM_UI")],
  enter_in_central_reach: [v("Yes", "2026-12-16T21:26:01.400Z")],
  client_id_number: [v("5428936", "2026-12-16T21:26:47.000Z")],
  last_sync_at: [v("x", "2026-12-16T21:26:55.000Z")],
  last_sync_status: [v("success", "2026-12-16T21:26:55.000Z")],
};
const STORE = {
  records: { "case|NY-W": { hubspotId: "1", createdAt: "2026-12-16T20:56:18.500Z" } },
  results: {
    "case|1|NY-W|CL-01": { centralreach: "label 1052619 held; CR client 5428936 labels [1052619, 1156743]", checkedAt: "2026-12-16T21:51:24Z" },
    "case|1|NY-W|CL-02": { centralreach: "label 1082499 absent; CR client 5428936 labels [1052619, 1156743]", checkedAt: "2026-12-16T21:51:24Z" },
    "case|2|NY-W|CL-01": { centralreach: "CR client 5428936 labels [1052619, 1156746]", checkedAt: "2026-12-18T10:00:00Z" },
  },
};
const CHECKS = { "E3-W": { centralReach: { at: "2026-12-16T21:51:24.535Z" } } };
const NAMES = { 1052619: "All Clients", 1156743: "97151 Services", 1156746: "Staffed 97153" };
const build = (snapshot) => H.buildHistories({ snapshot, pushes: PUSHES, checks: CHECKS, labelNames: NAMES, store: STORE, objectOfKey });
const SNAP = { readAt: "2026-12-19T00:00:00Z", source: "test", stageNames: { "deal|1213681739": "Initial Assessment" }, records: { 1: { object: "deal", history: HISTORY } } };

test("[history] rows are oldest first; create values fold into one create row; a push merges its own property write", () => {
  const { rows } = build(SNAP).byId["1"];
  const times = rows.map((r) => Date.parse(r.at));
  assert.deepEqual(times, [...times].sort((a, b) => a - b));
  const create = rows.find((r) => r.by === H.BY.create);
  assert.equal(create.step, "E2-SETS part NYW (E2.1)");
  assert.match(create.change, /dealstage Initial Assessment \(1213681739\)/);
  assert.match(create.change, /case_status Warm/);
  const push = rows.find((r) => r.step === "E3-ENTER-W part 1 (NYW-C)");
  assert.match(push.change, /enter_in_central_reach: \(blank\) → Yes/);
  assert.equal(rows.filter((r) => r.change.includes("enter_in_central_reach")).length, 1, "the push write is not listed twice");
});

test("[history] writer: staffing_status from the shared app is a workflow (inferred), a UI edit is a hand step, CR ID and sync are the integration", () => {
  const { rows } = build(SNAP).byId["1"];
  const staffing = rows.filter((r) => r.kind === "staffing");
  assert.deepEqual(staffing.map((r) => r.change), ["staffing_status: (blank) → 97151 Services", "staffing_status: 97151 Services → Staffed 97153"]);
  assert.deepEqual(staffing.map((r) => r.by), [H.BY.workflowInferred, H.BY.hand]);
  assert.equal(rows.find((r) => r.change.startsWith("CentralReach record created")).by, H.BY.integration);
  assert.match(rows.find((r) => r.change.startsWith("Integration sync ran")).change, /last_sync_status success/);
  assert.equal(rows.find((r) => r.change.startsWith("location")).by, H.BY.calculated);
});

test("[history] labels: the first read lists what is held, a later read lists only what was added and removed", () => {
  const labels = build(SNAP).byId["1"].rows.filter((r) => r.kind === "label");
  assert.deepEqual(labels.map((r) => r.change), [
    "Label added: All Clients (1052619) (held at the first CentralReach read)",
    "Label added: 97151 Services (1156743) (held at the first CentralReach read)",
    "Label added: Staffed 97153 (1156746)",
    "Label removed: 97151 Services (1156743)",
  ]);
  assert.equal(labels[0].step, "check E3-W");
  assert.match(labels[0].by, /^integration label POST \(sync at or before 2026-12-16T21:26:55.000Z\)$/);
});

test("[history] no snapshot: label rows still show and the record says the HubSpot read is missing", () => {
  const h = build(null).byId["1"];
  assert.match(h.note, /No HubSpot history snapshot yet/);
  assert.ok(h.rows.every((r) => r.kind === "label"));
});
