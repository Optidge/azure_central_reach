// The Inactive signal (Zeke 12/11, S6; scope Zeke 12/18): a linked BCBA whose HubSpot `inactive`
// = "Inactive" is set Inactive in CentralReach (PUT isActive false), once, in the same run, before
// labels, while BCBA_INACTIVE_SIGNAL_DEACTIVATE is on (not set = on). The integration never
// re-activates it: the signal cleared or a start date filled leave it Inactive. A create with the
// signal on: POST, then PUT isActive false. Without the signal nothing changes (QY a: a stage move
// with `inactive` blank never deactivates).
// Zeke 12/18: "For now never deactivate the bt's/rbt's." A BT/RBT, and a BCBA with the setting
// false, is never set Inactive for the signal, on a create run or an update run, and the signal
// does not block its placeholder activation (assumption for Zeke; placeholder rule "Keep as is").
// Only HubSpot is faked. The mapper, the validator, the hash, cosmosState.mjs (in-memory
// container) and centralReachClient.mjs (fake HTTP adapter) are real. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import {
  BT_RBT_SIGNAL_HOLDS_PLACEHOLDER_ACTIVATION,
  INACTIVE_SIGNAL_CODES,
  PLACEHOLDER_STATUS,
  activationAllowed,
  hasInactiveSignal,
  inactiveSignalApplies,
  inactiveSignalCovers,
  inactiveSignalDue,
  inactiveSignalFieldsAfter,
  placeholderIsActive
} from "../../lib/placeholderActivation.mjs";
import { EMPLOYEE_INACTIVE_SIGNAL } from "../../constants/hubspot.mjs";
import { employeeRequestProperties } from "../../mappings/employees/employeeProperties.mjs";
import { employeeConfig, employeeWorkflowDeps, httpError, timeoutError } from "./stage2Fakes.mjs";
import {
  BCBA_LINK,
  BT_LINK,
  EMPLOYEE_GET,
  seedStoredEmployee,
  setup,
  stage3Bcba,
  stage3Bt
} from "./stage3WorkerFakes.mjs";

const EMPLOYEE_POST = "POST /contacts/employee";
const EMPLOYEE_PUT = "PUT /contacts/employee/{id}";
const START_DATE = "2026-12-15";
const SIGNAL = { inactive: "Inactive" };
const CLEARED = { inactive: "" };
const WARNING_KEYS = ["code", "crContactId", "employeeType", "errorCode", "invocationId", "recordId", "status", "workflow"];

const CREATE_ON = { allowEmployeeCreate: true, putOnlyMode: false };
// Zeke 12/18: the BCBA setting as getConfig hands it over (features.bcbaInactiveSignalDeactivate).
// Not given (employeeConfig's default features) is the default: on.
const BCBA_SETTING_ON = employeeConfig({ features: { ...CREATE_ON, bcbaInactiveSignalDeactivate: true } });
const BCBA_SETTING_OFF = employeeConfig({ features: { ...CREATE_ON, bcbaInactiveSignalDeactivate: false } });

const BASE_TYPES = [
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
    newRecord: (properties = {}) => stage3Bt({ employee_id: "", ...properties })
  }
];
const [BCBA, BT_RBT] = BASE_TYPES;
const TYPES = BASE_TYPES.map((type) => ({ ...type, config: employeeConfig() }));
// Zeke 12/18: the signal sets these Inactive: a BCBA with the setting not given (default) or true.
const DEACTIVATED = [
  { ...BCBA, config: employeeConfig() },
  { ...BCBA, name: "BCBA (BCBA_INACTIVE_SIGNAL_DEACTIVATE true)", config: BCBA_SETTING_ON }
];
// And never these: a BT/RBT whatever the BCBA setting holds, and a BCBA with the setting false.
const NEVER_DEACTIVATED = [
  { ...BT_RBT, config: employeeConfig() },
  { ...BT_RBT, name: "BT/RBT (BCBA_INACTIVE_SIGNAL_DEACTIVATE true)", config: BCBA_SETTING_ON },
  { ...BCBA, name: "BCBA (BCBA_INACTIVE_SIGNAL_DEACTIVATE false)", config: BCBA_SETTING_OFF }
];

function run(type, record, logs = []) {
  return runEmployeeSyncWorkflow(
    { recordId: type.recordId, employeeType: type.employeeType },
    employeeWorkflowDeps({ record, logs, config: type.config || employeeConfig() })
  );
}
// The pending BT/RBT decision (PENDING ZEKE, src/lib/placeholderActivation.mjs): is a placeholder with
// the signal on activated by its start date? The worker tests follow the constant; only the
// "PENDING ZEKE" test pins its value.
const signalActivates = (type) => !(type.employeeType === "bt_rbt" && BT_RBT_SIGNAL_HOLDS_PLACEHOLDER_ACTIVATION);
const signalCodes = (logs) =>
  logs.map((entry) => entry.meta?.code).filter((code) => /^INACTIVE_SIGNAL_/.test(code ?? ""));

const savedLink = (container, key) => container.get(key.pk, key.id)?.data || {};
const isActivePuts = (cr) =>
  cr.calls
    .filter((call) => call.name === EMPLOYEE_PUT && Object.hasOwn(call.body || {}, "isActive"))
    .map((call) => call.body.isActive);

// CentralReach keeps isActive, so the fake does too: returns the changes made ({ id, to }). A
// create lands Active; an update that sends the held value back is not a change.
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

// Like keepIsActive, and the PUT also stores every key it sends, as the live one does. The shared
// fake does not store them, so a mapped key there always differs from the read and a PUT is always
// sent; with this one a run that changes nothing can be told apart from one that does.
function faithfulCr(cr) {
  const changes = keepIsActive(cr);
  const keep = cr.onRequest;
  cr.onRequest = (name, request) => {
    keep(name, request);
    if (name !== EMPLOYEE_PUT || !request.body) {
      return;
    }
    const stored = cr.employees.get(request.url.split("/").at(-1));
    if (stored) {
      Object.assign(stored, request.body);
    }
  };
  return changes;
}

// Cosmos refuses the write of the Inactive-signal marker (and only that save) while `state.failing`.
function failMarkerWrites(container, linkKey) {
  const state = { failing: true, refused: 0 };
  container.beforeWrite = (operation, doc) => {
    const isMarker = doc.pk === linkKey.pk && doc.id === linkKey.id && doc.data?.inactiveSignalContactId;
    if (state.failing && isMarker) {
      state.refused += 1;
      throw Object.assign(new Error("Cosmos answered 503"), { code: 503 });
    }
  };
  return state;
}

// A 503 with a Retry-After longer than the in-process wait: failed at once, retried by the queue.
function temporaryError() {
  return httpError(503, { headers: { "retry-after": "120" } });
}

// A linked employee the integration did not create (staff made it; HubSpot holds its CR ID).
function linkedByHand(cr, type, properties = {}) {
  seedStoredEmployee(cr, "5100", type.recordId, { isActive: true });
  return type.newRecord({ employee_id: "5100", ...properties });
}

// --- The rule, without the worker ---

test("[BR12][Danny-4] the Inactive signal: `inactive` = Inactive only; requested on both types; Zeke 12/18: covers BCBA only, behind the setting; due once per CR ID", () => {
  assert.deepEqual({ ...EMPLOYEE_INACTIVE_SIGNAL }, { property: "inactive", value: "Inactive" });
  for (const type of ["bcba", "bt_rbt"]) {
    assert.equal(employeeRequestProperties(type).includes("inactive"), true, type);
  }
  assert.equal(hasInactiveSignal({ inactive: "Inactive" }), true);
  assert.equal(hasInactiveSignal({ inactive: " Inactive " }), true);
  for (const value of ["", null, undefined, "Active", "inactive"]) {
    assert.equal(hasInactiveSignal({ inactive: value }), false, String(value));
  }
  // "No- Made Inactive" is not the signal (Zeke 12/11 readings).
  assert.equal(hasInactiveSignal({ entered_in_centralreach: "No- Made Inactive" }), false);
  // Zeke 12/18: the types it covers. BCBA unless the setting is false; BT/RBT never.
  assert.equal(inactiveSignalCovers("bcba"), true);
  assert.equal(inactiveSignalCovers("bcba", { bcbaInactiveSignalDeactivate: true }), true);
  assert.equal(inactiveSignalCovers("bcba", { bcbaInactiveSignalDeactivate: false }), false);
  for (const setting of [undefined, true, false]) {
    assert.equal(inactiveSignalCovers("bt_rbt", { bcbaInactiveSignalDeactivate: setting }), false, String(setting));
    assert.equal(inactiveSignalApplies({ employeeType: "bt_rbt", properties: SIGNAL, bcbaInactiveSignalDeactivate: setting }), false);
  }
  assert.equal(inactiveSignalApplies({ employeeType: "bcba", properties: SIGNAL }), true);
  assert.equal(inactiveSignalApplies({ employeeType: "bcba", properties: CLEARED }), false);
  // Where it applies, the signal beats the placeholder activation (the QAC seam); elsewhere not.
  assert.equal(activationAllowed({ employeeType: "bcba", properties: SIGNAL }), false);
  assert.equal(activationAllowed({ employeeType: "bcba", properties: CLEARED }), true);
  assert.equal(activationAllowed({ employeeType: "bcba", properties: SIGNAL, bcbaInactiveSignalDeactivate: false }), true);
  assert.equal(activationAllowed({ employeeType: "bt_rbt", properties: SIGNAL }), !BT_RBT_SIGNAL_HOLDS_PLACEHOLDER_ACTIVATION);
  assert.equal(activationAllowed({ employeeType: "bt_rbt", properties: CLEARED }), true);
  const bcbaFilled = { ucaba_email_address: "pat@ucaba.example", ...SIGNAL };
  const btDated = { final_confirmed_start_date_1: START_DATE, ...SIGNAL };
  for (const status of Object.values(PLACEHOLDER_STATUS)) {
    assert.notEqual(placeholderIsActive({ status, employeeType: "bcba", properties: bcbaFilled }), true, status);
    assert.equal(
      placeholderIsActive({ status, employeeType: "bcba", properties: bcbaFilled, bcbaInactiveSignalDeactivate: false }),
      true,
      status
    );
    const btHeld = status === PLACEHOLDER_STATUS.DEACTIVATE_PENDING ? false : null;
    assert.equal(
      placeholderIsActive({ status, employeeType: "bt_rbt", properties: btDated }),
      BT_RBT_SIGNAL_HOLDS_PLACEHOLDER_ACTIVATION ? btHeld : true,
      status
    );
  }
  // Due while the signal applies and this CR ID was not yet set Inactive for it.
  const bcba = { employeeType: "bcba" };
  assert.equal(inactiveSignalDue({ ...bcba, properties: SIGNAL, linkData: {}, contactId: "5100" }), true);
  assert.equal(
    inactiveSignalDue({ ...bcba, properties: SIGNAL, linkData: { inactiveSignalContactId: "5100" }, contactId: "5100" }),
    false
  );
  assert.equal(
    inactiveSignalDue({ ...bcba, properties: SIGNAL, linkData: { inactiveSignalContactId: "5100" }, contactId: "5200" }),
    true
  );
  assert.equal(inactiveSignalDue({ ...bcba, properties: CLEARED, linkData: {}, contactId: "5100" }), false);
  assert.equal(inactiveSignalDue({ ...bcba, properties: SIGNAL, linkData: {}, contactId: null }), false);
  assert.equal(
    inactiveSignalDue({ ...bcba, properties: SIGNAL, linkData: {}, contactId: "5100", bcbaInactiveSignalDeactivate: false }),
    false
  );
  assert.equal(inactiveSignalDue({ employeeType: "bt_rbt", properties: SIGNAL, linkData: {}, contactId: "5100" }), false);
  // Once set, the placeholder fields go with it, so no start date re-activates it.
  assert.deepEqual(inactiveSignalFieldsAfter(5100), {
    placeholderStatus: null,
    placeholderContactId: null,
    inactiveSignalContactId: "5100"
  });
});

// --- The worker, end to end against the fakes: the types the signal sets Inactive ---

for (const type of DEACTIVATED) {
  test(`[BR12][Danny-4] ${type.name}: a linked employee the integration did not create gets the signal: one PUT isActive false; later runs send nothing; cleared: stays Inactive`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = linkedByHand(cr, type);
    // A clean first sync without the signal: nothing deactivated.
    assert.equal((await run(type, record)).status, "success");
    assert.deepEqual(changes, []);

    // The signal alone (no mapped change): the run reads CentralReach and sends isActive false.
    Object.assign(record.properties, SIGNAL);
    const start = cr.calls.length;
    assert.equal((await run(type, record)).status, "success");
    const names = cr.calls.slice(start).map((call) => call.name);
    assert.equal(names.includes(EMPLOYEE_GET), true);
    assert.deepEqual(changes, [{ id: "5100", to: false }]);
    // Before labels: the PUT comes first among the run's writes.
    const firstWrite = cr.calls.slice(start).find((call) => call.method !== "GET");
    assert.equal(firstWrite.name, EMPLOYEE_PUT);
    assert.equal(savedLink(container, type.link).inactiveSignalContactId, "5100");
    assert.equal(record.properties.last_sync_status, "success");
    assert.equal(cr.count(EMPLOYEE_POST), 0);

    // Signal still on, nothing changed: no CentralReach call at all.
    const quiet = cr.calls.length;
    assert.equal((await run(type, record)).status, "noop");
    assert.equal(cr.calls.length, quiet);

    // Signal cleared: nothing is sent; with a mapped change the held false is echoed, never true.
    Object.assign(record.properties, CLEARED);
    assert.equal((await run(type, record)).status, "noop");
    record.properties.last_name = "Okonkwo";
    assert.equal((await run(type, record)).status, "success");
    assert.deepEqual(changes, [{ id: "5100", to: false }]);
    assert.equal(cr.employees.get("5100").isActive, false);
    // Before the signal the held true was echoed; from the signal on, only false is sent.
    assert.deepEqual(isActivePuts(cr).slice(1), [false, false]);
  });

  test(`[BR12][Danny-4] ${type.name}: an Inactive placeholder gets the signal, then the start date: never activated, not even after the signal is cleared`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = type.newRecord();
    const id = String((await run(type, record)).crContactId);
    assert.deepEqual(changes, [{ id, to: false }]);

    // Signal and start date in the same run: no activation; CentralReach already holds false.
    Object.assign(record.properties, SIGNAL, { [type.dateProperty]: type.filled(START_DATE) });
    const signalStart = cr.calls.length;
    assert.equal((await run(type, record)).status, "success");
    assert.deepEqual(changes, [{ id, to: false }]);
    if (type.employeeType === "bcba") {
      // Zeke 12/14 (assumption): with the signal on, the United Care email still becomes the
      // CentralReach primary email; only the activation is blocked.
      const put = cr.calls.slice(signalStart).find((call) => call.name === EMPLOYEE_PUT);
      assert.equal(put.body.primaryEmail, type.filled(START_DATE));
      assert.equal(put.body.isActive, false);
    }
    let link = savedLink(container, type.link);
    assert.equal(link.inactiveSignalContactId, id);
    assert.equal(link.placeholderStatus, null);

    // Signal cleared, date still filled, and a mapped change: stays Inactive.
    Object.assign(record.properties, CLEARED, { last_name: "Okonkwo" });
    assert.equal((await run(type, record)).status, "success");
    assert.deepEqual(changes, [{ id, to: false }]);
    assert.equal(isActivePuts(cr).includes(true), false);
    assert.equal(cr.employees.get(id).isActive, false);
    link = savedLink(container, type.link);
    assert.equal(link.placeholderStatus, null);
  });

  test(`[BR12][Danny-4] ${type.name}: an Active employee the integration created with a start date gets the signal: PUT isActive false; the date does not re-activate it`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = type.newRecord({ [type.dateProperty]: type.filled(START_DATE) });
    const id = String((await run(type, record)).crContactId);
    assert.deepEqual(changes, []);

    Object.assign(record.properties, SIGNAL);
    assert.equal((await run(type, record)).status, "success");
    assert.deepEqual(changes, [{ id, to: false }]);
    assert.equal(savedLink(container, type.link).inactiveSignalContactId, id);

    Object.assign(record.properties, CLEARED, { [type.dateProperty]: type.filled("2027-01-04"), last_name: "Okonkwo" });
    assert.equal((await run(type, record)).status, "success");
    assert.deepEqual(changes, [{ id, to: false }]);
  });

  test(`[BR12][Danny-4] ${type.name}: created with the signal on (start date filled or not): POST, then PUT isActive false once`, async () => {
    for (const dated of [true, false]) {
      const { container, cr } = setup();
      const changes = keepIsActive(cr);
      const record = type.newRecord({ ...SIGNAL, ...(dated ? { [type.dateProperty]: type.filled(START_DATE) } : {}) });
      const logs = [];
      const result = await run(type, record, logs);
      assert.equal(result.status, "success");
      assert.equal(result.operation, "create");
      const id = String(result.crContactId);
      const names = cr.calls.map((call) => call.name);
      const postAt = names.indexOf(EMPLOYEE_POST);
      assert.equal(names[postAt + 1], EMPLOYEE_GET, `dated ${dated}`);
      assert.equal(names[postAt + 2], EMPLOYEE_PUT, `dated ${dated}`);
      assert.deepEqual(isActivePuts(cr), [false], `dated ${dated}`);
      assert.deepEqual(changes, [{ id, to: false }]);
      assert.equal(record.properties.employee_id, id);
      const link = savedLink(container, type.link);
      assert.equal(link.inactiveSignalContactId, id);
      assert.equal(link.placeholderStatus, null);
      assert.equal(logs.some((entry) => entry.meta?.code === INACTIVE_SIGNAL_CODES.DEACTIVATED), true);

      // The next run (signal cleared, date filled): nothing re-activates it.
      Object.assign(record.properties, CLEARED, { [type.dateProperty]: type.filled(START_DATE) });
      await run(type, record);
      assert.deepEqual(changes, [{ id, to: false }], `dated ${dated}`);
    }
  });

  test(`[BR12][Danny-4] ${type.name}: \`inactive\` blank on a stage move (Terminated) changes nothing: QY a still holds`, async () => {
    for (const blank of ["", null]) {
      const { container, cr } = setup();
      const changes = keepIsActive(cr);
      const record = linkedByHand(cr, type, { inactive: blank });
      assert.equal((await run(type, record)).status, "success");
      // The stage move reaches the worker as a run with a mapped change; `inactive` stays blank.
      Object.assign(record.properties, { hs_pipeline_stage: "1344955697", last_name: "Terminated" });
      assert.equal((await run(type, record)).status, "success");
      assert.deepEqual(changes, []);
      assert.equal(isActivePuts(cr).every((value) => value === true), true);
      assert.equal(cr.employees.get("5100").isActive, true);
      assert.equal(savedLink(container, type.link).inactiveSignalContactId ?? null, null);
    }
  });

  test(`[BR12][BR21][Danny-4] ${type.name}: the signal PUT fails for good (400): error, ${INACTIVE_SIGNAL_CODES.DEACTIVATE_FAILED}; the next run sends it again`, async () => {
    const { container, cr } = setup();
    const record = linkedByHand(cr, type);
    await run(type, record);

    Object.assign(record.properties, SIGNAL);
    cr.fail(EMPLOYEE_PUT, httpError(400));
    const logs = [];
    assert.equal((await run(type, record, logs)).status, "error");
    assert.equal(record.properties.last_sync_status, "error");
    const warning = logs.find((entry) => entry.meta?.code === INACTIVE_SIGNAL_CODES.DEACTIVATE_FAILED);
    assert.equal(warning?.level, "warn");
    assert.equal(warning.meta.status, 400);
    assert.equal(warning.meta.crContactId, "5100");
    assert.deepEqual(Object.keys(warning.meta).sort(), WARNING_KEYS);
    assert.equal(logs.some((entry) => /^PLACEHOLDER_/.test(entry.meta?.code ?? "")), false);
    assert.equal(savedLink(container, type.link).inactiveSignalContactId ?? null, null);

    const next = await run(type, record);
    assert.equal(next.status, "success");
    assert.deepEqual(isActivePuts(cr).slice(-2), [false, false]);
    assert.equal(record.properties.last_sync_status, "success");
    assert.equal(savedLink(container, type.link).inactiveSignalContactId, "5100");
  });

  test(`[BR12][BR21][Danny-4] ${type.name}: the signal PUT fails for now (503): retried by the queue, no error status; the retry sends it again`, async () => {
    const { container, cr } = setup();
    const record = linkedByHand(cr, type);
    await run(type, record);

    Object.assign(record.properties, SIGNAL);
    cr.fail(EMPLOYEE_PUT, temporaryError());
    const logs = [];
    await assert.rejects(run(type, record, logs), (error) => error?.response?.status === 503);
    assert.notEqual(record.properties.last_sync_status, "error");
    const warning = logs.find((entry) => entry.meta?.code === INACTIVE_SIGNAL_CODES.DEACTIVATE_FAILED);
    assert.equal(warning?.meta.status, 503);
    assert.equal(savedLink(container, type.link).inactiveSignalContactId ?? null, null);

    assert.equal((await run(type, record)).status, "success");
    assert.deepEqual(isActivePuts(cr).slice(-2), [false, false]);
    assert.equal(savedLink(container, type.link).inactiveSignalContactId, "5100");
  });

  test(`[BR12][BR21][Danny-4] ${type.name}: the PUT right after a create with the signal fails (400): ${INACTIVE_SIGNAL_CODES.DEACTIVATE_FAILED}; the next run sends it again`, async () => {
    const { container, cr } = setup();
    const record = type.newRecord({ ...SIGNAL, [type.dateProperty]: type.filled(START_DATE) });
    cr.fail(EMPLOYEE_PUT, httpError(400));
    const logs = [];
    const result = await run(type, record, logs);
    assert.equal(result.status, "error");
    const id = String(result.crContactId);
    assert.equal(record.properties.employee_id, id);
    const warning = logs.find((entry) => entry.meta?.code === INACTIVE_SIGNAL_CODES.DEACTIVATE_FAILED);
    assert.equal(warning?.meta.crContactId, id);
    assert.deepEqual(Object.keys(warning.meta).sort(), WARNING_KEYS);

    assert.equal((await run(type, record)).status, "success");
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.deepEqual(isActivePuts(cr), [false, false]);
    assert.equal(savedLink(container, type.link).inactiveSignalContactId, id);
  });

  test(`[BR12][Danny-4] ${type.name}: CentralReach already holds isActive false (staff set it): the signal sends no PUT and saves the marker`, async () => {
    const { container, cr } = setup();
    faithfulCr(cr);
    const record = linkedByHand(cr, type);
    // A clean first sync without the signal stores every mapped value, so nothing differs later.
    assert.equal((await run(type, record)).status, "success");
    cr.employees.get("5100").isActive = false;

    Object.assign(record.properties, SIGNAL);
    const puts = cr.count(EMPLOYEE_PUT);
    const logs = [];
    assert.equal((await run(type, record, logs)).status, "success");
    assert.equal(cr.count(EMPLOYEE_PUT), puts);
    assert.equal(cr.count(EMPLOYEE_GET) > 0, true);
    assert.equal(cr.employees.get("5100").isActive, false);
    assert.equal(savedLink(container, type.link).inactiveSignalContactId, "5100");
    assert.equal(logs.some((entry) => entry.meta?.code === INACTIVE_SIGNAL_CODES.DEACTIVATED), true);

    // Marked: the next run is a noop with no CentralReach call.
    const quiet = cr.calls.length;
    assert.equal((await run(type, record)).status, "noop");
    assert.equal(cr.calls.length, quiet);
  });

  test(`[BR12][BR21][Danny-4] ${type.name}: the signal PUT works but the marker save fails: the next run sends no second PUT and saves the marker`, async () => {
    const { container, cr } = setup();
    const changes = faithfulCr(cr);
    const record = linkedByHand(cr, type);
    assert.equal((await run(type, record)).status, "success");

    Object.assign(record.properties, SIGNAL);
    const state = failMarkerWrites(container, type.link);
    const putsBefore = cr.count(EMPLOYEE_PUT);
    await assert.rejects(run(type, record));
    assert.equal(state.refused > 0, true);
    assert.equal(cr.count(EMPLOYEE_PUT), putsBefore + 1);
    assert.deepEqual(changes, [{ id: "5100", to: false }]);
    assert.equal(cr.employees.get("5100").isActive, false);
    assert.equal(savedLink(container, type.link).inactiveSignalContactId ?? null, null);

    state.failing = false;
    assert.equal((await run(type, record)).status, "success");
    assert.equal(cr.count(EMPLOYEE_PUT), putsBefore + 1);
    assert.deepEqual(changes, [{ id: "5100", to: false }]);
    assert.equal(isActivePuts(cr).includes(true), true);
    assert.equal(isActivePuts(cr).slice(-1)[0], false);
    assert.equal(savedLink(container, type.link).inactiveSignalContactId, "5100");
  });

  test(`[BR12][BR3][Danny-4] ${type.name}: created with the signal on and the POST answer lost: the next run links to its own create and sets it Inactive once, with no second POST`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = type.newRecord({ ...SIGNAL, [type.dateProperty]: type.filled(START_DATE) });
    cr.fail(EMPLOYEE_POST, timeoutError(), { afterHandling: true });
    await assert.rejects(run(type, record), (error) => error.code === "CR_CREATE_OUTCOME_UNKNOWN");
    assert.equal(cr.employees.size, 1);
    assert.deepEqual(isActivePuts(cr), []);

    const result = await run(type, record);
    assert.equal(result.status, "success");
    const id = String(result.crContactId);
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.equal(cr.employees.size, 1);
    assert.deepEqual(isActivePuts(cr), [false]);
    assert.deepEqual(changes, [{ id, to: false }]);
    assert.equal(cr.employees.get(id).isActive, false);
    assert.equal(record.properties.employee_id, id);
    assert.equal(savedLink(container, type.link).inactiveSignalContactId, id);

    // Marked: nothing more is sent, and a later start date never activates it.
    const quiet = cr.calls.length;
    assert.equal((await run(type, record)).status, "noop");
    assert.equal(cr.calls.length, quiet);
  });

  test(`[BR12][BR3][Danny-4] ${type.name}: created with the signal on and Cosmos refuses every link save after the POST: the next run recovers with no second POST and sets it Inactive`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = type.newRecord({ ...SIGNAL });
    // The marker saved before the POST goes through; every save after it fails.
    const state = { failing: false, refused: 0 };
    container.beforeWrite = (operation, doc) => {
      if (state.failing && doc.pk === type.link.pk && doc.id === type.link.id) {
        state.refused += 1;
        throw Object.assign(new Error("Cosmos answered 503"), { code: 503 });
      }
    };
    cr.onRequest = ((previous) => (name, request) => {
      previous(name, request);
      if (name === EMPLOYEE_POST) {
        state.failing = true;
      }
    })(cr.onRequest);

    await assert.rejects(run(type, record));
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.equal(state.refused > 0, true);
    assert.equal(savedLink(container, type.link).inactiveSignalContactId ?? null, null);

    state.failing = false;
    const result = await run(type, record);
    assert.equal(result.status, "success");
    const id = String(result.crContactId);
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.equal(cr.employees.size, 1);
    assert.equal(cr.employees.get(id).isActive, false);
    assert.equal(isActivePuts(cr).includes(true), false);
    assert.equal(savedLink(container, type.link).inactiveSignalContactId, id);
    assert.equal(changes.every((change) => change.id === id && change.to === false), true);
  });
}

// --- Zeke 12/18: the types the signal never sets Inactive (BT/RBT; BCBA with the setting false) ---

for (const type of NEVER_DEACTIVATED) {
  test(`[BR12][Danny-4] Zeke 12/18 ${type.name}: a linked employee gets the signal: no isActive false, ever; alone it is a noop; a mapped change sends the held true`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = linkedByHand(cr, type);
    assert.equal((await run(type, record)).status, "success");

    // The signal alone: nothing to do, no CentralReach call.
    Object.assign(record.properties, SIGNAL);
    const quiet = cr.calls.length;
    const logs = [];
    assert.equal((await run(type, record, logs)).status, "noop");
    assert.equal(cr.calls.length, quiet);

    // The signal still on, with a mapped change: the update runs, isActive stays as held.
    record.properties.last_name = "Okonkwo";
    assert.equal((await run(type, record, logs)).status, "success");
    assert.deepEqual(changes, []);
    assert.equal(isActivePuts(cr).includes(false), false);
    assert.equal(cr.employees.get("5100").isActive, true);
    assert.equal(savedLink(container, type.link).inactiveSignalContactId ?? null, null);
    assert.deepEqual(signalCodes(logs), []);
  });

  test(`[BR12][Danny-4] Zeke 12/18 ${type.name}: created with the signal on and the start already filled: POST only, stays Active`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = type.newRecord({ ...SIGNAL, [type.dateProperty]: type.filled(START_DATE) });
    const logs = [];
    const result = await run(type, record, logs);
    assert.equal(result.status, "success");
    assert.equal(result.operation, "create");
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.deepEqual(isActivePuts(cr), []);
    assert.deepEqual(changes, []);
    const link = savedLink(container, type.link);
    assert.equal(link.inactiveSignalContactId ?? null, null);
    assert.equal(link.placeholderStatus ?? null, null);
    assert.deepEqual(signalCodes(logs), []);

    // Later runs with the signal still on and a mapped change: still Active.
    record.properties.last_name = "Okonkwo";
    assert.equal((await run(type, record, logs)).status, "success");
    assert.deepEqual(changes, []);
    // A create lands Active (the fake stores no isActive until a PUT sends one).
    assert.notEqual(cr.employees.get(String(result.crContactId)).isActive, false);
    assert.equal(isActivePuts(cr).includes(false), false);
    assert.deepEqual(signalCodes(logs), []);
  });

  test(`[BR12][Danny-4] Zeke 12/18 ${type.name}: created with the signal on and no start: the placeholder rule alone (Inactive); filling the start with the signal still on activates it`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = type.newRecord({ ...SIGNAL });
    const logs = [];
    const result = await run(type, record, logs);
    assert.equal(result.status, "success");
    const id = String(result.crContactId);
    // The placeholder PUT, not a signal PUT: its own code and link state.
    assert.deepEqual(isActivePuts(cr), [false]);
    assert.deepEqual(changes, [{ id, to: false }]);
    let link = savedLink(container, type.link);
    assert.equal(link.placeholderStatus, PLACEHOLDER_STATUS.AWAITING_START_DATE);
    assert.equal(link.inactiveSignalContactId ?? null, null);
    assert.equal(logs.some((entry) => entry.meta?.code === "PLACEHOLDER_DEACTIVATED"), true);
    assert.deepEqual(signalCodes(logs), []);

    // The start filled, signal still on: PUT isActive true (the signal does not block it; for a
    // BT/RBT this is the PENDING ZEKE decision, signalActivates).
    record.properties[type.dateProperty] = type.filled(START_DATE);
    // Held (the flipped decision): nothing to send, so the run is a noop.
    assert.equal((await run(type, record, logs)).status, signalActivates(type) ? "success" : "noop");
    link = savedLink(container, type.link);
    if (signalActivates(type)) {
      assert.deepEqual(changes, [{ id, to: false }, { id, to: true }]);
      assert.equal(cr.employees.get(id).isActive, true);
      assert.equal(link.placeholderStatus, null);
      assert.equal(logs.some((entry) => entry.meta?.code === "PLACEHOLDER_ACTIVATED"), true);
    } else {
      assert.deepEqual(changes, [{ id, to: false }]);
      assert.equal(link.placeholderStatus, PLACEHOLDER_STATUS.AWAITING_START_DATE);
    }
    assert.equal(link.inactiveSignalContactId ?? null, null);
    assert.deepEqual(signalCodes(logs), []);
  });

  test(`[BR12][Danny-4] Zeke 12/18 ${type.name}: an Inactive placeholder gets the signal and the start in the same run: activated`, async () => {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = type.newRecord();
    const id = String((await run(type, record)).crContactId);
    assert.deepEqual(changes, [{ id, to: false }]);

    Object.assign(record.properties, SIGNAL, { [type.dateProperty]: type.filled(START_DATE) });
    assert.equal((await run(type, record)).status, signalActivates(type) ? "success" : "noop");
    assert.deepEqual(changes, signalActivates(type) ? [{ id, to: false }, { id, to: true }] : [{ id, to: false }]);
    assert.equal(savedLink(container, type.link).inactiveSignalContactId ?? null, null);
  });
}

// PENDING ZEKE (12/18): the one open BT/RBT edge, pinned here. Zeke confirmed: created Inactive as a placeholder,
// activated once a start date is filled, never deactivated after that. Open: a placeholder not yet activated whose
// `inactive` signal is on when its start date is filled. Assumed: activate (the signal is ignored for a BT/RBT). To
// flip it, set BT_RBT_SIGNAL_HOLDS_PLACEHOLDER_ACTIVATION to true and this test's expected values.
test("[BR12][Danny-4] PENDING ZEKE: a BT/RBT placeholder whose signal is on when its start date is filled is activated (assumed)", async () => {
  assert.equal(BT_RBT_SIGNAL_HOLDS_PLACEHOLDER_ACTIVATION, false);
  const dated = { final_confirmed_start_date_1: START_DATE, ...SIGNAL };
  assert.equal(activationAllowed({ employeeType: "bt_rbt", properties: dated }), true);
  assert.equal(placeholderIsActive({ status: PLACEHOLDER_STATUS.AWAITING_START_DATE, employeeType: "bt_rbt", properties: dated }), true);
  // End to end: an Inactive placeholder with the signal on, then the start date: one PUT isActive true.
  const { cr } = setup();
  const changes = keepIsActive(cr);
  const record = BT_RBT.newRecord({ ...SIGNAL });
  const id = String((await run(BT_RBT, record)).crContactId);
  assert.deepEqual(changes, [{ id, to: false }]);
  record.properties.final_confirmed_start_date_1 = START_DATE;
  assert.equal((await run(BT_RBT, record)).status, "success");
  assert.deepEqual(changes, [{ id, to: false }, { id, to: true }]);
});

// The 12/18 rule's consequence for pre-12/18 records: a BT/RBT the old code (12/11 rule) already set Inactive for the
// signal keeps its marker (inactiveSignalContactId = its CR ID) and no placeholder status. The new code never deactivates a
// BT/RBT and has no re-activation, so a start date filled later sends no isActive true: it stays Inactive; only staff
// re-activate it in CentralReach.
test("[BR12][Danny-4] Zeke 12/18: a BT/RBT the old code already set Inactive for the signal stays Inactive when its start date is filled (signal on or off); only staff re-activate", async () => {
  for (const signal of [SIGNAL, CLEARED]) {
    const { container, cr } = setup();
    const changes = keepIsActive(cr);
    const record = BT_RBT.newRecord();
    const id = String((await run(BT_RBT, record)).crContactId);
    assert.deepEqual(changes, [{ id, to: false }]);
    // The link record as the old code left it (inactiveSignalFieldsAfter), CentralReach isActive false.
    const link = container.get(BT_LINK.pk, BT_LINK.id);
    link.data = { ...link.data, ...inactiveSignalFieldsAfter(id) };
    assert.deepEqual(
      [link.data.inactiveSignalContactId, link.data.placeholderStatus, link.data.placeholderContactId],
      [id, null, null]
    );
    assert.equal(cr.employees.get(id).isActive, false);
    const putsBefore = isActivePuts(cr).length;

    // The start date filled: no isActive PUT at all.
    Object.assign(record.properties, signal, { final_confirmed_start_date_1: START_DATE });
    await run(BT_RBT, record);
    assert.deepEqual(isActivePuts(cr).slice(putsBefore), [], JSON.stringify(signal));
    // A mapped change too: the update may echo the held false, never true.
    record.properties.last_name = "Okonkwo";
    assert.equal((await run(BT_RBT, record)).status, "success", JSON.stringify(signal));
    assert.equal(isActivePuts(cr).slice(putsBefore).includes(true), false, JSON.stringify(signal));
    assert.deepEqual(changes, [{ id, to: false }], JSON.stringify(signal));
    assert.equal(cr.employees.get(id).isActive, false);
    assert.equal(savedLink(container, BT_RBT.link).inactiveSignalContactId, id);
  }
});

test("[BR12][BR21][Danny-4] the signal runs log codes, never values", async () => {
  for (const type of DEACTIVATED) {
    const { cr } = setup();
    const logs = [];
    const record = linkedByHand(cr, type, { last_name: "Zyxwvut", [type.dateProperty]: type.filled("2031-07-19") });
    await run(type, record, logs);
    Object.assign(record.properties, SIGNAL);
    cr.fail(EMPLOYEE_PUT, httpError(400));
    await run(type, record, logs);
    await run(type, record, logs);
    const created = type.newRecord({ ...SIGNAL, last_name: "Zyxwvut" });
    await run(type, created, logs);

    const text = JSON.stringify(logs);
    for (const value of ["2031-07-19", "Zyxwvut", "Rivera", "Morgan", "@example.com", "@uca.example", "1990-10-20", "1985", "Inactive\""]) {
      assert.equal(text.includes(value), false, `${type.name}: ${value} logged`);
    }
    const codes = logs.map((entry) => entry.meta?.code).filter(Boolean);
    assert.equal(codes.includes(INACTIVE_SIGNAL_CODES.DEACTIVATE_FAILED), true, type.name);
    assert.equal(codes.includes(INACTIVE_SIGNAL_CODES.DEACTIVATED), true, type.name);
  }
});

test("[BR12][Danny-4] the `inactive` key missing from the HubSpot answer is a failed read: error naming it, no CentralReach call", async () => {
  for (const type of TYPES) {
    const { cr } = setup();
    const record = type.newRecord();
    const deps = employeeWorkflowDeps({ record });
    const reader = async (id, objectTypeId, names) => {
      const answer = record.read();
      for (const name of names) {
        if (!Object.hasOwn(answer.properties, name) && name !== "inactive") {
          answer.properties[name] = null;
        }
      }
      return answer;
    };
    deps.getBcbaRecordById = reader;
    deps.getBtRbtRecordById = reader;
    const result = await runEmployeeSyncWorkflow({ recordId: type.recordId, employeeType: type.employeeType }, deps);
    assert.equal(result.status, "error", type.name);
    assert.match(record.properties.last_sync_error, /\binactive\b/, type.name);
    assert.equal(cr.calls.length, 0, type.name);
  }
});
