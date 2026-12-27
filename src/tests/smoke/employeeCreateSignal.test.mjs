// The create rule (Zeke 12/22; the record gate and the update gate as of 12/15).
//
// A record with no CentralReach ID is created only when
//   - the record gate is true (SYNC_RECORD_GATE_PROPERTY; the sandbox: sandbox_test_field), and
//   - its own create signal is set:
//       Case    it is at Intake Complete, or has been
//       BCBA    ucaba_email_address is a valid @unitedcareaba.com address
//       BT/RBT  checkpoints__hiring holds "1. Cleared to be Assigned" and final_confirmed_start_date_1
//               or _2 is filled
// The old signals (enter_in_central_reach, send_to_onboarding) and the create gate box of 12/11
// (centralreach_creates_only, SYNC_CREATE_GATE_PROPERTY) are read nowhere.
// A record with a CentralReach ID is still gated by the record gate and centralreach_updates_only.
//
// Proves: (a) Case create rule; (b) employee create rule; (c) (d) the signal not set, whatever the old
// signals and boxes hold: no create and no CentralReach call; (e) record gate blank: no create on any
// path; (f) a linked record is gated by centralreach_updates_only; (g) the poller and sweep backup
// create filters.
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
import { caseRequestProperties } from "../../mappings/client/clientProperties.mjs";
import { employeeRequestProperties } from "../../mappings/employees/employeeProperties.mjs";
import { runClientSyncWorkflow } from "../../workflows/clientSyncWorkflow.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import {
  CREATES_BOX,
  BCBA_SIGNAL,
  BT_SIGNAL,
  CASE_SIGNAL,
  clientWorkflowDeps,
  employeeConfig,
  employeeWorkflowDeps,
  hubspotAnswer,
  timeoutError,
  workflowConfig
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
import {
  counters,
  linkedBcba,
  linkedBt,
  linkedCase,
  setup,
  stage3Bcba,
  stage3Bt,
  stage3Case,
  testClock
} from "./stage3WorkerFakes.mjs";

const UPDATES_BOX = "centralreach_updates_only";
const CLIENT_POST = "POST /contacts/client";
const EMPLOYEE_POST = "POST /contacts/employee";
// The sandbox as Azure holds it (record gate + update gate). `createGateProperty` is a left-over
// key: SYNC_CREATE_GATE_PROPERTY may still be set in Azure, and it must change nothing.
const SANDBOX = Object.freeze({
  recordGateProperty: GATE,
  createGateProperty: CREATES_BOX,
  updateGateProperty: UPDATES_BOX
});
// The same without the left-over key, and the sandbox with the record gate alone.
const SANDBOX_SETTINGS = [
  SANDBOX,
  { recordGateProperty: GATE, updateGateProperty: UPDATES_BOX },
  { recordGateProperty: GATE }
];
// Production as the config rules require it today: the update gate, the record gate optional.
const PRODUCTION_NO_RECORD_GATE = Object.freeze({ recordGateProperty: null, updateGateProperty: UPDATES_BOX });
const REACHED = "hs_v2_date_entered_1213733979";
const INTAKE_COMPLETE = "1213733979";
const CLEARED = "1. Cleared to be Assigned";
const NO_DATES = { final_confirmed_start_date_1: "", final_confirmed_start_date_2: "" };
// The signals of before 12/22: they open nothing.
const OLD_SIGNALS = { enter_in_central_reach: "Yes", send_to_onboarding: "true" };
const SIGNALS = { bt_rbt: BT_SIGNAL, bcba: BCBA_SIGNAL };
// Every way the employee's own signal is set, and is not.
const SET = {
  bt_rbt: [
    BT_SIGNAL,
    { ...NO_DATES, checkpoints__hiring: CLEARED, final_confirmed_start_date_2: "2027-01-04" },
    { ...NO_DATES, checkpoints__hiring: `${CLEARED};2. Payroll Docs Completed`, final_confirmed_start_date_1: "2027-01-04" }
  ],
  bcba: [BCBA_SIGNAL, { ucaba_email_address: " Pat@UnitedCareABA.com " }]
};
const NOT_SET = {
  bt_rbt: [
    { ...BT_SIGNAL, ...NO_DATES },
    { ...BT_SIGNAL, final_confirmed_start_date_1: null, final_confirmed_start_date_2: null },
    { ...BT_SIGNAL, checkpoints__hiring: "" },
    { ...BT_SIGNAL, checkpoints__hiring: null },
    { ...BT_SIGNAL, checkpoints__hiring: "2. Payroll Docs Completed" },
    { ...BT_SIGNAL, checkpoints__hiring: "Cleared to be Assigned" }
  ],
  bcba: ["", null, "pat@example.com", "pat@unitedcareaba.com.example", "pat@notunitedcareaba.com", "pat@mail.unitedcareaba.com", "unitedcareaba.com", "@unitedcareaba.com"].map(
    (value) => ({ ucaba_email_address: value })
  )
};
const OLD = "2026-01-01T00:00:00.000Z";

// An unlinked employee of each type (no CentralReach ID in HubSpot or Cosmos).
const UNLINKED = [
  ["bt_rbt", "HS1", (props) => stage3Bt(props)],
  ["bcba", "HS2", (props) => stage3Bcba({ employee_id: "", ...BCBA_SIGNAL, ...props })]
];
const WORKER_SOURCES = ["hubspotWorkflow", "employeePoller", "dailySweep"];

function runEmployee(employeeType, recordId, record, { sync = SANDBOX, source, portalId, attempt, logs } = {}) {
  return runEmployeeSyncWorkflow(
    { recordId, employeeType, source, attempt },
    employeeWorkflowDeps({ record, logs, config: employeeConfig({ sync, portalId }) })
  );
}

function runCase(record, { sync = SANDBOX, source, portalId, attempt, logs } = {}) {
  return runClientSyncWorkflow(
    { dealId: "deal-1", source, attempt },
    clientWorkflowDeps({ record, logs, config: workflowConfig({ sync, portalId }) })
  );
}

// The run was skipped for this reason, with no CentralReach call, no HubSpot write, no Cosmos write.
async function assertSkippedUntouched(run, { container, cr, record }, reason, label) {
  const count = counters({ container, cr, record });
  const start = count.mark();
  const result = await run();
  assert.equal(result.status, "skipped", label);
  assert.equal(result.reason, reason, label);
  const done = count.since(start);
  assert.deepEqual(done.crCalls, [], label);
  assert.equal(done.hubspotWrites.length, 0, label);
  assert.equal(done.stateWrites.length, 0, label);
}

// ---------------------------------------------------------------------------------------------
// Where the rule lives
// ---------------------------------------------------------------------------------------------

test("[BR1][12/15] src/ reads no create gate setting, no creates box, no send_to_credentialing and, from 12/22, no enter_in_central_reach and no send_to_onboarding", () => {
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
  // Comments are dropped, so a note that names the retired box or setting is allowed.
  const codeOf = (text) =>
    text
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .split("\n")
      .filter((line) => !line.trim().startsWith("//"))
      .join("\n");
  for (const file of files) {
    const relative = path.relative(srcRoot, file);
    const code = codeOf(readFileSync(file, "utf8"));
    // Fix pass 12/15: lib/config.mjs alone holds the two retired names, once each: the box as a
    // refused sandbox record gate name, the setting for the one "ignored" warning. Never a gate.
    const retired = relative === path.join("lib", "config.mjs") ? 1 : 0;
    const allowedCount = { SYNC_CREATE_GATE_PROPERTY: retired, centralreach_creates_only: retired };
    for (const name of [...Object.keys(allowedCount), "createGateProperty", "send_to_credentialing", "enter_in_central_reach", "send_to_onboarding"]) {
      assert.equal(code.split(name).length - 1, allowedCount[name] ?? 0, `${relative} uses ${name}`);
    }
  }
});

test("[BR1][12/22] each object requests its create signal's properties, and none of the old signals", () => {
  const names = {
    bt_rbt: employeeRequestProperties("bt_rbt"),
    bcba: employeeRequestProperties("bcba"),
    case: caseRequestProperties()
  };
  for (const name of ["checkpoints__hiring", "final_confirmed_start_date_1", "final_confirmed_start_date_2"]) {
    assert.equal(names.bt_rbt.includes(name), true, name);
  }
  assert.equal(names.bcba.includes("ucaba_email_address"), true);
  for (const name of ["dealstage", REACHED]) {
    assert.equal(names.case.includes(name), true, name);
  }
  for (const [kind, list] of Object.entries(names)) {
    for (const notRead of [CREATES_BOX, "send_to_credentialing", "send_to_onboarding", "enter_in_central_reach"]) {
      assert.equal(list.includes(notRead), false, `${kind} ${notRead}`);
    }
  }
});

test("[BR1][12/22] employeeCreateSignalIsSet: BCBA a valid United Care email; BT/RBT cleared to be assigned and a final confirmed start date; the old signals never count", () => {
  for (const type of ["bt_rbt", "bcba"]) {
    for (const properties of SET[type]) {
      assert.equal(employeeCreateSignalIsSet(type, properties), true, JSON.stringify(properties));
    }
    for (const properties of NOT_SET[type]) {
      assert.equal(
        employeeCreateSignalIsSet(type, { ...properties, ...OLD_SIGNALS, [CREATES_BOX]: "true" }),
        false,
        JSON.stringify(properties)
      );
    }
    assert.equal(employeeCreateSignalIsSet(type, {}), false);
    assert.equal(employeeCreateSignalIsSet(type, null), false);
  }
  // One type's signal is not the other's, and no type has none.
  assert.equal(employeeCreateSignalIsSet("bcba", BT_SIGNAL), false);
  assert.equal(employeeCreateSignalIsSet("bt_rbt", BCBA_SIGNAL), false);
  assert.equal(employeeCreateSignalIsSet(undefined, { ...BT_SIGNAL, ...BCBA_SIGNAL }), false);
});

// ---------------------------------------------------------------------------------------------
// (b) (c) (d) (e) BCBA and BT/RBT workers
// ---------------------------------------------------------------------------------------------

for (const [employeeType, recordId, makeRecord] of UNLINKED) {
  test(`[BR1][12/15] (b) ${employeeType}: record gate true and the create signal set creates once on every sandbox setting, with the creates box blank, false or ticked`, async () => {
    for (const sync of SANDBOX_SETTINGS) {
      for (const [box, signal] of ["", null, "false", "true"].flatMap((value) => SET[employeeType].map((set) => [value, set]))) {
        const { cr } = setup();
        const record = makeRecord({ [GATE]: "true", ...signal, [CREATES_BOX]: box, [UPDATES_BOX]: "" });
        const result = await runEmployee(employeeType, recordId, record, { sync, source: "hubspotWorkflow" });
        const label = JSON.stringify({ sync, box, signal });
        assert.notEqual(result.status, "skipped", label);
        assert.equal(cr.count(EMPLOYEE_POST), 1, label);
        assert.notEqual(String(record.properties.employee_id || ""), "", label);
      }
    }
  });

  for (const source of ["employeePoller", "dailySweep"]) {
    test(`[BR1][12/15] (b) ${employeeType}, ${source}: a backup create past the waiting time needs the same two things and creates once`, async () => {
      const { cr } = setup();
      const record = makeRecord({ [GATE]: "true", ...SIGNALS[employeeType], [CREATES_BOX]: "", [UPDATES_BOX]: "", hs_lastmodifieddate: OLD });
      const result = await runEmployee(employeeType, recordId, record, { source });
      assert.notEqual(result.status, "skipped");
      assert.equal(cr.count(EMPLOYEE_POST), 1);
    });
  }

  for (const source of WORKER_SOURCES) {
    test(`[BR1][12/15][SAFETY] (c) (d) ${employeeType}, ${source}: the create signal not set is never created, with the record gate true and every old signal and box set: no CentralReach call, no HubSpot write`, async () => {
      for (const sync of SANDBOX_SETTINGS) {
        for (const value of NOT_SET[employeeType]) {
          for (const box of ["true", ""]) {
            const { container, cr } = setup();
            const record = makeRecord({
              [GATE]: "true",
              ...OLD_SIGNALS,
              ...value,
              [CREATES_BOX]: box,
              [UPDATES_BOX]: "true",
              send_to_credentialing: "Yes",
              hs_lastmodifieddate: OLD
            });
            await assertSkippedUntouched(
              () => runEmployee(employeeType, recordId, record, { sync, source }),
              { container, cr, record },
              "entry_not_yes",
              JSON.stringify({ sync, value, box })
            );
          }
        }
      }
    });

    test(`[BR1][BR4][12/15][SAFETY] (e) ${employeeType}, ${source}: record gate blank, false or not true is never created, with the create signal set and both boxes ticked: no CentralReach call, no HubSpot write`, async () => {
      for (const sync of SANDBOX_SETTINGS) {
        for (const gate of ["", null, "false", "no", "Yes"]) {
          const { container, cr } = setup();
          const record = makeRecord({
            [GATE]: gate,
            ...SIGNALS[employeeType],
            [CREATES_BOX]: "true",
            [UPDATES_BOX]: "true",
            hs_lastmodifieddate: OLD
          });
          await assertSkippedUntouched(
            () => runEmployee(employeeType, recordId, record, { sync, source }),
            { container, cr, record },
            "record_gate",
            JSON.stringify({ sync, gate })
          );
        }
      }
    });
  }

  // 12/23: every way HubSpot marks the type Inactive.
  const MARKED_INACTIVE = [
    { entered_in_centralreach: "No- Made Inactive" },
    ...(employeeType === "bcba" ? [{ inactive: "Inactive" }] : [])
  ];
  for (const source of WORKER_SOURCES) {
    test(`[12/23][SAFETY] ${employeeType}, ${source}: marked Inactive in HubSpot and not linked is not created, run after run, with nothing written; once HubSpot says otherwise it is created, Active`, async () => {
      for (const marked of MARKED_INACTIVE) {
        const { container, cr } = setup();
        const record = makeRecord({ [GATE]: "true", [UPDATES_BOX]: "true", hs_lastmodifieddate: OLD, ...marked });
        for (const round of [1, 2]) {
          await assertSkippedUntouched(
            () => runEmployee(employeeType, recordId, record, { source }),
            { container, cr, record },
            "inactive_not_created",
            `${JSON.stringify(marked)} ${round}`
          );
        }
        Object.assign(record.properties, { entered_in_centralreach: "", inactive: "" });
        assert.equal((await runEmployee(employeeType, recordId, record, { source })).operation, "create");
        assert.equal(cr.count(EMPLOYEE_POST), 1);
        assert.equal(cr.calls.some((call) => call.body?.isActive === false), false);
        assert.equal(record.properties.entered_in_centralreach, "Yes");
      }
    });
  }

  test(`[12/23][SAFETY] ${employeeType}: marked Inactive after a create whose answer was lost: it is looked up; found, it is linked and set Inactive; not there, it is not created again`, async () => {
    for (const marked of MARKED_INACTIVE) {
      for (const applied of [true, false]) {
        const { cr } = setup();
        const clock = testClock();
        const record = makeRecord({ [GATE]: "true", [UPDATES_BOX]: "true" });
        const run = () =>
          runEmployeeSyncWorkflow(
            { recordId, employeeType },
            { ...employeeWorkflowDeps({ record, config: employeeConfig({ sync: SANDBOX }) }), now: clock.now }
          );
        cr.fail(EMPLOYEE_POST, timeoutError(), { afterHandling: applied });
        await assert.rejects(run(), (error) => error.code === "CR_CREATE_OUTCOME_UNKNOWN");
        Object.assign(record.properties, marked);
        clock.advanceSeconds(16 * 60);
        const label = JSON.stringify({ marked, applied });
        const first = await run();
        const second = await run();
        assert.equal(cr.count(EMPLOYEE_POST), 1, label);
        if (applied) {
          assert.equal(first.status, "success", label);
          assert.notEqual(record.properties.employee_id, "", label);
          assert.equal(cr.calls.filter((call) => Object.hasOwn(call.body || {}, "isActive")).at(-1).body.isActive, false, label);
        } else {
          assert.deepEqual([first.reason, second.reason], ["inactive_not_created", "inactive_not_created"], label);
          assert.equal(cr.employees.size, 0, label);
        }
      }
    }
  });

  test(`[BR1][12/22] ${employeeType}: a HubSpot answer without a create signal key is a failed read, with no CentralReach call and no HubSpot write`, async () => {
    const keys =
      employeeType === "bcba"
        ? ["ucaba_email_address"]
        : ["checkpoints__hiring", "final_confirmed_start_date_1", "final_confirmed_start_date_2"];
    for (const key of keys) {
      const { cr } = setup();
      const record = makeRecord({ [GATE]: "true" });
      const reader = async (_id, _type, names) => {
        const answer = hubspotAnswer(record.read(), names);
        delete answer.properties[key];
        return answer;
      };
      await assert.rejects(
        runEmployeeSyncWorkflow(
          { recordId, employeeType },
          {
            ...employeeWorkflowDeps({ record, config: employeeConfig({ sync: SANDBOX }) }),
            getBtRbtRecordById: reader,
            getBcbaRecordById: reader
          }
        ),
        (error) => error.code === "HUBSPOT_READ_FAILED",
        key
      );
      assert.deepEqual(cr.calls, [], key);
      assert.deepEqual(record.writes, [], key);
    }
  });

  test(`[BR1][12/15] ${employeeType}: a HubSpot answer without the centralreach_creates_only key is read as usual (the key is not requested): the employee is created`, async () => {
    const { cr } = setup();
    const record = makeRecord({ [GATE]: "true", [UPDATES_BOX]: "" });
    const requested = [];
    const reader = async (_id, _type, names) => {
      requested.push(...names);
      return hubspotAnswer(record.read(), names);
    };
    const result = await runEmployeeSyncWorkflow(
      { recordId, employeeType, source: "hubspotWorkflow" },
      {
        ...employeeWorkflowDeps({ record, config: employeeConfig({ sync: SANDBOX }) }),
        getBtRbtRecordById: reader,
        getBcbaRecordById: reader
      }
    );
    assert.equal(requested.includes(CREATES_BOX), false);
    assert.equal(requested.includes("send_to_onboarding"), false);
    assert.notEqual(result.status, "skipped");
    assert.equal(cr.count(EMPLOYEE_POST), 1);
  });
}

test("[12/23] BT/RBT with the Inactive signal, and BCBA with BCBA_INACTIVE_SIGNAL_DEACTIVATE false: the signal does not hold back a create; No- Made Inactive does", () => {
  for (const [employeeType, bcbaInactiveSignalDeactivate] of [["bt_rbt", true], ["bcba", false]]) {
    const decide = (properties) =>
      employeeSyncEligibility({
        employeeType,
        properties: { ...SIGNALS[employeeType], ...properties },
        linked: false,
        bcbaInactiveSignalDeactivate
      });
    assert.deepEqual(decide({ inactive: "Inactive" }), { eligible: true, reason: null });
    assert.deepEqual(decide({ entered_in_centralreach: "No- Made Inactive" }), {
      eligible: false,
      reason: "inactive_not_created"
    });
  }
});

// ---------------------------------------------------------------------------------------------
// (a) (e) The Case
// ---------------------------------------------------------------------------------------------

test("[BR1][12/15] (a) Case decision: created only with the record gate true and Intake Complete reached (at it, or the date entered filled); the creates box and the old signals do not count", () => {
  for (const sync of SANDBOX_SETTINGS) {
    const gates = gateProperties(sync);
    const decide = (properties) =>
      caseSyncEligibility({ properties: { dealstage: "1", ...properties }, linked: false, gates });
    const yes = { [GATE]: "true", ...CASE_SIGNAL };
    assert.deepEqual(decide(yes), { eligible: true, reason: null });
    // The webhook can come before HubSpot fills the date; a later stage keeps the date.
    assert.deepEqual(decide({ [GATE]: "true", dealstage: INTAKE_COMPLETE, [REACHED]: "" }), { eligible: true, reason: null });
    assert.deepEqual(decide({ ...yes, dealstage: "1234567890" }), { eligible: true, reason: null });
    assert.deepEqual(decide({ ...yes, [CREATES_BOX]: "false", [UPDATES_BOX]: "false" }), { eligible: true, reason: null });
    for (const reached of ["", null, " "]) {
      assert.deepEqual(
        decide({ [GATE]: "true", ...OLD_SIGNALS, [REACHED]: reached, [CREATES_BOX]: "true" }),
        { eligible: false, reason: "entry_not_yes" },
        String(reached)
      );
    }
    for (const gate of ["", null, "false", "no"]) {
      assert.deepEqual(
        decide({ ...yes, [GATE]: gate, [CREATES_BOX]: "true", [UPDATES_BOX]: "true" }),
        { eligible: false, reason: "record_gate", gate: "create" },
        String(gate)
      );
    }
  }
});

test("[BR1][12/15] (a) Case worker: record gate true and Intake Complete reached creates once, with the creates box blank or ticked", async () => {
  for (const sync of SANDBOX_SETTINGS) {
    for (const box of ["", null, "true"]) {
      const { cr } = setup();
      const record = stage3Case({ [GATE]: "true", [CREATES_BOX]: box, [UPDATES_BOX]: "" });
      const result = await runCase(record, { sync, source: "hubspotWorkflow" });
      const label = JSON.stringify({ sync, box });
      assert.notEqual(result.status, "skipped", label);
      assert.equal(cr.count(CLIENT_POST), 1, label);
      assert.notEqual(String(record.properties.client_id_number || ""), "", label);
    }
  }
});

for (const source of ["hubspotWorkflow", "intakePoller", "dailySweep"]) {
  test(`[BR1][BR4][12/15][SAFETY] (a) (e) Case worker, ${source}: Intake Complete not reached, or the record gate not true, is never created whatever the creates box holds: no CentralReach call, no HubSpot write`, async () => {
    for (const sync of SANDBOX_SETTINGS) {
      for (const [properties, reason] of [
        [{ [GATE]: "true", [REACHED]: "" }, "entry_not_yes"],
        [{ [GATE]: "true", ...OLD_SIGNALS, [REACHED]: null }, "entry_not_yes"],
        [{ [GATE]: "", ...CASE_SIGNAL }, "record_gate"],
        [{ [GATE]: null, ...CASE_SIGNAL }, "record_gate"],
        [{ [GATE]: "false", ...CASE_SIGNAL }, "record_gate"]
      ]) {
        const { container, cr } = setup();
        const record = stage3Case({
          ...properties,
          [CREATES_BOX]: "true",
          [UPDATES_BOX]: "true",
          hs_lastmodifieddate: OLD
        });
        await assertSkippedUntouched(
          () => runCase(record, { sync, source }),
          { container, cr, record },
          reason,
          JSON.stringify({ sync, properties })
        );
      }
    }
  });
}

// ---------------------------------------------------------------------------------------------
// (f) A linked record is still gated by centralreach_updates_only
// ---------------------------------------------------------------------------------------------

const LINKED = [
  ["Case", (cr, props) => linkedCase(cr, props), (record, options) => runCase(record, options)],
  ["bt_rbt", (cr, props) => linkedBt(cr, props), (record, options) => runEmployee("bt_rbt", "HS1", record, options)],
  ["bcba", (cr, props) => linkedBcba(cr, props), (record, options) => runEmployee("bcba", "HS2", record, options)]
];

for (const [kind, makeLinked, run] of LINKED) {
  test(`[BR2][BR4][12/15] (f) ${kind}: a linked record updates only with the record gate and centralreach_updates_only true; the create signal and the creates box open nothing and block nothing`, async () => {
    const signals = { ...CASE_SIGNAL, ...(kind === "Case" ? {} : SIGNALS[kind]), [CREATES_BOX]: "true" };
    const noSignals = { [REACHED]: "", checkpoints__hiring: "", ...NO_DATES, ucaba_email_address: "", [CREATES_BOX]: "" };
    for (const sync of [SANDBOX, { recordGateProperty: GATE, updateGateProperty: UPDATES_BOX }]) {
      // The updates box not true: skipped on the update gate, with every create signal set.
      for (const updates of ["", null, "false"]) {
        const { container, cr } = setup();
        const record = makeLinked(cr, { ...signals, [GATE]: "true", [UPDATES_BOX]: updates });
        await assertSkippedUntouched(() => run(record, { sync }), { container, cr, record }, "record_gate", String(updates));
      }
      // The record gate not true: skipped, with the updates box ticked.
      {
        const { container, cr } = setup();
        const record = makeLinked(cr, { ...signals, [GATE]: "", [UPDATES_BOX]: "true" });
        await assertSkippedUntouched(() => run(record, { sync }), { container, cr, record }, "record_gate", "record gate blank");
      }
      // Both true: it goes on, with no create signal at all (Requirement 2), and never creates.
      {
        const { cr } = setup();
        const record = makeLinked(cr, { ...noSignals, [GATE]: "true", [UPDATES_BOX]: "true" });
        const result = await run(record, { sync });
        assert.notEqual(result.status, "skipped");
        assert.equal(cr.count(CLIENT_POST) + cr.count(EMPLOYEE_POST), 0);
      }
    }
  });
}

test("[BR2][BR4][12/15] (f) decision: with the update gate set, a record with a CentralReach ID is a record_gate skip on the update path unless centralreach_updates_only is true", () => {
  const gates = gateProperties(SANDBOX);
  for (const eligibility of [caseSyncEligibility, employeeSyncEligibility]) {
    const decide = (updates) =>
      eligibility({
        properties: { dealstage: "1", [GATE]: "true", [UPDATES_BOX]: updates, [CREATES_BOX]: "true", ...CASE_SIGNAL },
        linked: true,
        hubspotHasCrId: true,
        gates
      });
    assert.deepEqual(decide("true"), { eligible: true, reason: null });
    for (const updates of ["", null, "false", "Yes"]) {
      assert.deepEqual(decide(updates), { eligible: false, reason: "record_gate", gate: "update" }, String(updates));
    }
  }
});

// ---------------------------------------------------------------------------------------------
// (g) The hourly poller and the daily sweep
// ---------------------------------------------------------------------------------------------

const shapeOf = (request) =>
  request.body.filterGroups.map((group) =>
    group.filters.map((filter) => [filter.propertyName, filter.operator, filter.value ?? filter.values])
  );
const sandboxPollerConfig = () => ({ ...pollerConfig(), sync: { ...SANDBOX } });

test("[BR1][12/15] (g) the hourly backup create search bodies: record gate true, the create signal, an empty CentralReach ID and the waited clock; no creates box", async () => {
  for (const config of [pollerConfig(), sandboxPollerConfig()]) {
    const poller = setupPoller({ now: "2026-12-02T06:00:00.000Z", config });
    await poller.run();
    const backup = (type) => poller.hubspot.backupCreateRequests.filter((request) => request.objectTypeId === type);
    const gate = [GATE, "EQ", "true"];
    const stage = ["dealstage", "NOT_IN", ["1383894301", "1383894303", "1383894302", "1332962645"]];
    const between = (clock) => [clock, "BETWEEN", "2026-12-02T04:00:00.000Z"];
    assert.equal(backup(CASE_TYPE).length, 1);
    assert.deepEqual(shapeOf(backup(CASE_TYPE)[0]), [
      [gate, stage, [REACHED, "HAS_PROPERTY", undefined], ["client_id_number", "NOT_HAS_PROPERTY", undefined], between(REACHED)],
      [gate, stage, [REACHED, "HAS_PROPERTY", undefined], ["client_id_number", "NOT_HAS_PROPERTY", undefined], between("hs_lastmodifieddate")]
    ]);
    for (const type of [SANDBOX_BT_TYPE, SANDBOX_BCBA_TYPE]) {
      assert.equal(backup(type).length, 1, type);
      const signals =
        type === SANDBOX_BCBA_TYPE
          ? [[["ucaba_email_address", "HAS_PROPERTY", undefined]]]
          : ["final_confirmed_start_date_1", "final_confirmed_start_date_2"].map((date) => [
              ["checkpoints__hiring", "IN", [CLEARED]],
              [date, "HAS_PROPERTY", undefined]
            ]);
      assert.deepEqual(
        shapeOf(backup(type)[0]),
        signals.map((signal) => [gate, ...signal, ["employee_id", "NOT_HAS_PROPERTY", undefined], between("hs_lastmodifieddate")])
      );
    }
    for (const request of poller.hubspot.backupCreateRequests) {
      assert.equal(JSON.stringify(request.body).includes(CREATES_BOX), false);
      assert.equal(JSON.stringify(request.body).includes(UPDATES_BOX), false);
    }
  }
});

test("[BR1][12/15][SAFETY] (g) the hourly poller and the daily sweep queue an unlinked record as a backup create only with the record gate true, its create signal and no CentralReach ID", async () => {
  const OLD_CHANGE = "2026-11-10T12:00:00.000Z";
  const poller = setupPoller({ now: "2026-11-20T06:00:00.000Z", config: sandboxPollerConfig() });
  const due = poller.minutesAgo(90);
  const add = (type, id, properties) => poller.hubspot.add(type, id, { hs_lastmodifieddate: due, ...properties });
  for (const [type, base] of [[SANDBOX_BT_TYPE, 10], [SANDBOX_BCBA_TYPE, 20]]) {
    const signal = type === SANDBOX_BT_TYPE ? BT_SIGNAL : BCBA_SIGNAL;
    // Queued: record gate true and the create signal, no CentralReach ID.
    add(type, String(base + 1), { [GATE]: "true", ...signal });
    // (d) the old signals and the creates box, without the signal.
    add(type, String(base + 2), { [GATE]: "true", ...OLD_SIGNALS, [CREATES_BOX]: "true", send_to_credentialing: "Yes" });
    // (c) a BT/RBT with half of its signal; a BCBA with its United Care email in `email` only.
    const halves =
      type === SANDBOX_BT_TYPE
        ? [{ checkpoints__hiring: CLEARED }, { final_confirmed_start_date_2: "2027-01-04" }]
        : [{ email: "pat@unitedcareaba.com" }, {}];
    add(type, String(base + 3), { [GATE]: "true", ...halves[0] });
    add(type, String(base + 4), { [GATE]: "true", ...halves[1] });
    // (e) the record gate blank or false.
    add(type, String(base + 5), { ...signal, [CREATES_BOX]: "true", [UPDATES_BOX]: "true" });
    add(type, String(base + 6), { [GATE]: "false", ...signal, [CREATES_BOX]: "true" });
    // Already linked, updates box blank: never a create, and not an update either.
    add(type, String(base + 7), { [GATE]: "true", ...signal, employee_id: "7001" });
  }
  add(CASE_TYPE, "1", { [GATE]: "true", ...CASE_SIGNAL });
  add(CASE_TYPE, "2", { [GATE]: "true", ...OLD_SIGNALS, [CREATES_BOX]: "true" });
  add(CASE_TYPE, "3", { ...CASE_SIGNAL, [CREATES_BOX]: "true" });
  add(CASE_TYPE, "4", { [GATE]: "true", ...CASE_SIGNAL, client_id_number: "5001" });

  await poller.run();
  assert.deepEqual(recordIds(poller.queues.employee).sort(), ["11", "21"]);
  assert.deepEqual(dealIds(poller.queues.client).sort(), ["1"]);

  // The daily sweep, later the same day: the same records and no others.
  poller.setNow("2026-11-20T08:00:00.000Z");
  for (const [type, ids] of [[SANDBOX_BT_TYPE, ["11", "12", "13", "14", "15", "16", "17"]], [SANDBOX_BCBA_TYPE, ["21", "22", "23", "24", "25", "26", "27"]], [CASE_TYPE, ["1", "2", "3", "4"]]]) {
    for (const id of ids) {
      poller.hubspot.set(type, id, { hs_lastmodifieddate: OLD_CHANGE });
    }
  }
  poller.queues.clear();
  await poller.run();
  const swept = (messages) => messages.filter((message) => message.body.source === "dailySweep");
  assert.deepEqual(recordIds(swept(poller.queues.employee)).sort(), ["11", "21"]);
  assert.deepEqual(dealIds(swept(poller.queues.client)).sort(), ["1"]);
  const sweepRequests = poller.hubspot.requests.filter(
    (request) => request.body.sorts[0].propertyName === "hs_object_id" && request.body.filterGroups.length >= 2
  );
  assert.equal(sweepRequests.length, 3);
  for (const request of sweepRequests) {
    const isCase = request.objectTypeId === CASE_TYPE;
    const isBt = request.objectTypeId === SANDBOX_BT_TYPE;
    const backupGroups = shapeOf(request).slice(1);
    assert.equal(backupGroups.length, isBt ? 2 : 1);
    for (const backupGroup of backupGroups) {
    const names = backupGroup.map(([name]) => name);
    assert.deepEqual(backupGroup[0], [GATE, "EQ", "true"]);
    assert.equal(names.includes(isCase ? REACHED : isBt ? "checkpoints__hiring" : "ucaba_email_address"), true);
    assert.deepEqual(
      backupGroup.find(([name]) => name === (isCase ? "client_id_number" : "employee_id")),
      [isCase ? "client_id_number" : "employee_id", "NOT_HAS_PROPERTY", undefined]
    );
    assert.equal(names.includes(CREATES_BOX), false);
    assert.equal(backupGroup.length <= 6, true);
    }
  }
});

test("[BR1][BR4][12/15][SAFETY] (e) (g) with no record gate (production without SYNC_RECORD_GATE_PROPERTY, or the sandbox's none) the poller and the sweep search no backup create at all", async () => {
  for (const sync of [PRODUCTION_NO_RECORD_GATE, { recordGateProperty: null }]) {
    const poller = setupPoller({
      now: "2026-11-20T08:00:00.000Z",
      config: { ...pollerConfig({ recordGateProperty: null }), sync: { ...sync } }
    });
    const old = "2026-11-10T12:00:00.000Z";
    for (const type of [SANDBOX_BT_TYPE, SANDBOX_BCBA_TYPE]) {
      poller.hubspot.add(type, "41", { ...BT_SIGNAL, ...BCBA_SIGNAL, [CREATES_BOX]: "true", hs_lastmodifieddate: old });
      poller.hubspot.add(type, "42", { ...BT_SIGNAL, ...BCBA_SIGNAL, hs_lastmodifieddate: poller.minutesAgo(90) });
    }
    poller.hubspot.add(CASE_TYPE, "43", { ...CASE_SIGNAL, hs_lastmodifieddate: old });
    poller.hubspot.add(CASE_TYPE, "44", { ...CASE_SIGNAL, hs_lastmodifieddate: poller.minutesAgo(90) });

    const summary = await poller.run();

    const label = JSON.stringify(sync);
    assert.equal(summary.errorsCount, 0, label);
    assert.deepEqual(poller.hubspot.backupCreateRequests, [], label);
    for (const request of poller.hubspot.requests) {
      assert.equal(request.body.filterGroups.length, 1, `${label}: linked group only`);
      for (const name of [REACHED, "checkpoints__hiring", "ucaba_email_address"]) {
        assert.equal(JSON.stringify(request.body).includes(name), false, `${label} ${name}`);
      }
    }
    assert.deepEqual(recordIds(poller.queues.employee), [], label);
    assert.deepEqual(dealIds(poller.queues.client), [], label);
  }
});

// ---------------------------------------------------------------------------------------------
// Fix pass 12/15 (review SHOULD-FIX 1 and 3): production without a record gate fails closed.
// Zeke 12/15: "Keep the update gate, and then we will re-review before launching into production".
// Until that review names the production create gate, the production portal with no record gate
// refuses every record with no CentralReach ID in HubSpot: a new record (no create) and a record
// linked only in Cosmos (no update of the linked CentralReach record). The reason is
// create_gate_not_configured, with no CentralReach call, no HubSpot write and no Cosmos write.
// The update path (CentralReach ID in HubSpot) and the sandbox are unchanged.
// These imports are here, not at the top, so no earlier line of this file moves (the test matrix
// cites tests by line).
// ---------------------------------------------------------------------------------------------
import { putState } from "../../lib/cosmosState.mjs";
import { createPathRefused } from "../../lib/syncEligibility.mjs";
import { PRODUCTION_PORTAL, SANDBOX_PORTAL } from "./stage2Fakes.mjs";
import { seedClient, seedEmployee } from "./stage3WorkerFakes.mjs";

const REFUSED = "create_gate_not_configured";
const PRODUCTION_WITH_RECORD_GATE = Object.freeze({ recordGateProperty: GATE, updateGateProperty: UPDATES_BOX });
// Every signal and every box a workflow could set: none of them opens the refused path.
const EVERYTHING_SET = {
  ...OLD_SIGNALS,
  ...CASE_SIGNAL,
  ...BT_SIGNAL,
  ...BCBA_SIGNAL,
  [GATE]: "true",
  [CREATES_BOX]: "true",
  [UPDATES_BOX]: "true"
};
// A first run and a retry (the queue passes the attempt number on a scheduled retry).
const ATTEMPTS = [undefined, 2];

// An unlinked record of each kind, with the sources its worker is run from.
const UNLINKED_KINDS = [
  ["Case", ["hubspotWorkflow", "intakePoller", "dailySweep"], () => stage3Case(EVERYTHING_SET), (record, options) => runCase(record, options), CLIENT_POST],
  ["bt_rbt", WORKER_SOURCES, () => UNLINKED[0][2](EVERYTHING_SET), (record, options) => runEmployee("bt_rbt", "HS1", record, options), EMPLOYEE_POST],
  ["bcba", WORKER_SOURCES, () => UNLINKED[1][2](EVERYTHING_SET), (record, options) => runEmployee("bcba", "HS2", record, options), EMPLOYEE_POST]
];

// A record linked only in Cosmos: HubSpot holds no CentralReach ID, the link record holds one.
const COSMOS_ONLY = [
  ["Case", "sync:client", "deal-1", "2001", (cr) => seedClient(cr, "2001"), () => stage3Case({ ...EVERYTHING_SET, client_id_number: "" }), (record, options) => runCase(record, options)],
  ["bt_rbt", "sync:employee", "bt_rbt:HS1", "5001", (cr) => seedEmployee(cr, "5001", "1000001"), () => stage3Bt({ ...EVERYTHING_SET, employee_id: "" }), (record, options) => runEmployee("bt_rbt", "HS1", record, options)],
  ["bcba", "sync:employee", "bcba:HS2", "5002", (cr) => seedEmployee(cr, "5002", "1000002"), () => stage3Bcba({ ...EVERYTHING_SET, employee_id: "", ...BCBA_SIGNAL }), (record, options) => runEmployee("bcba", "HS2", record, options)]
];

const seedLink = (pk, portalId, key, crContactId) =>
  putState({ pk, id: `${portalId}:${key}`, type: "link", ttlSeconds: -1, data: { crContactId } });

test("[BR4][12/15][SAFETY] createPathRefused: only the production portal with no gate property on the create path", () => {
  const noRecordGate = gateProperties(PRODUCTION_NO_RECORD_GATE);
  const withRecordGate = gateProperties(PRODUCTION_WITH_RECORD_GATE);
  assert.deepEqual(noRecordGate, { create: [], update: [UPDATES_BOX] });
  for (const portalId of [PRODUCTION_PORTAL, ` ${PRODUCTION_PORTAL} `, Number(PRODUCTION_PORTAL)]) {
    assert.equal(createPathRefused({ portalId, gates: noRecordGate }), true, String(portalId));
    assert.equal(createPathRefused({ portalId, gates: gateProperties(null) }), true, String(portalId));
    assert.equal(createPathRefused({ portalId, gates: null }), true, String(portalId));
    assert.equal(createPathRefused({ portalId, gates: withRecordGate }), false, String(portalId));
  }
  // The sandbox is never refused by this rule, with or without a record gate ("none").
  for (const portalId of [SANDBOX_PORTAL, null, undefined, ""]) {
    for (const gates of [noRecordGate, withRecordGate, gateProperties({ recordGateProperty: null }), null]) {
      assert.equal(createPathRefused({ portalId, gates }), false, String(portalId));
    }
  }
  // The decision: the create path is refused before any signal or box is read; the update path
  // (CentralReach ID in HubSpot) is decided as before.
  for (const decideFor of [
    caseSyncEligibility,
    (input) => employeeSyncEligibility({ ...input, employeeType: "bt_rbt" }),
    (input) => employeeSyncEligibility({ ...input, employeeType: "bcba" })
  ]) {
    const base = { properties: { ...EVERYTHING_SET, dealstage: "1" }, gates: noRecordGate, portalId: PRODUCTION_PORTAL };
    assert.deepEqual(decideFor({ ...base, linked: false, hubspotHasCrId: false }), { eligible: false, reason: REFUSED });
    assert.deepEqual(decideFor({ ...base, linked: true, hubspotHasCrId: false }), { eligible: false, reason: REFUSED });
    assert.deepEqual(decideFor({ ...base, linked: true, hubspotHasCrId: true }), { eligible: true, reason: null });
    assert.deepEqual(
      decideFor({ ...base, properties: { ...EVERYTHING_SET, [UPDATES_BOX]: "" }, linked: true, hubspotHasCrId: true }),
      { eligible: false, reason: "record_gate", gate: "update" }
    );
    assert.deepEqual(decideFor({ ...base, portalId: SANDBOX_PORTAL, linked: false, hubspotHasCrId: false }), { eligible: true, reason: null });
  }
});

for (const [kind, sources, makeRecord, run, post] of UNLINKED_KINDS) {
  test(`[BR4][12/15][SAFETY][CUTOVER] ${kind}: production with no record gate refuses the create on every source and on a retry, with every signal and box set: reason create_gate_not_configured in the result and the log, no CentralReach call, no HubSpot write, no Cosmos write`, async () => {
    for (const sync of [PRODUCTION_NO_RECORD_GATE, { recordGateProperty: null }, {}]) {
      for (const source of sources) {
        for (const attempt of ATTEMPTS) {
          const label = `${kind} ${JSON.stringify(sync)} ${source} attempt ${attempt}`;
          const { container, cr } = setup();
          const record = makeRecord();
          const logs = [];
          await assertSkippedUntouched(
            () => run(record, { sync, source, attempt, logs, portalId: PRODUCTION_PORTAL }),
            { container, cr, record },
            REFUSED,
            label
          );
          assert.equal(cr.count(post), 0, label);
          assert.equal(logs.filter((entry) => entry.meta?.reason === REFUSED).length, 1, label);
        }
      }
    }
    // Control: the same record on the webhook is created once where a record gate is configured
    // (production with a record gate, and the sandbox as it is today).
    for (const [portalId, sync] of [[PRODUCTION_PORTAL, PRODUCTION_WITH_RECORD_GATE], [SANDBOX_PORTAL, SANDBOX]]) {
      const { cr } = setup();
      const result = await run(makeRecord(), { sync, source: "hubspotWorkflow", portalId });
      assert.notEqual(result.status, "skipped", `${kind} ${portalId}`);
      assert.equal(cr.count(post), 1, `${kind} ${portalId}`);
    }
  });
}

for (const [kind, pk, key, crContactId, seedContact, makeRecord, run] of COSMOS_ONLY) {
  test(`[BR4][12/15][SAFETY][CUTOVER] ${kind} linked only in Cosmos (no CentralReach ID in HubSpot): production with no record gate refuses the run on every source and on a retry: no CentralReach call, no HubSpot write, no Cosmos write`, async () => {
    for (const source of UNLINKED_KINDS.find(([name]) => name === kind)[1]) {
      for (const attempt of ATTEMPTS) {
        const label = `${kind} ${source} attempt ${attempt}`;
        const { container, cr } = setup();
        seedContact(cr);
        await seedLink(pk, PRODUCTION_PORTAL, key, crContactId);
        const record = makeRecord();
        const logs = [];
        await assertSkippedUntouched(
          () => run(record, { sync: PRODUCTION_NO_RECORD_GATE, source, attempt, logs, portalId: PRODUCTION_PORTAL }),
          { container, cr, record },
          REFUSED,
          label
        );
        assert.equal(logs.filter((entry) => entry.meta?.reason === REFUSED && entry.meta?.linked === true).length, 1, label);
      }
    }
    // Control: the fixture is a Cosmos-only link. Where a record gate is configured the same
    // record goes on to its linked CentralReach record and is never created again (unchanged).
    for (const [portalId, sync] of [[PRODUCTION_PORTAL, PRODUCTION_WITH_RECORD_GATE], [SANDBOX_PORTAL, SANDBOX]]) {
      const { cr } = setup();
      seedContact(cr);
      await seedLink(pk, portalId, key, crContactId);
      const result = await run(makeRecord(), { sync, source: "hubspotWorkflow", portalId });
      assert.notEqual(result.status, "skipped", `${kind} ${portalId}`);
      assert.equal(cr.count(CLIENT_POST) + cr.count(EMPLOYEE_POST), 0, `${kind} ${portalId}`);
      assert.equal(cr.calls.some((call) => String(call.url).includes(crContactId)), true, `${kind} ${portalId}`);
    }
  });
}

for (const [kind, makeLinked, run] of LINKED) {
  test(`[BR2][BR4][12/15][CUTOVER] ${kind}: production with no record gate leaves the update path as it was: a record with a CentralReach ID in HubSpot updates with centralreach_updates_only true and is a record_gate skip without it`, async () => {
    const options = { sync: PRODUCTION_NO_RECORD_GATE, portalId: PRODUCTION_PORTAL };
    for (const updates of ["", null, "false"]) {
      const { container, cr } = setup();
      const record = makeLinked(cr, { ...EVERYTHING_SET, [UPDATES_BOX]: updates });
      await assertSkippedUntouched(() => run(record, options), { container, cr, record }, "record_gate", `${kind} ${String(updates)}`);
    }
    // The updates box true: it goes on, with no create signal and no other box, and never creates.
    const { cr } = setup();
    const record = makeLinked(cr, { [REACHED]: "", checkpoints__hiring: "", ...NO_DATES, ucaba_email_address: "", [UPDATES_BOX]: "true" });
    const result = await run(record, options);
    assert.notEqual(result.status, "skipped", kind);
    assert.equal(cr.calls.length > 0, true, kind);
    assert.equal(cr.count(CLIENT_POST) + cr.count(EMPLOYEE_POST), 0, kind);
  });
}

// Records with no create signal were never created; they still are not, and the reason is now the
// refusal (it is decided first).
test("[BR4][12/15][CUTOVER] production with no record gate: an unlinked employee with no create signal is refused too, whatever the boxes hold", async () => {
  for (const [employeeType, recordId, makeRecord] of UNLINKED) {
    for (const value of NOT_SET[employeeType]) {
      const { container, cr } = setup();
      const record = makeRecord({ ...OLD_SIGNALS, ...value, [CREATES_BOX]: "true", [UPDATES_BOX]: "true" });
      await assertSkippedUntouched(
        () => runEmployee(employeeType, recordId, record, { sync: PRODUCTION_NO_RECORD_GATE, portalId: PRODUCTION_PORTAL }),
        { container, cr, record },
        REFUSED,
        `${employeeType} ${JSON.stringify(value)}`
      );
    }
  }
});
