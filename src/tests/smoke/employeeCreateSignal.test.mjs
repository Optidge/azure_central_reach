// 12/11 Zeke: "The code shouldn't be hardcoding the trigger ... I suggest we remove this in the
// code." Danny 12/11: the BCBA and BT/RBT create trigger in the HubSpot workflows is now
// send_to_onboarding = true; the Case create trigger is unchanged.
//
// The code holds no BCBA or BT/RBT trigger property or value. The HubSpot "creates" workflow
// enrols on the trigger and ticks the create gate box (SYNC_CREATE_GATE_PROPERTY,
// centralreach_creates_only); the worker, the hourly poller and the daily sweep rely on that box
// alone. No create gate configured means no employee create at all (fail closed).
//
// Proves: (i) no workflow signal, no create (webhook, poller, sweep); (ii) with the signal, a
// create whatever send_to_credentialing / send_to_onboarding hold; (iii) the Case create rule and
// its backup search are unchanged; (iv) existing records with both boxes blank are untouched.
// HubSpot is faked, Cosmos is the in-memory container and CentralReach the fake HTTP adapter.
// No live call.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  caseSyncEligibility,
  employeeCreateSignalIsSet,
  employeeSyncEligibility,
  gateProperties
} from "../../lib/syncEligibility.mjs";
import { employeeRequestProperties } from "../../mappings/employees/employeeProperties.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import {
  CREATES_BOX,
  employeeConfig,
  employeeWorkflowDeps,
  hubspotAnswer
} from "./stage2Fakes.mjs";
import {
  CASE_TYPE,
  GATE,
  SANDBOX_BCBA_TYPE,
  SANDBOX_BT_TYPE,
  dealIds,
  pollerConfig,
  recordIds,
  setupPoller
} from "./stage3PollerFakes.mjs";
import { counters, linkedBt, setup, stage3Bcba, stage3Bt } from "./stage3WorkerFakes.mjs";

const UPDATES_BOX = "centralreach_updates_only";
const EMPLOYEE_POST = "POST /contacts/employee";
const PRODUCTION_LIKE = {
  recordGateProperty: null,
  createGateProperty: CREATES_BOX,
  updateGateProperty: UPDATES_BOX
};
const SANDBOX_THREE = { recordGateProperty: GATE, createGateProperty: CREATES_BOX, updateGateProperty: UPDATES_BOX };
// What the trigger properties may hold; none of them is read by the code.
const TRIGGER_VALUES = [
  {},
  { send_to_onboarding: "true" },
  { send_to_onboarding: "NA" },
  { send_to_onboarding: "" },
  { send_to_credentialing: "Yes" },
  { send_to_credentialing: "No" },
  { send_to_onboarding: "true", send_to_credentialing: "Yes" }
];

// An unlinked employee of each type (no CentralReach ID in HubSpot or Cosmos).
const UNLINKED = [
  ["bt_rbt", "HS1", (props) => stage3Bt(props)],
  ["bcba", "HS2", (props) => stage3Bcba({ employee_id: "", ucaba_email_address: "pat@example.com", ...props })]
];

function run(employeeType, recordId, record, { sync = {}, logs = [], source } = {}) {
  return runEmployeeSyncWorkflow(
    { recordId, employeeType, source },
    employeeWorkflowDeps({ record, logs, config: employeeConfig({ sync }) })
  );
}

// ---------------------------------------------------------------------------------------------
// The code holds no trigger
// ---------------------------------------------------------------------------------------------

test("[BR1][12/11] no BCBA or BT/RBT trigger property or value is named anywhere in src/ outside the tests", () => {
  const srcRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const files = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      const full = path.join(dir, name);
      if (statSync(full).isDirectory()) {
        if (full !== path.join(srcRoot, "tests")) {
          walk(full);
        }
      } else if (full.endsWith(".mjs")) {
        files.push(full);
      }
    }
  };
  walk(srcRoot);
  assert.equal(files.length > 20, true);
  for (const file of files) {
    const text = readFileSync(file, "utf8");
    for (const name of ["send_to_onboarding", "send_to_credentialing", "EMPLOYEE_ENTRY_PROPERTY", "EMPLOYEE_ENTRY_YES_VALUE"]) {
      assert.equal(text.includes(name), false, `${path.relative(srcRoot, file)} names ${name}`);
    }
  }
});

test("[BR1][12/11] neither employee type requests a trigger property; the create box comes from the gate setting", () => {
  for (const type of ["bt_rbt", "bcba"]) {
    const names = employeeRequestProperties(type);
    for (const trigger of ["send_to_onboarding", "send_to_credentialing", "entered_in_centralreach"]) {
      assert.equal(names.includes(trigger), false, `${type} ${trigger}`);
    }
  }
});

test("[BR1][12/11] employeeCreateSignalIsSet: only the configured create box, ticked (true), is the signal", () => {
  assert.equal(employeeCreateSignalIsSet({ [CREATES_BOX]: "true" }, CREATES_BOX), true);
  assert.equal(employeeCreateSignalIsSet({ [CREATES_BOX]: true }, CREATES_BOX), true);
  assert.equal(employeeCreateSignalIsSet({ [CREATES_BOX]: " TRUE " }, CREATES_BOX), true);
  for (const value of ["false", "", null, undefined, "Yes", "yes"]) {
    assert.equal(employeeCreateSignalIsSet({ [CREATES_BOX]: value }, CREATES_BOX), false, String(value));
  }
  // No create gate configured: never a signal, whatever the record holds.
  for (const configured of [null, undefined, ""]) {
    assert.equal(
      employeeCreateSignalIsSet(
        { [CREATES_BOX]: "true", send_to_onboarding: "true", send_to_credentialing: "Yes" },
        configured
      ),
      false
    );
  }
});

// ---------------------------------------------------------------------------------------------
// (i) No workflow signal → no create
// ---------------------------------------------------------------------------------------------

for (const [employeeType, recordId, makeRecord] of UNLINKED) {
  for (const source of ["hubspotWorkflow", "employeePoller", "dailySweep"]) {
    test(`[BR1][BR4][12/11][SAFETY] ${employeeType}, ${source}: an unlinked employee whose create box no workflow ticked is never created, whatever its trigger says`, async () => {
      for (const sync of [SANDBOX_THREE, PRODUCTION_LIKE]) {
        for (const trigger of TRIGGER_VALUES) {
          for (const box of ["", null, "false"]) {
            const { container, cr } = setup();
            const record = makeRecord({
              ...trigger,
              [GATE]: "true",
              [CREATES_BOX]: box,
              [UPDATES_BOX]: "true",
              hs_lastmodifieddate: "2026-01-01T00:00:00.000Z"
            });
            const count = counters({ container, cr, record });
            const start = count.mark();
            const result = await run(employeeType, recordId, record, { sync, source });
            const label = JSON.stringify({ sync, trigger, box });
            assert.equal(result.status, "skipped", label);
            assert.equal(result.reason, "record_gate", label);
            const done = count.since(start);
            assert.deepEqual(done.crCalls, [], label);
            assert.equal(done.hubspotWrites.length, 0, label);
            assert.equal(done.stateWrites.length, 0, label);
          }
        }
      }
    });
  }

  test(`[BR1][12/11][SAFETY] ${employeeType}: with no create gate configured (sandbox record gate only, or none) no unlinked employee is created, even with the box and the triggers set`, async () => {
    for (const sync of [{ recordGateProperty: GATE }, { recordGateProperty: null }]) {
      const { cr } = setup();
      const record = makeRecord({
        [GATE]: "true",
        [CREATES_BOX]: "true",
        send_to_onboarding: "true",
        send_to_credentialing: "Yes"
      });
      const result = await runEmployeeSyncWorkflow(
        { recordId, employeeType, source: "hubspotWorkflow" },
        employeeWorkflowDeps({ record, config: employeeConfig({ sync: { ...sync, createGateProperty: null } }) })
      );
      assert.equal(result.status, "skipped", JSON.stringify(sync));
      assert.equal(result.reason, "entry_not_yes", JSON.stringify(sync));
      assert.deepEqual(cr.calls, []);
      assert.deepEqual(record.writes, []);
    }
  });

  test(`[BR1][12/11] ${employeeType}: a HubSpot answer without the create box key is a failed read, with no CentralReach call and no HubSpot write`, async () => {
    const { cr } = setup();
    const record = makeRecord({});
    const reader = async (_id, _type, names) => {
      const answer = hubspotAnswer(record.read(), names);
      delete answer.properties[CREATES_BOX];
      return answer;
    };
    await assert.rejects(
      runEmployeeSyncWorkflow(
        { recordId, employeeType },
        { ...employeeWorkflowDeps({ record }), getBtRbtRecordById: reader, getBcbaRecordById: reader }
      ),
      (error) => error.code === "HUBSPOT_READ_FAILED"
    );
    assert.deepEqual(cr.calls, []);
    assert.deepEqual(record.writes, []);
  });
}

test("[BR1][12/11][SAFETY] the hourly poller and the daily sweep never queue an unlinked employee without the ticked create box; with no create gate configured they search no employee backup create at all", async () => {
  const OLD = "2026-11-10T12:00:00.000Z";
  // Create gate configured: only the ticked ones are queued (backup create, after the wait).
  let poller = setupPoller({ now: "2026-11-20T06:00:00.000Z", config: pollerConfig({ createGateProperty: CREATES_BOX }) });
  for (const [type, base] of [[SANDBOX_BT_TYPE, 10], [SANDBOX_BCBA_TYPE, 20]]) {
    poller.hubspot.add(type, String(base + 1), { [GATE]: "true", [CREATES_BOX]: "true", hs_lastmodifieddate: poller.minutesAgo(90) });
    poller.hubspot.add(type, String(base + 2), { [GATE]: "true", send_to_onboarding: "true", hs_lastmodifieddate: poller.minutesAgo(90) });
    poller.hubspot.add(type, String(base + 3), { [GATE]: "true", send_to_credentialing: "Yes", hs_lastmodifieddate: poller.minutesAgo(90) });
    poller.hubspot.add(type, String(base + 4), { [GATE]: "true", [CREATES_BOX]: "false", send_to_onboarding: "true", hs_lastmodifieddate: poller.minutesAgo(90) });
  }
  await poller.run();
  assert.deepEqual(recordIds(poller.queues.employee).sort(), ["11", "21"]);

  poller.setNow("2026-11-20T08:00:00.000Z");
  for (const type of [SANDBOX_BT_TYPE, SANDBOX_BCBA_TYPE]) {
    poller.hubspot.set(type, type === SANDBOX_BT_TYPE ? "12" : "22", { hs_lastmodifieddate: OLD });
  }
  poller.queues.clear();
  await poller.run();
  const swept = poller.queues.employee.filter((message) => message.body.source === "dailySweep");
  assert.deepEqual(recordIds(swept).sort(), ["11", "21"]);

  // No create gate configured (record gate only): no employee backup create search and nothing
  // unlinked queued, even with the box and the trigger set.
  poller = setupPoller({ now: "2026-11-20T08:00:00.000Z" });
  for (const type of [SANDBOX_BT_TYPE, SANDBOX_BCBA_TYPE]) {
    poller.hubspot.add(type, "31", { [GATE]: "true", [CREATES_BOX]: "true", send_to_onboarding: "true", hs_lastmodifieddate: OLD });
  }
  await poller.run();
  assert.deepEqual(recordIds(poller.queues.employee), []);
  assert.deepEqual(
    poller.hubspot.backupCreateRequests.map((request) => request.objectTypeId),
    [CASE_TYPE]
  );
  for (const type of [SANDBOX_BT_TYPE, SANDBOX_BCBA_TYPE]) {
    for (const request of poller.hubspot.requestsFor(type)) {
      assert.equal(request.body.filterGroups.length, 1, "linked group only");
    }
  }
});

// ---------------------------------------------------------------------------------------------
// (ii) The workflow signal → a create, whatever the triggers hold
// ---------------------------------------------------------------------------------------------

for (const [employeeType, recordId, makeRecord] of UNLINKED) {
  test(`[BR1][12/11] ${employeeType}: the ticked create box creates once, whatever send_to_onboarding / send_to_credentialing hold`, async () => {
    for (const sync of [SANDBOX_THREE, PRODUCTION_LIKE]) {
      for (const trigger of TRIGGER_VALUES) {
        const { cr } = setup();
        const record = makeRecord({ ...trigger, [GATE]: "true", [CREATES_BOX]: "true", [UPDATES_BOX]: "" });
        const result = await run(employeeType, recordId, record, { sync, source: "hubspotWorkflow" });
        const label = JSON.stringify({ sync, trigger });
        assert.notEqual(result.status, "skipped", label);
        assert.equal(cr.count(EMPLOYEE_POST), 1, label);
        assert.notEqual(String(record.properties.employee_id || ""), "", label);
      }
    }
  });
}

test("[BR2][12/11] a linked BT/RBT keeps updating with both trigger properties and the create box blank (Requirement 2)", async () => {
  const { cr } = setup();
  const record = linkedBt(cr, { [CREATES_BOX]: "", send_to_onboarding: "", send_to_credentialing: "", first_name: "Changed" });
  const result = await run("bt_rbt", "HS1", record);
  assert.notEqual(result.status, "skipped");
  assert.equal(cr.count(EMPLOYEE_POST), 0);
  assert.equal(cr.count("GET /contacts/employee/{id}"), 1);
});

// ---------------------------------------------------------------------------------------------
// (iii) The Case is unchanged
// ---------------------------------------------------------------------------------------------

test("[BR1][12/11] the Case create rule is unchanged: Entered in CentralReach contains Yes; the creates box alone does not create a Case", () => {
  const gates = gateProperties(PRODUCTION_LIKE);
  const decide = (properties) =>
    caseSyncEligibility({ properties: { dealstage: "1", [CREATES_BOX]: "true", ...properties }, linked: false, gates });
  assert.deepEqual(decide({ enter_in_central_reach: "Yes" }), { eligible: true, reason: null });
  assert.deepEqual(decide({ enter_in_central_reach: "Insurance Card(s);Yes" }), { eligible: true, reason: null });
  assert.deepEqual(decide({ enter_in_central_reach: "" }), { eligible: false, reason: "entry_not_yes" });
  assert.deepEqual(decide({ enter_in_central_reach: "No" }), { eligible: false, reason: "entry_not_yes" });
  // The employee rule does not leak into the Case: the box alone is not enough.
  assert.deepEqual(
    caseSyncEligibility({ properties: { dealstage: "1", [CREATES_BOX]: "true" }, linked: false, gates, createGateProperty: CREATES_BOX }),
    { eligible: false, reason: "entry_not_yes" }
  );
});

test("[BR1][12/11] the Case backup create search body is the same as before the change (no filter dropped or added)", async () => {
  for (const [config, gateFilters] of [
    [pollerConfig(), [[GATE, "EQ", "true"]]],
    [pollerConfig({ createGateProperty: CREATES_BOX }), [[GATE, "EQ", "true"], [CREATES_BOX, "EQ", "true"]]]
  ]) {
    const poller = setupPoller({ now: "2026-12-02T06:00:00.000Z", config });
    await poller.run();
    const [caseBackup] = poller.hubspot.backupCreateRequests.filter((request) => request.objectTypeId === CASE_TYPE);
    const shape = caseBackup.body.filterGroups.map((group) =>
      group.filters.map((filter) => [filter.propertyName, filter.operator, filter.value ?? filter.values])
    );
    const stage = ["dealstage", "NOT_IN", ["1383894301", "1383894303", "1383894302", "1332962645"]];
    const between = (clock) => [clock, "BETWEEN", "2026-12-02T04:00:00.000Z"];
    assert.deepEqual(shape, [
      [...gateFilters, stage, ["enter_in_central_reach", "CONTAINS_TOKEN", "Yes"], ["client_id_number", "NOT_HAS_PROPERTY", undefined], between("entered_in_centralreach_at")],
      [...gateFilters, stage, ["enter_in_central_reach", "CONTAINS_TOKEN", "Yes"], ["client_id_number", "NOT_HAS_PROPERTY", undefined], between("hs_lastmodifieddate")]
    ]);
  }
});

// ---------------------------------------------------------------------------------------------
// (iv) Existing records (both boxes blank) are untouched at cutover
// ---------------------------------------------------------------------------------------------

test("[BR4][12/11][SAFETY] an existing BCBA or BT/RBT with both boxes blank is neither created nor updated, linked or not, whatever its triggers (production settings)", async () => {
  for (const [employeeType, recordId, makeRecord] of UNLINKED) {
    for (const linked of [false, true]) {
      for (const trigger of TRIGGER_VALUES) {
        const { container, cr } = setup();
        const record = linked
          ? makeRecord({ ...trigger, employee_id: "5009", [CREATES_BOX]: "", [UPDATES_BOX]: "" })
          : makeRecord({ ...trigger, [CREATES_BOX]: "", [UPDATES_BOX]: "" });
        const count = counters({ container, cr, record });
        const start = count.mark();
        const result = await run(employeeType, recordId, record, { sync: PRODUCTION_LIKE });
        const label = JSON.stringify({ employeeType, linked, trigger });
        assert.equal(result.status, "skipped", label);
        assert.equal(result.reason, "record_gate", label);
        const done = count.since(start);
        assert.deepEqual(done.crCalls, [], label);
        assert.equal(done.hubspotWrites.length, 0, label);
        assert.equal(done.stateWrites.length, 0, label);
      }
    }
  }

  // Neither the poll nor the sweep queues them.
  const poller = setupPoller({
    now: "2026-11-20T08:00:00.000Z",
    config: { ...pollerConfig({ recordGateProperty: null }), sync: { ...PRODUCTION_LIKE } }
  });
  for (const type of [SANDBOX_BT_TYPE, SANDBOX_BCBA_TYPE]) {
    poller.hubspot.add(type, "41", { send_to_onboarding: "true", hs_lastmodifieddate: "2026-11-10T12:00:00.000Z" });
    poller.hubspot.add(type, "42", { employee_id: "5010", send_to_onboarding: "true", hs_lastmodifieddate: "2026-11-10T12:00:00.000Z" });
  }
  poller.hubspot.add(CASE_TYPE, "43", { enter_in_central_reach: "Yes", hs_lastmodifieddate: "2026-11-10T12:00:00.000Z" });
  await poller.run();
  assert.deepEqual(recordIds(poller.queues.employee), []);
  assert.deepEqual(dealIds(poller.queues.client), []);
});
