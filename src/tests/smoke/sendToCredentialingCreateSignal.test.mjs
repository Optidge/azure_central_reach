// 12/04 Zeke (Q-068, D-2026-12-04-17): a BCBA or BT/RBT is created in CentralReach when
// send_to_credentialing is Yes, instead of entered_in_centralreach. The Case is unchanged. The
// three gates (record gate, creates box, updates box) stop the new create path exactly as before.
// No test calls a live service.
import test from "node:test";
import assert from "node:assert/strict";
import {
  EMPLOYEE_ENTRY_PROPERTY,
  EMPLOYEE_ENTRY_YES_VALUE
} from "../../constants/hubspot.mjs";
import { employeeEntryIsYes, employeeSyncEligibility } from "../../lib/syncEligibility.mjs";
import { employeeRequestProperties } from "../../mappings/employees/employeeProperties.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import { employeeWorkflowDeps, hubspotAnswer, workflowConfig } from "./stage2Fakes.mjs";
import { linkedBt, setup, stage3Bcba, stage3Bt } from "./stage3WorkerFakes.mjs";

const GATE = "sandbox_test_field";
const CREATES = "centralreach_creates_only";
const UPDATES = "centralreach_updates_only";
const EMPLOYEE_POST = "POST /contacts/employee";
const GATE_MODES = [
  ["record gate and two path settings", { recordGateProperty: GATE, createGateProperty: CREATES, updateGateProperty: UPDATES }],
  ["record gate only", { recordGateProperty: GATE }],
  ["two path settings only", { recordGateProperty: null, createGateProperty: CREATES, updateGateProperty: UPDATES }]
];

// An unlinked employee of each type that asks for a create with the new signal.
const UNLINKED = [
  ["bt_rbt", "HS1", (props) => stage3Bt(props)],
  ["bcba", "HS2", (props) => stage3Bcba({ employee_id: "", ucaba_email_address: "pat@example.com", ...props })]
];

function run(employeeType, recordId, record, { sync = {}, logs = [] } = {}) {
  return runEmployeeSyncWorkflow(
    { recordId, employeeType },
    employeeWorkflowDeps({ record, logs, config: workflowConfig({ sync }) })
  );
}

test("[BR1][Q-068] the employee create signal is send_to_credentialing, exactly Yes", () => {
  assert.equal(EMPLOYEE_ENTRY_PROPERTY, "send_to_credentialing");
  assert.equal(EMPLOYEE_ENTRY_YES_VALUE, "Yes");
  assert.equal(employeeEntryIsYes("Yes"), true);
  assert.equal(employeeEntryIsYes(" Yes "), true);
  for (const value of ["No", "yes", "YES", "", null, undefined, "Yes - Generic", "true"]) {
    assert.equal(employeeEntryIsYes(value), false, String(value));
  }
});

test("[BR1][Q-068] eligibility reads send_to_credentialing and ignores entered_in_centralreach", () => {
  const unlinked = (properties) => employeeSyncEligibility({ properties, linked: false });
  assert.equal(unlinked({ send_to_credentialing: "Yes", entered_in_centralreach: "No" }).eligible, true);
  assert.deepEqual(unlinked({ send_to_credentialing: "No", entered_in_centralreach: "Yes" }), {
    eligible: false,
    reason: "entry_not_yes"
  });
  // Requirement 2: a linked employee keeps syncing whatever the signal says.
  assert.equal(
    employeeSyncEligibility({ properties: { send_to_credentialing: "No" }, linked: true, hubspotHasCrId: true })
      .eligible,
    true
  );
});

test("[BR1][Q-068] both employee types request send_to_credentialing and no longer request entered_in_centralreach", () => {
  for (const type of ["bt_rbt", "bcba"]) {
    const names = employeeRequestProperties(type);
    assert.equal(names.includes("send_to_credentialing"), true, type);
    assert.equal(names.includes("entered_in_centralreach"), false, type);
  }
});

for (const [employeeType, recordId, makeRecord] of UNLINKED) {
  test(`[BR1][Q-068] ${employeeType}: send_to_credentialing Yes creates once; entered_in_centralreach Yes alone creates nothing`, async () => {
    let { cr } = setup();
    const created = makeRecord({ send_to_credentialing: "Yes", entered_in_centralreach: "No" });
    const result = await run(employeeType, recordId, created);
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.notEqual(String(created.properties.employee_id || ""), "");
    assert.notEqual(result.status, "skipped");

    ({ cr } = setup());
    const notAsked = makeRecord({ send_to_credentialing: "No", entered_in_centralreach: "Yes" });
    const skipped = await run(employeeType, recordId, notAsked);
    assert.equal(skipped.status, "skipped");
    assert.equal(skipped.reason, "entry_not_yes");
    assert.deepEqual(cr.calls, []);
    assert.deepEqual(notAsked.writes, []);
  });

  test(`[BR1][Q-068] ${employeeType}: a HubSpot answer without send_to_credentialing is a failed read, with no CentralReach call and no HubSpot write`, async () => {
    const { cr } = setup();
    const record = makeRecord({});
    const deps = {
      ...employeeWorkflowDeps({ record }),
      getBtRbtRecordById: async (_id, _type, names) => {
        const answer = hubspotAnswer(record.read(), names);
        delete answer.properties.send_to_credentialing;
        return answer;
      }
    };
    deps.getBcbaRecordById = deps.getBtRbtRecordById;
    await assert.rejects(
      runEmployeeSyncWorkflow({ recordId, employeeType }, deps),
      (error) => error.code === "HUBSPOT_READ_FAILED"
    );
    assert.deepEqual(cr.calls, []);
    assert.deepEqual(record.writes, []);
  });

  // SAFETY: the new create signal never lets a record through that a gate stops. Every gate mode,
  // every failing value of each create-path gate: skipped as record_gate on the create path, no
  // CentralReach call, no HubSpot write. With every gate true the create is sent (the path is live).
  for (const [mode, sync] of GATE_MODES) {
    test(`[BR1][BR4][Q-068][SAFETY] ${employeeType}, ${mode}: send_to_credentialing Yes is stopped by every create-path gate that is not true`, async () => {
      const createGates = [sync.recordGateProperty, sync.createGateProperty].filter(Boolean);
      for (const closedGate of createGates) {
        for (const closedValue of ["false", "", null, "yes", "Yes"]) {
          const { cr } = setup();
          const gateValues = Object.fromEntries(createGates.map((name) => [name, "true"]));
          // The updates box is ticked: it must not open the create path.
          const record = makeRecord({
            send_to_credentialing: "Yes",
            ...gateValues,
            [UPDATES]: "true",
            [closedGate]: closedValue
          });
          const logs = [];
          const result = await run(employeeType, recordId, record, { sync, logs });
          const label = JSON.stringify({ closedGate, closedValue });
          assert.equal(result.status, "skipped", label);
          assert.equal(result.reason, "record_gate", label);
          assert.deepEqual(cr.calls, [], label);
          assert.deepEqual(record.writes, [], label);
          const skip = logs.find((entry) => entry.message === "Employee sync skipped by eligibility gate.");
          assert.equal(skip.meta.gate, "create", label);
        }
      }

      const { cr } = setup();
      const open = makeRecord({
        send_to_credentialing: "Yes",
        ...Object.fromEntries(createGates.map((name) => [name, "true"]))
      });
      await run(employeeType, recordId, open, { sync });
      assert.equal(cr.count(EMPLOYEE_POST), 1);
    });
  }
}

test("[BR1][Q-068] a linked BT/RBT with send_to_credentialing No still updates (Requirement 2)", async () => {
  const { cr } = setup();
  const record = linkedBt(cr, { send_to_credentialing: "No", first_name: "Changed" });
  const result = await run("bt_rbt", "HS1", record);
  assert.notEqual(result.status, "skipped");
  assert.equal(cr.count(EMPLOYEE_POST), 0);
  assert.equal(cr.count("GET /contacts/employee/{id}"), 1);
});
