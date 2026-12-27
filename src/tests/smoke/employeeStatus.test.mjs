// 12/22: "The plan is for Entered in Central Reach in HubSpot to show Active or Inactive. When that
// status changes in HubSpot, the integration makes the same change in Central Reach, in both
// directions: Active to Inactive, and Inactive to Active." (src/lib/employeeStatus.mjs)
// HubSpot is faked, Cosmos is the in-memory container and CentralReach the fake HTTP adapter.
// No live call.
import test from "node:test";
import assert from "node:assert/strict";
import {
  STATUS_CODES,
  STATUS_SENDING,
  hubspotIsActive,
  statusChangeDue,
  statusFields,
  statusIsFirstSeenActive
} from "../../lib/employeeStatus.mjs";
import { STATUS_IDENTITY_NOT_CONFIRMED, WORKDAY_ID_MISMATCH } from "../../constants/syncReasons.mjs";
import { statusIdentityConfirmed } from "../../lib/syncDecisions.mjs";
import { SYNC_RUN_SUMMARY_MESSAGE } from "../../lib/syncRunSummary.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import {
  BCBA_SIGNAL,
  BT_SIGNAL,
  employeeWorkflowDeps,
  httpError
} from "./stage2Fakes.mjs";
import {
  BCBA_LINK,
  BT_LINK,
  STORED_EMPLOYEE,
  seedStoredEmployee,
  setup,
  stage3Bcba,
  stage3Bt
} from "./stage3WorkerFakes.mjs";

const ENTERED = "entered_in_centralreach";
const ACTIVE = "Yes";
const INACTIVE = "No- Made Inactive";
const EMPLOYEE_GET = "GET /contacts/employee/{id}";
const EMPLOYEE_POST = "POST /contacts/employee";
const EMPLOYEE_PUT = "PUT /contacts/employee/{id}";
const TYPES = [
  { name: "BT/RBT", employeeType: "bt_rbt", recordId: "HS1", link: BT_LINK, make: (p) => stage3Bt({ ...BT_SIGNAL, ...p }) },
  { name: "BCBA", employeeType: "bcba", recordId: "HS2", link: BCBA_LINK, make: (p) => stage3Bcba({ ...BCBA_SIGNAL, ...p }) }
];

const run = (type, record, logs = []) =>
  runEmployeeSyncWorkflow(
    { recordId: type.recordId, employeeType: type.employeeType },
    employeeWorkflowDeps({ record, logs })
  );
const saved = (container, type) => container.get(type.link.pk, type.link.id)?.data || {};
const puts = (cr, from = 0) => cr.calls.slice(from).filter((call) => call.name === EMPLOYEE_PUT);
const codes = (logs) => logs.map((entry) => entry.meta?.code).filter(Boolean);

// CentralReach keeps isActive, so the fake does too. A PUT that failNextPut makes fail changes nothing.
function keepIsActive(cr) {
  let failing = false;
  cr.failNextPut = (error) => {
    failing = true;
    cr.fail(EMPLOYEE_PUT, error);
  };
  cr.onRequest = (name, { url, body }) => {
    if (name === EMPLOYEE_PUT && failing) {
      failing = false;
      return;
    }
    const stored = cr.employees.get(url.split("/").at(-1));
    if (name === EMPLOYEE_PUT && stored && Object.hasOwn(body || {}, "isActive")) {
      stored.isActive = body.isActive;
    }
  };
}

// A linked employee, Active in both systems, whose first run already saved the status.
async function linkedActive(type, properties = {}) {
  const { container, cr } = setup();
  keepIsActive(cr);
  seedStoredEmployee(cr, "5100", type.recordId, { isActive: true });
  const record = type.make({ employee_id: "5100", [ENTERED]: ACTIVE, ...properties });
  assert.equal((await run(type, record)).status, "success");
  return { container, cr, record };
}

test("[12/22] the rule: Yes is Active, No- Made Inactive is Inactive, anything else sends nothing; a change is a value that differs from the one saved for this CR ID", () => {
  assert.equal(hubspotIsActive({ [ENTERED]: ACTIVE }), true);
  assert.equal(hubspotIsActive({ [ENTERED]: ` ${INACTIVE} ` }), false);
  for (const value of ["", null, undefined, "Yes - Generic", "No"]) {
    assert.equal(hubspotIsActive({ [ENTERED]: value }), null, String(value));
  }
  const due = (value, linkData, contactId = "5100") =>
    statusChangeDue({ properties: { [ENTERED]: value }, linkData, contactId });
  const wasActive = statusFields("5100", true);
  const wasInactive = statusFields("5100", false);
  assert.equal(due(INACTIVE, wasActive), false);
  assert.equal(due(ACTIVE, wasInactive), true);
  assert.equal(due(ACTIVE, wasActive), null);
  assert.equal(due(INACTIVE, wasInactive), null);
  assert.equal(due("Yes - Generic", wasInactive), null);
  // Nothing saved, or saved for another CR ID: Inactive is sent, Active is not.
  for (const linkData of [{}, null, statusFields("9999", false)]) {
    assert.equal(due(INACTIVE, linkData), false);
    assert.equal(due(ACTIVE, linkData), null);
    assert.equal(statusIsFirstSeenActive({ properties: { [ENTERED]: ACTIVE }, linkData, contactId: "5100" }), true);
  }
  assert.equal(due(INACTIVE, wasActive, null), null);
  // 12/23: a run ended between the PUT and its save: whatever HubSpot shows now is sent.
  const sending = statusFields("5100", STATUS_SENDING);
  assert.equal(due(INACTIVE, sending), false);
  assert.equal(due(ACTIVE, sending), true);
  assert.equal(due("", sending), null);
  assert.equal(due(ACTIVE, statusFields("9999", STATUS_SENDING)), null);
  assert.equal(statusIsFirstSeenActive({ properties: { [ENTERED]: ACTIVE }, linkData: sending, contactId: "5100" }), false);
});

test("[12/23][SAFETY] statusIdentityConfirmed: only the Workday ID or the HubSpot record ID, trimmed; a blank on either side is no match", () => {
  const confirmed = (crExternalSystemId, workdayId) =>
    statusIdentityConfirmed({ crExternalSystemId, workdayId, recordId: "HS1" });
  assert.equal(confirmed("HS1", ""), true);
  assert.equal(confirmed(" 1000001 ", "1000001 "), true);
  for (const [crId, workday] of [["someone-else", ""], ["someone-else", "1000001"], ["", ""], [null, null], [" ", " "]]) {
    assert.equal(confirmed(crId, workday), false, `${crId} ${workday}`);
  }
});

for (const type of TYPES) {
  test(`[12/22] ${type.name}: Active to Inactive: one PUT of what CentralReach holds with isActive false, no field, label or metadata; then nothing while Inactive`, async () => {
    const { container, cr, record } = await linkedActive(type);
    const before = structuredClone(puts(cr).at(-1).body);
    const hashes = saved(container, type).fieldHashes;
    const from = cr.calls.length;
    const logs = [];
    Object.assign(record.properties, { [ENTERED]: INACTIVE, last_name: "Okonkwo", employee_phone: "not a phone" });

    assert.equal((await run(type, record, logs)).status, "success");

    assert.deepEqual(cr.calls.slice(from).map((call) => call.name), [EMPLOYEE_GET, EMPLOYEE_PUT]);
    const [put] = puts(cr, from);
    assert.equal(put.body.isActive, false);
    // The fake keeps the names it was seeded with, so "what CentralReach holds" is that one.
    assert.equal(put.body.lastName, cr.employees.get("5100").lastName, "the held field change is not sent");
    assert.equal(put.body.primaryEmail, before.primaryEmail);
    assert.equal(put.body.externalSystemId, before.externalSystemId);
    // 12/23: the PUT replaces the whole record, so no key of a normal update may be left out.
    assert.deepEqual(Object.keys(before).filter((key) => !Object.hasOwn(put.body, key)), []);
    assert.equal(cr.employees.get("5100").isActive, false);
    assert.equal(record.properties[ENTERED], INACTIVE);
    assert.equal(record.properties.last_sync_status, "success");
    assert.deepEqual(statusFields("5100", false), {
      statusContactId: saved(container, type).statusContactId,
      statusIsActive: saved(container, type).statusIsActive
    });
    assert.deepEqual(saved(container, type).fieldHashes, hashes, "the held change is still seen as a change later");
    assert.equal(codes(logs).includes(STATUS_CODES.DEACTIVATED), true);
    assert.equal(JSON.stringify(logs).includes("Okonkwo"), false);

    const quiet = cr.calls.length;
    const writes = record.writes.length;
    const again = await run(type, record);
    assert.equal(again.status, "skipped");
    assert.equal(again.reason, "made_inactive");
    assert.equal(cr.calls.length, quiet);
    assert.equal(record.writes.length, writes);
  });

  test(`[12/22] ${type.name}: Inactive to Active: one PUT with isActive true that carries the field changes held while Inactive; the run after is a noop; and it can be set Inactive again`, async () => {
    const { container, cr, record } = await linkedActive(type);
    record.properties[ENTERED] = INACTIVE;
    await run(type, record);
    record.properties.last_name = "Okonkwo";
    assert.equal((await run(type, record)).reason, "made_inactive");

    record.properties[ENTERED] = ACTIVE;
    const from = cr.calls.length;
    const logs = [];
    assert.equal((await run(type, record, logs)).status, "success");
    assert.equal(puts(cr, from).length, 1);
    assert.equal(puts(cr, from)[0].body.isActive, true);
    assert.equal(puts(cr, from)[0].body.lastName, "Okonkwo");
    assert.equal(saved(container, type).statusIsActive, true);
    assert.equal(codes(logs).includes(STATUS_CODES.ACTIVATED), true);

    const quiet = cr.calls.length;
    assert.equal((await run(type, record)).status, "noop");
    assert.equal(cr.calls.length, quiet);

    record.properties[ENTERED] = INACTIVE;
    assert.equal((await run(type, record)).status, "success");
    assert.equal(cr.employees.get("5100").isActive, false);
  });

  test(`[12/22] ${type.name}: Inactive to Active with nothing else changed still sends isActive true`, async () => {
    const { cr, record } = await linkedActive(type);
    record.properties[ENTERED] = INACTIVE;
    await run(type, record);
    record.properties[ENTERED] = ACTIVE;
    assert.equal((await run(type, record)).status, "success");
    assert.equal(cr.employees.get("5100").isActive, true);
  });

  test(`[12/22] ${type.name}: a failed status PUT is sent again by the next run, in both directions (503: retried; 400: error)`, async () => {
    const { container, cr, record } = await linkedActive(type);
    for (const [value, isActive, code] of [
      [INACTIVE, false, STATUS_CODES.DEACTIVATE_FAILED],
      [ACTIVE, true, STATUS_CODES.ACTIVATE_FAILED]
    ]) {
      record.properties[ENTERED] = value;
      const logs = [];
      cr.failNextPut(httpError(503, { headers: { "retry-after": "120" } }));
      await assert.rejects(run(type, record, logs), (error) => error?.response?.status === 503);
      assert.equal(codes(logs).includes(code), true);
      assert.equal(saved(container, type).statusIsActive, STATUS_SENDING, "not saved as sent");

      cr.failNextPut(httpError(400));
      assert.equal((await run(type, record)).status, "error", value);
      assert.equal(record.properties.last_sync_status, "error");

      assert.equal((await run(type, record)).status, "success", value);
      assert.equal(cr.employees.get("5100").isActive, isActive);
      assert.equal(record.properties.last_sync_status, "success");
    }
  });

  test(`[12/22] ${type.name}: first run, HubSpot Active and CentralReach Inactive (staff did it): access is not given back; a field change keeps it Inactive and one warning says they differ`, async () => {
    const { container, cr } = setup();
    keepIsActive(cr);
    seedStoredEmployee(cr, "5100", type.recordId, { isActive: false });
    const record = type.make({ employee_id: "5100", [ENTERED]: ACTIVE });
    const logs = [];
    assert.equal((await run(type, record, logs)).status, "success");
    assert.equal(puts(cr).some((call) => call.body.isActive === true), false);
    assert.equal(cr.employees.get("5100").isActive, false);
    assert.equal(codes(logs).filter((code) => code === STATUS_CODES.DIFFERS).length, 1);
    assert.equal(saved(container, type).statusIsActive, true);
  });

  test(`[12/22] ${type.name}: first run, HubSpot already Inactive: CentralReach is set Inactive`, async () => {
    const { cr } = setup();
    keepIsActive(cr);
    seedStoredEmployee(cr, "5100", type.recordId, { isActive: true });
    const record = type.make({ employee_id: "5100", [ENTERED]: INACTIVE });
    assert.equal((await run(type, record)).status, "success");
    assert.equal(cr.employees.get("5100").isActive, false);
  });

  test(`[12/23][SAFETY] ${type.name}: Active to Inactive sends back every value CentralReach holds, the date of birth included, and no HubSpot value`, async () => {
    const { cr } = setup();
    keepIsActive(cr);
    const extra = { ssn: "123-45-6789", jobTitle: "Lead", chosenName: "Sam" };
    seedStoredEmployee(cr, "5100", type.recordId, { isActive: true, ...extra });
    const record = type.make({ employee_id: "5100", [ENTERED]: INACTIVE });
    assert.equal((await run(type, record)).status, "success");
    assert.deepEqual(puts(cr).map((call) => call.body), [
      {
        ...STORED_EMPLOYEE,
        ...extra,
        contactId: "5100",
        externalSystemId: type.recordId,
        primaryEmail: "stored@example.com",
        dateOfBirth: "1988-04-09T00:00:00.000Z",
        isActive: false
      }
    ]);
    assert.equal(cr.employees.get("5100").dateOfBirth.slice(0, 10), "1988-04-09");
  });

  test(`[12/23][SAFETY] ${type.name}: Active to Inactive: a blank held date is sent back blank; a date or SSN the read cannot supply is an error in HubSpot with no PUT`, async () => {
    for (const blank of [null, ""]) {
      const { cr } = setup();
      seedStoredEmployee(cr, "5100", type.recordId, { isActive: true, dateOfBirth: blank });
      const record = type.make({ employee_id: "5100", [ENTERED]: INACTIVE });
      assert.equal((await run(type, record)).status, "success");
      assert.equal(puts(cr)[0].body.dateOfBirth, blank);
    }
    for (const [held, field] of [
      [{ dateOfBirth: "04/09/1988" }, "contact.dateOfBirth"],
      [{ dateOfBirth: undefined }, "contact.dateOfBirth"],
      [{ ssn: "***-**-6789" }, "contact.ssn"]
    ]) {
      const { container, cr } = setup();
      seedStoredEmployee(cr, "5100", type.recordId, { isActive: true, ...held });
      if (held.dateOfBirth === undefined && Object.hasOwn(held, "dateOfBirth")) {
        delete cr.employees.get("5100").dateOfBirth;
      }
      const record = type.make({ employee_id: "5100", [ENTERED]: INACTIVE });
      assert.equal((await run(type, record)).status, "error", field);
      assert.equal(puts(cr).length, 0, field);
      assert.equal(record.properties.last_sync_status, "error");
      assert.equal(record.properties.last_sync_error.includes(field), true, field);
      assert.equal(saved(container, type).statusIsActive ?? null, null, field);
    }
  });

  test(`[12/23][SAFETY] ${type.name}: an employee ID that belongs to another person in CentralReach is not set Inactive, with the Workday ID filled or blank: no PUT, an error in HubSpot, sent once the ID is right`, async () => {
    for (const [externalId, workdayId, reason, code] of [
      ["someone-else", "1000001", WORKDAY_ID_MISMATCH, "WORKDAY_ID_MISMATCH"],
      ["someone-else", "", STATUS_IDENTITY_NOT_CONFIRMED, "STATUS_IDENTITY_NOT_CONFIRMED"],
      ["", "", STATUS_IDENTITY_NOT_CONFIRMED, "STATUS_IDENTITY_NOT_CONFIRMED"],
      ["", "1000001", STATUS_IDENTITY_NOT_CONFIRMED, "STATUS_IDENTITY_NOT_CONFIRMED"]
    ]) {
      const { container, cr } = setup();
      keepIsActive(cr);
      seedStoredEmployee(cr, "5100", externalId, { isActive: true });
      const record = type.make({ employee_id: "5100", workday_id: workdayId, [ENTERED]: INACTIVE });
      const logs = [];
      assert.equal((await run(type, record, logs)).status, "error", reason);
      assert.equal(puts(cr).length, 0);
      assert.equal(cr.employees.get("5100").isActive, true);
      assert.equal(record.properties.last_sync_status, "error");
      assert.equal(record.properties.last_sync_error, reason);
      assert.equal(logs.find((entry) => entry.message === SYNC_RUN_SUMMARY_MESSAGE)?.meta.reasonCode, code);
      assert.equal(saved(container, type).statusIsActive ?? null, null, "not saved as sent");

      // Still wrong: the same answer, and no second HubSpot write that would queue it again.
      const writes = record.writes.length;
      assert.equal((await run(type, record)).status, "error");
      assert.equal(record.writes.length, writes);

      // Staff correct the CentralReach ID: the status goes to the right person.
      seedStoredEmployee(cr, "5200", type.recordId, { isActive: true });
      record.properties.employee_id = "5200";
      assert.equal((await run(type, record)).status, "success");
      assert.equal(cr.employees.get("5200").isActive, false);
      assert.equal(cr.employees.get("5100").isActive, true);
    }
  });

  test(`[12/23][SAFETY] ${type.name}: Inactive to Active is not sent to an employee whose External System ID is not this record's: no PUT, an error, the status stays due; a field update with a blank Workday ID is still sent`, async () => {
    const { container, cr, record } = await linkedActive(type, { workday_id: "" });
    record.properties[ENTERED] = INACTIVE;
    await run(type, record);
    cr.employees.get("5100").externalSystemId = "someone-else";
    record.properties[ENTERED] = ACTIVE;
    const from = cr.calls.length;
    assert.equal((await run(type, record)).status, "error");
    assert.equal(puts(cr, from).length, 0);
    assert.equal(cr.employees.get("5100").isActive, false);
    assert.equal(record.properties.last_sync_error, STATUS_IDENTITY_NOT_CONFIRMED);
    assert.equal(saved(container, type).statusIsActive, false);

    cr.employees.get("5100").externalSystemId = type.recordId;
    assert.equal((await run(type, record)).status, "success");
    assert.equal(cr.employees.get("5100").isActive, true);

    // No status to send: the rule for a field update is as before.
    cr.employees.get("5100").externalSystemId = "someone-else";
    record.properties.last_name = "Okonkwo";
    assert.equal((await run(type, record)).status, "success");
    assert.equal(puts(cr).at(-1).body.lastName, "Okonkwo");
  });

  test(`[12/23] ${type.name}: the status PUT works, its save fails and HubSpot is changed back before the retry: the change back is sent, in both directions`, async () => {
    const { container, cr, record } = await linkedActive(type);
    for (const [value, isActive, back] of [
      [INACTIVE, false, ACTIVE],
      [ACTIVE, true, INACTIVE]
    ]) {
      record.properties[ENTERED] = back;
      await run(type, record);
      assert.equal(cr.employees.get("5100").isActive, !isActive);

      record.properties[ENTERED] = value;
      container.beforeWrite = (_operation, doc) => {
        if (doc.pk === type.link.pk && doc.id === type.link.id && doc.data?.statusIsActive === isActive) {
          throw Object.assign(new Error("Cosmos answered 503"), { code: 503 });
        }
      };
      await assert.rejects(run(type, record));
      container.beforeWrite = null;
      assert.equal(cr.employees.get("5100").isActive, isActive, "the PUT was applied");

      record.properties[ENTERED] = back;
      assert.equal((await run(type, record)).status, "success");
      assert.equal(cr.employees.get("5100").isActive, !isActive, `back to ${back}`);
      assert.equal(saved(container, type).statusIsActive, !isActive);
    }
  });

  test(`[12/23][SAFETY] ${type.name}: the save before the status PUT fails: no PUT is sent`, async () => {
    const { container, cr, record } = await linkedActive(type);
    record.properties[ENTERED] = INACTIVE;
    container.beforeWrite = (_operation, doc) => {
      if (doc.data?.statusIsActive === STATUS_SENDING) {
        throw Object.assign(new Error("Cosmos answered 503"), { code: 503 });
      }
    };
    const from = cr.calls.length;
    await assert.rejects(run(type, record));
    assert.equal(puts(cr, from).length, 0);
    container.beforeWrite = null;
    assert.equal((await run(type, record)).status, "success");
    assert.equal(cr.employees.get("5100").isActive, false);
  });

  test(`[12/22] ${type.name}: a create enters as Active: POST only, Yes written to HubSpot, the status saved; marked Inactive later it is set Inactive`, async () => {
    const { container, cr } = setup();
    keepIsActive(cr);
    const record = type.make({ employee_id: "" });
    assert.equal((await run(type, record)).operation, "create");
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.equal(puts(cr).some((call) => call.body.isActive === false), false);
    assert.equal(record.properties[ENTERED], ACTIVE);
    assert.equal(saved(container, type).statusIsActive, true);
    // The run HubSpot's own webhook starts for that "Yes": nothing.
    const quiet = cr.calls.length;
    assert.equal((await run(type, record)).status, "noop");
    assert.equal(cr.calls.length, quiet);

    record.properties[ENTERED] = INACTIVE;
    assert.equal((await run(type, record)).status, "success");
    assert.equal(puts(cr).at(-1).body.isActive, false);
  });
}

test("[12/22] BCBA: the Inactive signal still wins while it is on: Active in HubSpot does not re-activate; once it is cleared, it does", async () => {
  const type = TYPES[1];
  const { cr, record } = await linkedActive(type);
  Object.assign(record.properties, { [ENTERED]: INACTIVE, inactive: "Inactive" });
  await run(type, record);
  assert.equal(cr.employees.get("5100").isActive, false);
  record.properties[ENTERED] = ACTIVE;
  await run(type, record);
  assert.equal(cr.employees.get("5100").isActive, false);
  record.properties.inactive = "";
  assert.equal((await run(type, record)).status, "success");
  assert.equal(cr.employees.get("5100").isActive, true);
});

test("[12/23][SAFETY] BCBA: the Inactive signal does not set another person's record Inactive (Workday ID blank): no PUT, an error, the marker not saved", async () => {
  const type = TYPES[1];
  const { container, cr } = setup();
  keepIsActive(cr);
  seedStoredEmployee(cr, "5100", "someone-else", { isActive: true });
  const record = type.make({ employee_id: "5100", workday_id: "", inactive: "Inactive" });
  assert.equal((await run(type, record)).status, "error");
  assert.equal(puts(cr).length, 0);
  assert.equal(cr.employees.get("5100").isActive, true);
  assert.equal(record.properties.last_sync_error, STATUS_IDENTITY_NOT_CONFIRMED);
  assert.equal(saved(container, type).inactiveSignalContactId ?? null, null);
});
