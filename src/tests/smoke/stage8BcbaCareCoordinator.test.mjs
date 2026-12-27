// B11 (O-17, Zeke 2026-11-25, batch 3 item 11, 11.b and A; Q-054, Zeke 2026-12-02: the source is
// the record owner): the BCBA Care Coordinator, Employee Meta 140495, through the real employee worker. Spec: A4.4, A4.5 and A4.7 items 10 to 15 of
// docs/workstreams/architecture-update/batch3-verification-2026-11-25.md. The rule itself is
// shared with the Case (careCoordinatorMapping.test.mjs).
// Only HubSpot is faked. The mapper, the hash, cosmosState.mjs (in-memory container) and
// centralReachClient.mjs (fake HTTP adapter) are real. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import { CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS } from "../../constants/centralReach.mjs";
import { HUBSPOT_EMPLOYEE_TYPES } from "../../constants/hubspot.mjs";
import { ownersReadRefusedError } from "../../lib/hubspotClient.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import { employeeWorkflowDeps, fakeOwners, httpError, hubspotAnswer } from "./stage2Fakes.mjs";
import {
  BCBA_LINK,
  METADATA_DELETE,
  METADATA_PUT,
  counters,
  linkedBcba,
  linkedBt,
  setup,
  stage3Bcba
} from "./stage3WorkerFakes.mjs";

const FIELD = CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.BCBA_CARE_COORDINATOR;
const EMAIL = "ann.lee@example.com";
const THREE_LINES = `Ann\nLee\n${EMAIL}`;

// Q-054 (Zeke 2026-12-02): the Care Coordinator is the BCBA owner. The owners API fake answers
// these owner IDs (active or archived alike, 12/04); any other ID answers OWNER_NOT_FOUND, as a 404
// on both the plain and the archived read does.
const OWNERS = Object.freeze({
  101: { firstName: "Ann", lastName: "Lee", email: EMAIL },
  102: { firstName: "Riley", lastName: "Chen", email: "riley.chen@example.com" },
  103: { firstName: " ", lastName: "", email: null },
  201: { firstName: "Old", lastName: "One", email: EMAIL },
  202: { firstName: "New", lastName: "Two", email: EMAIL }
});
const NOT_FOUND = "199";
const ownedBy = (ownerId) => ({ hubspot_owner_id: ownerId });

function runBcba(record, { logs = [], extra = {}, owners = fakeOwners(OWNERS) } = {}) {
  return runEmployeeSyncWorkflow(
    { recordId: record.properties.hs_object_id, employeeType: HUBSPOT_EMPLOYEE_TYPES.BCBA },
    { ...employeeWorkflowDeps({ record, logs }), getOwnerById: owners.getOwnerById, ...extra }
  );
}

function fieldCalls(crCalls, name) {
  return crCalls.filter((call) => call.name === name && Number(call.url.split("/").at(-1)) === FIELD);
}

// The CentralReach calls one run makes, and its result.
async function runCounted({ container, cr, record, logs, extra, owners }) {
  const count = counters({ container, cr, record });
  const start = count.mark();
  const result = await runBcba(record, { logs, extra, owners });
  const done = count.since(start);
  return { result, puts: fieldCalls(done.crCalls, METADATA_PUT), deletes: fieldCalls(done.crCalls, METADATA_DELETE), done };
}

const savedHash = (container) =>
  container.get(BCBA_LINK.pk, BCBA_LINK.id)?.data?.fieldHashes?.[`metadata.${FIELD}`];

// A BCBA reader whose second answer (the confirm read after the writes) holds `change`.
function changedOnConfirmRead(record, change) {
  let reads = 0;
  return async (_id, _type, names) => {
    reads += 1;
    const answer = record.read();
    if (reads === 2) {
      Object.assign(answer.properties, change);
    }
    return hubspotAnswer(answer, names);
  };
}

const isStale = (error) => error?.code === "SYNC_STALE";

test("[B11] a linked BCBA with an owner sends 140495 as the owner's first name, last name and email, one per line; the owners API is called with the record's owner ID", async () => {
  const { container, cr } = setup();
  const record = linkedBcba(cr, ownedBy("101"));
  const owners = fakeOwners(OWNERS);
  const { result, puts, deletes } = await runCounted({ container, cr, record, owners });

  assert.equal(result.status, "success");
  assert.equal(puts.length, 1);
  assert.deepEqual(puts[0].body, { inputValue: THREE_LINES });
  assert.equal(deletes.length, 0);
  assert.ok(savedHash(container));
  // The first read and the confirm read each resolve the owner of their own answer.
  assert.deepEqual(owners.calls, ["101", "101"]);
});

test("[B11] a new BCBA created with an owner gets 140495 too", async () => {
  const { container, cr } = setup();
  const record = stage3Bcba({ employee_id: "", email: "pat.work@example.com", ucaba_email_address: "pat.work@unitedcareaba.com", ...ownedBy("101") });
  const { result, puts } = await runCounted({ container, cr, record });

  assert.equal(result.operation, "create");
  assert.equal(puts.length, 1);
  assert.deepEqual(puts[0].body, { inputValue: THREE_LINES });
});

test("[B11] an owner change on a linked BCBA sends the new Care Coordinator to 140495", async () => {
  const { container, cr } = setup();
  const record = linkedBcba(cr, ownedBy("101"));
  assert.equal((await runBcba(record)).status, "success");

  Object.assign(record.properties, ownedBy("102"));
  const { result, puts } = await runCounted({ container, cr, record });
  assert.equal(result.status, "success");
  assert.equal(puts.length, 1);
  assert.deepEqual(puts[0].body, { inputValue: "Riley\nChen\nriley.chen@example.com" });
});

// 12/04 Zeke ("only update the Care Coordinator based on what's read from hubspot"; replaces "clear
// when the owner is deactivated"): a removed owner clears 140495; a deactivated owner is read with
// its name; an owner ID HubSpot returns no owner for, or an owner with all three parts blank, is
// left out.
test("[B11][3.18] 12/04: after a name was written, a blank owner and a removed owner (null key) clear 140495 once; the run is success with no coordinator warning", async () => {
  for (const ownerId of ["", null]) {
    const { container, cr } = setup();
    const record = linkedBcba(cr, ownedBy("101"));
    assert.equal((await runBcba(record)).status, "success");

    Object.assign(record.properties, ownedBy(ownerId));
    const logs = [];
    const { result, puts, deletes } = await runCounted({ container, cr, record, logs });
    const label = String(ownerId);
    assert.equal(result.status, "success", label);
    assert.equal(puts.length, 0, label);
    assert.equal(deletes.length, 1, label);
    const warning = logs.find((entry) => entry.message === "Employee mapping warnings.");
    assert.equal((warning?.meta?.warningCodes || []).includes("care_coordinator_not_ready"), false, label);

    const again = await runCounted({ container, cr, record });
    assert.equal(again.result.status, "noop", label);
    assert.equal(again.deletes.length, 0, label);
  }
});

test("[B11][3.18][12/04] an owner ID HubSpot returns no owner for (404 on both reads) leaves 140495 out with the warning care_coordinator_not_ready: no PUT, no DELETE, the saved hash kept", async () => {
  const { container, cr } = setup();
  const record = linkedBcba(cr, ownedBy("101"));
  assert.equal((await runBcba(record)).status, "success");
  const hashAfterWrite = savedHash(container);

  Object.assign(record.properties, ownedBy(NOT_FOUND));
  const logs = [];
  const { result, puts, deletes } = await runCounted({ container, cr, record, logs });
  assert.equal(result.status, "noop");
  assert.equal(puts.length, 0);
  assert.equal(deletes.length, 0);
  assert.equal(savedHash(container), hashAfterWrite);
  const warning = logs.find((entry) => entry.message === "Employee mapping warnings.");
  assert.deepEqual(warning?.meta?.warningCodes, ["care_coordinator_not_ready"]);
});

test("[B11][3.18] an owner with all three parts blank leaves 140495 out with the warning care_coordinator_not_ready: no PUT, no DELETE, the saved hash kept, the run not failed", async () => {
  const { container, cr } = setup();
  const record = linkedBcba(cr, ownedBy("101"));
  assert.equal((await runBcba(record)).status, "success");
  const hashAfterWrite = savedHash(container);
  assert.ok(hashAfterWrite);

  Object.assign(record.properties, ownedBy("103"));
  const logs = [];
  const { result, puts, deletes } = await runCounted({ container, cr, record, logs });
  // Nothing else changed and 140495 is left out, so the run is a noop.
  assert.equal(result.status, "noop");
  assert.equal(puts.length, 0);
  assert.equal(deletes.length, 0);
  assert.equal(savedHash(container), hashAfterWrite);
  const warning = logs.find((entry) => entry.message === "Employee mapping warnings.");
  assert.deepEqual(warning?.meta?.warningCodes, ["care_coordinator_not_ready"]);
  assert.equal(/Ann|Lee|example\.com/.test(JSON.stringify(logs)), false);
});

test("[B11] a BCBA whose Care Coordinator was never written and that has no owner sends nothing to 140495", async () => {
  const { container, cr } = setup();
  const record = linkedBcba(cr, ownedBy(""));
  const { result, puts, deletes } = await runCounted({ container, cr, record });

  assert.equal(result.status, "success");
  // 12/04: no owner is a blank, but a blank clears only what the integration wrote: nothing here.
  assert.equal(puts.length, 0);
  assert.equal(deletes.length, 0);
});

test("[B11] an owner that changes, or is removed, between the first read and the confirm read ends the run SYNC_STALE", async () => {
  for (const [first, confirm] of [
    ["", "101"],
    ["101", "102"],
    ["101", ""]
  ]) {
    const { cr } = setup();
    const record = linkedBcba(cr, ownedBy(first));
    const reader = changedOnConfirmRead(record, ownedBy(confirm));
    await assert.rejects(runBcba(record, { extra: { getBcbaRecordById: reader } }), isStale, `${first} -> ${confirm}`);
  }
});

// Rule 5.8 with row 3.18 (the Case versions are in laneDCaseReads.test.mjs): after a run that did
// not finish clean, an omitted 140495 keeps the unsettled hash, not the last clean one.
const lastSent = (cr) => fieldCalls(cr.calls, METADATA_PUT).at(-1)?.body?.inputValue;
const putCount = (cr) => fieldCalls(cr.calls, METADATA_PUT).length;

test("[B11][3.18] clean \"Old One\"; a stale run sends \"New Two\"; a run with no owner ends clean: a later \"Old One\" is sent again", async () => {
  const { cr } = setup();
  const record = linkedBcba(cr, ownedBy("201"));
  assert.equal((await runBcba(record)).status, "success");

  Object.assign(record.properties, ownedBy("202"));
  const removed = changedOnConfirmRead(record, ownedBy(""));
  await assert.rejects(runBcba(record, { extra: { getBcbaRecordById: removed } }), isStale);
  assert.equal(lastSent(cr), `New\nTwo\n${EMAIL}`);

  Object.assign(record.properties, ownedBy(""));
  assert.equal((await runBcba(record)).status, "success");
  const putsBefore = putCount(cr);

  // The old owner again: CentralReach may still hold "New Two", so the value is sent.
  Object.assign(record.properties, ownedBy("201"));
  assert.equal((await runBcba(record)).status, "success");
  assert.equal(putCount(cr), putsBefore + 1);
  assert.equal(lastSent(cr), `Old\nOne\n${EMAIL}`);
});

test("[B11][3.18] clean \"Old One\"; a stale run with no owner (140495 cleared from 12/04), then a stale run that sends \"New Two\", then a run with no owner that ends clean: a later \"Old One\" is sent again", async () => {
  const { cr } = setup();
  const record = linkedBcba(cr, ownedBy("201"));
  assert.equal((await runBcba(record)).status, "success");

  // Another field changed while the BCBA had no owner; the confirm read finds the owner back.
  Object.assign(record.properties, ownedBy(""), { medicaid_id__ny: "NY1" });
  const ownerBack = changedOnConfirmRead(record, ownedBy("201"));
  await assert.rejects(runBcba(record, { extra: { getBcbaRecordById: ownerBack } }), isStale);

  Object.assign(record.properties, ownedBy("202"));
  const removed = changedOnConfirmRead(record, ownedBy(""));
  await assert.rejects(runBcba(record, { extra: { getBcbaRecordById: removed } }), isStale);
  assert.equal(lastSent(cr), `New\nTwo\n${EMAIL}`);

  Object.assign(record.properties, ownedBy(""));
  assert.equal((await runBcba(record)).status, "success");
  const putsBefore = putCount(cr);

  Object.assign(record.properties, ownedBy("201"));
  assert.equal((await runBcba(record)).status, "success");
  assert.equal(putCount(cr), putsBefore + 1);
  assert.equal(lastSent(cr), `Old\nOne\n${EMAIL}`);
});

test("[B11][4.18] an answer without the hubspot_owner_id key is a failed read: error, no owners call, no CentralReach call", async () => {
  const { container, cr } = setup();
  const record = linkedBcba(cr, ownedBy("101"));
  const owners = fakeOwners(OWNERS);
  const reader = async (_id, _type, names) => {
    const answer = hubspotAnswer(record.read(), names);
    delete answer.properties.hubspot_owner_id;
    return answer;
  };
  const { result, done } = await runCounted({ container, cr, record, owners, extra: { getBcbaRecordById: reader } });
  assert.equal(result.status, "error");
  assert.deepEqual(done.crCalls, []);
  assert.deepEqual(owners.calls, []);
  assert.equal(record.properties.last_sync_error, "Missing from the HubSpot answer: hubspot_owner_id");
});

test("[B11] a refused owners read (403, scope crm.objects.owners.read missing) fails the run with HUBSPOT_READ_FAILED and an error log naming the scope; it is never read as no owner and nothing is sent to CentralReach", async () => {
  const { container, cr } = setup();
  const record = linkedBcba(cr, ownedBy("101"));
  const logs = [];
  const owners = {
    getOwnerById: async () => {
      throw ownersReadRefusedError(403);
    }
  };
  const count = counters({ container, cr, record });
  const start = count.mark();
  await assert.rejects(runBcba(record, { logs, owners }), (error) => error.code === "HUBSPOT_READ_FAILED");
  assert.deepEqual(count.since(start).crCalls, []);
  const refused = logs.find((entry) => entry.level === "error" && entry.message.includes("crm.objects.owners.read"));
  assert.ok(refused, "the refused owners read is logged as an error naming the scope");
  assert.equal(refused.meta.requiredScope, "crm.objects.owners.read");
  assert.equal(refused.meta.status, 403);
});

test("[B11] a BT/RBT run never calls the owners API", async () => {
  const { cr } = setup();
  const owners = fakeOwners(OWNERS);
  const record = linkedBt(cr, ownedBy("101"));
  const result = await runEmployeeSyncWorkflow(
    { recordId: record.properties.hs_object_id, employeeType: HUBSPOT_EMPLOYEE_TYPES.BT_RBT },
    { ...employeeWorkflowDeps({ record }), getOwnerById: owners.getOwnerById }
  );
  assert.equal(result.status, "success");
  assert.deepEqual(owners.calls, []);
});

// --- 12/04 review fix pass (case review item 5) ---

test("[B11][12/04] a BCBA create with no owner sends nothing to 140495: no PUT and no clear", async () => {
  const { container, cr } = setup();
  const record = stage3Bcba({
    employee_id: "",
    email: "pat.work@example.com",
    ucaba_email_address: "pat.work@unitedcareaba.com",
    ...ownedBy("")
  });
  const { result, puts, deletes } = await runCounted({ container, cr, record });
  assert.equal(result.operation, "create");
  assert.equal(puts.length, 0);
  assert.equal(deletes.length, 0);
});

test("[B11][12/04] a 400 from the owners API ends the BCBA run as a permanent error: no clear, no write to 140495", async () => {
  const { container, cr } = setup();
  const record = linkedBcba(cr, ownedBy("101"));
  assert.equal((await runBcba(record)).status, "success");
  Object.assign(record.properties, ownedBy("102"));
  const rejected = Object.assign(httpError(400), { provider: "hubspot" });
  const owners = { getOwnerById: async () => { throw rejected; } };
  const { result, puts, deletes, done } = await runCounted({ container, cr, record, owners });
  assert.equal(result.status, "error");
  assert.equal(puts.length, 0);
  assert.equal(deletes.length, 0);
  assert.deepEqual(done.crWrites, []);
});

// HEAD scenario "first written by a run that then went stale is still cleared by a later
// no_owner", in its 12/04 form.
test("[B11][3.18][12/04] a name first sent by a run that then went stale is cleared by a later run with no owner", async () => {
  const { container, cr } = setup();
  const record = linkedBcba(cr, ownedBy(""));
  assert.equal((await runBcba(record)).status, "success");

  Object.assign(record.properties, ownedBy("101"));
  const reader = changedOnConfirmRead(record, ownedBy(""));
  await assert.rejects(runBcba(record, { extra: { getBcbaRecordById: reader } }), isStale);
  assert.equal(lastSent(cr), THREE_LINES);

  Object.assign(record.properties, ownedBy(""));
  const { result, deletes } = await runCounted({ container, cr, record });
  assert.equal(result.status, "success");
  assert.equal(deletes.length, 1);
});
