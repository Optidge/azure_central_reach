// Item 24 (build package 2026-11-23, D18) and Zeke 2026-12-15: the gates of the two paths. HubSpot
// CR ID blank → the create path: the record gate (when set) and the object's create signal (Case
// Intake Complete reached; BCBA a United Care email; BT/RBT cleared and a start date). CR ID filled →
// the update path: the record gate (when set) and the update gate box. The create gate box of
// 12/11 (centralreach_creates_only, SYNC_CREATE_GATE_PROPERTY) is not read any more.
// Requirement BR4. No test calls a live service.
import test from "node:test";
import assert from "node:assert/strict";
import { putState } from "../../lib/cosmosState.mjs";
import { MAX_RETRIES } from "../../lib/retry.mjs";
import { SYNC_RUN_SUMMARY_MESSAGE } from "../../lib/syncRunSummary.mjs";
import { processClientQueue } from "../../functions/processClientQueue.mjs";
import { processEmployeeQueue } from "../../functions/processEmployeeQueue.mjs";
import {
  caseSyncEligibility,
  employeeSyncEligibility,
  gateProperties
} from "../../lib/syncEligibility.mjs";
import { runClientSyncWorkflow } from "../../workflows/clientSyncWorkflow.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import { CONTACT_FAN_OUT_SOURCE } from "../../workflows/contactFanOutWorkflow.mjs";
import {
  BCBA_SIGNAL,
  BT_SIGNAL,
  SANDBOX_PORTAL,
  clientWorkflowDeps,
  employeeWorkflowDeps,
  hubspotAnswer,
  workflowConfig
} from "./stage2Fakes.mjs";
import {
  BT_LINK,
  CASE_LINK,
  linkedCase,
  seedClient,
  seedEmployee,
  setup,
  stage3Bt,
  stage3Case
} from "./stage3WorkerFakes.mjs";
import {
  CASE_TYPE,
  GATE,
  SANDBOX_BCBA_TYPE,
  SANDBOX_BT_TYPE,
  dealIds,
  filtersOf,
  pollerConfig,
  recordIds,
  setupPoller
} from "./stage3PollerFakes.mjs";


// The create gate box of 12/11. Not read any more (12/15); the tests set it to show that.
const CREATES = "centralreach_creates_only";
const UPDATES = "centralreach_updates_only";
const REACHED = "hs_v2_date_entered_1213733979";
// Production's settings today: the update gate, no record gate. `createGateProperty` is a
// left-over key (SYNC_CREATE_GATE_PROPERTY may still be set in Azure); it must change nothing.
const UPDATE_GATE_ONLY = Object.freeze({
  recordGateProperty: null,
  createGateProperty: CREATES,
  updateGateProperty: UPDATES
});
// The sandbox's settings: the record gate next to the update gate.
const COMBINED = Object.freeze({ ...UPDATE_GATE_ONLY, recordGateProperty: GATE });
const BOX_VALUES = ["true", "false", null];
const BT = "bt_rbt";
const CLIENT_POST = "POST /contacts/client";
const EMPLOYEE_POST = "POST /contacts/employee";

const caseConfig = () => workflowConfig({ sync: UPDATE_GATE_ONLY });
const combinedConfig = { getConfig: () => workflowConfig({ sync: COMBINED }) };

function runCase(record, input = {}, overrides = {}) {
  return runClientSyncWorkflow(
    { dealId: "deal-1", ...input },
    { ...clientWorkflowDeps({ record, config: caseConfig() }), ...overrides }
  );
}

function runBt(record, input = {}, overrides = {}) {
  return runEmployeeSyncWorkflow(
    { recordId: "HS1", employeeType: BT, ...input },
    { ...employeeWorkflowDeps({ record, config: caseConfig() }), ...overrides }
  );
}

// ---------------------------------------------------------------------------------------------
// The decision
// ---------------------------------------------------------------------------------------------

test("[BR4][3.12][12/15] gateProperties: the record gate, when set, is on both paths; the update gate adds its property to the update path; the create path has no property of its own and createGateProperty is not read", () => {
  assert.deepEqual(gateProperties({ recordGateProperty: GATE }), { create: [GATE], update: [GATE] });
  assert.deepEqual(gateProperties({ recordGateProperty: null }), { create: [], update: [] });
  assert.deepEqual(gateProperties(null), { create: [], update: [] });
  assert.deepEqual(gateProperties(UPDATE_GATE_ONLY), { create: [], update: [UPDATES] });
  assert.deepEqual(gateProperties(COMBINED), { create: [GATE], update: [GATE, UPDATES] });
  assert.deepEqual(
    gateProperties({ recordGateProperty: GATE, updateGateProperty: UPDATES }),
    gateProperties(COMBINED)
  );
  assert.deepEqual(
    gateProperties({ recordGateProperty: GATE, createGateProperty: CREATES }),
    { create: [GATE], update: [GATE] }
  );
});

// Each object's create signal, set and not set.
const KINDS = [
  ["Case", caseSyncEligibility, { hs_v2_date_entered_1213733979: "2026-01-01T00:00:00.000Z", dealstage: "1" }, { hs_v2_date_entered_1213733979: "", dealstage: "1" }],
  ["BT/RBT", (input) => employeeSyncEligibility({ ...input, employeeType: BT }), BT_SIGNAL, { ...BT_SIGNAL, checkpoints__hiring: "" }],
  ["BCBA", (input) => employeeSyncEligibility({ ...input, employeeType: "bcba" }), BCBA_SIGNAL, { ucaba_email_address: "" }]
];

for (const [kind, eligibility, withSignal, withoutSignal] of KINDS) {
  test(`[BR4][3.12][12/15] ${kind}, the update gate only: CR ID filled is allowed only with the updates box; CR ID blank is decided by the create signal alone, whatever the two boxes hold`, () => {
    for (const hubspotHasCrId of [false, true]) {
      for (const creates of BOX_VALUES) {
        for (const updates of BOX_VALUES) {
          for (const [entry, hasSignal] of [[withSignal, true], [withoutSignal, false]]) {
            const decision = eligibility({
              properties: { ...entry, [CREATES]: creates, [UPDATES]: updates },
              linked: hubspotHasCrId,
              hubspotHasCrId,
              gates: gateProperties(UPDATE_GATE_ONLY)
            });
            const label = JSON.stringify({ hubspotHasCrId, creates, updates, hasSignal });
            if (hubspotHasCrId) {
              assert.deepEqual(
                decision,
                updates === "true"
                  ? { eligible: true, reason: null }
                  : { eligible: false, reason: "record_gate", gate: "update" },
                label
              );
            } else {
              assert.deepEqual(
                decision,
                hasSignal ? { eligible: true, reason: null } : { eligible: false, reason: "entry_not_yes" },
                label
              );
            }
          }
        }
      }
    }
  });
}

// Zeke 2026-11-25 and 12/15: a record needs every gate of its own path. Any record gate value but
// true (blank, false, "no") skips. Three modes in one matrix: the record gate with the update gate
// (the sandbox), the record gate alone, and the update gate alone (production today). The creates
// box is varied in every mode and never changes the answer.
const RECORD_GATE_VALUES = ["true", "false", "no", "yes", "Yes", "", null];
const GATE_MODES = [
  ["record gate and the update gate", COMBINED],
  ["record gate only", { recordGateProperty: GATE }],
  ["the update gate only", UPDATE_GATE_ONLY]
];

function gatesPassFor(sync, { hubspotHasCrId, record, updates }) {
  const recordOk = !sync.recordGateProperty || record === "true";
  const updateOk = !hubspotHasCrId || !sync.updateGateProperty || updates === "true";
  return recordOk && updateOk;
}

for (const [kind, eligibility, withSignal, withoutSignal] of KINDS) {
  for (const [mode, sync] of GATE_MODES) {
    test(`[BR4][3.12][12/15] ${kind}, ${mode}: eligible only when every gate of the record's path is true and, on the create path, the create signal is set; a gate skip names the path; the creates box is never read`, () => {
      for (const hubspotHasCrId of [false, true]) {
        for (const record of RECORD_GATE_VALUES) {
          for (const creates of BOX_VALUES) {
            for (const updates of BOX_VALUES) {
              for (const [entry, hasSignal] of [[withSignal, true], [withoutSignal, false]]) {
                const decision = eligibility({
                  properties: { ...entry, [GATE]: record, [CREATES]: creates, [UPDATES]: updates },
                  linked: hubspotHasCrId,
                  hubspotHasCrId,
                  gates: gateProperties(sync)
                });
                const label = JSON.stringify({ hubspotHasCrId, record, creates, updates, hasSignal });
                const path = hubspotHasCrId ? "update" : "create";
                if (!gatesPassFor(sync, { hubspotHasCrId, record, updates })) {
                  assert.deepEqual(decision, { eligible: false, reason: "record_gate", gate: path }, label);
                } else if (!hubspotHasCrId && !hasSignal) {
                  assert.deepEqual(decision, { eligible: false, reason: "entry_not_yes" }, label);
                } else {
                  assert.deepEqual(decision, { eligible: true, reason: null }, label);
                }
              }
            }
          }
        }
      }
    });
  }
}

// ---------------------------------------------------------------------------------------------
// The workers
// ---------------------------------------------------------------------------------------------

// A record whose HubSpot CR ID is blank is on the create path even when Cosmos holds its link
// (D18 b). 12/15: that path's gate is the record gate (no creates box).
test("[BR4][3.12][12/15] a Case linked only in Cosmos is on the create path: with the record gate true it goes on and writes the CR ID to HubSpot, updates box blank", async () => {
  const { cr } = setup();
  // Another External System ID, so the lookup by this Case's ID finds nothing: only the Cosmos
  // link can make the run update 2001 rather than create.
  seedClient(cr, "2001", "deal-other");
  await putState({ ...CASE_LINK, type: "link", ttlSeconds: -1, data: { crContactId: "2001" } });
  const record = stage3Case({ [GATE]: "true", [CREATES]: null, [UPDATES]: null });

  const result = await runCase(record, {}, combinedConfig);

  assert.notEqual(result.status, "skipped");
  assert.equal(record.properties.client_id_number, "2001");
  assert.equal(cr.count(CLIENT_POST), 0);
});

test("[BR4][3.12][12/15] a Case linked only in Cosmos with both boxes ticked and the record gate blank is skipped on the create gate, with no CentralReach call", async () => {
  const { cr } = setup();
  seedClient(cr, "2001");
  await putState({ ...CASE_LINK, type: "link", ttlSeconds: -1, data: { crContactId: "2001" } });
  const record = stage3Case({ [GATE]: null, [CREATES]: "true", [UPDATES]: "true" });
  const logs = [];

  const result = await runCase(record, {}, {
    ...combinedConfig,
    safeLog: (level, message, meta) => logs.push({ message, meta })
  });

  assert.equal(result.status, "skipped");
  assert.equal(result.reason, "record_gate");
  assert.deepEqual(cr.calls, []);
  assert.deepEqual(record.writes, []);
  const skip = logs.find((entry) => entry.message === "Client sync skipped by eligibility gate.");
  assert.equal(skip.meta.gate, "create");
});

test("[BR4][3.12][12/15] a BT/RBT linked only in Cosmos is on the create path: with the record gate true it goes on and writes the CR ID to HubSpot, updates box blank", async () => {
  const { cr } = setup();
  seedEmployee(cr, "5001", "1000001");
  await putState({ ...BT_LINK, type: "link", ttlSeconds: -1, data: { crContactId: "5001" } });
  const record = stage3Bt({ [GATE]: "true", [CREATES]: null, [UPDATES]: null });

  const result = await runBt(record, {}, combinedConfig);

  assert.notEqual(result.status, "skipped");
  assert.equal(record.properties.employee_id, "5001");
  assert.equal(cr.count(EMPLOYEE_POST), 0);
});

test("[BR4][3.12][12/15] a BT/RBT linked only in Cosmos with both boxes ticked and the record gate blank is skipped on the create gate, with no CentralReach call", async () => {
  const { cr } = setup();
  seedEmployee(cr, "5001", "1000001");
  await putState({ ...BT_LINK, type: "link", ttlSeconds: -1, data: { crContactId: "5001" } });
  const record = stage3Bt({ [GATE]: null, [CREATES]: "true", [UPDATES]: "true" });
  const logs = [];

  const result = await runBt(record, {}, {
    ...combinedConfig,
    safeLog: (level, message, meta) => logs.push({ message, meta })
  });

  assert.equal(result.status, "skipped");
  assert.equal(result.reason, "record_gate");
  assert.deepEqual(cr.calls, []);
  assert.deepEqual(record.writes, []);
  const skip = logs.find((entry) => entry.message === "Employee sync skipped by eligibility gate.");
  assert.equal(skip.meta.gate, "create");
});

// The properties each worker asks HubSpot for, under the given settings.
async function requestedBy(overrides, boxes) {
  setup();
  const caseRequested = [];
  const caseRecord = stage3Case(boxes);
  await runCase(caseRecord, {}, {
    ...overrides,
    getDealById: async (_id, names) => {
      caseRequested.push(...names);
      return hubspotAnswer(caseRecord.read(), names);
    }
  });
  const btRequested = [];
  const btRecord = stage3Bt(boxes);
  await runBt(btRecord, {}, {
    ...overrides,
    getBtRbtRecordById: async (_id, _type, names) => {
      btRequested.push(...names);
      return hubspotAnswer(btRecord.read(), names);
    }
  });
  return { caseRequested, btRequested };
}

test("[BR4][3.12][12/15] with the update gate only, the Case and the BT/RBT workers request the updates box and not the creates box; each requests its create signal", async () => {
  const { caseRequested, btRequested } = await requestedBy({}, { [UPDATES]: null });
  for (const requested of [caseRequested, btRequested]) {
    assert.equal(requested.includes(UPDATES), true);
    assert.equal(requested.includes(CREATES), false);
    assert.equal(requested.includes(GATE), false);
  }
  assert.equal(caseRequested.includes(REACHED), true);
  for (const name of Object.keys(BT_SIGNAL)) {
    assert.equal(btRequested.includes(name), true, name);
  }
});

for (const [kind, makeRecord, run] of [
  ["Case", (cr, props) => (props.linked ? linkedCase(cr, props.boxes) : stage3Case(props.boxes)), runCase],
  [
    BT,
    (cr, props) => stage3Bt({ ...props.boxes, ...(props.linked ? { employee_id: "5001" } : {}) }),
    runBt
  ]
]) {
  test(`[BR4][3.12] a ${kind} answer without the ${UPDATES} key is a failed read on a linked and an unlinked record, with no CentralReach call and no HubSpot write`, async () => {
    for (const linked of [false, true]) {
      const { cr } = setup();
      const record = makeRecord(cr, { linked, boxes: { [CREATES]: "true", [UPDATES]: "true" } });
      const without = (answer) => {
        delete answer.properties[UPDATES];
        return answer;
      };
      const readers =
        kind === "Case"
          ? { getDealById: async (_id, names) => without(hubspotAnswer(record.read(), names)) }
          : {
              getBtRbtRecordById: async (_id, _type, names) =>
                without(hubspotAnswer(record.read(), names))
            };
      const callsBefore = cr.calls.length;
      await assert.rejects(run(record, {}, readers), (error) => error.code === "HUBSPOT_READ_FAILED");
      assert.deepEqual(cr.calls.slice(callsBefore), [], String(linked));
      assert.deepEqual(record.writes, [], String(linked));
    }
  });
}

test("[BR4][3.12][12/15] with the record gate and the update gate, the Case and the BT/RBT workers request both gate properties from HubSpot and not the creates box", async () => {
  const { caseRequested, btRequested } = await requestedBy(combinedConfig, { [GATE]: "true", [UPDATES]: null });
  for (const requested of [caseRequested, btRequested]) {
    for (const name of [GATE, UPDATES]) {
      assert.equal(requested.includes(name), true, name);
    }
    assert.equal(requested.includes(CREATES), false);
  }
});

for (const [kind, makeRecord, run, reader] of [
  [
    "Case",
    (cr, linked, boxes) => (linked ? linkedCase(cr, boxes) : stage3Case(boxes)),
    runCase,
    (read) => ({ getDealById: async (_id, names) => read(names) })
  ],
  [
    BT,
    (cr, linked, boxes) => stage3Bt({ ...boxes, ...(linked ? { employee_id: "5001" } : {}) }),
    runBt,
    (read) => ({ getBtRbtRecordById: async (_id, _type, names) => read(names) })
  ]
]) {
  test(`[BR4][3.12] with the record gate and the update gate, a ${kind} answer without the record gate key is a failed read on a linked and an unlinked record with both boxes ticked: no CentralReach call and no HubSpot write`, async () => {
    for (const linked of [false, true]) {
      const { cr } = setup();
      const record = makeRecord(cr, linked, { [GATE]: "true", [CREATES]: "true", [UPDATES]: "true" });
      const withoutRecordGate = (names) => {
        const answer = hubspotAnswer(record.read(), names);
        delete answer.properties[GATE];
        return answer;
      };
      const callsBefore = cr.calls.length;
      await assert.rejects(
        run(record, {}, { ...combinedConfig, ...reader(withoutRecordGate) }),
        (error) => error.code === "HUBSPOT_READ_FAILED"
      );
      assert.deepEqual(cr.calls.slice(callsBefore), [], String(linked));
      assert.deepEqual(record.writes, [], String(linked));
    }
  });
}

const SOURCES = ["hubspotWorkflow", "intakePoller", "dailySweep", CONTACT_FAN_OUT_SOURCE, "linkedRecheck"];
const ATTEMPTS = [
  { attempt: 0 },
  { attempt: 1 },
  { attempt: MAX_RETRIES, lastAttempt: true }
];

test("[BR4][3.12][12/15] a linked Case with the updates box blank and an unlinked BT/RBT with the record gate false are skipped on every source and attempt, with no CentralReach call and no HubSpot write, whatever the creates box holds", async () => {
  for (const source of SOURCES) {
    for (const attempt of ATTEMPTS) {
      const label = `${source} ${JSON.stringify(attempt)}`;
      // A linked Case (update path): the record gate and the creates box ticked, the updates box blank.
      const caseSide = setup();
      const linkedRecord = linkedCase(caseSide.cr, { [CREATES]: "true", [UPDATES]: null, [GATE]: "true" });
      const caseResult = await runCase(linkedRecord, { source, ...attempt }, combinedConfig);
      assert.equal(caseResult.status, "skipped", label);
      assert.equal(caseResult.reason, "record_gate", label);
      assert.deepEqual(caseSide.cr.calls, [], label);
      assert.deepEqual(linkedRecord.writes, [], label);

      // An unlinked BT/RBT with its create signal (create path): both boxes ticked, the
      // record gate false.
      const btSide = setup();
      const unlinkedRecord = stage3Bt({ [CREATES]: "true", [UPDATES]: "true", [GATE]: "false" });
      const btResult = await runBt(unlinkedRecord, { source, ...attempt }, combinedConfig);
      assert.equal(btResult.status, "skipped", label);
      assert.equal(btResult.reason, "record_gate", label);
      assert.deepEqual(btSide.cr.calls, [], label);
      assert.deepEqual(unlinkedRecord.writes, [], label);
    }
  }
});

test("[BR4][3.12] an updates box that turns false between a run and its retry: the retry is skipped, with no CentralReach call", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, { [UPDATES]: "true" });
  const first = await runCase(record, { source: "hubspotWorkflow", attempt: 0 });
  assert.notEqual(first.status, "skipped");

  record.write({ [UPDATES]: "false" });
  const callsBefore = cr.calls.length;
  const writesBefore = record.writes.length;
  const retry = await runCase(record, { source: "hubspotWorkflow", attempt: 1 });

  assert.equal(retry.status, "skipped");
  assert.equal(retry.reason, "record_gate");
  assert.equal(cr.calls.length, callsBefore);
  assert.equal(record.writes.length, writesBefore);
});

test("[BR4][3.12] hand-off: after a create, a retry with the CR ID in HubSpot and the updates box blank is skipped with no second create; with the updates box ticked it finishes", async () => {
  const { cr } = setup();
  const record = stage3Bt({ [CREATES]: null, [UPDATES]: null });
  const logs = [];
  const logTo = { safeLog: (level, message, meta) => logs.push({ message, meta }) };

  const created = await runBt(record, { source: "hubspotWorkflow", attempt: 0 }, logTo);
  assert.notEqual(created.status, "skipped");
  assert.equal(cr.count(EMPLOYEE_POST), 1);
  const crId = record.properties.employee_id;
  assert.ok(crId);

  const callsBefore = cr.calls.length;
  const retry = await runBt(record, { source: "hubspotWorkflow", attempt: 1 }, logTo);
  assert.equal(retry.status, "skipped");
  assert.equal(retry.reason, "record_gate");
  assert.equal(cr.calls.length, callsBefore);
  const skip = logs.find((entry) => entry.message === "Employee sync skipped by eligibility gate.");
  assert.equal(skip.meta.gate, "update");

  record.write({ [UPDATES]: "true" });
  const finished = await runBt(record, { source: "intakePoller", attempt: 0 });
  assert.notEqual(finished.status, "skipped");
  assert.equal(cr.count(EMPLOYEE_POST), 1);
  assert.equal(record.properties.employee_id, crId);
});

// Gate follow-up note B2 (2026-11-24): a create whose label POST is not confirmed yet. The run
// ends CR_LABEL_POST_UNCONFIRMED (temporary), so HubSpot gets only the CR ID and the link, and
// the queue schedules the retry in 150 s. That retry finds the CR ID, is judged on the update
// gate and, with the updates box blank, is skipped: no CentralReach call, no HubSpot write, the
// status still blank. Once the updates box is ticked, the next run finishes the record with no
// second create and no second label POST. Through the real queue functions; label lag is faked:
// after the POST, CentralReach's label read still shows the old (empty) set.
const LABEL_READ = "GET /contacts/{id}/labels";
const LABEL_POST = "POST /contacts/{id}/labels";
const HAND_OFF_WORKERS = [
  {
    kind: "Case",
    record: (boxes) => stage3Case(boxes),
    crIdProperty: "client_id_number",
    createPost: CLIENT_POST,
    link: CASE_LINK,
    message: { dealId: "deal-1", workflow: "clientSync" },
    pollerSource: "intakePoller",
    processQueue: processClientQueue,
    run: (input, record, logs) =>
      runClientSyncWorkflow(input, {
        ...clientWorkflowDeps({ record, logs, config: caseConfig() }),
        labelReadBackDelayMs: 0
      })
  },
  {
    kind: "BT/RBT",
    record: (boxes) => stage3Bt(boxes),
    crIdProperty: "employee_id",
    createPost: EMPLOYEE_POST,
    link: BT_LINK,
    message: { recordId: "HS1", employeeType: BT, workflow: "employeeSync" },
    pollerSource: "employeePoller",
    processQueue: processEmployeeQueue,
    run: (input, record, logs) =>
      runEmployeeSyncWorkflow(input, {
        ...employeeWorkflowDeps({ record, logs, config: caseConfig() }),
        labelReadBackDelayMs: 0
      })
  }
];

async function throughQueue(worker, record, body) {
  const logs = [];
  const runs = [];
  const scheduled = [];
  await worker.processQueue(
    body,
    { functionName: "b2", invocationId: "inv-b2", triggerMetadata: { messageId: "msg-b2", deliveryCount: 1 } },
    {
      portalId: SANDBOX_PORTAL,
      runWorkflow: async (input) => {
        const result = await worker.run(input, record, logs);
        runs.push({ input, result });
        return result;
      },
      scheduleRetry: async (message) => {
        scheduled.push(message);
      }
    }
  );
  const summary = logs.filter((entry) => entry.message === SYNC_RUN_SUMMARY_MESSAGE).at(-1)?.meta;
  return { runs, scheduled, summary };
}

// The create run, up to the retry it schedules. Returns the retry message.
async function unfinishedCreate(worker, cr, container, record) {
  let labelLag = false;
  cr.onRequest = (name) => {
    if (name === LABEL_POST) {
      labelLag = true;
    }
    if (labelLag && name === LABEL_READ) {
      cr.answer(LABEL_READ, { labels: [] });
    }
  };
  const sentAt = Date.now();
  const body = { ...worker.message, portalId: SANDBOX_PORTAL, source: "hubspotWorkflow" };
  const created = await throughQueue(worker, record, body);
  cr.onRequest = null;

  assert.equal(created.runs.length, 0, "the create run threw a temporary failure");
  assert.equal(created.summary.reasonCode, "CR_LABEL_POST_UNCONFIRMED");
  assert.equal(created.summary.operation, "create");
  assert.equal(created.scheduled.length, 1);
  const retry = created.scheduled[0];
  assert.equal(retry.body.attempt, 1);
  const delaySeconds = (retry.scheduledEnqueueTimeUtc.getTime() - sentAt) / 1000;
  assert.ok(delaySeconds >= 149 && delaySeconds <= 155, String(delaySeconds));
  assert.equal(cr.count(worker.createPost), 1);
  assert.equal(cr.count(LABEL_POST), 1);
  // HubSpot holds the CR ID (and the link) and no status: a temporary failure writes none.
  assert.ok(record.properties[worker.crIdProperty]);
  assert.equal(record.properties.last_sync_status, "");
  assert.equal(record.properties.last_sync_error, "");
  for (const write of record.writes) {
    assert.equal(Object.hasOwn(write, "last_sync_status"), false);
  }
  const link = container.get(worker.link.pk, worker.link.id).data;
  assert.equal(link.labelsPending, true);
  assert.equal(link.clean, false);
  return retry;
}

// The run that finishes the record: success, one create in all, no second label POST.
function assertFinished(worker, cr, container, record, finished, crId) {
  assert.equal(finished.runs.length, 1);
  assert.equal(finished.runs[0].result.status, "success");
  assert.equal(finished.summary.operation, "update");
  assert.deepEqual(finished.scheduled, []);
  assert.equal(cr.count(worker.createPost), 1);
  assert.equal(cr.count(LABEL_POST), 1);
  assert.equal(record.properties[worker.crIdProperty], crId);
  assert.equal(record.properties.last_sync_status, "success");
  const link = container.get(worker.link.pk, worker.link.id).data;
  assert.equal(link.labelsPending, false);
  assert.equal(link.clean, true);
}

for (const worker of HAND_OFF_WORKERS) {
  test(`[BR4][BR19] ${worker.kind}, the update gate only, updates blank: an unfinished create (label POST unconfirmed) is retried in 150 s, the retry is skipped on the update gate with no CentralReach call and no HubSpot write, the status stays blank; after the updates tick the next poll finishes it with one create and one label POST`, async () => {
    const { container, cr } = setup();
    const record = worker.record({ [CREATES]: null, [UPDATES]: null });
    const retryMessage = await unfinishedCreate(worker, cr, container, record);
    const crId = record.properties[worker.crIdProperty];

    const callsBefore = cr.calls.length;
    const writesBefore = record.writes.length;
    const retry = await throughQueue(worker, record, retryMessage.body);
    assert.equal(retry.runs[0].input.attempt, 1);
    assert.equal(retry.runs[0].result.status, "skipped");
    assert.equal(retry.runs[0].result.reason, "record_gate");
    assert.equal(retry.summary.gate, "update");
    assert.equal(cr.calls.length, callsBefore);
    assert.equal(record.writes.length, writesBefore);
    assert.deepEqual(retry.scheduled, []);
    assert.equal(record.properties.last_sync_status, "");
    assert.equal(record.properties.last_sync_error, "");

    record.write({ [UPDATES]: "true" });
    const poll = await throughQueue(worker, record, {
      ...worker.message,
      portalId: SANDBOX_PORTAL,
      source: worker.pollerSource,
      attempt: 0
    });
    assertFinished(worker, cr, container, record, poll, crId);
  });

  test(`[BR4][BR19] ${worker.kind}, the update gate only: with the updates box ticked before the 150 s retry of an unfinished create, the retry itself finishes the record with the same CentralReach calls as the next poll would make`, async () => {
    // The poll path, for its calls.
    let { container, cr } = setup();
    let record = worker.record({ [CREATES]: null, [UPDATES]: null });
    await throughQueue(worker, record, await unfinishedCreate(worker, cr, container, record).then((m) => m.body));
    record.write({ [UPDATES]: "true" });
    let start = cr.calls.length;
    await throughQueue(worker, record, {
      ...worker.message,
      portalId: SANDBOX_PORTAL,
      source: worker.pollerSource,
      attempt: 0
    });
    const pollCalls = cr.calls.slice(start).map((call) => call.name);

    ({ container, cr } = setup());
    record = worker.record({ [CREATES]: null, [UPDATES]: null });
    const retryMessage = await unfinishedCreate(worker, cr, container, record);
    const crId = record.properties[worker.crIdProperty];
    record.write({ [UPDATES]: "true" });
    start = cr.calls.length;
    const retry = await throughQueue(worker, record, retryMessage.body);
    assert.equal(retry.runs[0].input.attempt, 1);
    assertFinished(worker, cr, container, record, retry, crId);
    assert.deepEqual(cr.calls.slice(start).map((call) => call.name), pollCalls);
  });
}

// ---------------------------------------------------------------------------------------------
// The poller and the daily sweep
// ---------------------------------------------------------------------------------------------

const updateGateOnlyPollerConfig = () => ({ ...pollerConfig(), sync: { ...UPDATE_GATE_ONLY } });
const gateFilter = (name) => ({ propertyName: name, operator: "EQ", value: "true" });
const namesIn = (request) =>
  request.body.filterGroups.flatMap((group) => group.filters.map((filter) => filter.propertyName));

test("[BR4][3.4][12/15] with the update gate only (no record gate), the poller's linked group carries only the update gate and no backup create is searched at all: an unlinked record is never queued on its create signal alone", async () => {
  const poller = setupPoller({ config: updateGateOnlyPollerConfig(), now: "2026-11-20T07:00:00.000Z" });
  const recent = poller.minutesAgo(30);
  const due = poller.minutesAgo(90);
  // Linked: queued only with the updates box.
  poller.hubspot.add(CASE_TYPE, "1", { client_id_number: "5001", [UPDATES]: "true", hs_lastmodifieddate: recent });
  poller.hubspot.add(CASE_TYPE, "2", { client_id_number: "5002", [CREATES]: "true", hs_lastmodifieddate: recent });
  // Unlinked with the create signal, the creates box and the wait passed: not queued.
  poller.hubspot.add(CASE_TYPE, "3", { hs_v2_date_entered_1213733979: "2026-01-01T00:00:00.000Z", [CREATES]: "true", hs_lastmodifieddate: due });
  poller.hubspot.add(SANDBOX_BT_TYPE, "11", { employee_id: "7001", [UPDATES]: "true", hs_lastmodifieddate: recent });
  poller.hubspot.add(SANDBOX_BT_TYPE, "12", { ...BT_SIGNAL, [CREATES]: "true", hs_lastmodifieddate: due });
  poller.hubspot.add(SANDBOX_BCBA_TYPE, "21", { ...BCBA_SIGNAL, [UPDATES]: "true", hs_lastmodifieddate: due });
  poller.hubspot.add(SANDBOX_BCBA_TYPE, "22", { employee_id: "7002", [GATE]: "true", hs_lastmodifieddate: recent });

  const summary = await poller.run();

  assert.equal(summary.errorsCount, 0);
  assert.equal(poller.hubspot.requests.length, 3);
  for (const request of poller.hubspot.requests) {
    assert.deepEqual(filtersOf(request, UPDATES), [gateFilter(UPDATES)]);
    assert.deepEqual(filtersOf(request, CREATES), [undefined]);
    assert.deepEqual(filtersOf(request, GATE), [undefined]);
  }
  assert.deepEqual(poller.hubspot.backupCreateRequests, []);
  assert.deepEqual(dealIds(poller.queues.client).sort(), ["1"]);
  assert.deepEqual(recordIds(poller.queues.employee).sort(), ["11"]);
});

test("[BR4][3.5][12/15] with the update gate only (no record gate), the sweep has the linked branch on the update gate and no backup create branch", async () => {
  const eight = "2026-11-20T08:00:00.000Z";
  const old = "2026-11-10T12:00:00.000Z";
  const poller = setupPoller({ config: updateGateOnlyPollerConfig(), now: eight });
  poller.hubspot.add(CASE_TYPE, "1", { client_id_number: "5001", [UPDATES]: "true", hs_lastmodifieddate: old });
  poller.hubspot.add(CASE_TYPE, "2", { client_id_number: "5002", [CREATES]: "true", hs_lastmodifieddate: old });
  poller.hubspot.add(CASE_TYPE, "3", { hs_v2_date_entered_1213733979: "2026-01-01T00:00:00.000Z", [CREATES]: "true", hs_lastmodifieddate: old });
  poller.hubspot.add(SANDBOX_BT_TYPE, "11", { ...BT_SIGNAL, [CREATES]: "true", hs_lastmodifieddate: old });
  poller.hubspot.add(SANDBOX_BT_TYPE, "12", { employee_id: "7001", [UPDATES]: "true", hs_lastmodifieddate: old });

  await poller.run();

  const sweepRequests = poller.hubspot.requests.filter(
    (request) => request.body.sorts[0].propertyName === "hs_object_id"
  );
  assert.equal(sweepRequests.length, 3);
  for (const request of sweepRequests) {
    assert.equal(request.body.filterGroups.length, 1, "linked branch only");
    assert.deepEqual(filtersOf(request, UPDATES), [gateFilter(UPDATES)]);
    assert.equal(namesIn(request).includes(CREATES), false);
    assert.equal(namesIn(request).includes("checkpoints__hiring"), false);
    assert.equal(namesIn(request).includes("ucaba_email_address"), false);
    assert.equal(namesIn(request).includes(REACHED), false);
  }
  assert.deepEqual(poller.hubspot.backupCreateRequests, []);
  const swept = (messages) => messages.filter((message) => message.body.source === "dailySweep");
  assert.deepEqual(dealIds(swept(poller.queues.client)), ["1"]);
  assert.deepEqual(recordIds(swept(poller.queues.employee)), ["12"]);
});

// The sandbox's settings: every search group carries the record gate. The linked group also
// carries the updates box; the backup create group carries the object's create signal and an
// empty CR ID, and never the creates box (12/15).
const combinedPollerConfig = () => ({ ...pollerConfig(), sync: { ...COMBINED } });

test("[BR4][3.4][12/15] with the record gate and the update gate, the poller's linked group carries the record gate and the update gate, and the backup create search the record gate, the create signal and an empty CR ID; 11/26 Zeke (Case) and 12/04 Zeke (employees): the changed-since search has the linked group only", async () => {
  const poller = setupPoller({ config: combinedPollerConfig(), now: "2026-11-20T07:00:00.000Z" });
  const recent = poller.minutesAgo(30);
  const due = poller.minutesAgo(90);
  const add = (type, id, props) => poller.hubspot.add(type, id, { hs_lastmodifieddate: recent, ...props });
  // Linked: queued only with the record gate and the updates box.
  add(CASE_TYPE, "1", { client_id_number: "5001", [GATE]: "true", [UPDATES]: "true" });
  add(CASE_TYPE, "2", { client_id_number: "5002", [GATE]: "false", [UPDATES]: "true" });
  add(CASE_TYPE, "3", { client_id_number: "5003", [UPDATES]: "true" });
  add(CASE_TYPE, "4", { client_id_number: "5004", [GATE]: "no", [UPDATES]: "true" });
  add(CASE_TYPE, "5", { client_id_number: "5005", [GATE]: "true", [CREATES]: "true" });
  // Unlinked, past the 60-minute wait. Queued only with the record gate and Intake Complete reached.
  add(CASE_TYPE, "6", { hs_v2_date_entered_1213733979: "2026-01-01T00:00:00.000Z", [GATE]: "true", hs_lastmodifieddate: due });
  add(CASE_TYPE, "7", { hs_v2_date_entered_1213733979: "2026-01-01T00:00:00.000Z", [GATE]: "", [CREATES]: "true", hs_lastmodifieddate: due });
  add(CASE_TYPE, "8", { [GATE]: "true", [CREATES]: "true", hs_lastmodifieddate: due });
  // Intake Complete reached and the record gate, changed 30 minutes ago: not due yet.
  add(CASE_TYPE, "9", { hs_v2_date_entered_1213733979: "2026-01-01T00:00:00.000Z", [GATE]: "true" });
  add(SANDBOX_BT_TYPE, "11", { employee_id: "7001", [GATE]: "true", [UPDATES]: "true" });
  add(SANDBOX_BT_TYPE, "12", { employee_id: "7002", [UPDATES]: "true" });
  // Unlinked employees past the wait. Queued only with the record gate and the create signal.
  add(SANDBOX_BT_TYPE, "13", { [GATE]: "false", ...BT_SIGNAL, [CREATES]: "true", hs_lastmodifieddate: due });
  add(SANDBOX_BT_TYPE, "14", { [GATE]: "true", ...BT_SIGNAL, hs_lastmodifieddate: due });
  add(SANDBOX_BT_TYPE, "15", { [GATE]: "true", checkpoints__hiring: BT_SIGNAL.checkpoints__hiring, [CREATES]: "true", hs_lastmodifieddate: due });
  add(SANDBOX_BCBA_TYPE, "21", { [GATE]: "true", [CREATES]: "true", hs_lastmodifieddate: due });
  add(SANDBOX_BCBA_TYPE, "22", { ...BCBA_SIGNAL, [CREATES]: "true", hs_lastmodifieddate: due });
  add(SANDBOX_BCBA_TYPE, "23", { [GATE]: "true", ...BCBA_SIGNAL, hs_lastmodifieddate: due });
  // Linked, with the create signal and the record gate but no updates box: never a backup create.
  add(SANDBOX_BCBA_TYPE, "24", { employee_id: "7003", [GATE]: "true", ...BCBA_SIGNAL, hs_lastmodifieddate: due });

  await poller.run();

  assert.equal(poller.hubspot.requests.length, 3);
  for (const request of poller.hubspot.requests) {
    assert.deepEqual(filtersOf(request, GATE), [gateFilter(GATE)]);
    assert.deepEqual(filtersOf(request, UPDATES), [gateFilter(UPDATES)]);
    assert.deepEqual(filtersOf(request, CREATES), [undefined]);
  }
  assert.deepEqual(
    poller.hubspot.backupCreateRequests.map((request) => request.objectTypeId),
    [CASE_TYPE, SANDBOX_BT_TYPE, SANDBOX_BCBA_TYPE]
  );
  for (const request of poller.hubspot.backupCreateRequests) {
    const isCase = request.objectTypeId === CASE_TYPE;
    const idProperty = isCase ? "client_id_number" : "employee_id";
    for (const group of request.body.filterGroups) {
      const one = { body: { filterGroups: [group] } };
      assert.deepEqual(filtersOf(one, GATE), [gateFilter(GATE)]);
      assert.deepEqual(filtersOf(one, CREATES), [undefined]);
      assert.deepEqual(filtersOf(one, UPDATES), [undefined]);
      assert.deepEqual(filtersOf(one, idProperty), [{ propertyName: idProperty, operator: "NOT_HAS_PROPERTY" }]);
      assert.deepEqual(
        group.filters
          .filter((filter) => filter.operator === "HAS_PROPERTY" || filter.operator === "IN")
          .map((filter) => filter.propertyName)
          .filter((name) => !name.startsWith("final_confirmed_start_date_")),
        [isCase ? REACHED : request.objectTypeId === SANDBOX_BT_TYPE ? "checkpoints__hiring" : "ucaba_email_address"]
      );
      assert.ok(group.filters.length <= 6, JSON.stringify(group.filters));
    }
  }
  assert.deepEqual(dealIds(poller.queues.client).sort(), ["1", "6"]);
  assert.deepEqual(recordIds(poller.queues.employee).sort(), ["11", "14", "23"]);
});

test("[BR4][3.5][12/15] with the record gate and the update gate, the sweep's linked branch carries the record gate and the update gate, and its backup create branch the record gate, the create signal and an empty CR ID (Case 12/02 Zeke, employees 12/04 Zeke)", async () => {
  const eight = "2026-11-20T08:00:00.000Z";
  const old = "2026-11-10T12:00:00.000Z";
  const poller = setupPoller({ config: combinedPollerConfig(), now: eight });
  const add = (type, id, props) => poller.hubspot.add(type, id, { ...props, hs_lastmodifieddate: old });
  add(CASE_TYPE, "1", { client_id_number: "5001", [GATE]: "true", [UPDATES]: "true" });
  add(CASE_TYPE, "2", { client_id_number: "5002", [GATE]: "false", [UPDATES]: "true" });
  // Linked with Intake Complete reached and the record gate, no updates box: neither branch finds it.
  add(CASE_TYPE, "3", { client_id_number: "5003", hs_v2_date_entered_1213733979: "2026-01-01T00:00:00.000Z", [GATE]: "true", [CREATES]: "true" });
  add(CASE_TYPE, "4", { hs_v2_date_entered_1213733979: "2026-01-01T00:00:00.000Z", [GATE]: "true" });
  add(CASE_TYPE, "5", { hs_v2_date_entered_1213733979: "2026-01-01T00:00:00.000Z", [CREATES]: "true" });
  add(CASE_TYPE, "6", { [GATE]: "true", [CREATES]: "true" });
  add(SANDBOX_BT_TYPE, "11", { [GATE]: "true", ...BT_SIGNAL });
  add(SANDBOX_BT_TYPE, "12", { ...BT_SIGNAL, [CREATES]: "true" });
  add(SANDBOX_BT_TYPE, "13", { [GATE]: "true", [CREATES]: "true", [UPDATES]: "true" });
  add(SANDBOX_BT_TYPE, "14", { [GATE]: "true", checkpoints__hiring: BT_SIGNAL.checkpoints__hiring, [CREATES]: "true" });
  // Linked with the signal and the record gate, no updates box: neither branch finds it.
  add(SANDBOX_BT_TYPE, "15", { employee_id: "7001", [GATE]: "true", ...BT_SIGNAL });

  await poller.run();

  const sweepRequests = poller.hubspot.requests.filter(
    (request) => request.body.sorts[0].propertyName === "hs_object_id"
  );
  assert.equal(sweepRequests.length, 3);
  const [caseSweep, ...employeeSweeps] = sweepRequests;
  assert.equal(caseSweep.objectTypeId, CASE_TYPE);
  assert.deepEqual(filtersOf(caseSweep, GATE), [gateFilter(GATE), gateFilter(GATE)]);
  assert.deepEqual(filtersOf(caseSweep, UPDATES), [gateFilter(UPDATES), undefined]);
  assert.deepEqual(filtersOf(caseSweep, CREATES), [undefined, undefined]);
  assert.deepEqual(filtersOf(caseSweep, REACHED), [
    undefined,
    { propertyName: REACHED, operator: "HAS_PROPERTY" }
  ]);
  assert.deepEqual(filtersOf(caseSweep, "client_id_number"), [
    { propertyName: "client_id_number", operator: "HAS_PROPERTY" },
    { propertyName: "client_id_number", operator: "NOT_HAS_PROPERTY" }
  ]);
  for (const group of caseSweep.body.filterGroups) {
    assert.ok(group.filters.length <= 6, JSON.stringify(group.filters));
  }
  for (const request of employeeSweeps) {
    // The linked group, then one backup create group per create signal (a BT/RBT: per start date).
    const isBt = request.objectTypeId === SANDBOX_BT_TYPE;
    const backups = isBt ? [1, 2] : [1];
    assert.equal(request.body.filterGroups.length, 1 + backups.length);
    assert.deepEqual(filtersOf(request, GATE), [gateFilter(GATE), ...backups.map(() => gateFilter(GATE))]);
    assert.deepEqual(filtersOf(request, UPDATES), [gateFilter(UPDATES), ...backups.map(() => undefined)]);
    assert.deepEqual(filtersOf(request, CREATES).filter(Boolean), []);
    assert.deepEqual(
      filtersOf(request, isBt ? "checkpoints__hiring" : "ucaba_email_address").map(Boolean),
      [false, ...backups.map(() => true)]
    );
    assert.deepEqual(filtersOf(request, "employee_id"), [
      { propertyName: "employee_id", operator: "HAS_PROPERTY" },
      ...backups.map(() => ({ propertyName: "employee_id", operator: "NOT_HAS_PROPERTY" }))
    ]);
  }
  const swept = (messages) => messages.filter((message) => message.body.source === "dailySweep");
  assert.deepEqual(dealIds(swept(poller.queues.client)), ["1", "4"]);
  assert.deepEqual(recordIds(swept(poller.queues.employee)), ["11"]);
});

// HubSpot allows six filters in a group. The Case block search (records that share one
// millisecond, paged by record ID) is the longest group; with the record gate and the update gate it
// must still fit, or HubSpot refuses the search and the Case poll stops at that block every run.
test("[BR4][3.4] with the record gate and the update gate, a block of Cases with one timestamp is paged within HubSpot's six filters a group and queues only records with both gates true", async () => {
  const poller = setupPoller({ config: combinedPollerConfig(), now: "2026-11-20T06:00:00.000Z" });
  const blockTime = poller.minutesAgo(30);
  for (let id = 1; id <= 250; id += 1) {
    poller.hubspot.add(CASE_TYPE, id, {
      client_id_number: String(9000 + id),
      [GATE]: id % 10 === 0 ? "false" : "true",
      [UPDATES]: "true",
      hs_lastmodifieddate: blockTime
    });
  }

  const summary = await poller.run();

  assert.equal(summary.errorsCount, 0);
  const blockSearches = poller.hubspot
    .requestsFor(CASE_TYPE)
    .filter((request) => request.body.sorts[0].propertyName === "hs_object_id");
  assert.ok(blockSearches.length >= 2);
  // The stage exclusion stays wherever it fits: the main search and the first block page.
  for (const request of [poller.hubspot.requestsFor(CASE_TYPE)[0], blockSearches[0]]) {
    assert.equal(filtersOf(request, "dealstage").every((filter) => filter?.operator === "NOT_IN"), true);
  }
  for (const request of poller.hubspot.requestsFor(CASE_TYPE)) {
    for (const group of request.body.filterGroups) {
      assert.ok(group.filters.length <= 6, JSON.stringify(group.filters));
    }
    // 11/26 Zeke: the Case search has the linked group only.
    assert.deepEqual(filtersOf(request, GATE), [gateFilter(GATE)]);
  }
  const expected = Array.from({ length: 250 }, (_, index) => String(index + 1)).filter(
    (id) => Number(id) % 10 !== 0
  );
  assert.deepEqual([...new Set(dealIds(poller.queues.client))].sort(), expected.sort());
});
