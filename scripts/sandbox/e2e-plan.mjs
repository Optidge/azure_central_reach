// OUT OF DATE (marked 2026-12-27): this plan still tests the rules from before 12/22. Don't run it until it is
// converted. The current rules are in README.md ("The create signal") and src/lib/syncEligibility.mjs. Wrong here:
//   - Create triggers: it uses `send_to_onboarding` and `enter_in_central_reach`, which src no longer reads.
//   - Placeholders: it expects people created Inactive and set to "Yes - Generic". Everyone now enters Active.
//   - Status: it expects a BT/RBT never to be deactivated and nobody to be re-activated. `entered_in_centralreach`
//     now sends both changes to CentralReach (src/lib/employeeStatus.mjs).
//   - Case backup clock: it uses `entered_in_centralreach_at`. The default is now `hs_v2_date_entered_1213733979`.
//
// The E2E plan as data: E2E-RUN-SHEET-2026-11-25.md (Revision 3 block, then Revision 2, then the body) and
// E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md (Revision 3; section 10 wins over sections 1 to 9) plus its
// "Required fields check (2026-11-25)" and REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md, with Zeke's
// rulings of 2026-11-25 winning over all of them: Case: Guardian Contact first; employee: the BCBA / BT/RBT
// record first, with its email (a sandbox workflow creates the employee Contact; the script creates none,
// Zeke's correction of 2026-11-25); no employee created with a Workday ID
// (the Workday ID is an UPDATE test); no workflow switched off, no gate box ticked, no record gate
// re-ticked; fresh records of this run only. One source of truth for the create values, the U1 values,
// the pushes, the checks, the required fields and the CentralReach expectations, imported by
// create-test-records.mjs (writes) and check-cr-record.mjs (reads).
//
// DATA AND PURE FUNCTIONS ONLY. No I/O, no credentials, no network. Tested offline by
// scripts/sandbox/e2e-plan.test.mjs (picked up by `npm test`).
//
// GATE holds what the tester reads at the gate (run sheet section 3). A null entry is "not read yet":
// every write that needs it is HELD (refused in --write mode) until it is filled here.
//
// The expectation rules are written out from the guide and the build package, not imported from
// src/, so the check does not prove the code against itself.
//
// 12/04 rules (Zeke; NOTES HANDOFF-CURRENT-STATE-2026-12-04 "Rules decided 12/04"), applied here:
//   - BCBA and BT/RBT are created when `send_to_credentialing` = Yes (ENTRY); the Case is unchanged.
//     12/11 (Danny; Zeke "a"): replaced by `send_to_onboarding` = true (stored "true", label Yes) in the HubSpot
//     workflows. 12/15 (Zeke Messages 6, 7, 9): a create needs Sandbox Test = True plus the record's own trigger
//     (Case enter_in_central_reach = Yes; BCBA / BT/RBT send_to_onboarding = true); centralreach_creates_only is no
//     longer the create gate. The update gate centralreach_updates_only is unchanged (ticked by the promote workflows).
//   - External System ID = the HubSpot record ID on every employee create, never changed afterwards; a
//     filled `workday_id` goes to CentralReach employee field 148668 (no waiting outcome, no replace step).
//   - Rule 5.4: only WORKDAY_ID_MISMATCH still errors; the checklist tick is a success with a Q-070 log line.
//   - Workday IDs: 7 digits starting 1 or 2; an off-format value is sent with a warning (not an error).
//   - Employee date of birth: a real date; blank on a create is an error before the create.
//   - Care Coordinator = the record owner (owners API) on Case 138851 and BCBA 140495; cleared when the
//     owner is removed (Zeke, later 12/04: no special clear for a deactivated owner); nothing for a BT/RBT.
//   - Medicaid ID sent as "<ID> <ST>" with `referring_provider_medicaid_id_state` (141233; format confirmed 12/04).
//   - Case stage labels: the 15 stage-label IDs are one group, set from the current `dealstage` alone; none at all
//     while `case_status` is blank (Zeke, later 12/04).
//   - Case backup create wait for the sandbox test: 10 minutes (CASE_BACKUP_CREATE_WAIT_MINUTES).
//   - A second HubSpot record with a linked record's Workday ID stops with ANOTHER_HUBSPOT_RECORD_LINKED.

// ---- Portals, object types, properties ----
export const SANDBOX_PORTAL = "52311591";
export const PRODUCTION_PORTAL = "50317927";
export const TYPES = Object.freeze({ deal: "0-3", contact: "0-1", bcba: "2-72890322", bt: "2-72890325" });
export const TEAM_MEMBER_TYPE = "2-72890324";
export const HISTORY_LOG_TYPE = "2-72890328";
export const OWNER_ID = "161391908";
export const RECORD_GATE = "sandbox_test_field";
export const CREATES_BOX = "centralreach_creates_only";
export const UPDATES_BOX = "centralreach_updates_only";
// Decision 2 (Zeke 2026-11-25): the scripts never set either box; the workflows (or Zeke by hand) do.
export const GATE_BOXES = Object.freeze([CREATES_BOX, UPDATES_BOX]);
// The create trigger the sandbox workflows enrol on (12/11, Danny; Zeke "a": replaces send_to_credentialing): BCBA
// and BT/RBT `send_to_onboarding` (enumeration; BCBA option true=Yes, BT/RBT true=Yes and NA=NA, read 12/11) = the
// stored value "true"; the Case `enter_in_central_reach` multi-checkbox contains Yes (unchanged). 12/15: the integration
// reads these triggers as the create signal (with the record gate); the creates box is no longer read on a create.
// 12/22: src no longer reads these three (src/lib/syncEligibility.mjs has the new create signals). This plan is the 12/16
// run and must be given the new triggers before it is run again.
export const ENTRY = Object.freeze({ deal: "enter_in_central_reach", bcba: "send_to_onboarding", bt: "send_to_onboarding" });
const ENTRY_YES = "Yes";
export const EMPLOYEE_ENTRY_YES = "true";
// The value that asks for a create, per object: the Case "Yes" (a token of the multi-checkbox), employees "true".
export const entryYesOf = (object) => (object === "deal" ? ENTRY_YES : EMPLOYEE_ENTRY_YES);
// The employee trigger replaced on 12/11 as the ENROLMENT trigger. QF closed (chat 10b, ledger SH-01 / R01): the sandbox
// create webhook flows (1928012921 BCBA, 1927972219 BT/RBT) enrol on send_to_onboarding = true but their only webhook
// branch still needs send_to_credentialing contains Yes, and the creates-box flows (1936137336, 1936103012) enrol on
// send_to_credentialing = Yes (12/15: the creates box is ticked by the workflows but the code no longer reads it for a create;
// create = record gate sandbox_test_field + the entity trigger). So every BCBA / BT/RBT create body or trigger edit that asks for a create writes BOTH
// (EMPLOYEE_ENTRY_PROPS), on the run's New York day (runDayProblem: the same US/Eastern day as the create).
export const REPLACED_EMPLOYEE_ENTRY = "send_to_credentialing";
export const EMPLOYEE_CREDENTIALING_YES = "Yes";
// The properties one employee create (or its later trigger edit) writes together (ledger SH-01, R01).
export const EMPLOYEE_ENTRY_PROPS = Object.freeze({ send_to_onboarding: EMPLOYEE_ENTRY_YES, [REPLACED_EMPLOYEE_ENTRY]: EMPLOYEE_CREDENTIALING_YES });
// The employees' old create signal. 12/04: no longer read as a create signal (X04-2, which showed it does not create,
// was removed by the 12/11 pruning). Zeke 12/18 (src/lib/enteredInCentralReach.mjs): read again as a status. A linked
// employee marked "No- Made Inactive" gets no CentralReach call (skipped made_inactive; BR12 / TK-10 sets it on the NY-W
// BT/RBT 1); "Yes - Generic" still updates. The integration writes "Yes - Generic" when it creates a BT/RBT placeholder
// (TK-22) and "Yes" when it activates a placeholder or creates an employee with its start date known (TK-23, BK-20).
// The BCBA property holds only "Yes" (sandbox and production read 12/19): no BCBA gets "Yes - Generic" or can be marked
// "No- Made Inactive" (BK-19 UNIT-ONLY).
export const OLD_EMPLOYEE_ENTRY = "entered_in_centralreach";
export const ENTERED_GENERIC = "Yes - Generic";
export const ENTERED_ACTIVE = "Yes";
export const ENTERED_MADE_INACTIVE = "No- Made Inactive";
export const CHECKLIST = Object.freeze({ bcba: "bcba_in_cr_checklist", bt: "btrbt_in_cr_checklist" });
// 12/04 (rule 5.4, Q-070): ticking this option never causes an error or a waiting outcome; while CentralReach
// holds the record ID (or the Workday ID is blank) it adds a Q-070 info log line and the run is a success.
export const CHECKLIST_WORKDAY = "External System ID";
export const CR_ID_PROPERTY = Object.freeze({ deal: "client_id_number", bcba: "employee_id", bt: "employee_id" });
export const LINK_PROPERTY = Object.freeze({ deal: "central_reach_link_to_client", bcba: "central_reach_record_link", bt: "central_reach_link_to_rt_rbt" });
export const NAME_PROPERTY = Object.freeze({ deal: "dealname", bcba: "bcba_name", bt: "bt_name", contact: "lastname" });
// The stage property per object. Custom objects with a pipeline use hs_pipeline_stage (assumption: the
// push's property check reports NOT FOUND before any write if the sandbox names it otherwise).
export const STAGE_PROPERTY = Object.freeze({ deal: "dealstage", bcba: "hs_pipeline_stage", bt: "hs_pipeline_stage" });
// 12/16 (field-format reviews: BCBA N4, BT/RBT R4): each object has ONE pipeline (sandbox GET /crm/v3/pipelines 12/16:
// deals default, BCBA 855656544, BT/RBT 822050166). No BT/RBT and 2 of 19 BCBAs hold a pipeline, and no employee stage was
// ever set by the API, so every BCBA / BT/RBT stage edit also sends its object's only pipeline (withPipeline). A Case always
// sits in the one deal pipeline (HubSpot puts every deal there), so a Case stage edit sends none. Format only.
export const PIPELINE_PROPERTY = Object.freeze({ deal: "pipeline", bcba: "hs_pipeline", bt: "hs_pipeline" });
export const OBJECT_PIPELINE = Object.freeze({ deal: "default", bcba: "855656544", bt: "822050166" });
const PIPELINE_ADDED_FOR = Object.freeze(["bcba", "bt"]);
// A props map with the object's only pipeline added next to a non-blank stage (pure; any other map is returned as is).
export function withPipeline(object, props = {}) {
  const stage = STAGE_PROPERTY[object];
  if (!PIPELINE_ADDED_FOR.includes(object) || !props || !(stage in props) || PIPELINE_PROPERTY[object] in props) return props;
  const v = props[stage];
  if (v === undefined || v === null || (typeof v === "string" && !v.trim())) return props;
  return { ...props, [PIPELINE_PROPERTY[object]]: OBJECT_PIPELINE[object] };
}
// Run rule 1 (Zeke 2026-12-15, settle.mjs): a stage update = a Case or employee stage, Send to Credentialing / Onboarding /
// Entered, Inactive, case_status, or a trigger write a workflow turns into a stage move (movesTo). After each one the push
// pauses SETTLE_FIRST_WAIT_MS before its next edit. Send to Onboarding with Send to Credentialing in one body is ONE
// stage update (the create trigger pair, R7-B1). Review 12/15: the employee start-date properties are status moves too
// (src/constants/hubspot.mjs EMPLOYEE_START_DATE_PROPERTIES: filling one sets a placeholder Active; Zeke 12/18: on a BT/RBT
// also with the Inactive signal on, INS-X1; on a BCBA the signal keeps it false, INS-X1 (2)).
export const EMPLOYEE_ACTIVATION_PROPERTIES = Object.freeze(["final_confirmed_start_date_1", "final_confirmed_start_date_2", "ucaba_email_address"]);
export const STAGE_UPDATE_PROPERTIES = Object.freeze([...new Set([...Object.values(STAGE_PROPERTY), ...Object.values(ENTRY), REPLACED_EMPLOYEE_ENTRY,
  OLD_EMPLOYEE_ENTRY, "inactive", "case_status", ...EMPLOYEE_ACTIVATION_PROPERTIES])]);
export const isStageUpdateEdit = (e) => (e?.batch ?? [e]).some((m) => Boolean(m?.entry || m?.movesTo ||
  Object.keys(m?.props ?? {}).some((k) => STAGE_UPDATE_PROPERTIES.includes(k))));
// src/constants/hubspot.mjs:75-83 (CASE_EXCLUDED_STAGE_IDS): a Case there is skipped (C-5, CU-5).
export const EXCLUDED_CASE_STAGES = Object.freeze(["1383894301", "1383894303", "1383894302", "1332962645"]);
export const TEST_MARKER = "Azure Test";
// Zeke 2026-12-16: "We're starting with brand new records today. Disregard any records built from this time stamp of
// 12:32 PM of 12/16" (12:32 PM CST). A sandbox record created before RUN_CUTOFF is outside this run: the fresh-record
// checks and the census ignore it (counted, never a STOP, never written: the run window starts later still).
export const RUN_CUTOFF = "2026-12-16T18:32:00Z";
export const beforeRunCutoff = (createdAt) => Number.isFinite(Date.parse(createdAt ?? "")) && Date.parse(createdAt) < Date.parse(RUN_CUTOFF);
// HubSpot Contacts are unique by email and the BCBA / BT/RBT workflow makes the Contact from the record email, so every
// email this run writes carries RUN_TAG: none can resolve to a record made before the cutoff.
// 12/16 (W1 stop 2): BCBA bcba_name and BT/RBT bt_name are unique-value properties (hasUniqueValue, sandbox GET 12/16),
// and HubSpot's uniqueness ignores the run cutoff: the 11-25 records hold the untagged names. So the BCBA and BT/RBT
// display names end in RUN_TAG too (NAME_TAG). src no longer reads either name (CentralReach gets first_name + last_name).
export const RUN_TAG = "1216";
const EMAIL_AT = `_${RUN_TAG}@optidge.com`;
const NAME_TAG = ` ${RUN_TAG}`;

// Sandbox workflows (run sheet G0-5, G0-6, G0-15). CREATES_WORKFLOWS: the "CR creates after cutover" flows that
// tick centralreach_creates_only (12/11 plan: BCBA / BT/RBT on send_to_onboarding = true, with the test list; the 12/11
// GET re-read still showed send_to_credentialing = Yes (rev 5, 12/04), so the create bodies write both boxes). 12/15:
// the tick is no longer a create gate and no check judges it; G0-5 still reads the flows (the promote segments name
// "creates = Yes", matrix BR4-P), and PROMOTE-TICK-<row> judges the updates-box tick that every update leg needs.
export const CREATES_WORKFLOWS = Object.freeze({ deal: "1936103707", bcba: "1936137336", bt: "1936103012" });
// The employee create webhook flows (12/04 state file "Sandbox state"; 12/11: branch 1 moves to send_to_onboarding =
// true, done in HubSpot by Zeke / Danny): branch 1 send_to_credentialing = Yes + test
// list, branch 2 centralreach_creates_only = true; re-enrolment on with no trigger property listed. 12/15: row REENROL
// (re-enrolment after a create-gate skip) has no live check any more (no create gate box); matrix REENROL REMOVED 12/15.
export const CREATE_WEBHOOK_WORKFLOWS = Object.freeze({ bcba: "1928012921", bt: "1927972219" });
// The dynamic test segments (sandbox_test_field = true) the 12/04 workflows carry.
export const TEST_SEGMENTS = Object.freeze({ deal: "1463", bcba: "1464", bt: "1465" });
export const PROMOTE_WORKFLOWS = Object.freeze({ deal: "1935391552", bcba: "1935383679", bt: "1935391616" });
export const DAILY_COUNTER_REFRESH = "1925725367";
// Record owners (12/04 rule 3: the Care Coordinator is the owner, read through the owners API). OWNER_ID owns every
// created Case and BCBA; OWNER_U1 is the U1 owner on NY-W (U-49, B11-4); OWNER_CHANGE the E7-OWNER owner change.
export const OWNER_CHANGE = "28317035";
export const OWNER_U1 = "167266469";

// Association type IDs from the Case (src/lib/config.mjs:107-119, sandbox block).
// FZ-5 = a (Zeke 12/11): the Case -> BCBA Supervising 247 association limit, raised for E7-RULES-b (CO-4, LV-05) on
// Zeke's yes at that step (the flag below), then restored to 1. Path from ledger F-10 (NOT PROVEN until run).
export const SUPERVISING_LIMIT = Object.freeze({ from: "0-3", to: "2-72890322", typeId: 247, category: "USER_DEFINED", raised: 3, restored: 1,
  path: "/crm/associations/2026-09/definitions/configurations/0-3/2-72890322" });
export const FZ5_YES_FLAG = "--fz5-zeke-yes";
export const ASSOC = Object.freeze({
  supervising: 247, ia: 223, re: 229, potentialIa: 251, potentialSupervising: 249, primaryBt1: 238, primaryBt2: 240,
  potentialBt1: 242, previousIa: 235, potentialBt2: 218, sub: 217, outgoingSub: 221, outgoingSupervising: 253,
  onLeave: 233, outgoingBt1: 244, outgoingBt2: 236, gradPermit: 227, parentGuardian: 3
});
// Zeke 12/19 (C11): HubSpot allows one IA BCBA per Case (223; userEnforcedMaxToObjectIds 1, sandbox and production), so at
// U1 BCBA 2 takes IA over from BCBA 1. A label edit carrying `takesOver: { from, labels }` declares that the per-Case
// release planLabelChange makes from `from` is intended (the push pre-flight prints it as PLAN, not FAIL) and the model
// drops those labels from `from`. The two-name 131314 join is UNIT-ONLY: not a real path in HubSpot.
export const IA_TAKEOVER = Object.freeze({ from: "bcba", labels: Object.freeze([ASSOC.ia]) });
// The labels the expectation model reads (C11, C12, C13, C14). Any other label on a Case pair makes
// the association-derived rows SKIP (compare by hand with the row's matrix expectation).
const MODELLED_ASSOC = new Set([247, 223, 229, 251, 249, 238, 240, 242, 235, 218]);

// ---- GATE: read by the tester at the gate; null = not read (writes that need it are HELD) ----
export const GATE = Object.freeze({
  // G0-12: per set, the payor-status property values that make the workflow "BCBA Credentialing - Payor
  // Credentialed -> Insurance Labels (NY/NJ/CO)" give CREDENTIAL_PLAN (create) and CREDENTIAL_PLAN_U1 (u1):
  //   { NYW: { create: { <status property>: "<value>", ... }, u1: { ... } }, COW: ..., NJW: ..., NJB: { create } }
  // null: --e2e-sets --write and E4-U1W are refused ("G0-12 not done"). No direct LABEL write, ever (the CentralReach
  // labels come from the integration); the credential PROPERTIES are written by script where a removal is needed (below).
  // Read 2026-11-25 from flow 1925724481 (custom code: "Credentialed" by value or option label; NY Medicaid's
  // internal value is "Credentialing"; MODE add_only, so u1 removals cannot come from statuses: NYW / COW u1 is {} (no status
  // write). Ledger B-R18 / BC-R16c (chat 11): the removals are no longer hand edits at E4.4: E4-U1W writes the U1 option
  // list of ny_insurance_labels / co_insurance_labels by script (a workflowValue edit) and the check reads it back (that the
  // add_only payor flow does not re-add a removed option is NOT PROVEN: the read-back decides). NJW / NJB u1 stays null (no U1 payor step).
  // NJW / NJB (Zeke 2026-11-25: the sandbox gets no NJ Aetna / Cigna status properties, "we won't include them
  // for now"): Aetna and Cigna left the NJ credential lists; the statuses give what remains (MCD-NJ, Horizon-NJ).
  // nj_medicaid__status and nj_horizon__status exist on the BCBA (sandbox GET 2026-11-25), as on NYW / COW.
  payorStatusPlan: {
    NYW: { create: { ny_medicaid__status: "Credentialing", ny_cigna__status: "Credentialed", ny_carelon__status: "Credentialed",
      nj_medicaid__status: "Credentialed", nj_horizon__status: "Credentialed" }, u1: {} },
    COW: { create: { enrollment_status__ny_aetna: "Credentialed", co_medicaid__status: "Credentialed", co_cigna__status: "Credentialed",
      co_carelon__status: "Credentialed", nj_medicaid__status: "Credentialed" }, u1: {} },
    // NJW u1: no payor statuses (MODE add_only, as NYW / COW); its U1 credential list now equals create (no-op).
    NJW: { create: { nj_medicaid__status: "Credentialed", nj_horizon__status: "Credentialed" }, u1: null },
    NJB: { create: { nj_medicaid__status: "Credentialed" }, u1: null }
  },
  // G0-15: does a workflow set Case case_status? true: the scripts never write it (create or U1);
  // false: no workflow writes it: written at create and by the plan's edits, and it holds;
  // "onStageMove" (the third state, ledger LB-06; QP 3.3 item 1): workflows write it at create and on every stage move
  // (CASE_STATUS_BY_STAGE), and a script write AFTER the last stage move holds until the next move. The scripts still
  // write it (the create value, QO; the U1 / NJ-8 / LV-40 / LV-34 / LB-13 edits; ledger C-R17), and every main-label verdict
  // is judged on the value read back (--e2e-status) first; null: not read, those writes are HELD.
  // Read 2026-11-25: no enabled Deal flow named case_status (wrong as of 12/11). Sandbox read 2026-12-11 (stage-walk plan
  // section 1): 1925703301 (every dealstage change: Cold on Paused / Disqualified / Discharged / Closed Lost / Lost in the
  // Shuffle, else Warm), 1925723767 (Case created, +1 minute: Warm), 1925710600 (list-based, no segment gate: Warm) and
  // 1925715724 (Sent Application: Warm) write it. "Active" is the label of the stored value Warm.
  caseStatusSetByWorkflow: "onStageMove",
  // G0-15 stage IDs. Pre-filled only where the repo holds the ID (cleanup: src/constants/hubspot.mjs:75-83;
  // Resigned: sandbox-test-matrix.md X01-1); the preflight compares them. "none": the pipeline has none.
  stages: {
    // Live read 2026-11-25 and sandbox read 2026-12-04 (32 stages, none named Cold): the pipeline has no Cold stage: "none".
    // The optional U-19 stage move is skipped with a NOTE; U-19 rides DIS-COLD (E7.1 c2) and, from phase B, the SDI Cases (U-16 / CO-13 removed).
    // Review 12/04 (M1): paused is the Paused stage 1344955718 (caseStageLabels.mjs: label Paused 1052650 under In-Active
    // Client); it was 1341412154, which is "Restaffing- Paused-No BT" (label 1052664), now under its own key.
    firstThreeDays: "1278121498", serviceReady: "1136629068", cold: "none", paused: "1344955718", discharged: "1315313037",
    restaffingPausedNoBt: "1341412154",
    // 12/04 (review S4): a Case stage with no workbook label (not in CASE_STAGE_LABELS): the whole stage group is removed.
    // Read 12/04 (NOTES matrix-inputs-sandbox-2026-12-04.md table 1): 1136629064 "Contact Client", a sandbox stage the code
    // does not map (the existing test Cases sit there); --e2e-preflight confirms it is still outside the label table.
    noLabelStage: "1136629064",
    cleanup1: "1383894301", cleanup2: "1383894303", cleanup3: "1383894302", cleanup4: "1332962645",
    bcbaPaused: "1275697162", bcbaHired: "1363901493", bcbaTerminated: "1344955697", bcbaResigned: "1344955696",
    btTerminated: "1299798140", btResigned: "1299798139",
    // Ledger R89: the BT/RBT Paused and Hired stages (Paused by API; Hired by workflow 1925710511 from Hiring In Process).
    btPaused: "1216507227", btHired: "1275661880", btHiringInProcess: "1263122062",
    // PHASE B (BT/RBT RECORDS script needs; BCBA rows INS-C1 / INS-X1): the Make Inactive stages the signal rows move to.
    btDisqualified: "1263175081", bcbaDisqualified: "1275697163",
    // Zeke 12/16 (R-HIRE): BCBA Hiring In Process, where Send to Onboarding moves a Disqualified BCBA (flow 1925711012).
    bcbaHiringInProcess: "1275697158",
    // 12/04: two IA stages for the stage-label rows (src/mappings/client/caseStageLabels.mjs: production IDs read
    // 2026-12-04, "the sandbox has the same IDs"; --e2e-preflight prints the pipeline to compare).
    initialAssessment: "1213681739", pendingIaAuth: "1348616086",
    // QP 3.3 item 2 (stage-walk plan section 2, sandbox read 2026-12-11): the walk stages (stage-walk.mjs WALK_PLANS).
    intakeComplete: "1213733979", iaInProcess: "1216864594", pendingOngoingAuth: "1348616087", iaComplete: "1263094171",
    srWithStartDate: "1342613895", ongoing: "1310034488", ongoing2ndBt: "1341412767", restaffingBcbaNeeded: "1350979584",
    reassessment: "1348616088", restaffingBtReplaced: "1341581913", restaffingBcbaBt: "1350979585", restaffingSr: "1410598808",
    restaffingSrStart: "1438735105", restaffingNewBcbaSr: "1438735107", restaffingF3d: "1438735106",
    disqualified: "1136629070", closedLost: "closedlost"
  },
  // G0-6: promote segments. BCBA 1496 read by Zeke; Case 1495 and BT/RBT 1497 from the live read 2026-11-25.
  promoteSegments: { deal: "1495", bcba: "1496", bt: "1497" },
  // G0-18 (E11-FORCED-LV18 conditional legs): the unreadable value HubSpot can hold, or false (it
  // cannot: the leg is dropped and its rows are NOT RUN, g018NotRun), or null (not read: the push is HELD).
  // Filled 2026-12-16 from a sandbox read (portal 52311591, property definitions, GET only):
  // - caseGender: Case phi_gender is a select with options male|female only: no unmappable value can be stored.
  // - contactGender: false (12/16, BT/RBT review R2; Zeke 12/16 "test the real sync"). The BT/RBT `gender` is a property
  //   sync (calculated, read-only) from Contact `gender_employee` (history: evaluationType=SYNC, sourcePropertyName=
  //   gender_employee), a select with options male|female only, so no unreadable value can be stored. Contact `gender`
  //   ("Gender Meta", free text, the Lead Ads property) feeds nothing. BT-088 now writes a real gender_employee change.
  // - bcbaGender: BCBA gender_new is a select with options Male|Female only: none can be stored.
  // - guardianEmail: Contact email is text, but HubSpot validates the email format at write. Not tested (no writes
  //   were allowed), so false is the safe choice: a write of a bad email would be refused, not stored.
  // - caseHoursText: Case hours_bt_work_schedule_1 is a number property: it refuses "abc".
  g018: { caseGender: false, contactGender: false, bcbaGender: false, guardianEmail: false, caseHoursText: false },
  // Values the spec leaves open; null = HELD.
  // E7-OWNER.deactivateOwner: the sandbox user Zeke named (12/04 Message D), resolved to its owner ID by a read
  // (NOTES matrix-inputs-sandbox-2026-12-04.md table 4; active, owns no test record yet). The ID only, never an email.
  open: { "E5-BACKUP.d.phone": "303-555-0231", "E7-OWNER.deactivateOwner": "53599323",
    // PHASE B (BCBA BL-ALL, SH-09; FZ-2 a): the label the script adds to the NY-W BCBA at E4.1, chosen from the catalogue
    // read at E1.1 (outside the managed IDs, never one of BL_ALL_NEVER). null = not chosen: --fz2 E4.1 BL-ALL is refused.
    // PHASE C (FZ-2 a, Zeke 12/11): chosen 1052640 (Departments child "Scheduler"; parent 1052613): in the catalogue
    // snapshot, not a parent, not sendable, not on BL_ALL_NEVER. The E1.1 catalogue read must still list it, else STOP.
    "BL-ALL": 1052640 }
});
// What each open value is (gateHold prints it).
const OPEN_READS = Object.freeze({
  "E5-BACKUP.d.phone": "the CO-W Guardian phone for GS-1 b (a 303 area code, 555 exchange, not SSN-shaped)",
  "E7-OWNER.deactivateOwner": "a sandbox owner ID Zeke agrees to deactivate (C10 / B11: the name is still sent, 12/04), given at the step"
});
// What each null GATE entry needs: the read, where to read it, and the value's shape. Every HOLD line names
// the one GATE entry to fill; nothing else in the scripts changes when it is filled (a G0-18 false also drops its
// legs and records its rows NOT RUN: g018Legs / g018NotRun).
const G018_READS = Object.freeze({
  caseGender: "Case (0-3) phi_gender: an option value HubSpot stores that the integration cannot map (CASE-045)",
  contactGender: "Contact (0-1) gender_employee, the source of the BT/RBT gender sync: an option value HubSpot stores that the integration cannot map (BT-088 unreadable-value half)",
  bcbaGender: "BCBA (2-72890322) gender_new: an option value HubSpot stores that the integration cannot map (BCBA-098)",
  guardianEmail: "Contact (0-1) email: a value HubSpot stores that is not a valid email (CASE-050)",
  caseHoursText: 'Case (0-3) hours_bt_work_schedule_1: whether HubSpot stores "abc" (a number property refuses it; CASE-112); give that text, or false'
});
// G0-18 false (12/16): HubSpot cannot hold an unreadable value there, so the leg (the bad value, its paired good edit
// and its skip note) is not run, and its rows are NOT RUN with this reason (check-cr-record prints CHECKS[...].notRun).
// contactGender (12/16): only the unreadable-value half of BT-088 is NOT RUN; its real-sync half runs (E11-FORCED-LV18).
export const G018_ROWS = Object.freeze({ caseGender: ["CASE-045"], contactGender: ["BT-088 (unreadable-value half)"], bcbaGender: ["BCBA-098", "Q8-OPT"],
  guardianEmail: ["CASE-050"], caseHoursText: ["CASE-112"] });
// The reason a G0-18 row is NOT RUN, where Zeke gave his own (12/16).
const G018_NOT_RUN_REASON = Object.freeze({
  contactGender: "gender_employee is a male/female select; no unreadable value can be stored (Zeke 12/16: test the real sync)"
});
export const g018Off = (key, gate = GATE) => gate.g018?.[key] === false;
export const g018NotRunText = (key) => (G018_NOT_RUN_REASON[key] ? `${G018_NOT_RUN_REASON[key]}: NOT RUN`
  : `G0-18 (sandbox read 2026-12-16): HubSpot cannot store the value this leg needs (${G018_READS[key]}): NOT RUN`);
export const g018NotRun = (keys, gate = GATE) => keys.filter((k) => g018Off(k, gate)).flatMap((k) => G018_ROWS[k].map((row) => ({ row, text: g018NotRunText(k) })));
const g018Legs = (key, legs) => (g018Off(key) ? [] : legs);
export const GATE_READS = Object.freeze({
  payorStatusPlan: { gate: "G0-12", read: 'on the sandbox workflow "BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO)" ' +
    "(--e2e-preflight prints it on the \"G0-12 payor\" line with the properties it reads; the actions are read on the workflow screen): " +
    "for every option of CREDENTIAL_PLAN (create) and CREDENTIAL_PLAN_U1 (u1), the BCBA status property and value that make the workflow add it",
  shape: '{ NYW: { create: { "<status property>": "<value>", ... }, u1: { ... } }, COW: { create, u1 }, NJW: { create, u1 }, NJB: { create } }' },
  caseStatusSetByWorkflow: { gate: "G0-15", read: "whether a sandbox workflow sets Case case_status (--e2e-preflight prints the properties named by " +
    'the "G0-15 stage detail" flow and by Daily Counter Refresh 1925725367; confirm on the workflow screen; 12/11: 1925703301, 1925723767, ' +
    "1925710600 and 1925715724 write it)",
  shape: "true (a workflow sets it: no script writes it), false (written at create and by the plan's Warm / Cold edits; no workflow) or " +
    '"onStageMove" (workflows write it at create and on every stage move; a script write after the last move holds until the next one)' },
  stages: { gate: "G0-15", read: '--e2e-preflight prints "G0-15 Case stage <name>: <id>" for the Case stages and "G0-15 bcba stages" / ' +
    '"G0-15 bt stages" for the BCBA and BT/RBT pipelines; take the ID of the stage with that name',
  shape: '"<stage id>", or "none" when the pipeline has no such stage' },
  promoteSegments: { gate: "G0-6", read: '--e2e-preflight prints, for each promote workflow (G0-6 flow 1935391552 Case, 1935391616 BT/RBT), ' +
    'the segment it enrols from ("segments [<id>]" and "segment <id> \"CR promote enrollment - <object>\"")',
  shape: '"<list id>" (BCBA is "1496")' },
  g018: { gate: "G0-18", read: "the property definition (GET /crm/v3/properties/<object type>/<property>, or the property's settings screen)",
    shape: '"<value>", or false when HubSpot cannot hold one (that conditional leg is then dropped)' },
  open: { gate: "spec gap (run sheet E5.3 d names the field, not the value)",
    read: "no read settles it: the orchestrator picks one test value and logs it",
    shape: '"303-555-0831"-style text, or a sandbox owner ID' }
});
// The HOLD text for one null GATE entry, e.g. gateHold("stages", "paused") or gateHold("payorStatusPlan", "NYW", "create").
export function gateHold(key, ...path) {
  const g = GATE_READS[key];
  const where = `GATE.${key}${path.map((p) => (/^[A-Za-z_]\w*$/.test(p) ? `.${p}` : `[${JSON.stringify(p)}]`)).join("")}`;
  const detail = key === "g018" && G018_READS[path[0]] ? ` for ${G018_READS[path[0]]}` : key === "open" && OPEN_READS[path[0]] ? ` for ${OPEN_READS[path[0]]}` : "";
  return `${g.gate} not read: ${g.read}${detail}. Put the value in ${where} in scripts/sandbox/e2e-plan.mjs as ${g.shape}; nothing else changes.`;
}
// `gate` defaults to the live GATE; the offline tests pass a fixture to prove the hold mechanism.
export const PAYOR_STATUS_PLAN = (setId, gate = GATE) => gate.payorStatusPlan?.[setId] ?? null;
export const STAGES = GATE.stages;
// QP 3.3 item 1 (sandbox read 2026-12-11, flow 1925703301, on every dealstage change): the case_status a stage move
// writes: Cold (label Inactive) on Paused, Disqualified, Discharged, Closed Lost and Lost in the Shuffle 1332962645,
// else Warm (label Active). A create value is allowed (QO: the walk Case is created Warm); 1925723767 writes Warm
// about one minute after a Case is created, so a Cold create value does not hold (LB-13: written again after the create).
export const CASE_STATUS_COLD_STAGES = Object.freeze(["1344955718", "1136629070", "1315313037", "closedlost", "1332962645"]);
export const caseStatusByStage = (stageId) => (CASE_STATUS_COLD_STAGES.includes(String(stageId ?? "").trim()) ? "Cold" : "Warm");
// G0-15 says a workflow writes case_status on a stage move (the third gate state, ledger LB-06).
export const caseStatusFollowsStage = (gate = GATE) => gate.caseStatusSetByWorkflow === "onStageMove";
export const PROMOTE_SEGMENTS = GATE.promoteSegments;

// ---- States and sets ----
export const STATES = Object.freeze([
  { name: "New York", code: "NY", city: "New York", area: "212", zip: "1000" },
  { name: "Colorado", code: "CO", city: "Denver", area: "303", zip: "8020" },
  { name: "New Jersey", code: "NJ", city: "Newark", area: "973", zip: "0710" }
]);
const STATE_CODE_BY_NAME = Object.freeze({ "new york": "NY", colorado: "CO", "new jersey": "NJ" });

// 12/02 Zeke: the webhook creates a Case at once; the poller (intakePoller) or the daily sweep (dailySweep)
// creates an unlinked Case with Entered = Yes only as a BACKUP, once its clock is at least the wait old. The
// clock is the Case's entered_in_centralreach_at (a sandbox workflow stamps it when Entered becomes Yes), else
// hs_lastmodifieddate. A backup message before that ends skipped backup_create_not_due: no CentralReach call,
// no HubSpot write. Written out here, not imported from src/ (see the header).
// 12/04 Zeke: the backup create wait for the sandbox test is 10 minutes (app setting CASE_BACKUP_CREATE_WAIT_MINUTES=10;
// was 60 on 12/02). The one constant every backup-create wait and KQL window here comes from; it must equal the app setting.
export const CASE_BACKUP_CREATE_WAIT_MINUTES = 10;
export const CASE_BACKUP_CLOCK_PROPERTY = "entered_in_centralreach_at";
export const BACKUP_CREATE_NOT_DUE = "backup_create_not_due";
export const CASE_BACKUP_SOURCES = Object.freeze(["intakePoller", "dailySweep"]);
// One intakePoller cycle in the rounds (INTAKE_POLLER_SCHEDULE every 5 minutes; the old "two poll cycles (about 10 minutes)").
export const POLL_CYCLE_MINUTES = 5;
// 12/04 Zeke: "The workflow in hubspot that contains a webhook sending the event is what handles the creates. The
// pollers are for back ups only." An unlinked BCBA / BT/RBT with send_to_onboarding = true and the record gate (12/15) is created by the poller or
// the daily sweep only as a BACKUP, once its clock is at least this old (app setting EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES;
// 60 when not set; 10 for the sandbox test). Before that: skipped backup_create_not_due, nothing written; an unreadable
// clock: skipped backup_create_clock_unreadable. Written out here, not imported from src/ (see the header).
export const EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES = 10;
// The employee backup clock, as built in src (employeeSyncWorkflow.mjs; still in review): the record's last
// modification. The ONE place the scripts name it: every edit and workflow tick moves it.
export const EMPLOYEE_BACKUP_CLOCK_PROPERTY = "hs_lastmodifieddate";
export const BACKUP_CREATE_CLOCK_UNREADABLE = "backup_create_clock_unreadable";
// Re-review 12/04 (a): the App Insights `source` of an employee backup create (src intakePollerWorkflow.mjs:110
// pollSource "employeePoller"; the daily sweep "dailySweep"). The Case's backup sources are CASE_BACKUP_SOURCES.
export const EMPLOYEE_BACKUP_SOURCES = Object.freeze(["employeePoller", "dailySweep"]);
// The App Insights `source` of a run that came from a HubSpot workflow webhook (src/functions/hubspotWebhook.mjs:135-153,
// src/lib/serviceBusClient.mjs:117, 145): "hubspotWorkflow". The pollers log employeePoller / intakePoller / dailySweep.
export const WEBHOOK_SOURCE = "hubspotWorkflow";
// 12/04 (NOTES matrix-inputs-sandbox-2026-12-04.md table 3): mapped and must-trigger properties the sandbox UPDATE
// workflows do NOT trigger on. One switch per property: false = no update-workflow trigger; set it to true once Zeke
// adds the trigger. The entry properties (enter_in_central_reach, send_to_onboarding) are triggers of the CREATE
// flows instead (CREATE_FLOW_TRIGGERS). updatePath() reads both.
export const UPDATE_TRIGGER = Object.freeze({
  deal: Object.freeze({ bt_rbt_2_work_schedule: false, service__stateregion_2: false, referral_other: false, enter_in_central_reach: false }),
  bcba: Object.freeze({ date_of_birth: false, personal_email: false, send_to_onboarding: false, send_to_credentialing: false, bcba_in_cr_checklist: false }),
  bt: Object.freeze({ date_of_birth: false, home_apt: false, send_to_onboarding: false, send_to_credentialing: false, btrbt_in_cr_checklist: false })
});
// QF closed: send_to_credentialing is a create-flow property too (the webhook branch and the creates-box flows read it).
export const CREATE_FLOW_TRIGGERS = Object.freeze({ deal: ["enter_in_central_reach"], bcba: ["send_to_onboarding", "send_to_credentialing"], bt: ["send_to_onboarding", "send_to_credentialing"] });
// The path one edit's property changes reach Azure by: "webhook" (an update flow) when any written property has an
// update trigger; else "createFlow" when an entry property is written WITH Yes (the create flow sends it); else, for a
// linked record, "poller" (no workflow sends it; the poller / sweep reads it), and for an unlinked record "none" (an entry
// property set to a non-Yes value sends nothing and nothing creates: last-fix review b). null: not judged.
export function updatePath(object, props = {}, { linked = true } = {}) {
  const names = Object.keys(props).filter((k) => !k.startsWith("$"));
  if (!names.length || !UPDATE_TRIGGER[object]) return null;
  if (names.some((n) => UPDATE_TRIGGER[object][n] !== false)) return "webhook";
  const entryWritten = names.filter((n) => CREATE_FLOW_TRIGGERS[object].includes(n));
  if (entryWritten.some((n) => String(props[n] ?? "").split(";").map((x) => x.trim()).includes(entryYesOf(object)))) return "createFlow";
  return entryWritten.length && !linked ? "none" : "poller";
}
// Re-review 12/04 (c): the timing judges hold only while these app settings equal the plan. The runner reads them back
// with az before E3 (create-test-records.mjs --e2e-preflight prints the commands) and fills the result.
export const AZURE_APP = Object.freeze({ name: "centralreachserverless", resourceGroup: "centralreachintegration" });
export const APP_SETTING_READS = Object.freeze([
  Object.freeze({ name: "EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES", expected: "10", why: "EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES in e2e-plan.mjs (setting read-back; the employee backup create is UNIT-ONLY 12/15)" }),
  // 12/15 (Zeke Q12-3): read back as a setting only; the Case backup create is UNIT-ONLY (no live leg reads it).
  Object.freeze({ name: "CASE_BACKUP_CREATE_WAIT_MINUTES", expected: "10", why: "CASE_BACKUP_CREATE_WAIT_MINUTES in e2e-plan.mjs (setting read-back; WH-503 UNIT-ONLY 12/15)" }),
  Object.freeze({ name: "INTAKE_POLLER_SCHEDULE", expected: "0 */5 * * * *", why: "POLL_CYCLE_MINUTES = 5 (src default is hourly when unset)" })
]);
// 12/15 (Zeke Q12-3): BACKUP_WINDOW_MINUTES and the WH-503 window are removed (no forced webhook failure).

// Spec section 2 table, Revision 3 (10, context), with Zeke's correction of 2026-11-25: "Do not create
// any employees with the Workday IDs." No set employee is created with workday_id; `workday` holds the values
// an UPDATE push sets later (E4-WD). 12/04 (rule 2): the integration sends that value to CentralReach field
// 148668 and never changes the External System ID (the HubSpot record ID). 12/04 (rule 7): the values are 7
// digits starting with 1 or 2 (WORKDAY_ID_FORMAT); U-34 sends an off-format one on purpose.
// Record-first re-run (Zeke 2026-11-25): NYW round 10 and COW round 8 were created Contact-first earlier tonight
// and are never entered; this run creates fresh sets under new rounds in the same state slot (NYW 13, COW 11).
// round-10.json and round-8.json stay untouched for clean-up. NJW 6 and NJB 3 were never created: unchanged.
// stage (12/04, "a dealstage on every test Case"): the GATE.stages key of the Case's stage at create, so its stage
// labels are checked from the create on. COW was meant to be Cold in a Warm stage (the case_status / stage mismatch:
// main label from case_status, stage labels still sent). QP 3.3 item 5 (stage-walk plan 2.0, 12/11 flow read):
// 1925710600 / 1925723767 write Warm about 1 minute after create, and 1925703301 rewrites case_status on every stage
// move, so the create value does not hold: a Cold-in-a-Warm-stage row must write Cold by script after the create (the
// U1 / NJ-8 / LV-40 edits, C-R17) and is read back before its verdict (caseStatusSetByWorkflow "onStageMove"). proves: the requirement IDs (BUILD-PLAN section 9) the set
// proves as a whole; each field's own ID is the row key of expected().
// One set per state (Zeke 12/04: a test record for each state, for each entity): stateCoverage() below.
export const SETS = Object.freeze([
  { id: "NYW", round: 13, state: "New York", createdBy: "webhook", pattern: "A", btType: "BT", bt2Pushed: true, workday: { bt1: "2602941", bcba: "1774195" },
    stage: "initialAssessment", proves: ["BR1", "BR5", "BR19", "BR20"] },
  { id: "COW", round: 11, state: "Colorado", createdBy: "webhook", pattern: "B", btType: "BT", bt2Pushed: true, workday: { bcba: "1391658", bt1: "2572936" },
    stage: "pendingIaAuth", proves: ["BR1", "BR5", "BR19", "BR20"] },
  { id: "NJW", round: 6, state: "New Jersey", createdBy: "webhook", pattern: "C-full", btType: "BT", bt2Pushed: true, workday: {},
    stage: "firstThreeDays", proves: ["BR1", "BR5", "BR19", "BR20"] },
  // NJB: no push sets a Workday ID on NJB.
  // 12/15 (Zeke Q12-3; run sheet R8-3, E5.3 a; matrix R3-1, R3-3, R3-6): no WH-503 window. The NJ-B Case, BCBA and
  // BT/RBT 1 are made at E2.1 without the trigger and created by the webhook when E5-BACKUP (E5.3 a) Enters them,
  // like the NY-W set (first source hubspotWorkflow). The backup create is UNIT-ONLY (caseCreateWebhookOnly.test.mjs:88;
  // employeeCreateWebhookOnly.test.mjs:164, :135). Not "webhook" exactly: createValues must not put the trigger in the
  // E2.1 create body.
  { id: "NJB", round: 3, state: "New Jersey", createdBy: "webhook, Entered at E5.3 a after poller-on (12/15: no WH-503 window; the backup create is UNIT-ONLY)",
    pattern: "C", btType: "BT", bt2Pushed: false, workday: {},
    stage: "serviceReady", proves: ["BR1", "BR14", "BR19", "BR20"] }
].map(Object.freeze));
// 12/04 (rule 7): the Workday ID format the client gave; not enforced by the integration (a value that does not
// match is sent to 148668 with the warning workday_id_unexpected_format).
export const WORKDAY_ID_FORMAT = /^[12]\d{6}$/;
// CentralReach records that existed before today: never read for writing, never written (Zeke 2026-11-25).
export const NEVER_TOUCH_CR_IDS = Object.freeze(["5338681", "5384589"]);
// What every employee create ends with (12/04, rules 2 and 5.4): the employee is created in CentralReach with
// External System ID = the HubSpot record ID (hs_object_id), and HubSpot shows success with a blank
// last_sync_error, whether workday_id is blank or not. A filled workday_id goes to field 148668; a blank one sends
// nothing there. There is no waiting outcome and no replace step any more. It is created at all only with
// ALLOW_EMPLOYEE_CREATE = true and PUT_ONLY_MODE = false (a missing setting blocks every create).
export const EMPLOYEE_CREATE_OUTCOME = Object.freeze({ status: "success", reasonText: "", externalSystemId: "the HubSpot record ID (hs_object_id)" });
// The HubSpot last_sync_status each object's create ends with.
export const CREATE_STATUS = Object.freeze({ deal: ["success"], bcba: [EMPLOYEE_CREATE_OUTCOME.status], bt: [EMPLOYEE_CREATE_OUTCOME.status] });
// The HubSpot last_sync_error each object's create ends with (null: not judged; "": must be blank).
export const CREATE_REASON = Object.freeze({ deal: null, bcba: EMPLOYEE_CREATE_OUTCOME.reasonText, bt: EMPLOYEE_CREATE_OUTCOME.reasonText });
// A first create's HubSpot outcome, exact (review 2a finding 3): Case success; employees success with a blank
// last_sync_error (12/04). Returns the differences; [] = as expected.
export function createOutcomeProblems(object, props = {}) {
  const status = String(props.last_sync_status ?? "").trim() || "blank";
  const problems = [];
  if (!(CREATE_STATUS[object] ?? []).includes(status)) problems.push(`last_sync_status ${status}, expected ${(CREATE_STATUS[object] ?? []).join(" / ") || "(no create expected)"}`);
  const reason = CREATE_REASON[object];
  if (reason !== null && reason !== undefined && String(props.last_sync_error ?? "").trim() !== reason) {
    problems.push(reason ? `last_sync_error is not "${reason}"` : "last_sync_error is not blank (12/04: an employee create is a plain success)");
  }
  return problems;
}
// Object fields a Contact fills (property syncs and mirror workflows; REQUIRED-FIELDS section 4). No script
// writes these on the object (except an edit whose workflowValue { <property>: <spec line> } names it).
// Case: the Guardian Contact is created first. Employees (Zeke 2026-11-25, record first): `email` is written on
// the record by the script at create, so it is not listed; the other employee fields are property syncs from the
// associated Contact (calculated, read-only on the record: sandbox GET 2026-11-25), and that Contact is made by
// a sandbox workflow from the record, not by the script. Zeke 12/04 (Message D): "The date of birth needs to be created
// on all 3 entities when creating the test records". The BCBA `date_of_birth` and the Case `phi_date_of_birth` are
// writable and go in the create body. The BT/RBT `date_of_birth` (2-72890325; the property src reads,
// buildEmployeePayload.mjs:60, 290): Zeke 12/04, "Updated the date of birth field on the BT/RBT to be editable. It is
// no longer a property sync field." So the switch is false: the BT/RBT path matches the BCBA (text date and Send to
// Onboarding = true in the create body); the Contact workflow 1925735491 is only an observed row.
// The true branch is kept for a portal where the property is still a property sync (production may be): the script
// then writes the date on the Contact that "New BT/RBT to Contact" (1925735491) makes, reads back that the BT/RBT holds
// it, and only then writes Send to Onboarding = true on the BT/RBT (--e2e-contact-dob, then the Entered push).
// The one switch: E2E_BTRBT_DOB_VIA_CONTACT=true in the environment selects it (the offline tests run both branches).
export const BTRBT_DOB_VIA_CONTACT = process.env.E2E_BTRBT_DOB_VIA_CONTACT === "true";
export const BTRBT_CONTACT_WORKFLOW = "1925735491";
export const CONTACT_FED = Object.freeze({
  deal: ["guardian_first_name", "guardian_last_name", "email", "phone", "location", "referral_source", "referral_other"],
  bcba: ["address", "apartment__home", "city_home", "postal_code_home", "state_home", "employee_phone"],
  bt: ["street_home", "location_city", "postal_code_home", "state_home", "employee_phone", "gender", ...(BTRBT_DOB_VIA_CONTACT ? ["date_of_birth"] : [])],
  contact: []
});
// Spec 10 (context): the webhook sets in order; NJB is created by --e2e-sets after them, Entered blank.
export const CREATE_ORDER = Object.freeze(["NYW", "COW", "NJW"]);
export const SET_IDS = Object.freeze([...CREATE_ORDER, "NJB"]);
export const W_SETS = CREATE_ORDER;
export const E2E_ROUNDS = Object.freeze(SETS.map((s) => s.round));

export function setById(setId) {
  const set = SETS.find((s) => s.id === setId);
  if (!set) throw new Error(`Unknown set ${setId}. Known: ${SET_IDS.join(", ")}`);
  return set;
}
export const setByRound = (round) => SETS.find((s) => s.round === Number(round)) ?? null;
export const slotOfRound = (round) => (Number(round) - 1) % 3;
// Spec section 2: the pick index. A -> 0, B -> 1, C and C-full -> 2.
export const PATTERN = (setId) => ({ A: 0, B: 1, C: 2, "C-full": 2 })[setById(setId).pattern];
// The pushed records of a set (NJB's BT/RBT 2 is not pushed).
export const pushedRecords = (setId) => (setById(setId).bt2Pushed ? ["deal", "bcba", "bt1", "bt2"] : ["deal", "bcba", "bt1"]);
// Zeke 12/04 (binding): one test record per state, New York, Colorado and New Jersey, for each entity; and the
// records made in the create rounds are REUSED by the update rounds (every push targets a set record unless the
// row needs its own record: HANDMADE carries the reason). The set record that carries each state and entity:
// { NY: { deal: "NYW.deal", bcba: "NYW.bcba", bt: "NYW.bt1" }, CO: ..., NJ: ... }.
// Zeke 2026-12-16: "No smoke test from here on out." The NY-W smoke gate (NY-W alone first, the other sets and the
// hand-made records with Yes at create only after E3-NYW was recorded PASS) is removed. --e2e-sets still needs --only
// (the sets are named, never created by default); any sets may be named together. E3-NYW stays as the NY-W Round 1
// check. Returns why a live run must not start (null = it may).
export const E2E_CHECKS_FILE = "e2e-checks.json";
// Ledger F-33 / R55 / R83 / BC-R19: E2.1 passes --decoys (the guide-exclusion decoy PATCHes after each set's creates).
export const SET_RUN_ORDER_TEXT = "Run order (12/16, no smoke): --e2e-sets --only NYW,COW,NJW,NJB --decoys --write (name the sets), then E3-ENTER-W " +
  "parts 1 and 2; the hand-made records are made by name before the step that uses them.";
// checks: E2E_CHECKS_FILE ({ "<check>": { hubspot: { pass, at }, centralReach: { pass, at } } }).
export function e3NywPassed(checks, now = Date.now()) {
  const c = checks?.["E3-NYW"];
  const today = (x) => x?.pass === true && x.at && nyDate(x.at) === nyDate(now);
  return Boolean(today(c?.hubspot) && today(c?.centralReach));
}
// The second argument is kept for callers; since 12/16 it changes nothing (no smoke gate).
export function setRunOrderProblem(only, _unused = {}) {
  if (!only) return `no --only: name the sets to create. ${SET_RUN_ORDER_TEXT}`;
  return null;
}
export function stateCoverage() {
  return Object.fromEntries(STATES.map((st) => {
    const set = SETS.find((s) => s.state === st.name);
    return [st.code, set ? { deal: `${set.id}.deal`, bcba: `${set.id}.bcba`, bt: `${set.id}.bt1` } : null];
  }));
}

// ---- Value tables (sandbox-test-matrix.md R1 / R2 / R3 columns; index = pattern or state slot) ----
const ROUND_WORDS = ["One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten",
  "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
export const roundWord = (round) => {
  if (round < 1 || round > ROUND_WORDS.length) throw new Error("Display names support rounds 1 to 20.");
  return ROUND_WORDS[round - 1];
};

// Phone input forms (decision 46): the code sends the 10 digits whatever the form.
export const PHONE_FORMS = Object.freeze({
  plain: (area, line) => `${area}-555-${line}`,
  parens: (area, line) => `(${area}) 555-${line}`,
  plusOneDots: (area, line) => `+1 ${area}.555.${line}`,
  extensionX: (area, line) => `${area}-555-${line} x12`,
  extensionExt: (area, line) => `${area}-555-${line} ext 7`,
  prefix001: (area, line) => `001 ${area} 555 ${line}`
});
// Per Contact: the phone form by pattern, the line suffix at create and at U1 (spec 10.2).
const PHONE_PLAN = Object.freeze({
  guardianContact: { forms: ["parens", "plusOneDots", "extensionX"], create: "01", u1: "21" },
  bcbaContact: { forms: ["plusOneDots", "extensionExt", "parens"], create: "04", u1: "24" },
  bt1Contact: { forms: ["extensionX", "parens", "prefix001"], create: "03", u1: "23" },
  bt2Contact: { forms: ["plain", "parens", "plusOneDots"], create: "05", u1: "25" }
});

// Zeke 12/16 ("Yes, fill them"; HUBSPOT_FORM_REQUIRED): BCBA / BT/RBT referral_source (select: Apploi, LinkedIn,
// Website/Digital Ad, Other; sandbox GET 12/16). LinkedIn: no "Other" text needed, not the Apploi source. The line
// suffixes of the form phones are their own (no PHONE_PLAN Contact value), so no Contact leg writes the same number.
export const FORM_REFERRAL_SOURCE = "LinkedIn";
const FORM_PHONE_LINE = Object.freeze({ bt1: "07", bt2: "08", bcba2: "09" });
// Option properties whose value follows the pattern (index = PATTERN).
export const PATTERN_OPTIONS = Object.freeze({
  deal: {
    phi_gender: ["male", "female", ""],
    specific_home_location: ["Child's House", "Other Location", "More Than One Location"],
    allergies: ["Confirmed", "Denial", ""],
    maladaptive_behaviors__parentguardian: ["Aggression", "Elopement", "Mouthing Non Food Itemsth"],
    severity_level_clinical: ["Level 2", "Level 1", "Level 3"],
    initial_auth_tracks: ["Prior Authorization Required", "No Prior Authorization Required", ""],
    phi_diagnosis: ["Yes", "Other", "Yes- Down's Syndrome"],
    insurance_primary: ["Medicaid FFS", "Other", "Aetna"],
    insurance_2: ["Cigna", "Other", ""]
  },
  bcba: {
    gender_new: ["Male", "Female", "Male"],
    lba_licensure__ny: ["Yes", "Grad Permit", "No"],
    work_status: ["Salaried", "Hourly", "Salaried"],
    cr_billing_hold_label: ["Yes", "No", ""]
  },
  guardianContact: { how_did_you_hear_about_us_: ["", "Other", "Other"] },
  btContact: { gender: ["female", "male", "female"], gender_employee: ["female", "male", "female"] }
});
// Zeke 12/16 (T2, "send the proper value each time"; sandbox GET 12/16): the BT/RBT `gender` is a property sync
// (calculated, read-only) from its workflow-made Contact's `gender_employee`, a select with these two values (lower
// case). The script writes only `gender_employee`; Contact `gender` ("Gender Meta", Lead Ads free text) feeds nothing.
export const BT_GENDER_SOURCE = "gender_employee";
export const BT_GENDER_OPTIONS = Object.freeze(["male", "female"]);
export const otherBtGender = (v) => BT_GENDER_OPTIONS.find((o) => o !== v);
// Case case_status at create, by pattern (written only when GATE.caseStatusSetByWorkflow is false).
const CASE_STATUS = ["Warm", "Cold", "Warm"];
// Option properties bound to the state (index = state slot; spec section 2 keeps `slot` for these).
export const STATE_OPTIONS = Object.freeze({
  deal: {
    n1_what_type_of_insurance: ["Medicaid FFS", "Medicaid FFS - CO", "Medicaid FFS - NJ"],
    service__stateregion_2: ["New York", "Colorado", "New Jersey"]
  },
  bcba: {
    location: ["New York", "Colorado;New York", "New Jersey"],
    assign_states: ["Assign NY;Assign NJ", "Assign CO", "Assign CO;Assign NJ"]
  },
  bt: { location: ["New York", "Colorado", "New Jersey"] },
  stateName: ["New York", "Colorado", "New Jersey"]
});

// Case `enter_in_central_reach` (a multi-checkbox holding Yes) by pattern (10.8: confirmed).
export const CASE_ENTERED = Object.freeze(["Yes", "CDE;Yes", "Yes;Insurance Card(s)"]);

// Spec section 2: NJ-W only; replaces each blank of the C pattern with a value.
export const C_FULL_FILLS = Object.freeze({
  guardianContact: {
    email: `zeke+swanson_azure_test_6${EMAIL_AT}`, phone: "(973) 555-0601", location: "New Jersey", state_dropdown: "New Jersey",
    // Listed under the Case in the spec; they are the Guardian Contact's properties (the Case's
    // referral_source / referral_other follow them by property sync; G0-9).
    how_did_you_hear_about_us_: "Other", other___hear_about_us_: "AzT 6 referral other"
  },
  deal: {
    stateregion: "NJ", postal_code: "07101", phi_gender: "male", allergies: "Confirmed", insurance_2: "Cigna",
    insurance_2__other__summary: "AzT 6 other carrier 2", insurance_id_2: "AZT-6-INS2",
    initial_auth_tracks: "Prior Authorization Required", bt_rbt_2_work_schedule: "6",
    // 12/04 (rule 5): the Medicaid ID state, so C32 sends "<ID> NJ"; NJ-B keeps it blank (C32 = the ID alone).
    referring_provider_medicaid_id_state: "NJ"
  },
  // Zeke 12/04 (Message D): every BT/RBT carries its date_of_birth on the record from its create (buildValues).
  bcba: { date_of_birth: "3/5/1992", cr_billing_hold_label: "No" }
});

// Spec section 2 CREDENTIAL_PLAN and 10.3: the option lists the payor workflow must produce.
const CREDENTIALS = Object.freeze({
  // NYW u1 (12/09 label rules, row BL6-U3): the tester removes MCD FFS-NY (U-46) and Carelon-NY (BL6-U3) by hand at E4.4,
  // so BL5 wants [] and BL6 wants Cigna 1107650 only: Carelon 1132654 must be gone (the live leg of a payor-label removal).
  NYW: { create: { ny_insurance_labels: ["MCD FFS-NY", "Cigna-NY", "Carelon-NY"], co_insurance_labels: [], nj_insurance_labels: ["MCD-NJ", "Horizon-NJ"] },
    u1: { ny_insurance_labels: ["Cigna-NY"], co_insurance_labels: [], nj_insurance_labels: ["MCD-NJ", "Horizon-NJ"] } },
  // COW (Zeke 12/09, C4): Aetna-NY sends Aetna; Cigna-CO / Carelon-CO send nothing, so BL6 expects Aetna + CO Medicaid
  // only and FAILs on a Cigna or Carelon label (they stay in the judged group).
  COW: { create: { ny_insurance_labels: ["Aetna-NY"], co_insurance_labels: ["MCD-CO", "Cigna-CO", "Carelon-CO"], nj_insurance_labels: ["MCD-NJ"] },
    u1: { ny_insurance_labels: ["Aetna-NY"], co_insurance_labels: ["MCD-CO", "Cigna-CO"], nj_insurance_labels: ["MCD-NJ"] } },
  // Zeke 2026-11-25: no NJ Aetna / Cigna in the sandbox for now: Cigna left NJW create, Aetna left NJW u1 and NJB.
  // NJW u1 now equals its create list: the U1 credential step is a no-op for NJW and is dropped (u1Edits).
  NJW: { create: { ny_insurance_labels: [], co_insurance_labels: [], nj_insurance_labels: ["MCD-NJ", "Horizon-NJ"] },
    u1: { ny_insurance_labels: [], co_insurance_labels: [], nj_insurance_labels: ["MCD-NJ", "Horizon-NJ"] } },
  NJB: { create: { ny_insurance_labels: [], co_insurance_labels: [], nj_insurance_labels: ["MCD-NJ"] }, u1: null }
});
export const CREDENTIAL_PROPERTIES = Object.freeze(["ny_insurance_labels", "co_insurance_labels", "nj_insurance_labels"]);
export const optionList = (value) => String(value ?? "").split(";").map((o) => o.trim()).filter(Boolean);
export const CREDENTIAL_PLAN = (setId) => (setById(setId), structuredClone(CREDENTIALS[setId].create));
export const CREDENTIAL_PLAN_U1 = (setId) => (setById(setId), structuredClone(CREDENTIALS[setId].u1));

// Workflow-set properties (spec 3.2 item 4, 10 context, finding M4). No script writes them, except the
// edits whose `workflowValue: { <property>: "<spec line>" }` names that one property (review 2 M5).
// 12/04 (rule 3): the Care Coordinator is the record owner read through the owners API; the coordinator workflow
// fields are no longer read by the integration or by these scripts.
// The owner names that let the C10 / B11 check compare automatically: the read-back keeps only whether the owner's
// names are these two words and a SHA-256 of the owner's email, never a name or an address. Any other owner is
// compared by hand (the row says SKIP). Whether a sandbox owner has these names is NOT PROVEN.
export const COORDINATOR_TEST_NAME = Object.freeze({ first: "Test", last: "Coordinator" });
export const WORKFLOW_OWNED = Object.freeze({
  deal: ["staffing_status", "case_status"],
  // Record first (Zeke 2026-11-25): the BCBA `email` is written by the script, no longer workflow-owned.
  bcba: [...CREDENTIAL_PROPERTIES],
  bt: ["active_cases_count"],
  contact: []
});

// ---- Create values ----
// Test identity (safety review 2 M1, settled by the record; no data changed): the names (the client's own
// surname and family surname with the "Azure Test" marker and the round), the plus-addressed mailbox and the
// AAA-555-NNSS phone pattern are the client's recorded convention: guide [G20] "11/20 - Sandbox test record
// requirements (Zeke)" (Drive guide lines 188-200, 11/24 note line 200); SANDBOX-TEST-PLAN.md:3 ("Agreed record
// convention, Zeke, 2026-11-18") and :41; BUILD-PACKAGE-DRAFT-2026-11-23.md:1719 (his 2026-11-25 instruction to
// follow that section). Addresses are fictitious. See E2E-OPEN-QUESTIONS-ANSWERED-2026-11-25.md Q11.
// employeeContacts: the legacy rounds only (created Contact-first before the 2026-11-25 correction); the E2E
// sets are record first and carry no employee Contact values.
export function buildValues({ round, pat, slot = slotOfRound(round), cFull = false, r3Blank = pat === 2 && !cFull,
  btType = "BT", bt2Type = btType, setId = null, employeeContacts = false }) {
  const N = String(round);
  const NN = N.padStart(2, "0");
  const S = STATES[slot];
  const pick = (list) => list[pat];
  const spick = (list) => list[slot];
  const word = roundWord(round);
  const phoneOf = (key) => PHONE_FORMS[PHONE_PLAN[key].forms[pat]](S.area, `${NN}${PHONE_PLAN[key].create}`);
  // Zeke 12/16 ("Yes, fill them"): the production form-required employee fields the integration does not read for
  // CentralReach (HUBSPOT_FORM_REQUIRED): the set's state and one neutral referral option on every record.
  const formRequired = { home_state: S.name, referral_source: FORM_REFERRAL_SOURCE };

  const guardianContact = {
    firstname: `Don Azure Test R${N}`,
    lastname: "Swanson",
    email: r3Blank ? "" : `zeke+swanson_azure_test_${N}${EMAIL_AT}`,
    phone: r3Blank ? "" : phoneOf("guardianContact"),
    location: r3Blank ? "" : spick(STATE_OPTIONS.stateName),
    state_dropdown: r3Blank ? "" : spick(STATE_OPTIONS.stateName),
    other___hear_about_us_: pick(["", `AzT ${N} referral other`, ""]),
    how_did_you_hear_about_us_: pick(PATTERN_OPTIONS.guardianContact.how_did_you_hear_about_us_)
  };
  // Legacy rounds only (employeeContacts): the employee Contacts those rounds created first.
  const bcbaContact = {
    firstname: "Zeke",
    lastname: `Swanson BCBA Azure Test R${N}`,
    email: `zeke+bcba_azure_test_${N}${EMAIL_AT}`,
    address: `${N}04 Azure BCBA St`,
    apartment: `Apt ${N}B`,
    city: S.city,
    state_dropdown: spick(STATE_OPTIONS.stateName),
    zip: `${S.zip}3`,
    phone: phoneOf("bcbaContact")
  };
  const btEmail = (n) => `zeke+bt${n === 1 ? "" : n}_azure_test_${N}${EMAIL_AT}`;
  const btContact = (first, email, key) => ({
    firstname: first,
    lastname: `Swanson Azure Test R${N}`,
    email,
    address: `${N}03 Azure BT St`,
    city: S.city,
    state_dropdown: spick(STATE_OPTIONS.stateName),
    zip: `${S.zip}4`,
    phone: phoneOf(key),
    date_of_birth: pick(["2/20/1992", "1993-03-21", ""]),
    gender_employee: pick(PATTERN_OPTIONS.btContact.gender_employee),
    gender: pick(PATTERN_OPTIONS.btContact.gender)
  });
  // Record first (Zeke 2026-11-25): the BCBA `email` is written on the record at create (B-8).
  const bcba = {
    first_name: "Zeke",
    last_name: `Swanson BCBA Azure Test R${N}`,
    bcba_name: `Zeke Swanson Bcba Azure Test Round ${word}${NAME_TAG}`,
    email: bcbaContact.email,
    // 12/02 Zeke (Q-058): `ucaba_email_address` is the CentralReach primaryEmail source (B4), filled with `email`'s
    // value: the same address keeps the sandbox "BCBA - Work Email Becomes Primary" copy (ucaba -> email) a no-op.
    ucaba_email_address: bcbaContact.email,
    personal_email: `zeke+bcba_personal_${N}${EMAIL_AT}`,
    // 12/04 (rule 4): every BCBA a create needs carries a real date (blank is an error before the create: DOB-B).
    date_of_birth: pick(["1/15/1990", "Feb 16, 1991", "1992-04-03"]),
    gender_new: pick(PATTERN_OPTIONS.bcba.gender_new),
    medicaid_id__ny: `AZTNY00${N}`,
    medicaid_id__nj: `AZTNJ00${N}`,
    medicaid_id__co: `AZTCO00${N}`,
    location: spick(STATE_OPTIONS.bcba.location),
    assign_states: spick(STATE_OPTIONS.bcba.assign_states),
    lba_licensure__ny: pick(PATTERN_OPTIONS.bcba.lba_licensure__ny),
    work_status: pick(PATTERN_OPTIONS.bcba.work_status),
    cr_billing_hold_label: pick(PATTERN_OPTIONS.bcba.cr_billing_hold_label),
    hubspot_owner_id: OWNER_ID,
    ...formRequired,
    [RECORD_GATE]: "true"
  };
  const bcba2 = {
    // Zeke 12/04 (Message D): every test record gets a date of birth at create, BCBA 2 too (never Entered).
    date_of_birth: pick(["6/1/1988", "1989-07-02", "Aug 3, 1987"]),
    first_name: "Zara",
    last_name: `Swanson BCBA2 Azure Test R${N}`,
    bcba_name: `Zara Swanson Second Bcba Azure Test Round ${word}${NAME_TAG}`,
    // Zeke 12/16 ("Yes, fill them"): the form-required fields too (never Entered; nothing reaches CentralReach).
    email: `zeke+bcba2_azure_test_${N}${EMAIL_AT}`,
    location: spick(STATE_OPTIONS.bcba.location),
    phone_number: hubspotPhoneNumber(`${S.area}-555-${NN}${FORM_PHONE_LINE.bcba2}`),
    ...formRequired,
    [RECORD_GATE]: "true"
  };
  // Record first (Zeke 2026-11-25): the BT/RBT `email` is written on the record at create (T-7). Zeke 12/04: the
  // date of birth too (a real date; blank is an error before the create: DOB-T), on the record only when the property
  // is writable (BTRBT_DOB_VIA_CONTACT false); else on its Contact.
  const BT_DOB = { bt1: pick(["2/20/1992", "1993-03-21", "Apr 6, 1994"]), bt2: pick(["5/12/1995", "1996-06-13", "Jul 14, 1997"]) };
  const bt = (first, type, email, dob, phoneLine) => ({
    first_name: first,
    last_name: `Swanson Azure Test R${N}`,
    bt_name: `${first} Swanson Azure Test Round ${word}${NAME_TAG}`,
    email,
    ...(BTRBT_DOB_VIA_CONTACT ? {} : { date_of_birth: dob }),
    home_apt: `Apt ${N}C`,
    location: spick(STATE_OPTIONS.bt.location),
    bt_rbt_type: type,
    street_address__work_: `${N}05 Work Plaza`,
    apartment__work: `Suite ${N}`,
    city__work_: S.city,
    state__work_: S.code,
    postal_code__work_: `${S.zip}5`,
    // Zeke 12/16 ("Yes, fill them"): Phone # (text) and Referral Source, form-required, not read by the integration.
    phone_number_entry_form: `${S.area}-555-${NN}${phoneLine}`,
    referral_source: FORM_REFERRAL_SOURCE,
    [RECORD_GATE]: "true"
  });
  const deal = {
    dealname: `CR Azure Test R${N}`,
    pipeline: "default",
    hubspot_owner_id: OWNER_ID,
    phi_first_name__cloned_: "Zeke",
    phi_last_name: `Swanson Azure Test R${N}`,
    phi_date_of_birth: pick(["2016-01-15", "2017-02-16", "2018-03-17"]),
    phi_gender: pick(PATTERN_OPTIONS.deal.phi_gender),
    street_address: `${N}01 Azure Test St`,
    home_apt: `Apt ${N}A`,
    location_city: S.city,
    stateregion: pick([S.code, S.code, ""]),
    postal_code: pick([`${S.zip}1`, `${S.zip}1`, ""]),
    specific_home_location: pick(PATTERN_OPTIONS.deal.specific_home_location),
    service__street_address: "200 Service Rd",
    service__stateregion_2: spick(STATE_OPTIONS.deal.service__stateregion_2),
    service__apt: `Suite ${N}`,
    service__city: S.city,
    service__postal_code: `${S.zip}2`,
    service_address__other: `300 Second Site Ave, ${S.city} ${S.code} ${S.zip}6`,
    // REBIND (ruling 4, matrix CL3 / ST-02, run sheet R7-C28): the CO-W E2E Case is created Warm (legacy rounds keep the pattern).
    case_status: setId === "COW" ? "Warm" : pick(CASE_STATUS),
    allergies: pick(PATTERN_OPTIONS.deal.allergies),
    allergies__yes__explain: `AzT ${N} peanuts`,
    maladaptive_behaviors__parentguardian: pick(PATTERN_OPTIONS.deal.maladaptive_behaviors__parentguardian),
    does_your_child_have_any_other_comorbid_diagnoses_: `AzT ${N} comorbid`,
    severity_level_clinical: pick(PATTERN_OPTIONS.deal.severity_level_clinical),
    important_information: `AzT ${N} parent note`,
    ongoing_central_reach_provider_supplier: `Azure Test Supervising ${N}`,
    work_schedule_details: `AzT ${N} Sched 1 Mon-Fri 9-12`,
    btrbt_work_schedule_2_details: `AzT ${N} Sched 2 Sat 10-1`,
    finalized_client_service_hours_post_assessment: `AzT ${N} weekdays after 3pm`,
    initial_auth_tracks: pick(PATTERN_OPTIONS.deal.initial_auth_tracks),
    n97153_approved_assessment_hours_auth_req: "8",
    ia_hours_from_the_ia: "6",
    ongoing_auth_period_start_date: pick(["2026-11-01", "2026-12-01", "2027-01-01"]),
    ongoing_autrh_period_end_date: pick(["2027-04-30", "2027-05-31", "2027-06-30"]),
    n1_what_type_of_insurance: spick(STATE_OPTIONS.deal.n1_what_type_of_insurance),
    physician_name: `Dr AzT ${N} Medicaid`,
    npi_number: `10000000${NN}`,
    physician_name__commercial: `Dr AzT ${N} Commercial`,
    npi_number__commercial: `20000000${NN}`,
    referring_provider_medicaid_id: `AZTMCD00${N}`,
    // 12/04 (rule 5): the state code (a select with two-letter option values, as production); C32 sends "<ID> <ST>".
    referring_provider_medicaid_id_state: pick([S.code, S.code, ""]),
    phi_diagnosis: pick(PATTERN_OPTIONS.deal.phi_diagnosis),
    diagnosis_other: `AzT ${N} dx note`,
    most_recent_asd_diagnosis_date_1: pick(["2025-03-10", "2025-04-10", "2025-05-10"]),
    most_recent_asd_diagnosis_date_medicaid: pick(["2025-04-11", "2025-05-11", "2025-06-11"]),
    policy_holder_name: "Don Swanson",
    phi__policy_holder_dob: "1985-06-20",
    insurance_primary: pick(PATTERN_OPTIONS.deal.insurance_primary),
    insurance_1__other__summary: `AzT ${N} other carrier`,
    insurance_id_1: `AZT-${N}-INS1`,
    insurance_2: pick(PATTERN_OPTIONS.deal.insurance_2),
    insurance_2__other__summary: pick([`AzT ${N} other carrier 2`, `AzT ${N} other carrier 2`, ""]),
    insurance_id_2: pick([`AZT-${N}-INS2`, `AZT-${N}-INS2`, ""]),
    hours_bt_work_schedule_1: pick(["10", "7", "14"]),
    hours_bt_work_schedule_2: pick(["8", "5", "10"]),
    bt_rbt_2_work_schedule: pick(["6", "4", ""]),
    // 12/16: total_hours_btrbt_12 is not sent: calculated in HubSpot (hours_bt_work_schedule_1 + bt_rbt_2_work_schedule).
    [RECORD_GATE]: "true"
  };
  const values = {
    setId, round, N, NN, slot, pat, state: S, word, r3Blank, cFull,
    guardianKey: r3Blank ? "firstname" : "email",
    guardianContact,
    ...(employeeContacts ? {
      bcbaContact,
      bt1Contact: btContact("Jane", btEmail(1), "bt1Contact"),
      bt2Contact: btContact("Jill", btEmail(2), "bt2Contact")
    } : {}),
    bcba,
    bcba2,
    bt1: bt("Jane", btType, btEmail(1), BT_DOB.bt1, FORM_PHONE_LINE.bt1),
    bt2: bt("Jill", bt2Type, btEmail(2), BT_DOB.bt2, FORM_PHONE_LINE.bt2),
    // The BT/RBT dates (BTRBT_DOB_VIA_CONTACT: written on the workflow-made Contact by --e2e-contact-dob, not the record).
    employeeContactDob: { ...BT_DOB },
    // Zeke 12/16 (T2): the Round 1 gender_employee written on each workflow-made BT/RBT Contact (--e2e-contact-dob), so the
    // BT/RBT gender sync fills and reaches CentralReach. BT/RBT 1 gets the other option than MC-T leg 1 (E4-MCT1), so
    // that Round 2 leg is a real change; BT/RBT 2 the pattern value (CO-W BT-088 then changes it).
    employeeContactGender: { bt1: otherBtGender(pick(PATTERN_OPTIONS.btContact.gender_employee)), bt2: pick(PATTERN_OPTIONS.btContact.gender_employee) },
    deal: setId && STAGES[setById(setId).stage] ? { ...deal, dealstage: STAGES[setById(setId).stage] } : deal,
    // Association type IDs from the Case (matrix "Every round creates"). Pattern B adds the never-synced
    // Previous IA 235 and Potential BT 2 218 (spec 3.2 item 3: COW only).
    associations: {
      bcba: [ASSOC.supervising, ASSOC.ia],
      bcba2: [ASSOC.re, ASSOC.potentialIa, ASSOC.potentialSupervising, ...(pat === 1 ? [ASSOC.previousIa] : [])],
      bt1: [ASSOC.primaryBt1],
      bt2: [ASSOC.primaryBt2, ASSOC.potentialBt1, ...(pat === 1 ? [ASSOC.potentialBt2] : [])]
    },
    credentials: setId ? CREDENTIAL_PLAN(setId) : null
  };
  if (cFull) for (const [record, fills] of Object.entries(C_FULL_FILLS)) Object.assign(values[record], fills);
  return values;
}

// The create values of one E2E set (spec 3.2 item 3). Each W set's BT/RBT 2 is an RBT (spec 2, 10).
// Zeke's standing rule (12/04, with the date of birth now on every create body, Message D): an employee test record
// that proves a create carries Send to Onboarding = true in its create body. On the webhook sets (NYW, COW, NJW)
// that is the BCBA and both BT/RBTs. Blank at create on purpose: the NJ-B BCBA and BT/RBT 1 (their Yes is written
// at E5.3 a, a webhook create after poller-on, 12/15), the NJ-B BT/RBT 2 (never pushed) and every BCBA 2 (never pushed).
// While BTRBT_DOB_VIA_CONTACT is true the BT/RBTs are entered by E3-ENTER-W after --e2e-contact-dob (their date first).
export const ENTRY_AT_CREATE_RECORDS = Object.freeze(BTRBT_DOB_VIA_CONTACT ? ["bcba"] : ["bcba", "bt1", "bt2"]);
// NY-W first step = one record per entity (final-pass review 3): its BT/RBT 2 gets Yes later, in E3-ENTER-W part 2.
const ENTRY_LATER = Object.freeze({ NYW: ["bt2"] });
const createArgs = (set) => ({
  round: set.round, pat: PATTERN(set.id), slot: slotOfRound(set.round), cFull: set.pattern === "C-full",
  r3Blank: set.pattern === "C", btType: set.btType, bt2Type: set.bt2Pushed ? "RBT" : set.btType, setId: set.id
});
// PHASE C (matrix MC-T leg 1; rows T3, T4): the T3 / T4 values of the set's state for the workflow-made BT/RBT Contact,
// written by push E4-MCT1 (the same values the legacy Contact-first rounds carried; NJ zip 07104 keeps its zero: NJ-14).
// 12/16 (T2): Contact `gender` ("Gender Meta") is no longer written: it feeds nothing; gender_employee is the sync source.
export const MCT_LEG1_PROPERTIES = Object.freeze(["address", "city", "state_dropdown", "zip", "phone", BT_GENDER_SOURCE]);
export function employeeContactLeg1(setId, contactRecord = "bt1Contact") {
  const c = buildValues({ ...createArgs(setById(setId)), employeeContacts: true })[contactRecord];
  return Object.fromEntries(MCT_LEG1_PROPERTIES.map((p) => [p, c[p]]));
}
// FIX PASS M2 (matrix MAN-B7 leg 1, B7-C): the B7 values of the set's state for the workflow-made BCBA Contact (the
// legacy Contact-first rounds' bcbaContact values; NJ ZIP 07103 keeps its zero).
export const B7_CONTACT_PROPERTIES = Object.freeze(["address", "apartment", "city", "state_dropdown", "zip", "phone"]);
export function bcbaContactB7(setId) {
  const c = buildValues({ ...createArgs(setById(setId)), employeeContacts: true }).bcbaContact;
  return Object.fromEntries(B7_CONTACT_PROPERTIES.map((p) => [p, c[p]]));
}
// B3 (Zeke 2026-12-16): "There's a workflow mapping the BCBA fields to the contacts, so we just need to ensure the first
// name, last name, and phone number." Zeke 12/16 (sandbox read: employee_phone is read-only, calculated, a mirror of the
// Contact phone; phone_number "Phone number" is writable): every BCBA create body carries first_name, last_name AND
// phone_number (the set's test BCBA phone, a 555 number: the B7 value, so MAN-B7 leg 1 writes the same value on the
// Contact). The workflow copies it to the Contact, whose phone comes back as employee_phone and goes to CentralReach as
// PhoneCell. phone_number is written on a BCBA create only (CREATE_ONLY_PROPERTIES; writeViolations refuses it on an
// update) and is required for the create (REQUIRED_CREATE_PROPERTIES: read-only at create = STOP before any write).
export const BCBA_CREATE_PHONE = "phone_number";
export const CREATE_ONLY_PROPERTIES = Object.freeze({ bcba: [BCBA_CREATE_PHONE] });
// HubSpot phonenumber properties (W1 12/16: BCBA create HTTP 400 INVALID_PHONE_NUMBER, "Number must match format
// '+18884827768' or '+18884827768 ext 123'"): a plus, the country code and the number with no spaces or marks, then an
// optional " ext <digits>". hubspotPhoneNumber keeps the 10 digits and the extension of a US test number in any form.
export const HUBSPOT_PHONE_FORMAT = /^\+\d{8,15}( ext \d+)?$/;
export function hubspotPhoneNumber(text) {
  const extension = String(text ?? "").match(/(?:x|ext\.?)\s*(\d+)\s*$/i)?.[1];
  return `+1${phoneDigits(text)}${extension ? ` ext ${extension}` : ""}`;
}
export function createValues(setId) {
  const set = setById(setId);
  const v = buildValues(createArgs(set));
  v.bcba[BCBA_CREATE_PHONE] = hubspotPhoneNumber(bcbaContactB7(setId).phone); // B3, in HubSpot's phone format
  if (set.createdBy === "webhook") {
    for (const record of ENTRY_AT_CREATE_RECORDS.filter((x) => pushedRecords(setId).includes(x) && !(ENTRY_LATER[setId] ?? []).includes(x))) {
      Object.assign(v[record], EMPLOYEE_ENTRY_PROPS); // BCBA and BT/RBT share both properties (SH-01 / R01: both boxes)
    }
  }
  // PHASE B, INA-T0 (R98, R93 / QV a; BT/RBT RECORDS): NYW-T2 carries date 1 and COW-T2 date 2 at create (Active, no PUT).
  const t0 = INA_T0_DATE_AT_CREATE[setId];
  if (t0 && v.bt2) v.bt2[t0] = START_DATE_VALUE;
  return v;
}
// The start date the BT/RBT legs write (a fixed future day: never read as a real start).
export const START_DATE_VALUE = "2027-01-04";
export const INA_T0_DATE_AT_CREATE = Object.freeze({ NYW: "final_confirmed_start_date_1", COW: "final_confirmed_start_date_2" });
// The legacy rounds (1, 2, 4 and the 11/24 plan): pattern = state slot, BT at create. Plan / check only.
export function legacyValues(round) {
  const slot = slotOfRound(round);
  return buildValues({ round, pat: slot, slot, employeeContacts: true });
}

// ---- Date, phone and text helpers (pure) ----
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
// PHASE B (DOB-U-B, "02/30/1990"): a day that does not exist on the calendar is unreadable, as in src readTextDate.
const realIso = (iso) => (iso && new Date(`${iso}T00:00:00Z`).toISOString().slice(0, 10) === iso ? iso : null);
export function textDateToIso(text) {
  const iso = textDateShape(text);
  return iso && !Number.isNaN(new Date(`${iso}T00:00:00Z`).getTime()) ? realIso(iso) : null;
}
function textDateShape(text) {
  const t = String(text ?? "").trim();
  if (!t) return null;
  let m = t.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return t;
  m = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return `${m[3]}-${m[1].padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  m = t.match(/^([A-Za-z]{3})[a-z]*\.? (\d{1,2}), (\d{4})$/);
  if (m) {
    const month = MONTHS.indexOf(m[1].slice(0, 1).toUpperCase() + m[1].slice(1, 3).toLowerCase());
    if (month >= 0) return `${m[3]}-${String(month + 1).padStart(2, "0")}-${m[2].padStart(2, "0")}`;
  }
  return null;
}
export function addDaysIso(iso, days) {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
// The same date one day later, in the form the original text used (spec 10.2, 10.8).
export function nextDayInSameForm(text) {
  const iso = textDateToIso(text);
  if (!iso) return text;
  const next = addDaysIso(iso, 1);
  const [y, mo, d] = next.split("-");
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(text).trim())) return next;
  if (/\//.test(text)) return `${Number(mo)}/${Number(d)}/${y}`;
  return `${MONTHS[Number(mo) - 1]} ${Number(d)}, ${y}`;
}
export const metaDate = (iso) => (iso ? `${iso.slice(5, 7)}/${iso.slice(8, 10)}/${iso.slice(0, 4)}` : "");
export function phoneDigits(text) {
  const withoutExtension = String(text ?? "").replace(/\s*(x|ext\.?)\s*\d+\s*$/i, "");
  const digits = withoutExtension.replace(/\D+/g, "");
  if (digits.length === 13 && digits.startsWith("001")) return digits.slice(3);
  if (digits.length === 11 && digits.startsWith("1")) return digits.slice(1);
  return digits;
}
export function stateCodeOf(value) {
  const t = String(value ?? "").trim();
  if (/^(NY|CO|NJ)$/i.test(t)) return t.toUpperCase();
  return STATE_CODE_BY_NAME[t.toLowerCase()] ?? null;
}
const trimmed = (v) => String(v ?? "").trim();
const isBlank = (v) => trimmed(v) === "";
export const isValidEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed(v));

// ---- Write guards (spec rules 3, 4; 10.1; findings M2, M4) ----
// SF5: the 3-2-4 digit shape with "-", ".", a space or nothing between the groups, alone or embedded in
// other text (bounded by non-digits, so a 10-digit NPI or a 3-3-4 phone does not match).
export const SSN_VALUE = /(^|\D)\d{3}[-. ]?\d{2}[-. ]?\d{4}(\D|$)/;
// Spec 10.1: the value-shape check applies to every written property except these, by name only.
export const SSN_SHAPE_EXEMPT_PROPERTIES = Object.freeze(["hubspot_owner_id"]);
// 12/16 (E3-ENTER-HM part 4, 00:50Z, refused): the BCBA and BT/RBT pipeline IDs are 9 digits (855656544, 822050166), so
// the hs_pipeline that withPipeline adds to every BCBA / BT/RBT stage edit had the SSN shape. A pipeline or stage property
// passes the shape check ONLY with a value equal to a known ID of that kind from OBJECT_PIPELINE / STAGES (not by name):
// any other value in them, and every other property, keeps rule 3.
const knownIds = (values) => Object.freeze([...new Set(values.filter((v) => typeof v === "string" && v !== "none"))]);
export const SSN_SHAPE_KNOWN_IDS = Object.freeze(Object.fromEntries([
  ...Object.values(PIPELINE_PROPERTY).map((p) => [p, knownIds(Object.values(OBJECT_PIPELINE))]),
  ...Object.values(STAGE_PROPERTY).map((p) => [p, knownIds(Object.values(STAGES))])]));
export const ssnShapeAllowed = (name, value) => SSN_SHAPE_EXEMPT_PROPERTIES.includes(name) ||
  (SSN_SHAPE_KNOWN_IDS[name] ?? []).includes(trimmed(value));
// 12/15 (Zeke: "Please ensure every single record gets this field set ... for each entity Sandbox Test Field is equal to
// True"): every Case, BCBA and BT/RBT create body carries sandbox_test_field = "true". The U-45a records (created
// without it) are removed; no create of these objects may leave it out.
export const RECORD_GATE_CREATE_OBJECTS = Object.freeze(["deal", "bcba", "bt"]);
// Zeke 12/17 ("Yes, add both"; matrix CK-22, TK-02): the two Round 2 negatives of the record gate, created WITHOUT
// sandbox_test_field on purpose (HANDMADE `noRecordGate`). The one narrow allowance: a create passes the guard without
// the field only when the caller names one of these keys (`recordGateNegative`: --e2e-handmade passes it for exactly
// these keys), the object is that key's object and the field is blank. Any other key, object or value is refused.
export const RECORD_GATE_NEGATIVE = Object.freeze({ "RG-NEG-C": "deal", "RG-NEG-T": "bt" });
export const isRecordGateNegative = (key) => typeof key === "string" && Object.hasOwn(RECORD_GATE_NEGATIVE, key);
export function createRecordGateProblems(object, props = {}, { recordGateNegative = null } = {}) {
  if (!RECORD_GATE_CREATE_OBJECTS.includes(object)) return [];
  if (recordGateNegative !== null && recordGateNegative !== undefined) {
    if (RECORD_GATE_NEGATIVE[recordGateNegative] !== object) {
      return [`${object} create named as record-gate negative ${JSON.stringify(recordGateNegative)}: only ${Object.entries(RECORD_GATE_NEGATIVE).map(([k, o]) => `${k} (${o})`).join(", ")} (Zeke 12/17)`];
    }
    return trimmed(props?.[RECORD_GATE]) === "" ? []
      : [`${recordGateNegative} create with ${RECORD_GATE} = ${JSON.stringify(props[RECORD_GATE])}: the record-gate negative is created with it blank (Zeke 12/17)`];
  }
  return trimmed(props?.[RECORD_GATE]) === "true" ? []
    : [`${object} create without ${RECORD_GATE} = "true" (got ${JSON.stringify(props?.[RECORD_GATE] ?? null)}): every Case, BCBA and BT/RBT is created with Sandbox Test = True (Zeke 12/15)`];
}
// 12/15 (Zeke: "Leave centralreach_updates_only and Sandbox Test = True for cases please include enter_in_central_reach =
// Yes"): a Case meant to sync carries enter_in_central_reach with Yes, in its create body or in the Entered edit that
// creates it (src caseEntryIsYes: the ";"-split value holds "Yes"). src/lib/syncEligibility.mjs:105 applies the entry rule
// only to an unlinked Case (the create path); a linked Case keeps syncing whatever the value (:112, :113-131).
// CASE_ENTRY_OPEN: the Case records and legs that set it to blank or a non-Yes value, kept for Zeke to decide (not removed).
export const caseEntryIsYes = (value) => String(value ?? "").split(";").map((x) => x.trim()).includes(ENTRY_YES);
export const CASE_ENTRY_OPEN = Object.freeze({
  records: Object.freeze({
    "HM.G-5": "G-5 (BR4-X step 2, K4): the Case is never Entered; a Guardian edit must not reach CentralReach",
    "HM.LV-31-C": "LV-31 (T7): only the Case end of the LV-31-T association; never Entered"
  }),
  legs: Object.freeze({
    "U-18": "U-18 (BR5): a linked NY-W Case update with Entered blank, then Insurance Card(s) without Yes (the restore)",
    "U-20": "U-20 (CASE-024): a linked NY-W Case update with Insurance Card(s) only (no Yes)",
    "R2-30 (stop rule 2)": "R2-30: Entered cleared on the hand-made Case that did not create (stop rule 2)",
    "X01-4 (stop rule 2)": "X01-4: Entered cleared on the hand-made Cleanup-stage Cases that did not create (stop rule 2)"
  })
});
// EMPLOYEE_ENTRY_OPEN (12/15): the BCBAs and BT/RBTs made without the employee trigger and never Entered (HubSpot-only
// association ends, never in CentralReach), and the legs that clear the trigger on a negative record after its check
// (stop rule 2), kept for Zeke to decide (not removed). Keys: record targetKey / edit row; values: the matrix rows.
export const EMPLOYEE_ENTRY_OPEN = Object.freeze({
  records: Object.freeze({
    ...Object.fromEntries(["NYW", "COW", "NJW", "NJB"].map((s) => [`${s}.bcba2`, `${s} BCBA 2: a Case association end only (C11: takes over IA 223 from BCBA 1 at U1, Zeke 12/19; CO-4, LV-05, X02-4, U-14, LV-06, X07b-1b), never pushed`])),
    "NJB.bt2": "NJ-B BT/RBT 2: never pushed (bt2Pushed false; a Case association end only)",
    "HM.G-4": "G-4 (BR4): an unlinked BT/RBT never Entered; its edit must not reach CentralReach",
    "HM.U-44": "U-13 / U-14 (BR9): the second BT/RBT association end only, never Entered"
  }),
  legs: Object.freeze(Object.fromEntries(["Q8-4b", "DOB-B (12/04 rule 4)", "DOB-T (12/04 rule 4)", "EM-BAD-B", "DOB-U-B",
    "R20-T", "CR-400", "DUPWD (12/04 rule 9)"].map((row) => [`${row} (stop rule 2)`, `${row}: the trigger cleared on the negative record that did not create (stop rule 2)`])))
});
// A BCBA / BT/RBT create body that names either trigger property must hold both (the write door applies it).
export function employeeCreateEntryProblems(props = {}) {
  const named = Object.keys(EMPLOYEE_ENTRY_PROPS).filter((k) => k in (props ?? {}));
  if (!named.length || Object.entries(EMPLOYEE_ENTRY_PROPS).every(([k, v]) => props[k] === v)) return [];
  return [`employee create with ${named.map((k) => `${k} = ${JSON.stringify(props[k])}`).join(", ")}: an employee meant to sync carries ${JSON.stringify(EMPLOYEE_ENTRY_PROPS)} (Zeke 12/15; R7-B1)`];
}
// A Case create body that names the entry property must hold Yes (the write door applies it to every Case create).
export function caseCreateEntryProblems(props = {}) {
  if (!(ENTRY.deal in (props ?? {}))) return [];
  return caseEntryIsYes(props[ENTRY.deal]) ? []
    : [`Case create with ${ENTRY.deal} = ${JSON.stringify(props[ENTRY.deal])}: a Case meant to sync carries Yes (Zeke 12/15); a Case that must not sync is created without it and is on CASE_ENTRY_OPEN`];
}
// Every reason a props map may not be written; [] when it may.
//   atCreate: a create body (sandbox_test_field may be "true").
//   object: the object of a create body ("deal", "bcba", "bt", "contact"); with atCreate, a Case / BCBA / BT/RBT body
//   without sandbox_test_field = "true" is refused (createRecordGateProblems, Zeke 12/15). Every create caller passes it.
//   forcedRecordGateUntick: no planned edit sets it since the 12/11 pruning removed E6-U45U (the one record-gate
//   untick); kept so that any untick stays refused.
// sandbox_test_field = true on an existing record is refused always (Zeke "1 NO"; finding M2).
//   recordGateNegative: the RECORD_GATE_NEGATIVE key of a create (Zeke 12/17; --e2e-handmade only), else null.
export function writeViolations(props = {}, { atCreate = false, object = null, forcedRecordGateUntick = false, recordGateNegative = null } = {}) {
  const problems = atCreate && object ? createRecordGateProblems(object, props, { recordGateNegative }) : [];
  for (const [name, value] of Object.entries(props)) {
    if (GATE_BOXES.includes(name)) problems.push(`${name} is a gate box: the scripts never set it (decision 2)`);
    if (/ssn|social/i.test(name)) problems.push(`${name}: a property name holding ssn / social is never written`);
    if (typeof value === "string" && SSN_VALUE.test(value.trim()) && !ssnShapeAllowed(name, value)) {
      problems.push(`${name}: the value has an SSN shape (rule 3, refused)`);
    }
    if (!atCreate && (CREATE_ONLY_PROPERTIES[object] ?? []).includes(name)) problems.push(`${name}: written on a ${object} create only (B3, Zeke 12/16)`);
    if (object === "bcba" && name === BCBA_CREATE_PHONE && !isBlank(value) && !HUBSPOT_PHONE_FORMAT.test(trimmed(value))) {
      problems.push(`${name} ${JSON.stringify(value)} is not in HubSpot's phone format '+<country code><number>' or '... ext 123' (HTTP 400 INVALID_PHONE_NUMBER, W1 12/16)`);
    }
    if (name === RECORD_GATE && !atCreate) {
      const untick = ["", "false"].includes(trimmed(value));
      if (!untick) problems.push(`${RECORD_GATE} = ${JSON.stringify(value)} on an existing record: never re-ticked (Zeke "1 NO")`);
      else if (!forcedRecordGateUntick) problems.push(`${RECORD_GATE} untick: no planned edit unticks it (E6-U45U removed by the 12/11 pruning; spec rule 4)`);
    }
  }
  return problems;
}
// Workflow-owned properties in a props map (finding M4; safety review 2 M5). `allowed`: the edit's
// workflowValue, a map { <property>: "<why: spec line>" } naming EXACTLY the workflow-owned property it may
// set; nothing else is let through (no blanket pass). A gate property is never allowed, even when named; a
// name that is not workflow-owned or not in the edit is refused too (a stale allowance).
// `except`: named properties allowed on this one write (only case_status on a Case create, G0-15 false).
// The client's rule: "Real sandbox workflows set every value a workflow sets."
const isWorkflowOwned = (object, p) => (WORKFLOW_OWNED[object] ?? []).includes(p) || (CONTACT_FED[object] ?? []).includes(p);
export function workflowOwnedViolations(object, props = {}, { allowed = {}, except = [] } = {}) {
  const allow = allowed && typeof allowed === "object" ? allowed : {};
  const problems = [];
  for (const [p, why] of Object.entries(allow)) {
    if ([...GATE_BOXES, RECORD_GATE].includes(p)) problems.push(`workflowValue names ${p}: a gate property is never allowed`);
    else if (!isWorkflowOwned(object, p)) problems.push(`workflowValue names ${p}, which is not workflow-owned on the ${object}`);
    else if (!(p in props)) problems.push(`workflowValue names ${p}, which this write does not hold (stale allowance)`);
    if (typeof why !== "string" || !why.trim()) problems.push(`workflowValue ${p} gives no reason (spec line)`);
  }
  for (const p of Object.keys(props)) {
    if (except.includes(p) || !isWorkflowOwned(object, p)) continue;
    if (Object.hasOwn(allow, p) && typeof allow[p] === "string" && allow[p].trim()) continue;
    problems.push(`${p} is set by a workflow or its Contact: no script writes it on the object unless the edit's workflowValue names it with its spec line (finding M4; review 2 M5; Zeke 2026-11-25)`);
  }
  return problems;
}
// G0-15 (review 2a must-fix 1): the workflow-owned properties a Case create may carry. false (no workflow
// sets case_status): the plan's case_status goes in the create body. true: it is not in the body. null:
// the set is HELD before any write, so the allowance never reaches a create.
export const createAllowedWorkflowProps = (object, caseStatusSetByWorkflow = GATE.caseStatusSetByWorkflow) =>
  (object === "deal" && caseStatusSetByWorkflow !== true ? ["case_status"] : []);
// The properties a create may not lose (REQUIRED-FIELDS section 2): when HubSpot reports one read-only,
// the run stops naming it instead of dropping it (review 2a finding 4).
export const REQUIRED_CREATE_PROPERTIES = Object.freeze({
  deal: [RECORD_GATE, "phi_first_name__cloned_", "phi_last_name", "phi_date_of_birth", "dealstage"],
  // 12/04 (rule 4): the BCBA date of birth is on the record (the BT/RBT one comes from its Contact).
  bcba: [RECORD_GATE, "first_name", "last_name", "date_of_birth", BCBA_CREATE_PHONE], // B3 (12/16): the phone too
  bt: [RECORD_GATE, "first_name", "last_name", ...(BTRBT_DOB_VIA_CONTACT ? [] : ["date_of_birth"])],
  contact: ["email"]
});

// ---- Required fields (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md; spec "Required fields check") ----
// Checked before any write. `expectsMissing` names the deliberate gaps of a negative row (the field is
// then allowed and no other); `workdayAtCreate` (a hand-made row about a Workday ID) allows workday_id at create.
export const REQUIRED_FIELDS = Object.freeze({
  create: {
    deal: ["sandbox_test_field (C-1)", "phi_first_name__cloned_ (C-7)", "phi_last_name (C-8)", "phi_date_of_birth (C-9)", "test_record not true (C-6)", "client_id_number blank (C-4)", "dealstage set and not excluded (C-5; 12/04 a stage on every test Case)"],
    bcba: ["sandbox_test_field (B-1)", "first_name (B-6)", "last_name (B-7)", "email on the BCBA, written at create; record first, a workflow makes the Contact (B-8)",
      "ucaba_email_address, the CentralReach primary email (B4; 12/02 Zeke Q-058)", "date_of_birth, a real date (B5; 12/04 blank is an error before the create)",
      "test_record not true (B-5)", "employee_id blank (B-4)", "workday_id blank unless the row is about one (Zeke 2026-11-25, 12/04)"],
    bt: ["sandbox_test_field (T-1)", "first_name, last_name (T-6)", "email on the BT/RBT, written at create; record first, a workflow makes the Contact (T-7)",
      "date_of_birth on the workflow-made Contact, read on the BT/RBT before Send to Onboarding = true (T2; 12/04)",
      "test_record not true (T-5)", "employee_id blank (T-4)", "workday_id blank unless the row is about one (Zeke 2026-11-25, 12/04)"]
  },
  update: {
    deal: ["sandbox_test_field (CU-1)", "centralreach_updates_only, read (CU-2)", "client_id_number digits (CU-3)", "dealstage not excluded (CU-5)", "test_record not true (CU-6)", "phi_first_name__cloned_, phi_last_name (CU-7)"],
    bcba: ["sandbox_test_field (EU-1)", "centralreach_updates_only, read (EU-2)", "employee_id digits (EU-3)", "test_record not true (EU-5)", "first_name, last_name (EU-6)"],
    bt: ["sandbox_test_field (EU-1)", "centralreach_updates_only, read (EU-2)", "employee_id digits (EU-3)", "test_record not true (EU-5)", "first_name, last_name (EU-6)"]
  }
});
const missing = (field, rule, list, expectsMissing) => {
  if (!expectsMissing.includes(field)) list.push(`${field} missing or wrong (${rule})`);
};
// Planned create values: { object, props, expectsMissing, stageId }. Employees: the email is on the record (record first).
// bcbaEmailFallback (Zeke 12/14, option b; BCBA activation build): a BCBA row meant for the `email` fallback (create with
// no valid ucaba_email_address; the integration creates it from `email` and holds it Inactive) may leave
// ucaba_email_address blank or malformed when `email` is valid. Off by default: the W sets keep ucaba_email_address = email.
export function createRequirementProblems(object, props, { expectsMissing = [], stageId = props.dealstage, workdayAtCreate = false, bcbaEmailFallback = false } = {}) {
  const p = [];
  if (trimmed(props[RECORD_GATE]) !== "true") missing(RECORD_GATE, object === "deal" ? "C-1" : object === "bcba" ? "B-1" : "T-1", p, expectsMissing);
  if (trimmed(props.test_record) === "true") missing("test_record", "C-6 / B-5 / T-5", p, expectsMissing);
  if (!isBlank(props[CR_ID_PROPERTY[object]])) missing(CR_ID_PROPERTY[object], "C-4 / B-4 / T-4: blank at create", p, expectsMissing);
  if (object === "deal") {
    for (const [f, r] of [["phi_first_name__cloned_", "C-7"], ["phi_last_name", "C-8"]]) if (isBlank(props[f])) missing(f, r, p, expectsMissing);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed(props.phi_date_of_birth))) missing("phi_date_of_birth", "C-9", p, expectsMissing);
    if (stageId && typeof stageId === "string" && EXCLUDED_CASE_STAGES.includes(stageId)) missing("dealstage", "C-5", p, expectsMissing);
    if (!stageId) missing("dealstage", "C-5: 12/04 every test Case carries a stage", p, expectsMissing);
    return p;
  }
  for (const [f, r] of [["first_name", "B-6 / T-6"], ["last_name", "B-7 / T-6"]]) if (isBlank(props[f])) missing(f, r, p, expectsMissing);
  for (const f of CONTACT_FED[object]) if (f in props) p.push(`${f} is Contact-fed: never written on the ${object} (a read-only property sync from the workflow-made Contact)`);
  if (object === "bcba" && isBlank(props[BCBA_CREATE_PHONE])) missing(BCBA_CREATE_PHONE, "B3 (Zeke 12/16): every BCBA create carries first name, last name and phone (the workflow maps them to the Contact)", p, expectsMissing);
  if (!isValidEmail(props.email)) missing("email", object === "bcba" ? "B-8: the BCBA email, written on the record at create (record first)" : "T-7: the BT/RBT email, written on the record at create (record first)", p, expectsMissing);
  // 12/02 Zeke (Q-058): a BCBA create also needs `ucaba_email_address` (the CentralReach primary email; blank = missing-required error).
  // 12/14: not on a fallback row with a valid `email` (bcbaEmailFallback).
  if (object === "bcba" && !isValidEmail(props.ucaba_email_address) && !(bcbaEmailFallback && isValidEmail(props.email))) {
    missing("ucaba_email_address", "B4: the BCBA CentralReach primary email (12/02 Zeke Q-058; 12/14 the `email` fallback only on a row marked bcbaEmailFallback)", p, expectsMissing);
  }
  // 12/04 (rule 4; Zeke Message D): every employee create body carries a real date of birth on the record (a BT/RBT
  // only when the property is writable; else it is read on the record before Send to Onboarding = true).
  if ((object === "bcba" || !BTRBT_DOB_VIA_CONTACT) && !textDateToIso(props.date_of_birth)) missing("date_of_birth", `${object === "bcba" ? "B5" : "T2"}: 12/04 a blank or unreadable date of birth is an error before the create`, p, expectsMissing);
  if ("workday_id" in props && !workdayAtCreate) p.push("workday_id at create: no employee is created with a Workday ID unless the row is about one (Zeke 2026-11-25, 12/04)");
  return p;
}
// A HubSpot read before an Entered = Yes edit (spec: names, Case date of birth, employee email, record gate).
export function entryRequirementProblems(object, read, { expectsMissing = [], bcbaEmailFallback = false } = {}) {
  const p = [];
  if (trimmed(read[RECORD_GATE]) !== "true") missing(RECORD_GATE, "C-1 / B-1 / T-1", p, expectsMissing);
  if (trimmed(read.test_record) === "true") missing("test_record", "C-6 / B-5 / T-5", p, expectsMissing);
  if (object === "deal") {
    for (const f of ["phi_first_name__cloned_", "phi_last_name", "phi_date_of_birth"]) if (isBlank(read[f])) missing(f, "C-7 to C-9", p, expectsMissing);
    if (EXCLUDED_CASE_STAGES.includes(trimmed(read.dealstage))) missing("dealstage", "C-5", p, expectsMissing);
  } else {
    for (const f of ["first_name", "last_name"]) if (isBlank(read[f])) missing(f, "B-6 / B-7 / T-6", p, expectsMissing);
    // Record first: the script wrote the email at create; a blank one means it was lost; Entered = Yes is not written.
    if (!isValidEmail(read.email)) missing("email", object === "bcba"
      ? "B-8: the BCBA email written at create is blank or not an email"
      : "T-7: the BT/RBT email written at create is blank or not an email", p, expectsMissing);
    // 12/02 Zeke (Q-058): the BCBA create reads `ucaba_email_address` as the CentralReach primary email.
    // 12/14: a fallback row (bcbaEmailFallback) is created from a valid `email` instead.
    if (object === "bcba" && !isValidEmail(read.ucaba_email_address) && !(bcbaEmailFallback && isValidEmail(read.email))) {
      missing("ucaba_email_address", "B4: the BCBA ucaba_email_address (CentralReach primary email) is blank or not an email", p, expectsMissing);
    }
    // 12/04 (rule 4): blank on a create is an error. The BCBA's is written at create; the BT/RBT's comes from its
    // workflow-made Contact (--e2e-contact-dob): a BT/RBT without it is stopped here, before Send to Onboarding = true.
    if (!textDateToIso(read.date_of_birth)) missing("date_of_birth", object === "bcba" || !BTRBT_DOB_VIA_CONTACT
      ? `${object === "bcba" ? "B5" : "T2"}: the date of birth written at create is blank or not a date (12/04: error before the create)`
      : `T2: the BT/RBT date of birth is blank: the Contact workflow ${BTRBT_CONTACT_WORKFLOW} did not make the Contact, or --e2e-contact-dob has not run or not synced yet (12/04: error before the create)`, p, expectsMissing);
  }
  return p;
}
// A HubSpot read before any other edit on a pushed (linked) record (spec: section (b)).
// plannedStage (12/16): the stage ID the record was created in on purpose (a hand-made Case's HANDMADE stage, e.g.
// X01-4 to X01-4d in the four Cleanup stages). CU-5 still refuses any other excluded stage; only the record's own
// planned one passes (its stop-rule-2 clear sends nothing: the integration skips an excluded stage).
export function updateRequirementProblems(object, read, { expectsMissing = [], plannedStage = null } = {}) {
  const p = [];
  if (trimmed(read[RECORD_GATE]) !== "true") missing(RECORD_GATE, "CU-1 / EU-1", p, expectsMissing);
  if (trimmed(read[UPDATES_BOX]) !== "true") missing(UPDATES_BOX, "CU-2 / EU-2 (ticked by the promote workflow; never written)", p, expectsMissing);
  if (!/^\d+$/.test(trimmed(read[CR_ID_PROPERTY[object]]))) missing(CR_ID_PROPERTY[object], "CU-3 / EU-3: digits only", p, expectsMissing);
  if (trimmed(read.test_record) === "true") missing("test_record", "CU-6 / EU-5", p, expectsMissing);
  if (object === "deal") {
    for (const f of ["phi_first_name__cloned_", "phi_last_name"]) if (isBlank(read[f])) missing(f, "CU-7", p, expectsMissing);
    const readStage = trimmed(read.dealstage);
    if (EXCLUDED_CASE_STAGES.includes(readStage) && readStage !== plannedStage) missing("dealstage", "CU-5", p, expectsMissing);
  } else {
    for (const f of ["first_name", "last_name"]) if (isBlank(read[f])) missing(f, "EU-6", p, expectsMissing);
  }
  return p;
}

// ---- Hand-made records (spec 3.3; required-fields gaps 3 and 5) ----
// key -> { set (whose values it copies), object, letter (display names), row, proves, extra, expectsMissing,
// expected (the outcome text), stage (Case dealstage from STAGES), onlyOnRequest, ownRecord, workdayAtCreate,
// entryAtCreate }.
// Record first (Zeke 2026-11-25): a hand-made BCBA / BT/RBT gets its own `email` on the record; no Contact.
// 12/04: an employee create is a success with External System ID = the HubSpot record ID (no waiting outcome).
const HM_CREATE = "if it creates: success, External System ID = the HubSpot record ID, no Workday ID at create (12/04)";
// A BT/RBT carries Send to Onboarding = true in its create body only when its date of birth can be too.
const BT_ENTRY_AT_CREATE = BTRBT_DOB_VIA_CONTACT ? {} : { ...EMPLOYEE_ENTRY_PROPS };
// The NY-W round, for the hand-made names and values that name it.
const NYW_ROUND = setById("NYW").round;
// Not re-expressible as an update (task 4): these rows prove the CREATE-path Workday lookup
// (src/lib/syncDecisions.mjs:60-73 employeeCreateLookupDecision, run only when an unlinked record holds a
// Workday ID at Entered = Yes). The update path (linkedEmployeeIdentity, :25-57) never looks for another
// holder of a Workday ID, so an update form would prove a different rule. LV-29 also CREATES a CentralReach
// employee with Workday ID 5163947. Held until Zeke rules: accept as exceptions, or allow these hand-made
// records (U-26 and U-32 never create a CR record) to hold a Workday ID. They sit in their own pushes
// (E5-BACKUP-WD, E11-ERR-A-U32), so they block nothing else.
// Ruling d (2026-11-25): approved EXCEPTIONS, not held. The client: "Just start a new test if there are any
// duplicate Workday IDs. We are not doing anything with the Workday IDs outside of testing a Workday."
// Orchestrator's reading: LV-29a/b, U-26, U-32 and X07a-2 are dropped as exceptions; --e2e-handmade never
// creates these records and no push writes them.
const WORKDAY_AT_CREATE_EXCEPTION = "dropped as an approved exception (ruling d, 2026-11-25): the row needs an unlinked record holding a " +
  "Workday ID at Entered = Yes (the create-path Workday lookup, src/lib/syncDecisions.mjs:60-73); no employee is created with a " +
  "Workday ID, and the client: \"Just start a new test if there are any duplicate Workday IDs.\"";
// The approved exceptions (rows not run), for the run report.
export const EXCEPTIONS = Object.freeze({
  "LV-29a": WORKDAY_AT_CREATE_EXCEPTION, "LV-29b": WORKDAY_AT_CREATE_EXCEPTION, "U-26": WORKDAY_AT_CREATE_EXCEPTION,
  "U-32": WORKDAY_AT_CREATE_EXCEPTION, "X07a-2": WORKDAY_AT_CREATE_EXCEPTION
});
// Record first (Zeke 2026-11-25): a leg that changed an employee value on the employee Contact the script created.
// The script no longer creates or knows that Contact (a sandbox workflow makes it from the record), and the record
// properties it feeds are property syncs (calculated, read-only on the BCBA / BT/RBT: sandbox GET 2026-11-25), so the
// value cannot be written on the record either. Held in their own push (HELD-RECORD-FIRST) so they block nothing else.
const recordFirstHold = (was) => `HELD (record first, Zeke 2026-11-25): this leg wrote ${was} on the employee Contact the script ` +
  "created. The script creates no employee Contact any more (a sandbox workflow makes it from the record), and the matching " +
  "BCBA / BT/RBT properties are read-only property syncs from that Contact (sandbox GET 2026-11-25), so the script can write the " +
  "value nowhere. UNBLOCKED BY: Zeke's ruling, one of (1) the script finds the workflow-made Contact through the record's " +
  "association and writes it there (with the same marker and fresh-record checks), (2) Zeke makes the change on the HubSpot " +
  "screen at the step, or (3) the row is an approved exception.";
// proves: the requirement IDs (BUILD-PLAN section 9, as in requirement-tests.json) the record proves. ownRecord: why a
// set record cannot carry the row (Zeke 12/04: reuse the create-round records); a record with a create-time difference
// (extra, stage, expectsMissing, copiesFrom, guardian, workdayAtCreate, entryAtCreate) needs no ownRecord.
const OWN_UNLINKED = "must stay unlinked (no CentralReach record): a set record is linked after E3";
// PHASE B (E7.S): the SDI record sets. Case key, its stage move, and the employee keys `${set}-BCBA` / `${set}-BT`.
export const SDI_SETS = Object.freeze([
  { set: "SDI-PAU", cases: ["SDI-PAU"], to: ["paused"], caseRow: "SDI-C1", bcbaRow: "SDI-B1", btRow: "SDI-T1", employeeSet: "NYW" },
  { set: "SDI-DISQ", cases: ["SDI-DISQ"], to: ["disqualified"], caseRow: "SDI-C2", bcbaRow: "SDI-B2", btRow: "SDI-T2", employeeSet: "COW" },
  { set: "SDI-DIS", cases: ["SDI-DIS"], to: ["discharged"], caseRow: "SDI-C3", bcbaRow: "SDI-B3", btRow: "SDI-T3", employeeSet: "NJW" },
  { set: "SDI-CL", cases: ["SDI-CL"], to: ["closedLost"], caseRow: "SDI-C4", bcbaRow: "SDI-B4", btRow: "SDI-T4", employeeSet: "NYW" },
  { set: "SDI-2C", cases: ["SDI-2C-A", "SDI-2C-B"], to: ["paused", "discharged"], caseRow: "SDI-C5", bcbaRow: "SDI-B5", btRow: "SDI-T5", employeeSet: "COW" }
]);
// REBIND SHOULD-FIX 7: the SDI employees (hand-made keys), for the `inactive` reads of SDI-C0 link 3.
const SDI_EMPLOYEES = SDI_SETS.flatMap((x) => [`${x.set}-BCBA`, `${x.set}-BT`]);
// The five BT/RBT work-address properties (R51: blank at create on the SDI-PAU BT/RBT, nothing sent).
export const WORK_ADDRESS_PROPERTIES = Object.freeze(["street_address__work_", "apartment__work", "city__work_", "state__work_", "postal_code__work_"]);
function sdiRecords() {
  const out = {};
  for (const sdi of SDI_SETS) {
    sdi.cases.forEach((key, i) => {
      out[key] = { set: "NYW", object: "deal", row: sdi.caseRow, proves: ["BR19"], stage: "firstThreeDays", entryAtCreate: true,
        guardian: { firstname: `Sdi Azure Test R${setById("NYW").round} HM ${key.replace(/-/g, "")}`, lastname: "Swanson" },
        extra: { [ENTRY.deal]: ENTRY_YES },
        expected: `${sdi.caseRow}${sdi.cases.length > 1 ? ` (${"ab"[i]})` : ""}: one webhook create on First Three Days; E7.S moves it to ${sdi.to[i]}` };
    });
    out[`${sdi.set}-BCBA`] = { set: sdi.employeeSet, object: "bcba", letter: `${sdi.set.replace(/-/g, "")}B`, row: sdi.bcbaRow, proves: ["B4"],
      ownRecord: "linked only to its own SDI Case(s): a set BCBA is linked to a W-set Case (stage-driven Inactive would reach the W set)",
      expected: `${sdi.bcbaRow}: created Active (INA-B0, CentralReach GET isActive = true), Inactive after every linked Case is at an Inactive stage` };
    out[`${sdi.set}-BT`] = { set: sdi.employeeSet, object: "bt", letter: `${sdi.set.replace(/-/g, "")}T`, row: sdi.btRow, proves: ["T2"],
      extra: { final_confirmed_start_date_1: "2027-01-04", ...(sdi.set === "SDI-PAU" ? Object.fromEntries(WORK_ADDRESS_PROPERTIES.map((x) => [x, ""])) : {}) },
      // SDI-DISQ BT/RBT (M02): the Contact phone `12345` add-on is NOT BUILT (the script writes no employee Contact phone;
      // record first): M02 is UNIT-ONLY on this record (q8SkipBadField.test.mjs:294), the row's own fallback.
      // Zeke 12/18 ("For now never deactivate the bt's/rbt's"): the Case chain sets its `inactive`, never its isActive.
      expected: `${sdi.btRow}: created Active (date 1 filled, CentralReach GET isActive = true); stays Active through the Case chain (Zeke 12/18)` };
  }
  return out;
}
// Zeke 12/16 (required fields): "For each entity, the required fields do not need to be tested as blank because those
// required fields have to be filled in in HubSpot first before a record is created in HubSpot." The create-form required
// fields, internal names by sandbox GET 2026-12-16 (BCBA 2-72890322, BT/RBT 2-72890325, Case 0-3). No leg creates a
// record with one of them blank or clears one; the legs that did are removed and printed NOT RUN with this reason.
export const HUBSPOT_FORM_REQUIRED = Object.freeze({
  bcba: Object.freeze(["first_name", "last_name", "email", "home_state", "location", "phone_number", "referral_source"]),
  bt: Object.freeze(["first_name", "last_name", "email", "phone_number_entry_form", "bt_rbt_type", "referral_source", "location"]),
  deal: Object.freeze(["dealname", "pipeline", "dealstage", "phi_first_name__cloned_", "phi_last_name", "the associated Contact"])
});
export const REQUIRED_NOT_RUN_REASON = "Required in HubSpot; CentralReach never receives a blank (Zeke 12/16)";
// leg: the removed leg; push: where it was; check: the check that prints it NOT RUN; cells: the matrix cells it filled.
export const REQUIRED_BLANK_DROPPED = Object.freeze([
  { leg: "X02-1", push: "E3-ENTER-HM", check: "E3-HM", what: "hand-made CO-W Case created with phi_last_name blank", cells: ["CK-03 (create half)", "CF-04 (blank name)"] },
  { leg: "X04-3a", push: "E3-ENTER-HM", check: "E3-HM", what: "hand-made BT/RBT created with email blank", cells: ["TK-13 (blank email)", "TF-09 (create: blank)"] },
  { leg: "X04-3b", push: "E3-ENTER-HM", check: "E3-HM", what: "hand-made BT/RBT created with last_name blank", cells: ["TK-13 (blank last name)", "TF-06 (blank)"] },
  { leg: "NJ-5", push: "E3-ENTER-HM", check: "E3-HM", what: "hand-made BCBA created with email and ucaba_email_address blank", cells: ["BK-07 (no usable primary email)"] },
  { leg: "Q8-4b", push: "E3-ENTER-HM", check: "E3-HM", what: "hand-made BCBA created with email blank and a malformed ucaba_email_address", cells: ["BK-07 (unreadable primary email, email blank)"] },
  { leg: "X03-1a", push: "E3-ENTER-HM", check: "E3-HM", what: "hand-made BCBA with first_name blank", cells: ["BK-07 (blank first name)", "BF-06 (create)"] },
  { leg: "X03-1b", push: "E3-ENTER-HM", check: "E3-HM", what: "hand-made BCBA with last_name blank", cells: ["BK-07 (blank last name)"] },
  { leg: "LV-42", push: "E8-SETUP", check: "E9-SWEEP", what: "NJ-W BT/RBT 1 first_name cleared for the daily sweep, restored at E9.3 (E9-RESTORE)", cells: ["TF-05 (LV-42)"] },
  { leg: "NAME-B", push: "E11-ERR-A", check: "E11-ERR-A", what: "NJ-W BCBA first_name cleared, then restored", cells: ["BF-06 (blank first name)"] },
  { leg: "X04-3 (update leg)", push: "E11-ERR-B", check: "E11-ERR-B", what: "NJ-W BT/RBT 2 first_name cleared, restored at E11-RESTORE-B", cells: ["TF-05 (X04-3 update leg)", "TK-13 (blank first name)"] },
  { leg: "X06-2", push: "E12-LINKED", check: "E12-LINKED", what: "NJ-W BT/RBT 2 location cleared, then restored", cells: ["TK-16 (blank Work State)"] },
  { leg: "TL3 (U1c)", push: "E12-LINKED", check: "E12-LINKED", what: "NJ-W BT/RBT 1 bt_rbt_type cleared", cells: ["TK-16 (blank bt_rbt_type)"] },
  { leg: "X02-2", push: "E13-BLANK-c", check: "E13-BLANK", what: "NJ-W Case phi_first_name__cloned_ cleared, then restored", cells: ["CK-03 (update half)", "CF-04 (blank name)"] },
  { leg: "U2-3b", push: "E13-BLANK-SRC", check: "E13-SRC-BLANK", what: "U2-3b-T email cleared, then restored", cells: ["TK-15 (U2-3b-T email blank)", "TF-09 (update: blank)"] }
].map(Object.freeze));
export const requiredNotRun = (check) => REQUIRED_BLANK_DROPPED.filter((d) => d.check === check)
  .map((d) => ({ row: d.leg, text: `${REQUIRED_NOT_RUN_REASON}: NOT RUN (${d.what}; ${d.cells.join(", ")})` }));
// Zeke 12/16 (B3): the sandbox BCBA `ucaba_email_address` has an EMAIL validation rule (HubSpot refuses a malformed value
// at write; the rule stays), so the malformed-UCA legs cannot be written. They are UNIT-ONLY: not FAIL, not refused; the
// run goes on. Each push prints the line where the leg was (b3Line) and its check prints the row NOT RUN (b3NotRun).
// leg: the matrix row; push: where it was; check: the check that prints it NOT RUN; cells: the matrix cells it filled.
export const B3_UNIT_ONLY_REASON = "UNIT-ONLY (Zeke 12/16 B3: sandbox EMAIL validation rule)";
export const B3_UNIT_ONLY = Object.freeze([
  { leg: "INA-B1m", push: "E3-ENTER-HM", check: "E3-PH", what: "PH-CO-B created with a malformed ucaba_email_address (create from `email`, skip note)", cells: ["BK-03 (INA-B1m)"] },
  { leg: "INA-B3c", push: "E4-PH", check: "E4-PH-4", what: "PH-NY-B leg 4: ucaba_email_address set malformed (noop + skip note, never activates)", cells: ["BK-03 (INA-B3c)"] },
  { leg: "BCBA-102", push: "E11-FORCED-LV18-MAL", check: "E11-FORCED-MAL", what: "NY-W BCBA ucaba_email_address set malformed, its paired good edit and its restore",
    cells: ["BF-10 (NY Round 2, E11.3)", "BK-08 (BCBA-102)"] }
].map(Object.freeze));
export const b3NotRun = (check) => B3_UNIT_ONLY.filter((d) => d.check === check)
  .map((d) => ({ row: d.leg, text: `${B3_UNIT_ONLY_REASON}: NOT RUN (${d.what}; ${d.cells.join(", ")})` }));
export const b3Line = (leg) => {
  const d = B3_UNIT_ONLY.find((x) => x.leg === leg);
  return `${d.leg} ${B3_UNIT_ONLY_REASON}: not written (${d.what}); \`e2e-check.sh ${d.check}\` prints it NOT RUN.`;
};
// Zeke 12/16: "A BCBA or BT/RBT is never created in HubSpot in an inactive stage." INS-C1 (an employee created with the
// Inactive signal already on: SIG-C-B, made in BCBA Disqualified before its first run) is not a real process path. It
// is removed from the live run: E3.3 parts 4 and 5 print the line below and write nothing (the part numbers are
// unchanged), its two reads print it NOT RUN, and SIG-C-B is archived (--e2e-archive; HANDMADE `withdrawn`). Its
// CentralReach employee is left as is. The unit test (src/tests/smoke/inactiveSignal.test.mjs:282) stays.
// leg: the matrix row; push / part: where it was; check: the read that prints it NOT RUN; cells: the matrix cells it filled.
export const NOT_REAL_PATH_REASON = "not a real path (Zeke 12/16)";
export const NOT_REAL_PATH = Object.freeze([
  { leg: "INS-C1 (set-up)", push: "E3-ENTER-HM", part: 4, check: "E3-SIGCB-PRE", what: "SIG-C-B moved to BCBA Disqualified before its first run, then `inactive` read", cells: ["BK-04 (INS-C1)"] },
  { leg: "INS-C1", push: "E3-ENTER-HM", part: 5, check: "E3-SIGCB", what: "SIG-C-B Entered with the Inactive signal on (POST, then PUT isActive false)", cells: ["BK-04 (INS-C1)"] }
].map(Object.freeze));
export const notRealPathNotRun = (check) => NOT_REAL_PATH.filter((d) => d.check === check)
  .map((d) => ({ row: d.leg, text: `${NOT_REAL_PATH_REASON}: NOT RUN (${d.what}; ${d.cells.join(", ")})` }));
export const notRealPathLine = (leg) => {
  const d = NOT_REAL_PATH.find((x) => x.leg === leg);
  return `${d.leg} ${NOT_REAL_PATH_REASON}: NOT RUN, nothing is written (${d.what}); \`${d.check === "E3-SIGCB-PRE" ? "--e2e-status" : "e2e-check.sh"} ${d.check}\` prints it NOT RUN.`;
};
// Zeke 12/16 ("Yes, fill them"): a Case needs an associated Contact, so every hand-made Case has a Guardian, made
// first and associated (Parent/Guardian) like the sets. No referral answer or "Other" text: workflow 1954352225
// copies nothing to the Case (its branches need one of the two).
const hmGuardianOf = (setId, key) => ({ firstname: `Don Azure Test R${setById(setId).round} HM ${key.replace(/-/g, "")}`, lastname: "Swanson" });
// Zeke 12/19 (INA-B4): the address PH-NY-B is created with (its `email`; the UCA is blank). CentralReach's employee PUT
// cannot change the primary email, so CentralReach keeps this address on every later leg (sent lower-cased at create).
export const PH_NY_CREATE_EMAIL = `zeke+bcba_hm_phny_azure_test_${setById("NYW").round}${EMAIL_AT}`;
export const PH_CO_CREATE_EMAIL = `zeke+bcba_hm_phco_azure_test_${setById("COW").round}${EMAIL_AT}`;
export const HANDMADE = Object.freeze({
  // FINAL (SHOULD-FIX 8): the matrix row is R2-30; the record key stays CO-30 (run sheet E2.2 names it).
  "CO-30": { set: "COW", object: "deal", row: "R2-30", proves: ["C3"], guardian: hmGuardianOf("COW", "CO-30"), extra: { phi_date_of_birth: "" }, expectsMissing: { fields: ["phi_date_of_birth"], outcome: "error: missing date of birth, no create" } },
  "X01-4": { set: "COW", object: "deal", row: "X01-4", proves: ["BR6"], guardian: hmGuardianOf("COW", "X01-4"), stage: "cleanup1", expectsMissing: { fields: ["dealstage"], outcome: "skipped excluded_stage" } },
  "X01-4b": { set: "COW", object: "deal", row: "X01-4", proves: ["BR6"], guardian: hmGuardianOf("COW", "X01-4b"), stage: "cleanup2", expectsMissing: { fields: ["dealstage"], outcome: "skipped excluded_stage" } },
  "X01-4c": { set: "COW", object: "deal", row: "X01-4", proves: ["BR6"], guardian: hmGuardianOf("COW", "X01-4c"), stage: "cleanup3", expectsMissing: { fields: ["dealstage"], outcome: "skipped excluded_stage" } },
  "X01-4d": { set: "COW", object: "deal", row: "X01-4", proves: ["BR6"], guardian: hmGuardianOf("COW", "X01-4d"), stage: "cleanup4", expectsMissing: { fields: ["dealstage"], outcome: "skipped excluded_stage" } },
  // X02-1, X04-3a, X04-3b, NJ-5, Q8-4b, X03-1a and X03-1b removed 12/16 (REQUIRED_BLANK_DROPPED): each was created
  // with a required field blank (name or email), which HubSpot requires before a record exists.
  // Coverage fix 12/11 (must-fix 6 a): the BT/RBT side of the Q8 create exception: a malformed `email` (CentralReach
  // requires it) still fails the create (src employeeSyncWorkflow.mjs: checked before the validator).
  "Q8-4b-T": { set: "NJB", object: "bt", letter: "H", row: "Q8-4b", proves: ["T2"], extra: { email: "azure-test-not-an-email" }, expected: HM_CREATE,
    expectsMissing: { fields: ["email"], outcome: "error: Unreadable value: email, no create, no CentralReach call (a malformed primary email is not a skip on a create)" } },
  // Coverage fix 12/11 (must-fix 6 b): Q8 on a create: an unreadable OPTIONAL value is skipped and the employee is
  // created (D-2026-12-09-18). gender_new gets GATE.g018.bcbaGender (the BCBA-098 value) before Send to Onboarding.
  // G0-18 bcbaGender false (12/16): no unreadable gender_new can be stored, so Q8-OPT is NOT RUN (held, never created).
  "Q8-OPT-B": { set: "NJB", object: "bcba", letter: "F", row: "Q8-OPT", proves: ["B6"], ...(g018Off("bcbaGender") ? { hold: g018NotRunText("bcbaGender") } : {}),
    expected: "Q8-OPT: one create (success); gender_new not sent (CentralReach gender blank); last_sync_error names gender_new",
    ownRecord: "its create carries an unreadable gender_new; a set record's create stays clean for its own rows" },
  // 12/04 (rule 4): a blank employee date of birth is an error before the create (no placeholder): the only employee
  // records without one (DOB-T: the BT/RBT whose Contact gets no date). The Case equivalent is CO-30 (blank
  // phi_date_of_birth, src validateClientPayload.mjs:26-30).
  "DOB-B": { set: "NJB", object: "bcba", letter: "D", row: "DOB-B (12/04 rule 4)", proves: ["B5"], extra: { date_of_birth: "" }, expected: HM_CREATE,
    expectsMissing: { fields: ["date_of_birth"], outcome: "error: Missing required field: date_of_birth, no create, no CentralReach call" } },
  "DOB-T": { set: "NJB", object: "bt", letter: "G", row: "DOB-T (12/04 rule 4)", proves: ["T2"], ...(BTRBT_DOB_VIA_CONTACT ? {} : { extra: { date_of_birth: "" } }), expected: HM_CREATE,
    expectsMissing: { fields: ["date_of_birth"], outcome: "error: Missing required field: date_of_birth, no create, no CentralReach call" } },
  "CR-400-B": { set: "NYW", object: "bcba", letter: "D", row: "CR-400", proves: ["BR9"], extra: { last_name: `Swanson BCBA Azure Test R${NYW_ROUND} HM #400` }, expected: "CR-400: CentralReach is expected to refuse the create" },
  "CR-400-T": { set: "NYW", object: "bt", letter: "D", row: "CR-400", proves: ["BR9"], extra: { last_name: `Swanson Azure Test R${NYW_ROUND} HM #400` }, expected: "CR-400: CentralReach is expected to refuse the create" },
  "CR-400-B2": { set: "NYW", object: "bcba", letter: "E", row: "CR-400", proves: ["BR9"], extra: { first_name: "Azure Test ".repeat(10).slice(0, 101) }, expected: "CR-400 candidate 2", onlyOnRequest: true },
  "CR-400-T2": { set: "NYW", object: "bt", letter: "E", row: "CR-400", proves: ["BR9"], extra: { first_name: "Azure Test ".repeat(10).slice(0, 101) }, expected: "CR-400 candidate 2", onlyOnRequest: true },
  // 12/11 pruning (Zeke BB4 / BB5: "We don't need to test any unticking or ticking"; Q1 "leave this"): the hand-made
  // records HM-LV28, G-3, G-8, X04-2 and X04-2-B are removed with rows LV-28, G-3, G-8, X04-2 / X04-2b / X04-2c.
  // 12/11 pruning review: X02-3 is removed with E6.3 / X07a-9 (Zeke hand-ticks the creates box: a ticking test).
  "G-4": { set: "NYW", object: "bt", letter: "F", row: "G-4", proves: ["BR4"], expected: HM_CREATE, ownRecord: OWN_UNLINKED },
  "G-5": { set: "NYW", object: "deal", row: "G-5", proves: ["K4"], guardian: { firstname: `Don Azure Test R${NYW_ROUND} HM G5`, lastname: "Swanson" } },
  // Zeke 12/17 ("Yes, add both"; matrix CK-22, TK-02): the Round 2 record-gate negatives. Brand-new, created WITHOUT
  // sandbox_test_field (`noRecordGate`; RECORD_GATE_NEGATIVE is the one allowance of the create guard), every other create
  // value as a hand-made record of the NY-W set (required fields filled, no Workday ID, no trigger at create). Push E6-RGNEG
  // then sets the trigger the same day: Entered = Yes on the Case (its Guardian made first), Send to Onboarding with
  // send_to_credentialing Yes on the BT/RBT. Expected: no CentralReach record, no HubSpot write-back, a record_gate skip
  // (or no run at all) in App Insights. The positive half (gate true syncs) is every Round 1 record.
  "RG-NEG-C": { set: "NYW", object: "deal", row: "CK-22 (negative)", proves: ["BR4"], guardian: hmGuardianOf("NYW", "RG-NEG-C"), noRecordGate: true,
    expectsMissing: { fields: [RECORD_GATE], outcome: "record gate blank: skipped record_gate, no CentralReach call, no HubSpot write-back" },
    ownRecord: "the record-gate negative: the only Case created without sandbox_test_field (Zeke 12/17)" },
  "RG-NEG-T": { set: "NYW", object: "bt", letter: "RGT", row: "TK-02 (negative)", proves: ["BR4"], noRecordGate: true,
    expectsMissing: { fields: [RECORD_GATE], outcome: "record gate blank: skipped record_gate, no CentralReach call, no HubSpot write-back" },
    ownRecord: "the record-gate negative: the only BT/RBT created without sandbox_test_field (Zeke 12/17)" },
  // 12/15 (Zeke: "every single record gets this field set ... Sandbox Test Field is equal to True"): U-45a-C / B / T
  // (created without sandbox_test_field, row U-45) are removed; no record is created without it (createRecordGateProblems).
  // LV-29, U-26, U-32 test a Workday ID held at create: approved EXCEPTIONS (ruling d), never created.
  "LV-29a": { set: "NJB", object: "bt", letter: "D", row: "LV-29", proves: ["BR3"], exception: WORKDAY_AT_CREATE_EXCEPTION },
  "LV-29b": { set: "NJB", object: "bt", letter: "E", row: "LV-29", proves: ["BR3"], exception: WORKDAY_AT_CREATE_EXCEPTION },
  // Ruling e: LV-26 (the lookup-failure retry create) on its own fresh hand-made BT/RBT (NJ values, record first, no Workday ID).
  // Review 2 M5: dedicated fresh records of this run for the BLANK cases. LV-31: produced through the SOURCE (the
  // Case association removed so Active Cases Sync blanks the count; no script writes active_cases_count).
  // U2-3 / U2-3b (record first, Zeke 2026-11-25): the email is script-written now, so the blank is written on the record.
  // FIX PASS M2 (matrix "NOT made": U2-3-B; U2-3 runs on the NY-W BCBA, push E13-U23B): the U2-3-B record is removed.
  "U2-3b-T": { set: "NYW", object: "bt", letter: "M", row: "U2-3b", proves: ["T2"], extra: { ...BT_ENTRY_AT_CREATE }, entryAtCreate: !BTRBT_DOB_VIA_CONTACT, expected: "U2-3b: one create (success), then linked; then the record email is blanked",
    ownRecord: "review 2 M5: a dedicated record for the blank primary email" },
  "LV-31-T": { set: "COW", object: "bt", letter: "D", row: "LV-31", proves: ["T7"], expected: "LV-31: one create (success), then linked; active_cases_count from Active Cases Sync",
    ownRecord: "its active case count comes from its own Case association (LV-31-C)" },
  // Never Entered: only the Case end of the LV-31-T association that drives active_cases_count (no CentralReach record).
  "LV-31-C": { set: "COW", object: "deal", row: "LV-31", proves: ["T7"], guardian: hmGuardianOf("COW", "LV-31-C"), ownRecord: "only the Case end of the LV-31-T association; never Entered" },
  "LV-32a": { set: "NJW", object: "bt", letter: "A", row: "LV-32", proves: ["T1", "TL1"], extra: { location: "New Jersey;New York", ...BT_ENTRY_AT_CREATE }, entryAtCreate: !BTRBT_DOB_VIA_CONTACT, expected: "LV-32: one create (success, External System ID = the HubSpot record ID); the row reads the form" },
  // PHASE B (BT/RBT review): LV-32b dropped (its record and its create removed).
  "U-26": { set: "NYW", object: "bcba", letter: "I", row: "U-26", proves: ["BR11"], exception: WORKDAY_AT_CREATE_EXCEPTION },
  "U-32": { set: "NYW", object: "bt", letter: "K", row: "U-32", proves: ["BR11"], exception: WORKDAY_AT_CREATE_EXCEPTION },
  // FINAL (SHOULD-FIX 8): row U-44 is REMOVED 12/14 (no typed-ID test); the record keeps its key (run sheet E2.2) and is only
  // the second BT/RBT of the U-13 / U-14 label legs.
  "U-44": { set: "NYW", object: "bt", letter: "L", row: "U-13 / U-14 (second BT/RBT; row U-44 REMOVED 12/14)", proves: ["BR9"], expected: HM_CREATE, ownRecord: OWN_UNLINKED },
  // QE / QS (ledger R87): the LV-45R record is removed (a typed-ID leg).
  // Coverage fix 12/11: HM-REENROL-B removed. The set BCBAs (NY-W, CO-W, NJ-W) carry Send to Onboarding = true in their
  // create body (12/15: the REENROL create-after-tick judge is removed with the create gate box);
  // the extra record would have made a CentralReach employee no row asks for (matrix M:402, run sheet :282).
  // 12/04 (rule 9): a second HubSpot record with the Workday ID of a linked record is stopped. Created WITH that
  // Workday ID (the row is about one); Entered only after E4-WD has set it on the linked NY-W record (push E4-DUPWD).
  "HM-DUPWD-B": { set: "NYW", object: "bcba", letter: "L", row: "DUPWD (12/04 rule 9)", proves: ["BR11"], extra: { workday_id: setById("NYW").workday.bcba }, workdayAtCreate: true,
    expected: "error ANOTHER_HUBSPOT_RECORD_LINKED (the linked NY-W record holds this Workday ID), no create, no CentralReach write" },
  "HM-DUPWD-T": { set: "NYW", object: "bt", letter: "O", row: "DUPWD (12/04 rule 9)", proves: ["BR11"], extra: { workday_id: setById("NYW").workday.bt1 }, workdayAtCreate: true,
    expected: "error ANOTHER_HUBSPOT_RECORD_LINKED (the linked NY-W record holds this Workday ID), no create, no CentralReach write" },
  // QP 3.3 item 3 (stage-walk plan 2.1; Zeke QO; ledger SW-00): the walk Case. Created on Intake Complete with case_status
  // Warm (the create value, QO; keepCaseStatus passes it through createAllowedWorkflowProps), Entered at create (one
  // webhook create, one new CentralReach client), initial_auth_tracks Prior Authorization Required (walk step 6), no staff
  // associations (segment B needs a bare Case) and every hijack-guard field blank (WALK_C_BLANKS; stage-walk.mjs checks
  // them by GET before the first move). Walked by stage-walk.mjs --walk case, then --walk after-ongoing (run step E7.W).
  "WALK-C": { set: "NYW", object: "deal", row: "WALK-C create (QO)", proves: ["BR19"], stage: "intakeComplete", keepCaseStatus: true, entryAtCreate: true,
    guardian: { firstname: `Walk Azure Test R${NYW_ROUND} HM WALKC`, lastname: "Swanson" },
    extra: { case_status: "Warm", [ENTRY.deal]: ENTRY_YES, initial_auth_tracks: "Prior Authorization Required",
      ...Object.fromEntries(["currently_receiving_aba_services_", "prior_auth_steps_required", "n2nd_eligibility_check_status", "ia_bcba_name",
        "initial_assessment_bcba_assigned", "crentered_ongoing_auth", "ia_signed_by_parentguardian", "case_fail", "confirmed_start_date",
        "checkpoints__ia_in_process"].map((p) => [p, ""])) },
    expected: "WALK-C (QO): one webhook create, CR ID and link written; case_status Warm after create; labels All Clients + state + Active Client 1125427 + Pending 97151 Services 1156742, none of the 15 stage labels" },
  // ---- PHASE B (12/14; BCBA change set B-064 / RECORDS as corrected by its review) ----
  // The BCBA fallback records (12/14 option b). Created at E2.2 with NO Case association; Entered at E3.3 (PH-NY-B,
  // PH-CO-B) by push E3-ENTER-HM. Every Active / Inactive verdict is the CentralReach GET `isActive` (CHECKS E3-PH, E4-PH-*).
  // Zeke 12/16 (B3): INA-B1m (the create with a malformed UCA) is UNIT-ONLY (B3_UNIT_ONLY). PH-CO-B still carries
  // INS-X1 (1), INS-X1 (2) and INS-X2 (push E11-TERM, check E11-PH), which need an Inactive placeholder (no valid UCA at
  // create), not a malformed value: it is created with the UCA blank, like PH-NY-B. A valid UCA would create it Active
  // (not a placeholder), and INS-X1 (2) would no longer test a valid UCA arriving after the signal.
  "PH-NY-B": { set: "NYW", object: "bcba", letter: "PHNY", row: "INA-B1", proves: ["B4"], bcbaEmailFallback: true,
    extra: { ucaba_email_address: "", email: PH_NY_CREATE_EMAIL },
    expected: "INA-B1 HARD GATE: one create POST from `email` (lower-cased), then GET + PUT isActive false; CentralReach GET isActive = false" },
  "PH-CO-B": { set: "COW", object: "bcba", letter: "PHCO", row: "INS-X1 set-up", proves: ["B4"], bcbaEmailFallback: true,
    extra: { ucaba_email_address: "", email: PH_CO_CREATE_EMAIL },
    expected: "INS-X1 set-up (placeholder, UCA blank): one create POST from `email` (lower-cased), then GET + PUT isActive false; CentralReach GET isActive = false" },
  // 12/15 (Zeke Q12-3; run sheet R7-B2, R7-B9, R8-3; matrix INA-B1): made with the NJ-B set records (E2.1 / E2.2, no trigger,
  // no Case association) and Entered at E5.3 a (push E5-BACKUP): a webhook create like PH-NY-B. The backup half of INA-B1
  // is UNIT-ONLY (employeeCreateWebhookOnly.test.mjs:135, :164).
  "PH-NJ-B": { set: "NJB", object: "bcba", letter: "PHNJ", row: "INA-B1", proves: ["B4"], bcbaEmailFallback: true,
    extra: { ucaba_email_address: "", email: `zeke+bcba_hm_phnj_azure_test_${setById("NJB").round}${EMAIL_AT}` },
    expected: "INA-B1: one webhook create POST from `email` (lower-cased) at E5.3 a, then GET + PUT isActive false; CentralReach GET isActive = false" },
  "EM-BAD-B": { set: "NJB", object: "bcba", letter: "EMBAD", row: "EM-BAD-B", proves: ["B4"], bcbaEmailFallback: true, extra: { ucaba_email_address: "", email: "azure-test-not-an-email" },
    expectsMissing: { fields: ["email", "ucaba_email_address"], outcome: "error: Unreadable value: email (UCA blank, 12/14), no create, 0 CentralReach calls" } },
  "DOB-U-B": { set: "NJB", object: "bcba", letter: "DOBU", row: "DOB-U-B", proves: ["B5"], extra: { date_of_birth: "02/30/1990" },
    expectsMissing: { fields: ["date_of_birth"], outcome: "error: Unreadable date: date_of_birth, no create, 0 CentralReach calls" } },
  // BT/RBT R20-T (R20): an unreadable date of birth on a create, error before any call; archived after the read (QQ).
  "R20-T": { set: "NJB", object: "bt", letter: "R20", row: "R20-T", proves: ["T2"], ...(BTRBT_DOB_VIA_CONTACT ? {} : { extra: { date_of_birth: "azure-test-not-a-date" } }),
    expectsMissing: { fields: ["date_of_birth"], outcome: "error: Unreadable date: date_of_birth, no CentralReach call, no employee_id" } },
  // ---- E7.S stage-driven Inactive (Case set R7-C16 as corrected; SDI-C0..C6, SDI-B1..B7, SDI-T1..T5, SDI-T2R, SDI-CHAIN) ----
  // Each SDI set: a Case on First Three Days (NY values, Entered at create) + its own BCBA (valid UCA: Active, INA-B0) and
  // BT/RBT (`final_confirmed_start_date_1` filled: Active). Employees are Entered at E7.S part 1 (both boxes, same
  // US/Eastern day as the create). SDI-2C: two Cases sharing one BCBA and one BT/RBT.
  ...sdiRecords(),
  // FIX PASS M6 (matrix INS-C1, run sheet R7-B2 / R7-B5): record SIG-C-B (CO values, valid UCA), made before E3.3; E3.3
  // moves it to BCBA Disqualified 1275697163, reads `inactive` = Inactive (flow 1925691739), then sets the trigger pair.
  // Zeke 12/16: withdrawn (NOT_REAL_PATH): never written again, never re-created; archived by --e2e-archive.
  "SIG-C-B": { set: "COW", object: "bcba", letter: "SIGCB", row: "INS-C1", proves: ["B4"], ownRecord: "created in a Make Inactive stage before its first run (the signal at create)",
    withdrawn: NOT_REAL_PATH_REASON,
    expected: "INS-C1: one POST, then one PUT isActive false (INACTIVE_SIGNAL_DEACTIVATED); CentralReach GET isActive = false" },
  // INS-C2 (BT/RBT text wins, ruling 8): created WITHOUT the pair; API to Terminated 1299798140; `inactive` read; then the pair.
  // Zeke 12/18 ("For now never deactivate the bt's/rbt's"): the signal on at create sends no isActive false; date 1 is
  // filled, so the placeholder rule sends none either: one POST, Active.
  "INS-C2-T": { set: "COW", object: "bt", letter: "INSC2", row: "INS-C2", proves: ["T2"], extra: { final_confirmed_start_date_1: "2027-01-04" },
    expected: "INS-C2: one POST, no isActive PUT (the signal never sets a BT/RBT Inactive, Zeke 12/18; date 1 filled); CentralReach GET isActive = true" }
});
// The hijack-guard fields the walk Case is created without (stage-walk plan 2.1 / 2.4, H1-H4, H8).
export const WALK_C_BLANKS = Object.freeze(Object.entries(HANDMADE["WALK-C"].extra).filter(([, v]) => v === "").map(([k]) => k));
// QP 3.1 item 4 (stage-walk plan 2.1-2.3; sandbox flow read 2026-12-11): the sandbox workflows a WORKFLOW step of the walk
// triggers, by GATE.stages key of the stage they move the Case to (written here: the walk helper holds no ID).
export const STAGE_MOVE_WORKFLOWS = Object.freeze({ iaInProcess: "1925730152", iaComplete: "1925715582", serviceReady: "1925725488",
  firstThreeDays: "1925730309", ongoing: "1925691755", reassessment: "1925724586" });
// Zeke 12/17 (CK-22, TK-02): the App Insights read of a record-gate negative (Zeke pastes it; no az from the run). One
// row per log call (the record-timeline grouping: Node prints the meta over several lines, one `traces` row each), kept
// when the call names the record. The gate property is SYNC_RECORD_GATE_PROPERTY = sandbox_test_field.
const recordCallsKql = (flag, condition) => String.raw`let id = "<HubSpot ID>"; traces | where timestamp > ago(2h) ` +
  String.raw`| where tostring(customDimensions.Category) == "Host.Function.Console" or tostring(customDimensions.Category) endswith ".User" ` +
  String.raw`| extend proc = strcat(cloud_RoleInstance, "/", tostring(customDimensions.ProcessId)), line = trim_start(@"\s+", message) ` +
  String.raw`| order by proc asc, timestamp asc ` +
  String.raw`| extend callNo = row_cumsum(iff((line == "}" or line matches regex @"^[A-Za-z_$][\w$]*: ") and proc == prev(proc), 0, 1)) ` +
  String.raw`| summarize at = min(timestamp), text = strcat_array(make_list(line), " ") by proc, callNo ` +
  `| where text has id | extend ${flag} = text contains ${condition} | project at, ${flag}, text | order by at asc`;
export const RECORD_GATE_SKIP_KQL = recordCallsKql("recordGateSkip", `"reasonCode: 'record_gate'"`);
// Zeke 12/19 (INA-B4): CentralReach's employee PUT refuses a changed primary email (400 "The ExternalSystemId or
// PrimaryEmail is invalid and does not match the current value."; no endpoint changes it). Every update sends back the email
// CentralReach holds; when HubSpot's differs the run stays success and logs one warn line with kind, recordId, crContactId
// and this code, never an address. Written out here, not imported from src/ (the test compares them).
export const PRIMARY_EMAIL_DIFFERS_MESSAGE =
  "CentralReach primary email differs from HubSpot; change it by hand in CentralReach (the API cannot change it)";
export const PRIMARY_EMAIL_DIFFERS_CODE = "CR_PRIMARY_EMAIL_DIFFERS";
export const PRIMARY_EMAIL_DIFFERS_KQL = recordCallsKql("emailDiffers", `"${PRIMARY_EMAIL_DIFFERS_CODE}"`);
// The App Insights half of a leg that expects the warning (Zeke reads it; the run ledger gives the UTC window).
export function primaryEmailDiffersLine(key) {
  return `App Insights (Zeke; set id to ${key}'s HubSpot ID from handmade-e2e.json): ${PRIMARY_EMAIL_DIFFERS_KQL}. Expected in this ` +
    `leg's run: one warn line with emailDiffers true ("${PRIMARY_EMAIL_DIFFERS_MESSAGE}", code ${PRIMARY_EMAIL_DIFFERS_CODE}, ` +
    "kind employee, crContactId = its CR ID, no address) and its `Sync run summary.` outcome 'success'. FAIL: no such line, or outcome 'error'.";
}
export function recordGateNegativeLine(key, checkId, matrixRow, crIdProperty) {
  return `Read \`e2e-check.sh ${checkId}\` (${matrixRow} negative on ${key}, sandbox_test_field blank, trigger set): CentralReach lookup by ` +
    `HubSpot ID none; HubSpot last_sync_status, last_sync_at, last_sync_error and ${crIdProperty} blank. App Insights (Zeke; set id to ` +
    `${key}'s HubSpot ID from handmade-e2e.json; the gate property is SYNC_RECORD_GATE_PROPERTY = ${RECORD_GATE}): ${RECORD_GATE_SKIP_KQL}. ` +
    "Expected: only calls with recordGateSkip true (\"Sync run summary.\" outcome 'skipped', reasonCode 'record_gate', gate 'create'), or no " +
    "call at all (the sandbox webhook flows enrol only Sandbox Test = true and the poller does not queue the record: record which). " +
    "FAIL: any call with outcome 'success' or 'error', or a CentralReach request.";
}
// Keys of records a push creates (saved in handmade-e2e.json like the hand-made records).
export const PUSH_CREATED = Object.freeze({
});

// 12/16: the stage ID a hand-made Case was created in on purpose (its HANDMADE `stage`), else null. The CU-5 read
// before an update compares the record's stage with this (updateRequirementProblems plannedStage).
export const handmadePlannedStage = (key) => {
  const hm = HANDMADE[key];
  return hm?.object === "deal" && hm.stage ? STAGES[hm.stage] ?? null : null;
};

// The properties of one hand-made record (spec 3.3): no gate box, Entered blank, no credentials.
// Record first (Zeke 2026-11-25; gap 3): a hand-made BCBA / BT/RBT carries its own email on the record (no Contact).
export function handmadeProps(key) {
  const props = handmadePropsWithGate(key);
  // Zeke 12/17 (CK-22, TK-02): a record-gate negative is created without sandbox_test_field (left out, not "false").
  if (!HANDMADE[key].noRecordGate) return props;
  const { [RECORD_GATE]: gate, ...withoutGate } = props;
  return withoutGate;
}
function handmadePropsWithGate(key) {
  const hm = HANDMADE[key];
  if (!hm) throw new Error(`Unknown hand-made key ${key}.`);
  const v = createValues(hm.set);
  const N = v.N;
  if (hm.object === "deal") {
    const { case_status, ...deal } = v.deal;
    // 12/04: a stage on every test Case: the row's own stage, else the set's.
    return { ...deal, dealname: `CR Azure Test R${N} HM ${key}`, ...(hm.stage ? { dealstage: STAGES[hm.stage] } : {}), ...(hm.extra ?? {}) };
  }
  const letter = hm.letter;
  const capitalizedWord = (w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
  const email = `zeke+${hm.object}_hm_${letter.toLowerCase()}_azure_test_${N}${EMAIL_AT}`;
  if (hm.object === "bcba") {
    // The set's Send to Onboarding is not copied: a hand-made record carries it only from its own `extra` (entryAtCreate).
    const { workday_id, [ENTRY.bcba]: entryOfSet, [REPLACED_EMPLOYEE_ENTRY]: credentialingOfSet, ...bcba } = v.bcba;
    // 12/16 (H0 stop): bcba_name has the HubSpot validation rule FORMAT CAPITALIZATION ("PHNY" refused): the letter as one
    // capitalized word ("Phny"); format only, still unique per key. The email keeps the lower-case letter.
    return { ...bcba, bcba_name: `Zeke Swanson Bcba Azure Test Round ${v.word} Hand Made ${capitalizedWord(letter)}${NAME_TAG}`,
      last_name: `Swanson BCBA Azure Test R${N} HM ${key}`, email, ucaba_email_address: email, ...(hm.extra ?? {}) }; // 12/02 Zeke (Q-058): both filled, same value
  }
  const { [ENTRY.bt]: btEntryOfSet, [REPLACED_EMPLOYEE_ENTRY]: btCredentialingOfSet, ...bt1 } = v.bt1;
  return { ...bt1, bt_name: `Jane Swanson Azure Test Round ${v.word} Hand Made ${letter}${NAME_TAG}`,
    last_name: `Swanson Azure Test R${N} HM ${key}`, email, ...(hm.extra ?? {}) };
}
// Zeke QQ (ledger QQ-1, R85): a negative test record (its row expects an error, or the CR-400 refused create) is
// archived right after its check (an error is not retried but stays in the daily sweep). --e2e-archive archives only
// these, only when the HubSpot record holds no CentralReach ID, and only with --write (create-test-records.mjs).
export const SDI_CASE_NOTE = Object.freeze({
  // Zeke 12/18: the stage flow sets `inactive` = Inactive on both linked employees; only the BCBA is then set Inactive in
  // CentralReach ("For now never deactivate the bt's/rbt's").
  paused: "Paused 1344955718: In-Active Client + Paused 1052650, no staffing label; linked BCBA Inactive by the stage flow (the BT/RBT stays Active, Zeke 12/18)",
  disqualified: "Disqualified 1136629070: In-Active Client, no staffing label; linked BCBA Inactive by the stage flow (the BT/RBT stays Active, Zeke 12/18)",
  discharged: "Discharged 1315313037: In-Active Client + Discharged 1052647, no staffing label; linked BCBA Inactive by the stage flow (the BT/RBT stays Active, Zeke 12/18)",
  closedLost: "Closed Lost: In-Active Client, no staffing label; linked BCBA Inactive by the stage flow (the BT/RBT stays Active, Zeke 12/18)"
});
export const PH_CO_VALID_UCA = `zeke+bcba_hm_phco_uca_azure_test_${setById("COW").round}${EMAIL_AT}`;
export const FIRST_THREE_DAYS_TRIGGER = "Success BT/RBT1";
export const PHASE_B_NEGATIVES = Object.freeze(["EM-BAD-B", "DOB-U-B", "R20-T"]);
// PHASE B (ruling 3): the FZ-2 CentralReach set-up writes run only with --write and their step's own flag.
export const FZ2_STEP_FLAGS = Object.freeze({ "E4.1": "--fz2-e41-yes", "E8.2": "--fz2-e82-yes" });
// 12/15 (Zeke Q12-3): PENDING_ZEKE_FLAGS (--wh503-zeke-answered) removed: no leg is PENDING ZEKE; an edit or record that
// still carried `pendingZeke` (or `window`) is refused (create-test-records.mjs pushPartPlan, handmadePlan).
// PHASE B (BCBA review R7-B8): the E4.9 legs on PH-NY-B. The addresses are the script's own test addresses.
const phEmail = (tagText) => `zeke+bcba_hm_ph${tagText}_azure_test_${setById("NYW").round}${EMAIL_AT}`;
// Leg 5: upper case plus a leading and trailing space; leg 6: the same address, one letter's case changed, one trailing space.
// 12/16 (field-format check, BCBA row 51): both carry RUN_TAG like every run email (format only: the legs test case and spaces).
export const PH_UCA_LEG5 = `  Zeke+BCBA_HM_PHuca_Azure_Test_${setById("NYW").round}_${RUN_TAG}@Optidge.com  `;
export const PH_UCA_LEG6 = `Zeke+BCBA_HM_PHuca_Azure_Test_${setById("NYW").round}_${RUN_TAG}@OPtidge.com `;
export const PH_UCA_STORED = PH_UCA_LEG5.trim().toLowerCase();
// Zeke 12/19 (INA-B4): CentralReach's employee PUT cannot change the primary email, so on every leg CentralReach keeps the
// create address (PH_NY_CREATE_EMAIL; every non-b3 leg's check reads primaryEmail = it). emailDiffers: the leg's run compares a
// HubSpot email that differs from it, so it ends success and logs the CR_PRIMARY_EMAIL_DIFFERS warning (primaryEmailDiffersLine,
// judged in App Insights); the switch to the UCA is a hand change in CentralReach (cutover list).
export const PH_LEGS = Object.freeze([
  { leg: 1, row: "INA-B2", props: { medicaid_id__ny: { $tag: "E49-1" } }, note: "update sent; isActive false" },
  { leg: 2, row: "INA-B3b", props: { bcba_informed_start_date: START_DATE_VALUE, medicaid_id__nj: { $tag: "E49-2" } }, note: "a start date never activates a BCBA; isActive false" },
  { leg: 3, row: "INA-B4", props: { email: phEmail("4") }, emailDiffers: true,
    note: "Zeke 12/19: status success; CentralReach primaryEmail unchanged (the create address: the API cannot change it), no PUT for the email; the CR_PRIMARY_EMAIL_DIFFERS warning in App Insights; isActive false" },
  // Zeke 12/16 (B3): UNIT-ONLY (b3: the E4-PH part prints b3Line and writes nothing; CHECKS E4-PH-4 prints it NOT RUN).
  { leg: 4, row: "INA-B3c", props: { ucaba_email_address: "azure-test-not-an-email" }, skip: true, b3: true, note: "noop + skip note (unreadable ucaba_email_address); isActive false" },
  { leg: 5, row: "INA-B3", props: { ucaba_email_address: PH_UCA_LEG5 }, active: true, enteredAfter: ENTERED_ACTIVE, emailDiffers: true,
    note: "ONE PUT: isActive true, primaryEmail = CentralReach's create address (unchanged, Zeke 12/19); the CR_PRIMARY_EMAIL_DIFFERS warning in App Insights; entered_in_centralreach = Yes (BK-20, Zeke 12/18)" },
  { leg: 6, row: "EMAIL-CASE", props: { ucaba_email_address: PH_UCA_LEG6 }, noop: true, active: true, note: "same address (case and a trailing space): noop, primaryEmail unchanged (the create address)" },
  { leg: 7, row: "INA-B5", props: { email: phEmail("7") }, noop: true, active: true, note: "noop: `email` is not read once Active; primaryEmail unchanged (the create address); isActive true" },
  { leg: 8, row: "INA-X1 HARD GATE", props: { ucaba_email_address: "", medicaid_id__ny: { $tag: "E49-8" } }, active: true,
    expectsMissing: { fields: ["ucaba_email_address"], outcome: "the UCA is cleared on purpose (INA-X1): isActive stays true, primaryEmail held (the create address)" },
    note: "isActive true (a blank UCA never deactivates); primaryEmail held (the create address)" },
  { leg: 9, row: "INA-X1b", props: { email: phEmail("9") }, active: true,
    expectsMissing: { fields: ["ucaba_email_address"], outcome: "UCA still blank: primaryEmail held (the create address), isActive true" }, note: "primaryEmail held (the create address); isActive true" },
  { leg: 10, row: "INA-X1b (UCA put back)", props: { ucaba_email_address: PH_UCA_LEG5 }, noop: true, active: true, emailDiffers: true,
    note: "one GET, no PUT; primaryEmail unchanged (the create address); the CR_PRIMARY_EMAIL_DIFFERS warning in App Insights" }
].map((leg) => (leg.b3 ? leg : { ...leg, primaryEmail: PH_NY_CREATE_EMAIL })));
// 12/15: ARCHIVE_AFTER_LAST_CHECK (U-45a-T only) removed with the U-45a records.
export const isNegativeTestRecord = (key) => {
  const h = HANDMADE[key];
  if (!h) return false;
  return h.row === "CR-400" || /^error\b/.test(String(h.expectsMissing?.outcome ?? "")) || /^error\b/.test(String(h.expected ?? ""));
};
export const NEGATIVE_TEST_RECORDS = Object.freeze(Object.keys(HANDMADE).filter(isNegativeTestRecord));
// Zeke 12/16: a hand-made record withdrawn from the run (HANDMADE `withdrawn`, e.g. SIG-C-B: NOT_REAL_PATH). It is
// never written again or re-created, and --e2e-archive may archive it even though it holds a CentralReach ID (that
// CentralReach employee is left as is).
export const isWithdrawnRecord = (key) => Boolean(HANDMADE[key]?.withdrawn);
export const WITHDRAWN_RECORDS = Object.freeze(Object.keys(HANDMADE).filter(isWithdrawnRecord));
// The date --e2e-contact-dob writes on the workflow-made Contact of a hand-made BT/RBT ("" = none: not a BT/RBT, the
// switch off, a row that expects it missing (DOB-T), a copied or exception record).
export function handmadeContactDob(key) {
  const hm = HANDMADE[key];
  if (!BTRBT_DOB_VIA_CONTACT || !hm || hm.object !== "bt" || hm.copiesFrom || hm.exception || hm.expectsMissing?.fields.includes("date_of_birth")) return "";
  return createValues(hm.set).employeeContactDob.bt1;
}

// ---- U1 (spec 4 and 10.2 to 10.4; W sets only) ----
const firstOptionNot = (not) => ({ $firstOptionNot: not });
const nextPatternOf = (list, pat, current) => {
  const next = list[(pat + 1) % 3];
  return isBlank(next) || next === current ? firstOptionNot(current) : next;
};
const suffixU1 = (v) => (isBlank(v) ? v : `${v} U1`);
const plusOne = (v) => (isBlank(v) ? v : String(Number(v) + 1));
const zipPlusOne = (v) => (isBlank(v) ? v : String(Number(v) + 1).padStart(5, "0"));
const emailU1 = (v) => (isBlank(v) ? v : v.replace(/@/, "_u1@"));
const DEAL_TEXT = ["phi_first_name__cloned_", "phi_last_name", "street_address", "home_apt", "location_city",
  "does_your_child_have_any_other_comorbid_diagnoses_", "important_information", "ongoing_central_reach_provider_supplier",
  "work_schedule_details", "btrbt_work_schedule_2_details", "finalized_client_service_hours_post_assessment",
  "service__street_address", "service__apt", "service__city", "service_address__other", "physician_name__commercial",
  "referring_provider_medicaid_id", "diagnosis_other", "policy_holder_name", "insurance_1__other__summary", "insurance_id_1",
  "insurance_2__other__summary", "insurance_id_2"];
const DEAL_NUMBERS = ["n97153_approved_assessment_hours_auth_req", "ia_hours_from_the_ia", "hours_bt_work_schedule_1", "bt_rbt_2_work_schedule"];
const DEAL_DATES = ["phi_date_of_birth", "ongoing_auth_period_start_date", "ongoing_autrh_period_end_date",
  "most_recent_asd_diagnosis_date_1", "most_recent_asd_diagnosis_date_medicaid", "phi__policy_holder_dob"];
const ALLERGY_EXPLAIN = Object.freeze({ NYW: "unknown", COW: "Not sure", NJW: "NKA" });

// The U1 values of one W set. Values are strings, { $firstOptionNot } (resolved at push time and logged),
// or { $caseStatus } (written only when GATE.caseStatusSetByWorkflow is false).
export function U1(setId) {
  if (!W_SETS.includes(setId)) throw new Error(`U1 runs on the W sets only (${W_SETS.join(", ")}); NJB gets no U1 (spec 10.7).`);
  const v = createValues(setId);
  const { pat, slot, N, NN } = v;
  const nextSlot = (list) => list[(slot + 1) % 3];
  const phoneU1 = (key) => PHONE_FORMS[PHONE_PLAN[key].forms[(pat + 1) % 3]](v.state.area, `${NN}${PHONE_PLAN[key].u1}`);
  const d = v.deal;
  const deal = {};
  for (const name of DEAL_TEXT) if (!isBlank(d[name])) deal[name] = suffixU1(d[name]);
  for (const name of DEAL_NUMBERS) if (!isBlank(d[name])) deal[name] = plusOne(d[name]);
  for (const name of DEAL_DATES) if (!isBlank(d[name])) deal[name] = addDaysIso(d[name], 1);
  for (const name of ["npi_number", "npi_number__commercial"]) deal[name] = plusOne(d[name]);
  for (const name of ["postal_code", "service__postal_code"]) if (!isBlank(d[name])) deal[name] = zipPlusOne(d[name]);
  if (!isBlank(d.stateregion)) deal.stateregion = v.state.name; // 10.2: the full state name; CR keeps the code
  // 12/04 (rule 5): the Medicaid ID state moves to the next state code (C32 "<ID U1> <next ST>").
  if (!isBlank(d.referring_provider_medicaid_id_state)) deal.referring_provider_medicaid_id_state = STATES[(slot + 1) % 3].code;
  for (const [name, list] of Object.entries(PATTERN_OPTIONS.deal)) deal[name] = nextPatternOf(list, pat, d[name]);
  deal.n1_what_type_of_insurance = nextSlot(STATE_OPTIONS.deal.n1_what_type_of_insurance);
  deal.allergies = "Confirmed"; // 10.2 fixed override (G25-ALG)
  deal.allergies__yes__explain = ALLERGY_EXPLAIN[setId];
  deal.physician_name = `Dr AzT ${N} U1, MD`; // G25-PHY
  // FIX PASS M5 (matrix U-17 on NJ-W, R2-11 on CO-W; ST-06: NY-W Cold only at E7.1 d LV-40): NY-W U1 writes no case_status.
  // REBIND (ruling 4): CO-W U1 writes Warm explicitly (R2-11; the Cold start is LB13-COLD); NJ-W writes Cold (U-17).
  if (setId === "COW") deal.case_status = { $caseStatus: "Warm" };
  else if (setId !== "NYW") deal.case_status = { $caseStatus: d.case_status === "Warm" ? "Cold" : "Warm" };

  const b = v.bcba;
  const bcba = {
    first_name: suffixU1(b.first_name), last_name: suffixU1(b.last_name), personal_email: emailU1(b.personal_email),
    medicaid_id__ny: suffixU1(b.medicaid_id__ny), medicaid_id__nj: suffixU1(b.medicaid_id__nj), medicaid_id__co: suffixU1(b.medicaid_id__co),
    gender_new: nextPatternOf(PATTERN_OPTIONS.bcba.gender_new, pat, b.gender_new),
    lba_licensure__ny: nextPatternOf(PATTERN_OPTIONS.bcba.lba_licensure__ny, pat, b.lba_licensure__ny),
    work_status: nextPatternOf(PATTERN_OPTIONS.bcba.work_status, pat, b.work_status),
    cr_billing_hold_label: b.cr_billing_hold_label === "Yes" ? "No" : "Yes",
    location: nextSlot(STATE_OPTIONS.bcba.location),
    assign_states: nextSlot(STATE_OPTIONS.bcba.assign_states),
    // 12/02 Zeke (Q-058): U1 changes the BCBA primary-email source `ucaba_email_address` (B4); `email` is not read for a BCBA.
    ucaba_email_address: emailU1(b.ucaba_email_address)
  };
  if (!isBlank(b.date_of_birth)) bcba.date_of_birth = nextDayInSameForm(b.date_of_birth);
  const btU1 = (t) => ({
    first_name: suffixU1(t.first_name), last_name: suffixU1(t.last_name), home_apt: suffixU1(t.home_apt),
    location: nextSlot(STATE_OPTIONS.bt.location), bt_rbt_type: t.bt_rbt_type === "BT" ? "RBT" : "BT",
    street_address__work_: suffixU1(t.street_address__work_), apartment__work: suffixU1(t.apartment__work),
    city__work_: suffixU1(t.city__work_), state__work_: STATES[(slot + 1) % 3].code, postal_code__work_: zipPlusOne(t.postal_code__work_),
    email: emailU1(t.email), // record first (Zeke 2026-11-25): the record email, written directly
    // Zeke 12/04: the next-day date of birth when it is on the record (switch off); else on the Contact (held).
    ...(BTRBT_DOB_VIA_CONTACT || isBlank(t.date_of_birth) ? {} : { date_of_birth: nextDayInSameForm(t.date_of_birth) })
  });
  const g = v.guardianContact;
  const guardianContact = {};
  for (const name of ["firstname", "lastname", "other___hear_about_us_"]) if (!isBlank(g[name])) guardianContact[name] = suffixU1(g[name]);
  if (!isBlank(g.email)) guardianContact.email = emailU1(g.email);
  if (!isBlank(g.phone)) guardianContact.phone = phoneU1("guardianContact");
  guardianContact.how_did_you_hear_about_us_ = nextPatternOf(PATTERN_OPTIONS.guardianContact.how_did_you_hear_about_us_, pat, g.how_did_you_hear_about_us_);
  // Record first (Zeke 2026-11-25): no employee Contact U1. Its address, city, state, ZIP, phone (and BT/RBT date of
  // birth and gender) U1 legs are held in HELD-RECORD-FIRST: on the record they are read-only property syncs.
  const u = {
    deal, bcba, bt1: btU1(v.bt1), bt2: btU1(v.bt2), guardianContact,
    // 10.2: BT/RBT 1 238 -> 240; BT/RBT 2 240 -> 238 (242 kept); BCBA 2 takes over IA 223 from BCBA 1 (Zeke 12/19 C11:
    // HubSpot allows one IA BCBA per Case, so BCBA 1 loses 223 and keeps its other labels). `bcba` is not written by its
    // own edit: the bcba2 edit's per-Case release (create-test-records.mjs planLabelChange, declared by IA_TAKEOVER) leaves it.
    associations: {
      bt1: [ASSOC.primaryBt2],
      bt2: [ASSOC.primaryBt1, ...v.associations.bt2.filter((l) => l !== ASSOC.primaryBt2)],
      bcba2: [...v.associations.bcba2, ASSOC.ia],
      bcba: v.associations.bcba.filter((l) => !IA_TAKEOVER.labels.includes(l))
    },
    credentials: CREDENTIAL_PLAN_U1(setId)
  };
  // 10.4: the closed list of NY-W additions.
  if (setId === "NYW") {
    u.deal.hubspot_owner_id = OWNER_U1; // 1 U-49 (12/04: 138851 = this owner's three lines, owners API)
    u.bcba.hubspot_owner_id = OWNER_U1; // 2 B11-4 (12/04: 140495 = this owner's three lines)
    u.bcba.date_of_birth = ""; // 3 U2-4 (the BCBA Contact city U1 is held: record first)
    // 4 U2-5 (BT/RBT 1 date of birth blank): on the record when writable; else on its Contact (HELD-RECORD-FIRST).
    if (!BTRBT_DOB_VIA_CONTACT) u.bt1.date_of_birth = "";
    u.guardianContact.location = "New Jersey"; // 5 U-48 (with case_status Warm -> Cold, U-17)
    u.guardianContact.state_dropdown = "New Jersey";
    u.deal.service__stateregion_2 = ""; // 6 C24-F (specific_home_location U1 = Other Location)
    u.deal.ongoing_auth_period_start_date = ""; // 7 X01-3
    u.deal.dealstage = { $stage: "cold", optional: true }; // 10 U-19
  }
  return u;
}

// ---- Push edits ----
// An edit: { set, record } | { handmade } | { created } target, and one of
//   props: { name: value }  values: string, { $tag: "E7a" } (value at that moment + " E7a"),
//     { $firstOptionNot }, { $stage: name }, { $before: pushId } (the value this target's property held
//     before that push wrote it), { $readFrom: target, property, suffix }, { $open: key }, { $g018: key },
//     { $caseStatus: value }, { $payorU1: true }, { $dayAhead: true };
//   setLabels / addLabels / removeLabels: { to: record | target, labels: [type IDs] } (Case side), with
//     takesOver ({ from: record, labels }: the per-Case-limited labels it takes from that set record, C11 IA_TAKEOVER);
//   create: key of PUSH_CREATED; manual: text (ends a part);
// plus row (matrix row), waitSeconds, batch, at, beforePollTickSeconds, error (the row expects an error:
// CR keeps its value), skip (Q8, 12/09: an unreadable value on an update: status success, last_sync_error names the property,
// CR keeps its value, the paired good edit syncs), crUnchanged (nothing sent), expectsMissing: { fields, outcome },
// workflowValue ({ <property>: <spec line> }: the one workflow-owned property it may set), forcedRecordGateUntick, hold, note,
// window / pendingZeke (12/15: none planned; a member carrying either is refused), precondition ({ property, want: "set" | "blank" }: read back
// before the write, set by a workflow, not this script).
const ROW_SUFFIX = { deal: "C", bcba: "B", bt1: "T", bt2: "T2" };
const setRow = (setId, record) => `${setId}-${ROW_SUFFIX[record]}`;
const tag = (step) => ({ $tag: step });
const stage = (name, extra = {}) => ({ $stage: name, ...extra });
const before = (push) => ({ $before: push });
const manual = (text) => ({ manual: text });
const ed = (set, record, props, row, extra = {}) => ({ set, record, props, row, ...extra });
const hm = (key, props, row, extra = {}) => ({ handmade: key, props, row, ...extra });
const entryProp = (object) => ENTRY[object === "deal" ? "deal" : "bcba"];
// SH-01 / R01: an employee trigger edit writes both boxes (EMPLOYEE_ENTRY_PROPS); the Case its own entry value.
const entryEdit = (object, setId) => (object === "deal" ? { [ENTRY.deal]: CASE_ENTERED[PATTERN(setId)] } : { ...EMPLOYEE_ENTRY_PROPS });
const entered = (setId, record, extra = {}) => ed(setId, record, entryEdit(record === "deal" ? "deal" : "employee", setId), setRow(setId, record), { entry: true, ...extra });
const hmEntered = (key, extra = {}) => {
  const h = HANDMADE[key];
  return hm(key, entryEdit(h.object, h.set), h.row,
    { entry: true, ...(h.expectsMissing ? { expectsMissing: h.expectsMissing } : {}), ...extra });
};
const hmClear = (key, extra = {}) => hm(key, { [entryProp(HANDMADE[key].object)]: "" }, `${HANDMADE[key].row} (stop rule 2)`,
  { crUnchanged: true, expectsMissing: { fields: [CR_ID_PROPERTY[HANDMADE[key].object], UPDATES_BOX], outcome: "Entered cleared on an unlinked record: nothing sent" }, ...extra });
// 12/04: `extra` is passed on (it was dropped before, so a caseTag note or error flag never reached the edit).
const caseTag = (setId, step, row, extra = {}) => ed(setId, "deal", { important_information: tag(step) }, row, extra);
const labels = (setId, kind, to, list, row, extra = {}) => ({ set: setId, record: "deal", [kind]: { to, labels: list }, row, ...extra });
// A label edit on a hand-made Case (Case side) towards a hand-made record.
const hmCaseLabels = (kind, caseKey, toKey, list, row, extra = {}) => ({ handmade: caseKey, [kind]: { to: { handmade: toKey }, labels: list }, row, ...extra });
// "Not linked" negatives: the update conditions they lack on purpose.
const UNLINKED = (outcome, more = []) => ({ fields: [UPDATES_BOX, "client_id_number", "employee_id", ...more], outcome });

function u1Edits(setId) {
  const u = U1(setId);
  const row = `${setId}-U1`;
  const edits = [
    labels(setId, "setLabels", "bt1", u.associations.bt1, "U-06"),
    labels(setId, "setLabels", "bt2", u.associations.bt2, "U-06"),
    labels(setId, "setLabels", "bcba2", u.associations.bcba2, "C11", { takesOver: IA_TAKEOVER,
      note: "Zeke 12/19 C11: BCBA 2 takes over IA 223 (BCBA 1 released first, its other labels kept); 131314 = BCBA 2's name alone" })
  ];
  // NJW (Zeke 2026-11-25: no NJ Aetna / Cigna): the U1 credential list equals create, so the payor step is dropped.
  const credentialsChange = JSON.stringify(CREDENTIAL_PLAN_U1(setId)) !== JSON.stringify(CREDENTIAL_PLAN(setId));
  const bcbaProps = { ...u.bcba, ...(credentialsChange ? { $payorU1: true } : {}) };
  edits.push(ed(setId, "bcba", bcbaProps, setId === "NYW" ? "NYW-U1, U-22, B11-4, U2-4" : row));
  edits.push(ed(setId, "bt1", u.bt1, setId === "NYW" ? "NYW-U1, U-21b" : row));
  edits.push(ed(setId, "bt2", u.bt2, `${setId}-T2-U1`));
  // The bcbaContact / bt1Contact / bt2Contact U1 edits: their email moved onto the record edits above; the rest is
  // held in HELD-RECORD-FIRST (record first, Zeke 2026-11-25).
  // K1: the Guardian edits one at a time, 3 minutes apart (location travels with state_dropdown).
  const guardian = Object.entries(u.guardianContact).filter(([name]) => name !== "state_dropdown");
  guardian.forEach(([name, value], i) => edits.push(ed(setId, "guardianContact",
    { [name]: value, ...(name === "location" ? { state_dropdown: u.guardianContact.state_dropdown } : {}) },
    name === "location" ? "U-48" : "K1", i ? { waitSeconds: 180 } : {})));
  edits.push(ed(setId, "deal", u.deal, setId === "NYW" ? "NYW-U1, U-49, C24-F, X01-3" : row, { waitSeconds: 180, ...("case_status" in u.deal ? { workflowValue: { case_status: "10.2 case_status Warm <-> Cold (C-R17: a script write after the last stage move; read back before the verdict)" } } : {}) }));
  return edits;
}

const BACKUP_EDIT = { deal: "important_information", bcba: "medicaid_id__nj", bt1: "home_apt" };
// The Workday ID an update push sets on a set record (SETS[].workday).
const WORKDAY = (setId, record) => setById(setId).workday[record];
// Zeke, later on 12/04: "No - only update the Care Coordinator based on what's read from hubspot". The deactivated
// owner stays on the record, so the expected result follows the src change being built for that ruling.
const DEACTIVATED_OWNER_KEPT = Object.freeze({ property: "hubspot_owner_id", want: "equals", open: "E7-OWNER.deactivateOwner" });
export const DEACTIVATED_OWNER_NOTE = "expected result follows the src change (Zeke 12/04): the deactivated owner is still on the record, " +
  "so its name is still sent; 138851 / 140495 are NOT cleared";
// 12/04 (rule 2): a Workday ID added by an update goes to field 148668; the External System ID stays the HubSpot
// record ID. There is no waiting step and no replace step any more (the old WD_STEP1 to WD_STEP3 chain is gone).
// 12/04 rows NJ-WD and NJ-WD (BT/RBT 1), E12.4. PHASE C (12/14, ledger R37): the BT/RBT 1 value is written by push
// E12-NJWD; the BCBA value stays a hand step of the BCBA row NJ-WD (not in the BT/RBT change set).
export const MANUAL_WORKDAY_VALUES = Object.freeze({ "NJW.bcba": "1938204", "NJW.bt1": "2847316" });
// FIX PASS M2 (matrix WDF-B): the off-format Workday ID sent as is with a warning (not 7 digits: outside the SU-9 guard).
export const WDF_VALUE = "AZT-123";
const LOOP_NOTE = "the first writing run sends it; for 30 minutes no later run writes to CentralReach or HubSpot; hs_lastmodifieddate equal at minutes 15 and 30";
// FIX PASS M2 (matrix U2-3 `email` leg): a new script test address.
export const U23_EMAIL = `zeke+bcba_u23_azure_test_${setById("NYW").round}${EMAIL_AT}`;
export const BCBA_WORK_EMAIL_WORKFLOW = "1925711000";
export const WD_UPDATE = "success; CentralReach field 148668 = the Workday ID; External System ID unchanged (the HubSpot record ID)";
// 12/04 (Zeke, later; src/mappings/client/caseStageLabels.mjs): the warning a sync with a blank case_status logs.
export const CASE_STATUS_BLANK_WARNING = "case_status_blank_stage_labels_skipped";
// 12/04 (rule 5.4, Q-070): the checklist tick is a success with a Q-070 info log line (never an error or waiting).
export const CHECKLIST_TICK_NOTE = "success, update sent; a Q-070 info log line (checklist ticked); External System ID unchanged";
// 12/04: rows that need a CentralReach employee whose External System ID is a Workday ID (U-24, U-30, LV-11; LV-10 (b) DROPPED 12/14).
// Every test employee is created with the HubSpot record ID and keeps it, and no script changes a CentralReach value,
// so none can be built by the scripts. Zeke 12/04 (Message D): "Mark this as a note for sandbox matrix testing and we
// will test this". The single fill-in: the CentralReach test employee he names (an ID only, never a name).
export const MISMATCH_TEST_CR_EMPLOYEE_ID = null;
export const WORKDAY_ESID_HOLD = "TO BE TESTED (Zeke 12/04: \"Mark this as a note for sandbox matrix testing and we will test this\"): " +
  "Zeke names a CentralReach test employee whose External System ID is a Workday ID; put its ID in MISMATCH_TEST_CR_EMPLOYEE_ID in " +
  "scripts/sandbox/e2e-plan.mjs (WORKDAY_ID_MISMATCH, the two-ID conflict and the find by Workday ID all need one; every test " +
  "employee holds its HubSpot record ID). UNBLOCKED BY: that ID, then the matrix step pairs a HubSpot test record with it. " +
  "These rows sit in their own push (HELD-WORKDAY-ESID) and block no other row.";
// 12/15 (Zeke Q12-3: "We don't need to remove the HubSpot webhook client secret"): the WH-503 window is removed with
// WINDOW_FLAGS (--wh503-window-open), E5_BACKUP_WAIT_TEXT, NJB_BACKUP_EMPLOYEE_GAP and the E5-BACKUP-EARLY / -CLOCK and
// E5-RETRY checks. WH-503 and the backup-create rows are UNIT-ONLY (caseCreateWebhookOnly.test.mjs:88;
// employeeCreateWebhookOnly.test.mjs:164, :135).

// FINAL M9 (W-CHAIN-T): a set BT/RBT linked to a Case written Cold. Its pre-read is visible, logged and enforced like M8,
// but RECORDED only: Inactive never stops the leg (the leg proves other rows); any isActive verdict on it is NOT PROVEN.
export const W_CHAIN_T_PRE = Object.freeze({
  "E4-U1W": { check: "E4-PRE-U1W", set: "COW", record: "bt2", legChecks: ["E4-U1W"] },
  "E11-ERR-A": { check: "E11-PRE-ERRA", set: "COW", record: "bt2", legChecks: ["E11-ERR-A"] },
  "E11-RESTORE-A": { check: "E11-PRE-RESTA", set: "COW", record: "bt2", legChecks: ["E11-RESTORE-A"] },
  "E11-FORCED-LV18": { check: "E11-PRE-LV18", set: "COW", record: "bt2", legChecks: ["E11-FORCED-LV18"] },
  "E11-FORCED-LV18-MAL": { check: "E11-PRE-LV18MAL", set: "NYW", record: "bt2", legChecks: ["E11-FORCED-MAL"] },
  "E12-LINKED": { check: "E12-PRE-LINKED", set: "NYW", record: "bt1", legChecks: ["E12-LINKED"] }
});
export const wChainTRow = (pushId) => `W-CHAIN-T@${pushId}`;
// 12/15 (applier log OPEN 2): the E13.3 pre-read of NJW-T (INS-X1 / INS-X2), the same recorded pattern with the opposite
// value: CentralReach isActive must still be false (chainWant). crOnly: the HubSpot `inactive` read is not a set-up change
// here (the legs expect Inactive), so only the CentralReach read decides.
// check: the pre-read check the operator runs first (run sheet R7-T6 "part 0"; printed on the part-1 plan line).
export const E13_SIG_PRE = Object.freeze({ pre: "INS-X1 (NJW-T)", check: "E13-PRE-SIG", legChecks: ["E13-SIG", "E13-INSX2"], recordOnly: true, crOnly: true });
function withChainPre(pushId, edits) {
  const { set, record } = W_CHAIN_T_PRE[pushId];
  const i = edits.findIndex((e) => e.set === set && e.record === record && !e.manual && !e.hold);
  return i < 0 ? edits : edits.map((e, j) => (j === i ? { ...e, ...chainPre(pushId) } : e));
}
const chainPre = (pushId) => ({ activePreRead: { pre: wChainTRow(pushId), legChecks: W_CHAIN_T_PRE[pushId].legChecks, recordOnly: true } });
const chainPreLine = (pushId) => `W-CHAIN-T pre-read (M9): run \`e2e-check.sh ${W_CHAIN_T_PRE[pushId].check}\` and \`--e2e-status ${W_CHAIN_T_PRE[pushId].check}\` NOW ` +
  `(the ${W_CHAIN_T_PRE[pushId].set} ${W_CHAIN_T_PRE[pushId].record === "bt1" ? "BT/RBT 1" : "BT/RBT 2"}: CentralReach isActive and HubSpot \`inactive\`, RECORDED; its Case was written Cold); ` +
  "the next part refuses its leg without that pre-read.";
function buildPushes() {
  return {
    // ---- E3 ----
    // Zeke 12/04: the W-set employees carry Send to Onboarding = true in their create body (--e2e-sets), except NY-W's
    // BT/RBT 2 (part 2 here), so part 1 = one record per entity (NY-W BCBA and BT/RBT 1 from their create, the Case),
    // judged by E3-NYW before anything else. With BTRBT_DOB_VIA_CONTACT true the BT/RBTs get Yes here instead, after
    // --e2e-contact-dob gave them their date (the required-field read before each Entered write refuses one without it).
    "E3-ENTER-W": { step: "E3.1", edits: [
      ...(BTRBT_DOB_VIA_CONTACT ? [entered("NYW", "bt1")] : []),
      entered("NYW", "deal"),
      // 12/16 (Zeke: "No smoke test from here on out"): part 2 follows part 1 at once; no stop for Zeke's word.
      manual("Part 2 follows at once (12/16: no smoke stop). After the run-rule pause, `e2e-check.sh E3-NYW` is the NY-W Round 1 read (one webhook create per record, the Case success, " +
        "the three employees success with External System ID = their HubSpot record IDs and 148668 not sent); it does not hold part 2 (NY-W BT/RBT 2, CO-W, NJ-W)."),
      entered("NYW", "bt2"), // NY-W's second BT/RBT, after the first step is judged (ENTRY_LATER)
      ...(BTRBT_DOB_VIA_CONTACT ? [entered("COW", "bt1"), entered("COW", "bt2")] : []),
      entered("COW", "deal"),
      ...(BTRBT_DOB_VIA_CONTACT ? [entered("NJW", "bt1", { waitSeconds: 180 }), entered("NJW", "bt2")] : []),
      entered("NJW", "deal", BTRBT_DOB_VIA_CONTACT ? {} : { waitSeconds: 180 })
    ] },
    "E3-ENTER-HM": { step: "E3.3", edits: [
      // Zeke 12/16 (required fields): X02-1, X04-3a, X04-3b, NJ-5, Q8-4b, X03-1a and X03-1b removed (REQUIRED_BLANK_DROPPED).
      hmEntered("CO-30", { error: true }),
      ...["X01-4", "X01-4b", "X01-4c", "X01-4d"].map((k) => hmEntered(k, { crUnchanged: true })),
      ...["Q8-4b-T", "DOB-B", "DOB-T"].map((k) => hmEntered(k, { error: true })),
      ...(BTRBT_DOB_VIA_CONTACT ? [hmEntered("LV-32a")] : []),
      manual("Read `e2e-check.sh E3-HM` (errors name the field; Q8-4b-T: Unreadable value: email, no create; DOB-B / DOB-T: Missing required field date_of_birth, no create; X01-4 to X01-4d: last_sync_status stays blank (the integration writes nothing to HubSpot for an excluded stage; skipped excluded_stage is the log outcome, read in App Insights); LV-32a one create, success); then part 2 clears Entered on the records that did not create (stop rule 2)."),
      ...["CO-30", "X01-4", "X01-4b", "X01-4c", "X01-4d", "Q8-4b-T", "DOB-B", "DOB-T"].map((k) => hmClear(k)),
      // PHASE B (BCBA review R7-B2; BT/RBT R20): the fallback records (INA-B1 HARD GATE; PH-CO-B, the INS-X1 set-up) and three negatives.
      // Zeke 12/16 (B3): INA-B1m is UNIT-ONLY; PH-CO-B is created with the UCA blank (HANDMADE note).
      hmEntered("PH-NY-B"), hmEntered("PH-CO-B"),
      ...PHASE_B_NEGATIVES.map((k) => hmEntered(k, { error: true })),
      manual("Read `e2e-check.sh E3-PH` (INA-B1 HARD GATE on PH-NY-B: create from `email`, then isActive false by a CentralReach GET; if true, STOP the E4.9 legs. " +
        "PH-CO-B (INS-X1 set-up, UCA blank): create from `email`, isActive false; " + b3Line("INA-B1m") + " EM-BAD-B: Unreadable value: email; " +
        "DOB-U-B / R20-T: Unreadable date: date_of_birth; none of the three in CentralReach). Then part 3 clears Entered on the three negatives; archive them with --e2e-archive (QQ)."),
      ...PHASE_B_NEGATIVES.map((k) => hmClear(k)),
      // Zeke 12/16 (NOT_REAL_PATH): INS-C1 on SIG-C-B (Disqualified before the first run, then Entered) is not a real path.
      // Parts 4 and 5 stay (the part numbers are unchanged) but only print the NOT RUN line; nothing is written on SIG-C-B.
      manual(`E3.3 ends here. Parts 4 and 5 (SIG-C-B, INS-C1) write nothing: ${NOT_REAL_PATH_REASON}.`),
      manual(notRealPathLine("INS-C1 (set-up)")),
      manual(notRealPathLine("INS-C1"))
    ] },
    "E3-CR400": { step: "E3.4", edits: [
      hmEntered("CR-400-B", { error: true }), hmEntered("CR-400-T", { error: true, waitSeconds: 60 }),
      manual("Read `e2e-check.sh E3-CR400`. If CentralReach CREATED a candidate-1 record: create candidate 2 (`--e2e-handmade --only CR-400-B2 --write`, `--only CR-400-T2`) and run part 2; otherwise skip to part 3."),
      hmEntered("CR-400-B2", { error: true }), hmEntered("CR-400-T2", { error: true }),
      manual("Read the candidate-2 runs; then part 3 clears Entered on every CR-400 record that was refused (stop rule 2)."),
      hmClear("CR-400-B"), hmClear("CR-400-T")
    ] },
    // Zeke 12/16 ("A Disqualified record can be re-hired, send this"): R-HIRE, on CR-400-B (hs 69136877098, CentralReach
    // 5429404): a BCBA this run created in CentralReach by accident at E3.4 (CR-400 candidate 1; send_to_onboarding cleared
    // by stop rule 2), Active, updates box ticked, and read by no later leg. Part 1: BCBA Disqualified; flow 1925691739
    // ("BCBA - Make Inactive") sets `inactive` = Inactive and the integration sets isActive false.
    // Part 3 (Zeke 12/19, B7): the flow's step done by hand. The old part 2 (Send to Onboarding, the trigger pair, flow
    // 1925711012 -> Hiring In Process) is SUPERSEDED, NOT RUN: flow 1925711012 did not re-enroll a record it had already
    // enrolled (production finding, plan section 11). Part 3 now sets the stage to Hiring In Process 1275697158 by hand;
    // flow 1925730618 ("Make Active After Inactive") clears `inactive`. Expected: `inactive` blank, status not error, the same
    // CentralReach employee 5429404 (no second create), isActive false (Zeke 12/18, no BCBA re-activation: stays Inactive).
    "E3-RHIRE": { step: "R-HIRE", edits: [
      hm("CR-400-B", { [STAGE_PROPERTY.bcba]: stage("bcbaDisqualified") }, "R-HIRE (1)", { note: "flow 1925691739 sets `inactive` = Inactive; one PUT isActive false" }),
      manual("Read `e2e-check.sh E3-RHIRE-1` (R-HIRE (1) on CR-400-B: `inactive` = Inactive, set by flow 1925691739; CentralReach isActive false; last_sync_status success; " +
        "employee_id unchanged). If `inactive` is still blank, read again; never write it. Then part 3."),
      // Part 2 is the old Send to Onboarding trigger pair, recorded done in e2e-pushes.json under row "R-HIRE (2)": SUPERSEDED,
      // NOT RUN (flow 1925711012 did not re-enroll). Kept as a manual-only part so the new stage move has its own part and row key.
      manual("Part 2 (old Send to Onboarding, row R-HIRE (2)) is SUPERSEDED, NOT RUN: flow 1925711012 did not re-enroll. Go to part 3."),
      hm("CR-400-B", { [STAGE_PROPERTY.bcba]: stage("bcbaHiringInProcess") }, "R-HIRE (3)", { note: "stage moved by hand to Hiring In Process 1275697158 (the step of flow 1925711012); " +
        "flow 1925730618 clears `inactive`; isActive false (stays Inactive; re-hire pending Sara, Zeke 12/18), the same employee_id, no second create" }),
      manual("Wait 5 minutes (the settle), then read `e2e-check.sh E3-RHIRE-3` (R-HIRE (3) on CR-400-B: stage Hiring In Process 1275697158; `inactive` blank, cleared by flow 1925730618; " +
        "last_sync_status not error; CentralReach employee 5429404 unchanged, no second create (employee_id history one value); CentralReach isActive false " +
        "(stays Inactive: no re-activation, re-hire pending Sara, Zeke 12/18)). Zeke reads the App Insights KQL for the POST count.")
    ] },
    // FIX PASS M1 (12/14 matrix / run sheet R7-C20, R7-C22, R7-C23, R7-T3, R7-B12, R7-B20): E3-LV30 (E3.6) and HM-LV30 removed (LV-30 UNIT-ONLY).
    // Coverage fix 12/11: E3-REENROL removed (12/15: row REENROL has no live check; see HANDMADE).
    // Coverage fix 12/11 (must-fix 6 b; D-2026-12-09-18): a create with an unreadable OPTIONAL value. The bad gender_new
    // is written on the unlinked record first (no trigger: nothing is sent), then Send to Onboarding = true: one create,
    // success, gender_new not sent, last_sync_error names it. Held until G0-18 gives GATE.g018.bcbaGender.
    "E3-Q8OPT": { step: "E3.8 (12/11)", edits: [
      hm("Q8-OPT-B", { gender_new: { $g018: "bcbaGender" } }, "Q8-OPT", { crUnchanged: true,
        expectsMissing: { fields: ["employee_id", UPDATES_BOX], outcome: "unlinked, Send to Onboarding blank: nothing sent" } }),
      manual("Read the record (gender_new holds the G0-18 value, employee_id blank, no create); then part 2."),
      hmEntered("Q8-OPT-B"),
      manual("Read `e2e-check.sh E3-Q8OPT`: one create (success), last_sync_error \"Synced; not sent (unreadable value): gender_new\", " +
        "CentralReach gender blank (never sent); every other create field as for any hand-made BCBA. FAIL: error, no create, or a gender in CentralReach.")
    ] },
    // ---- E4 ----
    // PHASE B (ruling 3, FZ-2): the CentralReach set-up writes, by create-test-records.mjs --fz2 (only on CentralReach
    // records this run created, each call counted, behind --write and the step flag). No HubSpot write in this push.
    "E4-FZ2": { step: "E4.1", edits: [
      manual(`FZ-2 (E4.1): run \`node scripts/sandbox/create-test-records.mjs --fz2 E4.1 --write ${FZ2_STEP_FLAGS["E4.1"]}\`: ` +
        "BL-CLIENT (R7-C6: NY-W client labels: GET, POST held + School 1052688 + Clinic 1052655 + Aetna NY 1082497 + X 97153 1156747, GET), " +
        "UW-2 (NY-W client: GET, PUT the whole read body with chosenName and middleInitial laid over, GET), " +
        "HAND-T (NY-W BT/RBT 1 labels: GET, POST held + Clinic 1052655, GET), BL-ALL (NY-W BCBA labels: GET, POST held + GATE.open[\"BL-ALL\"], GET), " +
        "UW-B (NY-W BCBA: GET, PUT the whole read body with Job Title and Chosen Name laid over, GET). Read the counted lines; then E4.2 (E4-BASE).")
    ] },
    // 12/19 (orchestrator follow-up a): the unmapped-key baseline, back in the round's order between the FZ-2 markers (E4.1)
    // and the E4-META push (W5), so the E4-META / E4-U1W `--unmapped compare` reads have a baseline saved BEFORE the push.
    // A read only: no HubSpot or CentralReach write (check E4-BASE: --unmapped save on the NY-W client, BCBA, BT/RBT 1).
    "E4-BASE": { step: "E4.2", edits: [
      manual("E4.2 E4-BASE: run `scripts/sandbox/e2e-check.sh E4-BASE` NOW (saves the unmapped-key baseline of the NY-W client, BCBA and " +
        "BT/RBT 1: shapes and short hashes only; no write). A record that says \"No unmapped key holds a value\" needs the FZ-2 markers " +
        "(E4.1) first. Then E4.3 (`--e2e-push E4-META`), whose check compares against this baseline.")
    ] },
    "E4-META": { step: "E4.3", edits: [
      ed("NYW", "bt1", { apartment__work: tag("E4") }, "UW-1"),
      ed("NYW", "bcba", { medicaid_id__co: tag("E4") }, "UW-2"),
      ed("NYW", "deal", { important_information: tag("E4") }, "HAND-L")
    ] },
    // FIX PASS M3 (matrix LB13-COLD, WALK-MR; run sheet R7-C8): E4.4, before U1, on the CO-W Case (Pending IA Auth, no stage
    // move since the create): case_status Cold written and read back (read not Cold: NOT RUN, recorded); then U1 writes Warm.
    "E4-LB13": { step: "E4.4 (LB13-COLD)", edits: [ed("COW", "deal", { case_status: { $caseStatus: "Cold" } }, "LB13-COLD, WALK-MR",
      { workflowValue: { case_status: "LB13-COLD (R7-C8: a script write with no stage move; read back before the verdict)" },
        note: "In-Active Client 1121488 + 1142656 + 1052657 + 1156743; Active Client absent; warning case_status_stage_mismatch; CO Client held" })] },
    // FINAL M9: the CO-W BT/RBT 2 (COW-T2) is linked to the CO-W Case written Cold at E4-LB13: visible pre-read first.
    "E4-U1W": { step: "E4.4", edits: [manual(chainPreLine("E4-U1W")), ...withChainPre("E4-U1W", W_SETS.flatMap(u1Edits))] },
    // FIX PASS M2 (matrix BL6-U2; run sheet R7-B7): after `e2e-check.sh E4-U1W` is read, the NJ-W BCBA gets NJ Aetna / Cigna and
    // the three CO options (workflow-owned: a script write by the 12/09 orchestrator default); read; then the scripted restore.
    "E4-BL6U2": { step: "E4.4 (BL6-U2)", edits: [ed("NJW", "bcba", { nj_insurance_labels: "MCD-NJ;Horizon-NJ;Aetna-NJ;Cigna-NJ", co_insurance_labels: "Aetna-CO;Cigna-CO;Carelon-CO" }, "BL6-U2",
      { workflowValue: { nj_insurance_labels: "BL6-U2 (12/14 BC-R17: script write, read back)", co_insurance_labels: "BL6-U2 (12/14 BC-R17: script write, read back)" },
        note: "one run, success; none of 1107649, 1107650, 1132654, 1107651 (labels read no sooner than 150 s after the label call)" })] },
    "E4-BL6U2-RESTORE": { step: "E4.4 (BL6-U2 restore)", edits: [ed("NJW", "bcba",
      { nj_insurance_labels: CREDENTIALS.NJW.u1.nj_insurance_labels.join(";"), co_insurance_labels: CREDENTIALS.NJW.u1.co_insurance_labels.join(";") }, "restore BL6-U2",
      { workflowValue: { nj_insurance_labels: "restore BL6-U2", co_insurance_labels: "restore BL6-U2" }, note: "labels unchanged" })] },
    // FIX PASS M2 (matrix CRED-RM-NY, CRED-RM-CO, BL6-U4; run sheet R7-B7): after `e2e-check.sh E4-B4DIFF`.
    "E4-CREDRM": { step: "E4.4 (CRED-RM)", edits: [
      ed("NYW", "bcba", { ny_insurance_labels: "" }, "CRED-RM-NY", { workflowValue: { ny_insurance_labels: "CRED-RM-NY (12/14: script write, read back; the option back = STOP)" },
        note: "Cigna 1107650 removed; every other label as read before" }),
      ed("COW", "bcba", { ny_insurance_labels: "", co_insurance_labels: "Aetna-CO;Cigna-CO;Carelon-CO" }, "CRED-RM-CO",
        { workflowValue: { ny_insurance_labels: "CRED-RM-CO (12/14: script write, read back)", co_insurance_labels: "CRED-RM-CO (12/14: script write, read back)" },
          note: "Aetna 1107649 and CO Medicaid 1107651 removed; no label added" })
    ] },
    "E4-CREDADD": { step: "E4.4 (BL6-U4)", edits: [ed("NYW", "bcba", { enrollment_status__ny_aetna: "Credentialed" }, "BL6-U4",
      { credentialsAfter: { ny_insurance_labels: ["Aetna-NY"] }, note: "payor flow 1925724481 adds Aetna-NY to ny_insurance_labels (read back); one update run; Aetna 1107649 added" })] },
    // Zeke 2026-11-25: Workday IDs are set by UPDATE on records created without one. 12/04 (rule 2): each goes to
    // CentralReach field 148668 and the run is a success; the External System ID stays the HubSpot record ID.
    "E4-WD": { step: "E4.5", edits: [
      ed("NYW", "bcba", { workday_id: WORKDAY("NYW", "bcba") }, "NY-WD", { note: WD_UPDATE }),
      ed("NYW", "bt1", { workday_id: WORKDAY("NYW", "bt1") }, "NY-WD (BT/RBT 1; Zeke 2026-11-25)", { note: WD_UPDATE }),
      ed("COW", "bcba", { workday_id: WORKDAY("COW", "bcba") }, "CO-WD (BCBA; Zeke 2026-11-25)", { note: WD_UPDATE }),
      ed("COW", "bt1", { home_apt: tag("E4") }, "CO-14a"),
      manual("Read the CO-W BT/RBT 1 run (`e2e-check.sh E4-WD`); then part 2 (run sheet E4.5: a separate push)."),
      ed("COW", "bt1", { workday_id: WORKDAY("COW", "bt1") }, "CO-14", { note: WD_UPDATE })
    ] },
    // 12/04 (rule 9): a second HubSpot record holding the Workday ID of a linked record is stopped. Needs E4-WD (the
    // NY-W BCBA and BT/RBT 1 hold the IDs and are linked).
    "E4-DUPWD": { step: "E4.5b (12/04)", edits: [
      hmEntered("HM-DUPWD-B", { error: true, note: "error ANOTHER_HUBSPOT_RECORD_LINKED; no CentralReach employee created" }),
      hmEntered("HM-DUPWD-T", { error: true, note: "error ANOTHER_HUBSPOT_RECORD_LINKED; no CentralReach employee created" }),
      manual("Read `e2e-check.sh E4-DUPWD` (both error ANOTHER_HUBSPOT_RECORD_LINKED, no CR ID, no create call in App Insights); then part 2 clears Entered (stop rule 2)."),
      hmClear("HM-DUPWD-B"), hmClear("HM-DUPWD-T")
    ] },
    // PHASE C (12/14, ledger R44 / R45 / R46; matrix MC-T leg 1, rows T3, T4, U-33, NJ-14): after E4.5 is read (poller
    // off), the script EDITS the workflow-made Contact of each W-set BT/RBT 1 (found through its Contact association; a
    // missing Contact refuses the push: every MC-T row NOT PROVEN). Read by `e2e-check.sh E4-MCT1` (T3 / T4 live).
    "E4-MCT1": { step: "E4.5c", edits: W_SETS.map((s) => ed(s, "bt1Contact", employeeContactLeg1(s), "MC-T leg 1, T3, T4, U-33" + (s === "NJW" ? ", NJ-14" : ""),
      { note: "the BT/RBT update carries address 1, city, 2-letter state, ZIP, cell phone (10 digits) and gender; first source recorded (Q-016)" })) },
    // FIX PASS M2 (matrix MAN-B7 legs 1 to 3, rows B7, U-27, X07b-2, MIR-1, NJ-14; run sheet R7-B7): E4.5c, with MC-T leg 1:
    // the script edits the workflow-made Contact of each W-set BCBA (found through its Contact association and its email;
    // missing: STOP, every row named here NOT PROVEN). Webhook arrival and first `source` recorded per edit.
    "E4-MANB7": { step: "E4.5c (MAN-B7)", edits: [
      ...W_SETS.map((s) => ed(s, "bcbaContact", bcbaContactB7(s), "MAN-B7 leg 1, B7" + (s === "NJW" ? ", NJ-14" : ""),
        { note: "address 1, address 2, city, 2-letter state, ZIP (NJ 07103 keeps its zero), cell phone 10 digits; the six BCBA mirror properties read back" })),
      manual("Read the three runs (webhook arrival, first source); then part 2."),
      ed("NYW", "bcbaContact", { address: `${bcbaContactB7("NYW").address} U1` }, "MAN-B7 leg 2, U-27"),
      ed("COW", "bcbaContact", { address: `${bcbaContactB7("COW").address} U1` }, "MAN-B7, MIR-1 (BCBA leg)"),
      manual("Read the two runs (address line 1); then part 3."),
      ed("NYW", "bcbaContact", { phone: "(212) 555-0144" }, "MAN-B7 leg 3, X07b-2", { note: "CentralReach cell phone 2125550144" }),
      manual("Read `e2e-check.sh E4-MANB7` (B7 on the three BCBAs).")
    ] },
    // FIX PASS M2 (matrix MAN-B7 leg 5): a phone that is not 10 digits is skipped; then the script restores it.
    "E4-MANB7P": { step: "E4.5c (MAN-B7 leg 5)", edits: [
      ed("NYW", "bcbaContact", { phone: "555-01" }, "MAN-B7 leg 5", { skip: true,
        note: "success; last_sync_error \"Synced; not sent (unreadable value): <the phone property>\" (name recorded); CentralReach cell phone unchanged" }),
      manual("Read `e2e-check.sh E4-MANB7P`; then part 2 restores the phone."),
      ed("NYW", "bcbaContact", { phone: before("E4-MANB7P") }, "restore MAN-B7 leg 5")
    ] },
    // FIX PASS M1 (12/14 matrix / run sheet R7-C20, R7-C22, R7-C23, R7-T3, R7-B12, R7-B20): E4-LV07 (E4.6) removed (LV-07 REMOVED).
    // PHASE B (BT/RBT review T-091): start dates activate BT/RBTs created Inactive (INA-T1). Each verdict is the
    // CentralReach GET `isActive`. M05 HARD GATE first: the NY-W BT/RBT 1 read false at E3.1a.
    "E4-ACT": { step: "E4.8", edits: [
      manual("M05 HARD GATE: `e2e-check.sh E3-W` showed the NY-W BT/RBT 1 isActive false (a CentralReach GET). If it was true, STOP: the INA-T3, INS and SDI legs do not run. " +
        "Then (REBIND M8) run `e2e-check.sh E4-PRE-ACT` and `--e2e-status E4-PRE-ACT` NOW, before part 2: part 2 refuses each leg without that CentralReach pre-read."),
      // FIX PASS M5 / REBIND (rulings 1, 2; run sheet R7-T4): INA-T3b on U2-3b-T, INA-T3c on LV-32a (no Case association).
      ed("NYW", "bt1", { final_confirmed_start_date_1: START_DATE_VALUE }, "INA-T3a", { activePreRead: { pre: "INA-T3a", legChecks: ["E4-ACT"] } }),
      hm("U2-3b-T", { final_confirmed_start_date_2: START_DATE_VALUE }, "INA-T3b", { activePreRead: { pre: "INA-T3b", legChecks: ["E4-ACT"] } }),
      hm("LV-32a", { final_confirmed_start_date_1: START_DATE_VALUE }, "INA-T3c", { activePreRead: { pre: "INA-T3c", legChecks: ["E4-ACT"] } }),
      manual("Read `e2e-check.sh E4-ACT` (INA-T3a / b / c: one PUT isActive true each, GET true); then part 3."),
      ed("NYW", "bt1", { home_apt: tag("E48") }, "INA-T3a (second edit: still true, no second PUT)", { waitSeconds: 300 }),
      hm("U2-3b-T", { final_confirmed_start_date_2: "", home_apt: tag("E48x") }, "INA-X1 HARD GATE (BT/RBT: a cleared date never deactivates)", { waitSeconds: 300 }),
      manual("Read `e2e-check.sh E4-ACT` again: the NY-W BT/RBT 1 and U2-3b-T still isActive true (INA-X1 HARD GATE: if false, STOP).")
    ] },
    // PHASE B (BCBA review R7-B8): legs 0 to 9 on PH-NY-B; each leg one part, read by `e2e-check.sh E4-PH-<leg>`.
    // Zeke 12/16 (B3): a b3 leg (leg 4, INA-B3c) keeps its part, which only prints the UNIT-ONLY line (part numbers unchanged).
    "E4-PH": { step: "E4.9", edits: [
      manual("Leg 0: read PH-NY-B in HubSpot: sandbox_test_field true and centralreach_updates_only true, else STOP. Then leg 1."),
      ...PH_LEGS.flatMap((leg) => (leg.b3 ? [manual(`Leg ${leg.leg}: ${b3Line(leg.row)} Nothing to write or read; then the next leg.`)] : [hm("PH-NY-B", leg.props, leg.row, { ...(leg.skip ? { skip: true } : {}), ...(leg.noop ? { crUnchanged: true } : {}),
        ...(leg.expectsMissing ? { expectsMissing: leg.expectsMissing } : {}), note: leg.note }),
        manual(`Read \`e2e-check.sh E4-PH-${leg.leg}\` (${leg.row}: ${leg.note})${leg.emailDiffers ? `. ${primaryEmailDiffersLine("PH-NY-B")}` : ""}; then the next leg.`)]))
    ] },
    // FIX PASS M2 (matrix B7-C; run sheet R7-B9): the NJ-B BCBA's workflow-made Contact filled by script after E2.1 and before the
    // E5.3 a trigger (same US/Eastern day, N-01); the webhook create (12/15) carries the B7 values (ZIP 07103 keeps its zero).
    "E5-B7C": { step: "E5.3 a (B7-C, before the trigger)", edits: [ed("NJB", "bcbaContact", bcbaContactB7("NJB"), "B7-C",
      { expectsMissing: { fields: [CR_ID_PROPERTY.bcba, UPDATES_BOX], outcome: "not in CentralReach yet: the E5.3 a webhook create carries the values (12/15)" } })] },
    // ---- E5 ----
    "E5-BACKUP": { step: "E5.3", edits: [
      // 12/15 (Zeke Q12-3; run sheet R8-3, E5.3): no WH-503 window, no wait, webhooks deliver. (a) the NJ-B Case, BCBA and
      // BT/RBT 1 and PH-NJ-B are Entered and created by the webhook (matrix R3-1, R3-3, R3-6, INA-B0, INA-B1, INA-T1, EID-T,
      // B7-C); S1's 3-minute run check applies as on every webhook create. (c) the NYW-BK / COW-BK / NJW-BK missed edits
      // and the window leg are removed (UNIT-ONLY).
      entered("NJB", "deal", { row: "NJB-C" }),
      entered("NJB", "bcba", { row: "NJB-B" }),
      entered("NJB", "bt1", { row: "NJB-T" }),
      hmEntered("PH-NJ-B"),
      // (d) GS-1 (b); (g) X07b-3b / ST-06: kept with webhooks on; the run's `source` is recorded, not a pass condition
      // (applier log OPEN 3: the poller-only claim is NOT PROVEN end-to-end).
      ed("COW", "guardianContact", { phone: { $open: "E5-BACKUP.d.phone" } }, "GS-1"),
      // PHASE B (BT/RBT review R7-T8): LV-37 dropped (no BT/RBT Doc line): its two CO-W BT/RBT 1 edits removed.
      // RR-1 (ruling 11; Zeke 12/11 "We don't need to test any unticking or ticking"): the NY-WD checklist tick (E5.3 f) is removed.
      ...W_SETS.map((s) => ed(s, "deal", { dealstage: stage("serviceReady") }, "X07b-3b")),
      manual("Read `e2e-check.sh E5-BACKUP` (12/15): one webhook create each for the NJ-B Case, BCBA, BT/RBT 1 and PH-NJ-B (first `source` " +
        "hubspotWorkflow, no second create); PH-NJ-B INA-B1: GET isActive false; GS-1 (b) and X07b-3b: the value is the pass, the `source` recorded.")
    ] },
    // PHASE C (12/14, ledger R35; matrix LOOP-T): ONE `apartment__work` edit on the NY-W BT/RBT 2 after E5-BACKUP (E5.3) is read; the
    // 30-minute read of every Azure run follows (`e2e-check.sh E5-LOOP` plus the run list); then E5-LOOP-RESTORE.
    "E5-LOOP": { step: "E5.6", edits: [ed("NYW", "bt2", { apartment__work: `Suite ${NYW_ROUND} LOOP` }, "LOOP-T",
      { note: "the first writing run sends it; for 30 minutes no later run writes to CentralReach or HubSpot; hs_lastmodifieddate equal at minutes 15 and 30" })] },
    "E5-LOOP-RESTORE": { step: "E5.6 restore", edits: [ed("NYW", "bt2", { apartment__work: before("E5-LOOP") }, "restore LOOP-T")] },
    // FIX PASS M2 / M3 (matrix LOOP-B, LOOP-C; run sheet R7-B10, R7-C25): E5.6, ONE edit each; then every Azure run for the
    // record is listed for 30 minutes and `hs_lastmodifieddate` is read three times (`--e2e-status E5-LOOPB` / `E5-LOOPC` right
    // after the first writing run, at minute 15 and at minute 30); then the value read first is written back and read back.
    "E5-LOOPB": { step: "E5.6 (LOOP-B)", edits: [ed("NYW", "bcba", { medicaid_id__co: "AZTCO0013 LOOP" }, "LOOP-B", { note: LOOP_NOTE })] },
    "E5-LOOPB-RESTORE": { step: "E5.6 (LOOP-B restore)", edits: [ed("NYW", "bcba", { medicaid_id__co: before("E5-LOOPB") }, "restore LOOP-B")] },
    "E5-LOOPC": { step: "E5.6 (LOOP-C)", edits: [ed("NYW", "deal", { important_information: "AzT 13 LOOP" }, "LOOP-C", { note: LOOP_NOTE })] },
    "E5-LOOPC-RESTORE": { step: "E5.6 (LOOP-C restore)", edits: [ed("NYW", "deal", { important_information: before("E5-LOOPC") }, "restore LOOP-C")] },
    // ---- E6 (fresh negatives, each used once) ----
    "E6-G4": { step: "E6.1", edits: [hm("G-4", { home_apt: tag("E6") }, "G-4", { crUnchanged: true, expectsMissing: UNLINKED("no webhook, not queued, no CR call") })] },
    "E6-G5": { step: "E6.4", edits: [{ created: "G-5-guardian", props: { firstname: tag("E6") }, row: "G-5", crUnchanged: true }] },
    // Zeke 12/17 ("Yes, add both"; matrix CK-22, TK-02): the record-gate negatives, lane H in Round 2. RG-NEG-C (its Guardian
    // made first) and RG-NEG-T are created by `--e2e-handmade --only RG-NEG-C,RG-NEG-T --write` with sandbox_test_field
    // left out, then each gets its trigger the same day: Entered = Yes on the Case (part 1), Send to Onboarding with
    // send_to_credentialing Yes on the BT/RBT (part 2). Each trigger edit gets the 5-minute pause of run rule 1 (one poller
    // cycle) before its read.
    "E6-RGNEG": { step: "E6.5 (12/17)", edits: [
      hmEntered("RG-NEG-C", { note: "record gate blank: no webhook (the flows enrol only Sandbox Test = true), not queued, no CentralReach call, no HubSpot write" }),
      manual(recordGateNegativeLine("RG-NEG-C", "E6-RGNEG-C", "CK-22", "client_id_number") + " Then part 2."),
      hmEntered("RG-NEG-T", { note: "record gate blank: no webhook (the flows enrol only Sandbox Test = true), not queued, no CentralReach call, no HubSpot write" }),
      manual(recordGateNegativeLine("RG-NEG-T", "E6-RGNEG-T", "TK-02", "employee_id"))
    ] },
    // 12/15 (Zeke: Sandbox Test = True on every record): E6-U45 (E6.6, Entered on the U-45a records without the field) removed.
    // 12/11 pruning: E6-G3 (E6.2), E6-X042 (E6.5), E6-U45U (E6.7), E6-G7 (E6.8) and E6-LV28 (E6.9) removed: each ticks or
    // unticks a trigger or gate box by hand, or (LV-28) stops a create; Zeke 12/11 BB4 items 1 and 4.
    // 12/11 pruning review: E6-ENY (E6.3, X07a-9) removed too: Zeke hand-ticks the creates box on X02-3 (item 4).
    // PHASE B (BT/RBT review): E6-LV26 (E6.9, the CR_BASE_URL window) and its record HM-LV26 are removed (LV-26 removed).
    // ---- E7 (spec 10.5: sub-pushes a to d) ----
    "E7-RULES-a": { step: "E7.1 a", edits: [
      labels("NYW", "setLabels", "bcba", [ASSOC.outgoingSupervising], "U-10", { note: "131308 = BCBA name + ' BCBA LBA'" }),
      labels("NYW", "setLabels", "bt1", [ASSOC.outgoingBt1], "U-07", { note: "131313 = BT/RBT 1 name" }),
      labels("NYW", "setLabels", "bt2", [ASSOC.outgoingBt2], "U-08", { note: "138092 = the two 236 names" }),
      labels("NYW", "addLabels", { handmade: "U-44" }, [ASSOC.outgoingBt2], "U-13", { note: "138092 = the two names, record-ID order, ', '" }),
      ed("NYW", "deal", { [ENTRY.deal]: "Insurance Card(s)" }, "U-20"),
      // FIX PASS M1: the U-23 edit removed (U-23 REMOVED, R7-B20).
      ed("NYW", "bcba", { medicaid_id__ny: tag("E7a") }, "WD-2"),
      ed("NYW", "bcba", { cr_billing_hold_label: "Yes" }, "WD-3"),
      ed("COW", "bcba", { lba_licensure__ny: "Grad Permit" }, "CO-5"),
      manual("Run `node scripts/sandbox/create-test-records.mjs --grad-permit-link --set COW --write` (227 from the COW BCBA to COW BCBA 2); then part 2."),
      ed("COW", "deal", { important_information: tag("E7a") }, "CO-5", { note: "131308 = BCBA 2 name" }),
      ed("COW", "bt1", { location: "Colorado;New York" }, "CO-20"),
      ed("COW", "deal", { service__street_address: "200 Service Rd, Unit 80202" }, "CO-29"),
      // QT (ledger BC-R13b / R82): CO-22, the New Mexico edit, is removed; the CO-W BCBA keeps its U1 location after E7.1 a.
      ed("NJW", "bt1", { location: "New Jersey;New York" }, "NJ-7"),
      ed("NJW", "deal", { hubspot_owner_id: "" }, "NJ-16", { note: "12/04: owner removed, 138851 cleared" }),
      ed("NJW", "bcba", { hubspot_owner_id: "" }, "B11-3", { note: "12/04: owner removed, 140495 cleared" }),
      caseTag("NYW", "E7a", "U-07, U-08, U-10, U-13, U-20"), caseTag("NJW", "E7a", "NJ-16")
    ] },
    "E7-RULES-b": { step: "E7.1 b", edits: [
      labels("NYW", "setLabels", "bcba", [ASSOC.outgoingSub], "U-11"),
      labels("NYW", "setLabels", "bt1", [ASSOC.primaryBt1, ASSOC.outgoingBt1], "U-09", { note: "131313 one name" }),
      ed("COW", "bcba", { lba_licensure__ny: "Yes" }, "CO-7, CO-21"),
      // FZ-5 = a (Zeke 12/11; ledger F-10): the sandbox Case -> BCBA Supervising 247 limit is 1 (read 2026-11-24); CO-4 and
      // LV-05 put three BCBAs on 247 of the CO-W Case. The script raises it (Zeke's yes asked AT this step) and sets it back
      // to 1 after part 5. Token scope NOT PROVEN: refused -> the two-Supervising legs are UNIT-ONLY (single-holder legs stay live).
      manual(`FZ-5: ask Zeke for his yes now; then run \`node scripts/sandbox/create-test-records.mjs --assoc-limit raise ${FZ5_YES_FLAG} --write\` ` +
        `(Supervising 247 limit 1 -> ${SUPERVISING_LIMIT.raised}, read back); refused -> CO-4 / LV-05 two-Supervising legs UNIT-ONLY; then part 2.`),
      labels("COW", "addLabels", "bcba2", [ASSOC.supervising], "CO-4"),
      labels("COW", "addLabels", { set: "NJW", record: "bcba" }, [ASSOC.supervising], "LV-05"),
      ed("NJW", "bcba", { lba_licensure__ny: "Grad Permit" }, "LV-05"),
      manual("Run `node scripts/sandbox/create-test-records.mjs --grad-permit-link --set NJW --write`; then part 3."),
      caseTag("COW", "E7b1", "LV-05", { note: "(i) 136052 both names, 131308 the union" }),
      // Ledger BC-R14: this mid-push read judges the CO-W Case LV-05 (i) lines only (136052, 131308). Every other row of the
      // check describes the state after E7-RULES-d (the NJ-W BCBA holds Grad Permit here, so its BL4 is not judged now).
      manual("Read `e2e-check.sh E7-RULES` and judge only the CO-W Case 136052 / 131308 (LV-05 (i)); every other row is judged at the E7-RULES read after E7-RULES-d (BC-R14: the NJ-W BCBA BL4 holds Grad Permit here); then part 4."),
      ed("NJW", "bcba", { lba_licensure__ny: "Yes" }, "LV-05"),
      caseTag("COW", "E7b2", "LV-05", { note: "(ii) 136052 and 131308 left out, warning grad_permit_mixed_supervising_bcba" }),
      manual("Read the run; then part 5 removes the NJW BCBA from the COW Case and leaves COW BCBA 2 on IA 223 only (C11)."),
      labels("COW", "setLabels", { set: "NJW", record: "bcba" }, [], "LV-05"),
      // C11 (Zeke 12/19): since U1 BCBA 2 is the COW Case's only IA BCBA (IA_TAKEOVER); the cleanup keeps its 223 so 131314
      // stays its name (before C11 BCBA 1 held IA here and the cleanup left 131314 unchanged too).
      labels("COW", "setLabels", "bcba2", [ASSOC.ia], "LV-05", { note: "131314 unchanged (BCBA 2 keeps IA 223, C11)" }),
      caseTag("NYW", "E7b", "U-09, U-11"), caseTag("COW", "E7b3", "CO-4, CO-7"),
      manual(`FZ-5: run \`node scripts/sandbox/create-test-records.mjs --assoc-limit restore --write\` (Supervising 247 limit back to ${SUPERVISING_LIMIT.restored}, read back).`)
    ] },
    "E7-RULES-c": { step: "E7.1 c", edits: [
      labels("NYW", "setLabels", "bcba", [ASSOC.sub, ASSOC.onLeave], "U-11, U-12", { note: "131308 = SUB name; On Leave never" }),
      labels("NYW", "addLabels", "bcba2", [ASSOC.outgoingSub, ASSOC.outgoingSupervising], "X02-4", { note: "131308 = the 217 name" }),
      labels("NYW", "removeLabels", "bcba", [ASSOC.sub], "X02-4", { note: "-> the 221 name" }),
      labels("NYW", "removeLabels", "bcba2", [ASSOC.outgoingSub], "X02-4", { note: "-> the 253 name" }),
      // PHASE B (BCBA review): U-16 (NY-W Case Paused and back) and CO-13 (CO-W Case Paused / Discharged and back) are
      // removed: they put W-set Cases at Inactive stages before Active-expecting legs (stage-driven Inactive would reach
      // the linked employees). The Paused / Discharged legs are proven on the SDI Cases (E7-SDI, SDI-C1 / SDI-C3) and the
      // walk Case (WALK-C B7 / B8).
      ed("COW", "deal", { stateregion: "Brooklyn" }, "CO-31", { waitSeconds: 300 }),
      ed("COW", "deal", { stateregion: "Colorado" }, "CO-31", { waitSeconds: 300 }),
      // N-03 (BCBA review): Paused then Hired, each with a mapped edit; the BCBA is isActive true before (E7-RULES-b read) and after.
      // FIX PASS M5 / REBIND M8 (run sheet R7-B11 c): the CentralReach pre-read is a visible step; the N-03 part refuses without it.
      manual("N-03 pre-read (M8): run `e2e-check.sh E7-PRE-N03` and `--e2e-status E7-PRE-N03` NOW (NY-W BCBA isActive true, HubSpot `inactive` blank); then the next part."),
      ed("NYW", "bcba", { [STAGE_PROPERTY.bcba]: stage("bcbaPaused"), medicaid_id__co: tag("E7c1") }, "OBJ-021, BCBA-003, N-03", { activePreRead: { pre: "N-03", legChecks: ["E7-RULES"] } }),
      ed("NYW", "bcba", { [STAGE_PROPERTY.bcba]: stage("bcbaHired"), medicaid_id__co: tag("E7c2") }, "OBJ-021, BCBA-003, N-03", { waitSeconds: 300 }),
      ed("NYW", "bcba", { [STAGE_PROPERTY.bcba]: before("E7-RULES-c") }, "OBJ-021", { waitSeconds: 300 }),
      // U-38: 12/11 pruning: Send to Onboarding is no longer cleared (no tick / untick tests); the home_apt update stays.
      // BR12 / TK-10 (correction Zeke 12/18: "Anything marked No-made inactive does not need updates in Central reach"):
      // "Yes - Generic" does not stop an update; "No- Made Inactive" does (skipped made_inactive, nothing sent, nothing
      // written to HubSpot); cleared again, the next run sends what HubSpot holds.
      ed("NYW", "bt1", { home_apt: tag("E7c1") }, "U-38"),
      ed("NYW", "bt1", { [OLD_EMPLOYEE_ENTRY]: ENTERED_GENERIC, home_apt: tag("E7c2") }, "BR12", { waitSeconds: 300 }),
      // Ledger R57 (pruning row 8) kept the label source in this edit (location Colorado -> Colorado;New Jersey). Zeke 12/18:
      // the run is skipped made_inactive, so CentralReach keeps home_apt E7c2 and the CO labels, and no NJ label is added.
      // The last BR12 edit clears the entry, puts the location back and sends home_apt E7c4 (the update lands again; R101: no
      // activation leg while the record holds "No- Made Inactive").
      // Stop rule 8: the skipped leg is its own part (one failure cause per record per part).
      manual("BR12 / TK-10 (Zeke 12/18): wait until the NY-W BT/RBT 1 \"Yes - Generic\" run (home_apt E7c2) shows last_sync_status success in HubSpot; " +
        "then the next part marks it \"No- Made Inactive\". Its run is judged in App Insights: one `Sync run summary.` with outcome skipped, " +
        "reasonCode made_inactive, no crCalls, writeback written false (Zeke reads it; the run ledger gives the UTC window and KQL); the E7-RULES check reads home_apt E7c4 after the clear."),
      ed("NYW", "bt1", { [OLD_EMPLOYEE_ENTRY]: ENTERED_MADE_INACTIVE, home_apt: tag("E7c3"), location: "Colorado;New Jersey" }, "BR12", { waitSeconds: 300,
        crUnchanged: true,
        expectsMissing: { fields: [OLD_EMPLOYEE_ENTRY], outcome: "skipped made_inactive (Zeke 12/18): no CentralReach call, no HubSpot write-back" },
        note: "skipped made_inactive: CentralReach keeps home_apt E7c2 and the CO labels (no NJ Employee 1107686, no RBT NJ 1132651); last_sync_status unchanged; nothing deactivated" }),
      ed("NYW", "bt1", { [OLD_EMPLOYEE_ENTRY]: "", home_apt: tag("E7c4"), location: before("E7-RULES-c") }, "BR12", { waitSeconds: 300,
        note: "entry cleared: the update lands (home_apt E7c4); labels as before E7c3" }),
      // NJ-19 / NJ-9 (the NJ-B BCBA / BT/RBT 1 Contact city): held in HELD-RECORD-FIRST (record first).
      // Needs the NJ-B Case in CentralReach: runs only after E5-BACKUP passed (12/15: the E5.3 a webhook create).
      ed("NJB", "deal", { location_city: "Newark U2-6" }, "U2-6"),
      // QP 3.3 item 11: a script write of case_status (no stage move) holds until the next dealstage move, which 1925703301
      // rewrites from the stage (caseStatusByStage); the verdict reads it back first.
      ed("NJW", "deal", { case_status: { $caseStatus: "Warm" } }, "NJ-8", { workflowValue: { case_status: "10.5 c NJ-8 (C-R17: a script write after the last stage move; read back before the verdict)" } }),
      ed("NJW", "deal", { case_status: { $caseStatus: "Cold" } }, "NJ-8", { waitSeconds: 300, workflowValue: { case_status: "10.5 c NJ-8 (C-R17: a script write after the last stage move; read back before the verdict)" } }),
      caseTag("NYW", "E7c", "U-11, U-12, X02-4"), caseTag("COW", "E7c", "CO-31"), caseTag("NJB", "E7c", "U2-6"), caseTag("NJW", "E7c", "NJ-8")
    ] },
    "E7-RULES-d": { step: "E7.1 d", edits: [
      labels("NYW", "removeLabels", "bcba2", [ASSOC.outgoingSupervising], "U-14", { note: `131308 = 'Azure Test Supervising ${NYW_ROUND} U1 BCBA LBA'` }),
      labels("NYW", "setLabels", "bt1", [ASSOC.primaryBt1], "U-14"),
      labels("NYW", "setLabels", "bt2", [ASSOC.primaryBt2, ASSOC.potentialBt1], "U-14"),
      labels("NYW", "setLabels", { handmade: "U-44" }, [], "U-14"),
      labels("NYW", "addLabels", "bcba2", [ASSOC.onLeave], "LV-06"),
      ed("NYW", "deal", { description: tag("E7d") }, "LV-06", { note: "unmapped Deal property: label-only change, intakePoller run, update, no mapped value changed" }),
      ed("NYW", "guardianContact", { location: "New York", state_dropdown: "New York" }, "U-48"),
      // N10 / C-R17: a script write of case_status ($caseStatus) holds until the next stage move (G0-15 "onStageMove");
      // the verdict uses the value read back (--e2e-status); held while G0-15 is unread.
      // QP 3.3 item 11: a script write of case_status (no stage move) holds until the next dealstage move, which 1925703301
      // rewrites from the stage (caseStatusByStage); the verdict reads it back first.
      ed("NYW", "deal", { case_status: { $caseStatus: "Warm" } }, "LV-40", { waitSeconds: 180, workflowValue: { case_status: "10.5 d LV-40 NY (C-R17: a script write after the last stage move; read back before the verdict)" } }),
      ed("NYW", "deal", { case_status: { $caseStatus: "Cold" } }, "LV-40", { waitSeconds: 180, workflowValue: { case_status: "10.5 d LV-40 NY (C-R17: a script write after the last stage move; read back before the verdict)" } }),
      ed("COW", "guardianContact", { location: "New York", state_dropdown: "New York" }, "LV-40"),
      ed("COW", "guardianContact", { location: "Colorado", state_dropdown: "Colorado" }, "LV-40", { waitSeconds: 300 }),
      ed("NJW", "deal", { case_status: { $caseStatus: "Warm" } }, "LV-40", { workflowValue: { case_status: "10.5 d LV-40 NJ (C-R17: a script write after the last stage move; read back before the verdict)" } }),
      ed("NJW", "deal", { case_status: { $caseStatus: "Cold" } }, "LV-40", { waitSeconds: 180, workflowValue: { case_status: "10.5 d LV-40 NJ (C-R17: a script write after the last stage move; read back before the verdict)" } }),
      // FIX PASS M1: the X02-5 second Guardian (create, association, edit) removed (X02-5 REMOVED, R7-C22).
      labels("COW", "addLabels", "bt2", [ASSOC.outgoingBt2], "X07b-1b"), caseTag("COW", "E7d1", "X07b-1b"),
      labels("COW", "removeLabels", "bt2", [ASSOC.outgoingBt2], "X07b-1b", { waitSeconds: 300 }), caseTag("COW", "E7d2", "X07b-1b"),
      labels("COW", "addLabels", "bcba2", [ASSOC.outgoingSupervising], "X07b-1b", { waitSeconds: 300 }), caseTag("COW", "E7d3", "X07b-1b"),
      caseTag("NYW", "E7d", "U-14, U-48"), caseTag("NJW", "E7d", "LV-40")
    ] },
    // QP 3.3 item 8: First Three Days is a Warm stage (1925703301): every W-set Case is Warm after this move, whatever
    // case_status it held. PHASE B, ruling 10: a sandbox workflow (1925730309) moves Cases into First Three Days, so the
    // route is its trigger property: the API move to Service Ready with Start Date (1342613895, the walk's A8 stage), then
    // case_fail = "Success BT/RBT1" (the walk's A9 trigger); the workflow moves the Case about 1 minute later. case_fail is
    // cleared after the read (segment R of the walk needs it blank, H8). The API route stays only as the walk's "back" step.
    // PHASE C (matrix MC-T leg 2, poller on; rows K5, U-33, MIR-1): Contact edits on the workflow-made BT/RBT 1 Contacts.
    "E7-MCT2": { step: "E7.1e", edits: [
      ed("NYW", "bt1Contact", { address: `${employeeContactLeg1("NYW").address} U1` }, "MC-T leg 2, K5"),
      ed("COW", "bt1Contact", { phone: "001 303 555 1123", zip: "80205" }, "MC-T leg 2, U-33"),
      ed("NJW", "bt1Contact", { zip: "07108" }, "MC-T leg 2, MIR-1")
    ] },
    // FIX PASS M2 / M3 (matrix UNF-B, UNF-C; run sheet R7-B11 e, R7-C25): E7.1e, each one property, then put back by script.
    "E7-UNFB": { step: "E7.1e (UNF-B)", edits: [ed("COW", "bcba", { personal_email: `zeke+bcba_personal_11_unf${EMAIL_AT}` }, "UNF-B",
      { note: "Meta 138069 = the new address (else FAIL after the next 08:00 UTC sweep); webhook arrival and source recorded" })] },
    "E7-UNFB-RESTORE": { step: "E7.1e (UNF-B restore)", edits: [ed("COW", "bcba", { personal_email: before("E7-UNFB") }, "restore UNF-B", { note: "source recorded" })] },
    "E7-UNFC": { step: "E7.1e (UNF-C)", edits: [ed("NYW", "guardianContact", { other___hear_about_us_: "AzT 13 referral other UNF" }, "UNF-C",
      { note: "read first: how_did_you_hear_about_us_ Other, other___hear_about_us_ blank; Client Meta 126222 = the new text; webhook arrival and source recorded" })] },
    "E7-UNFC-RESTORE": { step: "E7.1e (UNF-C restore)", edits: [ed("NYW", "guardianContact", { other___hear_about_us_: before("E7-UNFC") }, "restore UNF-C")] },
    "E7-STAGE": { step: "E7.2", edits: [
      ...W_SETS.map((s) => ed(s, "deal", { dealstage: stage("srWithStartDate") }, "X07b-3b (route: the trigger stage)")),
      manual("Read each W-set Case on Service Ready with Start Date (1342613895), case_fail blank, confirmed_start_date blank; else STOP (the workflow route cannot run). Then part 2."),
      ...W_SETS.map((s) => ed(s, "deal", { case_fail: FIRST_THREE_DAYS_TRIGGER }, "X07b-3b, CO-10", { movesTo: "firstThreeDays", waitSeconds: 120,
        note: `First Three Days, moved by ${STAGE_MOVE_WORKFLOWS.firstThreeDays} about 1 minute after the write; Warm after the move (1925703301): Active Client + Ongoing + First three days` })),
      manual("Read `e2e-check.sh E7-STAGE` (dealstage First Three Days, set by the workflow); then part 3 clears case_fail."),
      ...W_SETS.map((s) => ed(s, "deal", { case_fail: "" }, "X07b-3b (case_fail cleared, H8)", { crUnchanged: true,
        expectsMissing: { fields: ["case_fail"], outcome: "the trigger value cleared; no stage move" } }))
    ] },
    // Review 12/04 (S4): a stage with no workbook label, case_status set: the whole 15-ID stage group is removed and the
    // main label stays (from case_status). Held until GATE.stages.noLabelStage is read (--e2e-preflight lists them).
    "E7-STAGE-NOLABEL": { step: "E7.2b (12/04)", edits: [
      ed("NJW", "deal", { dealstage: stage("noLabelStage"), important_information: tag("E7n") }, "BR19 stage outside the label table",
        { note: "no stage label (every label of the 15-ID group removed); case_status Warm after the move (1925703301: the stage is not in the Cold list), so Active Client, no warning" }),
      manual("Read `e2e-check.sh E7-STAGE-NOLABEL`; then part 2 moves the Case back."),
      ed("NJW", "deal", { dealstage: before("E7-STAGE-NOLABEL") }, "BR19 stage outside the label table (back)")
    ] },
    // FIX PASS M3 (matrix MCD-END, C20-BLANK, C27-MULTI; run sheet R7-C11): E7.2d on the NJ-W Case, read first, then put back.
    "E7-2D": { step: "E7.2d", edits: [
      ed("NJW", "deal", { referring_provider_medicaid_id: "AZTMCD006NY" }, "MCD-END", { note: "Meta 141233 = the ID with its state as sent" }),
      ed("NJW", "deal", { hours_bt_work_schedule_1: "", bt_rbt_2_work_schedule: "" }, "C20-BLANK", { note: "Meta 134331 blank" }),
      ed("NJW", "deal", { maladaptive_behaviors__parentguardian: "Aggression;Elopement" }, "C27-MULTI", { note: "Meta 126207 holds both values" })
    ] },
    "E7-2D-RESTORE": { step: "E7.2d restore", edits: [ed("NJW", "deal", { referring_provider_medicaid_id: before("E7-2D"), hours_bt_work_schedule_1: before("E7-2D"),
      bt_rbt_2_work_schedule: before("E7-2D"), maladaptive_behaviors__parentguardian: before("E7-2D") }, "restore MCD-END, C20-BLANK, C27-MULTI")] },
    // PHASE B (Case set R7-C16 as corrected by C-133; BCBA SDI-B*, BT/RBT SDI-T*; ruling 8: INS-C1 / INS-C2 rows reuse
    // these records). Part 1 links and enters the SDI employees and makes INS-C1 / INS-C2-T; parts 2 to 6 move the SDI
    // Cases by API; part 7 is the chain read; part 8 moves SDI-PAU back to Ongoing and edits its employees.
    "E7-SDI": { step: "E7.S", edits: [
      ...SDI_SETS.flatMap((x) => x.cases.flatMap((c) => [
        hmCaseLabels("addLabels", c, `${x.set}-BCBA`, [ASSOC.supervising], `${x.caseRow} (set-up: Supervising)`),
        hmCaseLabels("addLabels", c, `${x.set}-BT`, [ASSOC.primaryBt1], `${x.caseRow} (set-up: Primary BT 1)`)])),
      ...SDI_SETS.filter((x) => x.set !== "SDI-DISQ").flatMap((x) => [hmEntered(`${x.set}-BCBA`), hmEntered(`${x.set}-BT`)]),
      hmEntered("SDI-DISQ-BCBA"),
      // M02 on the SDI-DISQ BT/RBT is UNIT-ONLY (q8SkipBadField.test.mjs:294): the script writes no employee Contact phone.
      hmEntered("SDI-DISQ-BT"),
      hm("INS-C2-T", { [STAGE_PROPERTY.bt]: stage("btTerminated") }, "INS-C2 (set-up: Terminated before the first run)", { crUnchanged: true,
        expectsMissing: { fields: [CR_ID_PROPERTY.bt, UPDATES_BOX], outcome: "unlinked, Entered blank: nothing sent" } }),
      manual("Read `--e2e-status E7-SDI-INSPRE` (INS-C2-T `inactive` = Inactive, flow 1925715567 in its history); if blank, wait and read again, never write it. " +
        "Read `e2e-check.sh E7-SDI-1`: every SDI employee isActive true (INA-B0, SDI BT/RBTs with date 1). Then part 2."),
      hmEntered("INS-C2-T"),
      manual("Read `e2e-check.sh E7-SDI-INS` (INS-C2: one POST, no isActive PUT; GET true: the signal never sets a BT/RBT Inactive, Zeke 12/18). Then part 3."),
      ...SDI_SETS.flatMap((x) => x.cases.map((c, i) => [c, x.to[i], x.caseRow + (x.cases.length > 1 ? ` (${"ab"[i]})` : "")]))
        .flatMap(([c, to, row], n, all) => [hm(c, { dealstage: stage(to) }, row, { note: SDI_CASE_NOTE[to] }),
          ...(row.startsWith("SDI-C5 (a)") ? [manual("Read `e2e-check.sh E7-SDI-5a`: the SDI-2C BCBA and BT/RBT still isActive true (one Case still active). Then the (b) move.")] : [])]),
      manual("SDI-C0 chain: read `e2e-check.sh E7-SDI-2` at about 10 minutes and again at about 20 minutes after the last move (dealstage, case_status Cold, the employees' `inactive` = Inactive, " +
        "CentralReach isActive false on each BCBA and true on each BT/RBT: the signal never sets a BT/RBT Inactive, Zeke 12/18). Then part 5."),
      hm("SDI-PAU", { dealstage: stage("ongoing") }, "SDI-C6", { note: "back on Ongoing: the BCBA stays isActive false (never re-activated by a stage); the BT/RBT stays true (never deactivated, Zeke 12/18)" }),
      hm("SDI-PAU-BCBA", { medicaid_id__ny: tag("E7S") }, "SDI-B6", { waitSeconds: 300, note: "a mapped edit lands; isActive still false" }),
      hm("SDI-PAU-BT", { home_apt: tag("E7S") }, "SDI-T2R", { note: "a mapped edit lands; isActive still true (never deactivated, Zeke 12/18)" }),
      manual("Read `e2e-check.sh E7-SDI-6` (SDI-C6, SDI-B6, SDI-T2R).")
    ] },
    "E7-RELABEL": { step: "E7.3", edits: [{ set: "NYW", record: "deal", row: "X01-2, BR17, STF-025, STF-052",
      hold: "Spec 10.6 E7-RELABEL (2) 'BCBA relabel [223] -> [229]' and its expectation '131314 blank, 144602 = BCBA name' contradict 10.5 E7-RULES a " +
        "('BCBA labels -> [253]': the BCBA holds no 223 after it) and 10.6 E8-SETUP ('BCBA 2 label [223] removed': BCBA 2 still holds 223, so 131314 cannot be blank). Which record is relabelled is not settled. UNBLOCKED BY: the plan worker's closed list for E7-RELABEL (which record, which labels before and after each of the five edits, and the 131314 / 144602 expectation of each), written into spec 10.6." }] },
    // FIX PASS M1 (12/14 matrix / run sheet R7-C20, R7-C22, R7-C23, R7-T3, R7-B12, R7-B20): E7-RACE (E7.4) removed (U-43 and LV-33 REMOVED).
    // 12/04 (rule 3, as changed by Zeke later on 12/04: "only update the Care Coordinator based on what's read from
    // hubspot"): 138851 / 140495 mirror the record's hubspot_owner_id: the owner's first name, last name and email
    // (owners API); cleared only when the owner is removed (NJ-16, B11-3). There is no clear for a deactivated owner.
    // FINAL (SHOULD-FIX 8): parts 2 to 4 are the run sheet's E7-B11D (FZ-1, R7-B12); the push keeps its ID E7-OWNER.
    "E7-OWNER": { step: "E7.5 (parts 2 to 4 = run sheet E7-B11D)", edits: [
      // FIX PASS M1: the B11-2 BCBA owner write removed (B11-2 REMOVED, R7-B12); the C10 Case owner leg and FZ-1 stay.
      ed("NYW", "deal", { hubspot_owner_id: OWNER_CHANGE }, "C10 owner change", { note: "138851 = the new owner's three lines (owners API)" }),
      manual("Read `e2e-check.sh E7-OWNER` (run `--e2e-readback --only NYW` first: it reads the planned owners); then part 2 (run sheet E7-B11D, FZ-1)."),
      // FZ-1 = a (Zeke 12/11; ledger F-07d): the owner in GATE.open["E7-OWNER.deactivateOwner"] (53599323) is ALREADY a
      // deactivated (archived) sandbox owner: no hand step deactivates or reactivates anyone. The script writes it on the
      // NY-W Case and BCBA, reads it back (part 3's precondition), reads the owners API (--e2e-readback: GET 404 by default,
      // 200 with ?archived=true), judges 138851 / 140495 = that owner's three lines, then part 4 puts the test owner back.
      // HubSpot refuses the write, or the read-back does not hold it: the leg is UNIT-ONLY (careCoordinator unit tests plus
      // the owners-API read), listed as an exception; never PASS.
      // 12/16 (Case review R30): refusalUnitOnly makes the script carry out FZ-1 = a: an HTTP 400 on this leg is logged
      // "refused" (not a pending intent), printed UNIT-ONLY for the named matrix cell, and the part goes on to its next edit.
      ed("NYW", "bcba", { hubspot_owner_id: { $open: "E7-OWNER.deactivateOwner" } }, "B11 deactivated owner",
        { note: "FZ-1: HubSpot refuses the write -> UNIT-ONLY (exception), no retry", refusalUnitOnly: "BF-21 R2 NY (FZ-1 = a)" }),
      ed("NYW", "deal", { hubspot_owner_id: { $open: "E7-OWNER.deactivateOwner" } }, "C10 deactivated owner",
        { note: "FZ-1: HubSpot refuses the write -> UNIT-ONLY (exception), no retry", refusalUnitOnly: "CF-12 R2 NY (FZ-1 = a)" }),
      manual("Run `--e2e-readback --only NYW` (it reads that owner: GET /crm/v3/owners/<id> 404, then 200 with ?archived=true); then part 3."),
      // Review 12/04 (S2): read back first that HubSpot still holds the deactivated owner on the record (NOT PROVEN).
      ed("NYW", "bcba", { medicaid_id__ny: tag("E7od") }, "B11 deactivated owner", { note: DEACTIVATED_OWNER_NOTE, precondition: DEACTIVATED_OWNER_KEPT }),
      caseTag("NYW", "E7od", "C10 deactivated owner", { note: DEACTIVATED_OWNER_NOTE, precondition: DEACTIVATED_OWNER_KEPT }),
      manual("Read `e2e-check.sh E7-OWNER` after `--e2e-readback --only NYW`; then part 4 puts the test owner back."),
      // FZ-1: the test owner back right after the check (the owner E7-OWNER part 1 wrote).
      // 12/16 (Case review R30): optionalBefore: a part-2 BCBA leg HubSpot refused saved no value, so nothing to put back.
      ed("NYW", "bcba", { hubspot_owner_id: before("E7-OWNER") }, "B11 deactivated owner (test owner back)", { note: "140495 = the owner it held before part 1 (FIX PASS M1: B11-2 removed)", optionalBefore: true }),
      ed("NYW", "deal", { hubspot_owner_id: OWNER_CHANGE }, "C10 deactivated owner (test owner back)", { note: "138851 = the test owner's three lines again" })
    ] },
    // ---- E8 / E9 ----
    "E8-SETUP": { step: "E8.1", edits: [
      // LV-42 (NJ-W BT/RBT 1 first_name blank for the sweep) removed 12/16: a required field (REQUIRED_BLANK_DROPPED).
      labels("NYW", "removeLabels", "bcba2", [ASSOC.ia], "U-15", { note: "131314 changes only by the sweep" })
    ] },
    // PHASE B: E8-AT (E8.3, LV-04) removed (BT/RBT review: LV-04 removed); the CO-W BT/RBT 2 label removal / restore with it.
    // Ruling 3 / 4 (LV-03 KEEP): the NJ-W client label removal by the script's FZ-2 mode.
    "E8-FZ2": { step: "E8.2", edits: [
      manual(`FZ-2 (E8.2, LV-03): run \`node scripts/sandbox/create-test-records.mjs --fz2 E8.2 --write ${FZ2_STEP_FLAGS["E8.2"]}\` ` +
        "(NJ-W client labels: GET, POST held minus NJ Client 1132647, GET re-read until 150 s after the POST: at most 4 reads, 1 write). The next sweep or update puts 1132647 back (LV-03).")
    ] },
    // E9-RESTORE (E9.3) removed 12/16: it held only the LV-42 restore.
    // ---- E10 / E11 ----
    // PHASE B (ruling 3): E10.1 (E10-FAIL, S8-3 / S8-3c label removal by hand) removed. E10.2 NJ-20 (MR-02) as a script edit:
    // the NJ-B Guardian Contact gets location and state_dropdown = New Jersey in one edit; the Case update adds NJ Client 1132647.
    "E10-NJ20": { step: "E10.2", edits: [
      manual("Read the NJ-B Guardian Contact (location and state_dropdown blank) and `e2e-check.sh E10-NJ20` (the NJ-B client labels before); then part 2."),
      ed("NJB", "guardianContact", { location: "New Jersey", state_dropdown: "New Jersey" }, "NJ-20, MR-02", { waitSeconds: 900,
        note: "one Case update success: NJ Client 1132647 added, StateProvince NJ" }),
      manual("Read `e2e-check.sh E10-NJ20` after 15 minutes.")
    ] },
    // PHASE B (BT/RBT review T-091): R89-H and R89-P before U-35 (INS-T1). REBIND (ruling 2; run sheet R7-T5): on U2-3b-T.
    "E11-R89": { step: "E11.1 (R89)", edits: [
      hm("U2-3b-T", { [STAGE_PROPERTY.bt]: stage("btHiringInProcess") }, "R89-H (set-up: Hiring In Process, counted)",
        { note: "written only to reach the precondition stage; a no-op if the record is already there" }),
      manual("Read U2-3b-T: hs_pipeline_stage = Hiring In Process 1263122062, and `--e2e-status E11-R89` (`inactive` blank, judged); else STOP. Then part 2."),
      hm("U2-3b-T", { everified_submission_date: START_DATE_VALUE }, "R89-H", { waitSeconds: 120,
        note: "the stage moves to Hired 1275661880 by workflow 1925710511" }),
      manual("Read U2-3b-T: hs_pipeline_stage = Hired 1275661880 (workflow 1925710511), `inactive` blank. Then part 3."),
      hm("U2-3b-T", { home_apt: tag("E11h") }, "R89-H", { note: "update sent; isActive true" }),
      manual("Read `e2e-check.sh E11-R89` (R89-H: isActive true). Then part 4."),
      hm("U2-3b-T", { [STAGE_PROPERTY.bt]: stage("btPaused"), home_apt: tag("E11p8") }, "R89-P", { note: "Paused is not a Make Inactive stage: isActive true" }),
      manual("Read `e2e-check.sh E11-R89` (R89-P: isActive true).")
    ] },
    "E11-ERR-A": { step: "E11.1", edits: [
      manual(chainPreLine("E11-ERR-A")), // FINAL M9 (W-CHAIN-T)
      // U-24 and U-30 (WORKDAY_ID_MISMATCH) are held in HELD-WORKDAY-ESID (12/04); U-28 moved to E11-TERM (ruling a).
      // U-30 (WORKDAY_ID_MISMATCH) moved to HELD-WORKDAY-ESID (12/04: no test employee can hold a Workday ID as External System ID).
      ed("NYW", "deal", { ongoing_central_reach_provider_supplier: `Azure Test Supervising ${NYW_ROUND} BCBA` }, "U-14b"),
      ed("NJW", "guardianContact", { phone: "555-01" }, "C8 unreadable", { skip: true }),
      ed("NJW", "bcba", { personal_email: "azure-test-not-an-email" }, "B9", { skip: true }),
      // PHASE C (MC-T leg 3; ledger R48): U-39 on the workflow-made NJ-W BT/RBT 1 Contact: skipped, CentralReach keeps the phone.
      ed("NJW", "bt1Contact", { phone: "12345" }, "U-39 (MC-T leg 3)", { skip: true }),
      ed("COW", "bt2", { test_record: "true", home_apt: tag("E11") }, "U-29", { ...chainPre("E11-ERR-A"), crUnchanged: true, expectsMissing: { fields: ["test_record"], outcome: "skipped test_record" } }),
      ed("COW", "bcba", { test_record: "true" }, "U-29", { crUnchanged: true, expectsMissing: { fields: ["test_record"], outcome: "skipped test_record" } }),
      ed("COW", "deal", { test_record: "true", important_information: tag("E11") }, "U-29b", { crUnchanged: true, expectsMissing: { fields: ["test_record"], outcome: "skipped test_record" } }),
      hm("U2-3b-T", { [STAGE_PROPERTY.bt]: stage("btTerminated"), home_apt: tag("E11") }, "U-35, INS-T1", { note: "update sent; isActive stays true (CentralReach GET; the signal never sets a BT/RBT Inactive, Zeke 12/18); REBIND ruling 2: on U2-3b-T" }),
      manual("Read the skip runs (C8 on the NJ-W Case, B9 on the NJ-W BCBA: status success, last_sync_error names the property, CentralReach keeps its value); then the next part writes one good edit on each of them while the bad value is still there."),
      caseTag("NJW", "E11p", "C8 paired good edit"),
      ed("NJW", "bcba", { medicaid_id__nj: tag("E11p") }, "B9 paired good edit"),
      ed("NJW", "bt1", { home_apt: tag("E11p") }, "U-39 paired good edit (Q8-PAIR)")
      // NAME-B (NJ-W BCBA first_name blank) and its restore removed 12/16: a required field (REQUIRED_BLANK_DROPPED).
    ] },
    "E11-RESTORE-A": { step: "E11.1 restore", edits: [
      manual(chainPreLine("E11-RESTORE-A")), // FINAL M9 (W-CHAIN-T)
      ed("NYW", "deal", { ongoing_central_reach_provider_supplier: before("E11-ERR-A") }, "restore U-14b"),
      ed("NJW", "guardianContact", { phone: before("E11-ERR-A") }, "restore C8"),
      ed("NJW", "bcba", { personal_email: before("E11-ERR-A") }, "restore B9"),
      ed("NJW", "bt1Contact", { phone: before("E11-ERR-A") }, "restore U-39 (MC-T leg 3)"),
      ed("COW", "bt2", { test_record: "" }, "restore U-29", { ...chainPre("E11-RESTORE-A"), expectsMissing: { fields: ["test_record"], outcome: "the restore clears it" } }),
      ed("COW", "bcba", { test_record: "" }, "restore U-29", { expectsMissing: { fields: ["test_record"], outcome: "the restore clears it" } }),
      ed("COW", "deal", { test_record: "" }, "restore U-29b", { expectsMissing: { fields: ["test_record"], outcome: "the restore clears it" } }),
      // PHASE B (BT/RBT review): X01-1 (a) an edit while Terminated, then INS-T2 Hired (flow 1925710999 clears `inactive`), then X01-1 (b).
      // Zeke 12/18 ("For now never deactivate the bt's/rbt's"): U2-3b-T is never set Inactive, so it reads isActive true throughout.
      hm("U2-3b-T", { home_apt: tag("E11ta") }, "X01-1 (a)", { note: "an edit in Terminated: update sent, isActive true (never deactivated, Zeke 12/18)" }),
      manual("Read `e2e-check.sh E11-RESTORE-A` (X01-1 (a): isActive true). Then part 3."),
      hm("U2-3b-T", { [STAGE_PROPERTY.bt]: stage("btHired"), home_apt: tag("E11t2") }, "INS-T2", { note: "flow 1925710999 clears `inactive`; isActive true (never deactivated, Zeke 12/18)" }),
      manual("Read `e2e-check.sh E11-INST2` (INS-T2: isActive true, never deactivated). Then part 4."),
      hm("U2-3b-T", { [STAGE_PROPERTY.bt]: stage("btResigned"), home_apt: tag("E11r") }, "X01-1 (b), X07b-2")
    ] },
    // Ruling a (R4-9): U-28 after E11-RESTORE-A (test_record blank again), so its run is not skipped. Order: the
    // Terminated move first, read; back to the stage it held; read; then the X01-1 BCBA Resigned move from that
    // active stage. Each move starts from an active stage, so each row proves its own requirement.
    "E11-TERM": { step: "E11.1b", edits: [
      // REBIND (ruling 3; run sheet R7-B14, R7-C28): U-28, the X01-1 BCBA leg and INS-B2 run on PH-NY-B (no Case
      // association; Active since INA-B3 at E4.9). M8: the CentralReach pre-read is a visible step; U-28 refuses without it.
      manual("U-28 pre-read (M8): run `e2e-check.sh E11-PRE-TERM` and `--e2e-status E11-PRE-TERM` NOW (PH-NY-B isActive true, HubSpot `inactive` blank); then the next part."),
      hm("PH-NY-B", { [STAGE_PROPERTY.bcba]: stage("bcbaTerminated"), medicaid_id__co: tag("E11t") }, "U-28", { activePreRead: { pre: "U-28", legChecks: ["E11-TERM"] } }),
      manual("Read `e2e-check.sh E11-TERM` (U-28: the Terminated move sent as an update); then part 3 moves PH-NY-B back."),
      hm("PH-NY-B", { [STAGE_PROPERTY.bcba]: before("E11-TERM") }, "restore U-28"),
      manual("Read the run (back on its earlier stage); then part 4."),
      hm("PH-NY-B", { [STAGE_PROPERTY.bcba]: stage("bcbaResigned"), medicaid_id__co: tag("E11r") }, "X01-1, X07b-2", { waitSeconds: 300 }),
      // PHASE B (BCBA review E11.1b): INS-B2 after U-28 / X01-1; INS-X1 / INS-X2 on PH-CO-B.
      manual("Read `e2e-check.sh E11-TERM` (X01-1); then part 5."),
      // Zeke 12/18 (re-hire re-activation: "For bcba's leave until Sara confirms"): INS-B2 and INS-X2 expect isActive false
      // (no re-activation); each is read by its own check, E11-INSB2 / E11-INSX2.
      hm("PH-NY-B", { [STAGE_PROPERTY.bcba]: stage("bcbaHired"), medicaid_id__co: tag("E11h") }, "INS-B2", { waitSeconds: 300,
        note: "the flow clears `inactive`; the integration never re-activates: isActive false (re-hire pending Sara, Zeke 12/18)" }),
      manual("Read `e2e-check.sh E11-INSB2` (INS-B2: isActive false, stays Inactive; re-hire pending Sara); then part 6."),
      hm("PH-CO-B", { [STAGE_PROPERTY.bcba]: stage("bcbaDisqualified"), medicaid_id__co: tag("E11x1") }, "INS-X1 (1)", { note: "ONE PUT with the edit and isActive false" }),
      manual("Read `e2e-check.sh E11-PH` (INS-X1 (1): one PUT, isActive false); then part 7."),
      // Zeke 12/19 (INA-B4): the UCA is compared, not sent: CentralReach keeps PH-CO-B's create address (the API cannot change it).
      hm("PH-CO-B", { ucaba_email_address: PH_CO_VALID_UCA }, "INS-X1 (2)", { note: "status success; isActive false; CentralReach primaryEmail unchanged (the create address, Zeke 12/19): no PUT for the email; the CR_PRIMARY_EMAIL_DIFFERS warning in App Insights" }),
      manual(`Read \`e2e-check.sh E11-PH\` (INS-X1 (2): isActive false, primaryEmail = the create address). ${primaryEmailDiffersLine("PH-CO-B")} Then part 8.`),
      hm("PH-CO-B", { [STAGE_PROPERTY.bcba]: stage("bcbaHired"), medicaid_id__co: tag("E11x2") }, "INS-X2", { note: "isActive false: never re-activated, although the valid UCA is set (re-hire pending Sara, Zeke 12/18)" }),
      manual("Read `e2e-check.sh E11-INSX2` (INS-X2: isActive false, stays Inactive; re-hire pending Sara).")
    ] },
    "E11-ERR-B": { step: "E11.2", edits: [
      // RR-1 (ruling 11): U-25 is ONLY the "blank `workday_id` never clears 148668" leg: no checklist tick (no set-up needs one).
      ed("COW", "bcba", { workday_id: "" }, "U-25", { note: "success, update sent; 148668 kept (a blank workday_id is never sent); External System ID unchanged",
        expectsMissing: { fields: ["workday_id"], outcome: "success, update sent, 148668 kept" } }),
      // PHASE B: U-31 (the BT/RBT checklist tick) REMOVED 12/14 (Zeke 12/11: no tick / untick tests; R41 UNIT-ONLY).
      // 12/04 (rule 7): an off-format Workday ID is sent to 148668 with the warning workday_id_unexpected_format (was an error).
      ed("COW", "bt1", { workday_id: "651237" }, "U-34", { note: "success; 148668 = 651237; warning workday_id_unexpected_format (no value in the log)",
        expectsMissing: { fields: ["workday_id"], outcome: "off-format, sent with a warning (12/04: was the 7-digit error)" } }),
      ed("NYW", "deal", { ongoing_central_reach_provider_supplier: "" }, "U-14c", { crUnchanged: true })
      // X04-3 update leg (NJ-W BT/RBT 2 first_name blank) and its restore removed 12/16: a required field (REQUIRED_BLANK_DROPPED).
    ] },
    "E11-RESTORE-B": { step: "E11.2 restore", edits: [
      ed("COW", "bcba", { workday_id: WORKDAY("COW", "bcba") }, "restore U-25", { expectsMissing: { fields: ["workday_id"], outcome: "the restore fills it" } }),
      ed("COW", "bt1", { workday_id: WORKDAY("COW", "bt1") }, "restore U-34", { expectsMissing: { fields: ["workday_id"], outcome: "the restore fills it" } }),
      ed("NYW", "deal", { ongoing_central_reach_provider_supplier: `Azure Test Supervising ${NYW_ROUND} U1` }, "restore U-14c")
    ] },
    // FIX PASS M1 (12/14 matrix / run sheet R7-C20, R7-C22, R7-C23, R7-T3, R7-B12, R7-B20): E11-FORCED-LV08 (app-scope change) and E11-FORCED-LV16 (Azure setting) removed (LV-08, LV-16 REMOVED).
    "E11-FORCED-LV18": { step: "E11.3", edits: [
      ed("COW", "bcba", { date_of_birth: "02/30/1990" }, "BCBA-110", { skip: true }),
      // BT-084 (Zeke 12/04: the BT/RBT date of birth is on the record): an unreadable date is skipped on an update (Q8, 12/09): status success, CentralReach keeps its date.
      ...(BTRBT_DOB_VIA_CONTACT ? [] : [ed("NJW", "bt1", { date_of_birth: "01/05/90" }, "BT-084", { skip: true })]),
      // PHASE C (MC-T leg 4): BT-088 on the workflow-made CO-W BT/RBT 2 Contact. Zeke 12/16 (T2, "test the real sync"):
      // the BT/RBT gender syncs from Contact gender_employee (male|female select), so the unreadable-value half is NOT RUN
      // (G018_NOT_RUN_REASON) and BT-088 is a real change, in part 2 below, after the W-CHAIN-T pre-read.
      ...g018Legs("caseGender", [ed("NJW", "deal", { phi_gender: { $g018: "caseGender" } }, "CASE-045", { skip: true })]),
      ...g018Legs("bcbaGender", [ed("NJW", "bcba", { gender_new: { $g018: "bcbaGender" } }, "BCBA-098", { skip: true })]),
      ...g018Legs("guardianEmail", [ed("COW", "guardianContact", { email: { $g018: "guardianEmail" } }, "CASE-050", { skip: true })]),
      ...g018Legs("caseHoursText", [ed("NYW", "deal", { hours_bt_work_schedule_1: { $g018: "caseHoursText" } }, "CASE-112", { skip: true })]),
      manual("Read the skip runs (status success, last_sync_error names the property, CentralReach keeps its value); then part 2 writes one good edit on each of those records while the bad value is still there, " +
        "and BT-088: the other gender_employee option on the CO-W BT/RBT 2 Contact (a real sync: the BT/RBT gender and CentralReach Gender change). " + chainPreLine("E11-FORCED-LV18")),
      ed("COW", "bcba", { medicaid_id__co: tag("E11q") }, "BCBA-110 paired good edit"),
      ...(BTRBT_DOB_VIA_CONTACT ? [] : [ed("NJW", "bt1", { home_apt: tag("E11q") }, "BT-084 paired good edit")]),
      // 12/16 (T2): the other gender_employee option than the Round 1 value: the sync changes the CO-W BT/RBT 2 gender and
      // CentralReach Gender. The W-CHAIN-T pre-read (recorded) rides on it; it is a Contact, so only the CentralReach read decides.
      ed("COW", "bt2Contact", { [BT_GENDER_SOURCE]: otherBtGender(createValues("COW").employeeContactGender.bt2) }, "BT-088 (MC-T leg 4, real sync)",
        { activePreRead: { ...chainPre("E11-FORCED-LV18").activePreRead, crOnly: true },
          note: "success; the BT/RBT gender (sync from gender_employee) and CentralReach Gender take the new value" }),
      ...g018Legs("caseGender", [caseTag("NJW", "E11q", "CASE-045 paired good edit")]),
      ...g018Legs("bcbaGender", [ed("NJW", "bcba", { medicaid_id__nj: tag("E11q") }, "BCBA-098 paired good edit")]),
      ...g018Legs("guardianEmail", [caseTag("COW", "E11q", "CASE-050 paired good edit")]),
      ...g018Legs("caseHoursText", [caseTag("NYW", "E11q", "CASE-112 paired good edit")])
    ] },
    // Q8-4 b (Zeke's word, 12/09 chat 7; 12/11): the malformed primary-email legs run. The record `email` is script-written
    // (record first, 11/25), so the bad value is set directly and restored in this same push. Q8: the bad email is skipped
    // (status success, last_sync_error names the property, CentralReach keeps its email) and the rest of the record is sent,
    // so a paired good edit is written while the bad value is still there (D-2026-12-09-18).
    // Zeke 12/16 (B3): BCBA-102 (the NY-W BCBA malformed `ucaba_email_address`), its paired good edit and its restore are
    // UNIT-ONLY (B3_UNIT_ONLY): removed; part 1 prints the line. BT-078 (BT/RBT `email`, no such rule) runs as before.
    "E11-FORCED-LV18-MAL": { step: "E11.3", edits: [
      manual(`${chainPreLine("E11-FORCED-LV18-MAL")} ${b3Line("BCBA-102")}`), // FINAL M9 (W-CHAIN-T)
      ed("NYW", "bt2", { email: "azure-test-not-an-email" }, "BT-078", { ...chainPre("E11-FORCED-LV18-MAL"), skip: true }),
      manual("Read the BT-078 skip run (Q8: status success, last_sync_error names the property, CentralReach keeps its email); the paired good edit follows while the bad email is still there."),
      ed("NYW", "bt2", { home_apt: tag("E11q") }, "BT-078 paired good edit"),
      manual("Read the paired run (status success; the good value is in CentralReach: manual read, NOT PROVEN until read); then the restore."),
      ed("NYW", "bt2", { email: before("E11-FORCED-LV18-MAL") }, "restore BT-078", { optionalBefore: true })
    ] },
    "E11-FORCED-LV19": { step: "E11.3", edits: [{ set: "COW", record: "deal", row: "LV-19",
      hold: "DROPPED 12/09 (matrix LV-19: new test records only); nothing is written. Earlier hold: Run sheet E11.3 (line 264) names 'five property archives one at a time; CO-W records' but neither it nor spec 10.6 lists the five properties or the edit made in each window. UNBLOCKED BY: the five property names (object and internal name), the CO-W record and the one edit per window, and Zeke's go-ahead for each archive and its restore." }] },
    "E11-FORCED-LV25": { step: "E11.3", edits: [{ set: "COW", record: "bcba", row: "LV-25",
      hold: "DROPPED 12/09 (matrix LV-25: new test records only); nothing is written. Earlier hold: Run sheet E11.3 (line 264) runs LV-25 on 'the U-29 records' (test_record true), but spec 10.6 E11-RESTORE-A (line 457) sets test_record back to blank before E11.3 (10.7 line 477), so nothing would be skipped by test_record. The records and their test_record state are not settled. UNBLOCKED BY: a ruling naming the LV-25 records and when test_record is set true and back (for example: LV-25 runs between E11-ERR-A and E11-RESTORE-A on the U-29 records), written into the run sheet E11.3 and spec 10.6." }] },
    // FIX PASS M1 (12/14 matrix / run sheet R7-C20, R7-C22, R7-C23, R7-T3, R7-B12, R7-B20): E11-FORCED-LV35 (Azure settings) removed (LV-35 REMOVED).
    // ---- E12 to E15 ----
    "E12-RESTORE": { step: "E12.1", edits: [
      ed("COW", "bcba", { date_of_birth: before("E11-FORCED-LV18") }, "restore BCBA-110"),
      ...(BTRBT_DOB_VIA_CONTACT ? [] : [ed("NJW", "bt1", { date_of_birth: before("E11-FORCED-LV18") }, "restore BT-084")]),
      ed("NJW", "deal", { phi_gender: before("E11-FORCED-LV18") }, "restore CASE-045", { optionalBefore: true }),
      ed("NJW", "bcba", { gender_new: before("E11-FORCED-LV18") }, "restore BCBA-098", { optionalBefore: true }),
      ed("COW", "bt2Contact", { [BT_GENDER_SOURCE]: before("E11-FORCED-LV18") }, "restore BT-088 (MC-T leg 4)", { optionalBefore: true }),
      ed("COW", "guardianContact", { email: before("E11-FORCED-LV18") }, "restore CASE-050", { optionalBefore: true }),
      ed("NYW", "deal", { hours_bt_work_schedule_1: before("E11-FORCED-LV18") }, "restore CASE-112", { optionalBefore: true }),
      labels("NYW", "addLabels", "bcba", [ASSOC.supervising], "X01-2", { note: "247 leg: 131308 = BCBA name + ' BCBA LBA'" }),
      caseTag("NYW", "E12", "X01-2")
    ] },
    "E12-LINKED": { step: "E12.2", edits: [
      ed("NYW", "deal", { dealstage: stage("cleanup1") }, "CO-12, CASE-164", { expectsMissing: { fields: ["dealstage"], outcome: "skipped excluded_stage" } }),
      ed("COW", "deal", { dealstage: stage("cleanup2") }, "CO-12, CASE-164", { expectsMissing: { fields: ["dealstage"], outcome: "skipped excluded_stage" } }),
      ed("NJW", "deal", { dealstage: stage("cleanup3") }, "CO-12, CASE-164", { expectsMissing: { fields: ["dealstage"], outcome: "skipped excluded_stage" } }),
      // Coverage fix 12/11 (must-fix 3): the fourth Cleanup stage, update leg (Start-here Requirement 2: four stages).
      ed("NYW", "deal", { dealstage: stage("cleanup4") }, "CO-12, CASE-164", { waitSeconds: 300, expectsMissing: { fields: ["dealstage"], outcome: "skipped excluded_stage (1332962645)" } }),
      manual("Read the four runs (skipped excluded_stage; NY-W twice: 1383894301, then 1332962645); then part 2 moves each Case back. " + chainPreLine("E12-LINKED")),
      ...W_SETS.map((s) => ed(s, "deal", { dealstage: before("E12-LINKED") }, "CO-12", { expectsMissing: { fields: ["dealstage"], outcome: "moved back out of Cleanup" } })),
      // PHASE B (BT/RBT review R7-T8): the BT/RBT checklist pushes X04-1, X04-4, X07a-3 and the CO-14 tick / untick are removed
      // (no tick / untick tests; R41 UNIT-ONLY); CO-14 is the workday_id leg of E4-WD only.
      // RR-1 (ruling 11): the NY-WD tick, the edit while ticked and the WD-1 untick are removed (no tick / untick tests).
      ed("COW", "bcba", { lba_licensure__ny: "Grad Permit" }, "X06-1"),
      ed("COW", "bcba", { lba_licensure__ny: "Yes" }, "X06-1", { waitSeconds: 300 }),
      // X06-2 (NJ-W BT/RBT 2 location blank) removed 12/16: a required field (REQUIRED_BLANK_DROPPED).
      ed("NYW", "bt1", { workday_id: "" }, "U-37", { ...chainPre("E12-LINKED"), note: "success; 148668 kept (a blank Workday ID is never sent, 12/04)", expectsMissing: { fields: ["workday_id"], outcome: "148668 kept, External System ID unchanged" } }),
      ed("NYW", "bt1", { workday_id: WORKDAY("NYW", "bt1") }, "U-37", { waitSeconds: 300, expectsMissing: { fields: ["workday_id"], outcome: "the restore fills it" } }),
      ed("NYW", "deal", { [ENTRY.deal]: "", specific_home_location: PATTERN_OPTIONS.deal.specific_home_location[2] }, "U-18"),
      ed("NYW", "deal", { [ENTRY.deal]: "Insurance Card(s)" }, "U-18", { waitSeconds: 300 }),
      ed("NYW", "deal", { severity_level_clinical: "Level 3" }, "lines 75-76 (Meta 133826 '3')", { waitSeconds: 300 }),
      // Coverage fix 12/11 (must-fix 5; decision 35, Doc BT/RBT tab): TL3 U1d. An other bt_rbt_type manages no role
      // label: the role labels CentralReach holds stay as read first; U1d adds warning unmapped_bt_rbt_type.
      // "BT to RBT" is a hidden sandbox option (sandbox read 12/09, G18). Restored in the same push.
      // TL3 U1c (bt_rbt_type blank) removed 12/16: a required field (REQUIRED_BLANK_DROPPED).
      manual("TL3 U1d: read the NJ-W BT/RBT 1 role labels in CentralReach first (the baseline); then the next part."),
      ed("NJW", "bt1", { bt_rbt_type: "BT to RBT" }, "TL3 (U1d)", { waitSeconds: 300, note: "success; role labels = the baseline; warning unmapped_bt_rbt_type" }),
      manual("Read the run and the CentralReach role labels (equal to the baseline; FAIL if a role label was added or removed); then the restore."),
      ed("NJW", "bt1", { bt_rbt_type: before("E12-LINKED") }, "TL3 (U1d restore)", { waitSeconds: 300 })
    ] },
    "E12-UNLINK": { step: "E12.3", edits: [
      // 12/04: LV-11 and LV-10 (b) moved to HELD-WORKDAY-ESID (to be tested with Zeke's CentralReach employee).
      // LV-10 (a): the CR ID cleared on a linked employee with no Workday ID: found by its record ID, linked again.
      ...["bcba", "bt1"].map((r) => ed("NJW", r, { employee_id: "", [LINK_PROPERTY[r === "bcba" ? "bcba" : "bt"]]: "" }, "LV-10 (a)",
        { expectsMissing: { fields: ["employee_id"], outcome: "found by record ID, linked, employee_id written, no create" } })),
      // 12/15 (Zeke Q12-2; matrix LV-09 REMOVED; run sheet R8-2, E12.3): the CO-W Case LV-09 part (clear, edit, read) is
      // dropped; E12-UNLINK is one part (was 2).
      manual("Read the runs (LV-10 a: linked by record ID, employee_id written, no create).")
    ] },
    // PHASE C (12/14, ledger R37; matrix NJ-WD (BT/RBT 1)): after E12.3 is read; the plan expects the value from here on.
    // FIX PASS M4 (matrix NJ-WD, run sheet R7-B15): the NJ-W BCBA Workday ID is written by the script too (no hand step).
    "E12-NJWD": { step: "E12.4", edits: [
      ed("NJW", "bcba", { workday_id: MANUAL_WORKDAY_VALUES["NJW.bcba"] }, "NJ-WD", { note: WD_UPDATE }),
      ed("NJW", "bt1", { workday_id: MANUAL_WORKDAY_VALUES["NJW.bt1"] }, "NJ-WD (BT/RBT 1)", { note: WD_UPDATE })
    ] },
    // FIX PASS M2 (matrix WDF-B; run sheet R7-B15): an off-format Workday ID on the NJ-W BCBA after NJ-WD, then put back.
    "E12-WDF": { step: "E12.4 (WDF-B)", edits: [ed("NJW", "bcba", { workday_id: WDF_VALUE }, "WDF-B",
      { note: "success, warning workday_id_unexpected_format (no value in the log); Meta 148668 = the value sent; External System ID unchanged" })] },
    "E12-WDF-RESTORE": { step: "E12.4 (WDF-B restore)", edits: [ed("NJW", "bcba", { workday_id: MANUAL_WORKDAY_VALUES["NJW.bcba"] }, "restore WDF-B", { note: WD_UPDATE })] },
    // FINAL (SHOULD-FIX 8): X07b-4 is REMOVED 12/14 (matrix: folded into U2-1 / U2-2, whose clears run live at E13.1).
    "E13-BLANK-a": { step: "E13.1 a", edits: [ed("NYW", "deal", { home_apt: "", service__postal_code: "" }, "U2-1, U2-2 (clears; X07b-4 folded in, REMOVED 12/14)")] },
    "E13-BLANK-b": { step: "E13.1 b", edits: [
      ed("NYW", "deal", { phi_gender: "", street_address: "", location_city: "", postal_code: "" }, "U2-1"),
      ed("NYW", "guardianContact", { email: "", phone: "", lastname: "" }, "U2-1"),
      ed("NYW", "deal", Object.fromEntries(["important_information", "work_schedule_details", "btrbt_work_schedule_2_details",
        "finalized_client_service_hours_post_assessment", "does_your_child_have_any_other_comorbid_diagnoses_", "diagnosis_other",
        "insurance_1__other__summary", "insurance_id_1", "insurance_2__other__summary", "insurance_id_2", "referring_provider_medicaid_id",
        "physician_name__commercial", "npi_number__commercial"].map((p) => [p, ""])), "U2-2", { waitSeconds: 300 }),
      // 11/26 Zeke, built 12/02: a blank BCBA personal_email leaves Meta 138069 as CentralReach holds it (B9 KEPT_ON_BLANK).
      ed("NYW", "bcba", { personal_email: "" }, "U2-7a", { waitSeconds: 300, note: "Meta 138069 kept, not cleared, no error (11/26 Zeke)" })
      // U2-7b (the NY-W BCBA Contact apartment blank): held in HELD-RECORD-FIRST (record first).
    ] },
    // FIX PASS M2 (matrix U2-3 on the NY-W BCBA, its `email` leg; run sheet R7-B16): the script's U2-3-B record is not made.
    "E13-U23B": { step: "E13.1 b (U2-3)", edits: [
      ed("NYW", "bcba", { ucaba_email_address: "", medicaid_id__nj: tag("E13s") }, "U2-3", { expectsMissing: { fields: ["ucaba_email_address"],
        outcome: "update sent; CentralReach primaryEmail = the held UCA value (BCBA-104); `email` not sent" } }),
      manual("Read `e2e-check.sh E13-U23B` (primaryEmail kept); then part 2 (the `email` leg)."),
      ed("NYW", "bcba", { email: U23_EMAIL }, "U2-3 (email leg)", { crUnchanged: true, expectsMissing: { fields: ["ucaba_email_address"], outcome: "run noop, no PUT" } }),
      manual("Read the run (noop, no PUT); then part 3 puts both back."),
      ed("NYW", "bcba", { ucaba_email_address: before("E13-U23B"), email: before("E13-U23B") }, "restore U2-3")
    ] },
    // E13-BLANK-c (X02-2: NJ-W Case first name blank, then restored) removed 12/16: a required field (REQUIRED_BLANK_DROPPED).
    "E13-BLANK-d": { step: "E13.1 d", edits: [
      ed("NJW", "deal", { stateregion: "New Jersey", postal_code: "07103" }, "X02-6"),
      ed("NJW", "deal", { phi_date_of_birth: "" }, "LV-13", { waitSeconds: 300 }),
      // QP 3.3 item 11: a script write of case_status (no stage move) holds until the next dealstage move, which 1925703301
      // rewrites from the stage (caseStatusByStage); the verdict reads it back first.
      ed("NJW", "deal", { case_status: { $caseStatus: "" } }, "LV-34", { waitSeconds: 300, workflowValue: { case_status: "10.6 E13-BLANK d LV-34 (LB-07: after the NJ-W Case's last stage move; read back blank before the verdict; N10)" },
        note: `12/04: main label and stage labels held unchanged (not managed), warning ${CASE_STATUS_BLANK_WARNING}` }),
      ed("NJW", "deal", { specific_home_location: "Other Location", service__stateregion_2: "New Jersey" }, "LV-39", { waitSeconds: 300 })
    ] },
    "E13-BLANK-e": { step: "E13.1 e", edits: [
      ed("NYW", "deal", { stateregion: "" }, "LV-39"),
      ed("COW", "deal", { stateregion: "" }, "LV-39")
    ] },
    // Review 2 M5: LV-31 produced through the SOURCE on a dedicated fresh record of this run: the workflow produces
    // the blank; the script reads it back (precondition) before the push; then restores the source. No script writes
    // `active_cases_count`. U2-3 / U2-3b (record first, Zeke 2026-11-25): the email is the script's own record value,
    // so the blank is written on the record (it was blanked on the script's employee Contact, which no longer exists).
    "E13-BLANK-SRC": { step: "E13.1 b, e (source)", edits: [
      hmCaseLabels("addLabels", "LV-31-C", "LV-31-T", [ASSOC.primaryBt1], "LV-31", { note: "drives active_cases_count (BT - Active Cases Sync)" }),
      manual("Wait 2 minutes for BT - Active Cases Sync; then part 2 (the script reads back that LV-31-T active_cases_count is set by the workflow before Entered)."),
      // U2-3b-T carries Send to Onboarding = true in their create body (created at --e2e-handmade); LV-31-T
      // keeps it blank until the workflow has set active_cases_count (read back first).
      ...(BTRBT_DOB_VIA_CONTACT ? [hmEntered("U2-3b-T")] : []),
      hmEntered("LV-31-T", { precondition: { property: "active_cases_count", want: "set" } }),
      manual(`Read \`e2e-check.sh E13-SRC\` (${BTRBT_DOB_VIA_CONTACT ? "two creates (U2-3b-T, LV-31-T)" : "one create (LV-31-T; U2-3b-T was created and Entered at E2.2)"}, success); ` +
        "wait until it is linked (employee_id and the updates box set by the promote workflow); then part 3."),
      // U2-3b (U2-3b-T email blank, its read and its restore) removed 12/16: a required field (REQUIRED_BLANK_DROPPED).
      hmCaseLabels("removeLabels", "LV-31-C", "LV-31-T", [ASSOC.primaryBt1], "LV-31 (source: the Case association)"),
      manual("Wait 2 minutes for Active Cases Sync; then part 4 (the script reads the LV-31 blank back and its workflow source before it writes)."),
      hm("LV-31-T", { home_apt: tag("E13s") }, "LV-31", { precondition: { property: "active_cases_count", want: "blank" }, note: "Meta 147882 cleared (BT-106)" }),
      manual("Read `e2e-check.sh E13-SRC-BLANK`; then part 5 restores the source."),
      hmCaseLabels("addLabels", "LV-31-C", "LV-31-T", [ASSOC.primaryBt1], "restore LV-31")
    ] },
    // FIX PASS M2 (matrix MAN-B7 leg 4, U2-7b): after E13.1, the NY-W BCBA Contact apartment cleared (address line 2 blank).
    "E13-MANB7": { step: "E13.1 (MAN-B7 leg 4)", edits: [ed("NYW", "bcbaContact", { apartment: "" }, "MAN-B7 leg 4, U2-7b", { note: "CentralReach address line 2 blank" })] },
    // PHASE B (BT/RBT review): INS-X1 / INS-X2. 12/15 (Zeke Q12-3; run sheet R7-T6, R8-3; matrix INS-X1, INS-X2): on the NJ-W
    // BT/RBT 1 (NJW-T, an Inactive placeholder since its create, E3.1), not on NJ-B; no pendingZeke flag.
    // PHASE C (12/14, ledger R52; matrix T6-BLANK): after E13.1 is read, ONE edit blanks the five work-address properties
    // of the NJ-W BT/RBT 2 together (Meta 133819 sent blank, CentralReach shows it cleared); read; then E13-T6RESTORE.
    "E13-T6BLANK": { step: "E13.2", edits: [ed("NJW", "bt2", Object.fromEntries(WORK_ADDRESS_PROPERTIES.map((p) => [p, ""])), "T6-BLANK",
      { note: "success, no error; Meta 133819 blank in CentralReach; isActive stays false (NJW-T2 an Inactive placeholder all run; REBIND ruling 1)" })] },
    "E13-T6RESTORE": { step: "E13.2 restore", edits: [ed("NJW", "bt2", Object.fromEntries(WORK_ADDRESS_PROPERTIES.map((p) => [p, before("E13-T6BLANK")])), "restore T6-BLANK")] },
    "E13-SIG": { step: "E13.3", edits: [
      // 12/15 (applier log OPEN 2; run sheet R7-T6 "part 0"): NJW-T is edited at E12.3 (LV-10 a) and E12.4 (NJ-WD) before
      // E13.3. Pre-read (the cold-chain pattern, recorded): `e2e-check.sh E13-PRE-SIG`, a CentralReach GET of NJW-T isActive,
      // read only, counted, run before part 1 (the part-1 plan line names it; the leg refuses without it, M8). Not false: the
      // INS-X1 / INS-X2 isActive rows are NOT PROVEN (set-up changed), not FAIL; the legs still run.
      ed("NJW", "bt1", { [STAGE_PROPERTY.bt]: stage("btDisqualified") }, "INS-X1 (BT/RBT, set-up)", { activePreRead: E13_SIG_PRE }),
      manual("Read `--e2e-status E13-SIG-INA` (the NJ-W BT/RBT 1 `inactive` = Inactive, flow 1925715567 in its history; else STOP); then part 2."),
      // Zeke 12/18 ("For now never deactivate the bt's/rbt's"; placeholder rule "Keep as is"): the signal does not hold a
      // BT/RBT Inactive, so the start date activates the placeholder: one PUT isActive true (ACTIVE_TIMELINE NJW bt1).
      // Decided, Zeke 12/19 ("yes", this exact edge: a placeholder with the signal on when its start date is filled): activate,
      // src/lib/placeholderActivation.mjs BT_RBT_SIGNAL_HOLDS_PLACEHOLDER_ACTIVATION = false.
      ed("NJW", "bt1", { final_confirmed_start_date_1: START_DATE_VALUE }, "INS-X1 (BT/RBT)", { note: "a start date with the signal on: one PUT isActive true (placeholder rule; the signal never holds a BT/RBT Inactive, Zeke 12/18)" }),
      manual("Read `e2e-check.sh E13-SIG` (INS-X1: isActive true); then push E13-INSX2.")
    ] },
    // INS-X2 (BT/RBT), the E13.3 part 3 leg, its own push and check (E13-INSX2): back to Hiring In Process with an edit; the
    // employee activated at INS-X1 stays Active (Zeke 12/18: never deactivated by the signal).
    "E13-INSX2": { step: "E13.3 (INS-X2)", edits: [
      ed("NJW", "bt1", { [STAGE_PROPERTY.bt]: stage("btHiringInProcess"), home_apt: tag("E13s") }, "INS-X2 (BT/RBT)", { note: "update sent; isActive stays true (Zeke 12/18)" }),
      manual("Read `e2e-check.sh E13-INSX2` (INS-X2: isActive true).")
    ] },
    // FIX PASS M1 (12/14 matrix / run sheet R7-C20, R7-C22, R7-C23, R7-T3, R7-B12, R7-B20): E15-P2 (E15.1) and the LV-15 record removed (R7-C20, R7-C22; LV-15 REMOVED; no tick hand step).
    // Record first (Zeke 2026-11-25): every leg that changed an employee value on the script's employee Contact and
    // has no writable property on the record. Held here, in their own push, so they block nothing else.
    "HELD-RECORD-FIRST": { step: "held (record first, Zeke 2026-11-25)", edits: [
      ...W_SETS.flatMap((s) => [
        heldLeg(s, "bcba", `${s}-U1 (BCBA Contact fields)`, "the U1 address, apartment, city, state, ZIP and phone (E4-U1W)"),
        heldLeg(s, "bt1", BTRBT_DOB_VIA_CONTACT ? (s === "NYW" ? "NYW-U1, U2-5 (BT/RBT 1 Contact fields)" : `${s}-U1, U-33 (BT/RBT 1 Contact fields)`)
          : `${s}-U1 (BT/RBT 1 Contact fields)`,
          `the U1 address, city, state, ZIP, phone and gender_employee (the BT/RBT gender sync source)${BTRBT_DOB_VIA_CONTACT ? (s === "NYW" ? ", and the date of birth blanked (U2-5)" : ", and the next-day date of birth") : ""} (E4-U1W)`),
        heldLeg(s, "bt2", `${s}-T2-U1 (BT/RBT 2 Contact fields)`, `the U1 address, city, state, ZIP, phone and gender_employee (the BT/RBT gender sync source)${BTRBT_DOB_VIA_CONTACT ? " and the next-day date of birth" : ""} (E4-U1W)`)
      ]),
      heldLeg("NJB", "bcba", "NJ-19", 'the BCBA Contact city + " E7c" (E7-RULES-c)'),
      heldLeg("NJB", "bt1", "NJ-9", 'the BT/RBT 1 Contact city + " E7c" (E7-RULES-c)'),
      // PHASE C: U-39 (MC-T leg 3) and BT-088 (MC-T leg 4) are live pushes on the workflow-made Contact (E11-ERR-A, E11-FORCED-LV18).
      ...(BTRBT_DOB_VIA_CONTACT ? [heldLeg("NJW", "bt1", "BT-084, restore BT-084", 'the BT/RBT 1 Contact date of birth "01/05/90" (E11-FORCED-LV18, a skip row) and its restore (E12-RESTORE)')] : []),
      // FIX PASS M2: U2-7b is live (E13-MANB7).
    ] },
    // 12/04: the WORKDAY_ID_MISMATCH rows (the only rule 5.4 error left) need a CentralReach employee holding a Workday ID
    // as its External System ID. Held here, in their own push, so they block nothing else.
    "HELD-WORKDAY-ESID": { step: "to be tested (12/04, Zeke Message D)", edits: [
      { ...ed("COW", "bcba", { workday_id: "7354186" }, "U-24, K2", { error: true, note: "error WORKDAY_ID_MISMATCH, no update sent (BCBA-038)" }), hold: WORKDAY_ESID_HOLD },
      { ...ed("NYW", "bt1", { workday_id: "6512374" }, "U-30, WD-4", { error: true, note: "error WORKDAY_ID_MISMATCH, no update sent" }), hold: WORKDAY_ESID_HOLD },
      { ...ed("NJW", "bcba", { employee_id: "", [LINK_PROPERTY.bcba]: "", workday_id: WORKDAY("COW", "bcba") }, "LV-11",
        { error: true, note: "error CONFLICTING_EXTERNAL_IDS: the record-ID lookup and the Workday-ID lookup find two CentralReach employees" }), hold: WORKDAY_ESID_HOLD },
      // FINAL (SHOULD-FIX 8): the LV-10 (b) BCBA leg is DROPPED 12/14 (matrix LV-10; ledger drop list): its held edit is removed.
      manual("Read the runs; restore U-24 on the CO-W BCBA (the matrix step writes the restore).")
    ] }
  };
}
const heldLeg = (set, record, row, was) => ({ set, record, row, hold: recordFirstHold(was) });
export const PUSHES = Object.freeze(buildPushes());
export const RUN_ORDER = Object.freeze(Object.keys(PUSHES));
// Run sheet names that are a group of sub-pushes.
export const PUSH_GROUPS = Object.freeze({ "E7-RULES": ["E7-RULES-a", "E7-RULES-b", "E7-RULES-c", "E7-RULES-d"],
  "E13-BLANK": ["E13-BLANK-a", "E13-BLANK-b", "E13-BLANK-d", "E13-BLANK-e"] });

// Every edit with its index in the push (a batch member is "<i>.<j>"); the index keys the push log.
export function flatEdits(pushId) {
  return PUSHES[pushId].edits.flatMap((e, i) => (e.batch ? e.batch.map((m, j) => ({ ...m, row: m.row ?? e.row, idx: `${i}.${j}`, inBatch: true })) : [{ ...e, idx: String(i) }]));
}
// A push split into parts at every `manual` edit (the manual text ends its part).
export function pushParts(pushId) {
  const push = PUSHES[pushId];
  if (!push) throw new Error(`Unknown push ${pushId}. Known: ${RUN_ORDER.join(", ")}`);
  const parts = [[]];
  push.edits.forEach((edit, i) => {
    parts[parts.length - 1].push({ ...edit, idx: String(i) });
    if (edit.manual) parts.push([]);
  });
  return parts.filter((p) => p.length);
}
export const targetKey = (e) => (e.set ? `${e.set}.${e.record}` : e.handmade ? `HM.${e.handmade}` : e.created ? `HM.${e.created}` : null);
// Record first (Zeke 2026-11-25): the only Contact of a set the script creates is the Guardian.
// PHASE C (12/14, ledger R44 / R45 / R46 / R48; matrix MC-T): bt1Contact / bt2Contact name the workflow-made Contact of
// the BT/RBT (flow BTRBT_CONTACT_WORKFLOW). The script never MAKES it; a push EDITS it, found at write time through the
// BT/RBT's Contact association (create-test-records resolveEmployeeContacts).
// FIX PASS M2: bcbaContact (MAN-B7, B7-C) names the workflow-made Contact of the BCBA the same way.
export const EMPLOYEE_CONTACT_OWNER = Object.freeze({ bt1Contact: "bt1", bt2Contact: "bt2", bcbaContact: "bcba" });
export const objectOfRecord = (record) => ({ deal: "deal", bcba: "bcba", bcba2: "bcba", bt1: "bt", bt2: "bt",
  guardianContact: "contact", bt1Contact: "contact", bt2Contact: "contact", bcbaContact: "contact" })[record];
export function objectOfEdit(e) {
  if (e.set) return objectOfRecord(e.record);
  if (e.handmade) return HANDMADE[e.handmade]?.object;
  if (e.created) return PUSH_CREATED[e.created]?.object ?? (e.created.endsWith("-guardian") ? "contact" : null);
  return null;
}
const isCause = (e) => Boolean(e.error || e.skip || e.crUnchanged);

// Why an edit cannot be written yet (GATE entries not read, open values, spec holds); [] = none.
// `gate`: the live GATE by default; the offline tests pass a fixture (the hold MECHANISM, not the live values).
export function editHolds(e, gate = GATE) {
  const holds = [];
  if (e.hold) holds.push(e.hold);
  if (e.handmade && HANDMADE[e.handmade]?.hold) holds.push(`${e.handmade}: ${HANDMADE[e.handmade].hold}`);
  if (e.handmade && HANDMADE[e.handmade]?.exception) holds.push(`${e.handmade}: EXCEPTION (approved): ${HANDMADE[e.handmade].exception}`);
  if (e.handmade && HANDMADE[e.handmade]?.withdrawn) holds.push(`${e.handmade}: withdrawn, never written again: ${HANDMADE[e.handmade].withdrawn}`);
  for (const [name, raw] of Object.entries(e.props ?? {})) {
    if (!raw || typeof raw !== "object") continue;
    if ("$stage" in raw && (gate.stages?.[raw.$stage] ?? null) === null) holds.push(`${name}: ${gateHold("stages", raw.$stage)}`);
    if ("$open" in raw && (gate.open?.[raw.$open] ?? null) === null) holds.push(`${name}: ${gateHold("open", raw.$open)}`);
    if ("$g018" in raw && (gate.g018?.[raw.$g018] ?? null) === null) holds.push(`${name}: ${gateHold("g018", raw.$g018)}`);
    if ("$caseStatus" in raw && (gate.caseStatusSetByWorkflow ?? null) === null) holds.push(`${name}: ${gateHold("caseStatusSetByWorkflow")}`);
  }
  // G0-6: an Entered push on a set record needs the promote segment of its object (BR4-P reads it).
  if (e.entry && e.set && (gate.promoteSegments?.[objectOfRecord(e.record)] ?? null) === null) holds.push(`promote segment: ${gateHold("promoteSegments", objectOfRecord(e.record))}`);
  if (e.props?.$payorU1) {
    if (!PAYOR_STATUS_PLAN(e.set, gate)?.u1) holds.push(`payor statuses for the U1 credential list: ${gateHold("payorStatusPlan", e.set, "u1")}`);
  }
  return holds;
}
// Spec 3.5 guards and section 9.3, over one push. [] = valid.
export function validatePush(pushId) {
  const problems = [];
  const parts = pushParts(pushId);
  parts.forEach((part, p) => {
    const rowsByRecord = new Map();
    for (const e of part.flatMap((x) => (x.batch ? x.batch.map((m) => ({ ...m, row: m.row ?? x.row })) : [x]))) {
      if (e.manual || e.create) continue;
      if (!e.row) problems.push(`${pushId}: an edit names no matrix row`);
      const object = objectOfEdit(e);
      if (e.props) {
        const literal = Object.fromEntries(Object.entries(e.props).filter(([k, v]) => !k.startsWith("$") && typeof v === "string"));
        for (const v of writeViolations(literal, { forcedRecordGateUntick: e.forcedRecordGateUntick })) problems.push(`${pushId} ${targetKey(e)}: ${v}`);
        for (const k of Object.keys(e.props)) if (GATE_BOXES.includes(k)) problems.push(`${pushId} ${targetKey(e)}: ${k} is a gate box`);
        for (const v of workflowOwnedViolations(object, e.props, { allowed: e.workflowValue ?? {} })) problems.push(`${pushId} ${targetKey(e)}: ${v}`);
      }
      const key = targetKey(e);
      const entry = rowsByRecord.get(key) ?? { rows: new Set(), cause: false };
      entry.rows.add(e.row);
      entry.cause ||= isCause(e);
      rowsByRecord.set(key, entry);
    }
    // One failure cause per record per push part (stop rule 8; a manual read separates the parts).
    for (const [key, { rows, cause }] of rowsByRecord) {
      if (cause && rows.size > 1) problems.push(`${pushId} part ${p + 1} ${key}: a failure-cause row and another row on one record (${[...rows].join(" | ")}; stop rule 8)`);
    }
  });
  return problems;
}
// 12/15 (Zeke: enter_in_central_reach = Yes on Cases): every Case the plan creates carries Yes at create or through an
// Entered edit, and every Case edit that writes the entry property without Yes, unless it is on CASE_ENTRY_OPEN (pure).
export function caseEntryProblems() {
  const problems = [];
  const enteredYes = new Set();
  for (const id of RUN_ORDER) for (const e of flatEdits(id)) {
    if (e.manual || !e.props || objectOfEdit(e) !== "deal" || !(ENTRY.deal in e.props)) continue;
    const v = e.props[ENTRY.deal];
    if (typeof v === "string" && caseEntryIsYes(v)) { if (e.entry) enteredYes.add(targetKey(e)); continue; }
    if (!CASE_ENTRY_OPEN.legs[e.row]) problems.push(`${id} ${targetKey(e)} ${e.row}: sets ${ENTRY.deal} to ${JSON.stringify(v)} (not Yes) and is not on CASE_ENTRY_OPEN`);
  }
  const cases = [...SET_IDS.map((s) => [`${s}.deal`, createValues(s).deal]),
    ...Object.keys(HANDMADE).filter((k) => HANDMADE[k].object === "deal" && !HANDMADE[k].exception).map((k) => [`HM.${k}`, handmadeProps(k)])];
  for (const [key, body] of cases) {
    if (caseEntryIsYes(body[ENTRY.deal]) || enteredYes.has(key) || CASE_ENTRY_OPEN.records[key]) continue;
    problems.push(`${key}: a Case created without ${ENTRY.deal} = Yes and never Entered with Yes, not on CASE_ENTRY_OPEN`);
  }
  for (const key of Object.keys(CASE_ENTRY_OPEN.records)) if (!cases.some(([k]) => k === key)) problems.push(`CASE_ENTRY_OPEN names ${key}, which the plan does not create (stale)`);
  return problems;
}
// 12/15 (Zeke Message 7: "Sandbox Test = True plus the employee's own create trigger"): every BCBA and BT/RBT the plan
// creates carries EMPLOYEE_ENTRY_PROPS (send_to_onboarding "true" with send_to_credentialing Yes, R7-B1) in its create
// body or in the Entered edit that creates it; any edit that writes either property otherwise is on EMPLOYEE_ENTRY_OPEN
// (pure; the same pattern as caseEntryProblems).
export function employeeEntryProblems() {
  const problems = [];
  const isEntry = (props) => Object.entries(EMPLOYEE_ENTRY_PROPS).every(([k, v]) => props?.[k] === v);
  const enteredYes = new Set();
  for (const id of RUN_ORDER) for (const e of flatEdits(id)) {
    const object = e.manual || !e.props ? null : objectOfEdit(e);
    if ((object !== "bcba" && object !== "bt") || !Object.keys(EMPLOYEE_ENTRY_PROPS).some((k) => k in e.props)) continue;
    if (isEntry(e.props)) { if (e.entry) enteredYes.add(targetKey(e)); continue; }
    if (!EMPLOYEE_ENTRY_OPEN.legs[e.row]) problems.push(`${id} ${targetKey(e)} ${e.row}: writes the employee trigger without both of ${JSON.stringify(EMPLOYEE_ENTRY_PROPS)} and is not on EMPLOYEE_ENTRY_OPEN`);
  }
  const employees = [
    ...SET_IDS.flatMap((s) => Object.entries(createValues(s)).filter(([r]) => ["bcba", "bt"].includes(objectOfRecord(r))).map(([r, body]) => [`${s}.${r}`, body])),
    ...Object.keys(HANDMADE).filter((k) => ["bcba", "bt"].includes(HANDMADE[k].object) && !HANDMADE[k].exception && !HANDMADE[k].withdrawn).map((k) => [`HM.${k}`, handmadeProps(k)])];
  for (const [key, body] of employees) {
    const named = Object.keys(EMPLOYEE_ENTRY_PROPS).filter((k) => k in (body ?? {}));
    if (named.length && !isEntry(body)) problems.push(`${key}: create body names ${named.join(", ")} without both of ${JSON.stringify(EMPLOYEE_ENTRY_PROPS)}`);
    if (isEntry(body) || enteredYes.has(key) || EMPLOYEE_ENTRY_OPEN.records[key]) continue;
    problems.push(`${key}: an employee created without ${ENTRY.bcba} = "true" and never Entered, not on EMPLOYEE_ENTRY_OPEN`);
  }
  for (const key of Object.keys(EMPLOYEE_ENTRY_OPEN.records)) if (!employees.some(([k]) => k === key)) problems.push(`EMPLOYEE_ENTRY_OPEN names ${key}, which the plan does not create (stale)`);
  return problems;
}
// Both create-trigger guards (Case and employees), run before any write (setPlan, handmadePlan, pushPartPlan).
export const createTriggerProblems = () => [...caseEntryProblems().map((x) => `Case entry: ${x}`), ...employeeEntryProblems().map((x) => `employee trigger: ${x}`)];
// The edits of one part still to write: the part's non-manual edits, limited to one set with `only`, less
// every Entered edit the push log already holds for this push (an earlier run, e.g. the NY-W smoke
// `--e2e-push E3-ENTER-W --only NYW`): an Entered value is never written twice. When edits before the first
// remaining one were left out, its wait (the spacing after the previous set) is already over: dropped.
// 12/16 (resume a cut-off part, --only-steps / --settle-only): onlySteps writes only the named steps of the part (every
// other step is left in `skipped`); settleOnly re-runs only the settle read and step-ledger line of a step whose write is
// "done" in the push log (the edit carries settleOnly: { time, doneAt }; it is never written again). A name not in the
// part (after --only), named twice in the part, in both lists, an --only-steps step already written, or a --settle-only
// step that is not a done stage update is a problem (the part is refused). Steps keep the part's order.
// 12/17 (E3-ENTER-HM part 2 resume at 00:22Z re-wrote done CLEAR edits): --settle-only without --only-steps runs ONLY the
// settle-only steps (every other step goes to `skipped`, nothing is written). Any single edit with a "done" push-log entry
// for the same edit index AND the same target (clears and other non-Entered edits too) is never written again: it is
// returned in alreadyEntered with the Entered ones (a batch, logged per member as "<idx>.<j>", and a create are not matched).
export const stepKey = (e) => e.handmade ?? e.create ?? (e.set && e.record ? `${e.set}.${e.record}` : e.row);
export const parseStepList = (s) => (s ? [...new Set(String(s).split(",").map((x) => x.trim()).filter(Boolean))] : null);
export function editsToWrite(pushId, partIndex, { only = null, log = null, onlySteps = null, settleOnly = null } = {}) {
  const part = pushParts(pushId)[partIndex - 1] ?? [];
  const logged = (log?.entries ?? []).filter((x) => x.push === pushId).flatMap((x) => (x.edits ?? []).map((e) => ({ ...e, part: x.part })));
  const applied = new Set(logged.map((e) => String(e.idx)));
  const doneWrite = new Set(logged.filter((x) => x.status === "done").map((x) => `${x.idx}|${x.target}`));
  const all = part.filter((e) => !e.manual);
  const alreadyEntered = all.filter((e) => (e.entry && applied.has(e.idx)) || (!e.batch && doneWrite.has(`${e.idx}|${targetKey(e)}`)));
  const inScope = all.filter((e) => !only || e.set === only);
  const write = parseStepList(onlySteps);
  const settle = parseStepList(settleOnly);
  const problems = [];
  const keys = inScope.map(stepKey);
  for (const k of [...(write ?? []), ...(settle ?? [])]) {
    const n = keys.filter((x) => x === k).length;
    if (!n) problems.push(`step ${k} is not in ${pushId} part ${partIndex}${only ? ` (--only ${only})` : ""}: its steps are ${keys.join(", ")}`);
    else if (n > 1) problems.push(`step ${k} names ${n} steps of ${pushId} part ${partIndex}: refused (not one step)`);
  }
  for (const k of (write ?? []).filter((x) => settle?.includes(x))) problems.push(`step ${k} is in both --only-steps and --settle-only`);
  const edits = [];
  const skipped = [];
  for (const e of inScope) {
    const k = stepKey(e);
    if (settle?.includes(k)) {
      const done = logged.filter((x) => String(x.idx) === e.idx);
      const rec = done.find((x) => x.status === "done");
      if (e.batch) problems.push(`--settle-only ${k}: a batch step is not supported`);
      else if (!isStageUpdateEdit(e)) problems.push(`--settle-only ${k}: not a stage update (it has no settle read)`);
      else if (!rec) problems.push(`--settle-only ${k}: no "done" write of ${pushId} edit ${e.idx} in the push log (${done.map((x) => x.status).join(", ") || "none"}): settle-only needs an applied write`);
      else edits.push({ ...e, settleOnly: { time: rec.time, doneAt: rec.doneAt ?? null, part: rec.part } });
      continue;
    }
    if (alreadyEntered.includes(e)) {
      if (write?.includes(k)) problems.push(`--only-steps ${k}: its ${e.entry ? "Entered " : ""}write is already in the push log (never written twice); use --settle-only ${k} for its settle read`);
      continue;
    }
    if ((write && !write.includes(k)) || (settle && !write)) { skipped.push(e); continue; }
    edits.push(e);
  }
  if (edits[0]?.waitSeconds && edits[0].idx !== all[0]?.idx) edits[0] = { ...edits[0], waitSeconds: 0 };
  return { edits, alreadyEntered, skipped, problems };
}
// 12/16 (--settle-only): the time HubSpot applied an earlier write, from the property history (read only, no guess).
// props: the step's planned literal values (the first one dates the write); history: propertiesWithHistory; current: the
// record's properties now; loggedAt / doneAt: the push log intent and done times. The applied change is the history
// entry with the planned value nearest the intent time, inside [loggedAt - 60 s, doneAt + 60 s]. Every planned value
// must still be on the record (a later change makes the settle read meaningless).
export function appliedWriteTime({ props, history, current, loggedAt, doneAt }) {
  const literal = Object.entries(props ?? {}).filter(([, v]) => typeof v === "string");
  if (!literal.length) return { problems: ["no planned literal value to date the write by"] };
  const problems = literal.filter(([k, v]) => String(current?.[k] ?? "") !== v).map(([k, v]) => `${k} is ${JSON.stringify(current?.[k] ?? "")} now, not the written ${JSON.stringify(v)}: changed since`);
  const [name, value] = literal[0];
  const from = Date.parse(loggedAt) - 60000;
  const to = Date.parse(doneAt ?? loggedAt) + 60000;
  const hit = (history?.[name] ?? []).filter((h) => h.value === value && Date.parse(h.timestamp) >= from && Date.parse(h.timestamp) <= to)
    .sort((a, b) => Math.abs(Date.parse(a.timestamp) - Date.parse(loggedAt)) - Math.abs(Date.parse(b.timestamp) - Date.parse(loggedAt)))[0];
  if (!hit) problems.push(`no ${name}=${JSON.stringify(value)} change in the HubSpot history within a minute of the logged write (${loggedAt} to ${doneAt ?? loggedAt})`);
  return { property: name, time: hit ? new Date(Date.parse(hit.timestamp)).toISOString() : null, sourceType: hit?.sourceType ?? null, sourceId: hit?.sourceId ?? null, problems };
}
export const pushHolds = (pushId, gate = GATE) => pushParts(pushId).flat().flatMap((e) => (e.batch ?? [e]).flatMap((m) => editHolds({ ...m, set: m.set ?? e.set }, gate)
  .map((hold) => ({ row: m.row ?? e.row, hold }))));

// ---- Checks (run sheet "check" commands) ----
const R = (setId, record) => ({ set: setId, record });
// FIX PASS M5: a pre-read record (check-cr-record judges only CentralReach isActive; `want` "record" = recorded only).
const pre = (setId, record, row, want, legChecks, extra = {}) => ({ ...R(setId, record), pre: { row, want, legChecks, ...extra } });
const preHM = (key, row, want, legChecks) => ({ ...HM(key, "exists"), pre: { row, want, legChecks } }); // REBIND: a hand-made pre-read record
const HM = (key, cr = "absent") => ({ handmade: key, cr });
// PHASE B: a hand-made record that must exist in CentralReach with isActive read by a GET (check-cr-record compares `core`).
const hmActive = (key, active, core = {}) => ({ ...HM(key, "exists"), expect: { core: { isActive: String(active), ...core } } });
const recordsOf = (setIds, records = null) => setIds.flatMap((s) => (records ?? pushedRecords(s)).filter((r) => pushedRecords(s).includes(r)).map((r) => R(s, r)));
const H = Object.freeze({
  // 12/15 (Zeke Messages 6, 7: centralreach_creates_only is no longer the create gate): createdByWorkflow (LV-41, the
  // creates-box tick), createsBlank (unused) and createAfterTick (REENROL, the create timed from the tick) are removed.
  promote: { kind: "promoteTiming", minutes: 15 },
  workflowSource: (property, workflow) => ({ kind: "workflowSource", property, workflow }),
  status: (...values) => ({ kind: "status", values }),
  // Q8 (12/09): an unreadable value on an update is skipped: this record's last_sync_status is success and last_sync_error
  // starts with the skip sentence (names properties, never values). Only the named record is judged.
  skipNote: (set, record) => ({ kind: "skipNote", set, only: [record] }),
  // A create's status per object (CREATE_STATUS): Case and employees success (12/04).
  createStatus: { kind: "status", byObject: CREATE_STATUS },
  // A status with the exact last_sync_error text (written out here, not imported from src/; the test compares them).
  statusReason: (value, reason) => ({ kind: "statusReason", value, reason }),
  // FIX PASS (NAME-B): the same on a linked record (its CR ID stays).
  statusReasonLinked: (value, reason) => ({ kind: "statusReason", value, reason, linked: true }),
  // FIX PASS (review SHOULD-FIX 7): the HubSpot `inactive` value, judged.
  inactive: (want, only) => ({ kind: "inactive", want, ...(only ? { only } : {}) }),
  // REBIND N1: the Case case_status read back must be `want` (LB13-COLD Cold; CO-W U1 Warm); otherwise the row is
  // NOT RUN (recorded) and check-cr-record judges no label of that Case (caseStatusGate).
  caseStatusRead: (want, row, set) => ({ kind: "caseStatusRead", want, row, set, only: ["deal"] }),
  // FIX PASS M5: the HubSpot `inactive` pre-read: Inactive = NOT PROVEN (set-up changed), recorded for the leg's checks.
  inactivePre: (legChecks, { recordOnly = false } = {}) => ({ kind: "inactive", want: "", pre: true, legChecks, ...(recordOnly ? { recordOnly: true } : {}) }),
  // FIX PASS M2 (B4-DIFF): the property history of these properties since the run start, RECORDED (not judged):
  // whether the named workflow changed them.
  historyRecord: (properties, workflow, row, only) => ({ kind: "historyRecord", properties, workflow, row, ...(only ? { only } : {}) }),
  // FIX PASS M2 / M3 (LOOP-B, LOOP-C): hs_lastmodifieddate read after the first writing run, at minute 15 and minute 30
  // (one read per call, saved); PASS when the minute-15 and minute-30 values are equal.
  loopReads: (row) => ({ kind: "loopReads", property: "hs_lastmodifieddate", row }),
  // Zeke 12/16 (R-HIRE): HubSpot properties judged by exact value (`want`: name -> value; --e2e-status reads them).
  // Zeke 12/18: `scope` ({ set, only }) limits it to some records of the check, as judge() does for every kind.
  fields: (want, row, scope = {}) => ({ kind: "fields", want, row, ...scope }),
  // Zeke 12/18 (TK-22, TK-23, BK-20): the entered_in_centralreach value the integration wrote.
  entered: (want, row, scope = {}) => ({ kind: "fields", want: { [OLD_EMPLOYEE_ENTRY]: want }, row, ...scope }),
  // Zeke 12/16 (R-HIRE): the CR ID written once and unchanged since (crIdOnceProblems): no second POST re-linked it.
  crIdOnce: (row) => ({ kind: "crIdOnce", row })
});
// R-HIRE (pure): the CR ID property history holds one non-blank value, and the record still holds it ([] = so).
// history: propertiesWithHistory[<CR ID property>]; current: the property now.
export function crIdOnceProblems(history, current) {
  const values = [...new Set((history ?? []).map((h) => String(h.value ?? "").trim()).filter(Boolean))];
  const now = String(current ?? "").trim();
  const problems = [];
  if (!now) problems.push("the CR ID is blank");
  if (values.length > 1) problems.push(`the CR ID changed: ${values.length} values in its history (${values.join(", ")})`);
  else if (now && values.length === 1 && values[0] !== now) problems.push(`the CR ID ${now} is not the one in its history (${values[0]})`);
  return problems;
}
// 12/15 (Zeke Messages 6, 7): createTimingProblems (the create timed from the creates-box tick), REENROL_READ_TEXT and
// reenrolmentExercised (a webhook run skipped by the create gate before the creating run) are removed: the create path
// has no gate box any more, so there is no tick to time from and no create-gate skip to re-enrol after.
// Q8 skipNote (pure): an unreadable value on an update is skipped: status success and last_sync_error starts with the
// skip sentence (written out here, not imported from src/; the test compares it with unreadableValuesSkipped).
export const SKIP_NOTE_PREFIX = "Synced; not sent (unreadable value): ";
export function skipNoteProblems(props) {
  const p = props ?? {};
  const problems = [];
  if ((p.last_sync_status || "blank") !== "success") problems.push(`last_sync_status ${p.last_sync_status || "blank"}, expected success`);
  if (!String(p.last_sync_error ?? "").startsWith(SKIP_NOTE_PREFIX)) problems.push("last_sync_error is not the skip sentence");
  return problems;
}
// statusReason (pure): status, the exact last_sync_error and no CR ID.
export function statusReasonProblems(props, { value, reason, linked = false }, crIdProperty) {
  const p = props ?? {};
  const problems = [];
  if ((p.last_sync_status || "blank") !== value) problems.push(`last_sync_status ${p.last_sync_status || "blank"}, expected ${value}`);
  if (String(p.last_sync_error ?? "").trim() !== reason) problems.push("last_sync_error differs");
  if (!linked && String(p[crIdProperty] ?? "").trim()) problems.push("a CR ID is present");
  return problems;
}
// 12/04 (rule 9): the last_sync_error a second record with a linked record's Workday ID gets.
export const ANOTHER_HUBSPOT_RECORD_LINKED_TEXT = "Another HubSpot record is already linked to this CentralReach employee.";
const W_ALL = recordsOf(W_SETS);
// Zeke 12/18: the entered_in_centralreach values the E3 creates write (TK-22, TK-23).
const E3_ENTERED = Object.freeze([
  H.entered(ENTERED_GENERIC, "TK-22 (placeholder create)", { set: "NYW", only: ["bt1"] }),
  H.entered(ENTERED_ACTIVE, "TK-23 (create with date 1)", { set: "NYW", only: ["bt2"] })
]);
// E3-HM by record (12/16): the refused creates, and the Cases created in their planned excluded (Cleanup) stages.
export const E3_HM_ERROR = Object.freeze(["CO-30", "Q8-4b-T", "DOB-B", "DOB-T"]);
export const E3_HM_EXCLUDED = Object.freeze(["X01-4", "X01-4b", "X01-4c", "X01-4d"]);
export const CHECKS = Object.freeze({
  // 12/15: the LV-41 creates-box read and the REENROL create-after-tick judge are removed (no create gate box).
  // Zeke 12/18 (E3_ENTERED): the NY-W BT/RBT 1 placeholder holds "Yes - Generic" (TK-22), the NY-W BT/RBT 2 created
  // with date 1 holds "Yes" (TK-23).
  "E3-W": { step: "create", records: W_ALL, hubspot: [H.promote, H.createStatus, ...E3_ENTERED], kql: { since: "3h" } },
  // E3-NYW: the E3 check on the four NY-W records only (12/16: a Round 1 read, not a smoke gate).
  "E3-NYW": { step: "create", records: recordsOf(["NYW"]), hubspot: [H.promote, H.createStatus, ...E3_ENTERED], kql: { since: "3h" } },
  "E3-HM": { step: "E3-ENTER-HM", records: [...[...E3_HM_ERROR.slice(0, 1), ...E3_HM_EXCLUDED, ...E3_HM_ERROR.slice(1)].map((k) => HM(k)),
    HM("LV-32a", "exists")],
    // 12/16 (by record): the integration writes nothing to HubSpot for an excluded stage (src/functions/clientSyncWorkflow.mjs
    // skip path), so X01-4 to X01-4d keep a blank last_sync_status ("skipped excluded_stage" is a log outcome, read in App
    // Insights); the refused creates error; LV-32a is one create (success).
    hubspot: [{ ...H.status("error"), only: [...E3_HM_ERROR] }, { ...H.status("blank"), only: [...E3_HM_EXCLUDED] },
      { ...H.status("success"), only: ["LV-32a"] }], kql: { since: "2h" }, notRun: requiredNotRun("E3-HM") },
  "E3-CR400": { step: "E3-CR400", records: ["CR-400-B", "CR-400-T", "CR-400-B2", "CR-400-T2"].map((k) => HM(k)), hubspot: [H.status("error")], kql: { since: "2h" } },
  // Zeke 12/16 (R-HIRE on CR-400-B): part 1 Disqualified (Inactive), part 2 the stage moved by hand to Hiring In Process
  // (Zeke 12/19, B7; Send to Onboarding superseded). Zeke 12/18: no re-activation ("For bcba's leave until Sara confirms"):
  // part 2 expects isActive false, `inactive` blank, status not error, the same CentralReach employee.
  "E3-RHIRE-1": { step: "E3-RHIRE", records: [hmActive("CR-400-B", false)],
    hubspot: [H.inactive("Inactive"), H.status("success"), H.crIdOnce("R-HIRE (1)"), H.historyRecord(["inactive"], "1925691739", "R-HIRE (1)")], kql: { since: "1h" } },
  "E3-RHIRE-3": { step: "E3-RHIRE", records: [hmActive("CR-400-B", false)],
    hubspot: [H.fields({ [STAGE_PROPERTY.bcba]: STAGES.bcbaHiringInProcess }, "R-HIRE (3)"), H.inactive(""), H.status("success", "noop"), H.crIdOnce("R-HIRE (3)"),
      H.historyRecord(["inactive"], "1925730618", "R-HIRE (3)")], kql: { since: "1h" } },
  // Coverage fix 12/11 (must-fix 6 b): the create with an unreadable optional value (one CentralReach employee).
  "E3-Q8OPT": { step: "E3-Q8OPT", records: g018Legs("bcbaGender", [HM("Q8-OPT-B", "exists")]), hubspot: [H.status("success")], kql: { since: "2h" },
    notRun: g018NotRun(["bcbaGender"]).filter((x) => x.row === "Q8-OPT") },
  // ---- PHASE B: every Active / Inactive verdict is a CentralReach GET of isActive (HM expect core; set rows in expected()) ----
  "E3-PH": { step: "E3-ENTER-HM", records: [hmActive("PH-NY-B", false), { ...hmActive("PH-CO-B", false) }, ...PHASE_B_NEGATIVES.map((k) => HM(k))],
    // FIX PASS (review SHOULD-FIX 5): by record: the two PH records success, the negatives error.
    // Zeke 12/16 (B3): PH-CO-B has a blank UCA (no skip sentence); INA-B1m is printed NOT RUN (UNIT-ONLY).
    hubspot: [{ ...H.status("success"), only: ["PH-NY-B", "PH-CO-B"] }, { ...H.status("error"), only: [...PHASE_B_NEGATIVES] }], kql: { since: "2h" },
    notRun: b3NotRun("E3-PH") },
  "E4-ACT": { step: "E4-ACT", records: [R("NYW", "bt1"), hmActive("U2-3b-T", true), hmActive("LV-32a", true)],
    hubspot: [H.status("success"), H.entered(ENTERED_ACTIVE, "TK-23 (INA-T3a / b / c)")], kql: { since: "1h" } },
  // FIX PASS M5: the pre-reads before an Active-expecting leg. CentralReach isActive (want true: else NOT PROVEN, set-up
  // changed, recorded in e2e-preread.json for the leg's checks; want "record": created Inactive, recorded only) and HubSpot `inactive`.
  // REBIND M8: renamed so a step wildcard (E4-ACT*, E7-RULES*, E11-TERM*) never runs a pre-read after the leg.
  "E4-PRE-ACT": { step: "E4-ACT", records: [pre("NYW", "bt1", "INA-T3a", "record", ["E4-ACT"]), preHM("U2-3b-T", "INA-T3b", "record", ["E4-ACT"]),
    preHM("LV-32a", "INA-T3c", "record", ["E4-ACT"])], hubspot: [H.inactivePre(["E4-ACT"])], kql: null },
  "E7-PRE-N03": { step: "E7-RULES-c", records: [pre("NYW", "bcba", "N-03", true, ["E7-RULES"])], hubspot: [H.inactivePre(["E7-RULES"])], kql: null },
  // FINAL M9: the W-CHAIN-T pre-reads (CentralReach isActive and HubSpot `inactive`, RECORDED; Inactive saves NOT PROVEN for the leg's checks).
  ...Object.fromEntries(Object.entries(W_CHAIN_T_PRE).map(([pushId, x]) => [x.check, { step: pushId,
    records: [pre(x.set, x.record, wChainTRow(pushId), "chain", x.legChecks)], hubspot: [H.inactivePre(x.legChecks, { recordOnly: true })], kql: null }])),
  "E11-PRE-TERM": { step: "E11-TERM", records: [preHM("PH-NY-B", "U-28", true, ["E11-TERM", "E11-INSB2"])], hubspot: [H.inactivePre(["E11-TERM", "E11-INSB2"])], kql: null },
  // FIX PASS M2 / M3 (12/14 BCBA and Case scripted legs).
  "E4-LB13": { step: "E4-LB13", records: [R("COW", "deal")], hubspot: [H.status("success"), H.caseStatusRead("Cold", "LB13-COLD", "COW")], kql: { since: "30m" } }, // REBIND N1
  "E4-BL6U2": { step: "E4-BL6U2", records: [R("NJW", "bcba")], hubspot: [H.status("success")], kql: { since: "30m" } },
  "E4-BL6U2-RESTORE": { step: "E4-BL6U2-RESTORE", records: [R("NJW", "bcba")], hubspot: [H.status("success")], kql: { since: "30m" } },
  "E4-B4DIFF": { step: "E4-BL6U2-RESTORE", records: W_SETS.map((s) => R(s, "bcba")),
    hubspot: [H.status("success"), H.historyRecord(["email", "personal_email", "ucaba_email_address"], BCBA_WORK_EMAIL_WORKFLOW, "B4-DIFF")], kql: { since: "1h" } },
  "E4-CREDRM": { step: "E4-CREDRM", records: [R("NYW", "bcba"), R("COW", "bcba")], hubspot: [H.status("success")], kql: { since: "30m" } },
  "E4-CREDADD": { step: "E4-CREDADD", records: [R("NYW", "bcba")], hubspot: [H.status("success"), H.workflowSource("ny_insurance_labels", "payorFlow")], kql: { since: "30m" } },
  "E4-MANB7": { step: "E4-MANB7", records: W_SETS.map((s) => R(s, "bcba")), hubspot: [H.status("success")], kql: { since: "1h" } },
  "E4-MANB7P": { step: "E4-MANB7P", records: [R("NYW", "bcba")], hubspot: [H.skipNote("NYW", "bcba")], kql: { since: "30m" } },
  "E5-LOOPB": { step: "E5-LOOPB", records: [R("NYW", "bcba")], hubspot: [H.status("success"), H.loopReads("LOOP-B")], kql: { since: "45m" } },
  "E5-LOOPB-RESTORE": { step: "E5-LOOPB-RESTORE", records: [R("NYW", "bcba")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E5-LOOPC": { step: "E5-LOOPC", records: [R("NYW", "deal")], hubspot: [H.status("success"), H.loopReads("LOOP-C")], kql: { since: "45m" } },
  "E5-LOOPC-RESTORE": { step: "E5-LOOPC-RESTORE", records: [R("NYW", "deal")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E7-UNFB": { step: "E7-UNFB", records: [R("COW", "bcba")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E7-UNFB-RESTORE": { step: "E7-UNFB-RESTORE", records: [R("COW", "bcba")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E7-UNFC": { step: "E7-UNFC", records: [R("NYW", "deal")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E7-UNFC-RESTORE": { step: "E7-UNFC-RESTORE", records: [R("NYW", "deal")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E7-2D": { step: "E7-2D", records: [R("NJW", "deal")], hubspot: [H.status("success")], kql: { since: "30m" } },
  "E7-2D-RESTORE": { step: "E7-2D-RESTORE", records: [R("NJW", "deal")], hubspot: [H.status("success")], kql: { since: "30m" } },
  "E13-U23B": { step: "E13-U23B", records: [R("NYW", "bcba")], hubspot: [H.status("success", "noop")], kql: { since: "1h" } },
  "E13-MANB7": { step: "E13-MANB7", records: [R("NYW", "bcba")], hubspot: [H.status("success")], kql: { since: "1h" } },
  // Zeke 12/16 (B3): a b3 leg (INA-B3c) reads nothing; its check prints the row NOT RUN (UNIT-ONLY).
  ...Object.fromEntries(PH_LEGS.map((leg) => [`E4-PH-${leg.leg}`, leg.b3 ? { step: "E4-PH", records: [], hubspot: [], kql: null, notRun: b3NotRun(`E4-PH-${leg.leg}`) }
    : { step: "E4-PH", records: [hmActive("PH-NY-B", Boolean(leg.active),
    leg.primaryEmail ? { primaryEmail: leg.primaryEmail } : {})], hubspot: [leg.skip ? H.skipNote(null, "PH-NY-B") : H.status("success"),
    ...(leg.enteredAfter ? [H.entered(leg.enteredAfter, `BK-20 (${leg.row})`)] : [])], kql: { since: "30m" } }])), // FIX PASS (SHOULD-FIX 4): the skip leg judged by its note
  "E7-SDI-1": { step: "E7-SDI", records: SDI_SETS.flatMap((x) => [hmActive(`${x.set}-BCBA`, true), hmActive(`${x.set}-BT`, true)]), hubspot: [H.status("success")], kql: { since: "1h" } },
  // Zeke 12/16 (NOT_REAL_PATH): INS-C1 is not a real path: both reads print it NOT RUN and read nothing.
  "E3-SIGCB-PRE": { step: "E3-ENTER-HM", records: [], hubspot: [], kql: null, notRun: notRealPathNotRun("E3-SIGCB-PRE") },
  "E3-SIGCB": { step: "E3-ENTER-HM", records: [], hubspot: [], kql: null, notRun: notRealPathNotRun("E3-SIGCB") },
  // Zeke 12/18: INS-C2-T (date 1, the signal on at create) is created Active and never set Inactive.
  "E7-SDI-INS": { step: "E7-SDI", records: [hmActive("INS-C2-T", true)], hubspot: [H.status("success")], kql: { since: "1h" } },
  // REBIND SHOULD-FIX 7: INS-C2 set-up, scripted: INS-C2-T `inactive` = Inactive after the Terminated move, and flow 1925715567 in its history.
  "E7-SDI-INSPRE": { step: "E7-SDI", records: [HM("INS-C2-T", "exists")], hubspot: [H.inactive("Inactive"), H.historyRecord(["inactive"], "1925715567", "INS-C2")], kql: null },
  "E7-SDI-5a": { step: "E7-SDI", records: [hmActive("SDI-2C-BCBA", true), hmActive("SDI-2C-BT", true)], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E7-SDI-2": { step: "E7-SDI", records: [...SDI_SETS.flatMap((x) => x.cases.map((c) => HM(c, "exists"))),
    // Zeke 12/18: each BCBA isActive false; each BT/RBT stays true (the signal never sets a BT/RBT Inactive).
    ...SDI_SETS.flatMap((x) => [hmActive(`${x.set}-BCBA`, false), hmActive(`${x.set}-BT`, true)])],
    // REBIND SHOULD-FIX 7: SDI-C0 link 3, each linked employee's HubSpot `inactive` = Inactive, judged; who wrote it is RECORDED
    // from the property history (the matrix: which workflow writes link 3 is NOT PROVEN, recorded).
    hubspot: [H.status("success"), H.inactive("Inactive", SDI_EMPLOYEES), H.historyRecord(["inactive"], "(recorded from the history)", "SDI-C0 link 3", SDI_EMPLOYEES)], kql: { since: "1h" } },
  "E7-SDI-6": { step: "E7-SDI", records: [HM("SDI-PAU", "exists"), hmActive("SDI-PAU-BCBA", false), hmActive("SDI-PAU-BT", true)], hubspot: [H.status("success")], kql: { since: "1h" } }, // Zeke 12/18: BT/RBT true
  "E11-R89": { step: "E11-R89", records: [hmActive("U2-3b-T", true)], hubspot: [H.status("success"), H.inactive("")], kql: { since: "1h" } }, // REBIND ruling 2; SHOULD-FIX 7: `inactive` blank judged
  // Zeke 12/19 (INA-B4): INS-X1 (1) and (2) both leave CentralReach's create address (the valid UCA of (2) is not sent).
  "E11-PH": { step: "E11-TERM", records: [hmActive("PH-CO-B", false, { primaryEmail: PH_CO_CREATE_EMAIL })], hubspot: [H.status("success")], kql: { since: "1h" } },
  // The re-hire reads, each its own check (the other assertions are those of the check the read used before: status
  // success). Zeke 12/18: BCBA INS-B2 / INS-X2 stay Inactive (no re-activation; re-hire pending Sara); the BT/RBT INS-T2
  // reads true because a BT/RBT is never set Inactive for the signal.
  "E11-INSB2": { step: "E11-TERM", records: [hmActive("PH-NY-B", false)], hubspot: [{ ...H.status("success"), only: ["PH-NY-B"] }], kql: { since: "1h" } },
  "E11-INSX2": { step: "E11-TERM", records: [hmActive("PH-CO-B", false)], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E11-INST2": { step: "E11-RESTORE-A", records: [hmActive("U2-3b-T", true)], hubspot: [H.status("success")], kql: { since: "1h" } },
  // 12/15 (Zeke Q12-3; matrix INS-X1, INS-X2; run sheet R7-T6): on the NJ-W BT/RBT 1 (NJW-T), not on NJ-B.
  "E13-SIG": { step: "E13-SIG", records: [R("NJW", "bt1")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E13-INSX2": { step: "E13-INSX2", records: [R("NJW", "bt1")], hubspot: [H.status("success")], kql: { since: "1h" } }, // isActive true (ACTIVE_TIMELINE)
  // REBIND SHOULD-FIX 7: E13-SIG part 2, scripted: the NJ-W BT/RBT 1 `inactive` = Inactive after the Disqualified move (flow 1925715567).
  "E13-SIG-INA": { step: "E13-SIG", records: [R("NJW", "bt1")], hubspot: [H.inactive("Inactive"), H.historyRecord(["inactive"], "1925715567", "INS-X1 (BT/RBT)")], kql: null },
  // 12/15 (applier log OPEN 2): the E13.3 pre-read, CentralReach GET isActive of NJW-T (read only, counted); not false = the
  // INS-X1 / INS-X2 isActive rows NOT PROVEN (set-up changed), recorded like W-CHAIN-T (check-cr-record.mjs preReadRow).
  "E13-PRE-SIG": { step: "E13-SIG", records: [pre("NJW", "bt1", E13_SIG_PRE.pre, "chain", E13_SIG_PRE.legChecks, { chainWant: "false" })], hubspot: [], kql: null },
  "E4-BASE": { step: "create", records: recordsOf(["NYW"], ["deal", "bcba", "bt1"]), unmapped: "save", hubspot: [], kql: null },
  "E4-META": { step: "E4-META", records: recordsOf(["NYW"], ["deal", "bcba", "bt1"]), unmapped: "compare", hubspot: [H.status("success")], kql: { since: "1h" } },
  "E4-U1W": { step: "E4-U1W", records: W_ALL, unmappedRecords: recordsOf(["NYW"], ["deal", "bcba", "bt1"]), unmapped: "compare",
    // Record first (Zeke 2026-11-25): the U1 email is written by the script on the record, so no "mirror" source check.
    // REBIND N1 / ruling 4: the CO-W U1 writes Warm; its Case labels are judged only on a Warm read back (R2-11).
    hubspot: [H.status("success"), H.workflowSource("ny_insurance_labels", "payor"), H.caseStatusRead("Warm", "R2-11", "COW")], kql: { since: "3h" } },
  // 12/04: every Workday ID set by update ends success, 148668 = the value, External System ID still the HubSpot ID.
  "E4-WD": { step: "E4-WD", records: [R("NYW", "bcba"), R("NYW", "bt1"), R("COW", "bcba"), R("COW", "bt1")], hubspot: [H.status("success")], kql: { since: "1h" } },
  // 12/04 (rule 9): error ANOTHER_HUBSPOT_RECORD_LINKED, no CentralReach employee.
  "E4-DUPWD": { step: "E4-DUPWD", records: [HM("HM-DUPWD-B"), HM("HM-DUPWD-T")], hubspot: [H.statusReason("error", ANOTHER_HUBSPOT_RECORD_LINKED_TEXT)], kql: { since: "1h" } },
  "E5-POLLON": { step: "E4-MCT1", records: W_ALL, hubspot: [H.promote, H.status("success")], kql: { since: "1h" } },
  // 12/15 (Zeke Q12-3; run sheet R8-3, E5.3): E5-BACKUP-EARLY, E5-BACKUP-CLOCK and E5-RETRY removed (no window, no wait,
  // no secret restore). E5-BACKUP reads the four NJ-B webhook creates (success; the first App Insights `source`
  // hubspotWorkflow is read from the KQL rows), GS-1 (b) on the CO-W Case and X07b-3b on the W Cases.
  "E5-BACKUP": { step: "E5-BACKUP", records: [R("NJB", "deal"), R("NJB", "bcba"), R("NJB", "bt1"), hmActive("PH-NJ-B", false), ...recordsOf(W_SETS, ["deal"])],
    hubspot: [H.status("success"), H.workflowSource("staffing_status", "stageDetail")], kql: { since: "2h" } },
  // 12/15: E6-NEG keeps G-4 and G-5; the U-45a records and their createsTickedNoCrId read are removed (Sandbox Test = True on every record).
  "E6-NEG": { step: "E6-G5", records: [HM("G-4"), HM("G-5")], hubspot: [], kql: { since: "3h" } },
  // Zeke 12/17 (CK-22, TK-02): the record-gate negatives. CentralReach: lookup by HubSpot ID none (HM absent). HubSpot: no
  // write-back (last_sync_status, last_sync_at, last_sync_error and the CR ID blank). App Insights: the push's MANUAL line.
  "E6-RGNEG-C": { step: "E6-RGNEG", records: [HM("RG-NEG-C")],
    hubspot: [H.status("blank"), H.fields({ last_sync_at: "", last_sync_error: "", client_id_number: "" }, "CK-22 (negative)")], kql: { since: "2h" } },
  "E6-RGNEG-T": { step: "E6-RGNEG", records: [HM("RG-NEG-T")],
    hubspot: [H.status("blank"), H.fields({ last_sync_at: "", last_sync_error: "", employee_id: "" }, "TK-02 (negative)")], kql: { since: "2h" } },
  // The NJ-B Case, BCBA and BT/RBT 1 here and in E10-FAIL exist once E5-BACKUP passed (12/15: the E5.3 a webhook creates);
  // these windows cover their own steps' runs, which come after it.
  "E7-RULES": { step: "E7-RULES-d", records: [...W_ALL, R("NJB", "deal"), R("NJB", "bcba"), R("NJB", "bt1")], hubspot: [H.status("success")], kql: { since: "4h" } },
  "E7-STAGE": { step: "E7-STAGE", records: recordsOf(W_SETS, ["deal"]), hubspot: [H.workflowSource("staffing_status", "stageDetail")], kql: { since: "1h" } },
  "E7-STAGE-NOLABEL": { step: "E7-STAGE-NOLABEL", records: [R("NJW", "deal")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E7-RELABEL": { step: "E7-RELABEL", records: [R("NYW", "deal")], hubspot: [], kql: { since: "2h" } },
  // 12/04: the Care Coordinator follows hubspot_owner_id (owners API); compared in CentralReach on C10 / B11.
  "E7-OWNER": { step: "E7-OWNER", records: [R("NYW", "bcba"), R("NYW", "deal")], hubspot: [H.status("success")], kql: { since: "2h" } },
  "E9-SWEEP": { step: "E8-FZ2", records: [R("NYW", "deal"), R("NJW", "deal"), R("COW", "bt2"), R("COW", "bt1"), R("NJW", "bt1"), R("NYW", "bcba")], hubspot: [H.status("success", "error")], kql: { since: "30h" }, notRun: requiredNotRun("E9-SWEEP") },
  "E9-0500": { step: "E8-FZ2", records: recordsOf(W_SETS, ["deal"]), hubspot: [H.workflowSource("staffing_status", "dailyCounter")], kql: { since: "6h" } },
  "E10-NJ20": { step: "E10-NJ20", records: [R("NJB", "deal")], hubspot: [H.status("success")], kql: { since: "1h" } },
  // Zeke 12/19 fix: "skipped" is not a HubSpot `last_sync_status`. A skipped run writes nothing to HubSpot (clientSyncWorkflow.mjs
  // and employeeSyncWorkflow.mjs skip path; "skipped test_record" is a log outcome), so every record here, the three NJ-W
  // skip-note records (success plus the skip sentence) and the three CO-W test_record records (kept their earlier success), reads success.
  "E11-ERR-A": { step: "E11-ERR-A", records: [R("NYW", "bcba"), R("NYW", "bt1"), R("NYW", "deal"), R("NJW", "deal"), R("NJW", "bcba"), R("NJW", "bt1"), R("COW", "bt2"), R("COW", "bcba"), R("COW", "deal"), hmActive("U2-3b-T", true)], hubspot: [H.status("success"), H.skipNote("NJW", "deal"), H.skipNote("NJW", "bcba"), H.skipNote("NJW", "bt1")], kql: { since: "2h" }, notRun: requiredNotRun("E11-ERR-A") },
  // Zeke 12/18: U2-3b-T (U-35 / INS-T1, X01-1 (a)) is never set Inactive for the signal: isActive true.
  "E11-RESTORE-A": { step: "E11-RESTORE-A", records: [...recordsOf(["NYW", "NJW", "COW"]), hmActive("U2-3b-T", true)], hubspot: [H.status("success")], kql: { since: "2h" } },
  "E11-TERM": { step: "E11-TERM", records: [hmActive("PH-NY-B", false)], hubspot: [{ ...H.status("success"), only: ["PH-NY-B"] }], kql: { since: "1h" } }, // REBIND ruling 3
  // Q8 skip rows (BCBA-110, BT-084, CASE-045, BCBA-098, CASE-050, CASE-112): success plus the skip sentence on each record.
  // G0-18 false (12/16): a dropped leg's record and skip note leave the check; its row is printed NOT RUN (notRun).
  "E11-FORCED-LV18": { step: "E11-FORCED-LV18", records: [R("COW", "bcba"), ...(BTRBT_DOB_VIA_CONTACT ? [] : [R("NJW", "bt1")]),
    ...g018Legs("caseGender", [R("NJW", "deal")]), ...g018Legs("bcbaGender", [R("NJW", "bcba")]), ...g018Legs("guardianEmail", [R("COW", "deal")]),
    ...g018Legs("caseHoursText", [R("NYW", "deal")]), R("COW", "bt2")],
    hubspot: [H.status("success"), H.skipNote("COW", "bcba"), ...(BTRBT_DOB_VIA_CONTACT ? [] : [H.skipNote("NJW", "bt1")]),
      ...g018Legs("caseGender", [H.skipNote("NJW", "deal")]), ...g018Legs("bcbaGender", [H.skipNote("NJW", "bcba")]), ...g018Legs("guardianEmail", [H.skipNote("COW", "deal")]),
      ...g018Legs("caseHoursText", [H.skipNote("NYW", "deal")])], kql: { since: "2h" },
    notRun: g018NotRun(["contactGender", "caseGender", "bcbaGender", "guardianEmail", "caseHoursText"]).filter((x) => x.row !== "Q8-OPT") },
  // Zeke 12/16 (B3): BCBA-102 is UNIT-ONLY: the NY-W BCBA leaves the check; its row is printed NOT RUN.
  "E11-FORCED-MAL": { step: "E11-FORCED-LV18-MAL", records: [R("NYW", "bt2")], hubspot: [H.status("success"), H.skipNote("NYW", "bt2")], kql: { since: "2h" },
    notRun: b3NotRun("E11-FORCED-MAL") },
  "E11-ERR-B": { step: "E11-ERR-B", records: [R("COW", "bcba"), R("NJW", "bt1"), R("COW", "bt1"), R("NYW", "deal")], hubspot: [H.status("success")], kql: { since: "2h" }, notRun: requiredNotRun("E11-ERR-B") },
  "E11-RESTORE-B": { step: "E11-RESTORE-B", records: [R("COW", "bcba"), R("NJW", "bt1"), R("COW", "bt1"), R("NYW", "deal")], hubspot: [H.status("success")], kql: { since: "2h" } },
  "E11-FORCED": { step: "E11-FORCED-LV25", records: recordsOf(["NYW", "COW", "NJW"]), hubspot: [H.status("error", "success")], kql: { since: "6h" } },
  "E12-RESTORE": { step: "E12-RESTORE", records: W_ALL, hubspot: [H.status("success")], kql: { since: "2h" } },
  // PHASE C (12/14): the scripted BT/RBT rows MC-T, LOOP-T, NJ-WD (BT/RBT 1), T6-BLANK; T3 / T4 live from E4-MCT1 on.
  "E4-MCT1": { step: "E4-MCT1", records: W_SETS.map((s) => R(s, "bt1")), hubspot: [H.status("success")], kql: { since: "1h" } },
  "E5-LOOP": { step: "E5-LOOP", records: [R("NYW", "bt2")], hubspot: [H.status("success")], kql: { since: "45m" } },
  "E5-LOOP-RESTORE": { step: "E5-LOOP-RESTORE", records: [R("NYW", "bt2")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E7-MCT2": { step: "E7-MCT2", records: W_SETS.map((s) => R(s, "bt1")), hubspot: [H.status("success")], kql: { since: "1h" } },
  "E12-NJWD": { step: "E12-NJWD", records: [R("NJW", "bcba"), R("NJW", "bt1")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E12-WDF": { step: "E12-WDF", records: [R("NJW", "bcba")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E12-WDF-RESTORE": { step: "E12-WDF-RESTORE", records: [R("NJW", "bcba")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E13-T6BLANK": { step: "E13-T6BLANK", records: [R("NJW", "bt2")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E13-T6RESTORE": { step: "E13-T6RESTORE", records: [R("NJW", "bt2")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E12-LINKED": { step: "E12-LINKED", records: [...recordsOf(W_SETS, ["deal"]), R("COW", "bt1"), R("NYW", "bcba"), R("NYW", "bt1"), R("COW", "bcba"), R("NJW", "bt1")], hubspot: [], kql: { since: "3h" }, notRun: requiredNotRun("E12-LINKED") },
  "E12-UNLINK": { step: "E12-UNLINK", records: [R("NJW", "bcba"), R("NJW", "bt1"), R("NYW", "bt1")], hubspot: [], kql: { since: "3h" } }, // 12/11 pruning review: the NJ-W Case and the CO-W BCBA left with LV-12; 12/15: the CO-W Case left with LV-09 (R8-2)
  "E13-BLANK": { step: "E13-BLANK-e", records: [R("NYW", "deal"), R("NYW", "bcba"), R("NYW", "bt1"), R("NJW", "deal"), R("COW", "deal"), R("COW", "bt1")], unmappedRecords: [R("NYW", "bcba")], unmapped: "compare", hubspot: [H.status("success", "error")], kql: { since: "3h" }, notRun: requiredNotRun("E13-BLANK") },
  // M5 source-driven blanks: the dedicated records created and linked, then the blanks read in CentralReach.
  "E13-SRC": { step: "E13-BLANK-SRC", records: [HM("U2-3b-T", "exists"), HM("LV-31-T", "exists")], hubspot: [H.status("success")], kql: { since: "2h" } },
  "E13-SRC-BLANK": { step: "E13-BLANK-SRC", records: [
    { ...HM("LV-31-T", "exists"), expect: { meta: { 147882: "" } } }], hubspot: [H.status("success")], kql: { since: "2h" }, notRun: requiredNotRun("E13-SRC-BLANK") },
  "E14-HISTORYLOG": { step: "E13-BLANK-e", records: [], hubspot: [{ kind: "historyLog" }], kql: null },
});
export const isPreReadCheck = (id) => (CHECKS[id]?.records ?? []).some((r) => r.pre);
export function checkIds(pattern) {
  if (!pattern.endsWith("*")) {
    if (!CHECKS[pattern]) throw new Error(`Unknown check ${pattern}. Known: ${Object.keys(CHECKS).join(", ")}`);
    return [pattern];
  }
  // REBIND M8: a wildcard never runs a pre-read check (it must be read before its leg, by its own name).
  const ids = Object.keys(CHECKS).filter((id) => id.startsWith(pattern.slice(0, -1)) && !isPreReadCheck(id));
  if (!ids.length) throw new Error(`No check matches ${pattern}.`);
  return ids;
}

// ---- The HubSpot state of a set at a step (create values + every push edit up to the step) ----
// `step` is "create", "u1" (E4-U1W) or a push ID. Error and not-sent edits leave CentralReach unchanged at
// their own step and make the field unknown afterwards until another edit sets it. Values resolved at push
// time come from the push log (`resolved`, keyed "<push>#<idx>.<prop>"). Association edits beyond the
// modelled labels make the association-derived rows of that Case unknown (compare by hand).
export function resolveStep(setId, step) {
  if (step === "u1") return "E4-U1W";
  if (step !== "create" && !PUSHES[step]) throw new Error(`Unknown step ${step}.`);
  return step;
}
const ASSOC_ROWS_SRC = ["assoc.bcba", "assoc.bcba2", "assoc.bt1", "assoc.bt2"];
export function stateAt(setId, step, { resolved = {} } = {}) {
  const target = resolveStep(setId, step);
  const v = createValues(setId);
  // Record first (Zeke 2026-11-25): the employee emails are on the records; no employee Contact.
  const state = structuredClone({
    deal: v.deal, bcba: v.bcba, bcba2: v.bcba2, bt1: v.bt1, bt2: v.bt2, guardianContact: v.guardianContact,
    associations: v.associations, credentials: v.credentials, employeeContactDob: v.employeeContactDob,
    // Zeke 12/16 (T2): the Round 1 gender_employee on each pushed BT/RBT's workflow-made Contact (--e2e-contact-dob).
    ...Object.fromEntries(["bt1", "bt2"].filter((r) => pushedRecords(setId).includes(r))
      .map((r) => [`${r}Contact`, { [BT_GENDER_SOURCE]: v.employeeContactGender[r] }]))
  });
  const unknown = new Map();
  const steps = target === "create" ? [] : RUN_ORDER.slice(0, RUN_ORDER.indexOf(target) + 1);
  for (const pushId of steps) {
    for (const e of flatEdits(pushId)) {
      // A held edit is refused at write time; once its push ran, its gate reads were filled, so the model applies it.
      if (e.set !== setId || e.manual || e.hold) continue;
      const assoc = e.setLabels ?? e.addLabels ?? e.removeLabels;
      if (assoc) {
        if (typeof assoc.to === "string") {
          const cur = state.associations[assoc.to] ?? [];
          state.associations[assoc.to] = e.setLabels ? [...assoc.labels] : e.addLabels ? [...new Set([...cur, ...assoc.labels])] : cur.filter((l) => !assoc.labels.includes(l));
          // C11 (Zeke 12/19): the declared takeover releases those labels from their holder first (planLabelChange).
          if (e.takesOver) state.associations[e.takesOver.from] = (state.associations[e.takesOver.from] ?? []).filter((l) => !e.takesOver.labels.includes(l));
        }
        const beyond = typeof assoc.to !== "string" || Object.values(state.associations).flat().some((l) => !MODELLED_ASSOC.has(l));
        if (beyond) for (const s of ASSOC_ROWS_SRC) unknown.set(s, `association labels changed by ${pushId} beyond the modelled set${e.note ? ` (expected: ${e.note})` : ""}`);
        else if (pushId !== "E4-U1W") for (const s of ASSOC_ROWS_SRC) unknown.delete(s);
        continue;
      }
      for (const [prop, raw] of Object.entries(e.props || {})) {
        if (prop.startsWith("$")) continue;
        const key = `${e.record}.${prop}`;
        if (e.error || e.skip || e.crUnchanged) {
          if (pushId !== target) unknown.set(key, `changed by an error / skipped / not-sent edit in ${pushId} and not set again since`);
          continue;
        }
        const value = resolveValue(raw, `${pushId}#${e.idx}.${prop}`, resolved);
        if (value === undefined) { unknown.set(key, `value resolved at push time (${pushId}) and not in e2e-pushes.json`); continue; }
        unknown.delete(key);
        (state[e.record] ??= {})[prop] = value; // PHASE C: a bt1Contact / bt2Contact holds only what MC-T wrote
        // FIX PASS M2 (CRED-RM, BL6-U2): a script write of a credential property is the option list the labels follow.
        if (e.record === "bcba" && CREDENTIAL_PROPERTIES.includes(prop)) state.credentials = { ...state.credentials, [prop]: optionList(value) };
      }
      // FIX PASS M2 (BL6-U4): the options a payor flow adds after the edit (read back by the check).
      if (e.credentialsAfter && !e.error && !e.skip) state.credentials = { ...state.credentials, ...structuredClone(e.credentialsAfter) };
      // QP 3.3 item 6: a stage move makes 1925703301 rewrite case_status after the PATCH (the stage rule wins over a
      // case_status written in the same PATCH); the model follows it. Label verdicts still use the value read back.
      // PHASE B (ruling 10): a workflow-moved stage (movesTo) is modelled like an API move once the push ran.
      if (e.movesTo && !e.error && !e.skip) { state[e.record].dealstage = STAGES[e.movesTo]; unknown.delete(`${e.record}.dealstage`); }
      if (e.record === "deal" && (e.movesTo || (e.props && "dealstage" in e.props)) && !e.error && !e.skip && caseStatusFollowsStage()) {
        const moved = state.deal.dealstage;
        if (typeof moved === "string" && !unknown.has("deal.dealstage")) { state.deal.case_status = caseStatusByStage(moved); unknown.delete("deal.case_status"); }
        else unknown.set("deal.case_status", `rewritten by 1925703301 on the ${pushId} stage move to an unresolved stage`);
      }
      if (e.props?.$payorU1) state.credentials = CREDENTIAL_PLAN_U1(setId);
    }
  }
  return { state, unknown, step: target };
}
function resolveValue(raw, key, resolved) {
  if (raw && typeof raw === "object") {
    // Written by the script unless a workflow owns it outright (true); "onStageMove": the write holds until the next move.
    if ("$caseStatus" in raw) return GATE.caseStatusSetByWorkflow === true ? resolved[key] : raw.$caseStatus;
    return resolved[key];
  }
  return raw;
}
// Pushes after `step` that touch a field of this set ("a field changed again by a later push is SKIP in
// earlier steps' re-reads"). `applied` is the list of push IDs in e2e-pushes.json.
export function laterChanges(setId, step, applied = []) {
  const target = resolveStep(setId, step);
  const after = target === "create" ? RUN_ORDER : RUN_ORDER.slice(RUN_ORDER.indexOf(target) + 1);
  const touched = new Map();
  for (const pushId of after.filter((p) => applied.includes(p))) {
    for (const e of flatEdits(pushId)) {
      if (e.set !== setId) continue;
      if (e.setLabels || e.addLabels || e.removeLabels) for (const s of ASSOC_ROWS_SRC) if (!touched.has(s)) touched.set(s, pushId);
      for (const prop of Object.keys(e.props || {})) if (!touched.has(`${e.record}.${prop}`)) touched.set(`${e.record}.${prop}`, pushId);
    }
  }
  return touched;
}

// ---- CentralReach expectations (spec 2 expected(), 5.2) ----
// Label IDs: src/constants/centralReach.mjs (the 2026-11-20 catalog snapshot; the test compares them).
export const LABELS = Object.freeze({
  client: { all: 1052619, NY: 1082499, CO: 1132648, NJ: 1132647, home: 1052656, active: 1125427, inactive: 1121488 },
  staffing: { "Pending 97151 Services": 1156742, "97151 Services": 1156743, "Staffed 97153": 1156746, "X 97153": 1156747 },
  staffingGroup: [1156741, 1156743, 1156746, 1156747, 1156742, 1156744, 1156745],
  funding: [1052532, 1052534, 1052620, 1082497, 1082498, 1107648, 1124247, 1124248, 1124249],
  // btRbt: 12/02 Zeke (Q-052): header label 1131825 on every BT/RBT, never on a BCBA.
  employee: { all: 1052618, clinical: 1052643, bcba: 1130668, btRbt: 1131825, NY: 1132655, CO: 1107687, NJ: 1107686 },
  role: { BT: { NY: 1052630, NJ: 1132652, CO: 1132650 }, RBT: { NY: 1052631, NJ: 1132651, CO: 1107692 } },
  bcbaColorado: 1124246, bcbaLbaNj: 1124245, bcbaLbaNy: 1052629, gradStudentLbaNy: 1092164,
  nyMedicaid: 1107647, salaried: 1132653, billingHold: 1103437,
  credentialGroup: [1107649, 1107650, 1132654, 1107651]
});
export const CREDENTIAL_LABELS = Object.freeze({
  ny_insurance_labels: { "MCD FFS-NY": 1107647, "Aetna-NY": 1107649, "Cigna-NY": 1107650, "Carelon-NY": 1132654 },
  // Zeke 12/09 (C4), as in src: Aetna / Cigna / Carelon from the NY credential only; the CO and NJ options send nothing.
  co_insurance_labels: { "MCD-CO": 1107651, "Aetna-CO": null, "Cigna-CO": null, "Carelon-CO": null },
  // Aetna-NJ / Cigna-NJ: the sandbox option values (GET 2026-11-25) and production's (Zeke 2026-11-25), as in src.
  nj_insurance_labels: { Aetna: null, "Aetna-NJ": null, Cigna: null, "Cigna-NJ": null, "MCD-NJ": null, "Horizon-NJ": null }
});
export const recordLink = (typeId, id) => `https://app.hubspot.com/contacts/${SANDBOX_PORTAL}/record/${typeId}/${id}`;
// Rule 7: the line every creating mode prints, and the row it appends to e2e-record-links.md.
export const linkLine = (label, object, id) => `LINK ${label} ${recordLink(TYPES[object], id)}`;
export const linkRow = (time, setLabel, record, object, id) => `| ${time} | ${setLabel} | ${record} | ${recordLink(TYPES[object], id)} |`;
export const LINKS_HEADER = "| Time (UTC) | Set | Record | Link |\n|---|---|---|---|";

const core = (field, want, src, kind = "text") => ({ type: "core", field, want, kind, src });
const meta = (fieldId, want, src, kind = "text") => ({ type: "meta", fieldId, want, kind, src });
const labelRow = (want, group, src) => ({ type: "labels", want, group, src });
const skip = (reason) => ({ type: "skip", reason });
const screen = (what) => ({ type: "screen", reason: what });
const genderWord = (v) => ({ male: "Male", female: "Female", m: "Male", f: "Female" })[trimmed(v).toLowerCase()] ?? trimmed(v);
const fullName = (r) => [trimmed(r?.first_name), trimmed(r?.last_name)].filter(Boolean).join(" ");
const join = (parts, sep) => parts.map(trimmed).filter(Boolean).join(sep);
const HOME_LOCATIONS = ["Child's House", "More Than One Location"];
const supplierValue = (text) => (isBlank(text) ? "" : /bcba/i.test(text) ? trimmed(text) : `${trimmed(text)} BCBA LBA`);

function caseStateCode(deal, guardian) {
  return stateCodeOf(deal.stateregion) ?? stateCodeOf(guardian.location) ?? "";
}
function optionOrOther(option, other) {
  if (trimmed(option).toLowerCase() === "other") return trimmed(other) || "Other";
  return trimmed(option);
}
function twoLineAddress({ street, apt, city, stateCode, zip }) {
  if (isBlank(street)) return "";
  const line1 = join([street, /^(n\/?a|none|no|-+)\.?$/i.test(trimmed(apt)) ? "" : apt], " ");
  const line2 = join([city, stateCode, zip], " ");
  return line2 ? `${line1}\n${line2}` : line1;
}
const namesInOrder = (records, ids) => records
  .sort((a, b) => (ids?.[a.key] && ids?.[b.key] ? Number(ids[a.key]) - Number(ids[b.key]) : 0))
  .map((r) => fullName(r.rec)).join(", ");
const staffWith = (state, label, keys) => keys.filter((k) => (state.associations[k] || []).includes(label)).map((k) => ({ key: k, rec: state[k] }));
// C10 / B11 (12/04 rule 3, as Zeke changed it later on 12/04): the Care Coordinator mirrors the record's
// hubspot_owner_id: the owner's first name, last name and email, one per line (owners API); blank owner = cleared.
// A deactivated owner still on the record is still sent (no special clear). The owners are read back by
// create-test-records.mjs into the round file `owners` map: { "<owner id>": { status: "owner" | "not_found",
// testNames, emailHash } } (never a name or an address). Every 138851 / 140495 value is compared as a hash (M5).
function coordinatorRows(roundFile, ownerId, record, fieldId) {
  const src = [`${record}.hubspot_owner_id`];
  if (isBlank(ownerId)) return [meta(fieldId, "", src, "coordinator")];
  const c = roundFile?.owners?.[String(ownerId).trim()];
  if (!c) return skip(`owner ${ownerId} is not in the round file's owner read-back (run --e2e-readback); compare by hand (hash only)`);
  if (c.status === "owner" && c.testNames && c.emailHash) return [meta(fieldId, `${COORDINATOR_TEST_NAME.first}\n${COORDINATOR_TEST_NAME.last}\nsha256:${c.emailHash}`, src, "coordinator")];
  // Ledger F-07d (FZ-1 leg): the read-back saves a SHA-256 of the full three-line value (valueHash) for every owner.
  // PHASE C: check-cr-record.mjs compares the SHA-256 of the whole CentralReach value with it (kind "coordinatorHash";
  // only hashes printed, never a name or an address).
  if (c.status === "owner" && /^[0-9a-f]{64}$/.test(String(c.valueHash ?? ""))) return [meta(fieldId, `sha256:${c.valueHash}`, src, "coordinatorHash")];
  if (c.status === "owner") return skip(`owner ${ownerId} is not the test owner and its full-value hash is not saved: run --e2e-readback, then check again`);
  // 12/04 as built: an owner ID unknown to HubSpot on both reads is left out (care_coordinator_not_ready, owner_not_found):
  // never cleared, so CentralReach keeps what it holds.
  return skip(`owner ${ownerId} was not found by the owners API (${c.status}): the field is left out (warning care_coordinator_not_ready, owner_not_found), never cleared; CentralReach keeps its value: compare by hand`);
}
// 12/04 (rule 6, proposed rule set pending Sara; src/mappings/client/caseStageLabels.mjs), written out here: the
// stage labels a Case holds in each stage; the 15 IDs are ONE group, replaced whole on every sync.
const SL = Object.freeze({ activeClientIa: 1142656, initialAssessment: 1121491, pendingIaAuth: 1052657, iaInProcess: 1082206, iaComplete: 1132634,
  pendingOngoingAuth: 1121490, serviceReady: 1132635, restaffingPausedNoBt: 1052664, ongoing: 1052646, firstThreeDays: 1132637,
  ongoing2ndBtNeeded: 1132638, restaffingBcbaNeeded: 1052663, reassessment: 1132640, paused: 1052650, discharged: 1052647 });
export const CASE_STAGE_LABELS = Object.freeze({
  1213681739: [SL.activeClientIa, SL.initialAssessment], 1348616086: [SL.activeClientIa, SL.pendingIaAuth],
  1216864594: [SL.activeClientIa, SL.iaInProcess], 1348616087: [SL.activeClientIa, SL.pendingOngoingAuth],
  1263094171: [SL.activeClientIa, SL.iaComplete], 1136629068: [SL.serviceReady], 1341412154: [SL.restaffingPausedNoBt],
  1310034488: [SL.ongoing], 1278121498: [SL.ongoing, SL.firstThreeDays], 1341412767: [SL.ongoing, SL.ongoing2ndBtNeeded],
  1350979584: [SL.ongoing, SL.restaffingBcbaNeeded], 1348616088: [SL.ongoing, SL.reassessment],
  1344955718: [SL.paused], 1315313037: [SL.discharged]
});
export const CASE_STAGE_LABEL_GROUP = Object.freeze(Object.values(SL));
// src Change 4 (caseStageLabels.mjs forcesMainLabel / mainCaseStatus), written out: on these stages the main label is the
// stage's (Cold = In-Active Client), whatever a filled case_status says; a blank case_status still manages nothing.
export const STAGE_FORCED_MAIN = Object.freeze({ 1344955718: "Cold", 1315313037: "Cold" });
// src rule 8 (caseStageLabels.mjs INACTIVE_ONLY_STAGE_IDS, Zeke 12/11 "add the inactive label only"), written out:
// Disqualified and Closed Lost send no stage label and no staffing label; the main label is In-Active Client whatever a
// filled case_status says while INACTIVE_ONLY_FORCES_MAIN equals src INACTIVE_ONLY_STAGES_FORCE_MAIN_LABEL (TO CONFIRM).
// A blank case_status: as every stage (nothing main or stage managed; staffing from staffing_status).
export const INACTIVE_ONLY_STAGES = Object.freeze(["1136629070", "closedlost"]);
export const INACTIVE_ONLY_FORCES_MAIN = true;
const isInactiveOnly = (stageId) => INACTIVE_ONLY_STAGES.includes(trimmed(stageId));
// The stage labels expected for a stage and a filled case_status. A stage not in the table sends none (the whole
// group removed). A blank case_status (Zeke, later 12/04; src/mappings/client/caseStageLabels.mjs as rebuilt): the
// sync manages neither the main label nor any of the 15 stage labels, nothing added or removed, so the labels the
// client holds STAY, with the warning case_status_blank_stage_labels_skipped: see keptLabels() in caseRows / expected().
// The case_status the main label follows: the stage's on a forced stage (Paused, Discharged), else case_status itself.
export const mainLabelStatus = (stageId, caseStatus) => (isBlank(caseStatus) ? ""
  : STAGE_FORCED_MAIN[trimmed(stageId)] ?? (INACTIVE_ONLY_FORCES_MAIN && isInactiveOnly(stageId) ? "Cold" : trimmed(caseStatus)));
// src rule 9 (caseStageLabels.mjs NO_STAFFING_LABEL_STAGE_IDS; Zeke QAA a 12/11; ledger SW-X4 / X-5): Paused, Discharged,
// Disqualified and Closed Lost send no staffing label, whatever case_status holds (blank included) and whatever
// staffing_status holds; the held staffing label is removed (the staffing group is always managed).
export const NO_STAFFING_LABEL_STAGES = Object.freeze([STAGES.paused, STAGES.discharged, ...INACTIVE_ONLY_STAGES]);
export const isNoStaffingLabelStage = (stageId) => NO_STAFFING_LABEL_STAGES.includes(trimmed(stageId));
// The staffing label expected: none on a rule-9 stage (any case_status), else the staffing_status label (none when unmapped).
export const expectedStaffingLabels = (stageId, caseStatus, staffingValue) =>
  isNoStaffingLabelStage(stageId) || !LABELS.staffing[trimmed(staffingValue)] ? [] : [LABELS.staffing[trimmed(staffingValue)]];
export function expectedStageLabels(stageId, caseStatus) {
  if (isBlank(caseStatus)) return null;
  return [...(CASE_STAGE_LABELS[trimmed(stageId)] ?? [])];
}
// A label row whose expected value is "unchanged since the last step that set it" (blank case_status): expected()
// fills `want` from the earlier steps; with no earlier value the client holds none of the group.
const keptLabels = (group, src) => ({ type: "labels", want: [], group, src, keepFromBefore: true });
// 12/04 (rule 5; format confirmed by Zeke later on 12/04): Meta 141233 = "<ID> <ST>"; a blank state sends the ID
// alone; an ID that already ends with the code is sent as stored; a blank ID sends nothing.
export function medicaidIdWithState(id, state) {
  const i = trimmed(id);
  const st = trimmed(state);
  if (!i) return "";
  if (!st || i.toUpperCase().endsWith(st.toUpperCase())) return i;
  return `${i} ${st}`;
}
// case_status / staffing_status as HubSpot holds them (written by workflows; read by --e2e-status and
// saved in e2e-hubspot-state.json, spec 5.2). Falls back to the model only when no workflow writes it (G0-15 false).
// G0-15 "onStageMove" (ledger LB-06, C-R17): workflows rewrite case_status at create and on every stage move, so every
// main-label and stage-label verdict is judged on the value read back; without the read the rows are SKIP (NOT PROVEN).
export const CASE_STATUS_READ_SKIP = "case_status is written by workflows at create and on every stage move (G0-15; 1925703301, 1925723767): " +
  "run --e2e-status for this check first (it saves the HubSpot value); the verdict is judged on the value read back (LB-06, C-R17)";
function heldValue(ctx, record, prop, modelled) {
  const v = ctx.hubspotState?.[record]?.[prop];
  if (v !== undefined) return { value: v };
  if (prop === "case_status" && (GATE.caseStatusSetByWorkflow === false || (ctx.historyModel && caseStatusFollowsStage()))) return { value: modelled };
  return null;
}

// C36: src optionOrOtherText(referral_source, referral_other): Other sends the "Referral - Other" text, else "Other".
const referralText = (referral, other) => (referral.toLowerCase() === "other" ? (other || "Other") : referral);
function caseRows(state, ctx) {
  const d = state.deal;
  const g = state.guardianContact;
  const code = caseStateCode(d, g);
  const hours = ["hours_bt_work_schedule_1", "bt_rbt_2_work_schedule"].map((p) => trimmed(d[p]));
  const sum = hours.every((h) => !h) ? "" : String(hours.reduce((t, h) => t + (h ? Number(h) : 0), 0));
  const track = trimmed(d.initial_auth_tracks);
  const insuranceType = trimmed(d.n1_what_type_of_insurance).toLowerCase();
  const physician = ["medicaid ffs", "medicaid ffs - nj", "medicaid ffs - co"].includes(insuranceType)
    ? join([trimmed(d.physician_name).replace(/[\s,]+$/, ""), d.npi_number], " ")
    : ["commercial enrolled", "commercial oon"].includes(insuranceType)
      ? join([trimmed(d.physician_name__commercial).replace(/[\s,]+$/, ""), d.npi_number__commercial], " ") : "";
  const allergies = trimmed(d.allergies) === "Confirmed"
    ? (trimmed(d.allergies__yes__explain) && !/^(n\/?a|none|no|-+)\.?$/i.test(trimmed(d.allergies__yes__explain)) ? trimmed(d.allergies__yes__explain).replace(/\s+/g, " ") : "Yes")
    : trimmed(d.allergies) === "Denial" ? "None" : "";
  const location = trimmed(d.specific_home_location);
  const serviceAddress = HOME_LOCATIONS.includes(location)
    ? twoLineAddress({ street: d.street_address, apt: d.home_apt, city: d.location_city, stateCode: code, zip: d.postal_code })
    : location === "Other Location"
      ? twoLineAddress({ street: d.service__street_address, apt: d.service__apt, city: d.service__city, stateCode: stateCodeOf(d.service__stateregion_2) ?? code, zip: d.service__postal_code })
      : "";
  const other = trimmed(d.service_address__other);
  const otherAddress = location === "More Than One Location" && other.replace(/,/g, "").trim() && !stateCodeOf(other.replace(/,/g, "").trim()) ? other : "";
  const severity = trimmed(d.severity_level_clinical).match(/^Level\s*(\d+)$/i)?.[1] ?? trimmed(d.severity_level_clinical);
  const diagnosis = join([trimmed(d.phi_diagnosis) === "Yes" ? "Yes-F84.0" : d.phi_diagnosis, d.diagnosis_other], ", ");
  const referral = trimmed(g.how_did_you_hear_about_us_);
  const referralOther = trimmed(g.other___hear_about_us_);
  const supervising = staffWith(state, ASSOC.supervising, ["bcba", "bcba2"]);
  const holders = supervising.filter((s) => trimmed(s.rec.lba_licensure__ny) === "Grad Permit");
  const lba = supervising.filter((s) => trimmed(s.rec.lba_licensure__ny) !== "Grad Permit");
  const stateLabel = LABELS.client[stateCodeOf(g.location) ?? ""] ?? null;
  const caseStatus = heldValue(ctx, "deal", "case_status", d.case_status);
  const staffing = heldValue(ctx, "deal", "staffing_status", null);
  const bt = ["bt1", "bt2"];
  const rows = {
    C1: screen("contact form on create: CR screen"),
    C2: [core("FirstName", d.phi_first_name__cloned_, ["deal.phi_first_name__cloned_"]), core("LastName", d.phi_last_name, ["deal.phi_last_name"])],
    C3: [core("DateOfBirth", d.phi_date_of_birth, ["deal.phi_date_of_birth"], "date")],
    C4: [core("Gender", genderWord(d.phi_gender), ["deal.phi_gender"], "gender")],
    C5: [{ type: "lookup" }],
    C6: [core("PrimaryEmail", g.email, ["guardianContact.email"], "ci")],
    C7: [core("GuardianFirstName", g.firstname, ["guardianContact.firstname"]), core("GuardianLastName", g.lastname, ["guardianContact.lastname"])],
    C8: [core("AddressLine1", d.street_address, ["deal.street_address"]), core("AddressLine2", d.home_apt, ["deal.home_apt"]),
      core("City", d.location_city, ["deal.location_city"]), core("StateProvince", code, ["deal.stateregion", "guardianContact.location"], "state"),
      core("ZipPostalCode", d.postal_code, ["deal.postal_code"]), core("PhoneCell", phoneDigits(g.phone), ["guardianContact.phone"], "digits")],
    C10: coordinatorRows(ctx.roundFile, d.hubspot_owner_id, "deal", 138851),
    // C11 (Zeke 12/19): one IA BCBA per Case; after U1 only BCBA 2 holds 223 (IA_TAKEOVER), so 131314 = its name alone.
    // The two-name join is UNIT-ONLY (not a real path in HubSpot).
    C11: [meta(131314, namesInOrder(staffWith(state, ASSOC.ia, ["bcba", "bcba2"]), ctx.ids), ["assoc.bcba", "assoc.bcba2", "bcba.first_name", "bcba.last_name"]),
      meta(144602, namesInOrder(staffWith(state, ASSOC.re, ["bcba", "bcba2"]), ctx.ids), ["assoc.bcba", "assoc.bcba2", "bcba.first_name", "bcba.last_name"])],
    C12: lba.length || !holders.length
      ? [meta(131308, lba.length ? namesInOrder(lba, ctx.ids).split(", ").map((n) => `${n} BCBA LBA`).join(", ") : supplierValue(d.ongoing_central_reach_provider_supplier),
        ["assoc.bcba", "assoc.bcba2", "bcba.lba_licensure__ny", "bcba.first_name", "bcba.last_name", "deal.ongoing_central_reach_provider_supplier"])]
      : ctx.isCreate ? [meta(131308, "", ["assoc.bcba", "bcba.lba_licensure__ny"])] : skip("only Grad Permit holders on 247: 131308 not sent, CR keeps its value (warning grad_permit_supervisor_missing)"),
    C13: [meta(136052, holders.map((h) => `${fullName(h.rec)} Grad Permit Holder`).join(", "), ["assoc.bcba", "assoc.bcba2", "bcba.lba_licensure__ny", "bcba.first_name", "bcba.last_name"])],
    C14: [meta(131313, namesInOrder(staffWith(state, ASSOC.primaryBt1, bt), ctx.ids), ["assoc.bt1", "assoc.bt2", "bt1.first_name", "bt1.last_name", "bt2.first_name", "bt2.last_name"]),
      meta(138092, namesInOrder(staffWith(state, ASSOC.primaryBt2, bt), ctx.ids), ["assoc.bt1", "assoc.bt2", "bt1.first_name", "bt1.last_name", "bt2.first_name", "bt2.last_name"])],
    C17: [meta(132304, d.work_schedule_details, ["deal.work_schedule_details"]), meta(138093, d.btrbt_work_schedule_2_details, ["deal.btrbt_work_schedule_2_details"])],
    C18: skip("open (O-14): no CR field"),
    C19: [meta(126209, d.finalized_client_service_hours_post_assessment, ["deal.finalized_client_service_hours_post_assessment"])],
    C20: [meta(134331, sum, ["deal.hours_bt_work_schedule_1", "deal.bt_rbt_2_work_schedule"], "hours")],
    C21: skip("open (O-18)"),
    C22: [meta(132431, track === "Prior Authorization Required" ? trimmed(d.n97153_approved_assessment_hours_auth_req) : track === "No Prior Authorization Required" ? trimmed(d.ia_hours_from_the_ia) : "",
      ["deal.initial_auth_tracks", "deal.n97153_approved_assessment_hours_auth_req", "deal.ia_hours_from_the_ia"])],
    C23: [meta(134672, join([metaDate(d.ongoing_auth_period_start_date), metaDate(d.ongoing_autrh_period_end_date)], " - "), ["deal.ongoing_auth_period_start_date", "deal.ongoing_autrh_period_end_date"])],
    C24: [meta(137697, serviceAddress, ["deal.specific_home_location", "guardianContact.location", "deal.stateregion",
      ...(location === "Other Location" ? ["deal.service__street_address", "deal.service__apt", "deal.service__city", "deal.service__stateregion_2", "deal.service__postal_code"]
        : ["deal.street_address", "deal.home_apt", "deal.location_city", "deal.postal_code"])])],
    C25: [meta(138091, otherAddress, ["deal.specific_home_location", "deal.service_address__other"])],
    C26: [meta(126214, allergies, ["deal.allergies", "deal.allergies__yes__explain"])],
    C27: [meta(126207, d.maladaptive_behaviors__parentguardian, ["deal.maladaptive_behaviors__parentguardian"]), meta(132303, d.does_your_child_have_any_other_comorbid_diagnoses_, ["deal.does_your_child_have_any_other_comorbid_diagnoses_"])],
    C28: [meta(133826, severity, ["deal.severity_level_clinical"]), meta(138378, d.important_information, ["deal.important_information"])],
    C29: [meta(126210, optionOrOther(d.insurance_primary, d.insurance_1__other__summary), ["deal.insurance_primary", "deal.insurance_1__other__summary"]), meta(131316, d.insurance_id_1, ["deal.insurance_id_1"])],
    C30: [meta(144600, isBlank(d.insurance_2) ? "" : optionOrOther(d.insurance_2, d.insurance_2__other__summary), ["deal.insurance_2", "deal.insurance_2__other__summary"]), meta(144601, d.insurance_id_2, ["deal.insurance_id_2"])],
    C31: [meta(131151, physician, ["deal.n1_what_type_of_insurance", "deal.physician_name", "deal.npi_number", "deal.physician_name__commercial", "deal.npi_number__commercial"])],
    C32: [meta(141233, medicaidIdWithState(d.referring_provider_medicaid_id, d.referring_provider_medicaid_id_state), ["deal.referring_provider_medicaid_id", "deal.referring_provider_medicaid_id_state"])],
    C33: [meta(144793, diagnosis, ["deal.phi_diagnosis", "deal.diagnosis_other"])],
    C34: [meta(131195, metaDate(d.most_recent_asd_diagnosis_date_1), ["deal.most_recent_asd_diagnosis_date_1"]), meta(138701, metaDate(d.most_recent_asd_diagnosis_date_medicaid), ["deal.most_recent_asd_diagnosis_date_medicaid"])],
    C35: [meta(138090, d.policy_holder_name, ["deal.policy_holder_name"]), meta(137667, metaDate(d.phi__policy_holder_dob), ["deal.phi__policy_holder_dob"])],
    // Ledger F-31: the blank Guardian referral is compared too: on the create the fresh Case holds none (126222 blank);
    // later the Case referral_source may hold an older value, so the row is judged on the Case value read back
    // (--e2e-status saves referral_source / referral_other); without the read it is SKIP (NOT PROVEN).
    C36: referral ? [meta(126222, referralText(referral, referralOther), ["guardianContact.how_did_you_hear_about_us_", "guardianContact.other___hear_about_us_"])]
      : ctx.isCreate ? [meta(126222, "", ["guardianContact.how_did_you_hear_about_us_"])]
      : ctx.hubspotState?.deal?.referral_source !== undefined
        ? [meta(126222, trimmed(ctx.hubspotState.deal.referral_source) ? referralText(trimmed(ctx.hubspotState.deal.referral_source), trimmed(ctx.hubspotState.deal.referral_other)) : "", ["guardianContact.how_did_you_hear_about_us_"])]
        : skip("the Guardian's how_did_you_hear_about_us_ is blank: the Case referral_source may hold an older value: run --e2e-status for this check first (it saves referral_source)"),
    C37: ctx.ids?.deal ? [meta(138702, recordLink(TYPES.deal, ctx.ids.deal), [])] : skip("no HubSpot ID"),
    C38: skip("open (O-19)"),
    CL1: [labelRow(stateLabel ? [stateLabel] : [], [LABELS.client.NY, LABELS.client.CO, LABELS.client.NJ], ["guardianContact.location"])],
    CL2: [labelRow(HOME_LOCATIONS.includes(location) ? [LABELS.client.home] : [], [LABELS.client.home], ["deal.specific_home_location"])],
    // 12/04 (Zeke, later): a blank case_status leaves the main label as the client holds it (kept from before).
    CL3: caseStatus ? [isBlank(caseStatus.value) ? keptLabels([LABELS.client.active, LABELS.client.inactive], ["deal.case_status"])
      : labelRow(mainLabelStatus(d.dealstage, caseStatus.value) === "Warm" ? [LABELS.client.active] : mainLabelStatus(d.dealstage, caseStatus.value) === "Cold" ? [LABELS.client.inactive] : [],
        [LABELS.client.active, LABELS.client.inactive], ["deal.case_status", "deal.dealstage"])]
      : skip(CASE_STATUS_READ_SKIP),
    // Rule 9 (QAA a): on Paused / Discharged / Disqualified / Closed Lost no staffing label whatever case_status and
    // staffing_status hold, so the row needs no read there; elsewhere the label follows the staffing_status read back.
    CL4: isNoStaffingLabelStage(d.dealstage) || staffing
      ? [labelRow(expectedStaffingLabels(d.dealstage, caseStatus?.value, staffing?.value), LABELS.staffingGroup, [])]
      : skip("staffing_status is set by the Stage Detail workflow: run --e2e-status for this check first (it saves the HubSpot value)"),
    CL5: [labelRow([], ctx.handLabels ? LABELS.funding.filter((id) => id !== 1082497) : LABELS.funding, [])],
    CL6: [labelRow([LABELS.client.all], [LABELS.client.all], [])],
    // 12/04: the Case stage labels (Docs CL-06 to CL-24), one group of 15 IDs, from dealstage; while case_status is
    // blank the group is not managed: the labels held stay (the stage is then not a source).
    "BR19 (Case stage labels, Docs CL-06 to CL-24)": caseStatus
      ? [isBlank(caseStatus.value) ? keptLabels(CASE_STAGE_LABEL_GROUP, ["deal.case_status"])
        : labelRow(expectedStageLabels(d.dealstage, caseStatus.value), CASE_STAGE_LABEL_GROUP, ["deal.dealstage", "deal.case_status"])]
      : skip(CASE_STATUS_READ_SKIP)
  };
  rows.C16 = [rows.C11[0], rows.C14[0]];
  if (ctx.handLabels) {
    rows["CLB-104 (hand-added Aetna NY kept)"] = [labelRow([1082497], [1082497], [])];
    rows["BR19 (hand-added School kept)"] = [labelRow([1052688], [1052688], [])];
  }
  return rows;
}

const employeeStateCodes = (location) => [...new Set(String(location ?? "").split(";").map(stateCodeOf).filter(Boolean))];
function credentialLabelIds(credentials) {
  const ids = Object.entries(credentials || {}).flatMap(([property, list]) => (list || []).map((o) => CREDENTIAL_LABELS[property]?.[o]));
  return [...new Set(ids.filter(Boolean))];
}

// Record first (Zeke 2026-11-25): with no script-made employee Contact the plan holds no value for the fields the
// record takes by property sync from the workflow-made Contact (legacy rounds keep their Contact rows).
const CONTACT_SYNCED_SKIP = "record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand";
function bcbaRows(state, ctx) {
  const b = state.bcba;
  const c = state.bcbaContact;
  const codes = employeeStateCodes(b.location);
  const assign = String(b.assign_states ?? "").split(";").map(trimmed);
  const credentialIds = ctx.credentialOptions ? credentialLabelIds(ctx.credentialOptions) : null;
  // 12/04 (rule 4): no placeholder; a blank date on a create is an error before the create (DOB-B).
  const dob = textDateToIso(b.date_of_birth) ?? "";
  return {
    B1: screen("contact form Admin: CR screen"),
    B2: [core("externalSystemId", ctx.externalId, [])],
    B3: [core("firstName", b.first_name, ["bcba.first_name"]), core("lastName", b.last_name, ["bcba.last_name"])],
    // 12/02 Zeke (Q-058): B4 reads the BCBA `ucaba_email_address`, no longer `email`.
    // Zeke 12/19 (INA-B4): CentralReach's employee PUT cannot change the primary email, so after the create CentralReach
    // keeps the create value whatever HubSpot holds (U1's '_u1' address included): ctx.createEmails (rowsAtStep).
    B4: [ctx.createEmails ? core("primaryEmail", ctx.createEmails.bcba, [], "ci") : core("primaryEmail", b.ucaba_email_address, ["bcba.ucaba_email_address"], "ci")],
    B5: [core("dateOfBirth", dob, ["bcba.date_of_birth"], "date")],
    B6: [core("gender", genderWord(b.gender_new), ["bcba.gender_new"], "gender")],
    B7: c && B7_CONTACT_PROPERTIES.every((p) => c[p] !== undefined) ? [core("addressLine1", c.address, ["bcbaContact.address"]), core("addressLine2", c.apartment, ["bcbaContact.apartment"]), core("city", c.city, ["bcbaContact.city"]),
      core("stateProvince", stateCodeOf(c.state_dropdown) ?? "", ["bcbaContact.state_dropdown"], "state"), core("zipPostalCode", c.zip, ["bcbaContact.zip"]),
      core("phoneCell", phoneDigits(c.phone), ["bcbaContact.phone"], "digits")]
      // B3 (12/16): before any Contact leg PhoneCell is the BCBA's create phone_number (copied to the Contact by the
      // workflow, back as employee_phone); the address parts stay by hand.
      : !isBlank(b[BCBA_CREATE_PHONE]) ? [core("phoneCell", phoneDigits(b[BCBA_CREATE_PHONE]), [`bcba.${BCBA_CREATE_PHONE}`], "digits")] : skip(CONTACT_SYNCED_SKIP),
    B8: [meta(126216, b.medicaid_id__ny, ["bcba.medicaid_id__ny"]), meta(138112, b.medicaid_id__nj, ["bcba.medicaid_id__nj"]), meta(138113, b.medicaid_id__co, ["bcba.medicaid_id__co"])],
    B9: [meta(138069, b.personal_email, ["bcba.personal_email"], "ci")],
    B10: [labelRow(trimmed(b.work_status) === "Salaried" ? [LABELS.salaried] : [], [LABELS.salaried], ["bcba.work_status"])],
    // 12/04: the Workday ID goes to 148668 when filled; a blank one is never sent (CR keeps what it holds).
    "B2 (Workday ID 148668)": [meta(148668, trimmed(b.workday_id), ["bcba.workday_id"])],
    B11: coordinatorRows(ctx.roundFile, b.hubspot_owner_id, "bcba", 140495),
    B12: ctx.ids?.bcba ? [meta(138703, recordLink(TYPES.bcba, ctx.ids.bcba), [])] : skip("no HubSpot ID"),
    // Coverage fix 12/11 (must-fix 11; D-2026-12-04-39): the other three "Credentialed with" fields are never sent either:
    // blank on a CentralReach employee the integration created (nothing else writes them).
    B13: [meta(134444, "", []), meta(134445, "", []), meta(134446, "", []), meta(134466, "", [])],
    BL1: [labelRow([LABELS.employee.bcba], [LABELS.employee.bcba], [])],
    BL2: [labelRow(codes.map((s) => LABELS.employee[s]), [LABELS.employee.NY, LABELS.employee.CO, LABELS.employee.NJ], ["bcba.location"])],
    BL4: [labelRow([assign.includes("Assign CO") && LABELS.bcbaColorado, assign.includes("Assign NJ") && LABELS.bcbaLbaNj,
      trimmed(b.lba_licensure__ny) === "Yes" && LABELS.bcbaLbaNy, trimmed(b.lba_licensure__ny) === "Grad Permit" && LABELS.gradStudentLbaNy].filter(Boolean),
    [LABELS.bcbaColorado, LABELS.bcbaLbaNj, LABELS.bcbaLbaNy, LABELS.gradStudentLbaNy], ["bcba.assign_states", "bcba.lba_licensure__ny"])],
    BL5: credentialIds ? [labelRow(credentialIds.includes(LABELS.nyMedicaid) ? [LABELS.nyMedicaid] : [], [LABELS.nyMedicaid], [])] : skip("credential options unknown (no credentialOptions read back)"),
    BL6: credentialIds ? [labelRow(credentialIds.filter((id) => LABELS.credentialGroup.includes(id)), LABELS.credentialGroup, [])] : skip("credential options unknown (no credentialOptions read back)"),
    BL7: [labelRow(trimmed(b.cr_billing_hold_label) === "Yes" ? [LABELS.billingHold] : [], [LABELS.billingHold], ["bcba.cr_billing_hold_label"])],
    // 12/02 Zeke (Q-052): the BT/RBT header 1131825 is in the group so a BCBA holding it FAILs.
    BL8: [labelRow([LABELS.employee.all, LABELS.employee.clinical], [LABELS.employee.all, LABELS.employee.clinical, LABELS.employee.btRbt], [])],
    "BL8 (no staffing label)": [labelRow([], [1156742, 1156743, 1156746, 1156747], [])]
  };
}

function btRows(key) {
  return (state, ctx) => {
    const t = state[key];
    const c = state[`${key}Contact`];
    const codes = employeeStateCodes(t.location);
    const type = trimmed(t.bt_rbt_type).toUpperCase();
    const roles = LABELS.role[type] ? codes.map((s) => LABELS.role[type][s]) : [];
    const allRoles = [...Object.values(LABELS.role.BT), ...Object.values(LABELS.role.RBT)];
    const workAddress = join([join([t.street_address__work_, t.apartment__work, t.city__work_], ", "), join([t.state__work_, t.postal_code__work_], " ")], ", ");
    // 12/04 (rule 4): the date on the record (switch off) or the one --e2e-contact-dob wrote on its Contact; no placeholder.
    // PHASE C: an E2E Contact (MC-T) holds only the pushed fields: each row group uses it only when it holds them.
    const cDob = c?.date_of_birth !== undefined;
    const cGender = c?.[BT_GENDER_SOURCE] !== undefined; // 12/16 (T2): the BT/RBT gender syncs from gender_employee
    const cMail = Boolean(c) && ["address", "city", "state_dropdown", "zip", "phone"].every((p) => c[p] !== undefined);
    const dob = cDob ? textDateToIso(c.date_of_birth) ?? "" : textDateToIso(t.date_of_birth ?? state.employeeContactDob?.[key]) ?? "";
    const src = (p) => `${key}.${p}`;
    const csrc = (p) => `${key}Contact.${p}`;
    const count = ctx.hubspotState?.[key]?.active_cases_count ?? (ctx.isCreate ? ctx.roundFile?.report?.[key]?.activeCasesCount : undefined);
    return {
      T1: screen("contact form: CR screen"),
      T2: [core("externalSystemId", ctx.externalId, []), core("firstName", t.first_name, [src("first_name")]), core("lastName", t.last_name, [src("last_name")]),
        // Zeke 12/19 (INA-B4): the create value is kept in CentralReach (see B4).
        ctx.createEmails ? core("primaryEmail", ctx.createEmails[key], [], "ci") : core("primaryEmail", t.email, [src("email")], "ci"), core("dateOfBirth", dob, [cDob ? csrc("date_of_birth") : t.date_of_birth !== undefined ? src("date_of_birth") : `employeeContactDob.${key}`], "date")],
      "T2 (Workday ID 148668)": [meta(148668, trimmed(t.workday_id), [src("workday_id")])],
      T3: cGender ? [core("gender", genderWord(c[BT_GENDER_SOURCE]), [csrc(BT_GENDER_SOURCE)], "gender")] : skip(CONTACT_SYNCED_SKIP),
      T4: cMail ? [core("addressLine1", c.address, [csrc("address")]), core("city", c.city, [csrc("city")]),
        core("stateProvince", stateCodeOf(c.state_dropdown) ?? "", [csrc("state_dropdown")], "state"),
        core("zipPostalCode", c.zip, [csrc("zip")]), core("phoneCell", phoneDigits(c.phone), [csrc("phone")], "digits")] : skip(CONTACT_SYNCED_SKIP),
      T5: [core("addressLine2", t.home_apt, [src("home_apt")])],
      T6: [meta(133819, workAddress, ["street_address__work_", "apartment__work", "city__work_", "state__work_", "postal_code__work_"].map(src))],
      T7: count !== undefined && count !== null ? [meta(147882, String(count), [])]
        : skip("active_cases_count is set by the Active Cases Sync workflow (G0-14): run --e2e-status for this check first"),
      T8: ctx.ids?.[key] ? [meta(138703, recordLink(TYPES.bt, ctx.ids[key]), [])] : skip("no HubSpot ID"),
      // Ledger R24 (BT/RBT tab R8 11/26 "Leave it out for Phase I"): Personal Email 138069 is never sent for a BT/RBT, so a
      // CentralReach employee the run created holds none (an assertion like B11-5).
      T9: [meta(138069, "", [])],
      "B11-5 (no 140495 on a BT/RBT)": [meta(140495, "", [], "coordinator")],
      TL1: [labelRow(codes.map((s) => LABELS.employee[s]), [LABELS.employee.NY, LABELS.employee.CO, LABELS.employee.NJ], [src("location")])],
      TL3: [labelRow(roles, LABELS.role[type] ? allRoles : [], [src("location"), src("bt_rbt_type")])],
      // 12/02 Zeke (Q-052): header label 1131825 on every BT/RBT.
      TL4: [labelRow([LABELS.employee.all, LABELS.employee.btRbt, LABELS.employee.clinical], [LABELS.employee.all, LABELS.employee.btRbt, LABELS.employee.clinical], [])],
      "TL4 (no staffing label)": [labelRow([], [1156742, 1156743, 1156746, 1156747], [])]
    };
  };
}

// The External System ID CR holds at a step (12/04 rule 2): the HubSpot record ID from the create on, at every
// step; it is never changed (the Workday ID goes to 148668). The signature is kept for check-cr-record.mjs.
export function externalIdOf(setId, record, hubspotId, step = "create") {
  setById(setId);
  resolveStep(setId, step);
  return hubspotId;
}

// Fields a blank on an update keeps in CR (B21, U2-1, U2-3, U2-3b, U2-4, U2-5, NJ-9, NJ-19).
const KEPT_ON_BLANK = Object.freeze({
  deal: ["FirstName", "LastName", "DateOfBirth", "Gender", "PrimaryEmail", "GuardianFirstName", "GuardianLastName",
    "AddressLine1", "AddressLine2", "City", "StateProvince", "ZipPostalCode", "PhoneCell"],
  // 138069: 11/26 Zeke, built 12/02: a blank BCBA personal_email keeps Meta 138069 (U2-7a, B9).
  // 148668: 12/04, a blank workday_id is never sent: CR keeps the Workday ID it holds (U-25, U-37).
  bcba: ["primaryEmail", "dateOfBirth", 138069, 148668],
  bt1: ["primaryEmail", "dateOfBirth", 148668],
  bt2: ["primaryEmail", "dateOfBirth", 148668]
});
// A core row by its field name, a Meta row by its field ID (11/26 Zeke: 138069 kept on blank).
const keptKey = (row) => (row?.type === "core" ? row.field : row?.type === "meta" ? row.fieldId : undefined);
const ROW_BUILDERS = { deal: caseRows, bcba: bcbaRows, bt1: btRows("bt1"), bt2: btRows("bt2") };

function rowsAtStep(setId, record, step, ctx) {
  const at = stateAt(setId, step, { resolved: ctx.resolved });
  const ids = ctx.ids ?? ctx.roundFile?.ids ?? {};
  // Zeke 12/19 (INA-B4): after the create, the employee primary email CentralReach holds is the create value (its PUT
  // cannot change it). The create step itself compares the HubSpot value it sent.
  const created = createValues(setId);
  const isCreate = at.step === "create";
  const afterU1 = !isCreate && RUN_ORDER.indexOf(at.step) >= RUN_ORDER.indexOf("E4-U1W");
  const fullCtx = {
    ...ctx, ids, isCreate,
    createEmails: isCreate ? null : { bcba: created.bcba?.ucaba_email_address, bt1: created.bt1?.email, bt2: created.bt2?.email },
    externalId: externalIdOf(setId, record, ids[record], at.step),
    credentialOptions: afterU1 && W_SETS.includes(setId) ? at.state.credentials : ctx.roundFile?.credentialOptions ?? null,
    handLabels: setId === "NYW" && !isCreate && RUN_ORDER.indexOf(at.step) >= RUN_ORDER.indexOf("E4-META")
  };
  return { rows: ROW_BUILDERS[record](at.state, fullCtx), at };
}

// The expectation rows for one set record after `step`: { rowId: [row] | skip }.
// ctx: { roundFile, ids, resolved, applied, hubspotState }.
export function expected(setId, record, step, ctx = {}) {
  if (!ROW_BUILDERS[record]) throw new Error(`expected(): record is deal, bcba, bt1 or bt2 (got ${record}).`);
  if (!pushedRecords(setId).includes(record)) throw new Error(`${setId}/${record} is not pushed to CentralReach.`);
  const target = resolveStep(setId, step);
  const { rows, at } = rowsAtStep(setId, record, target, ctx);
  if (target !== "create") {
    const kept = {};
    const before = ["create", ...RUN_ORDER.slice(0, RUN_ORDER.indexOf(target)).filter((p) => flatEdits(p).some((e) => e.set === setId))];
    for (const s of before) {
      for (const row of Object.values(rowsAtStep(setId, record, s, ctx).rows).flat()) {
        if (keptKey(row) !== undefined && KEPT_ON_BLANK[record].includes(keptKey(row)) && !isBlank(row.want)) kept[keptKey(row)] = row.want;
      }
    }
    for (const row of Object.values(rows).flat()) {
      if (keptKey(row) !== undefined && KEPT_ON_BLANK[record].includes(keptKey(row)) && isBlank(row.want) && kept[keptKey(row)]) row.want = kept[keptKey(row)];
    }
  }
  // Blank case_status (12/04): the main label and the stage labels stay as the last step that managed them left them.
  // The read (hubspotState) is today's value, so the earlier steps use the model (G0-15 "onStageMove": the stage rule
  // plus the script writes after the last move), never today's read.
  const historyCtx = { ...ctx, historyModel: true, hubspotState: { ...ctx.hubspotState, deal: { ...ctx.hubspotState?.deal, case_status: undefined } } };
  for (const [id, list] of Object.entries(rows)) {
    if (!Array.isArray(list) || !list[0]?.keepFromBefore) continue;
    const steps = ["create", ...(target === "create" ? [] : RUN_ORDER.slice(0, RUN_ORDER.indexOf(target)).filter((p) => flatEdits(p).some((e) => e.set === setId)))];
    let held = [];
    for (const st of steps) {
      const earlier = rowsAtStep(setId, record, st, historyCtx).rows[id];
      const row = Array.isArray(earlier) ? earlier[0] : earlier;
      if (row?.type === "labels" && !row.keepFromBefore) held = row.want;
      else if (row?.type !== "labels") held = null; // that step's labels are unknown (a value resolved at push time)
    }
    rows[id] = held === null ? [skip(`labels held unchanged (case_status blank), but an earlier step's labels are unknown; compare with the last read by hand`)]
      : [{ ...list[0], want: [...held] }];
  }
  // PHASE B: every Active / Inactive verdict is the CentralReach GET `isActive` (never a log code; BCBA / BT/RBT rows).
  if (record !== "deal") rows[`${record === "bcba" ? "B4" : "T2"} isActive (${ACTIVE_ROW[record]})`] = [isActiveRowAt(setId, record, target)];
  // PHASE B (workbook review W-034 / W-036 corrected): CAT-NONE at every scripted label read.
  rows[`${record === "deal" ? "C11" : record === "bcba" ? "B4" : "T2"} CAT-NONE`] = [catNoneRow(setId, record, target)];
  const later = laterChanges(setId, target, ctx.applied ?? []);
  for (const [id, list] of Object.entries(rows)) {
    if (!Array.isArray(list)) continue;
    rows[id] = list.map((row) => {
      const src = row.src || [];
      const unknownSrc = src.find((s) => at.unknown.has(s));
      if (unknownSrc) return skip(`${unknownSrc}: ${at.unknown.get(unknownSrc)}; compare by hand`);
      const laterSrc = src.find((s) => later.has(s));
      if (laterSrc) return skip(`changed again by ${later.get(laterSrc)} (${laterSrc}); not this step's value`);
      return row;
    });
  }
  return rows;
}

// ---- PHASE B: CentralReach `isActive` per set employee (rows INA-B0, INA-T0 / T1 / T3a-c, INA-X1, M05, R89, INS-*) ----
// The value after each push (RUN_ORDER), from the create on. "chain" = W-CHAIN-B (BCBA review): after a W-set Case
// Cold write the linked BCBA is recorded, not judged. check-cr-record.mjs reads a `core` row with findField (no edit there).
export const ACTIVE_ROW = Object.freeze({ bcba: "INA-B0 / W-CHAIN-B / INS-B1", bt1: "INA-T1 / M05 / INA-T3 / W-CHAIN-T", bt2: "INA-T0 / W-CHAIN-T" });
export const ACTIVE_TIMELINE = Object.freeze({
  // FINAL M9 (W-CHAIN-T, the BT/RBT twin of W-CHAIN-B): a set BT/RBT linked to a Case written Cold is recorded from then on.
  NYW: { bcba: [["create", true], ["E7-RULES-d", "chain"]], bt1: [["create", false], ["E4-ACT", true], ["E7-RULES-d", "chain"]], bt2: [["create", true], ["E7-RULES-d", "chain"]] },
  // FIX PASS M5 (matrix W-CHAIN-B): CO-W at E4.4 LB13-COLD, NJ-W at E4.4 U-17, NY-W at E7.1 d LV-40.
  // REBIND (rulings 1 to 3): COW-T and NJW-T2 stay Inactive placeholders all run; U-28 runs on PH-NY-B (the CO-W BCBA keeps its chain).
  COW: { bcba: [["create", true], ["E4-LB13", "chain"]],
    bt1: [["create", false]], bt2: [["create", true], ["E4-LB13", "chain"]] },
  // Zeke 12/18: NJW-T, an Inactive placeholder, is activated by the INS-X1 start date (push E13-SIG part 2) although the
  // signal is on (the signal never holds a BT/RBT Inactive), and stays Active at INS-X2 (E13-INSX2).
  NJW: { bcba: [["create", true], ["E4-U1W", "chain"]], bt1: [["create", false], ["E13-SIG", true]], bt2: [["create", false]] },
  NJB: { bcba: [["create", true]], bt1: [["create", false]], bt2: [["create", false]] }
});
const W_CHAIN_SKIP = "W-CHAIN-B (BCBA review): a W-set Case was written Cold before this step; the linked BCBA's isActive is recorded, not judged";
const W_CHAIN_T_SKIP = "W-CHAIN-T (final re-review M9): a W-set Case was written Cold before this step; the linked BT/RBT's isActive is recorded, not judged";
export function activeAt(setId, record, target) {
  const order = (step) => (step === "create" ? -1 : RUN_ORDER.indexOf(step));
  let value = null;
  for (const [step, want] of ACTIVE_TIMELINE[setId]?.[record] ?? []) if (order(step) <= order(target)) value = want;
  return value;
}
export const isActiveRow = (want, src = []) => ({ type: "core", field: "isActive", want: String(want), kind: "ci", src });
// Zeke 12/18 replaces B6 (12/17, re-hire re-activates; never built): "For now never deactivate the bt's/rbt's"; BCBA
// re-hire "leave until Sara confirms". So no re-hire read is pending a code change: the BCBA reads (INS-B2, INS-X2,
// R-HIRE part 2) expect isActive false, the BT/RBT reads (INS-T2, INS-X2 (BT/RBT)) true, and each is judged PASS / FAIL.
// FIX PASS M5: Active-expecting legs. The pre-read file (sandbox-rounds) and why an isActive row is NOT PROVEN instead of
// judged (pure). entry: the saved pre-read of this record; hubspotInactive: the HubSpot `inactive` --e2e-status saved.
// always: this check is one of the leg's own checks (a pass there proves nothing either).
export const PREREAD_FILE = "e2e-preread.json";
export const isInactiveValue = (v) => /^inactive$/i.test(String(v ?? "").trim());
// object: the record's object ("bcba", "bt", "deal"). Zeke 12/18: the signal never sets a BT/RBT Inactive, so HubSpot
// `inactive` = Inactive is no set-up change for a BT/RBT's isActive (it is judged); for a BCBA it still is.
export function activeDowngrade({ entry, hubspotInactive, checkId, object = null }) {
  if (entry) return { always: (entry.legChecks ?? []).includes(checkId), reason: `NOT PROVEN (set-up changed): the ${entry.source} pre-read before ${entry.row} showed ${entry.found ?? "Inactive"}` };
  if (object !== "bt" && isInactiveValue(hubspotInactive)) return { always: false, reason: "NOT PROVEN (set-up changed): HubSpot `inactive` = Inactive (--e2e-status)" };
  return null;
}
// The verdict of one isActive row under a downgrade (pure): "PASS" / "FAIL" when judged, "NOT PROVEN" otherwise.
export function activeVerdict(pass, want, downgrade) {
  if (!downgrade) return pass ? "PASS" : "FAIL";
  if (downgrade.always) return "NOT PROVEN";
  return !pass && String(want) === "true" ? "NOT PROVEN" : pass ? "PASS" : "FAIL";
}
// FIX PASS M2 / M3 (LOOP-B, LOOP-C): null until three hs_lastmodifieddate reads are saved (right after the first writing
// run, minute 15, minute 30); then whether the minute-15 and minute-30 values are equal (and not blank).
// REBIND N2: the verdict uses the saved times: the minute-15 read is the first read at least 15 minutes after read 1,
// the minute-30 read the first one at least 30 minutes after it (a later, different read). Reads taken too early are
// kept but never judged; null = no verdict yet (read again at loopReadsDue).
export const LOOP_READ_MINUTES = Object.freeze([15, 30]);
function loopTimedReads(reads) {
  const list = (Array.isArray(reads) ? reads : []).filter((r) => Number.isFinite(Date.parse(r?.at ?? "")));
  if (!list.length) return { first: null };
  const t0 = Date.parse(list[0].at);
  const after = (min, not) => list.find((r) => r !== not && Date.parse(r.at) - t0 >= min * 60000) ?? null;
  const r15 = after(LOOP_READ_MINUTES[0]);
  return { first: list[0], r15, r30: r15 ? after(LOOP_READ_MINUTES[1], r15) : null };
}
export function loopReadsVerdict(reads) {
  const { r15, r30 } = loopTimedReads(reads);
  if (!r15 || !r30) return null;
  return r15.value !== "" && r15.value === r30.value;
}
export function loopReadsDue(reads) {
  const { first, r15 } = loopTimedReads(reads);
  if (!first) return null;
  return new Date(Date.parse(first.at) + (r15 ? LOOP_READ_MINUTES[1] : LOOP_READ_MINUTES[0]) * 60000).toISOString();
}
// 12/15 (orchestrator C; Zeke "Leave centralreach_updates_only"): the promote tick. The sandbox promote flows (PROMOTE_WORKFLOWS:
// Case 1935391552, BCBA 1935383679, BT/RBT 1935391616) tick centralreach_updates_only after the integration writes the
// CentralReach ID; every update leg depends on it. The first --e2e-status that reads a record's CR ID judges the tick (its
// own counted GET already holds centralreach_updates_only): PROMOTE-TICK-<row> PASS when true; FAIL (a workflow problem at
// that step) when still not true PROMOTE_TICK_WAIT_MINUTES after the CR ID was first written; no verdict before then.
// After a FAIL, every later leg and check on that record is NOT PROVEN (set-up changed), not FAIL; a later true read
// records it LATE and lets the next legs run. The script never writes the tick (GATE_BOXES).
export const PROMOTE_TICK_FILE = "e2e-promote-tick.json";
export const PROMOTE_TICK_WAIT_MINUTES = 15;
export const promoteTickName = (row) => `PROMOTE-TICK-${row}`;
export function promoteTickVerdict({ updatesBox, crIdAt, now = Date.now() }) {
  if (String(updatesBox ?? "").trim() === "true") return "PASS";
  const t = Date.parse(crIdAt ?? "");
  if (!Number.isFinite(t)) return "WAIT";
  return now - t >= PROMOTE_TICK_WAIT_MINUTES * 60000 ? "FAIL" : "WAIT";
}
// The saved verdict blocks this record's later legs and checks (pure): null = not blocked. checkId: the check being judged
// (the check that recorded the FAIL itself is judged as usual); null for a push leg.
export function promoteSetUpBlock(entry, checkId = null) {
  if (!entry || entry.verdict !== "FAIL" || (checkId && entry.check === checkId)) return null;
  return `NOT PROVEN (set-up changed): ${entry.name} FAIL at ${entry.check} (promote workflow ${entry.workflow ?? "-"} did not tick ${UPDATES_BOX}); ` +
    "this record's update legs and checks are not judged";
}
// One --e2e-status read of a record (pure): the PROMOTE-TICK line to print and the entry to save (null = save nothing).
// Judged at the first check that reads the record's CR ID writeback (no CR ID: nothing yet); WAIT re-judges at the next
// read; a judged PASS (or LATE) is not judged again. updatesBox / crId: the counted status GET's values; crIdAt: the
// first non-blank CR ID in its history.
export function promoteTickRead({ saved, row, object, checkId, updatesBox, crId, crIdAt, now = Date.now() }) {
  if (!String(crId ?? "").trim() || saved?.verdict === "PASS" || saved?.verdict === "LATE") return null;
  const name = promoteTickName(row);
  const workflow = PROMOTE_WORKFLOWS[object];
  const verdict = promoteTickVerdict({ updatesBox, crIdAt, now });
  if (saved?.verdict === "FAIL") {
    return verdict === "PASS" ? { status: "NOTE", entry: { ...saved, verdict: "LATE", lateAt: checkId },
      text: `${name}: ${UPDATES_BOX} true at ${checkId}, after the FAIL at ${saved.check} (LATE, recorded): the next legs on this record run` } : null;
  }
  if (verdict === "WAIT") {
    const t = Date.parse(crIdAt ?? "");
    return { status: Number.isFinite(t) ? "WAIT" : "NOT PROVEN", entry: null,
      text: Number.isFinite(t) ? `${name}: ${UPDATES_BOX} not true yet; CR ID first written ${crIdAt}; read ${checkId} again after ` +
        `${new Date(t + PROMOTE_TICK_WAIT_MINUTES * 60000).toISOString()} (not judged yet)`
        : `${name}: ${UPDATES_BOX} not true and the CR ID writeback time is unreadable (no history): not judged` };
  }
  const entry = { name, check: checkId, verdict, workflow, at: new Date(now).toISOString() };
  return verdict === "PASS"
    ? { status: "PASS", entry, text: `${name}: ${UPDATES_BOX} true (promote workflow ${workflow}; read at ${checkId}, the first check that reads the CR ID)` }
    : { status: "FAIL", entry, text: `${name}: ${UPDATES_BOX} not true ${PROMOTE_TICK_WAIT_MINUTES} min after the CR ID writeback (${crIdAt}): ` +
      `workflow problem at ${checkId} (promote workflow ${workflow}); later update legs and checks on this record are NOT PROVEN (set-up changed); the script never writes the tick` };
}
// REBIND M8: the CentralReach pre-read must be run, visibly, before each pre-read leg. check-cr-record logs every pre-read
// (row -> { at, verdict }); create-test-records refuses the leg without an entry newer than the last push write before
// the part (pure). "NOT PROVEN" in the log: the leg is not written (set-up changed).
export const PREREAD_LOG_FILE = "e2e-preread-log.json";
// REBIND N1 (pure): a check with H.caseStatusRead judges no label of the Case whose case_status read back (saved by
// --e2e-status) is not `want`: NOT RUN (recorded). An unsaved read is NOT RUN too (read --e2e-status first).
export function caseStatusGate(check, r, heldRecord) {
  const exp = (check?.hubspot ?? []).find((h) => h.kind === "caseStatusRead" && h.set === r?.set);
  if (!exp || r?.record !== "deal") return null;
  const got = heldRecord?.case_status;
  if (got === exp.want) return null;
  return { row: exp.row, text: `case_status read back ${got === undefined ? "not saved (run --e2e-status first)" : got ? JSON.stringify(got) : "blank"}, not ${exp.want}: NOT RUN (recorded); no label judged` };
}
// REBIND SHOULD-FIX 10 (pure): QF / N-01: a trigger write (send_to_onboarding / send_to_credentialing) on an employee
// must land on the same US/Eastern day as that record's own hs_createdate, also on a continued run. null = fine.
export const SAME_DAY_TRIGGER_PROPERTIES = Object.freeze(["send_to_onboarding", "send_to_credentialing"]);
export function triggerSameDayProblem(props, createdAt, now = Date.now()) {
  const trigger = SAME_DAY_TRIGGER_PROPERTIES.filter((k) => String(props?.[k] ?? "").trim() !== "");
  if (!trigger.length) return null;
  if (!Number.isFinite(Date.parse(createdAt ?? ""))) return `${trigger.join(", ")}: the record's hs_createdate is not readable (same-day rule QF / N-01)`;
  const made = nyDate(createdAt);
  const today = nyDate(now);
  return made === today ? null : `${trigger.join(", ")}: the record was created on ${made} (US/Eastern), not today ${today}: QF / N-01 needs the same day; NOT RUN`;
}
export function lastPushWriteAt(log) {
  return (log?.entries ?? []).map((x) => x.at).filter(Boolean).sort().at(-1) ?? null;
}
export function preReadGate(logEntry, lastWriteAt, row) {
  if (!logEntry?.at) return { refuse: `${row}: no CentralReach pre-read logged (run the pre-read check named in the manual line first)` };
  if (lastWriteAt && logEntry.at < lastWriteAt) return { refuse: `${row}: the CentralReach pre-read (${logEntry.at}) is older than the last push write (${lastWriteAt}): run it again now` };
  if (logEntry.verdict === "NOT PROVEN") return { notProven: `${row}: the CentralReach pre-read showed Inactive (set-up changed)` };
  return {};
}
export const preReadEntry = ({ push, row, source, legChecks, found, at = new Date().toISOString() }) => ({ push, row, source, legChecks: [...(legChecks ?? [])], ...(found ? { found } : {}), at });
function isActiveRowAt(setId, record, target) {
  const want = activeAt(setId, record, target);
  if (want === null) return skip(`isActive: no planned value for ${setId}/${record}`);
  return want === "chain" ? skip(/^bt/.test(record) ? W_CHAIN_T_SKIP : W_CHAIN_SKIP) : isActiveRow(want);
}

// ---- PHASE B: CAT-NONE (workbook review W-034 corrected text; the 56 catalog labels outside the sendable list) ----
export const CAT_NONE_IDS = Object.freeze([
  // Top-level labels
  1052531, 1052541, 1052545, 1052548, 1052612, 1052613, 1052614, 1052615, 1052616, 1108700, 1119435, 1138957, 1156741, 1158184,
  // Funding Source
  1052532, 1052533, 1052534, 1052620, 1082497, 1082498, 1107648, 1124247, 1124248, 1124249, 1132951,
  1052621, 1052622, // Employment Status
  1052547, 1056433, // On-boarding, Job Title
  1052640, 1052641, 1052642, // Departments
  1052654, 1052688, 1052655, // Client Service Type; Service Location School, Clinic
  1052549, // All Employees: Admin
  1129264, 1132641, // Paused sub-labels
  1108702, 1108704, 1108705, 1110810, 1123201, 1123202, 1123203, 1123204, 1123206, 1123208, // Learning Tree
  1119436, 1119438, 1119439, // Case Owner sub-labels
  1158185, 1158186, 1158187, 1158188, 1158189 // Referring Provider (RP-NONE)
]);
export const CAT_NONE_ADMIN = 1052549; // exception (1): set on a BCBA by the CentralReach contact form "Admin"
// Exception (2): the run's FZ-2 set-up writes (E4.1) on records the run created, from that push on.
export const FZ2_LABELS = Object.freeze({
  "E4.1 BL-CLIENT": { set: "NYW", record: "deal", add: [1052688, 1052655, 1082497, 1156747], row: "R7-C6 (HAND-L, R1F-5, CL4 X 97153)" },
  "E4.1 HAND-T": { set: "NYW", record: "bt1", add: [1052655], row: "HAND-T (R84)" },
  "E4.1 BL-ALL": { set: "NYW", record: "bcba", add: "$BL-ALL", row: "BL-ALL (SH-09)" },
  "E8.2 LV-03": { set: "NJW", record: "deal", remove: [1132647], row: "LV-03" }
});
// BL-ALL never touches these (BCBA review: managed / never-sent IDs).
export const BL_ALL_NEVER = Object.freeze([1052612, 1052545, 1052613, 1052541, 1052621, 1157030, 1157031, 1131825]);
const CAT_NONE_TRACE = "a held listed ID is traced before FAIL (CAT-NONE: the integration cannot send it; an ID CentralReach adds itself is recorded as CentralReach's, kept under the 11/24 rule)";
// PHASE C: every allowed ID is a NAMED exception, printed in the row note (Admin; each FZ-2 set-up label with its row).
export function catNoneRow(setId, record, target, gate = GATE) {
  const order = (step) => (step === "create" ? -1 : RUN_ORDER.indexOf(step));
  const afterFz2 = order(target) >= RUN_ORDER.indexOf("E4-FZ2");
  const allowed = new Map(record === "bcba" ? [[CAT_NONE_ADMIN, "Admin (the BCBA contact form)"]] : []);
  for (const w of Object.values(FZ2_LABELS)) {
    if (!afterFz2 || w.set !== setId || w.record !== record || !w.add) continue;
    if (w.add === "$BL-ALL") {
      const id = Number(gate.open?.["BL-ALL"]);
      if (!id) return skip("CAT-NONE: the BL-ALL label ID is not filled (GATE.open[\"BL-ALL\"]); compare by hand, leaving that ID out");
      allowed.set(id, `${w.row}, FZ-2 E4.1`);
    } else w.add.forEach((id) => allowed.set(id, `${w.row}, FZ-2`));
  }
  const exceptions = [...allowed].map(([id, why]) => `${id} (${why})`).join("; ");
  return { ...labelRow([], CAT_NONE_IDS.filter((id) => !allowed.has(id)), ["CAT-NONE"]), note: `${CAT_NONE_TRACE}${exceptions ? `; named exceptions: ${exceptions}` : ""}` };
}

// ---- The push log (sandbox-rounds/e2e-pushes.json), read by both scripts ----
// { entries: [{ push, part, at, edits: [{ idx, row, target, hsId, props, resolved, before, time }] }] }.
// Returns the pushes that ran, the values resolved at push time ("<push>#<idx>.<prop>"), the values held
// before each push first wrote them ("<push>|<target>.<prop>"), and each record's first edit time per push.
export function pushLogContext(log) {
  const applied = [];
  const resolved = {};
  const before = {};
  const editTimes = {};
  for (const entry of log?.entries ?? []) {
    if (!applied.includes(entry.push)) applied.push(entry.push);
    for (const e of entry.edits ?? []) {
      if (e.status === "refused") continue; // 12/16: a write HubSpot refused (refusalUnitOnly) changed nothing
      for (const [prop, value] of Object.entries(e.resolved ?? {})) resolved[`${entry.push}#${e.idx}.${prop}`] = value;
      for (const [prop, value] of Object.entries(e.before ?? {})) before[`${entry.push}|${e.target}.${prop}`] ??= value;
      if (e.hsId) (editTimes[entry.push] ??= {})[e.hsId] ??= e.time;
    }
  }
  return { applied, resolved, before, editTimes };
}

// The create expectations of a legacy round (1, 2, 4; check-cr-record.mjs --round N --step create).
export function expectedLegacy(round, record, ctx = {}) {
  if (!["deal", "bcba", "bt1"].includes(record)) throw new Error(`expectedLegacy(): record is deal, bcba or bt1 (got ${record}).`);
  const v = legacyValues(round);
  const state = { ...v, bcba: { ...v.bcba, email: v.bcbaContact.email }, bt1: { ...v.bt1, email: v.bt1Contact.email } };
  const ids = ctx.ids ?? ctx.roundFile?.ids ?? {};
  return ROW_BUILDERS[record](state, {
    ...ctx, ids, isCreate: true, hubspotState: { deal: { case_status: v.deal.case_status } },
    externalId: ids[record], // 12/04 (rule 2): the HubSpot record ID, whatever workday_id holds
    credentialOptions: ctx.roundFile?.credentialOptions ?? null,
    handLabels: Number(round) === 1
  });
}

// SU-9 (run sheet section 4): the Workday values the steps set, which no CentralReach employee may hold
// before E2. Eight since the ruling: NJ-B's 8146275 is set by no step any more.
// Seven since ruling d: LV-29's 5163947 is no longer set (approved exception). 12/04: the Workday IDs now live in
// CentralReach field 148668; 7354186 and 6512374 are only on the held HELD-WORKDAY-ESID legs, 5284617 was LV-12 (b)
// (removed by the 12/11 pruning; no push writes it now, the SU-9 read of it is kept). Nine since 12/09:
// MANUAL_WORKDAY_VALUES: defined next to WD_UPDATE (PHASE C: push E12-NJWD writes the BT/RBT 1 value).
export const SU9_WORKDAY_VALUES = Object.freeze([...new Set([
  ...SETS.flatMap((s) => Object.values(s.workday)), ...Object.values(MANUAL_WORKDAY_VALUES), "7354186", "6512374", "5284617"
])]);

// ---- Same-day rule (safety review 2 M4): ONE guard before every write, in every writing mode ----
// The client: "we're doing the full end-to-end test today." A run file from an earlier New York day stops
// every write. A later-day continuation is accepted only when the orchestrator's ruling is recorded in
// e2e-run.json as continuedOn: ["YYYY-MM-DD"] with a non-blank continuationRuling.
export const nyDate = (when) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date(when));
export function runDayProblem(runFile, now = Date.now(), { allowMissing = false } = {}) {
  const started = runFile?.startedAt;
  if (!started) return allowMissing ? null : "no e2e-run.json: --e2e-sets --write starts the run; nothing else is written before it";
  const today = nyDate(now);
  const day = nyDate(started);
  if (day === today) return null;
  const continued = Array.isArray(runFile.continuedOn) && runFile.continuedOn.includes(today) && String(runFile.continuationRuling ?? "").trim();
  if (continued) return null;
  return `STOP (same-day rule, review 2 M4): e2e-run.json is from ${day}, not today (${today}) in New York. Fresh records only for today: ` +
    "move the earlier run's sandbox-rounds e2e files aside and start a new run, or record the orchestrator's ruling for a continuation in " +
    `e2e-run.json (continuedOn: ["${today}"], continuationRuling: "<the ruling>"). Nothing is written.`;
}

// ---- SU-9 before any workday_id write (should-fix S3; ruling d) ----
// check-cr-record.mjs --e2e-workday-check saves { at, pass, values, held } to SU9_FILE in sandbox-rounds.
export const SU9_FILE = "e2e-su9.json";
export function workdayWriteProblems(props, su9, now = Date.now()) {
  if (!props || !Object.hasOwn(props, "workday_id")) return [];
  if (!su9?.at || nyDate(su9.at) !== nyDate(now)) return ["workday_id write refused (S3): no SU-9 PASS recorded today; run `node scripts/sandbox/check-cr-record.mjs --e2e-workday-check` first"];
  if (su9.pass !== true) {
    return [`workday_id write refused (S3, ruling d): SU-9 found ${Object.keys(su9.held ?? {}).join(", ") || "a test Workday ID"} already held in CentralReach. ` +
      'The client: "Just start a new test if there are any duplicate Workday IDs." Choose a new value (7 digits starting 1 or 2) for each held one in scripts/sandbox/e2e-plan.mjs, then rerun SU-9.'];
  }
  const v = props.workday_id;
  if (typeof v === "string" && /^\d{7}$/.test(v) && !(su9.values ?? []).includes(v)) return [`workday_id ${v} was not in today's SU-9 check: rerun --e2e-workday-check`];
  return [];
}

// ---- Read-back before a source-driven push (review 2 M5) ----
// pre: { property, want: "set" | "blank" }. The value must be as wanted AND its latest history entry must come
// from a workflow, not from this script's own source (learned from a property the script wrote itself).
// want "equals" (12/04, the deactivated owner): the value must equal pre.value or GATE.open[pre.open]; no source check
// (the script wrote it on purpose); this proves HubSpot kept it.
// 12/16 (W1 BL6 diagnosis, sandbox-rounds/w1-bl6-diagnosis-2026-12-16.md): the payor workflow's custom code writes with the
// same private app as this script (INTEGRATION 61797839), so a history source cannot tell the two apart. For a
// WORKFLOW_OWNED property the writer is judged by timing instead (pure; null = a workflow wrote the latest value):
//  1. not a hand edit (CRM_UI); the property is not in the script's create / decoy body; the latest write is later than
//     the record's create (the script's create-body writes share the create timestamp);
//  2. when the script wrote the property on the record in a push (push log), the latest write is later than the script's
//     last push on the record and the property is in none of that push's edits on it. A property the script never wrote
//     on the record needs rule 1 only: a value the workflow set earlier and left unchanged is still the workflow's.
// writes: { createdAt, createBody: [names], scriptEdits: [{ push, time, props: [names] }] (this record's push-log edits) }.
export function workflowWriteProblem(property, history, { createdAt, createBody = [], scriptEdits = [] } = {}) {
  const latest = [...(history ?? [])].sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)))[0];
  if (!latest) return `${property} has no history: the workflow did not set it`;
  if (latest.sourceType === "CRM_UI") return `${property} was last set by a hand edit (CRM_UI ${latest.timestamp}), not by a workflow`;
  if (createBody.includes(property)) return `${property} is in the script's create / decoy body: a workflow write cannot be shown`;
  const at = Date.parse(latest.timestamp);
  if (!Number.isFinite(Date.parse(createdAt ?? "")) || !(at > Date.parse(createdAt))) {
    return `${property} last written ${latest.timestamp}, not after the record's create (${createdAt ?? "unknown"}): not a workflow write`;
  }
  const edits = scriptEdits.filter((e) => Number.isFinite(Date.parse(e.time ?? "")));
  if (!edits.some((e) => (e.props ?? []).includes(property))) return null;
  const last = [...edits].sort((a, b) => Date.parse(b.time) - Date.parse(a.time))[0];
  if (edits.some((e) => e.push === last.push && (e.props ?? []).includes(property))) {
    return `${property} is in the script's last push on the record (${last.push}): a workflow write cannot be shown`;
  }
  return at > Date.parse(last.time) ? null
    : `${property} last written ${latest.timestamp}, before the script's last push on the record (${last.push} at ${last.time}), and the script wrote ${property} on it earlier: not shown to be a workflow write`;
}
// writes (12/16): for a WORKFLOW_OWNED property the caller passes workflowWriteProblem's context, which replaces the
// own-source comparison (same private app; see above). Without it the own-source comparison stays (other properties).
export function preconditionProblems(pre, value, history = [], ownSource = null, gate = GATE, writes = null) {
  if (!pre) return [];
  const v = String(value ?? "").trim();
  if (pre.want === "equals") {
    const expected = String(pre.value ?? gate.open?.[pre.open] ?? "").trim();
    if (!expected) return [`${pre.property}: the expected value is not filled (${pre.open ? `GATE.open["${pre.open}"]` : "value"})`];
    return v === expected ? [] : [`${pre.property} is ${v || "blank"}, not ${expected}: HubSpot did not keep it on the record`];
  }
  const latest = [...(history ?? [])].sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)))[0];
  const src = latest ? `${latest.sourceType ?? "-"} ${latest.sourceId ?? ""}`.trim() : null;
  const problems = [];
  if (pre.want === "set" && !v) problems.push(`${pre.property} is blank: the workflow has not set it yet`);
  if (pre.want === "blank" && v) problems.push(`${pre.property} is ${v === "0" ? "0, not blank (the workflow set 0: this row cannot be produced through the source; STOP and report it)" : "not blank: the workflow has not copied the blank yet"}`);
  if (!latest) problems.push(`${pre.property} has no history: the workflow source cannot be shown`);
  else if (writes) {
    const problem = workflowWriteProblem(pre.property, history, writes);
    if (problem) problems.push(problem);
  } else if (ownSource && src === ownSource) problems.push(`${pre.property} was last set by this script's own source (${src}), not by a workflow`);
  return problems;
}

// ---- Push log intents (should-fix S2) ----
// Every write is logged as an intent BEFORE it is sent and marked done after. An intent never marked done is
// a write whose answer was lost: it may or may not have landed. An Entered intent is never written again; any
// other pending intent refuses the part until the tester resolves it by hand.
export const pendingIntents = (pushId, log) => (log?.entries ?? []).filter((x) => x.push === pushId)
  .flatMap((x) => (x.edits ?? []).filter((e) => e.status === "intent").map((e) => ({ ...e, part: x.part })));

// ---- After an Entered write (should-fix S1) ----
// A FAIL here stops the rest of the part: the next Entered is never written after a run FAIL. 12/15 (Zeke Messages 6, 7):
// the wait for the creates-box tick is removed (centralreach_creates_only is no longer the create gate).
export function enteredStopReason({ run }) {
  if (!run?.ok) return `no integration run seen after the Entered write${run?.detail ? ` (${run.detail})` : ""}`;
  return null;
}

// ---- --cr-id bound to THIS run (safety review 2 M3) ----
// A CentralReach ID is accepted only when e2e-hubspot-state.json (written by --e2e-status) records it as the
// CR ID of one of this run's employee records, read after today's run start; the caller then re-checks by GET
// that the CR employee's External System ID is that record's HubSpot ID (or its Workday ID once swapped).
export function crIdBinding({ crId, runFile, setFiles = {}, handmadeIds = {}, hubspotState = {}, now = Date.now() }) {
  const id = String(crId ?? "");
  if (!/^\d+$/.test(id)) return { problems: ["--cr-id takes a CentralReach employee ID (digits only)"], match: null };
  if (NEVER_TOUCH_CR_IDS.includes(id)) return { problems: [`CR ${id} is a test record from before today: never touched (Zeke 2026-11-25)`], match: null };
  const day = runDayProblem(runFile, now);
  if (day) return { problems: [day], match: null };
  const started = Date.parse(runFile.startedAt);
  const fresh = (st, hsId) => st && String(st.crId ?? "") === id && String(st.hsId ?? "") === String(hsId) && Date.parse(st.readAt) >= started - 60000;
  for (const set of SETS) {
    const file = setFiles[set.id];
    if (file?.set !== set.id) continue;
    for (const record of ["bcba", "bcba2", "bt1", "bt2"]) {
      const hsId = file.ids?.[record];
      if (hsId && fresh(hubspotState[`${set.id}.${record}`], hsId)) {
        // 12/04 (rule 2): CentralReach holds the record ID; no swap to a Workday ID any more.
        return { problems: [], match: { key: `${set.id}.${record}`, hsId: String(hsId), esids: [String(hsId)] } };
      }
    }
  }
  for (const [key, hsId] of Object.entries(handmadeIds)) {
    if (!["bcba", "bt"].includes(HANDMADE[key]?.object)) continue;
    if (fresh(hubspotState[`HM.${key}`], hsId)) return { problems: [], match: { key: `HM.${key}`, hsId: String(hsId), esids: [String(hsId)] } };
  }
  return { problems: [`CR ${id} is not recorded as the CR ID of any employee record of today's run (e2e-hubspot-state.json, written by --e2e-status after the create): refused (review 2 M3)`], match: null };
}

// ---- Script writes to integration-written properties (should-fix S7) ----
// Each is a spec-approved script write; the offline test refuses any other push that writes one.
export const INTEGRATION_WRITTEN = Object.freeze(["integration_last_write", "client_id_number", "employee_id", ...Object.values(LINK_PROPERTY)]);
export const APPROVED_SCRIPT_WRITES = Object.freeze({
  integration_last_write: { pushes: ["E5-BACKUP"], source: "sandbox-test-matrix.md:764 (LV-37: tester sets it one day ahead by script); run sheet E5.3 (e), line 367" },
  client_id_number: { pushes: ["E12-UNLINK", "HELD-WORKDAY-ESID"], source: "E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md:463 (E12-UNLINK); E15-P2 removed (FIX PASS M1)" },
  employee_id: { pushes: ["E12-UNLINK", "HELD-WORKDAY-ESID"], source: "E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md:463 (E12-UNLINK); E15-P2 removed (FIX PASS M1)" },
  ...Object.fromEntries(Object.values(LINK_PROPERTY).map((p) => [p, { pushes: ["E12-UNLINK", "HELD-WORKDAY-ESID"], source: "E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md:463 (E12-UNLINK: the link cleared with the CR ID)" }]))
});
// S7: properties no workflow may own for the script's stage moves; --e2e-preflight FAILs if a read flow sets one.
// 12/16: hs_pipeline too (sent with every BCBA / BT/RBT stage edit, withPipeline).
export const STAGE_PROPERTIES_SCRIPT_WRITES = Object.freeze(["dealstage", "hs_pipeline_stage", "hs_pipeline"]);
