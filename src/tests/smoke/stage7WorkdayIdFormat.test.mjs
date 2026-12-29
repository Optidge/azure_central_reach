// 12/04 Zeke (D-2026-12-04-26/-27; replaces item 15 of 2026-11, R-8 / O-8 / row 3.17, which ended
// the run as error WORKDAY_ID_INVALID for a workday_id that was not exactly 7 digits): workday_id
// (BCBA and BT/RBT) goes to CentralReach employee metadata field 148668 "Workday ID", on create and
// on update, as soon as it is filled. A create always sends the HubSpot record ID as the External
// System ID; an update never sets or changes one. The client's format is 7 digits starting with 1
// or 2; another filled value is NOT rejected (production holds one 18-character value): it is sent
// and the mapper warns workday_id_unexpected_format, never with the value. A blank workday_id sends
// nothing to 148668 and never clears it.
// Only HubSpot is faked. The mapper, the validator, the hash, cosmosState.mjs (in-memory
// container), centralReachClient.mjs (fake HTTP adapter) and syncRunSummary.mjs are real. No live
// call.
import test from "node:test";
import assert from "node:assert/strict";
import { CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS } from "../../constants/centralReach.mjs";
import { HUBSPOT_EMPLOYEE_TYPES } from "../../constants/hubspot.mjs";
import { workdayIdIsValid } from "../../lib/syncDecisions.mjs";
import { buildEmployeePayload } from "../../mappings/employees/buildEmployeePayload.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import { employeeConfig, employeeWorkflowDeps, workflowConfig } from "./stage2Fakes.mjs";
import { GATE } from "./stage3PollerFakes.mjs";
import {
  BCBA_LINK,
  BT_LINK,
  linkedBcba,
  linkedBt,
  setup,
  stage3Bcba,
  stage3Bt
} from "./stage3WorkerFakes.mjs";

const WORKDAY_FIELD = CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.WORKDAY_ID;
const EMPLOYEE_POST = "POST /contacts/employee";
const EMPLOYEE_PUT = "PUT /contacts/employee/{id}";
// Values outside the client's format: the shapes of the malformed production values (EMP §4),
// 6 and 8 digits, a first digit that is not 1 or 2, and an 18-character value.
const OFF_FORMAT_WORKDAY_IDS = [
  "123456",
  "12345678",
  "999-99-9999",
  "ID 7654321",
  "AZTEST-1-BT",
  "3000001",
  "WD00000000000ZQ123"
];

const TYPES = [
  {
    name: HUBSPOT_EMPLOYEE_TYPES.BT_RBT,
    recordId: "HS1",
    contactId: "5001",
    key: BT_LINK,
    unlinked: (properties) => stage3Bt({ employee_id: "", ...properties }),
    linked: (cr, properties) => linkedBt(cr, properties)
  },
  {
    name: HUBSPOT_EMPLOYEE_TYPES.BCBA,
    recordId: "HS2",
    contactId: "5002",
    key: BCBA_LINK,
    unlinked: (properties) =>
      stage3Bcba({
        employee_id: "",
        email: "pat@example.com",
        ucaba_email_address: "pat@unitedcareaba.com",
        ...properties
      }),
    linked: (cr, properties) => linkedBcba(cr, properties)
  }
];

function run(type, record, { logs = [], sync = {} } = {}) {
  return runEmployeeSyncWorkflow(
    { recordId: type.recordId, employeeType: type.name, source: "hubspotWorkflow" },
    {
      ...employeeWorkflowDeps({ record, logs, config: employeeConfig({ sync }) }),
      labelReadBackDelayMs: 0
    }
  );
}

function workdayFieldCalls(cr) {
  return cr.calls.filter((call) => call.url.endsWith(`/metadata/${WORKDAY_FIELD}`));
}

function mapped(type, properties) {
  return buildEmployeePayload({
    employeeType: type.name,
    config: workflowConfig(),
    record: { id: type.recordId, properties: { hs_object_id: type.recordId, ...properties } }
  });
}

test("[B2][T2][12/04] workdayIdIsValid: 7 digits starting with 1 or 2, once trimmed", () => {
  for (const value of ["1234567", " 2000001 ", "1000001"]) {
    assert.equal(workdayIdIsValid(value), true, value);
  }
  for (const value of [...OFF_FORMAT_WORKDAY_IDS, "0123456", "", null, undefined]) {
    assert.equal(workdayIdIsValid(value), false, JSON.stringify(value));
  }
});

for (const type of TYPES) {
  test(`[B2][T2][12/04] ${type.name} mapper: a filled workday_id goes to 148668, the External System ID is the record ID; blank keeps 148668 out`, () => {
    const filled = mapped(type, { workday_id: " 1234567 " });
    assert.equal(filled.metadataValues[WORKDAY_FIELD], "1234567");
    assert.equal(filled.employeePayload.externalSystemId, type.recordId);
    assert.equal(filled.keepFieldIds.includes(WORKDAY_FIELD), false);
    assert.equal(filled.warnings.some((item) => item.code === "workday_id_unexpected_format"), false);

    for (const blank of ["", "   ", null]) {
      const none = mapped(type, { workday_id: blank });
      assert.equal(Object.hasOwn(none.metadataValues, WORKDAY_FIELD), false, JSON.stringify(blank));
      assert.equal(none.keepFieldIds.includes(WORKDAY_FIELD), true, JSON.stringify(blank));
      assert.equal(none.employeePayload.externalSystemId, type.recordId);
    }
  });

  test(`[B2][T2][12/04] ${type.name} mapper: [12/28] a workday_id outside the format is not sent, not cleared, with a warning that holds no value`, () => {
    for (const value of OFF_FORMAT_WORKDAY_IDS) {
      const result = mapped(type, { workday_id: value });
      assert.equal(Object.hasOwn(result.metadataValues, WORKDAY_FIELD), false, value);
      assert.equal(result.keepFieldIds.includes(WORKDAY_FIELD), true, value);
      assert.equal(JSON.stringify(result.employeePayload).includes(value.trim()), false, value);
      const warning = result.warnings.find((item) => item.code === "workday_id_unexpected_format");
      assert.ok(warning, value);
      assert.equal(JSON.stringify(warning).includes(value), false, value);
    }
  });

  test(`[B2][T2][12/04] ${type.name}: a create with a filled workday_id POSTs the record ID as External System ID and writes the Workday ID to 148668`, async () => {
    const { cr } = setup();
    const record = type.unlinked({ workday_id: "1234567" });
    const result = await run(type, record);
    assert.equal(result.status, "success");
    const create = cr.calls.find((call) => call.name === EMPLOYEE_POST);
    assert.equal(create.body.externalSystemId, type.recordId);
    const writes = workdayFieldCalls(cr);
    assert.equal(writes.length, 1);
    assert.equal(writes[0].method, "PUT");
    assert.equal(JSON.stringify(writes[0].body).includes("1234567"), true);
  });

  test(`[B2][T2][12/04] ${type.name}: a workday_id outside the format is not rejected: the create is sent without it, 148668 is not written, and no CentralReach call, log or status holds the value`, async () => {
    for (const value of ["WD00000000000ZQ123", "3000001", "123456"]) {
      const { cr } = setup();
      const record = type.unlinked({ workday_id: value });
      const logs = [];
      const result = await run(type, record, { logs });
      assert.equal(result.status, "success", value);
      assert.equal(cr.count(EMPLOYEE_POST), 1, value);
      assert.deepEqual(workdayFieldCalls(cr), [], value);
      assert.equal(JSON.stringify(cr.calls).includes(value), false, `${value} never reaches CentralReach`);
      const warned = logs.find((entry) => entry.message === "Employee mapping warnings.");
      assert.equal(warned.meta.warningCodes.includes("workday_id_unexpected_format"), true, value);
      assert.equal(JSON.stringify(logs).includes(value), false, `${value} is never logged`);
      assert.equal(String(record.properties.last_sync_error).includes(value), false, value);
    }
  });

  test(`[B2][T2][12/04] ${type.name}: a create with a blank workday_id sends nothing to 148668 and is success (12/04: no wait for the Workday ID)`, async () => {
    for (const blank of ["", "   "]) {
      const { cr } = setup();
      const record = type.unlinked({ workday_id: blank });
      const result = await run(type, record);
      assert.equal(result.status, "success", JSON.stringify(blank));
      assert.equal(record.properties.last_sync_error, "", JSON.stringify(blank));
      assert.deepEqual(workdayFieldCalls(cr), [], JSON.stringify(blank));
      const create = cr.calls.find((call) => call.name === EMPLOYEE_POST);
      assert.equal(create.body.externalSystemId, type.recordId);
    }
  });

  // A new employee (created from 12/04: CentralReach holds the record ID) and an older one
  // (CentralReach holds its Workday ID, the same as HubSpot's once filled).
  const linkedHolding = (cr, heldId) => {
    const record = type.linked(cr, { workday_id: "" });
    cr.employees.get(type.contactId).externalSystemId = heldId;
    return record;
  };
  const HELD = [
    ["the record ID", type.recordId, "2000009"],
    ["a Workday ID", "1000077", "1000077"]
  ];

  for (const [heldName, heldId, workday] of HELD) {
    test(`[B2][T2][12/04] ${type.name} holding ${heldName}: filling workday_id later is a change: 148668 is written, and the External System ID CentralReach holds is not changed`, async () => {
      const { cr } = setup();
      const record = linkedHolding(cr, heldId);
      await run(type, record);
      assert.deepEqual(workdayFieldCalls(cr), []);

      record.write({ workday_id: workday });
      cr.calls.length = 0;
      const result = await run(type, record);
      assert.equal(result.status, "success");
      assert.notEqual(result.operation, "noop");
      const writes = workdayFieldCalls(cr);
      assert.equal(writes.length, 1);
      assert.equal(writes[0].method, "PUT");
      assert.equal(JSON.stringify(writes[0].body).includes(workday), true);
      for (const put of cr.calls.filter((call) => call.name === EMPLOYEE_PUT)) {
        assert.equal(put.body.externalSystemId, heldId);
      }
      assert.equal(cr.employees.get(type.contactId).externalSystemId, heldId);
    });

    test(`[B2][T2][12/04] ${type.name} holding ${heldName}: a blank workday_id never clears 148668, also after the integration wrote it`, async () => {
      const { cr } = setup();
      const record = linkedHolding(cr, heldId);
      record.write({ workday_id: workday });
      await run(type, record);
      assert.equal(workdayFieldCalls(cr).length, 1);

      record.write({ workday_id: "" });
      cr.calls.length = 0;
      await run(type, record);
      assert.deepEqual(workdayFieldCalls(cr), [], "no PUT and no clear of 148668");
    });
  }

  test(`[B2][T2][12/04] ${type.name}: an update never sends an External System ID when CentralReach holds none, with or without a Workday ID`, async () => {
    for (const workday of ["", "2000009"]) {
      const { cr } = setup();
      const record = type.linked(cr, { workday_id: workday, last_name: "Okonkwo" });
      cr.employees.get(type.contactId).externalSystemId = "";
      await run(type, record);
      const puts = cr.calls.filter((call) => call.name === EMPLOYEE_PUT);
      assert.equal(puts.length > 0, true, workday);
      for (const put of puts) {
        assert.equal(Object.hasOwn(put.body, "externalSystemId"), false, workday);
      }
      assert.equal(cr.employees.get(type.contactId).externalSystemId, "", workday);
    }
  });

  // The record gate comes first (BR4): a record it holds is skipped, whatever its Workday ID.
  test(`[BR4][12/04] ${type.name}: the record gate false is skipped (record_gate), with no HubSpot write and no CentralReach call, whatever the workday_id`, async () => {
    for (const workday of ["123456", "1234567", ""]) {
      const { cr } = setup();
      const record = type.unlinked({ workday_id: workday, [GATE]: "false" });
      const result = await run(type, record, { sync: { recordGateProperty: GATE } });
      assert.equal(result.status, "skipped");
      assert.equal(result.reason, "record_gate");
      assert.deepEqual(record.writes, []);
      assert.deepEqual(cr.calls, []);
    }
  });
}
