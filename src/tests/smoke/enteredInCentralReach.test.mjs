// Zeke 12/18, entered_in_centralreach on BCBA and BT/RBT (src/lib/enteredInCentralReach.mjs):
// 1. "Anything marked No-made inactive does not need updates in Central reach." A linked employee
//    marked "No- Made Inactive" gets no CentralReach call of any kind and no HubSpot write
//    (skipped, made_inactive). A create is not changed by it (assumption i).
// 2. "update the Enter into CentralReach field to Yes - Generic when their start dates are
//    unknown. Then, when start dates are known, flip 'Entered into CentralReach' = yes and the
//    employee record in CentralReach to active." A placeholder create writes "Yes - Generic"; its
//    activation writes "Yes"; a create with a start date writes "Yes" (assumption ii). The BCBA
//    property holds only "Yes" (sandbox and production, read 12/19), so a BCBA placeholder gets no
//    value at create. The integration never writes "No- Made Inactive" (assumption iv) and never
//    writes over it.
// Only HubSpot is faked. The mapper, the validator, the hash, cosmosState.mjs (in-memory
// container) and centralReachClient.mjs (fake HTTP adapter) are real. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import {
  enteredPendingFields,
  enteredPendingOf,
  enteredValueAfterCreate,
  enteredValueAfterIsActive,
  enteredWritebackPatch,
  isMadeInactive,
  writableEnteredValue
} from "../../lib/enteredInCentralReach.mjs";
import { PLACEHOLDER_STATUS } from "../../lib/placeholderActivation.mjs";
import { SKIP_REASONS, employeeSyncEligibility } from "../../lib/syncEligibility.mjs";
import { filterWritebackProperties } from "../../lib/writebackAllowlist.mjs";
import { SYNC_RUN_SUMMARY_MESSAGE } from "../../lib/syncRunSummary.mjs";
import {
  ENTERED_IN_CENTRALREACH,
  ENTERED_IN_CENTRALREACH_WRITABLE
} from "../../constants/hubspot.mjs";
import { employeeRequestProperties } from "../../mappings/employees/employeeProperties.mjs";
import { employeeConfig, employeeWorkflowDeps, httpError } from "./stage2Fakes.mjs";
import {
  BCBA_LINK,
  BT_LINK,
  seedStoredEmployee,
  setup,
  stage3Bcba,
  stage3Bt
} from "./stage3WorkerFakes.mjs";

const ENTERED = "entered_in_centralreach";
const YES = "Yes";
const GENERIC = "Yes - Generic";
const MADE_INACTIVE = "No- Made Inactive";
const EMPLOYEE_POST = "POST /contacts/employee";
const EMPLOYEE_PUT = "PUT /contacts/employee/{id}";
const START_DATE = "2026-12-15";
const SIGNAL = { inactive: "Inactive" };

const TYPES = [
  {
    name: "BT/RBT",
    recordId: "HS1",
    employeeType: "bt_rbt",
    link: BT_LINK,
    dateProperty: "final_confirmed_start_date_1",
    filled: (date) => date,
    // The value a placeholder create writes: the BT/RBT property holds "Yes - Generic".
    placeholderValue: GENERIC,
    newRecord: (properties = {}) => stage3Bt({ employee_id: "", ...properties })
  },
  {
    name: "BCBA",
    recordId: "HS2",
    employeeType: "bcba",
    link: BCBA_LINK,
    // Zeke 12/14: a BCBA is made Active by a valid United Care email.
    dateProperty: "ucaba_email_address",
    filled: (date) => `pat.${date}@ucaba.example`,
    // The BCBA property holds "Yes" only: nothing is written for a placeholder.
    placeholderValue: null,
    newRecord: (properties = {}) =>
      stage3Bcba({ employee_id: "", email: "pat@uca.example", ucaba_email_address: "", ...properties })
  }
];

function run(type, record, logs = [], dependencies = {}) {
  return runEmployeeSyncWorkflow(
    { recordId: type.recordId, employeeType: type.employeeType },
    { ...employeeWorkflowDeps({ record, logs, config: employeeConfig() }), ...dependencies }
  );
}

const savedLink = (container, key) => container.get(key.pk, key.id)?.data || {};
const enteredWrites = (record) =>
  record.writes.filter((patch) => Object.hasOwn(patch, ENTERED)).map((patch) => patch[ENTERED]);
const isActivePuts = (cr) =>
  cr.calls
    .filter((call) => call.name === EMPLOYEE_PUT && Object.hasOwn(call.body || {}, "isActive"))
    .map((call) => call.body.isActive);

// CentralReach keeps isActive, so the fake does too (the shared fake does not store it).
function keepIsActive(cr) {
  cr.onRequest = (name, { url, body }) => {
    const stored = cr.employees.get(url.split("/").at(-1));
    if (name === EMPLOYEE_PUT && stored && Object.hasOwn(body || {}, "isActive")) {
      stored.isActive = body.isActive;
    }
  };
}

// A linked employee the integration did not create (staff made it; HubSpot holds its CR ID).
function linkedByHand(cr, type, properties = {}) {
  seedStoredEmployee(cr, "5100", type.recordId, { isActive: true });
  return type.newRecord({ employee_id: "5100", ...properties });
}

// --- The rule, without the worker ---

test("[Zeke-12/18] entered_in_centralreach: the stored option values; the BCBA is written Yes only; requested on both types; in the writeback allowlist", () => {
  assert.deepEqual({ ...ENTERED_IN_CENTRALREACH }, {
    property: ENTERED,
    ACTIVE: YES,
    GENERIC,
    MADE_INACTIVE
  });
  assert.deepEqual([...ENTERED_IN_CENTRALREACH_WRITABLE.bt_rbt], [YES, GENERIC]);
  assert.deepEqual([...ENTERED_IN_CENTRALREACH_WRITABLE.bcba], [YES]);
  for (const type of ["bt_rbt", "bcba"]) {
    assert.equal(employeeRequestProperties(type).includes(ENTERED), true, type);
    // Never "No- Made Inactive", for either type.
    assert.equal(writableEnteredValue(type, MADE_INACTIVE), null, type);
  }
  assert.equal(writableEnteredValue("bcba", GENERIC), null);
  assert.deepEqual(
    filterWritebackProperties({ [ENTERED]: GENERIC }, { kind: "employee", idProperty: "employee_id" }),
    { [ENTERED]: GENERIC }
  );
  // Never on a Case: the Case writeback has no such property.
  assert.deepEqual(filterWritebackProperties({ [ENTERED]: YES }, { kind: "client" }), {});
});

test("[Zeke-12/18] isMadeInactive: only the stored value No- Made Inactive (trimmed)", () => {
  assert.equal(isMadeInactive({ [ENTERED]: MADE_INACTIVE }), true);
  assert.equal(isMadeInactive({ [ENTERED]: ` ${MADE_INACTIVE} ` }), true);
  for (const value of ["", null, undefined, YES, GENERIC, "No - Made Inactive", "Inactive"]) {
    assert.equal(isMadeInactive({ [ENTERED]: value }), false, String(value));
  }
  // The Inactive signal is a different property.
  assert.equal(isMadeInactive(SIGNAL), false);
});

test("[Zeke-12/18] the value after a create and after a placeholder isActive, per type", () => {
  const pending = PLACEHOLDER_STATUS.DEACTIVATE_PENDING;
  assert.equal(enteredValueAfterCreate({ employeeType: "bt_rbt", placeholderStatus: pending }), GENERIC);
  assert.equal(enteredValueAfterCreate({ employeeType: "bt_rbt", placeholderStatus: null }), YES);
  assert.equal(enteredValueAfterCreate({ employeeType: "bcba", placeholderStatus: pending }), null);
  assert.equal(enteredValueAfterCreate({ employeeType: "bcba", placeholderStatus: null }), YES);
  for (const employeeType of ["bt_rbt", "bcba"]) {
    for (const placeholderStatus of [pending, null]) {
      assert.equal(enteredValueAfterCreate({ employeeType, placeholderStatus, signalAtCreate: true }), null);
    }
    assert.equal(enteredValueAfterIsActive({ employeeType, isActive: true }), YES);
    assert.equal(enteredValueAfterIsActive({ employeeType, isActive: null }), null);
  }
  assert.equal(enteredValueAfterIsActive({ employeeType: "bt_rbt", isActive: false }), GENERIC);
  assert.equal(enteredValueAfterIsActive({ employeeType: "bcba", isActive: false }), null);
});

test("[Zeke-12/18] enteredWritebackPatch: written only when HubSpot does not show it and does not show No- Made Inactive", () => {
  const bt = { employeeType: "bt_rbt" };
  assert.deepEqual(enteredWritebackPatch({ ...bt, value: GENERIC, properties: { [ENTERED]: "" } }), { [ENTERED]: GENERIC });
  assert.deepEqual(enteredWritebackPatch({ ...bt, value: YES, properties: { [ENTERED]: GENERIC } }), { [ENTERED]: YES });
  assert.deepEqual(enteredWritebackPatch({ ...bt, value: YES, properties: { [ENTERED]: YES } }), {});
  assert.deepEqual(enteredWritebackPatch({ ...bt, value: YES, properties: { [ENTERED]: MADE_INACTIVE } }), {});
  assert.deepEqual(enteredWritebackPatch({ ...bt, value: null, properties: {} }), {});
  assert.deepEqual(enteredWritebackPatch({ ...bt, value: MADE_INACTIVE, properties: {} }), {});
  assert.deepEqual(enteredWritebackPatch({ employeeType: "bcba", value: GENERIC, properties: {} }), {});
  assert.deepEqual(enteredWritebackPatch({ employeeType: "bcba", value: YES, properties: {} }), { [ENTERED]: YES });
  assert.deepEqual(enteredPendingFields(GENERIC), { enteredInCentralReachPending: GENERIC });
  assert.deepEqual(enteredPendingFields(null), { enteredInCentralReachPending: null });
  assert.equal(enteredPendingOf({ enteredInCentralReachPending: YES }), YES);
  assert.equal(enteredPendingOf({}), null);
});

test("[Zeke-12/18] employeeSyncEligibility: a linked employee in No- Made Inactive is skipped (made_inactive); unlinked, Yes - Generic or Yes are not; the earlier gates keep their reason", () => {
  const signalOn = { send_to_onboarding: "true" };
  const madeInactive = { ...signalOn, [ENTERED]: MADE_INACTIVE };
  assert.deepEqual(
    employeeSyncEligibility({ properties: madeInactive, linked: true, hubspotHasCrId: true }),
    { eligible: false, reason: SKIP_REASONS.MADE_INACTIVE }
  );
  // Linked in Cosmos only (no CR ID in HubSpot) is still linked.
  assert.equal(
    employeeSyncEligibility({ properties: madeInactive, linked: true, hubspotHasCrId: false }).reason,
    SKIP_REASONS.MADE_INACTIVE
  );
  // Assumption (i): a create is unchanged.
  assert.equal(employeeSyncEligibility({ properties: madeInactive, linked: false }).eligible, true);
  for (const value of [GENERIC, YES, "", null]) {
    assert.equal(
      employeeSyncEligibility({ properties: { [ENTERED]: value }, linked: true, hubspotHasCrId: true }).eligible,
      true,
      String(value)
    );
  }
  // The record gate (sandbox) and test_record decide first.
  const gates = { create: ["sandbox_test_field"], update: ["sandbox_test_field"] };
  assert.equal(
    employeeSyncEligibility({ properties: madeInactive, linked: true, hubspotHasCrId: true, gates }).reason,
    SKIP_REASONS.RECORD_GATE
  );
  assert.equal(
    employeeSyncEligibility({
      properties: { ...madeInactive, test_record: "true" },
      linked: true,
      hubspotHasCrId: true
    }).reason,
    SKIP_REASONS.TEST_RECORD
  );
});

// --- The worker, end to end against the fakes ---

for (const type of TYPES) {
  test(`[Zeke-12/18] ${type.name}: a linked employee marked No- Made Inactive gets no CentralReach call and no HubSpot write (made_inactive), with a mapped change`, async () => {
    const { cr } = setup();
    const record = linkedByHand(cr, type);
    assert.equal((await run(type, record)).status, "success");

    Object.assign(record.properties, { [ENTERED]: MADE_INACTIVE, last_name: "Okonkwo" });
    const calls = cr.calls.length;
    const writes = record.writes.length;
    const logs = [];
    const result = await run(type, record, logs);
    assert.equal(result.status, "skipped");
    assert.equal(result.reason, SKIP_REASONS.MADE_INACTIVE);
    assert.equal(cr.calls.length, calls);
    assert.equal(record.writes.length, writes);
    assert.equal(record.properties[ENTERED], MADE_INACTIVE);
    const line = logs.find((entry) => entry.message === SYNC_RUN_SUMMARY_MESSAGE);
    assert.equal(line.meta.outcome, "skipped");
    assert.equal(line.meta.reasonCode, "made_inactive");
    assert.equal(
      logs.some((entry) => entry.message === "Employee sync skipped by eligibility gate." && entry.meta.reason === "made_inactive"),
      true
    );

    // Marked back (Yes): updates land again.
    record.properties[ENTERED] = YES;
    assert.equal((await run(type, record)).status, "success");
    assert.equal(cr.count(EMPLOYEE_PUT) > 0, true);
  });

  test(`[Zeke-12/18] ${type.name}: a linked employee in Yes - Generic still receives updates`, async () => {
    const { cr } = setup();
    const record = linkedByHand(cr, type, { [ENTERED]: GENERIC });
    assert.equal((await run(type, record)).status, "success");
    record.properties.last_name = "Okonkwo";
    const start = cr.calls.length;
    assert.equal((await run(type, record)).status, "success");
    const put = cr.calls.slice(start).find((call) => call.name === EMPLOYEE_PUT);
    assert.equal(put.body.lastName, "Okonkwo");
    // Not an employee the integration created: its value is never written.
    assert.deepEqual(enteredWrites(record), []);
  });

  test(`[Zeke-12/18] ${type.name}: a placeholder create writes ${type.placeholderValue ?? "nothing"}; the start date activates it and writes Yes; the run after is a noop with no HubSpot write`, async () => {
    const { container, cr } = setup();
    keepIsActive(cr);
    const record = type.newRecord();
    const created = await run(type, record);
    assert.equal(created.operation, "create");
    const id = String(created.crContactId);
    assert.deepEqual(isActivePuts(cr), [false]);
    assert.equal(record.properties[ENTERED] ?? null, type.placeholderValue);
    assert.deepEqual(enteredWrites(record), type.placeholderValue ? [type.placeholderValue] : []);
    // Written with the run's status, not a write of its own.
    if (type.placeholderValue) {
      const patch = record.writes.find((item) => Object.hasOwn(item, ENTERED));
      assert.equal(patch.last_sync_status, "success");
    }
    assert.equal(savedLink(container, type.link).enteredInCentralReachPending, null);

    record.properties[type.dateProperty] = type.filled(START_DATE);
    assert.equal((await run(type, record)).status, "success");
    assert.deepEqual(isActivePuts(cr), [false, true]);
    assert.equal(record.properties[ENTERED], YES);
    assert.deepEqual(enteredWrites(record), [...(type.placeholderValue ? [type.placeholderValue] : []), YES]);
    assert.equal(savedLink(container, type.link).placeholderStatus, null);

    // A webhook the write itself may send (a HubSpot workflow on the property): nothing changed,
    // so no CentralReach call and no HubSpot write. No loop.
    const calls = cr.calls.length;
    const writes = record.writes.length;
    assert.equal((await run(type, record)).status, "noop");
    assert.equal(cr.calls.length, calls);
    assert.equal(record.writes.length, writes);
    assert.equal(cr.employees.get(id).isActive, true);
  });

  test(`[Zeke-12/18] ${type.name}: a create with the start date known writes Yes (assumption ii)`, async () => {
    const { cr } = setup();
    const record = type.newRecord({ [type.dateProperty]: type.filled(START_DATE) });
    const created = await run(type, record);
    assert.equal(created.operation, "create");
    assert.deepEqual(isActivePuts(cr), []);
    assert.deepEqual(enteredWrites(record), [YES]);
  });

  test(`[Zeke-12/18] ${type.name}: a placeholder marked No- Made Inactive is not activated by its start date (QAC); nothing is written over the mark`, async () => {
    const { container, cr } = setup();
    keepIsActive(cr);
    const record = type.newRecord();
    const id = String((await run(type, record)).crContactId);
    const statusBefore = savedLink(container, type.link).placeholderStatus;
    assert.equal(statusBefore, PLACEHOLDER_STATUS.AWAITING_START_DATE);

    Object.assign(record.properties, {
      [ENTERED]: MADE_INACTIVE,
      [type.dateProperty]: type.filled(START_DATE)
    });
    const calls = cr.calls.length;
    const writes = record.writes.length;
    const result = await run(type, record);
    assert.equal(result.status, "skipped");
    assert.equal(result.reason, "made_inactive");
    assert.equal(cr.calls.length, calls);
    assert.equal(record.writes.length, writes);
    assert.equal(cr.employees.get(id).isActive, false);
    assert.equal(record.properties[ENTERED], MADE_INACTIVE);
    // The placeholder status is kept: unmarked later, the start date still activates it.
    assert.equal(savedLink(container, type.link).placeholderStatus, statusBefore);
  });

  test(`[Zeke-12/18] ${type.name}: an unlinked record marked No- Made Inactive is still created (assumption i), and the mark is not written over`, async () => {
    for (const dated of [false, true]) {
      const { cr } = setup();
      const record = type.newRecord({
        [ENTERED]: MADE_INACTIVE,
        ...(dated ? { [type.dateProperty]: type.filled(START_DATE) } : {})
      });
      const before = cr.count(EMPLOYEE_POST);
      const result = await run(type, record);
      assert.equal(result.operation, "create", `dated ${dated}`);
      assert.equal(cr.count(EMPLOYEE_POST), before + 1);
      assert.equal(record.properties[ENTERED], MADE_INACTIVE, `dated ${dated}`);
      assert.deepEqual(enteredWrites(record), [], `dated ${dated}`);
      // The next run is an update: skipped.
      assert.equal((await run(type, record)).reason, "made_inactive", `dated ${dated}`);
    }
  });
}

test("[Zeke-12/18] BCBA: a linked BCBA with the Inactive signal and No- Made Inactive is not set Inactive (assumption iii: no CentralReach call of any kind)", async () => {
  const bcba = TYPES.find((type) => type.employeeType === "bcba");
  const { container, cr } = setup();
  keepIsActive(cr);
  const record = linkedByHand(cr, bcba);
  assert.equal((await run(bcba, record)).status, "success");
  Object.assign(record.properties, SIGNAL, { [ENTERED]: MADE_INACTIVE });
  const calls = cr.calls.length;
  assert.equal((await run(bcba, record)).reason, "made_inactive");
  assert.equal(cr.calls.length, calls);
  assert.equal(cr.employees.get("5100").isActive, true);
  assert.equal(savedLink(container, bcba.link).inactiveSignalContactId ?? null, null);
});

test("[Zeke-12/18] BCBA: created with the Inactive signal on (start date known): set Inactive, nothing written to entered_in_centralreach", async () => {
  const bcba = TYPES.find((type) => type.employeeType === "bcba");
  const { cr } = setup();
  const record = bcba.newRecord({ ...SIGNAL, [bcba.dateProperty]: bcba.filled(START_DATE) });
  const created = await run(bcba, record);
  assert.equal(created.operation, "create");
  assert.deepEqual(isActivePuts(cr), [false]);
  assert.deepEqual(enteredWrites(record), []);
});

test("[Zeke-12/18] BT/RBT: the placeholder's Inactive PUT fails at create (503): Yes - Generic is kept for the next run, which writes it", async () => {
  const bt = TYPES.find((type) => type.employeeType === "bt_rbt");
  const { container, cr } = setup();
  const record = bt.newRecord();
  cr.fail(EMPLOYEE_PUT, httpError(503, { headers: { "retry-after": "120" } }));
  await assert.rejects(run(bt, record), (error) => error?.response?.status === 503);
  assert.deepEqual(enteredWrites(record), []);
  assert.equal(savedLink(container, bt.link).enteredInCentralReachPending, GENERIC);

  assert.equal((await run(bt, record)).status, "success");
  assert.deepEqual(isActivePuts(cr).slice(-1), [false]);
  assert.deepEqual(enteredWrites(record), [GENERIC]);
  assert.equal(savedLink(container, bt.link).enteredInCentralReachPending, null);
});

test("[Zeke-12/18] BT/RBT: the activation's final HubSpot write fails (503): Yes is kept for the next run, which writes it", async () => {
  const bt = TYPES.find((type) => type.employeeType === "bt_rbt");
  const { container, cr } = setup();
  const record = bt.newRecord();
  await run(bt, record);
  assert.deepEqual(enteredWrites(record), [GENERIC]);

  record.properties[bt.dateProperty] = bt.filled(START_DATE);
  let failOnce = true;
  const failingWrite = async ({ properties }) => {
    if (failOnce && Object.hasOwn(properties, ENTERED)) {
      failOnce = false;
      throw httpError(503, { headers: { "retry-after": "120" } });
    }
    record.write(properties);
    return { fallbackUsed: false, removedProperties: [] };
  };
  await assert.rejects(
    run(bt, record, [], { writeEmployeeWriteback: failingWrite }),
    (error) => error?.response?.status === 503
  );
  assert.deepEqual(isActivePuts(cr), [false, true]);
  assert.equal(record.properties[ENTERED], GENERIC);
  assert.equal(savedLink(container, bt.link).enteredInCentralReachPending, YES);

  assert.equal((await run(bt, record)).status, "success");
  assert.equal(record.properties[ENTERED], YES);
  // Activated once only.
  assert.deepEqual(isActivePuts(cr).filter((value) => value === true).length, 1);
  assert.equal(savedLink(container, bt.link).enteredInCentralReachPending, null);
});
