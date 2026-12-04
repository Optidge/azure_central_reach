// Q-018 (12/02 Zeke "Accept", final): a tick of "External System ID (Workday)" on an existing
// BT/RBT (`btrbt_in_cr_checklist` option "External System ID") is an ordinary update. When every
// mapped value already matches what CentralReach holds, nothing is sent to CentralReach: no core
// PUT, no metadata write, no label post, and the External System ID is left as it is.
// The fake CentralReach employee holds every core field (seedStoredEmployee, filled with the
// mapper's own output), so the "core PUT skipped" path is really exercised; stage3NoOp's created
// employee holds no core fields, so its tick test sends a PUT.
// Only HubSpot is faked. The mapper, the worker, cosmosState.mjs (in-memory container) and
// centralReachClient.mjs (fake HTTP adapter) are real. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import { buildEmployeePayload } from "../../mappings/employees/buildEmployeePayload.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import { workflowConfig } from "./stage2Fakes.mjs";
import {
  EMPLOYEE_GET,
  counters,
  countingEmployeeDeps,
  seedStoredEmployee,
  setup,
  stage3Bt
} from "./stage3WorkerFakes.mjs";

const CONTACT_ID = "5001";
const WORKDAY_ID = "1000001";

function runBt(record) {
  return runEmployeeSyncWorkflow(
    { recordId: "HS1", employeeType: "bt_rbt", source: "hubspotWorkflow" },
    countingEmployeeDeps({ record }).deps
  );
}

test("[Q-018][3.7] 12/02 Zeke (Q-018): a tick of External System ID (Workday) on an existing BT/RBT whose values all match CentralReach sends nothing to CentralReach and leaves its External System ID untouched", async () => {
  const { container, cr } = setup();
  const record = stage3Bt({
    employee_id: CONTACT_ID,
    workday_id: WORKDAY_ID,
    first_name: "Stored",
    last_name: "Person",
    gender: "female",
    date_of_birth: "1988-04-09",
    email: "stored@example.com",
    street_home: "9 Stored Road",
    home_apt: "Apt 4B",
    location_city: "Albany",
    state_home: "NY",
    postal_code_home: "12207",
    employee_phone: "5185550100",
    location: "New York",
    bt_rbt_type: "BT"
  });
  // CentralReach holds exactly the mapped core values and the Workday ID as its External System ID.
  const { externalSystemId, ...core } = buildEmployeePayload({
    record: record.read(),
    employeeType: "bt_rbt",
    config: workflowConfig()
  }).employeePayload;
  // 12/04: the mapped External System ID is the record ID (create only); an older employee in
  // CentralReach keeps its Workday ID there, and an update sends it back untouched.
  assert.equal(externalSystemId, "HS1");
  seedStoredEmployee(cr, CONTACT_ID, WORKDAY_ID, core);

  // The record is in sync before the tick (the first run may write metadata and labels).
  assert.equal((await runBt(record)).status, "success");
  assert.equal(record.properties.last_sync_status, "success");

  record.properties.btrbt_in_cr_checklist = "External System ID";
  const count = counters({ container, cr, record });
  const start = count.mark();
  const result = await runBt(record);
  const done = count.since(start);

  // A real update run (the tick changes the compared state), not the "nothing changed" noop.
  assert.equal(result.status, "success");
  assert.notEqual(result.operation, "noop");
  assert.equal(record.properties.last_sync_status, "success");
  // Zero CentralReach writes: no core PUT, no metadata PUT or DELETE, no label POST.
  assert.deepEqual(
    done.crWrites.map((call) => call.name),
    []
  );
  // The run still reads CentralReach (the ID check).
  assert.equal(done.crCalls.some((call) => call.name === EMPLOYEE_GET), true);
  assert.equal(cr.employees.get(CONTACT_ID).externalSystemId, WORKDAY_ID);
});
