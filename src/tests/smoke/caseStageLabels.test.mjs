// 12/04 Case stage labels (Zeke 2026-12-04; proposed rule set, open with United Care as Q-060,
// Q-064, Q-035): src/mappings/client/caseStageLabels.mjs and its use in buildClientMetadata.mjs.
//
// The expected table below is written from the 12/04 label study (label-stage-study-prod-2026-12-04,
// sections A2 and C4) and the CentralReach label list (org_labels_2026-11-25.json), not copied
// from the code. Stage IDs: production Client Pipeline (32 stages, read 2026-12-04).
// Everything runs against fakes. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import { updateClientMetadata } from "../../lib/centralReachClient.mjs";
import { buildClientMetadata } from "../../mappings/client/buildClientMetadata.mjs";
import {
  CASE_STAGE_LABEL_GROUP_IDS,
  CASE_STATUS_STAGE_MISMATCH,
  stageLabelsFor
} from "../../mappings/client/caseStageLabels.mjs";
import { CENTRAL_REACH_SENDABLE_LABEL_IDS } from "../../constants/centralReach.mjs";
import { CASE_EXCLUDED_STAGE_IDS } from "../../constants/hubspot.mjs";
import { clientWorkflowDeps, fakeCentralReach } from "./stage2Fakes.mjs";
import { CASE_LINK, STAFF_LABEL, linkedCase, setup } from "./stage3WorkerFakes.mjs";
import { runClientSyncWorkflow } from "../../workflows/clientSyncWorkflow.mjs";

const ALL_CLIENTS = 1052619;
const NY_CLIENT = 1082499;
const ACTIVE_CLIENT = 1125427;
const IN_ACTIVE_CLIENT = 1121488;
const STAFFED_97153 = 1156746;
const HOME = 1052656;

const ACTIVE_CLIENT_IA = 1142656;
const INITIAL_ASSESSMENT = 1121491;
const PENDING_IA_AUTH = 1052657;
const IA_IN_PROCESS = 1082206;
const IA_COMPLETE = 1132634;
const PENDING_ONGOING_AUTH = 1121490;
const SERVICE_READY = 1132635;
const RESTAFFING_PAUSED_NO_BT = 1052664;
const ONGOING = 1052646;
const FIRST_THREE_DAYS = 1132637;
const ONGOING_2ND_BT = 1132638;
const RESTAFFING_BCBA_NEEDED = 1052663;
const REASSESSMENT = 1132640;
const PAUSED = 1052650;
const DISCHARGED = 1052647;
const STAGE_GROUP = [
  ACTIVE_CLIENT_IA, INITIAL_ASSESSMENT, PENDING_IA_AUTH, IA_IN_PROCESS, IA_COMPLETE,
  PENDING_ONGOING_AUTH, SERVICE_READY, RESTAFFING_PAUSED_NO_BT, ONGOING, FIRST_THREE_DAYS,
  ONGOING_2ND_BT, RESTAFFING_BCBA_NEEDED, REASSESSMENT, PAUSED, DISCHARGED
];

// Labels a client may hold that this feature must never remove.
const CASE_STAGE_PARENT = 1052614;
const DIAGNOSIS_NEEDED = 1132641;
const INACTIVE_INSURANCE = 1129264;
const SCHOOL = 1052688;
const CLINIC = 1052655;
const MEDICAID_NY = 1052532;
const UNMAPPED = [ALL_CLIENTS, CASE_STAGE_PARENT, DIAGNOSIS_NEEDED, INACTIVE_INSURANCE, SCHOOL, CLINIC, MEDICAID_NY, STAFF_LABEL];

// Every Client Pipeline stage: [id, name, expected case_status, expected stage labels].
// expected case_status null: the stage has no stage label, so no mismatch warning either way.
const PIPELINE = [
  ["1136629064", "Contact Client", null, []],
  ["1284038324", "Established Contact", null, []],
  ["1136629065", "Sent Application", null, []],
  ["1136629066", "Intake In Process", null, []],
  ["1213733979", "Intake Complete", null, []],
  ["1213681739", "Initial Assessment", "Warm", [ACTIVE_CLIENT_IA, INITIAL_ASSESSMENT]],
  ["1348616086", "Pending IA Auth", "Warm", [ACTIVE_CLIENT_IA, PENDING_IA_AUTH]],
  ["1216864594", "IA - in Process", "Warm", [ACTIVE_CLIENT_IA, IA_IN_PROCESS]],
  ["1348616087", "Pending Ongoing Auth", "Warm", [ACTIVE_CLIENT_IA, PENDING_ONGOING_AUTH]],
  ["1263094171", "IA Complete", "Warm", [ACTIVE_CLIENT_IA, IA_COMPLETE]],
  ["1136629068", "Service Ready", "Warm", [SERVICE_READY]],
  ["1342613895", "Service Ready w/Start Date", null, []],
  ["1278121498", "First Three Days", "Warm", [ONGOING, FIRST_THREE_DAYS]],
  ["1310034488", "Ongoing", "Warm", [ONGOING]],
  ["1341412767", "Ongoing-2nd BT Needed", "Warm", [ONGOING, ONGOING_2ND_BT]],
  ["1341412154", "Restaffing- Paused-No BT", "Warm", [RESTAFFING_PAUSED_NO_BT]],
  ["1341581913", "Restaffing-BT to be Replaced", null, []],
  ["1350979584", "Restaffing-BCBA Needed", "Warm", [ONGOING, RESTAFFING_BCBA_NEEDED]],
  ["1350979585", "Restaffing-BCBA AND BT Needed", null, []],
  ["1348616088", "Reassessment", "Warm", [ONGOING, REASSESSMENT]],
  ["1410598808", "Restaffing-Service Ready", null, []],
  ["1438735105", "Restaffing- Service Ready w/Start Date", null, []],
  ["1438735107", "Restaffing-New BCBA Service Ready", null, []],
  ["1438735106", "Restaffing- First Three Days", null, []],
  ["1344955718", "Paused", "Cold", [PAUSED]],
  ["1136629070", "Disqualified", null, []],
  ["1315313037", "Discharged", "Cold", [DISCHARGED]],
  ["closedlost", "Closed Lost", null, []],
  // The four Cleanup stages are skipped before mapping (CASE_EXCLUDED_STAGE_IDS); mapped anyway,
  // they hold no stage label.
  ["1332962645", "Lost in the Shuffle", null, []],
  ["1383894301", "Prior Service Cleanup", null, []],
  ["1383894303", "Prior In Process Cleanup", null, []],
  ["1383894302", "Contact Only Cleanup", null, []]
];
const STAGE = Object.fromEntries(PIPELINE.map(([id, name]) => [name, id]));
const MAIN = { Warm: ACTIVE_CLIENT, Cold: IN_ACTIVE_CLIENT };

const sorted = (ids) => [...ids].sort((left, right) => left - right);

function mapCase(properties) {
  return buildClientMetadata({
    deal: { id: "9001", properties: { hs_object_id: "9001", ...properties } },
    portalId: "52311591",
    careCoordinator: null
  });
}
// Only this feature's warning (the Care Coordinator has its own).
const stageWarnings = (mapped) =>
  mapped.warnings.filter((warning) => warning.code === CASE_STATUS_STAGE_MISMATCH);

// --- The table: every pipeline stage, with both case_status values ---

for (const [stageId, name, expectedStatus, stageLabels] of PIPELINE) {
  for (const caseStatus of ["Warm", "Cold"]) {
    test(`[12/04 stage labels] ${name} (${stageId}) with case_status ${caseStatus}: main label from case_status plus exactly [${stageLabels.join(", ")}]`, () => {
      const mapped = mapCase({ dealstage: stageId, case_status: caseStatus });
      assert.deepEqual(mapped.requiredLabelIds, [ALL_CLIENTS, MAIN[caseStatus], ...stageLabels]);
      assert.deepEqual(stageLabelsFor(stageId, caseStatus).labelIds, stageLabels);
      const mismatch = expectedStatus !== null && expectedStatus !== caseStatus;
      const codes = stageWarnings(mapped).map((warning) => warning.code);
      assert.deepEqual(codes, mismatch ? [CASE_STATUS_STAGE_MISMATCH] : []);
      for (const id of mapped.requiredLabelIds) {
        assert.equal(CENTRAL_REACH_SENDABLE_LABEL_IDS.includes(id), true, `${id} is sendable`);
      }
    });
  }
}

test("[12/04 stage labels] the expected table covers all 32 pipeline stages once, and the Cleanup stages are the excluded ones", () => {
  assert.equal(PIPELINE.length, 32);
  assert.equal(new Set(PIPELINE.map(([id]) => id)).size, 32);
  for (const id of CASE_EXCLUDED_STAGE_IDS) {
    assert.equal(PIPELINE.some(([stageId]) => stageId === id), true, id);
  }
});

test("[12/04 stage labels] a stage not in the table (unknown, blank, a retired stage) gets the main label only and no warning", () => {
  for (const dealstage of ["closedwon", "1300158841", "1266305409", "", undefined, "999"]) {
    const mapped = mapCase({ dealstage, case_status: "Warm" });
    assert.deepEqual(mapped.requiredLabelIds, [ALL_CLIENTS, ACTIVE_CLIENT], String(dealstage));
    assert.deepEqual(stageWarnings(mapped), []);
  }
});

test("[12/04 stage labels] a stage ID with spaces around it is read as the stage", () => {
  assert.deepEqual(stageLabelsFor(" 1310034488 ", "Warm").labelIds, [ONGOING]);
});

// --- The managed group ---

test("[12/04 stage labels] the stage-label group is exactly the 15 workbook stage labels, all managed and sendable", () => {
  assert.deepEqual(sorted(CASE_STAGE_LABEL_GROUP_IDS), sorted(STAGE_GROUP));
  const managed = mapCase({}).managedLabelIds;
  for (const id of STAGE_GROUP) {
    assert.equal(managed.includes(id), true, `${id} is managed`);
    assert.equal(CENTRAL_REACH_SENDABLE_LABEL_IDS.includes(id), true, `${id} is sendable`);
  }
});

test("[12/04 stage labels] no unmapped label is in the managed list: All Clients, Case Stage, Diagnosis needed, Inactive Insurance, School, Clinic, funding source", () => {
  for (const dealstage of PIPELINE.map(([id]) => id)) {
    const mapped = mapCase({ dealstage, case_status: "Warm" });
    for (const id of UNMAPPED) {
      assert.equal(mapped.managedLabelIds.includes(id), false, `${id} is never managed`);
    }
  }
});

test("[12/04 stage labels] the managed list does not depend on the stage", () => {
  const first = mapCase({ dealstage: STAGE.Ongoing, case_status: "Warm" }).managedLabelIds;
  for (const dealstage of PIPELINE.map(([id]) => id)) {
    assert.deepEqual(mapCase({ dealstage, case_status: "Cold" }).managedLabelIds, first);
  }
});

test("[12/04 stage labels] state, Home and staffing labels are unchanged by the stage", () => {
  const mapped = mapCase({
    dealstage: STAGE["First Three Days"],
    case_status: "Warm",
    location: "New York",
    specific_home_location: "Child's House",
    staffing_status: "Staffed 97153"
  });
  assert.deepEqual(mapped.requiredLabelIds, [
    ALL_CLIENTS, NY_CLIENT, HOME, ACTIVE_CLIENT, ONGOING, FIRST_THREE_DAYS, STAFFED_97153
  ]);
});

// --- case_status and the stage disagree: case_status wins, a warning is logged ---

test("[12/04 stage labels] Paused with case_status Warm: Active Client (not overridden) plus Paused, and a warning with no value", () => {
  const mapped = mapCase({ dealstage: STAGE.Paused, case_status: "Warm" });
  assert.deepEqual(mapped.requiredLabelIds, [ALL_CLIENTS, ACTIVE_CLIENT, PAUSED]);
  assert.deepEqual(stageWarnings(mapped), [
    {
      code: CASE_STATUS_STAGE_MISMATCH,
      property: "case_status",
      status: "expected_Cold",
      message: "case_status does not match the Case stage; the main label follows case_status."
    }
  ]);
});

test("[12/04 stage labels] an IA stage with case_status Cold: In-Active Client plus Active Client IA and the IA label, and a warning", () => {
  const mapped = mapCase({ dealstage: STAGE["IA - in Process"], case_status: "Cold" });
  assert.deepEqual(mapped.requiredLabelIds, [ALL_CLIENTS, IN_ACTIVE_CLIENT, ACTIVE_CLIENT_IA, IA_IN_PROCESS]);
  assert.deepEqual(stageWarnings(mapped).map((warning) => warning.status), ["expected_Warm"]);
});

test("[12/04 stage labels] a blank case_status: no main label (as before), the stage labels are still sent, and a warning", () => {
  const mapped = mapCase({ dealstage: STAGE.Ongoing, case_status: "" });
  assert.deepEqual(mapped.requiredLabelIds, [ALL_CLIENTS, ONGOING]);
  assert.equal(stageWarnings(mapped).length, 1);
});

// --- The label sender: stale stage labels are removed, unmapped labels are kept ---

test("[12/04 stage labels][BR19] a client holding stale stage labels and unmapped labels: the stale stage labels go, every unmapped label stays", async () => {
  const cr = fakeCentralReach();
  cr.labels.set("2001", [
    ...UNMAPPED,
    ACTIVE_CLIENT,
    IN_ACTIVE_CLIENT,
    INITIAL_ASSESSMENT,
    IA_IN_PROCESS,
    SERVICE_READY,
    PAUSED,
    FIRST_THREE_DAYS
  ]);
  const mapped = mapCase({ dealstage: STAGE.Reassessment, case_status: "Warm" });
  await updateClientMetadata("2001", {}, {
    requiredLabelIds: mapped.requiredLabelIds,
    managedLabelIds: mapped.managedLabelIds,
    labelReadBackDelayMs: 0
  });
  assert.deepEqual(sorted(cr.labels.get("2001")), sorted([...UNMAPPED, ACTIVE_CLIENT, ONGOING, REASSESSMENT]));
});

test("[12/04 stage labels][BR19] a stage with no stage label removes every stage-group label and keeps the unmapped ones", async () => {
  const cr = fakeCentralReach();
  cr.labels.set("2001", [...UNMAPPED, ACTIVE_CLIENT, ...STAGE_GROUP]);
  const mapped = mapCase({ dealstage: STAGE["Restaffing-BT to be Replaced"], case_status: "Warm" });
  await updateClientMetadata("2001", {}, {
    requiredLabelIds: mapped.requiredLabelIds,
    managedLabelIds: mapped.managedLabelIds,
    labelReadBackDelayMs: 0
  });
  assert.deepEqual(sorted(cr.labels.get("2001")), sorted([...UNMAPPED, ACTIVE_CLIENT]));
});

// --- The worker: transitions, one run per stage, against the fakes ---

const STAGE_LABEL_SET = new Set([...STAGE_GROUP, ACTIVE_CLIENT, IN_ACTIVE_CLIENT]);
const runCase = (record) =>
  runClientSyncWorkflow({ dealId: "deal-1", source: "hubspotWorkflow" }, clientWorkflowDeps({ record }));

// Moves the Case and runs once. The previous label POST is aged past the 150-second window, as a
// later edit would be.
async function moveTo(context, stageName, caseStatus) {
  const link = context.container.get(CASE_LINK.pk, CASE_LINK.id)?.data;
  if (link?.lastLabelPost) {
    link.lastLabelPost = { ...link.lastLabelPost, postedAt: new Date(Date.now() - 600_000).toISOString() };
  }
  context.record.properties.dealstage = STAGE[stageName];
  context.record.properties.case_status = caseStatus;
  const result = await context.runCase(context.record);
  // A move that changes no label (two stages with no stage label) is a noop.
  assert.equal(["success", "noop"].includes(result.status), true, `${stageName}: ${result.status}`);
  return result;
}

function heldStageLabels(cr) {
  return sorted(cr.labels.get("2001").filter((id) => STAGE_LABEL_SET.has(id)));
}

function linkedContext(stageName, caseStatus) {
  const { container, cr } = setup();
  const record = linkedCase(cr, { dealstage: STAGE[stageName], case_status: caseStatus });
  return { container, cr, record, runCase };
}

const TRANSITIONS = [
  [
    "forward through IA to Ongoing",
    [
      ["Intake Complete", "Warm", [ACTIVE_CLIENT]],
      ["Initial Assessment", "Warm", [ACTIVE_CLIENT, ACTIVE_CLIENT_IA, INITIAL_ASSESSMENT]],
      ["IA - in Process", "Warm", [ACTIVE_CLIENT, ACTIVE_CLIENT_IA, IA_IN_PROCESS]],
      ["IA Complete", "Warm", [ACTIVE_CLIENT, ACTIVE_CLIENT_IA, IA_COMPLETE]],
      ["Service Ready", "Warm", [ACTIVE_CLIENT, SERVICE_READY]],
      ["First Three Days", "Warm", [ACTIVE_CLIENT, ONGOING, FIRST_THREE_DAYS]],
      ["Ongoing", "Warm", [ACTIVE_CLIENT, ONGOING]]
    ]
  ],
  [
    "backward: Ongoing to IA Complete, Service Ready to IA Complete",
    [
      ["Ongoing", "Warm", [ACTIVE_CLIENT, ONGOING]],
      ["IA Complete", "Warm", [ACTIVE_CLIENT, ACTIVE_CLIENT_IA, IA_COMPLETE]],
      ["Service Ready", "Warm", [ACTIVE_CLIENT, SERVICE_READY]],
      ["IA Complete", "Warm", [ACTIVE_CLIENT, ACTIVE_CLIENT_IA, IA_COMPLETE]]
    ]
  ],
  [
    "skip: Intake Complete straight to Service Ready",
    [
      ["Intake Complete", "Warm", [ACTIVE_CLIENT]],
      ["Service Ready", "Warm", [ACTIVE_CLIENT, SERVICE_READY]]
    ]
  ],
  [
    "Ongoing to a child and back",
    [
      ["Ongoing", "Warm", [ACTIVE_CLIENT, ONGOING]],
      ["Ongoing-2nd BT Needed", "Warm", [ACTIVE_CLIENT, ONGOING, ONGOING_2ND_BT]],
      ["Ongoing", "Warm", [ACTIVE_CLIENT, ONGOING]],
      ["Reassessment", "Warm", [ACTIVE_CLIENT, ONGOING, REASSESSMENT]],
      ["Restaffing-BCBA Needed", "Warm", [ACTIVE_CLIENT, ONGOING, RESTAFFING_BCBA_NEEDED]],
      ["Ongoing", "Warm", [ACTIVE_CLIENT, ONGOING]]
    ]
  ],
  [
    "active to Paused and back",
    [
      ["Ongoing", "Warm", [ACTIVE_CLIENT, ONGOING]],
      ["Paused", "Cold", [IN_ACTIVE_CLIENT, PAUSED]],
      ["Service Ready", "Warm", [ACTIVE_CLIENT, SERVICE_READY]]
    ]
  ],
  [
    "to Discharged and reactivated",
    [
      ["Restaffing- Paused-No BT", "Warm", [ACTIVE_CLIENT, RESTAFFING_PAUSED_NO_BT]],
      ["Discharged", "Cold", [IN_ACTIVE_CLIENT, DISCHARGED]],
      ["Established Contact", "Warm", [ACTIVE_CLIENT]]
    ]
  ],
  [
    "into and out of a stage with no workbook label",
    [
      ["Ongoing", "Warm", [ACTIVE_CLIENT, ONGOING]],
      ["Restaffing-BT to be Replaced", "Warm", [ACTIVE_CLIENT]],
      ["Restaffing- First Three Days", "Warm", [ACTIVE_CLIENT]],
      ["Ongoing", "Warm", [ACTIVE_CLIENT, ONGOING]]
    ]
  ]
];

for (const [name, steps] of TRANSITIONS) {
  test(`[12/04 stage labels] transition ${name}: after each run the client holds exactly the current stage's labels, and the unmapped label stays`, async () => {
    const [firstStage, firstStatus] = steps[0];
    const context = linkedContext(firstStage, firstStatus);
    for (const [stageName, caseStatus, expected] of steps) {
      await moveTo(context, stageName, caseStatus);
      assert.deepEqual(heldStageLabels(context.cr), sorted(expected), stageName);
      assert.equal(context.cr.labels.get("2001").includes(STAFF_LABEL), true, `${stageName}: unmapped kept`);
      assert.equal(context.cr.labels.get("2001").includes(ALL_CLIENTS), true);
    }
  });
}

test("[12/04 stage labels][3.7] no stage change: the second run is a noop with no label call", async () => {
  const context = linkedContext("Reassessment", "Warm");
  await moveTo(context, "Reassessment", "Warm");
  const reads = context.cr.count("GET /contacts/{id}/labels");
  const posts = context.cr.count("POST /contacts/{id}/labels");
  const again = await context.runCase(context.record);
  assert.equal(again.operation, "noop");
  assert.equal(context.cr.count("GET /contacts/{id}/labels"), reads);
  assert.equal(context.cr.count("POST /contacts/{id}/labels"), posts);
});

test("[12/04 stage labels][3.7] a stage change that changes no label (two stages with no stage label) is a noop with no label call", async () => {
  const context = linkedContext("Intake Complete", "Warm");
  await moveTo(context, "Intake Complete", "Warm");
  const posts = context.cr.count("POST /contacts/{id}/labels");
  context.record.properties.dealstage = STAGE["Restaffing-BT to be Replaced"];
  const again = await context.runCase(context.record);
  assert.equal(again.operation, "noop");
  assert.equal(context.cr.count("POST /contacts/{id}/labels"), posts);
});

test("[12/04 stage labels][3.7] a stage change that changes the labels is an update with one label POST", async () => {
  const context = linkedContext("Service Ready", "Warm");
  await moveTo(context, "Service Ready", "Warm");
  const posts = context.cr.count("POST /contacts/{id}/labels");
  const result = await moveTo(context, "First Three Days", "Warm");
  assert.equal(result.operation, "update");
  assert.equal(context.cr.count("POST /contacts/{id}/labels"), posts + 1);
});

test("[12/04 stage labels][BR21] a case_status / stage mismatch is logged as a warning with the code, property and expected status only; the run still succeeds", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, { dealstage: STAGE.Paused, case_status: "Warm" });
  const logs = [];
  const result = await runClientSyncWorkflow(
    { dealId: "deal-1", source: "hubspotWorkflow" },
    clientWorkflowDeps({ record, logs })
  );
  assert.equal(result.status, "success");
  const warned = logs.filter((entry) => entry.meta?.code === CASE_STATUS_STAGE_MISMATCH);
  assert.equal(warned.length > 0, true);
  for (const entry of warned) {
    assert.equal(entry.level, "warn");
    assert.equal(entry.meta.property, "case_status");
    assert.equal(entry.meta.status, "expected_Cold");
    assert.equal(JSON.stringify(entry.meta).includes("Rivera"), false);
  }
  assert.deepEqual(heldStageLabels(cr), sorted([ACTIVE_CLIENT, PAUSED]));
});
