// Q-070 (open with Danny, 12/04): every employee created from 12/04 holds the HubSpot record ID as
// its CentralReach External System ID and keeps it. Rule 5.4 (linkedEmployeeIdentity) no longer
// reports that as temporary: it is success with a filled or a blank workday_id, ticked or not (with
// the tick the worker logs a non-error line; it was the error "checklist still temporary"). 12/04
// Zeke ("remove this from the code."): a blank workday_id is no longer waiting "Waiting for the
// Workday ID", and a create with a blank workday_id is success. The other rows are unchanged.
// 4a: the lookup before a create still finds an employee by the record ID (new employees) and by
// the Workday ID (older employees), so neither is created twice. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import { WORKDAY_ID_MISMATCH } from "../../constants/syncReasons.mjs";
import {
  CHECKLIST_TICKED_WORKDAY_BLANK,
  RECORD_ID_WITH_CHECKLIST_TICKED,
  employeeCreateLookupDecision,
  linkedEmployeeIdentity
} from "../../lib/syncDecisions.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import { employeeWorkflowDeps } from "./stage2Fakes.mjs";
import { seedEmployee, setup, stage3Bt } from "./stage3WorkerFakes.mjs";

const identity = (crExternalSystemId, workdayId, checklistIsTicked) =>
  linkedEmployeeIdentity({ crExternalSystemId, workdayId, recordId: "HS1", checklistIsTicked });

test("[BR10][Q-070][5.4] CentralReach holding the record ID: a filled Workday ID is success with or without the tick", () => {
  assert.deepEqual(identity("HS1", "1000009", true), {
    sendUpdate: true,
    status: "success",
    reason: "",
    note: RECORD_ID_WITH_CHECKLIST_TICKED
  });
  assert.deepEqual(identity("HS1", "1000009", false), { sendUpdate: true, status: "success", reason: "" });
});

test("[BR10][Q-070][5.4][12/04] CentralReach holding the record ID with a blank Workday ID and no tick is success, not waiting", () => {
  assert.deepEqual(identity("HS1", "", false), { sendUpdate: true, status: "success", reason: "" });
  assert.deepEqual(identity("HS1", "   ", false), { sendUpdate: true, status: "success", reason: "" });
});

test("[BR10][Q-070][5.4][12/04] CentralReach holding the record ID with a blank Workday ID and the tick is success with the Q-070 note, not waiting", () => {
  assert.deepEqual(identity("HS1", "", true), {
    sendUpdate: true,
    status: "success",
    reason: "",
    note: RECORD_ID_WITH_CHECKLIST_TICKED
  });
});

test("[BR10][5.4][12/04] a BT/RBT create with a blank Workday ID ends success in HubSpot with no reason, never waiting", async () => {
  const { cr } = setup();
  const record = stage3Bt({ employee_id: "", workday_id: "" });
  const result = await runEmployeeSyncWorkflow(
    { recordId: "HS1", employeeType: "bt_rbt" },
    employeeWorkflowDeps({ record })
  );
  assert.equal(cr.count("POST /contacts/employee"), 1);
  assert.equal(result.status, "success");
  assert.equal(record.properties.last_sync_status, "success");
  assert.equal(record.properties.last_sync_error, "");
});

// 12/04 Zeke ("remove the checklist error"): ticked with a blank Workday ID is success with the
// Q-070 note (it was the error CHECKLIST_BLANK_WORKDAY); the mismatch error is unchanged.
test("[BR10][Q-070][5.4] the rows for older employees: the tick with a blank Workday ID is success (12/04: was the checklist error); the mismatch is still an error", () => {
  assert.deepEqual(identity("1000009", "1000009", true), { sendUpdate: true, status: "success", reason: "" });
  assert.deepEqual(identity("OTHER", "", true), {
    sendUpdate: true,
    status: "success",
    reason: "",
    note: CHECKLIST_TICKED_WORKDAY_BLANK
  });
  assert.deepEqual(identity("OTHER", "1000009", false), {
    sendUpdate: false,
    status: "error",
    reason: WORKDAY_ID_MISMATCH
  });
  assert.deepEqual(identity("", "", false), { sendUpdate: true, status: "success", reason: "" });
});

test("[BR10][Q-070][5.4] a ticked BT/RBT whose CentralReach profile holds the record ID syncs as success and logs a non-error line", async () => {
  const { cr } = setup();
  seedEmployee(cr, "5001", "HS1");
  const record = stage3Bt({ employee_id: "5001", btrbt_in_cr_checklist: "External System ID" });
  const logs = [];
  const result = await runEmployeeSyncWorkflow(
    { recordId: "HS1", employeeType: "bt_rbt" },
    employeeWorkflowDeps({ record, logs })
  );
  assert.equal(result.status, "success");
  assert.equal(record.properties.last_sync_status, "success");
  const line = logs.find((entry) => entry.message.includes("(Q-070)"));
  assert.equal(line.level, "info");
  assert.equal(logs.some((entry) => entry.level === "error"), false);
});

test("[BR10][Q-070][5.4][12/04] a ticked BT/RBT with a blank Workday ID whose CentralReach profile holds a Workday ID syncs as success, sends the update and logs a non-error line", async () => {
  const { cr } = setup();
  // An older employee: CentralReach holds its Workday ID as the External System ID.
  seedEmployee(cr, "5001", "1000077");
  const record = stage3Bt({ employee_id: "5001", workday_id: "", btrbt_in_cr_checklist: "External System ID" });
  const logs = [];
  const result = await runEmployeeSyncWorkflow(
    { recordId: "HS1", employeeType: "bt_rbt" },
    employeeWorkflowDeps({ record, logs })
  );
  assert.equal(result.status, "success");
  assert.equal(record.properties.last_sync_status, "success");
  assert.equal(record.properties.last_sync_error, "");
  assert.equal(cr.count("PUT /contacts/employee/{id}"), 1);
  const line = logs.find((entry) => entry.message.includes("(Q-070)"));
  assert.equal(line.level, "info");
  assert.equal(logs.some((entry) => entry.level === "error"), false);
});

test("[BR3][12/04][4a] the create lookup decision: found by the record ID links; found by the Workday ID waits; found by neither creates", () => {
  const found = (crContactId) => ({ found: true, crContactId });
  const none = { found: false, crContactId: null };
  assert.equal(
    employeeCreateLookupDecision({ byRecordId: found("7001"), byWorkday: none, workdayFilled: true }).outcome,
    "link_own"
  );
  assert.equal(
    employeeCreateLookupDecision({ byRecordId: none, byWorkday: found("7002"), workdayFilled: true }).outcome,
    "found_by_workday"
  );
  assert.equal(
    employeeCreateLookupDecision({ byRecordId: none, byWorkday: none, workdayFilled: true }).outcome,
    "create"
  );
});

test("[BR3][12/04][4a] an unlinked BT/RBT is looked up by its record ID and by its Workday ID before a create: an older employee holding the Workday ID is never created again", async () => {
  const { cr } = setup();
  // An older employee: CentralReach holds its Workday ID as the External System ID.
  seedEmployee(cr, "7070", "1000001");
  const record = stage3Bt({ employee_id: "", workday_id: "1000001" });
  const result = await runEmployeeSyncWorkflow(
    { recordId: "HS1", employeeType: "bt_rbt" },
    employeeWorkflowDeps({ record })
  );
  const lookups = cr.calls.filter((call) => call.name === "GET /contacts/employee/byExternalSystemId");
  assert.deepEqual(
    lookups.map((call) => decodeURIComponent(call.url.split("ExternalSystemId=")[1])),
    ["HS1", "1000001"]
  );
  assert.equal(cr.count("POST /contacts/employee"), 0);
  assert.equal(result.status, "waiting");
});

test("[BR3][12/04][4a] an unlinked BT/RBT whose own create holds its record ID is linked, never created again", async () => {
  const { cr } = setup();
  seedEmployee(cr, "7071", "HS1");
  const record = stage3Bt({ employee_id: "", workday_id: "1000001" });
  await runEmployeeSyncWorkflow({ recordId: "HS1", employeeType: "bt_rbt" }, employeeWorkflowDeps({ record }));
  assert.equal(cr.count("POST /contacts/employee"), 0);
  assert.equal(record.properties.employee_id, "7071");
});
