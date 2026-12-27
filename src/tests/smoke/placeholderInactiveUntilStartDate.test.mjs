// Danny item 4 (12/11; Zeke QU a, QV a, QW a, QX a, QY a): an employee the integration creates with
// no start date is set Inactive right after the create (PUT isActive false), and Active once a start
// date is filled in HubSpot (PUT isActive true, once). Created with a date: it stays Active. After
// Active, nothing deactivates it. An employee the integration did not create is never touched.
// Start dates (sandbox names, pending Sara): BT/RBT final_confirmed_start_date_1 or
// final_confirmed_start_date_2. BCBA (Zeke 12/14, was bcba_informed_start_date): the United Care
// email ucaba_email_address; a BCBA without it is created from `email`, and the PUT that sets it
// Active also switches the CentralReach primary email to it.
// Only HubSpot is faked. The mapper, the validator, the hash, cosmosState.mjs (in-memory
// container) and centralReachClient.mjs (fake HTTP adapter) are real. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import {
  PLACEHOLDER_STATUS,
  activationAllowed,
  hasConfirmedStartDate,
  holdsPendingCreate,
  placeholderFailureCode,
  placeholderIsActive,
  placeholderStatusAtCreate,
  placeholderStatusFor
} from "../../lib/placeholderActivation.mjs";
import { EMPLOYEE_START_DATE_PROPERTIES } from "../../constants/hubspot.mjs";
import { PRIMARY_EMAIL_DIFFERS_WARNING } from "../../lib/centralReachClient.mjs";
import { employeeRequestProperties } from "../../mappings/employees/employeeProperties.mjs";
import { createdBefore1222, employeeWorkflowDeps, httpError, timeoutError } from "./stage2Fakes.mjs";
import {
  BCBA_LINK,
  BT_LINK,
  EMPLOYEE_GET,
  seedStoredEmployee,
  setup,
  stage3Bcba,
  stage3Bt,
  testClock
} from "./stage3WorkerFakes.mjs";

const EMPLOYEE_POST = "POST /contacts/employee";
const EMPLOYEE_PUT = "PUT /contacts/employee/{id}";
const START_DATE = "2026-12-15";

const TYPES = [
  {
    name: "BCBA",
    recordId: "HS2",
    employeeType: "bcba",
    link: BCBA_LINK,
    // Zeke 12/14: the BCBA is made Active by its United Care email, not a start date. A new BCBA
    // without one is created from `email`; `filled` turns a test date into a distinct UCA email.
    dateProperty: "ucaba_email_address",
    filled: (date) => `pat.${date}@ucaba.example`,
    newRecord: (properties = {}) =>
      stage3Bcba({
        employee_id: "",
        email: "pat@uca.example",
        ucaba_email_address: "",
        ...properties
      })
  },
  {
    name: "BT/RBT",
    recordId: "HS1",
    employeeType: "bt_rbt",
    link: BT_LINK,
    dateProperty: "final_confirmed_start_date_1",
    filled: (date) => date,
    newRecord: (properties = {}) => stage3Bt({ employee_id: "", final_confirmed_start_date_1: "", ...properties })
  }
];

function run(type, record, logs = [], clock = null) {
  return runEmployeeSyncWorkflow(
    { recordId: type.recordId, employeeType: type.employeeType },
    { ...employeeWorkflowDeps({ record, logs }), ...createdBefore1222, ...(clock ? { now: clock.now } : {}) }
  );
}

const savedLink = (container, key) => container.get(key.pk, key.id)?.data || {};
const putBodies = (cr) => cr.calls.filter((call) => call.name === EMPLOYEE_PUT).map((call) => call.body);
const isActivePuts = (cr) => putBodies(cr).filter((body) => Object.hasOwn(body || {}, "isActive"));

// The fake PUT does not store what it is sent. CentralReach does keep isActive, so this keeps it
// too, and returns the changes the integration made ({ id, to }). A create lands Active. An update
// sends the held isActive back (the PUT body is the read with the mapped keys laid over it); that
// is not a change. Not used with a failing PUT: it is applied before the fake fails the call.
function keepIsActive(cr) {
  const changes = [];
  cr.onRequest = (name, { url, body }) => {
    if (name !== EMPLOYEE_PUT || !Object.hasOwn(body || {}, "isActive")) {
      return;
    }
    const id = url.split("/").at(-1);
    const stored = cr.employees.get(id);
    if (!stored) {
      return;
    }
    if (body.isActive !== (stored.isActive ?? true)) {
      changes.push({ id, to: body.isActive });
    }
    stored.isActive = body.isActive;
  };
  return changes;
}

// A 503 with a Retry-After longer than the in-process wait: failed at once, retried by the queue.
function temporaryError() {
  return httpError(503, { headers: { "retry-after": "120" } });
}

// --- The rule, without the worker ---

test("[BR12][Danny-4] the activation properties live in one constant; filled counts (any value), BT/RBT either date, BCBA (Zeke 12/14) ucaba_email_address", () => {
  assert.deepEqual([...EMPLOYEE_START_DATE_PROPERTIES.bcba], ["ucaba_email_address"]);
  assert.deepEqual([...EMPLOYEE_START_DATE_PROPERTIES.bt_rbt], [
    "final_confirmed_start_date_1",
    "final_confirmed_start_date_2"
  ]);
  for (const type of ["bcba", "bt_rbt"]) {
    for (const name of EMPLOYEE_START_DATE_PROPERTIES[type]) {
      assert.equal(employeeRequestProperties(type).includes(name), true, `${type} requests ${name}`);
    }
  }
  assert.equal(hasConfirmedStartDate("bcba", { ucaba_email_address: "pat@unitedcareaba.com" }), true);
  assert.equal(hasConfirmedStartDate("bcba", { ucaba_email_address: "  " }), false);
  // Zeke 12/14: bcba_informed_start_date and `email` no longer activate a BCBA.
  assert.equal(hasConfirmedStartDate("bcba", { bcba_informed_start_date: START_DATE }), false);
  assert.equal(hasConfirmedStartDate("bcba", { email: "pat@uca.example" }), false);
  assert.equal(hasConfirmedStartDate("bcba", { final_confirmed_start_date_1: START_DATE }), false);
  assert.equal(hasConfirmedStartDate("bt_rbt", { final_confirmed_start_date_1: START_DATE }), true);
  assert.equal(hasConfirmedStartDate("bt_rbt", { final_confirmed_start_date_2: START_DATE }), true);
  assert.equal(
    hasConfirmedStartDate("bt_rbt", { final_confirmed_start_date_1: null, final_confirmed_start_date_2: " " }),
    false
  );
  assert.equal(hasConfirmedStartDate("bt_rbt", { bcba_informed_start_date: START_DATE }), false);
});

test("[BR12][Danny-4] the decision: Inactive at create without a date; Active once filled; nothing after; only for the saved CR ID", () => {
  const { DEACTIVATE_PENDING, AWAITING_START_DATE } = PLACEHOLDER_STATUS;
  assert.equal(placeholderStatusAtCreate("bcba", {}), DEACTIVATE_PENDING);
  assert.equal(placeholderStatusAtCreate("bcba", { ucaba_email_address: "pat@unitedcareaba.com" }), null);
  assert.equal(
    placeholderStatusAtCreate("bcba", { email: "pat@uca.example", bcba_informed_start_date: START_DATE }),
    DEACTIVATE_PENDING
  );
  const dated = { final_confirmed_start_date_2: START_DATE };
  assert.equal(placeholderIsActive({ status: DEACTIVATE_PENDING, employeeType: "bt_rbt", properties: {} }), false);
  assert.equal(placeholderIsActive({ status: AWAITING_START_DATE, employeeType: "bt_rbt", properties: {} }), null);
  assert.equal(placeholderIsActive({ status: AWAITING_START_DATE, employeeType: "bt_rbt", properties: dated }), true);
  assert.equal(placeholderIsActive({ status: DEACTIVATE_PENDING, employeeType: "bt_rbt", properties: dated }), true);
  // Activated (status cleared) or never created by the integration: never sent, date or not.
  assert.equal(placeholderIsActive({ status: null, employeeType: "bt_rbt", properties: dated }), null);
  assert.equal(placeholderIsActive({ status: null, employeeType: "bt_rbt", properties: {} }), null);
  // The status counts for the CR ID it was saved for only.
  const link = { placeholderStatus: AWAITING_START_DATE, placeholderContactId: "9001" };
  assert.equal(placeholderStatusFor(link, "9001"), AWAITING_START_DATE);
  assert.equal(placeholderStatusFor(link, "5555"), null);
  const beforeId = { placeholderStatus: DEACTIVATE_PENDING, placeholderContactId: null };
  assert.equal(placeholderStatusFor(beforeId, "9001"), null);
  assert.equal(placeholderStatusFor(beforeId, "9001", { ownCreate: true }), DEACTIVATE_PENDING);
  // QAC is not decided: the seam allows every activation today.
  assert.equal(
    activationAllowed({ employeeType: "bt_rbt", properties: { entered_in_centralreach: "No- Made Inactive" } }),
    true
  );
});

// --- The worker, end to end against the fakes ---

for (const type of TYPES) {
  test(`[BR12][Danny-4] ${type.name}: created with no start date: POST, then PUT isActive false; employee_id, labels and metadata as before`, async () => {
    const { container, cr } = setup();
    const record = type.newRecord();
    const result = await run(type, record);

    assert.equal(result.status, "success");
    assert.equal(result.operation, "create");
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    // The create body carries no isActive (the POST has no such field).
    const post = cr.calls.find((call) => call.name === EMPLOYEE_POST);
    assert.equal(Object.hasOwn(post.body, "isActive"), false);
    // Right after the create: the read of the new employee, then one PUT with isActive false.
    const names = cr.calls.map((call) => call.name);
    const postAt = names.indexOf(EMPLOYEE_POST);
    assert.equal(names[postAt + 1], EMPLOYEE_GET);
    assert.equal(names[postAt + 2], EMPLOYEE_PUT);
    assert.deepEqual(isActivePuts(cr).map((body) => body.isActive), [false]);
    const put = cr.calls[postAt + 2];
    assert.equal(put.url.endsWith(`/${result.crContactId}`), true);
    // The PUT is a full update body: the External System ID and the date of birth go with it.
    assert.equal(put.body.externalSystemId, type.recordId);
    assert.equal(put.body.dateOfBirth, post.body.dateOfBirth);
    // Labels and metadata are still sent; employee_id is still written back.
    assert.equal(cr.count("POST /contacts/{id}/labels") >= 1, true);
    assert.equal(cr.count("PUT /contacts/{id}/metadata/{fieldId}") >= 1, true);
    assert.equal(record.properties.employee_id, String(result.crContactId));
    // The link record: Inactive, waiting for the start date, for this CR ID.
    const link = savedLink(container, type.link);
    assert.equal(link.placeholderStatus, PLACEHOLDER_STATUS.AWAITING_START_DATE);
    assert.equal(link.placeholderContactId, String(result.crContactId));
  });

  test(`[BR12][Danny-4] ${type.name}: created with the start date already filled stays Active: no isActive PUT (QX a)`, async () => {
    const { container, cr } = setup();
    const record = type.newRecord({ [type.dateProperty]: type.filled(START_DATE) });
    const result = await run(type, record);

    assert.equal(result.status, "success");
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.equal(cr.count(EMPLOYEE_PUT), 0);
    assert.equal(savedLink(container, type.link).placeholderStatus, null);
    assert.equal(record.properties.employee_id, String(result.crContactId));
  });

  test(`[BR12][Danny-4] ${type.name}: no Active without a date; the date filled sends PUT isActive true once; then never again`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = type.newRecord();
    const created = await run(type, record);
    const id = String(created.crContactId);
    assert.deepEqual(changes, [{ id, to: false }]);

    // A mapped field changes while the date is blank: the update lands, isActive is not changed.
    record.properties.last_name = "Okonkwo";
    const before = cr.calls.length;
    assert.equal((await run(type, record)).status, "success");
    assert.equal(cr.calls.slice(before).filter((call) => call.name === EMPLOYEE_PUT).length, 1);
    assert.deepEqual(changes, [{ id, to: false }]);
    assert.equal(cr.employees.get(id).isActive, false);

    // The start date is filled: isActive true, though no mapped field changed.
    record.properties[type.dateProperty] = type.filled(START_DATE);
    const activationStart = cr.calls.length;
    assert.equal((await run(type, record)).status, "success");
    const activation = cr.calls.slice(activationStart).filter((call) => call.name === EMPLOYEE_PUT);
    assert.deepEqual(activation.map((call) => call.body.isActive), [true]);
    assert.deepEqual(changes, [
      { id, to: false },
      { id, to: true }
    ]);
    assert.equal(savedLink(container, type.link).placeholderStatus, null);

    // The next run with the same date: nothing to send, no CentralReach call at all.
    const quietStart = cr.calls.length;
    assert.equal((await run(type, record)).status, "noop");
    assert.equal(cr.calls.length, quietStart);
    assert.equal(changes.length, 2);
  });

  test(`[BR12][Danny-4] ${type.name}: after Active, the date cleared and a later change never deactivate (QY a)`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = type.newRecord();
    const created = await run(type, record);
    const id = String(created.crContactId);
    record.properties[type.dateProperty] = type.filled(START_DATE);
    await run(type, record);
    assert.equal(cr.employees.get(id).isActive, true);

    // The date is cleared, and in the same run a mapped field changes (as on a stage move).
    record.properties[type.dateProperty] = "";
    record.properties.last_name = "Terminated";
    const start = cr.calls.length;
    assert.equal((await run(type, record)).status, "success");
    const puts = cr.calls.slice(start).filter((call) => call.name === EMPLOYEE_PUT);
    assert.equal(puts.length, 1);
    // The held isActive (true) is sent back as read; it is not changed.
    assert.equal(puts[0].body.isActive, true);
    // A later run with nothing changed sends nothing.
    const quietStart = cr.calls.length;
    assert.equal((await run(type, record)).status, "noop");
    assert.equal(cr.calls.length, quietStart);
    assert.equal(cr.employees.get(id).isActive, true);
    assert.deepEqual(changes, [
      { id, to: false },
      { id, to: true }
    ]);
    assert.equal(savedLink(container, type.link).placeholderStatus, null);
  });

  test(`[BR12][Danny-4] ${type.name}: an employee the integration did not create is never deactivated or activated`, async () => {
    for (const held of [true, false]) {
      const { container, cr } = setup();
      const changes = keepIsActive(cr);
      seedStoredEmployee(cr, "5100", type.recordId, { isActive: held });
      const record = type.newRecord({ employee_id: "5100", last_name: "Changed" });
      assert.equal((await run(type, record)).status, "success");
      record.properties[type.dateProperty] = type.filled(START_DATE);
      record.properties.first_name = "Changed";
      assert.equal((await run(type, record)).status, "success");
      assert.equal(cr.count(EMPLOYEE_PUT), 2);
      assert.deepEqual(changes, [], `held ${held}`);
      assert.equal(cr.employees.get("5100").isActive, held);
      assert.equal(cr.count(EMPLOYEE_POST), 0);
      assert.equal(savedLink(container, type.link).placeholderStatus ?? null, null);
    }
  });

  test(`[BR12][Danny-4] ${type.name}: an Inactive placeholder a person set Active by hand is left Active while the date is blank`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = type.newRecord();
    const created = await run(type, record);
    const id = String(created.crContactId);
    cr.employees.get(id).isActive = true;
    record.properties.last_name = "Okonkwo";
    assert.equal((await run(type, record)).status, "success");
    assert.deepEqual(changes, [{ id, to: false }]);
    assert.equal(cr.employees.get(id).isActive, true);
    assert.equal(savedLink(container, type.link).placeholderStatus, PLACEHOLDER_STATUS.AWAITING_START_DATE);
  });

  test(`[BR12][Danny-4] ${type.name}: placeholder status is kept per CR ID: a different employee_id later typed in HubSpot is never touched`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = type.newRecord();
    await run(type, record);
    seedStoredEmployee(cr, "5100", type.recordId, { isActive: true });
    record.properties.employee_id = "5100";
    record.properties[type.dateProperty] = type.filled(START_DATE);
    record.properties.last_name = "Okonkwo";
    assert.equal((await run(type, record)).status, "success");
    assert.equal(changes.filter((change) => change.id === "5100").length, 0);
    assert.equal(savedLink(container, type.link).placeholderStatus, PLACEHOLDER_STATUS.AWAITING_START_DATE);
  });

  test(`[BR12][Danny-4] ${type.name}: the Inactive PUT fails for good (400): the create stands, employee_id is written, the record shows error, the next run sends it again`, async () => {
    const { container, cr } = setup();
    cr.fail(EMPLOYEE_PUT, httpError(400));
    const logs = [];
    const record = type.newRecord();
    const result = await run(type, record, logs);

    assert.equal(result.status, "error");
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    const id = String(result.crContactId);
    assert.match(id, /^\d+$/);
    assert.equal(record.properties.employee_id, id);
    assert.equal(record.properties.last_sync_status, "error");
    const link = savedLink(container, type.link);
    assert.equal(link.crContactId, id);
    assert.equal(link.placeholderStatus, PLACEHOLDER_STATUS.DEACTIVATE_PENDING);
    assert.equal(link.placeholderContactId, id);
    const warning = logs.find((entry) => entry.meta?.code === "PLACEHOLDER_DEACTIVATE_FAILED");
    assert.equal(warning?.level, "warn");
    assert.equal(warning.meta.status, 400);

    // The next run of the record (a retry, the daily sweep or a webhook): linked, no second
    // POST, the Inactive PUT is sent again.
    const retry = await run(type, record);
    assert.equal(retry.status, "success");
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.deepEqual(isActivePuts(cr).map((body) => body.isActive), [false, false]);
    assert.equal(record.properties.last_sync_status, "success");
    assert.equal(savedLink(container, type.link).placeholderStatus, PLACEHOLDER_STATUS.AWAITING_START_DATE);
  });

  test(`[BR12][Danny-4] ${type.name}: the Inactive PUT fails for now (503): the run is retried, employee_id is written, no second create`, async () => {
    const { container, cr } = setup();
    cr.fail(EMPLOYEE_PUT, temporaryError());
    const record = type.newRecord();
    await assert.rejects(run(type, record), (error) => error?.response?.status === 503);

    const link = savedLink(container, type.link);
    assert.match(String(link.crContactId), /^\d+$/);
    assert.equal(record.properties.employee_id, String(link.crContactId));
    // A temporary failure shows no status until the last attempt (decision 1).
    assert.notEqual(record.properties.last_sync_status, "error");
    assert.equal(link.placeholderStatus, PLACEHOLDER_STATUS.DEACTIVATE_PENDING);

    const retry = await run(type, record);
    assert.equal(retry.status, "success");
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.deepEqual(isActivePuts(cr).map((body) => body.isActive), [false, false]);
    assert.equal(savedLink(container, type.link).placeholderStatus, PLACEHOLDER_STATUS.AWAITING_START_DATE);
  });
}

test("[BR12][Danny-4] a create whose answer never arrived: the next run links its own create and sends the Inactive PUT", async () => {
  for (const type of TYPES) {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = type.newRecord();
    // CentralReach creates the employee, but the answer never arrives.
    cr.fail(EMPLOYEE_POST, timeoutError(), { afterHandling: true });
    await assert.rejects(run(type, record), (error) => error.code === "CR_CREATE_OUTCOME_UNKNOWN");
    assert.equal(savedLink(container, type.link).placeholderStatus, PLACEHOLDER_STATUS.DEACTIVATE_PENDING);
    assert.deepEqual(changes, [], type.name);

    const result = await run(type, record);
    assert.equal(result.status, "success", type.name);
    assert.equal(cr.count(EMPLOYEE_POST), 1, type.name);
    const id = String(result.crContactId);
    assert.deepEqual(changes, [{ id, to: false }], type.name);
    const link = savedLink(container, type.link);
    assert.equal(link.placeholderStatus, PLACEHOLDER_STATUS.AWAITING_START_DATE, type.name);
    assert.equal(link.placeholderContactId, id, type.name);
  }
});

// --- BCBA: the United Care email (Zeke 12/14, reverses the Q-058 "no fallback to email") ---

const BCBA_TYPE = TYPES.find((item) => item.name === "BCBA");
const UCA_EMAIL = "pat.work@ucaba.example";

// Zeke 12/19 (INA-B4): CentralReach's employee PUT cannot change the primary email, so the
// activation PUT keeps the email the BCBA was created with; the switch to the UCA email is a hand
// change in CentralReach, flagged by one warning. "A placeholder BCBA still goes Active once its
// United Care email is valid."
function emailWarnings(logs) {
  return logs.filter((entry) => entry.message === PRIMARY_EMAIL_DIFFERS_WARNING.message);
}

test("[BR12][B4][Danny-4] Zeke 12/14, 12/19 BCBA: no United Care email at create: created from email, set Inactive; filling ucaba_email_address sends one PUT with isActive true and CentralReach's email, one warning; no second create", async () => {
  const type = BCBA_TYPE;
  const { container, cr } = setup();
  const changes = keepIsActive(cr);
  const record = type.newRecord();
  const created = await run(type, record);
  assert.equal(created.status, "success");
  const id = String(created.crContactId);
  const post = cr.calls.find((call) => call.name === EMPLOYEE_POST);
  assert.equal(post.body.primaryEmail, "pat@uca.example");
  assert.deepEqual(changes, [{ id, to: false }]);

  record.properties.ucaba_email_address = UCA_EMAIL;
  const start = cr.calls.length;
  const logs = [];
  assert.equal((await run(type, record, logs)).status, "success");
  const puts = cr.calls.slice(start).filter((call) => call.name === EMPLOYEE_PUT);
  assert.equal(puts.length, 1, "one PUT activates");
  assert.equal(puts[0].body.isActive, true);
  assert.equal(puts[0].body.primaryEmail, "pat@uca.example", "CentralReach's email is kept");
  assert.equal(cr.employees.get(id).primaryEmail, "pat@uca.example");
  assert.equal(emailWarnings(logs).length, 1);
  assert.equal(emailWarnings(logs)[0].meta.crContactId, id);
  assert.equal(JSON.stringify(logs).includes(UCA_EMAIL), false);
  assert.equal(record.properties.last_sync_status, "success");
  assert.equal(puts[0].url.endsWith(`/${id}`), true);
  assert.deepEqual(changes, [
    { id, to: false },
    { id, to: true }
  ]);
  assert.equal(savedLink(container, type.link).placeholderStatus, null);
  // Duplicate safety: the employee is found by its CR ID and External System ID, never by email,
  // so the new UCA email makes no second create.
  assert.equal(cr.count(EMPLOYEE_POST), 1);
  assert.equal(record.properties.employee_id, id);
  const quiet = cr.calls.length;
  assert.equal((await run(type, record)).status, "noop");
  assert.equal(cr.calls.length, quiet);
});

test("[BR12][B4][Danny-4] Zeke 12/14 BCBA: created with ucaba_email_address filled: created Active with the UCA email, no isActive PUT", async () => {
  const type = BCBA_TYPE;
  const { container, cr } = setup();
  const record = type.newRecord({ ucaba_email_address: ` ${UCA_EMAIL.toUpperCase()} ` });
  const result = await run(type, record);
  assert.equal(result.status, "success");
  const post = cr.calls.find((call) => call.name === EMPLOYEE_POST);
  // Sent trimmed and lower-cased (readEmail).
  assert.equal(post.body.primaryEmail, UCA_EMAIL);
  assert.equal(cr.count(EMPLOYEE_PUT), 0);
  assert.equal(savedLink(container, type.link).placeholderStatus, null);
});

test("[BR12][B4][Danny-4] Zeke 12/14 BCBA: both ucaba_email_address and email blank: error, no CentralReach call", async () => {
  const type = BCBA_TYPE;
  const { container, cr } = setup();
  const record = type.newRecord({ email: "" });
  const result = await run(type, record);
  assert.equal(result.status, "error");
  assert.match(record.properties.last_sync_error, /Missing required field: ucaba_email_address/);
  assert.equal(cr.calls.length, 0);
  assert.equal(savedLink(container, type.link).placeholderStatus ?? null, null);
});

test("[BR12][Danny-4] Zeke 12/14 BCBA: filling bcba_informed_start_date alone no longer activates", async () => {
  const type = BCBA_TYPE;
  const { container, cr } = setup();
  const changes = keepIsActive(cr);
  const record = type.newRecord();
  const id = String((await run(type, record)).crContactId);
  record.properties.bcba_informed_start_date = START_DATE;
  record.properties.last_name = "Okonkwo";
  assert.equal((await run(type, record)).status, "success");
  assert.deepEqual(changes, [{ id, to: false }]);
  assert.equal(isActivePuts(cr).includes(true), false);
  assert.equal(savedLink(container, type.link).placeholderStatus, PLACEHOLDER_STATUS.AWAITING_START_DATE);
});

test("[BR12][B4][Danny-4] Zeke 12/14, 12/19 BCBA: the activation PUT fails: the next run sends isActive true again, with CentralReach's email", async () => {
  const type = BCBA_TYPE;
  const { container, cr } = setup();
  const record = type.newRecord();
  await run(type, record);
  record.properties.ucaba_email_address = UCA_EMAIL;
  cr.fail(EMPLOYEE_PUT, httpError(400));
  assert.equal((await run(type, record)).status, "error");
  assert.equal(savedLink(container, type.link).placeholderStatus, PLACEHOLDER_STATUS.AWAITING_START_DATE);
  const start = cr.calls.length;
  assert.equal((await run(type, record)).status, "success");
  const retry = cr.calls.slice(start).filter((call) => call.name === EMPLOYEE_PUT);
  assert.equal(retry.length, 1);
  assert.equal(retry[0].body.isActive, true);
  assert.equal(retry[0].body.primaryEmail, "pat@uca.example");
  assert.equal(cr.count(EMPLOYEE_POST), 1);
  assert.equal(savedLink(container, type.link).placeholderStatus, null);
});

// --- Follow-up 12/14: "The email needs to be valid." (review S2) and the fall back only for a
// create and a placeholder held Inactive (review S1) ---

const BAD_UCA = "pat.work-at-ucaba";
const UNREADABLE_UCA_NOTE = "Synced; not sent (unreadable value): ucaba_email_address";

test("[BR12][B4][BR21][Danny-4] Zeke 12/14 BCBA: a malformed ucaba_email_address at create: created from email and set Inactive; the UCA email is not sent; a code is logged, never the value", async () => {
  const type = BCBA_TYPE;
  const { container, cr } = setup();
  const changes = keepIsActive(cr);
  const logs = [];
  const record = type.newRecord({ ucaba_email_address: BAD_UCA });
  const result = await run(type, record, logs);
  assert.equal(result.status, "success");
  const id = String(result.crContactId);
  const post = cr.calls.find((call) => call.name === EMPLOYEE_POST);
  assert.equal(post.body.primaryEmail, "pat@uca.example");
  assert.deepEqual(changes, [{ id, to: false }]);
  assert.equal(savedLink(container, type.link).placeholderStatus, PLACEHOLDER_STATUS.AWAITING_START_DATE);
  assert.equal(record.properties.last_sync_error, UNREADABLE_UCA_NOTE);
  const warning = logs.find((entry) => entry.meta?.property === "ucaba_email_address");
  assert.equal(warning?.level, "warn");
  assert.equal(JSON.stringify(logs).includes(BAD_UCA), false);
  assert.equal(JSON.stringify(cr.calls).includes(BAD_UCA), false);
});

test("[BR12][B4][BR21][Danny-4] Zeke 12/14, 12/19 BCBA: a malformed ucaba_email_address on a placeholder: no activation, stays Inactive; fixed, it activates in one PUT and CentralReach keeps its email", async () => {
  const type = BCBA_TYPE;
  const { container, cr } = setup();
  const changes = keepIsActive(cr);
  const record = type.newRecord();
  const id = String((await run(type, record)).crContactId);

  record.properties.ucaba_email_address = BAD_UCA;
  const logs = [];
  const start = cr.calls.length;
  // Nothing mapped changed (the primary email is still `email`), so nothing is sent at all.
  assert.equal((await run(type, record, logs)).status, "noop");
  assert.equal(cr.calls.length, start, "no CentralReach call");
  assert.equal(logs.some((entry) => entry.level === "warn" && entry.meta?.property === "ucaba_email_address"), true);
  assert.equal(cr.employees.get(id).isActive, false);
  assert.equal(cr.employees.get(id).primaryEmail ?? "pat@uca.example", "pat@uca.example", "no switch");
  assert.equal(JSON.stringify(cr.calls).includes(BAD_UCA), false);
  assert.equal(JSON.stringify(logs).includes(BAD_UCA), false);
  assert.equal(record.properties.last_sync_error, UNREADABLE_UCA_NOTE);
  assert.equal(savedLink(container, type.link).placeholderStatus, PLACEHOLDER_STATUS.AWAITING_START_DATE);
  assert.deepEqual(changes, [{ id, to: false }]);

  record.properties.ucaba_email_address = " Pat.Work@UCABA.example ";
  const fixStart = cr.calls.length;
  const fixLogs = [];
  assert.equal((await run(type, record, fixLogs)).status, "success");
  const fixed = cr.calls.slice(fixStart).filter((call) => call.name === EMPLOYEE_PUT);
  assert.equal(fixed.length, 1);
  assert.equal(fixed[0].body.isActive, true);
  assert.equal(fixed[0].body.primaryEmail, "pat@uca.example");
  assert.equal(emailWarnings(fixLogs).length, 1);
  assert.equal(savedLink(container, type.link).placeholderStatus, null);
});

test("[BR12][B4][Danny-4] Zeke 12/14 (review S1), 12/19 BCBA: a placeholder held Inactive with a changed email keeps CentralReach's (warned); activation keeps it too; once Active, `email` is no longer compared", async () => {
  const type = BCBA_TYPE;
  const { cr } = setup();
  keepIsActive(cr);
  const record = type.newRecord();
  const id = String((await run(type, record)).crContactId);

  // Held Inactive: the fall back applies, so a changed `email` is compared, warned, not sent.
  record.properties.email = "pat.new@uca.example";
  const heldLogs = [];
  assert.equal((await run(type, record, heldLogs)).status, "success");
  assert.equal(cr.employees.get(id).primaryEmail, "pat@uca.example");
  assert.equal(emailWarnings(heldLogs).length, 1);

  // Activated by the UCA email: Active, CentralReach's email kept.
  record.properties.ucaba_email_address = UCA_EMAIL;
  assert.equal((await run(type, record)).status, "success");
  assert.equal(cr.employees.get(id).isActive, true);
  assert.equal(cr.employees.get(id).primaryEmail, "pat@uca.example");

  // Active now: the UCA email cleared and `email` changed: nothing compared, no warning.
  record.properties.ucaba_email_address = "";
  record.properties.email = "pat.other@uca.example";
  record.properties.last_name = "Okonkwo";
  const activeLogs = [];
  assert.equal((await run(type, record, activeLogs)).status, "success");
  assert.equal(cr.employees.get(id).primaryEmail, "pat@uca.example");
  assert.equal(cr.employees.get(id).isActive, true);
  assert.equal(emailWarnings(activeLogs).length, 0);
  assert.equal(JSON.stringify(cr.calls).includes("pat.other@uca.example"), false);
});

test("[BR12][Danny-4] BT/RBT: final_confirmed_start_date_2 alone activates (QV a)", async () => {
  const type = TYPES.find((item) => item.name === "BT/RBT");
  const { container, cr } = setup();
  const changes = keepIsActive(cr);
  const record = type.newRecord();
  const created = await run(type, record);
  const id = String(created.crContactId);
  record.properties.final_confirmed_start_date_2 = START_DATE;
  assert.equal((await run(type, record)).status, "success");
  assert.equal(record.properties.final_confirmed_start_date_1 ?? "", "");
  assert.deepEqual(changes, [
    { id, to: false },
    { id, to: true }
  ]);
  assert.equal(savedLink(container, type.link).placeholderStatus, null);
});

test("[BR12][BR21][Danny-4] no value reaches a log line: create, Inactive, failed Inactive, activation", async () => {
  for (const type of TYPES) {
    const { cr } = setup();
    const logs = [];
    const record = type.newRecord({ last_name: "Zyxwvut" });
    cr.fail(EMPLOYEE_PUT, httpError(400));
    await run(type, record, logs);
    await run(type, record, logs);
    record.properties[type.dateProperty] = type.filled("2031-07-19");
    await run(type, record, logs);
    assert.equal(isActivePuts(cr).map((body) => body.isActive).join(","), "false,false,true", type.name);

    const text = JSON.stringify(logs);
    for (const value of ["2031-07-19", "Zyxwvut", "Rivera", "Morgan", "@example.com", "@uca.example", "1990-10-20", "1985"]) {
      assert.equal(text.includes(value), false, `${type.name}: ${value} logged`);
    }
    const codes = logs.map((entry) => entry.meta?.code).filter(Boolean);
    assert.equal(codes.includes("PLACEHOLDER_DEACTIVATE_FAILED"), true, type.name);
    assert.equal(codes.includes("PLACEHOLDER_DEACTIVATED"), true, type.name);
    assert.equal(codes.includes("PLACEHOLDER_ACTIVATED"), true, type.name);
  }
});

test("[BR12][Danny-4] a start-date key missing from the HubSpot answer is a failed read: no CentralReach call, no HubSpot write", async () => {
  const type = TYPES[0];
  const { cr } = setup();
  const record = type.newRecord();
  const deps = { ...employeeWorkflowDeps({ record }), ...createdBefore1222 };
  deps.getBcbaRecordById = async (id, objectTypeId, names) => {
    const answer = record.read();
    for (const name of names) {
      if (!Object.hasOwn(answer.properties, name) && name !== type.dateProperty) {
        answer.properties[name] = null;
      }
    }
    delete answer.properties[type.dateProperty];
    return answer;
  };
  // 12/22: it is also the create signal, which the gate reads: a failed read, retried.
  await assert.rejects(
    runEmployeeSyncWorkflow({ recordId: type.recordId, employeeType: type.employeeType }, deps),
    (error) => error.code === "HUBSPOT_READ_FAILED"
  );
  assert.deepEqual(record.writes, []);
  assert.equal(cr.calls.length, 0);
});

// --- Code review should-fixes (B2-S2, B2-S3, B2-S4), 2026-12-11 ---

const WARNING_KEYS = ["code", "crContactId", "employeeType", "errorCode", "invocationId", "recordId", "status", "workflow"];

test("[BR12][Danny-4] the failure codes and the pending-create match", () => {
  assert.equal(placeholderFailureCode(false), "PLACEHOLDER_DEACTIVATE_FAILED");
  assert.equal(placeholderFailureCode(true), "PLACEHOLDER_ACTIVATE_FAILED");
  assert.equal(holdsPendingCreate({ pendingCreateExternalId: "HS1" }, "HS1"), true);
  assert.equal(holdsPendingCreate({ pendingCreateExternalId: " HS1 " }, "HS1"), true);
  assert.equal(holdsPendingCreate({ pendingCreateExternalId: "HS1" }, "1000001"), false);
  assert.equal(holdsPendingCreate({ pendingCreateExternalId: null }, "HS1"), false);
  assert.equal(holdsPendingCreate({ pendingCreateExternalId: "" }, ""), false);
  assert.equal(holdsPendingCreate({}, undefined), false);
});

for (const type of TYPES) {
  test(`[BR12][BR21][Danny-4] ${type.name}: the Inactive PUT fails again on the retry run: PLACEHOLDER_DEACTIVATE_FAILED is logged on that run too (B2-S2)`, async () => {
    const { container, cr } = setup();
    cr.fail(EMPLOYEE_PUT, temporaryError());
    const logs = [];
    const record = type.newRecord();
    await assert.rejects(run(type, record, logs), (error) => error?.response?.status === 503);
    const id = String(savedLink(container, type.link).crContactId);

    // The retry is a linked run; its PUT fails for good.
    cr.fail(EMPLOYEE_PUT, httpError(400));
    const retryLogs = [];
    const retry = await run(type, record, retryLogs);
    assert.equal(retry.status, "error");
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.deepEqual(isActivePuts(cr).map((body) => body.isActive), [false, false]);
    const warning = retryLogs.find((entry) => entry.meta?.code === "PLACEHOLDER_DEACTIVATE_FAILED");
    assert.equal(warning?.level, "warn");
    assert.equal(warning.meta.status, 400);
    assert.equal(warning.meta.crContactId, id);
    assert.deepEqual(Object.keys(warning.meta).sort(), WARNING_KEYS);
    // Classification unchanged: permanent, so the record shows error; the status stays.
    assert.equal(record.properties.last_sync_status, "error");
    assert.equal(savedLink(container, type.link).placeholderStatus, PLACEHOLDER_STATUS.DEACTIVATE_PENDING);
  });

  test(`[BR12][BR21][Danny-4] ${type.name}: the activation PUT fails: PLACEHOLDER_ACTIVATE_FAILED, the status stays, the next run activates (B2-S2)`, async () => {
    for (const [failure, permanent] of [
      [httpError(400), true],
      [temporaryError(), false]
    ]) {
      const { container, cr } = setup();
      const record = type.newRecord();
      const created = await run(type, record);
      const id = String(created.crContactId);

      record.properties[type.dateProperty] = type.filled("2031-07-19");
      cr.fail(EMPLOYEE_PUT, failure);
      const logs = [];
      if (permanent) {
        assert.equal((await run(type, record, logs)).status, "error");
        assert.equal(record.properties.last_sync_status, "error");
      } else {
        await assert.rejects(run(type, record, logs), (error) => error?.response?.status === 503);
        assert.notEqual(record.properties.last_sync_status, "error");
      }
      const warning = logs.find((entry) => entry.meta?.code === "PLACEHOLDER_ACTIVATE_FAILED");
      assert.equal(warning?.level, "warn", `${type.name} ${permanent}`);
      assert.equal(warning.meta.status, permanent ? 400 : 503);
      assert.equal(warning.meta.crContactId, id);
      assert.deepEqual(Object.keys(warning.meta).sort(), WARNING_KEYS);
      assert.equal(JSON.stringify(logs).includes("2031-07-19"), false);
      assert.equal(logs.some((entry) => entry.meta?.code === "PLACEHOLDER_DEACTIVATE_FAILED"), false);
      assert.equal(savedLink(container, type.link).placeholderStatus, PLACEHOLDER_STATUS.AWAITING_START_DATE);

      const next = await run(type, record);
      assert.equal(next.status, "success");
      assert.deepEqual(isActivePuts(cr).map((body) => body.isActive), [false, true, true]);
      assert.equal(savedLink(container, type.link).placeholderStatus, null);
    }
  });

  test(`[BR12][Danny-4] ${type.name}: a stale placeholder from a create that never landed never deactivates a hand-made employee linked later (B2-S3)`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const clock = testClock();
    const record = type.newRecord();
    const workday = String(record.properties.workday_id);
    // Run 1: the create times out and CentralReach stored nothing.
    cr.fail(EMPLOYEE_POST, timeoutError());
    await assert.rejects(run(type, record, [], clock), (error) => error.code === "CR_CREATE_OUTCOME_UNKNOWN");
    assert.equal(savedLink(container, type.link).placeholderStatus, PLACEHOLDER_STATUS.DEACTIVATE_PENDING);

    // Meanwhile staff add the person by hand, Active, under the Workday ID.
    seedStoredEmployee(cr, "5100", workday, { isActive: true });
    clock.advanceSeconds(15 * 60);
    // Run 2: the pending create is not found after 15 minutes, so it is cleared, and the
    // placeholder status with it; the Workday lookup finds the hand-made employee: waiting.
    const second = await run(type, record, [], clock);
    assert.equal(second.status, "waiting");
    const cleared = savedLink(container, type.link);
    assert.equal(cleared.pendingCreateExternalId, null);
    assert.equal(cleared.placeholderStatus, null);
    assert.equal(cleared.placeholderContactId, null);

    // Staff put the HubSpot record ID into that employee's External System ID. Run 3 links it.
    cr.employees.get("5100").externalSystemId = type.recordId;
    record.properties[type.dateProperty] = "";
    const third = await run(type, record, [], clock);
    assert.equal(third.status, "success");
    assert.equal(String(third.crContactId), "5100");
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.deepEqual(changes, []);
    assert.equal(cr.employees.get("5100").isActive, true);
    assert.deepEqual(isActivePuts(cr).map((body) => body.isActive), [true]);
    assert.equal(savedLink(container, type.link).placeholderStatus ?? null, null);
  });

  test(`[BR12][Danny-4] ${type.name}: both Cosmos saves fail right after the create: the next run still sends the Inactive PUT (B2-S4)`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = type.newRecord();
    // Cosmos refuses every write of this record's link record once the create is sent.
    container.beforeWrite = (operation, doc) => {
      if (doc.pk === type.link.pk && doc.id === type.link.id && cr.count(EMPLOYEE_POST) > 0) {
        throw Object.assign(new Error("Cosmos unavailable"), { code: 503 });
      }
    };
    await run(type, record).catch(() => null);
    container.beforeWrite = null;
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    const id = [...cr.employees.keys()][0];
    // HubSpot holds the new ID; Cosmos still holds the pending create and its status, no CR ID.
    assert.equal(record.properties.employee_id, id);
    const stale = savedLink(container, type.link);
    assert.equal(stale.pendingCreateExternalId, type.recordId);
    assert.equal(stale.placeholderStatus, PLACEHOLDER_STATUS.DEACTIVATE_PENDING);
    assert.equal(stale.placeholderContactId ?? null, null);
    assert.deepEqual(changes, []);

    // The next run is linked through employee_id; CentralReach holds the pending ID: its own
    // create, so the Inactive PUT is sent and its status saved for this ID. Its label read is
    // empty (the create run never sent labels): expected for its own create, so the labels are
    // sent and the run ends success, not error.
    const next = await run(type, record);
    assert.equal(next.status, "success");
    assert.equal(record.properties.last_sync_status, "success");
    assert.equal(cr.count("POST /contacts/{id}/labels") >= 1, true);
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.deepEqual(changes, [{ id, to: false }]);
    assert.deepEqual(isActivePuts(cr).map((body) => body.isActive), [false]);
    const link = savedLink(container, type.link);
    assert.equal(link.placeholderStatus, PLACEHOLDER_STATUS.AWAITING_START_DATE);
    assert.equal(link.placeholderContactId, id);

    // The pending create is cleared by the clean save; a later run sends no isActive again.
    assert.equal(link.pendingCreateExternalId, null);
    assert.equal((await run(type, record)).status, "noop");
    assert.deepEqual(changes, [{ id, to: false }]);
  });

  test(`[BR12][Danny-4] ${type.name}: a pending create in Cosmos does not reach an employee_id whose employee holds another External System ID (B2-S4)`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = type.newRecord();
    // A create timed out with nothing stored: pending create and its status, no CR ID.
    cr.fail(EMPLOYEE_POST, timeoutError());
    await assert.rejects(run(type, record), (error) => error.code === "CR_CREATE_OUTCOME_UNKNOWN");
    // Staff type the ID of a hand-made employee that holds the Workday ID, not the pending ID.
    seedStoredEmployee(cr, "5100", String(record.properties.workday_id), { isActive: true });
    record.properties.employee_id = "5100";
    const result = await run(type, record);
    assert.equal(result.status, "success");
    assert.deepEqual(changes, []);
    assert.equal(cr.employees.get("5100").isActive, true);
  });
}

// Review N1 (2026-12-11): the reviewer's probe, from a hand-seeded link record. A blank-ID status
// with no pending create (not reachable through today's writers, e.g. a link record from an older
// build) must not be bound to an employee the record links to by the plain record-ID lookup.
for (const type of TYPES) {
  test(`[BR12][Danny-4] ${type.name}: a stale blank-ID placeholder and a record-ID link to a hand-made employee: no isActive is ever sent to it (review N1)`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    await container.items.upsert({
      id: type.link.id,
      pk: type.link.pk,
      type: "link",
      ttl: -1,
      data: {
        workflow: "employeeSync",
        employeeType: type.employeeType,
        placeholderStatus: PLACEHOLDER_STATUS.DEACTIVATE_PENDING,
        placeholderContactId: null,
        pendingCreateExternalId: null,
        clean: false
      }
    });
    seedStoredEmployee(cr, "5100", type.recordId, { isActive: true });
    const record = type.newRecord();

    // Run 2: linked by the record-ID lookup. The status is not bound to 5100.
    const linked = await run(type, record);
    assert.equal(linked.status, "success");
    assert.equal(String(linked.crContactId), "5100");
    assert.notEqual(savedLink(container, type.link).placeholderContactId, "5100");

    // Run 3: a mapped field changes. Run 4: a start date is filled. Neither touches isActive.
    record.properties.last_name = "Okonkwo";
    assert.equal((await run(type, record)).status, "success");
    record.properties[type.dateProperty] = type.filled(START_DATE);
    record.properties.first_name = "Changed";
    assert.equal((await run(type, record)).status, "success");
    assert.equal(cr.count(EMPLOYEE_POST), 0);
    assert.deepEqual(changes, []);
    assert.equal(isActivePuts(cr).every((body) => body.isActive === true), true);
    assert.equal(cr.employees.get("5100").isActive, true);
  });
}

// Review N1-S1 (2026-12-11), probe P1: the `crHoldsPendingCreate` half of the binding flag. A lost
// create answer is linked by the pending lookup; that link run's PUT fails. The status must stay
// bound to the CR ID (the pending marker is gone after that run), so the next run still sends it.
for (const type of TYPES) {
  test(`[BR12][Danny-4] ${type.name}: a lost create answer whose link run fails its PUT: the status stays bound to the CR ID and the next run sends isActive false (review N1-S1)`, async () => {
    // keepIsActive is not used: the fake applies a PUT before it fails it. The PUT bodies are checked.
    const { container, cr } = setup();
    const record = type.newRecord();
    // Run 1: CentralReach creates the employee, but the answer never arrives.
    cr.fail(EMPLOYEE_POST, timeoutError(), { afterHandling: true });
    await assert.rejects(run(type, record), (error) => error.code === "CR_CREATE_OUTCOME_UNKNOWN");
    const id = [...cr.employees.keys()][0];

    // Run 2: the pending lookup links its own create; its PUT (isActive false) fails for good.
    cr.fail(EMPLOYEE_PUT, httpError(400));
    const logs = [];
    assert.equal((await run(type, record, logs)).status, "error");
    assert.equal(logs.some((entry) => entry.meta?.code === "PLACEHOLDER_DEACTIVATE_FAILED"), true);
    const bound = savedLink(container, type.link);
    assert.equal(bound.pendingCreateExternalId, null);
    assert.equal(bound.placeholderStatus, PLACEHOLDER_STATUS.DEACTIVATE_PENDING);
    assert.equal(bound.placeholderContactId, id);
    assert.deepEqual(isActivePuts(cr).map((body) => body.isActive), [false]);

    // Run 3: no second create; the Inactive PUT is sent and its status saved for this ID.
    const next = await run(type, record);
    assert.equal(next.status, "success");
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    const puts = cr.calls.filter((call) => call.name === EMPLOYEE_PUT && Object.hasOwn(call.body || {}, "isActive"));
    assert.deepEqual(puts.map((call) => call.body.isActive), [false, false]);
    assert.equal(puts.every((call) => call.url.endsWith(`/${id}`)), true);
    const link = savedLink(container, type.link);
    assert.equal(link.placeholderStatus, PLACEHOLDER_STATUS.AWAITING_START_DATE);
    assert.equal(link.placeholderContactId, id);
  });
}
