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
  CASE_STAGE_LABELS,
  CASE_STATUS_BLANK_STAGE_LABELS_SKIPPED,
  CASE_STATUS_STAGE_MISMATCH,
  INACTIVE_ONLY_STAGE_IDS,
  INACTIVE_ONLY_STAGES_FORCE_MAIN_LABEL,
  NO_STAFFING_LABEL_STAGE_IDS,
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
  ["1136629070", "Disqualified", "Cold", []],
  ["1315313037", "Discharged", "Cold", [DISCHARGED]],
  ["closedlost", "Closed Lost", "Cold", []],
  // The four Cleanup stages are skipped before mapping (CASE_EXCLUDED_STAGE_IDS); mapped anyway,
  // they hold no stage label.
  ["1332962645", "Lost in the Shuffle", null, []],
  ["1383894301", "Prior Service Cleanup", null, []],
  ["1383894303", "Prior In Process Cleanup", null, []],
  ["1383894302", "Contact Only Cleanup", null, []]
];
const STAGE = Object.fromEntries(PIPELINE.map(([id, name]) => [name, id]));
const MAIN = { Warm: ACTIVE_CLIENT, Cold: IN_ACTIVE_CLIENT };
// 12/04 Zeke (rule 7, "do what Sara asked in the the meta data sheet"): on these two stages the main
// label is In-Active Client whatever case_status says. 12/11 Zeke (rule 8): Disqualified and Closed
// Lost too ("add the inactive label only"; INACTIVE_ONLY_STAGES_FORCE_MAIN_LABEL, to confirm).
const FORCED_IN_ACTIVE = new Set(["1344955718", "1315313037", "1136629070", "closedlost"]);
const mainFor = (stageId, caseStatus) => (FORCED_IN_ACTIVE.has(stageId) ? IN_ACTIVE_CLIENT : MAIN[caseStatus]);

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
    const mainSource = FORCED_IN_ACTIVE.has(stageId) ? "In-Active Client (rule 7 / 8)" : "main label from case_status";
    test(`[12/04 stage labels] ${name} (${stageId}) with case_status ${caseStatus}: ${mainSource} plus exactly [${stageLabels.join(", ")}]`, () => {
      const mapped = mapCase({ dealstage: stageId, case_status: caseStatus });
      assert.deepEqual(mapped.requiredLabelIds, [ALL_CLIENTS, mainFor(stageId, caseStatus), ...stageLabels]);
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
  const managed = mapCase({ case_status: "Warm" }).managedLabelIds;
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

// 12/04 Zeke (rule 7): Paused and Discharged take In-Active Client whatever case_status says; a
// Warm case_status keeps its warning so the disagreement stays visible.
for (const [stageName, stageLabel] of [["Paused", PAUSED], ["Discharged", DISCHARGED]]) {
  test(`[12/04 stage labels] ${stageName} with case_status Warm: In-Active Client plus ${stageName}, Active Client managed (so removed), and a warning with no value`, () => {
    const mapped = mapCase({ dealstage: STAGE[stageName], case_status: "Warm" });
    assert.deepEqual(mapped.requiredLabelIds, [ALL_CLIENTS, IN_ACTIVE_CLIENT, stageLabel]);
    assert.equal(mapped.managedLabelIds.includes(ACTIVE_CLIENT), true);
    assert.deepEqual(stageWarnings(mapped), [
      {
        code: CASE_STATUS_STAGE_MISMATCH,
        property: "case_status",
        status: "expected_Cold",
        message: "case_status does not match the Case stage; the main label follows the stage."
      }
    ]);
  });

  test(`[12/04 stage labels][BR19] ${stageName} with case_status Warm on a client holding Active Client and Ongoing: Active Client and Ongoing are removed, In-Active Client and ${stageName} added, unmapped labels kept`, async () => {
    const cr = fakeCentralReach();
    cr.labels.set("2001", [...UNMAPPED, ACTIVE_CLIENT, ONGOING]);
    const mapped = mapCase({ dealstage: STAGE[stageName], case_status: "Warm" });
    await updateClientMetadata("2001", {}, {
      requiredLabelIds: mapped.requiredLabelIds,
      managedLabelIds: mapped.managedLabelIds,
      labelReadBackDelayMs: 0
    });
    assert.deepEqual(sorted(cr.labels.get("2001")), sorted([...UNMAPPED, IN_ACTIVE_CLIENT, stageLabel]));
  });

  test(`[12/04 stage labels] ${stageName} with case_status Cold: unchanged, In-Active Client plus ${stageName} and no warning`, () => {
    const mapped = mapCase({ dealstage: STAGE[stageName], case_status: "Cold" });
    assert.deepEqual(mapped.requiredLabelIds, [ALL_CLIENTS, IN_ACTIVE_CLIENT, stageLabel]);
    assert.deepEqual(stageWarnings(mapped), []);
  });

  test(`[12/04 stage labels] ${stageName} with a blank case_status: rule 6 comes first, so neither the main labels nor the stage group are managed, and a held Active Client stays`, async () => {
    const mapped = mapCase({ dealstage: STAGE[stageName], case_status: " " });
    assert.deepEqual(mapped.requiredLabelIds, [ALL_CLIENTS]);
    for (const id of [ACTIVE_CLIENT, IN_ACTIVE_CLIENT, ...STAGE_GROUP]) {
      assert.equal(mapped.managedLabelIds.includes(id), false, String(id));
    }
    const cr = fakeCentralReach();
    cr.labels.set("2001", [...UNMAPPED, ACTIVE_CLIENT, ONGOING]);
    await updateClientMetadata("2001", {}, {
      requiredLabelIds: mapped.requiredLabelIds,
      managedLabelIds: mapped.managedLabelIds,
      labelReadBackDelayMs: 0
    });
    assert.deepEqual(sorted(cr.labels.get("2001")), sorted([...UNMAPPED, ACTIVE_CLIENT, ONGOING]));
  });
}

test("[12/04 stage labels] rule 7 is for Paused and Discharged only: Ongoing with case_status Cold still takes In-Active Client from case_status, with the mismatch warning that the main label follows case_status", () => {
  const mapped = mapCase({ dealstage: STAGE.Ongoing, case_status: "Cold" });
  assert.deepEqual(mapped.requiredLabelIds, [ALL_CLIENTS, IN_ACTIVE_CLIENT, ONGOING]);
  assert.deepEqual(stageWarnings(mapped).map(({ status, message }) => [status, message]), [
    ["expected_Warm", "case_status does not match the Case stage; the main label follows case_status."]
  ]);
  const warm = mapCase({ dealstage: STAGE.Ongoing, case_status: "Warm" });
  assert.deepEqual(warm.requiredLabelIds, [ALL_CLIENTS, ACTIVE_CLIENT, ONGOING]);
});

test("[12/04 stage labels] an IA stage with case_status Cold: In-Active Client plus Active Client IA and the IA label, and a warning", () => {
  const mapped = mapCase({ dealstage: STAGE["IA - in Process"], case_status: "Cold" });
  assert.deepEqual(mapped.requiredLabelIds, [ALL_CLIENTS, IN_ACTIVE_CLIENT, ACTIVE_CLIENT_IA, IA_IN_PROCESS]);
  assert.deepEqual(stageWarnings(mapped).map((warning) => warning.status), ["expected_Warm"]);
});

// --- A blank case_status (Zeke 12/04): the stage-label group is not managed in that sync ---

const BLANK_STATUSES = [undefined, null, "", "   "];
const MAIN_PAIR = [ACTIVE_CLIENT, IN_ACTIVE_CLIENT];
const blankWarnings = (mapped) =>
  mapped.warnings.filter((warning) => warning.code === CASE_STATUS_BLANK_STAGE_LABELS_SKIPPED);

test("[12/04 stage labels] a blank case_status (missing, empty, whitespace): no main label, no stage-group label, Active / In-Active Client and the 15 stage-group IDs left out of the managed list, and the warning case_status_blank_stage_labels_skipped with no value", () => {
  const managedWhenSet = mapCase({ dealstage: STAGE.Ongoing, case_status: "Warm" }).managedLabelIds;
  for (const dealstage of PIPELINE.map(([id]) => id).concat(["", undefined])) {
    for (const case_status of BLANK_STATUSES) {
      const label = `${dealstage} / ${JSON.stringify(case_status)}`;
      const mapped = mapCase({ dealstage, case_status });
      assert.deepEqual(mapped.requiredLabelIds, [ALL_CLIENTS], label);
      for (const id of [...MAIN_PAIR, ...STAGE_GROUP]) {
        assert.equal(mapped.managedLabelIds.includes(id), false, `${label}: ${id} not managed`);
      }
      // Everything else stays managed: state, Home, staffing and the remove-only IDs.
      assert.deepEqual(
        sorted(mapped.managedLabelIds),
        sorted(managedWhenSet.filter((id) => !MAIN_PAIR.includes(id) && !STAGE_GROUP.includes(id))),
        label
      );
      assert.deepEqual(stageWarnings(mapped), [], label);
      assert.deepEqual(blankWarnings(mapped), [
        {
          code: CASE_STATUS_BLANK_STAGE_LABELS_SKIPPED,
          property: "case_status",
          status: "blank",
          message: "case_status is blank; the Case main and stage labels are neither sent nor removed until it is set."
        }
      ], label);
      assert.equal(stageLabelsFor(dealstage, case_status).manageGroup, false, label);
    }
  }
});

test("[12/04 stage labels] a set case_status (Warm or Cold) manages the whole group and never gives the blank warning", () => {
  for (const dealstage of PIPELINE.map(([id]) => id)) {
    for (const case_status of ["Warm", "Cold", " Warm "]) {
      const mapped = mapCase({ dealstage, case_status });
      assert.deepEqual(blankWarnings(mapped), []);
      for (const id of [...MAIN_PAIR, ...STAGE_GROUP]) {
        assert.equal(mapped.managedLabelIds.includes(id), true, `${dealstage} ${case_status}: ${id}`);
      }
    }
  }
});

test("[12/04 stage labels] a blank case_status leaves the other labels as with a set one: state, Home and staffing are sent", () => {
  const mapped = mapCase({
    dealstage: STAGE["First Three Days"],
    case_status: "",
    location: "New York",
    specific_home_location: "Child's House",
    staffing_status: "Staffed 97153"
  });
  assert.deepEqual(mapped.requiredLabelIds, [ALL_CLIENTS, NY_CLIENT, HOME, STAFFED_97153]);
});

test("[12/04 stage labels][BR19] a blank case_status: a held Active Client and Ongoing both stay; every held main or stage-group label stays and none is added; unmapped labels stay", async () => {
  const cr = fakeCentralReach();
  const held = [...UNMAPPED, ACTIVE_CLIENT, ONGOING, FIRST_THREE_DAYS, PAUSED];
  cr.labels.set("2001", held);
  const mapped = mapCase({ dealstage: STAGE.Reassessment, case_status: " ", location: "New York" });
  await updateClientMetadata("2001", {}, {
    requiredLabelIds: mapped.requiredLabelIds,
    managedLabelIds: mapped.managedLabelIds,
    labelReadBackDelayMs: 0
  });
  // Only NY Client (a state label, managed as always) is added; nothing of the main pair or the
  // group is added or removed.
  assert.deepEqual(
    sorted(cr.labels.get("2001")),
    sorted([...UNMAPPED, ACTIVE_CLIENT, ONGOING, FIRST_THREE_DAYS, PAUSED, NY_CLIENT])
  );
});

test("[12/04 stage labels][BR19] a blank case_status: a client holding In-Active Client and Paused keeps both; a client holding no main or stage label gets none", async () => {
  for (const held of [[...UNMAPPED, IN_ACTIVE_CLIENT, PAUSED], [...UNMAPPED]]) {
    const cr = fakeCentralReach();
    cr.labels.set("2001", held);
    const mapped = mapCase({ dealstage: STAGE.Ongoing, case_status: "" });
    await updateClientMetadata("2001", {}, {
      requiredLabelIds: mapped.requiredLabelIds,
      managedLabelIds: mapped.managedLabelIds,
      labelReadBackDelayMs: 0
    });
    assert.deepEqual(sorted(cr.labels.get("2001")), sorted(held));
  }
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

test("[12/04 stage labels] through the worker: Ongoing (Warm), then case_status blanked and the stage moved: the main and stage labels held stay and the warning is logged; once case_status is set again both are managed again", async () => {
  const context = linkedContext("Ongoing", "Warm");
  await moveTo(context, "Ongoing-2nd BT Needed", "Warm");
  assert.deepEqual(heldStageLabels(context.cr), sorted([ACTIVE_CLIENT, ONGOING, ONGOING_2ND_BT]));

  const logs = [];
  context.runCase = (record) =>
    runClientSyncWorkflow({ dealId: "deal-1", source: "hubspotWorkflow" }, clientWorkflowDeps({ record, logs }));
  const result = await moveTo(context, "Paused", "");
  assert.equal(result.status, "success");
  // Active Client, Ongoing and its child stay; In-Active Client and Paused are not added.
  assert.deepEqual(heldStageLabels(context.cr), sorted([ACTIVE_CLIENT, ONGOING, ONGOING_2ND_BT]));
  const warned = logs.filter((entry) => entry.meta?.code === CASE_STATUS_BLANK_STAGE_LABELS_SKIPPED);
  assert.equal(warned.length > 0, true);
  for (const entry of warned) {
    assert.equal(entry.level, "warn");
    assert.equal(entry.meta.property, "case_status");
    assert.equal(entry.meta.status, "blank");
    assert.equal(JSON.stringify(entry.meta).includes("Rivera"), false);
  }

  context.runCase = runCase;
  await moveTo(context, "Paused", "Cold");
  assert.deepEqual(heldStageLabels(context.cr), sorted([IN_ACTIVE_CLIENT, PAUSED]));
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
  // 12/04 Zeke (rule 7): Paused takes In-Active Client even with case_status Warm.
  assert.deepEqual(heldStageLabels(cr), sorted([IN_ACTIVE_CLIENT, PAUSED]));
});

// --- 12/11 Zeke: the ten stages with no workbook label ---
// Eight stages (rule 4, by decision): the main label from case_status plus the staffing label from
// staffing_status, no stage label. Disqualified and Closed Lost (rule 8): In-Active Client only.
// A blank case_status: rule 6 on all ten (no main or stage label managed). Staffing: as always on
// the eight; never on Disqualified and Closed Lost (rule 9, 12/11 QM), blank case_status included.

const X_97153 = 1156747;
const SERVICES_97151 = 1156743;
const RETIRED_STAFFING = [1156744, 1156745];
const STAFFING_SENT = { "Pending 97151 Services": 1156742, "97151 Services": SERVICES_97151, "Staffed 97153": STAFFED_97153, "X 97153": X_97153 };
const STAFFING_VALUES = [
  ...Object.keys(STAFFING_SENT),
  "Pending 97153 Services", "Starting 97153 Services", // retired: never sent
  ""
];
const EIGHT_STAGES = [
  "Intake Complete", "Service Ready w/Start Date", "Restaffing-BT to be Replaced", "Restaffing-BCBA AND BT Needed",
  "Restaffing-Service Ready", "Restaffing- Service Ready w/Start Date", "Restaffing-New BCBA Service Ready",
  "Restaffing- First Three Days"
];
const INACTIVE_ONLY = ["Disqualified", "Closed Lost"];

test("[12/11 ten stages] the constants: Disqualified and Closed Lost are the rule-8 stages, the main label is forced (to confirm), and none of the ten is in the stage-label table", () => {
  assert.deepEqual([...INACTIVE_ONLY_STAGE_IDS], ["1136629070", "closedlost"]);
  assert.equal(INACTIVE_ONLY_STAGES_FORCE_MAIN_LABEL, true);
  for (const name of [...EIGHT_STAGES, ...INACTIVE_ONLY]) {
    assert.equal(Object.hasOwn(CASE_STAGE_LABELS, STAGE[name]), false, name);
  }
  assert.equal(CASE_STAGE_LABEL_GROUP_IDS.length, 15, "the group is unchanged");
});

for (const name of [...EIGHT_STAGES, ...INACTIVE_ONLY]) {
  const inactiveOnly = INACTIVE_ONLY.includes(name);
  for (const caseStatus of ["Warm", "Cold", ""]) {
    test(`[12/11 ten stages][CL3][CL4][BR19] ${name} with case_status ${caseStatus || "blank"}, every staffing_status: ${
      caseStatus === "" ? (inactiveOnly ? "no main or stage label managed, no staffing label (rule 9)" : "no main or stage label managed, staffing label as staffing_status")
        : inactiveOnly ? "In-Active Client only" : "main label from case_status + staffing label, no stage label"}`, () => {
      for (const staffingStatus of STAFFING_VALUES) {
        const mapped = mapCase({ dealstage: STAGE[name], case_status: caseStatus, staffing_status: staffingStatus });
        const staffing = STAFFING_SENT[staffingStatus];
        const main = caseStatus === "" ? null : inactiveOnly ? IN_ACTIVE_CLIENT : MAIN[caseStatus];
        const sendsStaffing = !inactiveOnly;
        const expected = [ALL_CLIENTS, main, sendsStaffing ? staffing : null].filter(Boolean);
        assert.deepEqual(mapped.requiredLabelIds, expected, `${name} / ${caseStatus} / ${staffingStatus}`);
        for (const id of [...STAGE_GROUP, ...RETIRED_STAFFING]) {
          assert.equal(mapped.requiredLabelIds.includes(id), false, `${id} never sent`);
        }
        // Staffing labels (sent and retired) stay managed in every case, so a held one not required is removed.
        for (const id of [...Object.values(STAFFING_SENT), ...RETIRED_STAFFING]) {
          assert.equal(mapped.managedLabelIds.includes(id), true, `${id} managed`);
        }
        // Rule 6 (blank) is unchanged: main labels and the stage group are left out of the managed list.
        for (const id of [ACTIVE_CLIENT, IN_ACTIVE_CLIENT, ...STAGE_GROUP]) {
          assert.equal(mapped.managedLabelIds.includes(id), caseStatus !== "", `${id} managed only with case_status set`);
        }
        const codes = mapped.warnings.map((warning) => warning.code)
          .filter((code) => code === CASE_STATUS_STAGE_MISMATCH || code === CASE_STATUS_BLANK_STAGE_LABELS_SKIPPED);
        assert.deepEqual(codes,
          caseStatus === "" ? [CASE_STATUS_BLANK_STAGE_LABELS_SKIPPED]
            : inactiveOnly && caseStatus === "Warm" ? [CASE_STATUS_STAGE_MISMATCH] : []);
      }
    });
  }
}

test("[12/11 ten stages][BR21] Disqualified / Closed Lost with case_status Warm: the mismatch warning says the main label follows the stage and carries no value", () => {
  for (const name of INACTIVE_ONLY) {
    assert.deepEqual(stageWarnings(mapCase({ dealstage: STAGE[name], case_status: "Warm" })), [{
      code: CASE_STATUS_STAGE_MISMATCH,
      property: "case_status",
      status: "expected_Cold",
      message: "case_status does not match the Case stage; the main label follows the stage."
    }]);
  }
});

// Removal on entry: a client holding the labels of the stage it came from, plus unmapped labels.
for (const name of EIGHT_STAGES) {
  test(`[12/11 ten stages][BR19] into ${name} (Warm, Staffed 97153) from Ongoing-2nd BT Needed: Ongoing and its child go, Active Client and Staffed 97153 stay, unmapped labels stay`, async () => {
    const cr = fakeCentralReach();
    cr.labels.set("2001", [...UNMAPPED, ACTIVE_CLIENT, ONGOING, ONGOING_2ND_BT, X_97153, RETIRED_STAFFING[1]]);
    const mapped = mapCase({ dealstage: STAGE[name], case_status: "Warm", staffing_status: "Staffed 97153" });
    await updateClientMetadata("2001", {}, {
      requiredLabelIds: mapped.requiredLabelIds,
      managedLabelIds: mapped.managedLabelIds,
      labelReadBackDelayMs: 0
    });
    assert.deepEqual(sorted(cr.labels.get("2001")), sorted([...UNMAPPED, ACTIVE_CLIENT, STAFFED_97153]));
  });
}

for (const name of INACTIVE_ONLY) {
  for (const caseStatus of ["Warm", "Cold"]) {
    test(`[12/11 ten stages][BR19] into ${name} (case_status ${caseStatus}, staffing_status X 97153) from Ongoing: Active Client, Ongoing and every staffing label go; In-Active Client added; unmapped labels stay`, async () => {
      const cr = fakeCentralReach();
      cr.labels.set("2001", [...UNMAPPED, ACTIVE_CLIENT, ONGOING, FIRST_THREE_DAYS, X_97153, RETIRED_STAFFING[0]]);
      const mapped = mapCase({ dealstage: STAGE[name], case_status: caseStatus, staffing_status: "X 97153" });
      await updateClientMetadata("2001", {}, {
        requiredLabelIds: mapped.requiredLabelIds,
        managedLabelIds: mapped.managedLabelIds,
        labelReadBackDelayMs: 0
      });
      assert.deepEqual(sorted(cr.labels.get("2001")), sorted([...UNMAPPED, IN_ACTIVE_CLIENT]));
    });
  }

  test(`[12/11 ten stages][BR19] ${name} with a blank case_status: rule 6 unchanged, a held Active Client and Ongoing stay; rule 9: Staffed 97153 is not added and the held X 97153 is removed`, async () => {
    const cr = fakeCentralReach();
    cr.labels.set("2001", [...UNMAPPED, ACTIVE_CLIENT, ONGOING, X_97153]);
    const mapped = mapCase({ dealstage: STAGE[name], case_status: "", staffing_status: "Staffed 97153" });
    await updateClientMetadata("2001", {}, {
      requiredLabelIds: mapped.requiredLabelIds,
      managedLabelIds: mapped.managedLabelIds,
      labelReadBackDelayMs: 0
    });
    assert.deepEqual(sorted(cr.labels.get("2001")), sorted([...UNMAPPED, ACTIVE_CLIENT, ONGOING]));
  });
}

test("[12/11 ten stages][BR19] through the worker: Ongoing (Warm) to Disqualified (Warm) to Closed Lost (Cold) to Intake Complete (Warm): In-Active Client only on the two, Active Client back on Intake Complete with no stage label", async () => {
  const context = linkedContext("Ongoing", "Warm");
  await moveTo(context, "Ongoing", "Warm");
  assert.deepEqual(heldStageLabels(context.cr), sorted([ACTIVE_CLIENT, ONGOING]));
  await moveTo(context, "Disqualified", "Warm");
  assert.deepEqual(heldStageLabels(context.cr), [IN_ACTIVE_CLIENT]);
  await moveTo(context, "Closed Lost", "Cold");
  assert.deepEqual(heldStageLabels(context.cr), [IN_ACTIVE_CLIENT]);
  await moveTo(context, "Intake Complete", "Warm");
  assert.deepEqual(heldStageLabels(context.cr), [ACTIVE_CLIENT]);
  assert.equal(context.cr.labels.get("2001").includes(STAFF_LABEL), true, "unmapped kept");
});

// --- 12/11 Zeke (QM, rule 9): no staffing label on Paused, Discharged, Disqualified, Closed Lost ---
// "staffing_status is blank on Paused, Disqualified, Discharged, Closed Lost and the Cleanup stages;
// send no staffing label for those." A sync can run before the Stage Detail workflow blanks
// staffing_status, so the code sends none on these four whatever staffing_status and case_status
// hold. The main and stage labels are as before; the staffing labels stay managed (a held one goes).

const NO_STAFFING_STAGES = [
  // [name, stage labels with a filled case_status]
  ["Paused", [PAUSED]],
  ["Discharged", [DISCHARGED]],
  ["Disqualified", []],
  ["Closed Lost", []]
];
const ALL_STAFFING_IDS = [...Object.values(STAFFING_SENT), ...RETIRED_STAFFING];

test("[12/11 QM rule 9] the constant: exactly Paused, Discharged, Disqualified and Closed Lost; no Cleanup stage (skipped before mapping)", () => {
  assert.deepEqual([...NO_STAFFING_LABEL_STAGE_IDS].sort(), NO_STAFFING_STAGES.map(([name]) => STAGE[name]).sort());
  for (const id of CASE_EXCLUDED_STAGE_IDS) {
    assert.equal(NO_STAFFING_LABEL_STAGE_IDS.includes(id), false, id);
  }
});

for (const [name, stageLabels] of NO_STAFFING_STAGES) {
  for (const caseStatus of ["Warm", "Cold", "", " "]) {
    test(`[12/11 QM rule 9][CL4] ${name} with case_status ${JSON.stringify(caseStatus)}, every staffing_status: no staffing label is required; the main and stage labels are unchanged; the staffing labels stay managed`, () => {
      const blank = caseStatus.trim() === "";
      for (const staffingStatus of STAFFING_VALUES) {
        const mapped = mapCase({ dealstage: STAGE[name], case_status: caseStatus, staffing_status: staffingStatus });
        const where = `${name} / ${JSON.stringify(caseStatus)} / ${staffingStatus}`;
        assert.deepEqual(mapped.requiredLabelIds, blank ? [ALL_CLIENTS] : [ALL_CLIENTS, IN_ACTIVE_CLIENT, ...stageLabels], where);
        for (const id of ALL_STAFFING_IDS) {
          assert.equal(mapped.requiredLabelIds.includes(id), false, `${where}: ${id} not sent`);
          assert.equal(mapped.managedLabelIds.includes(id), true, `${where}: ${id} managed`);
        }
        assert.equal(stageLabelsFor(STAGE[name], caseStatus).sendsStaffingLabel, false, where);
      }
    });
  }

  test(`[12/11 QM rule 9][BR19] ${name} (case_status Cold, staffing_status Staffed 97153) on a client holding X 97153 and Pending 97151 Services: both are removed, none is added; main and stage labels as before`, async () => {
    const cr = fakeCentralReach();
    cr.labels.set("2001", [...UNMAPPED, IN_ACTIVE_CLIENT, ...stageLabels, X_97153, STAFFING_SENT["Pending 97151 Services"]]);
    const mapped = mapCase({ dealstage: STAGE[name], case_status: "Cold", staffing_status: "Staffed 97153" });
    await updateClientMetadata("2001", {}, {
      requiredLabelIds: mapped.requiredLabelIds,
      managedLabelIds: mapped.managedLabelIds,
      labelReadBackDelayMs: 0
    });
    assert.deepEqual(sorted(cr.labels.get("2001")), sorted([...UNMAPPED, IN_ACTIVE_CLIENT, ...stageLabels]));
  });
}

test("[12/11 QM rule 9] every other mapped stage still sends the staffing label from staffing_status, and stageLabelsFor sets no sendsStaffingLabel there", () => {
  const guarded = new Set(NO_STAFFING_STAGES.map(([name]) => STAGE[name]));
  let checked = 0;
  for (const [stageId, name] of PIPELINE) {
    if (guarded.has(stageId)) continue;
    for (const caseStatus of ["Warm", "Cold", ""]) {
      for (const [staffingStatus, id] of Object.entries(STAFFING_SENT)) {
        const mapped = mapCase({ dealstage: stageId, case_status: caseStatus, staffing_status: staffingStatus });
        assert.equal(mapped.requiredLabelIds.includes(id), true, `${name} / ${caseStatus} / ${staffingStatus}`);
        assert.equal(Object.hasOwn(stageLabelsFor(stageId, caseStatus), "sendsStaffingLabel"), false, name);
        checked += 1;
      }
    }
  }
  assert.equal(checked, 28 * 3 * 4);
});
