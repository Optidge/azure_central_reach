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
//     workflows. 12/11 Zeke: the code no longer checks any employee trigger; it relies on the workflow-ticked
//     centralreach_creates_only box. The scripts still write the trigger, because the sandbox workflows enrol on it.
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
// stored value "true"; the Case `enter_in_central_reach` multi-checkbox contains Yes (unchanged). The integration
// code does not read the employee trigger (12/11 Zeke); the workflow ticks centralreach_creates_only on it.
export const ENTRY = Object.freeze({ deal: "enter_in_central_reach", bcba: "send_to_onboarding", bt: "send_to_onboarding" });
const ENTRY_YES = "Yes";
export const EMPLOYEE_ENTRY_YES = "true";
// The value that asks for a create, per object: the Case "Yes" (a token of the multi-checkbox), employees "true".
export const entryYesOf = (object) => (object === "deal" ? ENTRY_YES : EMPLOYEE_ENTRY_YES);
// The employee trigger replaced on 12/11. No longer an enrolment trigger (X04-2, which showed it alone creates nothing,
// was removed by the 12/11 pruning: a ticking test).
export const REPLACED_EMPLOYEE_ENTRY = "send_to_credentialing";
// The employees' old create signal. 12/04: no longer read by the integration; the BR12 row sets it to show that it
// does not stop an update (X04-2, which showed it does not create, was removed by the 12/11 pruning).
export const OLD_EMPLOYEE_ENTRY = "entered_in_centralreach";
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
// src/constants/hubspot.mjs:27-32 (CASE_EXCLUDED_STAGE_IDS): a Case there is skipped (C-5, CU-5).
export const EXCLUDED_CASE_STAGES = Object.freeze(["1383894301", "1383894303", "1383894302", "1332962645"]);
export const TEST_MARKER = "Azure Test";

// Sandbox workflows (run sheet G0-5, G0-6, G0-15). CREATES_WORKFLOWS: the "CR creates after cutover" flows that
// tick centralreach_creates_only (12/11: BCBA / BT/RBT on send_to_onboarding = true, with the test list; was
// send_to_credentialing = Yes on 12/04).
export const CREATES_WORKFLOWS = Object.freeze({ deal: "1936103707", bcba: "1936137336", bt: "1936103012" });
// The employee create webhook flows (12/04 state file "Sandbox state"; 12/11: branch 1 moves to send_to_onboarding =
// true, done in HubSpot by Zeke / Danny): branch 1 send_to_credentialing = Yes + test
// list, branch 2 centralreach_creates_only = true; re-enrolment on with no trigger property listed (row REENROL: read on the
// set BCBAs, which carry the trigger in their create body; coverage fix 12/11 removed the extra HM-REENROL-B leg).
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
export const ASSOC = Object.freeze({
  supervising: 247, ia: 223, re: 229, potentialIa: 251, potentialSupervising: 249, primaryBt1: 238, primaryBt2: 240,
  potentialBt1: 242, previousIa: 235, potentialBt2: 218, sub: 217, outgoingSub: 221, outgoingSupervising: 253,
  onLeave: 233, outgoingBt1: 244, outgoingBt2: 236, gradPermit: 227, parentGuardian: 3
});
// The labels the expectation model reads (C11, C12, C13, C14). Any other label on a Case pair makes
// the association-derived rows SKIP (compare by hand with the row's matrix expectation).
const MODELLED_ASSOC = new Set([247, 223, 229, 251, 249, 238, 240, 242, 235, 218]);

// ---- GATE: read by the tester at the gate; null = not read (writes that need it are HELD) ----
export const GATE = Object.freeze({
  // G0-12: per set, the payor-status property values that make the workflow "BCBA Credentialing - Payor
  // Credentialed -> Insurance Labels (NY/NJ/CO)" give CREDENTIAL_PLAN (create) and CREDENTIAL_PLAN_U1 (u1):
  //   { NYW: { create: { <status property>: "<value>", ... }, u1: { ... } }, COW: ..., NJW: ..., NJB: { create } }
  // null: --e2e-sets --write and E4-U1W are refused ("G0-12 not done"). No direct label write, ever.
  // Read 2026-11-25 from flow 1925724481 (custom code: "Credentialed" by value or option label; NY Medicaid's
  // internal value is "Credentialing"; MODE add_only, so u1 removals cannot come from statuses: NYW / COW u1 is {} (no status
  // write; the tester removes the option by hand at E4.4, orchestrator default 12/09, owner may overrule); NJW / NJB u1 stays null (no U1 payor step).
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
  // false: written at create and in U1 as the plan says; null: not read, those writes are HELD.
  // Read 2026-11-25: no enabled Deal flow names case_status in an action's fields; 1925724590 reads it in
  // custom code and writes only board_stage_detail, staffing_status, reassessment_underlying_stage.
  caseStatusSetByWorkflow: false,
  // G0-15 stage IDs. Pre-filled only where the repo holds the ID (cleanup: src/constants/hubspot.mjs:27-32;
  // Resigned: sandbox-test-matrix.md X01-1); the preflight compares them. "none": the pipeline has none.
  stages: {
    // Live read 2026-11-25 and sandbox read 2026-12-04 (32 stages, none named Cold): the pipeline has no Cold stage: "none".
    // The optional U-19 stage move is skipped with a NOTE; U-19 rides U-16, CO-13 and DIS-COLD (E7.1 c, c2).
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
    // 12/04: two IA stages for the stage-label rows (src/mappings/client/caseStageLabels.mjs: production IDs read
    // 2026-12-04, "the sandbox has the same IDs"; --e2e-preflight prints the pipeline to compare).
    initialAssessment: "1213681739", pendingIaAuth: "1348616086"
  },
  // G0-6: promote segments. BCBA 1496 read by Zeke; Case 1495 and BT/RBT 1497 from the live read 2026-11-25.
  promoteSegments: { deal: "1495", bcba: "1496", bt: "1497" },
  // G0-18 (E11-FORCED-LV18 conditional legs): the unreadable value HubSpot can hold, or false (it
  // cannot: the leg is dropped), or null (not read: the push is HELD).
  g018: { caseGender: null, contactGender: null, bcbaGender: null, guardianEmail: null, caseHoursText: null },
  // Values the spec leaves open; null = HELD.
  // E7-OWNER.deactivateOwner: the sandbox user Zeke named (12/04 Message D), resolved to its owner ID by a read
  // (NOTES matrix-inputs-sandbox-2026-12-04.md table 4; active, owns no test record yet). The ID only, never an email.
  open: { "E5-BACKUP.d.phone": "303-555-0231", "E7-OWNER.deactivateOwner": "53599323" }
});
// What each open value is (gateHold prints it).
const OPEN_READS = Object.freeze({
  "E5-BACKUP.d.phone": "the CO-W Guardian phone for GS-1 b (a 303 area code, 555 exchange, not SSN-shaped)",
  "E7-OWNER.deactivateOwner": "a sandbox owner ID Zeke agrees to deactivate (C10 / B11: the name is still sent, 12/04), given at the step"
});
// What each null GATE entry needs: the read, where to read it, and the value's shape. Every HOLD line names
// the one GATE entry to fill; nothing else in the scripts changes when it is filled (task: no code edit
// beyond that constant).
const G018_READS = Object.freeze({
  caseGender: "Case (0-3) phi_gender: an option value HubSpot stores that the integration cannot map (CASE-045)",
  contactGender: "Contact (0-1) gender: an option value HubSpot stores that the integration cannot map (BT-088)",
  bcbaGender: "BCBA (2-72890322) gender_new: an option value HubSpot stores that the integration cannot map (BCBA-098)",
  guardianEmail: "Contact (0-1) email: a value HubSpot stores that is not a valid email (CASE-050)",
  caseHoursText: 'Case (0-3) hours_bt_work_schedule_1: whether HubSpot stores "abc" (a number property refuses it; CASE-112); give that text, or false'
});
export const GATE_READS = Object.freeze({
  payorStatusPlan: { gate: "G0-12", read: 'on the sandbox workflow "BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO)" ' +
    "(--e2e-preflight prints it on the \"G0-12 payor\" line with the properties it reads; the actions are read on the workflow screen): " +
    "for every option of CREDENTIAL_PLAN (create) and CREDENTIAL_PLAN_U1 (u1), the BCBA status property and value that make the workflow add it",
  shape: '{ NYW: { create: { "<status property>": "<value>", ... }, u1: { ... } }, COW: { create, u1 }, NJW: { create, u1 }, NJB: { create } }' },
  caseStatusSetByWorkflow: { gate: "G0-15", read: "whether a sandbox workflow sets Case case_status (--e2e-preflight prints the properties named by " +
    'the "G0-15 stage detail" flow and by Daily Counter Refresh 1925725367; confirm on the workflow screen)',
  shape: "true (a workflow sets it: no script writes it) or false (written at create and by the plan's Warm / Cold edits)" },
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
// pollers are for back ups only." An unlinked BCBA / BT/RBT with the creates box ticked (12/11) is created by the poller or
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
  bcba: Object.freeze({ date_of_birth: false, personal_email: false, send_to_onboarding: false, bcba_in_cr_checklist: false }),
  bt: Object.freeze({ date_of_birth: false, home_apt: false, send_to_onboarding: false, btrbt_in_cr_checklist: false })
});
export const CREATE_FLOW_TRIGGERS = Object.freeze({ deal: ["enter_in_central_reach"], bcba: ["send_to_onboarding"], bt: ["send_to_onboarding"] });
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
  Object.freeze({ name: "EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES", expected: "10", why: "EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES in e2e-plan.mjs (createTimingProblems, E5-BACKUP)" }),
  Object.freeze({ name: "CASE_BACKUP_CREATE_WAIT_MINUTES", expected: "10", why: "CASE_BACKUP_CREATE_WAIT_MINUTES in e2e-plan.mjs (E5-BACKUP)" }),
  Object.freeze({ name: "INTAKE_POLLER_SCHEDULE", expected: "0 */5 * * * *", why: "POLL_CYCLE_MINUTES = 5 (src default is hourly when unset)" })
]);
// 12/02 Zeke, 12/04: how long the WH-503 window stays open after the later clock (the NJ-B Case's stamp, or the NJ-B
// employees' last modification): the longer of the two waits plus one poll cycle. Closed earlier, HubSpot's retried
// webhook creates the record and the backup create is not proven.
export const BACKUP_WINDOW_MINUTES = Math.max(CASE_BACKUP_CREATE_WAIT_MINUTES, EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES) + POLL_CYCLE_MINUTES;
// A KQL `since` in whole hours (the e2e-check.sh offset) covering `minutes`.
const sinceHours = (minutes) => `${Math.ceil(minutes / 60)}h`;

// Spec section 2 table, Revision 3 (10, context), with Zeke's correction of 2026-11-25: "Do not create
// any employees with the Workday IDs." No set employee is created with workday_id; `workday` holds the values
// an UPDATE push sets later (E4-WD). 12/04 (rule 2): the integration sends that value to CentralReach field
// 148668 and never changes the External System ID (the HubSpot record ID). 12/04 (rule 7): the values are 7
// digits starting with 1 or 2 (WORKDAY_ID_FORMAT); U-34 sends an off-format one on purpose.
// Record-first re-run (Zeke 2026-11-25): NYW round 10 and COW round 8 were created Contact-first earlier tonight
// and are never entered; this run creates fresh sets under new rounds in the same state slot (NYW 13, COW 11).
// round-10.json and round-8.json stay untouched for clean-up. NJW 6 and NJB 3 were never created: unchanged.
// stage (12/04, "a dealstage on every test Case"): the GATE.stages key of the Case's stage at create, so its stage
// labels are checked from the create on. COW is Cold in a Warm stage on purpose (the case_status / stage mismatch:
// main label from case_status, stage labels still sent). proves: the requirement IDs (BUILD-PLAN section 9) the set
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
  // Ruling e (poller-backup BT/RBT, adopted): NJB BCBA and BT/RBT 1 are Entered inside WH-503 too; LV-26 moved to HM-LV26.
  // 12/02 Zeke: the NJ-B Case is a backup create: intakePoller or dailySweep, only after the wait from its stamp.
  // 12/04 Zeke: the NJ-B BCBA and BT/RBT 1 are backup creates too, only after the employee wait from their clock.
  { id: "NJB", round: 3, state: "New Jersey", createdBy: `backup creates inside WH-503: the Case (${CASE_BACKUP_SOURCES.join(" or ")}) only once ` +
    `${CASE_BACKUP_CLOCK_PROPERTY} is ${CASE_BACKUP_CREATE_WAIT_MINUTES} min old; the BCBA and BT/RBT 1 only once ${EMPLOYEE_BACKUP_CLOCK_PROPERTY} is ` +
    `${EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES} min old (${EMPLOYEE_BACKUP_SOURCES.join(" or ")}); WH-503 kept open ${BACKUP_WINDOW_MINUTES} min after the later clock`, pattern: "C", btType: "BT", bt2Pushed: false, workday: {},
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
// Final-pass review (should-fix 3): a create with Send to Onboarding = true in its body goes to CentralReach at once,
// so --e2e-sets runs in order: first NY-W ALONE (one record per entity: its BCBA and BT/RBT 1 at create, the Case in
// E3-ENTER-W part 1), judged by E3-NYW, then the other sets. Last-fix review (a): "judged" = E3-NYW recorded PASS in
// E2E_CHECKS_FILE by BOTH reads (create-test-records.mjs --e2e-status, check-cr-record.mjs --e2e), today; no other set
// and no hand-made record with Yes at create is written before it. Returns why a live run must not start (null = it may).
export const E2E_CHECKS_FILE = "e2e-checks.json";
export const SET_RUN_ORDER_TEXT = "Run order: (1) --e2e-sets --only NYW --write, then E3-ENTER-W part 1 and `e2e-check.sh E3-NYW` (one Case, one BCBA, " +
  "one BT/RBT, judged: both reads record PASS); (2) only after that: --e2e-sets --only COW,NJW,NJB --write and the hand-made records with Yes at " +
  "create (U2-3-B, LV-32a, LV-32b, U2-3b-T).";
// checks: E2E_CHECKS_FILE ({ "<check>": { hubspot: { pass, at }, centralReach: { pass, at } } }).
export function e3NywPassed(checks, now = Date.now()) {
  const c = checks?.["E3-NYW"];
  const today = (x) => x?.pass === true && x.at && nyDate(x.at) === nyDate(now);
  return Boolean(today(c?.hubspot) && today(c?.centralReach));
}
export function setRunOrderProblem(only, { nywPassed = false } = {}) {
  if (!only) return `no --only: the sets are created one step at a time. ${SET_RUN_ORDER_TEXT}`;
  const ids = String(only).split(",").map((x) => x.trim());
  if (ids.includes("NYW") && ids.length > 1) return `NYW is created alone, before any other set. ${SET_RUN_ORDER_TEXT}`;
  if (!ids.includes("NYW") && !nywPassed) return `E3-NYW is not recorded PASS today (HubSpot and CentralReach reads). ${SET_RUN_ORDER_TEXT}`;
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
    email: "zeke+swanson_azure_test_6@optidge.com", phone: "(973) 555-0601", location: "New Jersey", state_dropdown: "New Jersey",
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

  const guardianContact = {
    firstname: `Don Azure Test R${N}`,
    lastname: "Swanson",
    email: r3Blank ? "" : `zeke+swanson_azure_test_${N}@optidge.com`,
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
    email: `zeke+bcba_azure_test_${N}@optidge.com`,
    address: `${N}04 Azure BCBA St`,
    apartment: `Apt ${N}B`,
    city: S.city,
    state_dropdown: spick(STATE_OPTIONS.stateName),
    zip: `${S.zip}3`,
    phone: phoneOf("bcbaContact")
  };
  const btEmail = (n) => `zeke+bt${n === 1 ? "" : n}_azure_test_${N}@optidge.com`;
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
    bcba_name: `Zeke Swanson Bcba Azure Test Round ${word}`,
    email: bcbaContact.email,
    // 12/02 Zeke (Q-058): `ucaba_email_address` is the CentralReach primaryEmail source (B4), filled with `email`'s
    // value: the same address keeps the sandbox "BCBA - Work Email Becomes Primary" copy (ucaba -> email) a no-op.
    ucaba_email_address: bcbaContact.email,
    personal_email: `zeke+bcba_personal_${N}@optidge.com`,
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
    [RECORD_GATE]: "true"
  };
  const bcba2 = {
    // Zeke 12/04 (Message D): every test record gets a date of birth at create, BCBA 2 too (never Entered).
    date_of_birth: pick(["6/1/1988", "1989-07-02", "Aug 3, 1987"]),
    first_name: "Zara",
    last_name: `Swanson BCBA2 Azure Test R${N}`,
    bcba_name: `Zara Swanson Second Bcba Azure Test Round ${word}`,
    [RECORD_GATE]: "true"
  };
  // Record first (Zeke 2026-11-25): the BT/RBT `email` is written on the record at create (T-7). Zeke 12/04: the
  // date of birth too (a real date; blank is an error before the create: DOB-T), on the record only when the property
  // is writable (BTRBT_DOB_VIA_CONTACT false); else on its Contact.
  const BT_DOB = { bt1: pick(["2/20/1992", "1993-03-21", "Apr 6, 1994"]), bt2: pick(["5/12/1995", "1996-06-13", "Jul 14, 1997"]) };
  const bt = (first, type, email, dob) => ({
    first_name: first,
    last_name: `Swanson Azure Test R${N}`,
    bt_name: `${first} Swanson Azure Test Round ${word}`,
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
    case_status: pick(CASE_STATUS),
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
    total_hours_btrbt_12: pick(["16", "11", ""]),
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
    bt1: bt("Jane", btType, btEmail(1), BT_DOB.bt1),
    bt2: bt("Jill", bt2Type, btEmail(2), BT_DOB.bt2),
    // The BT/RBT dates (BTRBT_DOB_VIA_CONTACT: written on the workflow-made Contact by --e2e-contact-dob, not the record).
    employeeContactDob: { ...BT_DOB },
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
// inside WH-503 so the backup create is tested), the NJ-B BT/RBT 2 (never pushed) and every BCBA 2 (never pushed).
// While BTRBT_DOB_VIA_CONTACT is true the BT/RBTs are entered by E3-ENTER-W after --e2e-contact-dob (their date first).
export const ENTRY_AT_CREATE_RECORDS = Object.freeze(BTRBT_DOB_VIA_CONTACT ? ["bcba"] : ["bcba", "bt1", "bt2"]);
// NY-W first step = one record per entity (final-pass review 3): its BT/RBT 2 gets Yes later, in E3-ENTER-W part 2.
const ENTRY_LATER = Object.freeze({ NYW: ["bt2"] });
export function createValues(setId) {
  const set = setById(setId);
  const v = buildValues({
    round: set.round, pat: PATTERN(setId), slot: slotOfRound(set.round), cFull: set.pattern === "C-full",
    r3Blank: set.pattern === "C", btType: set.btType, bt2Type: set.bt2Pushed ? "RBT" : set.btType, setId
  });
  if (set.createdBy === "webhook") {
    for (const record of ENTRY_AT_CREATE_RECORDS.filter((x) => pushedRecords(setId).includes(x) && !(ENTRY_LATER[setId] ?? []).includes(x))) {
      v[record][ENTRY.bcba] = EMPLOYEE_ENTRY_YES; // BCBA and BT/RBT share the property
    }
  }
  return v;
}
// The legacy rounds (1, 2, 4 and the 11/24 plan): pattern = state slot, BT at create. Plan / check only.
export function legacyValues(round) {
  const slot = slotOfRound(round);
  return buildValues({ round, pat: slot, slot, employeeContacts: true });
}

// ---- Date, phone and text helpers (pure) ----
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export function textDateToIso(text) {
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
// Every reason a props map may not be written; [] when it may.
//   atCreate: a create body (sandbox_test_field may be "true").
//   forcedRecordGateUntick: no planned edit sets it since the 12/11 pruning removed E6-U45U (the one record-gate
//   untick); kept so that any untick stays refused.
// sandbox_test_field = true on an existing record is refused always (Zeke "1 NO"; finding M2).
export function writeViolations(props = {}, { atCreate = false, forcedRecordGateUntick = false } = {}) {
  const problems = [];
  for (const [name, value] of Object.entries(props)) {
    if (GATE_BOXES.includes(name)) problems.push(`${name} is a gate box: the scripts never set it (decision 2)`);
    if (/ssn|social/i.test(name)) problems.push(`${name}: a property name holding ssn / social is never written`);
    if (typeof value === "string" && SSN_VALUE.test(value.trim()) && !SSN_SHAPE_EXEMPT_PROPERTIES.includes(name)) {
      problems.push(`${name}: the value has an SSN shape (rule 3, refused)`);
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
  bcba: [RECORD_GATE, "first_name", "last_name", "date_of_birth"],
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
export function createRequirementProblems(object, props, { expectsMissing = [], stageId = props.dealstage, workdayAtCreate = false } = {}) {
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
  if (!isValidEmail(props.email)) missing("email", object === "bcba" ? "B-8: the BCBA email, written on the record at create (record first)" : "T-7: the BT/RBT email, written on the record at create (record first)", p, expectsMissing);
  // 12/02 Zeke (Q-058): a BCBA create also needs `ucaba_email_address` (the CentralReach primary email; blank = missing-required error).
  if (object === "bcba" && !isValidEmail(props.ucaba_email_address)) missing("ucaba_email_address", "B4: the BCBA CentralReach primary email (12/02 Zeke Q-058)", p, expectsMissing);
  // 12/04 (rule 4; Zeke Message D): every employee create body carries a real date of birth on the record (a BT/RBT
  // only when the property is writable; else it is read on the record before Send to Onboarding = true).
  if ((object === "bcba" || !BTRBT_DOB_VIA_CONTACT) && !textDateToIso(props.date_of_birth)) missing("date_of_birth", `${object === "bcba" ? "B5" : "T2"}: 12/04 a blank or unreadable date of birth is an error before the create`, p, expectsMissing);
  if ("workday_id" in props && !workdayAtCreate) p.push("workday_id at create: no employee is created with a Workday ID unless the row is about one (Zeke 2026-11-25, 12/04)");
  return p;
}
// A HubSpot read before an Entered = Yes edit (spec: names, Case date of birth, employee email, record gate).
export function entryRequirementProblems(object, read, { expectsMissing = [] } = {}) {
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
    if (object === "bcba" && !isValidEmail(read.ucaba_email_address)) missing("ucaba_email_address", "B4: the BCBA ucaba_email_address (CentralReach primary email) is blank or not an email", p, expectsMissing);
    // 12/04 (rule 4): blank on a create is an error. The BCBA's is written at create; the BT/RBT's comes from its
    // workflow-made Contact (--e2e-contact-dob): a BT/RBT without it is stopped here, before Send to Onboarding = true.
    if (!textDateToIso(read.date_of_birth)) missing("date_of_birth", object === "bcba" || !BTRBT_DOB_VIA_CONTACT
      ? `${object === "bcba" ? "B5" : "T2"}: the date of birth written at create is blank or not a date (12/04: error before the create)`
      : `T2: the BT/RBT date of birth is blank: the Contact workflow ${BTRBT_CONTACT_WORKFLOW} did not make the Contact, or --e2e-contact-dob has not run or not synced yet (12/04: error before the create)`, p, expectsMissing);
  }
  return p;
}
// A HubSpot read before any other edit on a pushed (linked) record (spec: section (b)).
export function updateRequirementProblems(object, read, { expectsMissing = [] } = {}) {
  const p = [];
  if (trimmed(read[RECORD_GATE]) !== "true") missing(RECORD_GATE, "CU-1 / EU-1", p, expectsMissing);
  if (trimmed(read[UPDATES_BOX]) !== "true") missing(UPDATES_BOX, "CU-2 / EU-2 (ticked by the promote workflow; never written)", p, expectsMissing);
  if (!/^\d+$/.test(trimmed(read[CR_ID_PROPERTY[object]]))) missing(CR_ID_PROPERTY[object], "CU-3 / EU-3: digits only", p, expectsMissing);
  if (trimmed(read.test_record) === "true") missing("test_record", "CU-6 / EU-5", p, expectsMissing);
  if (object === "deal") {
    for (const f of ["phi_first_name__cloned_", "phi_last_name"]) if (isBlank(read[f])) missing(f, "CU-7", p, expectsMissing);
    if (EXCLUDED_CASE_STAGES.includes(trimmed(read.dealstage))) missing("dealstage", "CU-5", p, expectsMissing);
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
const BT_ENTRY_AT_CREATE = BTRBT_DOB_VIA_CONTACT ? {} : { [ENTRY.bt]: EMPLOYEE_ENTRY_YES };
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
export const HANDMADE = Object.freeze({
  "CO-30": { set: "COW", object: "deal", row: "CO-30", proves: ["C3"], extra: { phi_date_of_birth: "" }, expectsMissing: { fields: ["phi_date_of_birth"], outcome: "error: missing date of birth, no create" } },
  "X02-1": { set: "COW", object: "deal", row: "X02-1", proves: ["C2"], extra: { phi_last_name: "" }, expectsMissing: { fields: ["phi_last_name"], outcome: "error: missing last name, no create" } },
  "X01-4": { set: "COW", object: "deal", row: "X01-4", proves: ["BR6"], stage: "cleanup1", expectsMissing: { fields: ["dealstage"], outcome: "skipped excluded_stage" } },
  "X01-4b": { set: "COW", object: "deal", row: "X01-4", proves: ["BR6"], stage: "cleanup2", expectsMissing: { fields: ["dealstage"], outcome: "skipped excluded_stage" } },
  "X01-4c": { set: "COW", object: "deal", row: "X01-4", proves: ["BR6"], stage: "cleanup3", expectsMissing: { fields: ["dealstage"], outcome: "skipped excluded_stage" } },
  "X01-4d": { set: "COW", object: "deal", row: "X01-4", proves: ["BR6"], stage: "cleanup4", expectsMissing: { fields: ["dealstage"], outcome: "skipped excluded_stage" } },
  "X04-3a": { set: "COW", object: "bt", letter: "A", row: "X04-3", proves: ["T2"], extra: { email: "" }, expected: HM_CREATE,
    // With no email no Contact is found for its date of birth (BTRBT_DOB_VIA_CONTACT), so the date is missing too.
    expectsMissing: { fields: ["email", ...(BTRBT_DOB_VIA_CONTACT ? ["date_of_birth"] : [])], outcome: "error: missing email (and date of birth), no create" } },
  "X04-3b": { set: "COW", object: "bt", letter: "B", row: "X04-3", proves: ["T2"], extra: { last_name: "" }, expected: HM_CREATE, expectsMissing: { fields: ["last_name"], outcome: "error: missing last name, no create" } },
  // 12/02 Zeke (Q-058): the BCBA primary email is `ucaba_email_address`; NJ-5 blanks it (`email` stays filled: no fallback).
  "NJ-5": { set: "NJB", object: "bcba", letter: "A", row: "NJ-5", proves: ["B4"], extra: { ucaba_email_address: "" }, expected: HM_CREATE, expectsMissing: { fields: ["ucaba_email_address"], outcome: "error: missing ucaba_email_address, no create" } },
  // Q8-4 b (12/09): a malformed value in a create-required field still fails the create (an update only skips it).
  "Q8-4b": { set: "NJB", object: "bcba", letter: "E", row: "Q8-4b", proves: ["B4"], extra: { ucaba_email_address: "azure-test-not-an-email" }, expected: HM_CREATE,
    expectsMissing: { fields: ["ucaba_email_address"], outcome: "error: Unreadable value: ucaba_email_address, no create, no CentralReach call (a malformed primary email is not a skip on a create)" } },
  // Coverage fix 12/11 (must-fix 6 a): the BT/RBT side of the Q8 create exception: a malformed `email` (CentralReach
  // requires it) still fails the create (src employeeSyncWorkflow.mjs: checked before the validator).
  "Q8-4b-T": { set: "NJB", object: "bt", letter: "H", row: "Q8-4b", proves: ["T2"], extra: { email: "azure-test-not-an-email" }, expected: HM_CREATE,
    expectsMissing: { fields: ["email"], outcome: "error: Unreadable value: email, no create, no CentralReach call (a malformed primary email is not a skip on a create)" } },
  // Coverage fix 12/11 (must-fix 6 b): Q8 on a create: an unreadable OPTIONAL value is skipped and the employee is
  // created (D-2026-12-09-18). gender_new gets GATE.g018.bcbaGender (the BCBA-098 value) before Send to Onboarding.
  "Q8-OPT-B": { set: "NJB", object: "bcba", letter: "F", row: "Q8-OPT", proves: ["B6"],
    expected: "Q8-OPT: one create (success); gender_new not sent (CentralReach gender blank); last_sync_error names gender_new",
    ownRecord: "its create carries an unreadable gender_new; a set record's create stays clean for its own rows" },
  "X03-1a": { set: "NJB", object: "bcba", letter: "B", row: "X03-1", proves: ["B3"], extra: { first_name: "" }, expected: HM_CREATE, expectsMissing: { fields: ["first_name"], outcome: "error: missing first name, no create" } },
  "X03-1b": { set: "NJB", object: "bcba", letter: "C", row: "X03-1", proves: ["B3"], extra: { last_name: "" }, expected: HM_CREATE, expectsMissing: { fields: ["last_name"], outcome: "error: missing last name, no create" } },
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
  "HM-LV30": { set: "COW", object: "bt", letter: "C", row: "LV-30", proves: ["BR13"], expected: "LV-30: create 200, writeback rejected (error)", ownRecord: "its create meets a validation rule switched on for this create only" },
  // 12/11 pruning (Zeke BB4 / BB5: "We don't need to test any unticking or ticking"; Q1 "leave this"): the hand-made
  // records HM-LV28, G-3, G-8, X04-2 and X04-2-B are removed with rows LV-28, G-3, G-8, X04-2 / X04-2b / X04-2c.
  // 12/11 pruning review: X02-3 is removed with E6.3 / X07a-9 (Zeke hand-ticks the creates box: a ticking test).
  "G-4": { set: "NYW", object: "bt", letter: "F", row: "G-4", proves: ["BR4"], expected: HM_CREATE, ownRecord: OWN_UNLINKED },
  "G-5": { set: "NYW", object: "deal", row: "G-5", proves: ["K4"], guardian: { firstname: `Don Azure Test R${NYW_ROUND} HM G5`, lastname: "Swanson" } },
  "U-45a-C": { set: "NYW", object: "deal", row: "U-45", proves: ["BR4", "BR20"], extra: { [RECORD_GATE]: "" }, expectsMissing: { fields: [RECORD_GATE], outcome: "no webhook, not queued, no CR call" } },
  "U-45a-B": { set: "NYW", object: "bcba", letter: "H", row: "U-45", proves: ["BR4", "BR20"], extra: { [RECORD_GATE]: "" }, expected: HM_CREATE, expectsMissing: { fields: [RECORD_GATE], outcome: "no webhook, not queued, no CR call" } },
  "U-45a-T": { set: "NYW", object: "bt", letter: "I", row: "U-45", proves: ["BR4", "BR20"], extra: { [RECORD_GATE]: "" }, expected: HM_CREATE, expectsMissing: { fields: [RECORD_GATE], outcome: "no webhook, not queued, no CR call" } },
  // LV-29, U-26, U-32 test a Workday ID held at create: approved EXCEPTIONS (ruling d), never created.
  "LV-29a": { set: "NJB", object: "bt", letter: "D", row: "LV-29", proves: ["BR3"], exception: WORKDAY_AT_CREATE_EXCEPTION },
  "LV-29b": { set: "NJB", object: "bt", letter: "E", row: "LV-29", proves: ["BR3"], exception: WORKDAY_AT_CREATE_EXCEPTION },
  // Ruling e: LV-26 (the lookup-failure retry create) on its own fresh hand-made BT/RBT (NJ values, record first, no Workday ID).
  "HM-LV26": { set: "NJB", object: "bt", letter: "F", row: "LV-26", proves: ["BR14"], expected: "LV-26: one create on the retry, success, External System ID = the HubSpot record ID",
    ownRecord: "a create on the retry needs an employee never created" },
  // Review 2 M5: dedicated fresh records of this run for the BLANK cases. LV-31: produced through the SOURCE (the
  // Case association removed so Active Cases Sync blanks the count; no script writes active_cases_count).
  // U2-3 / U2-3b (record first, Zeke 2026-11-25): the email is script-written now, so the blank is written on the record.
  "U2-3-B": { set: "NYW", object: "bcba", letter: "J", row: "U2-3", proves: ["B4"], extra: { [ENTRY.bcba]: EMPLOYEE_ENTRY_YES }, entryAtCreate: true, expected: "U2-3: one create (success), then linked; then the record ucaba_email_address is blanked (12/02 Zeke Q-058)",
    ownRecord: "review 2 M5: a dedicated record for the blank primary email" },
  "U2-3b-T": { set: "NYW", object: "bt", letter: "M", row: "U2-3b", proves: ["T2"], extra: { ...BT_ENTRY_AT_CREATE }, entryAtCreate: !BTRBT_DOB_VIA_CONTACT, expected: "U2-3b: one create (success), then linked; then the record email is blanked",
    ownRecord: "review 2 M5: a dedicated record for the blank primary email" },
  "LV-31-T": { set: "COW", object: "bt", letter: "D", row: "LV-31", proves: ["T7"], expected: "LV-31: one create (success), then linked; active_cases_count from Active Cases Sync",
    ownRecord: "its active case count comes from its own Case association (LV-31-C)" },
  // Never Entered: only the Case end of the LV-31-T association that drives active_cases_count (no CentralReach record).
  "LV-31-C": { set: "COW", object: "deal", row: "LV-31", proves: ["T7"], ownRecord: "only the Case end of the LV-31-T association; never Entered" },
  "LV-32a": { set: "NJW", object: "bt", letter: "A", row: "LV-32", proves: ["T1", "TL1"], extra: { location: "New Jersey;New York", ...BT_ENTRY_AT_CREATE }, entryAtCreate: !BTRBT_DOB_VIA_CONTACT, expected: "LV-32: one create (success, External System ID = the HubSpot record ID); the row reads the form" },
  "LV-32b": { set: "NYW", object: "bt", letter: "J", row: "LV-32", proves: ["T1", "TL1"], extra: { location: "", ...BT_ENTRY_AT_CREATE }, entryAtCreate: !BTRBT_DOB_VIA_CONTACT, expected: "LV-32: one create (success, External System ID = the HubSpot record ID); the row reads the form" },
  "U-26": { set: "NYW", object: "bcba", letter: "I", row: "U-26", proves: ["BR11"], exception: WORKDAY_AT_CREATE_EXCEPTION },
  "U-32": { set: "NYW", object: "bt", letter: "K", row: "U-32", proves: ["BR11"], exception: WORKDAY_AT_CREATE_EXCEPTION },
  "U-44": { set: "NYW", object: "bt", letter: "L", row: "U-44", proves: ["BR9"], expected: HM_CREATE, ownRecord: OWN_UNLINKED },
  "LV-15": { set: "COW", object: "deal", row: "LV-15", proves: ["BR9"], ownRecord: OWN_UNLINKED },
  // Values copied from the NJ-W BT/RBT 2 by a HubSpot read; created with --only LV-45R after E3.
  "LV-45R": { set: "NJW", object: "bt", letter: "B", row: "LV-45R", proves: ["BR5"], copiesFrom: { set: "NJW", record: "bt2" }, expected: "LV-45R: never Entered; typed at E15.1", onlyOnRequest: true },
  // Coverage fix 12/11: HM-REENROL-B removed. Row REENROL is proven on the set BCBAs (NY-W, CO-W, NJ-W), which carry
  // Send to Onboarding = true in their create body (createAfterTick at E3-W / E3-NYW and the REENROL read at E3.1a / b);
  // the extra record would have made a CentralReach employee no row asks for (matrix M:402, run sheet :282).
  // 12/04 (rule 9): a second HubSpot record with the Workday ID of a linked record is stopped. Created WITH that
  // Workday ID (the row is about one); Entered only after E4-WD has set it on the linked NY-W record (push E4-DUPWD).
  "HM-DUPWD-B": { set: "NYW", object: "bcba", letter: "L", row: "DUPWD (12/04 rule 9)", proves: ["BR11"], extra: { workday_id: setById("NYW").workday.bcba }, workdayAtCreate: true,
    expected: "error ANOTHER_HUBSPOT_RECORD_LINKED (the linked NY-W record holds this Workday ID), no create, no CentralReach write" },
  "HM-DUPWD-T": { set: "NYW", object: "bt", letter: "O", row: "DUPWD (12/04 rule 9)", proves: ["BR11"], extra: { workday_id: setById("NYW").workday.bt1 }, workdayAtCreate: true,
    expected: "error ANOTHER_HUBSPOT_RECORD_LINKED (the linked NY-W record holds this Workday ID), no create, no CentralReach write" }
});
// Keys of records a push creates (saved in handmade-e2e.json like the hand-made records).
export const PUSH_CREATED = Object.freeze({
  "X02-5-G2": { object: "contact", push: "E7-RULES-d", props: { firstname: `Ron Azure Test R${NYW_ROUND} Second`, lastname: "Swanson" } }
});

// The properties of one hand-made record (spec 3.3): no gate box, Entered blank, no credentials.
// Record first (Zeke 2026-11-25; gap 3): a hand-made BCBA / BT/RBT carries its own email on the record (no Contact).
export function handmadeProps(key) {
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
  const email = `zeke+${hm.object}_hm_${letter.toLowerCase()}_azure_test_${N}@optidge.com`;
  if (hm.object === "bcba") {
    // The set's Send to Onboarding is not copied: a hand-made record carries it only from its own `extra` (entryAtCreate).
    const { workday_id, [ENTRY.bcba]: entryOfSet, ...bcba } = v.bcba;
    return { ...bcba, bcba_name: `Zeke Swanson Bcba Azure Test Round ${v.word} Hand Made ${letter}`,
      last_name: `Swanson BCBA Azure Test R${N} HM ${key}`, email, ucaba_email_address: email, ...(hm.extra ?? {}) }; // 12/02 Zeke (Q-058): both filled, same value
  }
  const { [ENTRY.bt]: btEntryOfSet, ...bt1 } = v.bt1;
  return { ...bt1, bt_name: `Jane Swanson Azure Test Round ${v.word} Hand Made ${letter}`,
    last_name: `Swanson Azure Test R${N} HM ${key}`, email, ...(hm.extra ?? {}) };
}
// The date --e2e-contact-dob writes on the workflow-made Contact of a hand-made BT/RBT ("" = none: not a BT/RBT, the
// switch off, a row that expects it missing (DOB-T, X04-3a), a copied or exception record).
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
  deal.case_status = { $caseStatus: d.case_status === "Warm" ? "Cold" : "Warm" };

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
    // 10.2: BT/RBT 1 238 -> 240; BT/RBT 2 240 -> 238 (242 kept); BCBA 2 gains 223.
    associations: {
      bt1: [ASSOC.primaryBt2],
      bt2: [ASSOC.primaryBt1, ...v.associations.bt2.filter((l) => l !== ASSOC.primaryBt2)],
      bcba2: [...v.associations.bcba2, ASSOC.ia]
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
//   setLabels / addLabels / removeLabels: { to: record | target, labels: [type IDs] } (Case side);
//   create: key of PUSH_CREATED; manual: text (ends a part);
// plus row (matrix row), waitSeconds, batch, at, beforePollTickSeconds, error (the row expects an error:
// CR keeps its value), skip (Q8, 12/09: an unreadable value on an update: status success, last_sync_error names the property,
// CR keeps its value, the paired good edit syncs), crUnchanged (nothing sent), expectsMissing: { fields, outcome },
// workflowValue ({ <property>: <spec line> }: the one workflow-owned property it may set), forcedRecordGateUntick, hold, note,
// window (an Azure window the operator confirms with a flag), precondition ({ property, want: "set" | "blank" }: read back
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
const entered = (setId, record, extra = {}) => ed(setId, record,
  { [entryProp(record)]: record === "deal" ? CASE_ENTERED[PATTERN(setId)] : EMPLOYEE_ENTRY_YES }, setRow(setId, record), { entry: true, ...extra });
const hmEntered = (key, extra = {}) => {
  const h = HANDMADE[key];
  return hm(key, { [entryProp(h.object)]: h.object === "deal" ? CASE_ENTERED[PATTERN(h.set)] : EMPLOYEE_ENTRY_YES }, h.row,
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
    labels(setId, "setLabels", "bcba2", u.associations.bcba2, "C11")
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
  edits.push(ed(setId, "deal", u.deal, setId === "NYW" ? "NYW-U1, U-49, U-17, C24-F, X01-3, U-19" : row, { waitSeconds: 180, workflowValue: { case_status: "10.2 case_status Warm <-> Cold (only if G0-15 finds no workflow)" } }));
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
export const WD_UPDATE = "success; CentralReach field 148668 = the Workday ID; External System ID unchanged (the HubSpot record ID)";
// 12/04 (Zeke, later; src/mappings/client/caseStageLabels.mjs): the warning a sync with a blank case_status logs.
export const CASE_STATUS_BLANK_WARNING = "case_status_blank_stage_labels_skipped";
// 12/04 (rule 5.4, Q-070): the checklist tick is a success with a Q-070 info log line (never an error or waiting).
export const CHECKLIST_TICK_NOTE = "success, update sent; a Q-070 info log line (checklist ticked); External System ID unchanged";
// 12/04: rows that need a CentralReach employee whose External System ID is a Workday ID (U-24, U-30, LV-11, LV-10 (b)).
// Every test employee is created with the HubSpot record ID and keeps it, and no script changes a CentralReach value,
// so none can be built by the scripts. Zeke 12/04 (Message D): "Mark this as a note for sandbox matrix testing and we
// will test this". The single fill-in: the CentralReach test employee he names (an ID only, never a name).
export const MISMATCH_TEST_CR_EMPLOYEE_ID = null;
export const WORKDAY_ESID_HOLD = "TO BE TESTED (Zeke 12/04: \"Mark this as a note for sandbox matrix testing and we will test this\"): " +
  "Zeke names a CentralReach test employee whose External System ID is a Workday ID; put its ID in MISMATCH_TEST_CR_EMPLOYEE_ID in " +
  "scripts/sandbox/e2e-plan.mjs (WORKDAY_ID_MISMATCH, the two-ID conflict and the find by Workday ID all need one; every test " +
  "employee holds its HubSpot record ID). UNBLOCKED BY: that ID, then the matrix step pairs a HubSpot test record with it. " +
  "These rows sit in their own push (HELD-WORKDAY-ESID) and block no other row.";
// Ruling e: the WH-503 window (webhook secret removed, the backup creates do the work) is an Azure change the client
// approves at the step; the script makes no Azure call and refuses the window's edits without this flag.
export const WINDOW_FLAGS = Object.freeze({ "WH-503": "--wh503-window-open" });
// 12/02 Zeke: backup create only after the waiting time. The E5-BACKUP read after part 2 (replaces "wait two poll cycles").
// 12/04 Zeke: the NJ-B BCBA and BT/RBT 1 too, with the employee wait and clock.
const WAIT = CASE_BACKUP_CREATE_WAIT_MINUTES;
const EWAIT = EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES;
export const E5_BACKUP_WAIT_TEXT = `WH-503 stays open; nothing else runs (stop rule 13). ` +
  `(a) STAMP: read ${CASE_BACKUP_CLOCK_PROPERTY} on the NJ-B Case (HubSpot record, read-only). It must hold a full date-time at or after the ` +
  `Entered write (e.g. 2026-12-02T15:04:05.123Z); call it T. STOP if it is blank (the stamping workflow did not run: the clock falls back to ` +
  `hs_lastmodifieddate, which every edit moves) or date-only / exactly 00:00:00 UTC (read as midnight UTC, so the Case is due at once): ` +
  `either way the wait is not tested. ` +
  `(a2) EMPLOYEE CLOCKS (12/04): read ${EMPLOYEE_BACKUP_CLOCK_PROPERTY} on the NJ-B BCBA and BT/RBT 1 after the creates box tick (the tick moves ` +
  `it); call the later one TE. Nothing may edit them during the wait (any edit moves the clock). ` +
  `(b) BEFORE THE WAITS (at least one poll cycle after part 2, before T + ${WAIT} min and TE + ${EWAIT} min): \`e2e-check.sh E5-BACKUP-EARLY\`. ` +
  `Expected: HubSpot creates box ticked, CR ID none, and on the two employees nothing written by the integration (last_sync_at, ` +
  `last_sync_status blank); CentralReach: the "no CR client / employee holds External System ID" lines for the three NJ-B records are the ` +
  `expected result here (no record); App Insights: no NJ-B run with operation create and no create call; runs with outcome skipped, ` +
  `reasonCode ${BACKUP_CREATE_NOT_DUE} are acceptable evidence (${BACKUP_CREATE_CLOCK_UNREADABLE}: FAIL, the clock is unreadable). ` +
  `Any create before T + ${WAIT} min (Case) or TE + ${EWAIT} min (employees): FAIL. ` +
  `(c) Keep WH-503 open until at least the later of T and TE + ${BACKUP_WINDOW_MINUTES} min (the longer wait + one poll cycle): restoring ` +
  `the secret earlier lets HubSpot's retried webhook create the records, and the backup creates are not proven. ` +
  `JUST BEFORE CLOSING (re-review d): \`e2e-check.sh E5-BACKUP-CLOCK\` re-reads ${EMPLOYEE_BACKUP_CLOCK_PROPERTY} on the two NJ-B employees; ` +
  `if either is later than TE (a workflow moved the clock), that is the new TE: keep the window open until it + ${BACKUP_WINDOW_MINUTES} min. ` +
  `(d) AFTER that: \`e2e-check.sh E5-BACKUP\`. Expected: exactly one run per NJ-B record with operation create, outcome success, pathProof ` +
  `no arrival and the CR ID written: the Case from ${CASE_BACKUP_SOURCES.join(" or ")}, the BCBA and BT/RBT 1 from ` +
  `${EMPLOYEE_BACKUP_SOURCES.join(" or ")} (the 08:00 UTC sweep if it comes first; never the webhook); the CentralReach client and employees present. ` +
  `U2-6 (E7-RULES-c), S8-3c (E10-FAIL) and the E7-RULES / E10-FAIL checks need this PASS: do not go on without it. ` +
  `(e) Zeke restores the secret at E5.4. ` +
  `A different sandbox wait: set CASE_BACKUP_CREATE_WAIT_MINUTES / EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES in e2e-plan.mjs to the app settings' values first (12/04: 10 / 10).`;
// 12/04 Zeke: the NJ-B BCBA and BT/RBT 1 Entered edits inside WH-503: no webhook run (secret removed) and no poller create
// before the employee wait, so S1's 3-minute run check is skipped; the E5-BACKUP-EARLY / E5-BACKUP checks judge them.
const NJB_BACKUP_EMPLOYEE_GAP = Object.freeze({ fields: ["employee_id"],
  outcome: `no run that writes anything for ${EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES} min from ${EMPLOYEE_BACKUP_CLOCK_PROPERTY} (a backup message before then: ` +
    `skipped ${BACKUP_CREATE_NOT_DUE}); then one backup create by the poller or the sweep; verified by E5-BACKUP-EARLY and E5-BACKUP` });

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
      // N3: the NY-W smoke is part 1. Part 2 (CO-W, then NJ-W 3 minutes later) runs only on Zeke's word.
      manual("CHECK (NY-W smoke, N3): read `e2e-check.sh E3-NYW` (one webhook create per record, the Case success, the three employees success with External System ID = their HubSpot record IDs and 148668 not sent). " +
        "When it passes, report to Zeke with the HubSpot and CentralReach links (no wait) and run part 2 (NY-W BT/RBT 2, CO-W, NJ-W). The only client stop is before poller-on at E5.1."),
      entered("NYW", "bt2"), // NY-W's second BT/RBT, after the first step is judged (ENTRY_LATER)
      ...(BTRBT_DOB_VIA_CONTACT ? [entered("COW", "bt1"), entered("COW", "bt2")] : []),
      entered("COW", "deal"),
      ...(BTRBT_DOB_VIA_CONTACT ? [entered("NJW", "bt1", { waitSeconds: 180 }), entered("NJW", "bt2")] : []),
      entered("NJW", "deal", BTRBT_DOB_VIA_CONTACT ? {} : { waitSeconds: 180 })
    ] },
    "E3-ENTER-HM": { step: "E3.3", edits: [
      ...["CO-30", "X02-1", "X04-3a", "X04-3b"].map((k) => hmEntered(k, { error: true })),
      ...["X01-4", "X01-4b", "X01-4c", "X01-4d"].map((k) => hmEntered(k, { crUnchanged: true })),
      ...["NJ-5", "Q8-4b", "Q8-4b-T", "X03-1a", "X03-1b", "DOB-B", "DOB-T"].map((k) => hmEntered(k, { error: true })),
      ...(BTRBT_DOB_VIA_CONTACT ? [hmEntered("LV-32a"), hmEntered("LV-32b")] : []),
      manual("Read `e2e-check.sh E3-HM` (errors name the field; Q8-4b / Q8-4b-T: Unreadable value: ucaba_email_address / email, no create; DOB-B / DOB-T: Missing required field date_of_birth, no create; X01-4 to X01-4d skipped excluded_stage; LV-32a / b one create each); then part 2 clears Entered on the records that did not create (stop rule 2)."),
      ...["CO-30", "X02-1", "X04-3a", "X04-3b", "X01-4", "X01-4b", "X01-4c", "X01-4d", "NJ-5", "Q8-4b", "Q8-4b-T", "X03-1a", "X03-1b", "DOB-B", "DOB-T"].map((k) => hmClear(k))
    ] },
    "E3-CR400": { step: "E3.4", edits: [
      hmEntered("CR-400-B", { error: true }), hmEntered("CR-400-T", { error: true, waitSeconds: 60 }),
      manual("Read `e2e-check.sh E3-CR400`. If CentralReach CREATED a candidate-1 record: create candidate 2 (`--e2e-handmade --only CR-400-B2 --write`, `--only CR-400-T2`) and run part 2; otherwise skip to part 3."),
      hmEntered("CR-400-B2", { error: true }), hmEntered("CR-400-T2", { error: true }),
      manual("Read the candidate-2 runs; then part 3 clears Entered on every CR-400 record that was refused (stop rule 2)."),
      hmClear("CR-400-B"), hmClear("CR-400-T")
    ] },
    "E3-LV30": { step: "E3.6", edits: [
      manual("Zeke's go-ahead: the sandbox validation rule on BT/RBT employee_id (at most 3 characters) is ON; then part 2."),
      hmEntered("HM-LV30", { error: true }),
      manual("Read `e2e-check.sh E3-LV30` (create 200, writeback rejected, HubSpot error). Zeke turns the rule OFF and reads it back; then part 3."),
      hm("HM-LV30", { home_apt: tag("E3") }, "LV-30", { expectsMissing: { fields: [UPDATES_BOX, "employee_id"], outcome: "the next run finds the employee by record ID and links it; no second create" } })
    ] },
    // Coverage fix 12/11: E3-REENROL removed (row REENROL is read on the set BCBAs at E3.1a / E3.1b; see HANDMADE).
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
    "E4-META": { step: "E4.3", edits: [
      ed("NYW", "bt1", { apartment__work: tag("E4") }, "UW-1"),
      ed("NYW", "bcba", { medicaid_id__co: tag("E4") }, "UW-2"),
      ed("NYW", "deal", { important_information: tag("E4") }, "HAND-L")
    ] },
    "E4-U1W": { step: "E4.4", edits: W_SETS.flatMap(u1Edits) },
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
    "E4-LV07": { step: "E4.6", edits: [
      manual("Run the burst first: NODE_USE_ENV_PROXY=1 node scripts/sandbox/hubspot-429-burst.mjs --run (LV-07); then part 2 at once."),
      caseTag("COW", "E4", "LV-07")
    ] },
    // ---- E5 ----
    "E5-BACKUP": { step: "E5.3", edits: [
      manual("WH-503 window: Zeke removed HUBSPOT_WEBHOOK_CLIENT_SECRET (E5.2) and read the setting names back; nothing else runs in the window (stop rule 13). Then part 2."),
      ...[
        // 12/02 Zeke: backup create only after the wait. No run comes within the script's 3-minute run check
        // (S1), so this Entered edit names the expected gap: S1 would otherwise stop the rest of the part.
        entered("NJB", "deal", { row: "NJB-C", expectsMissing: { fields: ["client_id_number"],
          outcome: `no run, no CentralReach record for ${CASE_BACKUP_CREATE_WAIT_MINUTES} min from ${CASE_BACKUP_CLOCK_PROPERTY} ` +
            `(a backup message before then: skipped ${BACKUP_CREATE_NOT_DUE}); then one backup create` } }),
        // 12/04 Zeke: the NJ-B BCBA and BT/RBT 1 are employee BACKUP creates (poller or sweep) inside WH-503, only after
        // the employee wait from their clock; S1's 3-minute run check is skipped (expectsMissing).
        entered("NJB", "bcba", { row: "NJB-B (employee backup create)", expectsMissing: NJB_BACKUP_EMPLOYEE_GAP }),
        entered("NJB", "bt1", { row: "NJB-T (employee backup create)", expectsMissing: NJB_BACKUP_EMPLOYEE_GAP }),
        ...W_SETS.flatMap((s) => ["deal", "bcba", "bt1"].map((r) => ed(s, r, { [BACKUP_EDIT[r]]: tag("E5") }, `${s}-BK`))),
        ed("COW", "guardianContact", { phone: { $open: "E5-BACKUP.d.phone" } }, "GS-1"),
        ed("COW", "bt1", { integration_last_write: { $dayAhead: true } }, "LV-37"),
        ed("COW", "bt1", { home_apt: tag("E5e") }, "LV-37"),
        ed("NYW", "bcba", { [CHECKLIST.bcba]: CHECKLIST_WORKDAY }, "NY-WD", { note: CHECKLIST_TICK_NOTE }),
        ...W_SETS.map((s) => ed(s, "deal", { dealstage: stage("serviceReady") }, "X07b-3b"))
      ].map((e) => ({ ...e, window: "WH-503" })),
      // 12/02 Zeke: backup create only after the waiting time: stamp read-back, a check before and a check after the wait.
      manual(E5_BACKUP_WAIT_TEXT)
    ] },
    "E5-UNTICK": { step: "E5.5", edits: [ed("NYW", "bcba", { [CHECKLIST.bcba]: "" }, "NY-WD", { note: "success; no Q-070 line" })] },
    // ---- E6 (fresh negatives, each used once) ----
    "E6-G4": { step: "E6.1", edits: [hm("G-4", { home_apt: tag("E6") }, "G-4", { crUnchanged: true, expectsMissing: UNLINKED("no webhook, not queued, no CR call") })] },
    "E6-G5": { step: "E6.4", edits: [{ created: "G-5-guardian", props: { firstname: tag("E6") }, row: "G-5", crUnchanged: true }] },
    "E6-U45": { step: "E6.6", edits: ["U-45a-C", "U-45a-B", "U-45a-T"].map((k) => hmEntered(k, { crUnchanged: true })) },
    // 12/11 pruning: E6-G3 (E6.2), E6-X042 (E6.5), E6-U45U (E6.7), E6-G7 (E6.8) and E6-LV28 (E6.9) removed: each ticks or
    // unticks a trigger or gate box by hand, or (LV-28) stops a create; Zeke 12/11 BB4 items 1 and 4.
    // 12/11 pruning review: E6-ENY (E6.3, X07a-9) removed too: Zeke hand-ticks the creates box on X02-3 (item 4).
    "E6-LV26": { step: "E6.9", edits: [
      manual("Zeke's go-ahead (Azure): CR_BASE_URL to an unroutable address, read back; then part 2."),
      hmEntered("HM-LV26"),
      manual("Read the first run (lookup with no answer, temporary failure); restore CR_BASE_URL within 50 s, before the 60 s retry, and read back. The retry creates it once: success, External System ID = the HubSpot record ID (no Workday ID at create; 12/04). Read `e2e-check.sh E6-LV26`.")
    ] },
    // ---- E7 (spec 10.5: sub-pushes a to d) ----
    "E7-RULES-a": { step: "E7.1 a", edits: [
      labels("NYW", "setLabels", "bcba", [ASSOC.outgoingSupervising], "U-10", { note: "131308 = BCBA name + ' BCBA LBA'" }),
      labels("NYW", "setLabels", "bt1", [ASSOC.outgoingBt1], "U-07", { note: "131313 = BT/RBT 1 name" }),
      labels("NYW", "setLabels", "bt2", [ASSOC.outgoingBt2], "U-08", { note: "138092 = the two 236 names" }),
      labels("NYW", "addLabels", { handmade: "U-44" }, [ASSOC.outgoingBt2], "U-13", { note: "138092 = the two names, record-ID order, ', '" }),
      ed("NYW", "deal", { [ENTRY.deal]: "Insurance Card(s)" }, "U-20"),
      // U-23: 12/11 pruning: Send to Onboarding is no longer blanked (no tick / untick tests); the mapped edit stays.
      ed("NYW", "bcba", { gender_new: PATTERN_OPTIONS.bcba.gender_new[(0 + 2) % 3] }, "U-23"),
      ed("NYW", "bcba", { medicaid_id__ny: tag("E7a") }, "WD-2"),
      ed("NYW", "bcba", { cr_billing_hold_label: "Yes" }, "WD-3"),
      ed("COW", "bcba", { lba_licensure__ny: "Grad Permit" }, "CO-5"),
      manual("Run `node scripts/sandbox/create-test-records.mjs --grad-permit-link --set COW --write` (227 from the COW BCBA to COW BCBA 2); then part 2."),
      ed("COW", "deal", { important_information: tag("E7a") }, "CO-5", { note: "131308 = BCBA 2 name" }),
      ed("COW", "bt1", { location: "Colorado;New York" }, "CO-20"),
      ed("COW", "deal", { service__street_address: "200 Service Rd, Unit 80202" }, "CO-29"),
      ed("COW", "bcba", { location: "Colorado;New Mexico" }, "CO-22"),
      ed("NJW", "bt1", { location: "New Jersey;New York" }, "NJ-7"),
      ed("NJW", "deal", { hubspot_owner_id: "" }, "NJ-16", { note: "12/04: owner removed, 138851 cleared" }),
      ed("NJW", "bcba", { hubspot_owner_id: "" }, "B11-3", { note: "12/04: owner removed, 140495 cleared" }),
      caseTag("NYW", "E7a", "U-07, U-08, U-10, U-13, U-20"), caseTag("NJW", "E7a", "NJ-16")
    ] },
    "E7-RULES-b": { step: "E7.1 b", edits: [
      labels("NYW", "setLabels", "bcba", [ASSOC.outgoingSub], "U-11"),
      labels("NYW", "setLabels", "bt1", [ASSOC.primaryBt1, ASSOC.outgoingBt1], "U-09", { note: "131313 one name" }),
      ed("COW", "bcba", { lba_licensure__ny: "Yes" }, "CO-7, CO-21"),
      labels("COW", "addLabels", "bcba2", [ASSOC.supervising], "CO-4"),
      labels("COW", "addLabels", { set: "NJW", record: "bcba" }, [ASSOC.supervising], "LV-05"),
      ed("NJW", "bcba", { lba_licensure__ny: "Grad Permit" }, "LV-05"),
      manual("Run `node scripts/sandbox/create-test-records.mjs --grad-permit-link --set NJW --write`; then part 2."),
      caseTag("COW", "E7b1", "LV-05", { note: "(i) 136052 both names, 131308 the union" }),
      manual("Read `e2e-check.sh E7-RULES`; then part 3."),
      ed("NJW", "bcba", { lba_licensure__ny: "Yes" }, "LV-05"),
      caseTag("COW", "E7b2", "LV-05", { note: "(ii) 136052 and 131308 left out, warning grad_permit_mixed_supervising_bcba" }),
      manual("Read the run; then part 4 removes the NJW BCBA and COW BCBA 2 from the COW Case."),
      labels("COW", "setLabels", { set: "NJW", record: "bcba" }, [], "LV-05"),
      labels("COW", "setLabels", "bcba2", [], "LV-05"),
      caseTag("NYW", "E7b", "U-09, U-11"), caseTag("COW", "E7b3", "CO-4, CO-7")
    ] },
    "E7-RULES-c": { step: "E7.1 c", edits: [
      labels("NYW", "setLabels", "bcba", [ASSOC.sub, ASSOC.onLeave], "U-11, U-12", { note: "131308 = SUB name; On Leave never" }),
      labels("NYW", "addLabels", "bcba2", [ASSOC.outgoingSub, ASSOC.outgoingSupervising], "X02-4", { note: "131308 = the 217 name" }),
      labels("NYW", "removeLabels", "bcba", [ASSOC.sub], "X02-4", { note: "-> the 221 name" }),
      labels("NYW", "removeLabels", "bcba2", [ASSOC.outgoingSub], "X02-4", { note: "-> the 253 name" }),
      // Review 12/04 (M1): the Paused stage 1344955718 with case_status Cold (NY-W is Cold since U1): In-Active Client +
      // Paused 1052650, every other label of the 15-ID group removed.
      ed("NYW", "deal", { dealstage: stage("paused"), important_information: tag("E7c1") }, "U-16", { note: "In-Active Client 1121488 + Paused 1052650; the rest of the stage group removed" }),
      ed("NYW", "deal", { dealstage: before("E7-RULES-c") }, "U-16", { waitSeconds: 300 }),
      // CO-W is Warm since U1. src Change 4 (Zeke 12/04: "do what Sara asked in the meta data sheet"; caseStageLabels.mjs
      // forcesMainLabel): on Paused and Discharged the stage chooses the main label: In-Active Client whatever case_status
      // says; a Warm case_status only logs case_status_stage_mismatch. CO-13 is the Warm + Paused and Warm + Discharged row.
      ed("COW", "deal", { dealstage: stage("paused") }, "CO-13", { note: "In-Active Client 1121488 + Paused 1052650; Active Client 1125427 removed; warning case_status_stage_mismatch" }),
      ed("COW", "deal", { dealstage: stage("discharged") }, "CO-13", { waitSeconds: 300, note: "In-Active Client 1121488 + Discharged 1052647; Active Client 1125427 removed; warning case_status_stage_mismatch" }),
      ed("COW", "deal", { dealstage: before("E7-RULES-c") }, "CO-13", { waitSeconds: 300 }),
      ed("COW", "deal", { stateregion: "Brooklyn" }, "CO-31", { waitSeconds: 300 }),
      ed("COW", "deal", { stateregion: "Colorado" }, "CO-31", { waitSeconds: 300 }),
      ed("NYW", "bcba", { [STAGE_PROPERTY.bcba]: stage("bcbaPaused"), medicaid_id__co: tag("E7c1") }, "OBJ-021, BCBA-003"),
      ed("NYW", "bcba", { [STAGE_PROPERTY.bcba]: stage("bcbaHired"), medicaid_id__co: tag("E7c2") }, "OBJ-021, BCBA-003", { waitSeconds: 300 }),
      ed("NYW", "bcba", { [STAGE_PROPERTY.bcba]: before("E7-RULES-c") }, "OBJ-021", { waitSeconds: 300 }),
      // U-38: 12/11 pruning: Send to Onboarding is no longer cleared (no tick / untick tests); the home_apt update stays. BR12: the old
      // entered_in_centralreach statuses (no longer read) neither stop the updates nor deactivate anyone.
      ed("NYW", "bt1", { home_apt: tag("E7c1") }, "U-38"),
      ed("NYW", "bt1", { [OLD_EMPLOYEE_ENTRY]: "Yes - Generic", home_apt: tag("E7c2") }, "BR12", { waitSeconds: 300 }),
      ed("NYW", "bt1", { [OLD_EMPLOYEE_ENTRY]: "No- Made Inactive", home_apt: tag("E7c3") }, "BR12", { waitSeconds: 300 }),
      ed("NYW", "bt1", { [OLD_EMPLOYEE_ENTRY]: "" }, "BR12", { waitSeconds: 300 }),
      // NJ-19 / NJ-9 (the NJ-B BCBA / BT/RBT 1 Contact city): held in HELD-RECORD-FIRST (record first).
      // 12/02 Zeke: needs the NJ-B Case in CentralReach: runs only after E5-BACKUP passed (backup create after the wait).
      ed("NJB", "deal", { location_city: "Newark U2-6" }, "U2-6"),
      ed("NJW", "deal", { case_status: { $caseStatus: "Warm" } }, "NJ-8", { workflowValue: { case_status: "10.5 c NJ-8 (only if G0-15 finds no workflow)" } }),
      ed("NJW", "deal", { case_status: { $caseStatus: "Cold" } }, "NJ-8", { waitSeconds: 300, workflowValue: { case_status: "10.5 c NJ-8 (only if G0-15 finds no workflow)" } }),
      caseTag("NYW", "E7c", "U-11, U-12, X02-4, U-16"), caseTag("COW", "E7c", "CO-13, CO-31"), caseTag("NJB", "E7c", "U2-6"), caseTag("NJW", "E7c", "NJ-8")
    ] },
    "E7-RULES-d": { step: "E7.1 d", edits: [
      labels("NYW", "removeLabels", "bcba2", [ASSOC.outgoingSupervising], "U-14", { note: `131308 = 'Azure Test Supervising ${NYW_ROUND} U1 BCBA LBA'` }),
      labels("NYW", "setLabels", "bt1", [ASSOC.primaryBt1], "U-14"),
      labels("NYW", "setLabels", "bt2", [ASSOC.primaryBt2, ASSOC.potentialBt1], "U-14"),
      labels("NYW", "setLabels", { handmade: "U-44" }, [], "U-14"),
      labels("NYW", "addLabels", "bcba2", [ASSOC.onLeave], "LV-06"),
      ed("NYW", "deal", { description: tag("E7d") }, "LV-06", { note: "unmapped Deal property: label-only change, intakePoller run, update, no mapped value changed" }),
      ed("NYW", "guardianContact", { location: "New York", state_dropdown: "New York" }, "U-48"),
      // N10: written only when G0-15 shows no workflow owns case_status ($caseStatus); held while unread.
      ed("NYW", "deal", { case_status: { $caseStatus: "Warm" } }, "LV-40", { waitSeconds: 180, workflowValue: { case_status: "10.5 d LV-40 NY (only if G0-15 finds no workflow)" } }),
      ed("NYW", "deal", { case_status: { $caseStatus: "Cold" } }, "LV-40", { waitSeconds: 180, workflowValue: { case_status: "10.5 d LV-40 NY (only if G0-15 finds no workflow)" } }),
      ed("COW", "guardianContact", { location: "New York", state_dropdown: "New York" }, "LV-40"),
      ed("COW", "guardianContact", { location: "Colorado", state_dropdown: "Colorado" }, "LV-40", { waitSeconds: 300 }),
      ed("NJW", "deal", { case_status: { $caseStatus: "Warm" } }, "LV-40", { workflowValue: { case_status: "10.5 d LV-40 NJ (only if G0-15 finds no workflow)" } }),
      ed("NJW", "deal", { case_status: { $caseStatus: "Cold" } }, "LV-40", { waitSeconds: 180, workflowValue: { case_status: "10.5 d LV-40 NJ (only if G0-15 finds no workflow)" } }),
      { create: "X02-5-G2", row: "X02-5" },
      labels("NYW", "addLabels", { created: "X02-5-G2" }, [ASSOC.parentGuardian], "X02-5"),
      { created: "X02-5-G2", props: { phone: tag("E7d") }, row: "X02-5", crUnchanged: true },
      labels("COW", "addLabels", "bt2", [ASSOC.outgoingBt2], "X07b-1b"), caseTag("COW", "E7d1", "X07b-1b"),
      labels("COW", "removeLabels", "bt2", [ASSOC.outgoingBt2], "X07b-1b", { waitSeconds: 300 }), caseTag("COW", "E7d2", "X07b-1b"),
      labels("COW", "addLabels", "bcba2", [ASSOC.outgoingSupervising], "X07b-1b", { waitSeconds: 300 }), caseTag("COW", "E7d3", "X07b-1b"),
      caseTag("NYW", "E7d", "U-14, U-48, X02-5"), caseTag("NJW", "E7d", "LV-40")
    ] },
    "E7-STAGE": { step: "E7.2", edits: W_SETS.map((s) => ed(s, "deal", { dealstage: stage("firstThreeDays") }, "X07b-3b, CO-10")) },
    // Review 12/04 (S4): a stage with no workbook label, case_status set: the whole 15-ID stage group is removed and the
    // main label stays (from case_status). Held until GATE.stages.noLabelStage is read (--e2e-preflight lists them).
    "E7-STAGE-NOLABEL": { step: "E7.2b (12/04)", edits: [
      ed("NJW", "deal", { dealstage: stage("noLabelStage"), important_information: tag("E7n") }, "BR19 stage outside the label table",
        { note: "no stage label (every label of the 15-ID group removed); main label from case_status kept" }),
      manual("Read `e2e-check.sh E7-STAGE-NOLABEL`; then part 2 moves the Case back."),
      ed("NJW", "deal", { dealstage: before("E7-STAGE-NOLABEL") }, "BR19 stage outside the label table (back)")
    ] },
    "E7-RELABEL": { step: "E7.3", edits: [{ set: "NYW", record: "deal", row: "X01-2, BR17, STF-025, STF-052",
      hold: "Spec 10.6 E7-RELABEL (2) 'BCBA relabel [223] -> [229]' and its expectation '131314 blank, 144602 = BCBA name' contradict 10.5 E7-RULES a " +
        "('BCBA labels -> [253]': the BCBA holds no 223 after it) and 10.6 E8-SETUP ('BCBA 2 label [223] removed': BCBA 2 still holds 223, so 131314 cannot be blank). Which record is relabelled is not settled. UNBLOCKED BY: the plan worker's closed list for E7-RELABEL (which record, which labels before and after each of the five edits, and the 131314 / 144602 expectation of each), written into spec 10.6." }] },
    "E7-RACE": { step: "E7.4", edits: [
      caseTag("NYW", "E7r", "U-43", { beforePollTickSeconds: 90 }),
      ed("NYW", "bt1", { home_apt: tag("E7r") }, "LV-33")
    ] },
    // 12/04 (rule 3, as changed by Zeke later on 12/04: "only update the Care Coordinator based on what's read from
    // hubspot"): 138851 / 140495 mirror the record's hubspot_owner_id: the owner's first name, last name and email
    // (owners API); cleared only when the owner is removed (NJ-16, B11-3). There is no clear for a deactivated owner.
    "E7-OWNER": { step: "E7.5", edits: [
      ed("NYW", "bcba", { hubspot_owner_id: OWNER_CHANGE }, "B11-2", { note: "140495 = the new owner's three lines (owners API)" }),
      ed("NYW", "deal", { hubspot_owner_id: OWNER_CHANGE }, "C10 owner change", { note: "138851 = the new owner's three lines (owners API)" }),
      manual("Read `e2e-check.sh E7-OWNER` (run `--e2e-readback --only NYW` first: it reads the planned owners). Deactivated owner (sandbox " +
        "only, on Zeke's word at this step): part 2 puts the owner filled in GATE.open[\"E7-OWNER.deactivateOwner\"] on the NY-W Case and BCBA; " +
        "confirm with Zeke first that it is not the login he runs the sandbox with; then part 2."),
      ed("NYW", "bcba", { hubspot_owner_id: { $open: "E7-OWNER.deactivateOwner" } }, "B11 deactivated owner"),
      ed("NYW", "deal", { hubspot_owner_id: { $open: "E7-OWNER.deactivateOwner" } }, "C10 deactivated owner"),
      manual("Read the runs (that owner's three lines). Zeke deactivates that owner in the sandbox and reads back that GET /crm/v3/owners/<id> " +
        "answers 404 (and 200 with ?archived=true); then part 3."),
      // Review 12/04 (S2): read back first that HubSpot still holds the deactivated owner on the record (NOT PROVEN).
      ed("NYW", "bcba", { medicaid_id__ny: tag("E7od") }, "B11 deactivated owner", { note: DEACTIVATED_OWNER_NOTE, precondition: DEACTIVATED_OWNER_KEPT }),
      caseTag("NYW", "E7od", "C10 deactivated owner", { note: DEACTIVATED_OWNER_NOTE, precondition: DEACTIVATED_OWNER_KEPT }),
      manual("Read `e2e-check.sh E7-OWNER` after `--e2e-readback --only NYW`; Zeke reactivates the owner.")
    ] },
    // ---- E8 / E9 ----
    "E8-SETUP": { step: "E8.1", edits: [
      labels("NYW", "removeLabels", "bcba2", [ASSOC.ia], "U-15", { note: "131314 changes only by the sweep" }),
      ed("NJW", "bt1", { first_name: "" }, "LV-42", { error: true, expectsMissing: { fields: ["first_name"], outcome: "dailySweep run ends error, no CR write" } })
    ] },
    "E8-AT": { step: "E8.3", edits: [ed("COW", "bt1", { home_apt: tag("E8") }, "LV-04", { at: true })] },
    "E9-RESTORE": { step: "E9.3", edits: [
      manual("Zeke (CR screen) restores the CO-W BT/RBT 2 labels; then part 2."),
      ed("NJW", "bt1", { first_name: "Jane U1" }, "LV-42 restore", { expectsMissing: { fields: ["first_name"], outcome: "the restore itself fills it" } })
    ] },
    // ---- E10 / E11 ----
    "E10-FAIL": { step: "E10.1", edits: [
      manual("Zeke (CR screen) notes, then removes every label on the NJ-B client and on the NJ-B BT/RBT 1; then part 2."),
      // 12/02 Zeke: needs the NJ-B Case in CentralReach: runs only after E5-BACKUP passed (backup create after the wait).
      caseTag("NJB", "E10", "S8-3c", { error: true }),
      ed("NJB", "bt1", { home_apt: tag("E10") }, "S8-3", { error: true }),
      manual("Zeke restores both label sets as soon as 'Retries used up' shows, before the next poll (stop rule 13).")
    ] },
    "E11-ERR-A": { step: "E11.1", edits: [
      // U-24 and U-30 (WORKDAY_ID_MISMATCH) are held in HELD-WORKDAY-ESID (12/04); U-28 moved to E11-TERM (ruling a).
      // U-30 (WORKDAY_ID_MISMATCH) moved to HELD-WORKDAY-ESID (12/04: no test employee can hold a Workday ID as External System ID).
      ed("NYW", "deal", { ongoing_central_reach_provider_supplier: `Azure Test Supervising ${NYW_ROUND} BCBA` }, "U-14b"),
      ed("NJW", "guardianContact", { phone: "555-01" }, "C8 unreadable", { skip: true }),
      ed("NJW", "bcba", { personal_email: "azure-test-not-an-email" }, "B9", { skip: true }),
      // U-39 (the NJ-W BT/RBT 1 Contact phone "12345"): held in HELD-RECORD-FIRST (record first).
      ed("COW", "bt2", { test_record: "true" }, "U-29", { crUnchanged: true, expectsMissing: { fields: ["test_record"], outcome: "skipped test_record" } }),
      ed("COW", "bcba", { test_record: "true" }, "U-29", { crUnchanged: true, expectsMissing: { fields: ["test_record"], outcome: "skipped test_record" } }),
      ed("COW", "deal", { test_record: "true", important_information: tag("E11") }, "U-29b", { crUnchanged: true, expectsMissing: { fields: ["test_record"], outcome: "skipped test_record" } }),
      ed("COW", "bt1", { [STAGE_PROPERTY.bt]: stage("btTerminated"), home_apt: tag("E11") }, "U-35"),
      manual("Read the skip runs (C8 on the NJ-W Case, B9 on the NJ-W BCBA: status success, last_sync_error names the property, CentralReach keeps its value); then part 2 writes one good edit on each of them while the bad value is still there."),
      caseTag("NJW", "E11p", "C8 paired good edit"),
      ed("NJW", "bcba", { medicaid_id__nj: tag("E11p") }, "B9 paired good edit")
    ] },
    "E11-RESTORE-A": { step: "E11.1 restore", edits: [
      ed("NYW", "deal", { ongoing_central_reach_provider_supplier: before("E11-ERR-A") }, "restore U-14b"),
      ed("NJW", "guardianContact", { phone: before("E11-ERR-A") }, "restore C8"),
      ed("NJW", "bcba", { personal_email: before("E11-ERR-A") }, "restore B9"),
      ed("COW", "bt2", { test_record: "" }, "restore U-29", { expectsMissing: { fields: ["test_record"], outcome: "the restore clears it" } }),
      ed("COW", "bcba", { test_record: "" }, "restore U-29", { expectsMissing: { fields: ["test_record"], outcome: "the restore clears it" } }),
      ed("COW", "deal", { test_record: "" }, "restore U-29b", { expectsMissing: { fields: ["test_record"], outcome: "the restore clears it" } }),
      ed("COW", "bt1", { [STAGE_PROPERTY.bt]: stage("btResigned"), home_apt: tag("E11r") }, "X01-1, X07b-2")
    ] },
    // Ruling a (R4-9): U-28 after E11-RESTORE-A (test_record blank again), so its run is not skipped. Order: the
    // Terminated move first, read; back to the stage it held; read; then the X01-1 BCBA Resigned move from that
    // active stage. Each move starts from an active stage, so each row proves its own requirement.
    "E11-TERM": { step: "E11.1b", edits: [
      ed("COW", "bcba", { [STAGE_PROPERTY.bcba]: stage("bcbaTerminated"), medicaid_id__co: tag("E11t") }, "U-28"),
      manual("Read `e2e-check.sh E11-TERM` (U-28: the Terminated move sent as an update); then part 2 moves the BCBA back."),
      ed("COW", "bcba", { [STAGE_PROPERTY.bcba]: before("E11-TERM") }, "restore U-28"),
      manual("Read the run (back on its earlier stage); then part 3."),
      ed("COW", "bcba", { [STAGE_PROPERTY.bcba]: stage("bcbaResigned"), medicaid_id__co: tag("E11r") }, "X01-1, X07b-2", { waitSeconds: 300 })
    ] },
    "E11-ERR-B": { step: "E11.2", edits: [
      // 12/04 (rule 5.4): the checklist error is removed: a tick with a blank Workday ID is a success with the Q-070 line.
      ed("COW", "bcba", { [CHECKLIST.bcba]: CHECKLIST_WORKDAY, workday_id: "" }, "U-25", { note: `${CHECKLIST_TICK_NOTE}; 148668 kept (a blank is not sent)`,
        expectsMissing: { fields: ["workday_id"], outcome: "success, update sent, 148668 kept, Q-070 info line (12/04: was the checklist error)" } }),
      ed("NJW", "bt1", { [CHECKLIST.bt]: CHECKLIST_WORKDAY }, "U-31", { note: CHECKLIST_TICK_NOTE }),
      // 12/04 (rule 7): an off-format Workday ID is sent to 148668 with the warning workday_id_unexpected_format (was an error).
      ed("COW", "bt1", { workday_id: "651237" }, "U-34", { note: "success; 148668 = 651237; warning workday_id_unexpected_format (no value in the log)",
        expectsMissing: { fields: ["workday_id"], outcome: "off-format, sent with a warning (12/04: was the 7-digit error)" } }),
      ed("NYW", "deal", { ongoing_central_reach_provider_supplier: "" }, "U-14c", { crUnchanged: true }),
      ed("NJW", "bt2", { first_name: "" }, "X04-3", { error: true, expectsMissing: { fields: ["first_name"], outcome: "error: missing first name (update leg)" } })
    ] },
    "E11-RESTORE-B": { step: "E11.2 restore", edits: [
      ed("COW", "bcba", { [CHECKLIST.bcba]: "", workday_id: WORKDAY("COW", "bcba") }, "restore U-25", { expectsMissing: { fields: ["workday_id"], outcome: "the restore fills it" } }),
      ed("NJW", "bt1", { [CHECKLIST.bt]: "" }, "restore U-31"),
      ed("COW", "bt1", { workday_id: WORKDAY("COW", "bt1") }, "restore U-34", { expectsMissing: { fields: ["workday_id"], outcome: "the restore fills it" } }),
      ed("NYW", "deal", { ongoing_central_reach_provider_supplier: `Azure Test Supervising ${NYW_ROUND} U1` }, "restore U-14c"),
      ed("NJW", "bt2", { first_name: "Jill U1" }, "restore X04-3", { expectsMissing: { fields: ["first_name"], outcome: "the restore fills it" } })
    ] },
    "E11-FORCED-LV08": { step: "E11.3", edits: [
      manual("Zeke's go-ahead (forced): remove the custom-object read scope from the sandbox private app; other pushes paused; then part 2."),
      caseTag("NYW", "E11v8", "LV-08", { error: true }),
      ed("NYW", "bt1", { home_apt: tag("E11v8") }, "LV-08", { error: true }),
      manual("Read the runs (error, no CR write); Zeke restores the scope and reads it back (stop rule 13).")
    ] },
    "E11-FORCED-LV16": { step: "E11.3", edits: [
      manual("Zeke's go-ahead (Azure): HUBSPOT_CR_CONTACT_ID_PROPERTY = azt_missing_cr_id; read back; then part 2."),
      caseTag("COW", "E11v16", "LV-16", { error: true }),
      manual("Read the run; restore HUBSPOT_CR_CONTACT_ID_PROPERTY and read back (stop rule 13).")
    ] },
    "E11-FORCED-LV18": { step: "E11.3", edits: [
      ed("COW", "bcba", { date_of_birth: "02/30/1990" }, "BCBA-110", { skip: true }),
      // BT-084 (Zeke 12/04: the BT/RBT date of birth is on the record): an unreadable date is skipped on an update (Q8, 12/09): status success, CentralReach keeps its date.
      ...(BTRBT_DOB_VIA_CONTACT ? [] : [ed("NJW", "bt1", { date_of_birth: "01/05/90" }, "BT-084", { skip: true })]),
      // BT-088 (CO-W BT/RBT 2 Contact gender): held in HELD-RECORD-FIRST.
      ed("NJW", "deal", { phi_gender: { $g018: "caseGender" } }, "CASE-045", { skip: true }),
      ed("NJW", "bcba", { gender_new: { $g018: "bcbaGender" } }, "BCBA-098", { skip: true }),
      ed("COW", "guardianContact", { email: { $g018: "guardianEmail" } }, "CASE-050", { skip: true }),
      ed("NYW", "deal", { hours_bt_work_schedule_1: { $g018: "caseHoursText" } }, "CASE-112", { skip: true }),
      manual("Read the skip runs (status success, last_sync_error names the property, CentralReach keeps its value); then part 2 writes one good edit on each of those records while the bad value is still there."),
      ed("COW", "bcba", { medicaid_id__co: tag("E11q") }, "BCBA-110 paired good edit"),
      ...(BTRBT_DOB_VIA_CONTACT ? [] : [ed("NJW", "bt1", { home_apt: tag("E11q") }, "BT-084 paired good edit")]),
      caseTag("NJW", "E11q", "CASE-045 paired good edit"),
      ed("NJW", "bcba", { medicaid_id__nj: tag("E11q") }, "BCBA-098 paired good edit"),
      caseTag("COW", "E11q", "CASE-050 paired good edit"),
      caseTag("NYW", "E11q", "CASE-112 paired good edit")
    ] },
    // Q8-4 b (Zeke's word, 12/09 chat 7; 12/11): the malformed primary-email legs run. The record `email` is script-written
    // (record first, 11/25), so the bad value is set directly and restored in this same push. Q8: the bad email is skipped
    // (status success, last_sync_error names the property, CentralReach keeps its email) and the rest of the record is sent,
    // so a paired good edit is written while the bad value is still there (D-2026-12-09-18).
    "E11-FORCED-LV18-MAL": { step: "E11.3", edits: [
      // 12/02 Zeke (Q-058): the BCBA primary-email source is `ucaba_email_address` (BCBA-102 leg and its restore).
      ed("NYW", "bcba", { ucaba_email_address: "azure-test-not-an-email" }, "BCBA-102", { skip: true }),
      ed("NYW", "bt2", { email: "azure-test-not-an-email" }, "BT-078", { skip: true }),
      manual("Read the two skip runs (Q8: status success, last_sync_error names the property, CentralReach keeps its email); the paired good edits follow while the bad email is still there."),
      ed("NYW", "bcba", { medicaid_id__ny: tag("E11q") }, "BCBA-102 paired good edit"),
      ed("NYW", "bt2", { home_apt: tag("E11q") }, "BT-078 paired good edit"),
      manual("Read the paired runs (status success; the good value is in CentralReach: manual read, NOT PROVEN until read); then the restores."),
      ed("NYW", "bcba", { ucaba_email_address: before("E11-FORCED-LV18-MAL") }, "restore BCBA-102", { expectsMissing: { fields: ["ucaba_email_address"], outcome: "the restore fills it" } }),
      ed("NYW", "bt2", { email: before("E11-FORCED-LV18-MAL") }, "restore BT-078", { optionalBefore: true })
    ] },
    "E11-FORCED-LV19": { step: "E11.3", edits: [{ set: "COW", record: "deal", row: "LV-19",
      hold: "Run sheet E11.3 (line 264) names 'five property archives one at a time; CO-W records' but neither it nor spec 10.6 lists the five properties or the edit made in each window. UNBLOCKED BY: the five property names (object and internal name), the CO-W record and the one edit per window, and Zeke's go-ahead for each archive and its restore." }] },
    "E11-FORCED-LV25": { step: "E11.3", edits: [{ set: "COW", record: "bcba", row: "LV-25",
      hold: "Run sheet E11.3 (line 264) runs LV-25 on 'the U-29 records' (test_record true), but spec 10.6 E11-RESTORE-A (line 457) sets test_record back to blank before E11.3 (10.7 line 477), so nothing would be skipped by test_record. The records and their test_record state are not settled. UNBLOCKED BY: a ruling naming the LV-25 records and when test_record is set true and back (for example: LV-25 runs between E11-ERR-A and E11-RESTORE-A on the U-29 records), written into the run sheet E11.3 and spec 10.6." }] },
    "E11-FORCED-LV35": { step: "E11.3", edits: [
      manual("Zeke's go-ahead (Azure): SYNC_UPDATE_GATE_PROPERTY = none; read back; then part 2."),
      caseTag("NYW", "E11v35a", "LV-35"),
      manual("Read the run; set SYNC_UPDATE_GATE_PROPERTY back, then SYNC_RECORD_GATE_PROPERTY = azt_missing_gate; read back; then part 3."),
      caseTag("NYW", "E11v35b", "LV-35", { error: true }),
      manual("Read the run (fail closed); restore SYNC_RECORD_GATE_PROPERTY = sandbox_test_field and read back (stop rule 13).")
    ] },
    // ---- E12 to E15 ----
    "E12-RESTORE": { step: "E12.1", edits: [
      ed("COW", "bcba", { date_of_birth: before("E11-FORCED-LV18") }, "restore BCBA-110"),
      ...(BTRBT_DOB_VIA_CONTACT ? [] : [ed("NJW", "bt1", { date_of_birth: before("E11-FORCED-LV18") }, "restore BT-084")]),
      ed("NJW", "deal", { phi_gender: before("E11-FORCED-LV18") }, "restore CASE-045", { optionalBefore: true }),
      ed("NJW", "bcba", { gender_new: before("E11-FORCED-LV18") }, "restore BCBA-098", { optionalBefore: true }),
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
      manual("Read the four runs (skipped excluded_stage; NY-W twice: 1383894301, then 1332962645); then part 2 moves each Case back."),
      ...W_SETS.map((s) => ed(s, "deal", { dealstage: before("E12-LINKED") }, "CO-12", { expectsMissing: { fields: ["dealstage"], outcome: "moved back out of Cleanup" } })),
      ed("COW", "bt1", { [CHECKLIST.bt]: "Medicaid ID Claim Settings" }, "X04-4", { waitSeconds: 300 }),
      ed("COW", "bt1", { [CHECKLIST.bt]: `Medicaid ID Claim Settings;${CHECKLIST_WORKDAY}` }, "X04-1, X07a-3, CO-14", { waitSeconds: 300, note: CHECKLIST_TICK_NOTE }),
      ed("COW", "bt1", { apartment__work: tag("E12") }, "CO-14", { waitSeconds: 300 }),
      ed("COW", "bt1", { [CHECKLIST.bt]: "Medicaid ID Claim Settings" }, "CO-14", { waitSeconds: 300 }),
      ed("NYW", "bcba", { [CHECKLIST.bcba]: CHECKLIST_WORKDAY }, "NY-WD", { note: CHECKLIST_TICK_NOTE }),
      ed("NYW", "bcba", { medicaid_id__ny: tag("E12") }, "NY-WD", { waitSeconds: 300, note: CHECKLIST_TICK_NOTE }),
      ed("NYW", "bcba", { [CHECKLIST.bcba]: "" }, "WD-1", { waitSeconds: 300 }),
      ed("COW", "bcba", { lba_licensure__ny: "Grad Permit" }, "X06-1"),
      ed("COW", "bcba", { lba_licensure__ny: "Yes" }, "X06-1", { waitSeconds: 300 }),
      ed("NJW", "bt2", { location: "" }, "X06-2"),
      ed("NJW", "bt2", { location: before("E12-LINKED") }, "X06-2", { waitSeconds: 300 }),
      ed("NYW", "bt1", { workday_id: "" }, "U-37", { note: "success; 148668 kept (a blank Workday ID is never sent, 12/04)", expectsMissing: { fields: ["workday_id"], outcome: "148668 kept, External System ID unchanged" } }),
      ed("NYW", "bt1", { workday_id: WORKDAY("NYW", "bt1") }, "U-37", { waitSeconds: 300, expectsMissing: { fields: ["workday_id"], outcome: "the restore fills it" } }),
      ed("NYW", "deal", { [ENTRY.deal]: "", specific_home_location: PATTERN_OPTIONS.deal.specific_home_location[2] }, "U-18"),
      ed("NYW", "deal", { [ENTRY.deal]: "Insurance Card(s)" }, "U-18", { waitSeconds: 300 }),
      ed("NYW", "deal", { severity_level_clinical: "Level 3" }, "lines 75-76 (Meta 133826 '3')", { waitSeconds: 300 }),
      // Coverage fix 12/11 (must-fix 5; decision 35, Doc BT/RBT tab): TL3 U1c / U1d. A blank or other bt_rbt_type manages
      // no role label: the role labels CentralReach holds stay as read first; U1d adds warning unmapped_bt_rbt_type.
      // "BT to RBT" is a hidden sandbox option (sandbox read 12/09, G18). Restored in the same push.
      manual("TL3 U1c / U1d: read the NJ-W BT/RBT 1 role labels in CentralReach first (the baseline); then the next part."),
      ed("NJW", "bt1", { bt_rbt_type: "" }, "TL3 (U1c)", { note: "success; role labels = the baseline (none added or removed); state labels still managed; no warning" }),
      ed("NJW", "bt1", { bt_rbt_type: "BT to RBT" }, "TL3 (U1d)", { waitSeconds: 300, note: "success; role labels = the baseline; warning unmapped_bt_rbt_type" }),
      manual("Read both runs and the CentralReach role labels (equal to the baseline; FAIL if a role label was added or removed); then the restore."),
      ed("NJW", "bt1", { bt_rbt_type: before("E12-LINKED") }, "TL3 (U1c / U1d restore)", { waitSeconds: 300 })
    ] },
    "E12-UNLINK": { step: "E12.3", edits: [
      // 12/04: LV-11 and LV-10 (b) moved to HELD-WORKDAY-ESID (to be tested with Zeke's CentralReach employee).
      // LV-10 (a): the CR ID cleared on a linked employee with no Workday ID: found by its record ID, linked again.
      ...["bcba", "bt1"].map((r) => ed("NJW", r, { employee_id: "", [LINK_PROPERTY[r === "bcba" ? "bcba" : "bt"]]: "" }, "LV-10 (a)",
        { expectsMissing: { fields: ["employee_id"], outcome: "found by record ID, linked, employee_id written, no create" } })),
      manual("Read the runs (linked by record ID); then part 2."),
      ed("COW", "deal", { client_id_number: "", [LINK_PROPERTY.deal]: "" }, "LV-09", { crUnchanged: true, expectsMissing: { fields: ["client_id_number"], outcome: "the link cleared" } }),
      // 12/11 pruning: the creates-box untick / tick of LV-09 (TRG-077 half) and LV-12 (a), (b) are removed (Zeke 12/11 BB4
      // items 2 and 4). The creates box stays as the workflow ticked it, so the next edit finds the client by record ID.
      caseTag("COW", "E12u", "LV-09", { crUnchanged: true, expectsMissing: { fields: ["client_id_number"], outcome: "found by record ID, CR ID and link written back, update, no create POST" } }),
      manual("Read the runs of the clear and the edit (LV-09: found by record ID, CR ID and link written back, no create POST).")
    ] },
    "E13-BLANK-a": { step: "E13.1 a", edits: [ed("NYW", "deal", { home_apt: "", service__postal_code: "" }, "X07b-4")] },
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
    "E13-BLANK-c": { step: "E13.1 c", edits: [
      ed("NJW", "deal", { phi_first_name__cloned_: "" }, "X02-2", { error: true, expectsMissing: { fields: ["phi_first_name__cloned_"], outcome: "error, no CR call" } }),
      manual("Read the X02-2 run (error, no CR call); then part 2 restores it."),
      ed("NJW", "deal", { phi_first_name__cloned_: "Zeke U1" }, "X02-2", { expectsMissing: { fields: ["phi_first_name__cloned_"], outcome: "the restore fills it" } })
    ] },
    "E13-BLANK-d": { step: "E13.1 d", edits: [
      ed("NJW", "deal", { stateregion: "New Jersey", postal_code: "07103" }, "X02-6"),
      ed("NJW", "deal", { phi_date_of_birth: "" }, "LV-13", { waitSeconds: 300 }),
      ed("NJW", "deal", { case_status: { $caseStatus: "" } }, "LV-34", { waitSeconds: 300, workflowValue: { case_status: "10.6 E13-BLANK d LV-34 (only if G0-15 finds no workflow; N10)" },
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
      // U2-3-B and U2-3b-T carry Send to Onboarding = true in their create body (created at --e2e-handmade); LV-31-T
      // keeps it blank until the workflow has set active_cases_count (read back first).
      ...(BTRBT_DOB_VIA_CONTACT ? [hmEntered("U2-3b-T")] : []),
      hmEntered("LV-31-T", { precondition: { property: "active_cases_count", want: "set" } }),
      manual("Read `e2e-check.sh E13-SRC` (three creates, success); wait until each is linked (employee_id and the updates box set by the promote workflow); then part 3."),
      // 12/02 Zeke (Q-058): the BCBA primary-email source is `ucaba_email_address`, so U2-3 blanks that (not `email`).
      hm("U2-3-B", { ucaba_email_address: "" }, "U2-3 (the record ucaba_email_address blanked; record first)", { note: "CentralReach keeps its primary email (BCBA-104)" }),
      hm("U2-3b-T", { email: "" }, "U2-3b (the record email blanked; record first)", { note: "CentralReach keeps its primary email (BT-077)" }),
      hmCaseLabels("removeLabels", "LV-31-C", "LV-31-T", [ASSOC.primaryBt1], "LV-31 (source: the Case association)"),
      manual("Wait 2 minutes for Active Cases Sync; then part 4 (the script reads the LV-31 blank back and its workflow source before it writes)."),
      hm("U2-3-B", { medicaid_id__nj: tag("E13s") }, "U2-3", { note: "CentralReach keeps its primary email (BCBA-104)" }),
      hm("U2-3b-T", { home_apt: tag("E13s") }, "U2-3b", { note: "CentralReach keeps its primary email (BT-077)" }),
      hm("LV-31-T", { home_apt: tag("E13s") }, "LV-31", { precondition: { property: "active_cases_count", want: "blank" }, note: "Meta 147882 cleared (BT-106)" }),
      manual("Read `e2e-check.sh E13-SRC-BLANK`; then part 5 restores the sources."),
      hm("U2-3-B", { ucaba_email_address: before("E13-BLANK-SRC") }, "restore U2-3"), // 12/02 Zeke (Q-058)
      hm("U2-3b-T", { email: before("E13-BLANK-SRC") }, "restore U2-3b"),
      hmCaseLabels("addLabels", "LV-31-C", "LV-31-T", [ASSOC.primaryBt1], "restore LV-31")
    ] },
    "E15-P2": { step: "E15.1", edits: [
      manual("Zeke (HS screen) ticks centralreach_updates_only on U-44, LV-15 and LV-45R first (LV-45R made with --e2e-handmade --only LV-45R --write after E3); then part 2."),
      ed("COW", "deal", { client_id_number: { $readFrom: { set: "NYW", record: "deal" }, property: "client_id_number" } }, "CO-9, X07a-4",
        { error: true, expectsMissing: { fields: ["client_id_number"], outcome: "error CASE_CLIENT_ID_MISMATCH (the poller's run is X07a-4)" } }),
      manual("Read the CO-9 run; then part 3 restores the CO-W client ID."),
      ed("COW", "deal", { client_id_number: before("E15-P2") }, "CO-9"),
      hm("U-44", { employee_id: { $readFrom: { set: "NYW", record: "bt1" }, property: "employee_id", suffix: "x" } }, "U-44", { error: true, expectsMissing: { fields: ["employee_id"], outcome: "error (digits), no CR call" } }),
      hm("LV-15", { client_id_number: { $readFrom: { set: "NYW", record: "deal" }, property: "client_id_number", suffix: "x" } }, "LV-15", { error: true, expectsMissing: { fields: ["client_id_number"], outcome: "error (digits), no CR call" } }),
      ed("COW", "bcba", { employee_id: before("E12-UNLINK") }, "LV-10 (c)", { optionalBefore: true, expectsMissing: { fields: ["employee_id"], outcome: "the typed CR ID links it" } }),
      ed("NYW", "bt1", { employee_id: before("E12-UNLINK") }, "LV-10 (c)", { optionalBefore: true, expectsMissing: { fields: ["employee_id"], outcome: "the typed CR ID links it" } }),
      hm("LV-45R", { employee_id: { $readFrom: { set: "NJW", record: "bt2" }, property: "employee_id" } }, "LV-45R", { expectsMissing: { fields: ["employee_id"], outcome: "first run update with every mapped field, values unchanged in CR" } })
    ] },
    // Record first (Zeke 2026-11-25): every leg that changed an employee value on the script's employee Contact and
    // has no writable property on the record. Held here, in their own push, so they block nothing else.
    "HELD-RECORD-FIRST": { step: "held (record first, Zeke 2026-11-25)", edits: [
      ...W_SETS.flatMap((s) => [
        heldLeg(s, "bcba", `${s}-U1 (BCBA Contact fields)`, "the U1 address, apartment, city, state, ZIP and phone (E4-U1W)"),
        heldLeg(s, "bt1", BTRBT_DOB_VIA_CONTACT ? (s === "NYW" ? "NYW-U1, U2-5 (BT/RBT 1 Contact fields)" : `${s}-U1, U-33 (BT/RBT 1 Contact fields)`)
          : `${s}-U1 (BT/RBT 1 Contact fields)`,
          `the U1 address, city, state, ZIP, phone, gender and gender_employee${BTRBT_DOB_VIA_CONTACT ? (s === "NYW" ? ", and the date of birth blanked (U2-5)" : ", and the next-day date of birth") : ""} (E4-U1W)`),
        heldLeg(s, "bt2", `${s}-T2-U1 (BT/RBT 2 Contact fields)`, `the U1 address, city, state, ZIP, phone, gender and gender_employee${BTRBT_DOB_VIA_CONTACT ? " and the next-day date of birth" : ""} (E4-U1W)`)
      ]),
      heldLeg("NJB", "bcba", "NJ-19", 'the BCBA Contact city + " E7c" (E7-RULES-c)'),
      heldLeg("NJB", "bt1", "NJ-9", 'the BT/RBT 1 Contact city + " E7c" (E7-RULES-c)'),
      heldLeg("NJW", "bt1", "U-39, restore U-39", 'the BT/RBT 1 Contact phone "12345" (E11-ERR-A, a skip row) and its restore (E11-RESTORE-A)'),
      ...(BTRBT_DOB_VIA_CONTACT ? [heldLeg("NJW", "bt1", "BT-084, restore BT-084", 'the BT/RBT 1 Contact date of birth "01/05/90" (E11-FORCED-LV18, a skip row) and its restore (E12-RESTORE)')] : []),
      heldLeg("COW", "bt2", "BT-088, restore BT-088", "an unmappable BT/RBT 2 Contact gender (GATE.g018.contactGender; E11-FORCED-LV18, a skip row) and its restore (E12-RESTORE)"),
      heldLeg("NYW", "bcba", "U2-7b", "the BCBA Contact apartment blanked (E13-BLANK-b)")
    ] },
    // 12/04: the WORKDAY_ID_MISMATCH rows (the only rule 5.4 error left) need a CentralReach employee holding a Workday ID
    // as its External System ID. Held here, in their own push, so they block nothing else.
    "HELD-WORKDAY-ESID": { step: "to be tested (12/04, Zeke Message D)", edits: [
      { ...ed("COW", "bcba", { workday_id: "7354186" }, "U-24, K2", { error: true, note: "error WORKDAY_ID_MISMATCH, no update sent (BCBA-038)" }), hold: WORKDAY_ESID_HOLD },
      { ...ed("NYW", "bt1", { workday_id: "6512374" }, "U-30, WD-4", { error: true, note: "error WORKDAY_ID_MISMATCH, no update sent" }), hold: WORKDAY_ESID_HOLD },
      { ...ed("NJW", "bcba", { employee_id: "", [LINK_PROPERTY.bcba]: "", workday_id: WORKDAY("COW", "bcba") }, "LV-11",
        { error: true, note: "error CONFLICTING_EXTERNAL_IDS: the record-ID lookup and the Workday-ID lookup find two CentralReach employees" }), hold: WORKDAY_ESID_HOLD },
      manual("Read the runs; restore U-24 on the CO-W BCBA (the matrix step writes the restore); then part 2."),
      { ...ed("COW", "bcba", { employee_id: "", [LINK_PROPERTY.bcba]: "" }, "LV-10 (b)",
        { crUnchanged: true, note: "waiting \"A CentralReach employee already holds this Workday ID.\", no write: found by Workday ID only, no HubSpot holder" }), hold: WORKDAY_ESID_HOLD }
    ] }
  };
}
const heldLeg = (set, record, row, was) => ({ set, record, row, hold: recordFirstHold(was) });
export const PUSHES = Object.freeze(buildPushes());
export const RUN_ORDER = Object.freeze(Object.keys(PUSHES));
// Run sheet names that are a group of sub-pushes.
export const PUSH_GROUPS = Object.freeze({ "E7-RULES": ["E7-RULES-a", "E7-RULES-b", "E7-RULES-c", "E7-RULES-d"],
  "E13-BLANK": ["E13-BLANK-a", "E13-BLANK-b", "E13-BLANK-c", "E13-BLANK-d", "E13-BLANK-e"] });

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
export const objectOfRecord = (record) => ({ deal: "deal", bcba: "bcba", bcba2: "bcba", bt1: "bt", bt2: "bt",
  guardianContact: "contact" })[record];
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
// The edits of one part still to write: the part's non-manual edits, limited to one set with `only`, less
// every Entered edit the push log already holds for this push (an earlier run, e.g. the NY-W smoke
// `--e2e-push E3-ENTER-W --only NYW`): an Entered value is never written twice. When edits before the first
// remaining one were left out, its wait (the spacing after the previous set) is already over: dropped.
export function editsToWrite(pushId, partIndex, { only = null, log = null } = {}) {
  const part = pushParts(pushId)[partIndex - 1] ?? [];
  const applied = new Set((log?.entries ?? []).filter((x) => x.push === pushId).flatMap((x) => (x.edits ?? []).map((e) => String(e.idx))));
  const all = part.filter((e) => !e.manual);
  const alreadyEntered = all.filter((e) => e.entry && applied.has(e.idx));
  const edits = all.filter((e) => (!only || e.set === only) && !alreadyEntered.includes(e));
  if (edits[0]?.waitSeconds && edits[0] !== all[0]) edits[0] = { ...edits[0], waitSeconds: 0 };
  return { edits, alreadyEntered };
}
export const pushHolds = (pushId, gate = GATE) => pushParts(pushId).flat().flatMap((e) => (e.batch ?? [e]).flatMap((m) => editHolds({ ...m, set: m.set ?? e.set }, gate)
  .map((hold) => ({ row: m.row ?? e.row, hold }))));

// ---- Checks (run sheet "check" commands) ----
const R = (setId, record) => ({ set: setId, record });
const HM = (key, cr = "absent") => ({ handmade: key, cr });
const recordsOf = (setIds, records = null) => setIds.flatMap((s) => (records ?? pushedRecords(s)).filter((r) => pushedRecords(s).includes(r)).map((r) => R(s, r)));
const H = Object.freeze({
  createdByWorkflow: { kind: "createsByWorkflow" },
  promote: { kind: "promoteTiming", minutes: 15 },
  createsBlank: { kind: "createsBlank" },
  createsTickedNoCrId: { kind: "createsTickedNoCrId" },
  workflowSource: (property, workflow) => ({ kind: "workflowSource", property, workflow }),
  status: (...values) => ({ kind: "status", values }),
  // Q8 (12/09): an unreadable value on an update is skipped: this record's last_sync_status is success and last_sync_error
  // starts with the skip sentence (names properties, never values). Only the named record is judged.
  skipNote: (set, record) => ({ kind: "skipNote", set, only: [record] }),
  // A create's status per object (CREATE_STATUS): Case and employees success (12/04).
  createStatus: { kind: "status", byObject: CREATE_STATUS },
  // 12/04 re-enrolment check (createTimingProblems "webhook"): the CR ID first written after the creates box tick and
  // less than EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES after it, which no backup create can do. Employees only.
  createAfterTick: { kind: "createAfterTick", only: ["bcba", "bt1", "bt2"] },
  // A status with the exact last_sync_error text (written out here, not imported from src/; the test compares them).
  statusReason: (value, reason) => ({ kind: "statusReason", value, reason })
});
// The create timing judges (pure; create-test-records.mjs judge() calls them). tickIso: when centralreach_creates_only
// first became true; crIso: when the CR ID was first written. "webhook": created after the tick and less than the employee
// wait after it (the backup clock is the last modification, which the tick moves, so a poller / sweep create comes at
// least EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES after the tick: such a create FAILs). "backup": created at least the wait after
// the tick (a create before it did not wait). Returns the problems; [] = as expected.
export function createTimingProblems(mode, tickIso, crIso, waitMinutes = EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES) {
  const tick = Date.parse(tickIso ?? "");
  const cr = Date.parse(crIso ?? "");
  if (!Number.isFinite(tick)) return ["the creates box was never ticked"];
  if (!Number.isFinite(cr)) return ["the CR ID was never written (no create)"];
  if (cr <= tick) return ["the CR ID was written before the creates box tick"];
  const minutes = (cr - tick) / 60000;
  if (mode === "webhook" && minutes >= waitMinutes) return [`created ${minutes.toFixed(1)} min after the tick: a backup create (poller / sweep), not the webhook (re-enrolment did not send it)`];
  if (mode === "backup" && minutes < waitMinutes) return [`created ${minutes.toFixed(1)} min after the tick: before the ${waitMinutes}-minute employee backup wait`];
  return [];
}
// Re-review 12/04 (b): was re-enrolment exercised? The HubSpot timing judge proves a WEBHOOK created the employee, not
// that the create flow had to re-enrol. Read with az from the e2e-runs.kql rows of one record (columns runTime, source,
// outcome, gate, operation; kql/e2e-runs.kql:98, 104): "yes" only when a webhook run skipped by the creates gate comes
// BEFORE the webhook run that created it; when the first webhook already created it, re-enrolment is NOT PROVEN.
export const REENROL_READ_TEXT = "re-enrolment exercised: read the App Insights rows of this record (e2e-check.sh prints them; columns source, " +
  `outcome, gate, operation): YES only when a run with source ${WEBHOOK_SOURCE}, outcome skipped, gate create comes before the run with source ` +
  `${WEBHOOK_SOURCE}, operation create, outcome success; NOT PROVEN when the first ${WEBHOOK_SOURCE} run already created it (the first webhook arrived after the tick)`;
export function reenrolmentExercised(rows) {
  const webhook = (rows ?? []).filter((x) => x?.source === WEBHOOK_SOURCE).sort((a, b) => String(a.runTime).localeCompare(String(b.runTime)));
  const created = webhook.findIndex((x) => x.operation === "create" && x.outcome === "success");
  if (created < 0) return { exercised: "no", verdict: "FAIL", detail: "no webhook run created the employee" };
  const skippedFirst = webhook.slice(0, created).some((x) => x.outcome === "skipped" && /create/i.test(String(x.gate ?? "")));
  return skippedFirst
    ? { exercised: "yes", verdict: "PASS", detail: "a creates-gate skipped webhook run came before the creating webhook run" }
    : { exercised: "no", verdict: "NOT PROVEN", detail: "the first webhook run already created it: re-enrolment was not needed" };
}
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
export function statusReasonProblems(props, { value, reason }, crIdProperty) {
  const p = props ?? {};
  const problems = [];
  if ((p.last_sync_status || "blank") !== value) problems.push(`last_sync_status ${p.last_sync_status || "blank"}, expected ${value}`);
  if (String(p.last_sync_error ?? "").trim() !== reason) problems.push("last_sync_error differs");
  if (String(p[crIdProperty] ?? "").trim()) problems.push("a CR ID is present");
  return problems;
}
// nothingWritten (pure): the employee backup create not due: the integration wrote nothing on the record.
export function nothingWrittenProblems(props, crIdProperty) {
  const p = props ?? {};
  return ["last_sync_at", "last_sync_status", "last_sync_error", crIdProperty].filter((k) => String(p[k] ?? "").trim()).map((k) => `${k} is written`);
}
// 12/04 (rule 9): the last_sync_error a second record with a linked record's Workday ID gets.
export const ANOTHER_HUBSPOT_RECORD_LINKED_TEXT = "Another HubSpot record is already linked to this CentralReach employee.";
const W_ALL = recordsOf(W_SETS);
export const CHECKS = Object.freeze({
  // 12/04: the employees' createAfterTick is the re-enrolment check for Send to Onboarding = true by a later push, and
  // the "webhook create unaffected by the backup wait" row (created in less than the employee wait after the tick).
  "E3-W": { step: "create", records: W_ALL, hubspot: [H.createdByWorkflow, H.promote, H.createStatus, H.createAfterTick], kql: { since: "3h" } },
  // The NY-W smoke (E3-ENTER-W --only NYW): the same check on the four NY-W records only.
  "E3-NYW": { step: "create", records: recordsOf(["NYW"]), hubspot: [H.createdByWorkflow, H.promote, H.createStatus, H.createAfterTick], kql: { since: "3h" } },
  "E3-HM": { step: "E3-ENTER-HM", records: [...["CO-30", "X02-1", "X04-3a", "X04-3b", "X01-4", "X01-4b", "X01-4c", "X01-4d", "NJ-5", "Q8-4b", "Q8-4b-T", "X03-1a", "X03-1b", "DOB-B", "DOB-T"].map((k) => HM(k)),
    HM("LV-32a", "exists"), HM("LV-32b", "exists")], hubspot: [H.status("error", "skipped")], kql: { since: "2h" } },
  "E3-CR400": { step: "E3-CR400", records: ["CR-400-B", "CR-400-T", "CR-400-B2", "CR-400-T2"].map((k) => HM(k)), hubspot: [H.status("error")], kql: { since: "2h" } },
  // Coverage fix 12/11 (must-fix 6 b): the create with an unreadable optional value (one CentralReach employee).
  "E3-Q8OPT": { step: "E3-Q8OPT", records: [HM("Q8-OPT-B", "exists")], hubspot: [H.createdByWorkflow, H.status("success")], kql: { since: "2h" } },
  "E3-LV30": { step: "E3-LV30", records: [HM("HM-LV30", "exists")], hubspot: [H.status("error", "success")], kql: { since: "2h" } },
  "E4-BASE": { step: "create", records: recordsOf(["NYW"], ["deal", "bcba", "bt1"]), unmapped: "save", hubspot: [], kql: null },
  "E4-META": { step: "E4-META", records: recordsOf(["NYW"], ["deal", "bcba", "bt1"]), unmapped: "compare", hubspot: [H.status("success")], kql: { since: "1h" } },
  "E4-U1W": { step: "E4-U1W", records: W_ALL, unmappedRecords: recordsOf(["NYW"], ["deal", "bcba", "bt1"]), unmapped: "compare",
    // Record first (Zeke 2026-11-25): the U1 email is written by the script on the record, so no "mirror" source check.
    hubspot: [H.status("success"), H.workflowSource("ny_insurance_labels", "payor")], kql: { since: "3h" } },
  // 12/04: every Workday ID set by update ends success, 148668 = the value, External System ID still the HubSpot ID.
  "E4-WD": { step: "E4-WD", records: [R("NYW", "bcba"), R("NYW", "bt1"), R("COW", "bcba"), R("COW", "bt1")], hubspot: [H.status("success")], kql: { since: "1h" } },
  // 12/04 (rule 9): error ANOTHER_HUBSPOT_RECORD_LINKED, no CentralReach employee.
  "E4-DUPWD": { step: "E4-DUPWD", records: [HM("HM-DUPWD-B"), HM("HM-DUPWD-T")], hubspot: [H.statusReason("error", ANOTHER_HUBSPOT_RECORD_LINKED_TEXT)], kql: { since: "1h" } },
  "E4-LV07": { step: "E4-LV07", records: [R("COW", "deal")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E5-POLLON": { step: "E4-LV07", records: W_ALL, hubspot: [H.promote, H.status("success")], kql: { since: "1h" } },
  // 12/02, 12/04 Zeke: backup creates only after the waiting time. Read BEFORE the waits (E5_BACKUP_WAIT_TEXT b): the
  // NJ-B Case, BCBA and BT/RBT 1 are NOT created yet: creates box ticked, no CR ID, no create run (skipped
  // backup_create_not_due is acceptable); the two employees show nothing written by the integration (the employee
  // "backup create not due" row); the CentralReach "no CR record" lines are the expected result here.
  "E5-BACKUP-EARLY": { step: "E5-BACKUP", records: [R("NJB", "deal"), R("NJB", "bcba"), R("NJB", "bt1")],
    hubspot: [H.createsTickedNoCrId, { kind: "nothingWritten", only: ["bcba", "bt1"] }],
    kql: { since: sinceHours(Math.max(CASE_BACKUP_CREATE_WAIT_MINUTES, EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES) + 60) } },
  // 12/02, 12/04 Zeke: read AFTER the later clock + the longer wait + one poll cycle: the three NJ-B records created once
  // each, by the poller / sweep (the employee "backup create due" row; KQL source); the KQL window covers the wait plus an hour.
  // Re-review 12/04 (d): just before WH-503 closes, the NJ-B employees' backup clock again (a later value moves TE).
  "E5-BACKUP-CLOCK": { step: "E5-BACKUP", records: [R("NJB", "bcba"), R("NJB", "bt1")], hubspot: [{ kind: "clockRead" }], kql: null },
  "E5-BACKUP": { step: "E5-BACKUP", records: [R("NJB", "deal"), R("NJB", "bcba"), R("NJB", "bt1"), ...recordsOf(W_SETS, ["deal", "bcba", "bt1"])],
    hubspot: [H.status("success", "error"), H.workflowSource("staffing_status", "stageDetail"), { kind: "backupCreateAfterWait", only: ["bcba", "bt1"], set: "NJB" }],
    kql: { since: sinceHours(Math.max(CASE_BACKUP_CREATE_WAIT_MINUTES, EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES) + 60) } },
  // 12/02 Zeke: the retry read comes after the restore (E5.4), so its window covers the wait plus five hours.
  "E5-RETRY": { step: "E5-BACKUP", records: [...recordsOf(W_SETS, ["deal", "bcba", "bt1"]), R("NJB", "deal"), R("NJB", "bcba"), R("NJB", "bt1")], hubspot: [H.status("success", "error")], kql: { since: sinceHours(CASE_BACKUP_CREATE_WAIT_MINUTES + 300) } },
  "E5-UNTICK": { step: "E5-UNTICK", records: [R("NYW", "bcba")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E6-NEG": { step: "E6-U45", records: [HM("G-4"), HM("G-5"), HM("U-45a-C"), HM("U-45a-B"), HM("U-45a-T")],
    hubspot: [{ kind: "createsTickedNoCrId", only: ["U-45a-C", "U-45a-B", "U-45a-T"] }], kql: { since: "3h" } },
  "E6-LV26": { step: "E6-LV26", records: [HM("HM-LV26", "exists")], hubspot: [H.status("success")], kql: { since: "1h" } },
  // 12/02, 12/04 Zeke: the NJ-B Case, BCBA and BT/RBT 1 here and in E10-FAIL exist once E5-BACKUP passed (the backup
  // creates after the waits); these windows cover their own steps' runs, which come after it.
  "E7-RULES": { step: "E7-RULES-d", records: [...W_ALL, R("NJB", "deal"), R("NJB", "bcba"), R("NJB", "bt1")], hubspot: [H.status("success")], kql: { since: "4h" } },
  "E7-STAGE": { step: "E7-STAGE", records: recordsOf(W_SETS, ["deal"]), hubspot: [H.workflowSource("staffing_status", "stageDetail")], kql: { since: "1h" } },
  "E7-STAGE-NOLABEL": { step: "E7-STAGE-NOLABEL", records: [R("NJW", "deal")], hubspot: [H.status("success")], kql: { since: "1h" } },
  "E7-RELABEL": { step: "E7-RELABEL", records: [R("NYW", "deal")], hubspot: [], kql: { since: "2h" } },
  "E7-RACE": { step: "E7-RACE", records: [R("NYW", "deal"), R("NYW", "bt1")], hubspot: [H.status("success")], kql: { since: "1h" } },
  // 12/04: the Care Coordinator follows hubspot_owner_id (owners API); compared in CentralReach on C10 / B11.
  "E7-OWNER": { step: "E7-OWNER", records: [R("NYW", "bcba"), R("NYW", "deal")], hubspot: [H.status("success")], kql: { since: "2h" } },
  "E9-SWEEP": { step: "E8-AT", records: [R("NYW", "deal"), R("NJW", "deal"), R("COW", "bt2"), R("COW", "bt1"), R("NJW", "bt1"), R("NYW", "bcba")], hubspot: [H.status("success", "error")], kql: { since: "30h" } },
  "E9-0500": { step: "E8-AT", records: recordsOf(W_SETS, ["deal"]), hubspot: [H.workflowSource("staffing_status", "dailyCounter")], kql: { since: "6h" } },
  "E9-RESTORE": { step: "E9-RESTORE", records: [R("NJW", "bt1"), R("COW", "bt2")], hubspot: [H.status("success")], kql: { since: "2h" } },
  "E10-FAIL": { step: "E10-FAIL", records: [R("NJB", "deal"), R("NJB", "bt1")], hubspot: [H.status("error")], kql: { since: "8h" } },
  "E11-ERR-A": { step: "E11-ERR-A", records: [R("NYW", "bcba"), R("NYW", "bt1"), R("NYW", "deal"), R("NJW", "deal"), R("NJW", "bcba"), R("NJW", "bt1"), R("COW", "bt2"), R("COW", "bcba"), R("COW", "deal"), R("COW", "bt1")], hubspot: [H.status("skipped", "success"), H.skipNote("NJW", "deal"), H.skipNote("NJW", "bcba")], kql: { since: "2h" } },
  "E11-RESTORE-A": { step: "E11-RESTORE-A", records: recordsOf(["NYW", "NJW", "COW"]), hubspot: [H.status("success")], kql: { since: "2h" } },
  "E11-TERM": { step: "E11-TERM", records: [R("COW", "bcba")], hubspot: [H.status("success")], kql: { since: "1h" } },
  // Q8 skip rows (BCBA-110, BT-084, CASE-045, BCBA-098, CASE-050, CASE-112): success plus the skip sentence on each record.
  "E11-FORCED-LV18": { step: "E11-FORCED-LV18", records: [R("COW", "bcba"), ...(BTRBT_DOB_VIA_CONTACT ? [] : [R("NJW", "bt1")]), R("NJW", "deal"), R("NJW", "bcba"), R("COW", "deal"), R("NYW", "deal")],
    hubspot: [H.status("success"), H.skipNote("COW", "bcba"), ...(BTRBT_DOB_VIA_CONTACT ? [] : [H.skipNote("NJW", "bt1")]), H.skipNote("NJW", "deal"), H.skipNote("NJW", "bcba"), H.skipNote("COW", "deal"), H.skipNote("NYW", "deal")], kql: { since: "2h" } },
  "E11-FORCED-MAL": { step: "E11-FORCED-LV18-MAL", records: [R("NYW", "bcba"), R("NYW", "bt2")], hubspot: [H.status("success"), H.skipNote("NYW", "bcba"), H.skipNote("NYW", "bt2")], kql: { since: "2h" } },
  "E11-ERR-B": { step: "E11-ERR-B", records: [R("COW", "bcba"), R("NJW", "bt1"), R("COW", "bt1"), R("NYW", "deal"), R("NJW", "bt2")], hubspot: [H.status("error", "success")], kql: { since: "2h" } },
  "E11-RESTORE-B": { step: "E11-RESTORE-B", records: [R("COW", "bcba"), R("NJW", "bt1"), R("COW", "bt1"), R("NYW", "deal"), R("NJW", "bt2")], hubspot: [H.status("success")], kql: { since: "2h" } },
  "E11-FORCED": { step: "E11-FORCED-LV35", records: recordsOf(["NYW", "COW", "NJW"]), hubspot: [H.status("error", "success")], kql: { since: "6h" } },
  "E12-RESTORE": { step: "E12-RESTORE", records: W_ALL, hubspot: [H.status("success")], kql: { since: "2h" } },
  "E12-LINKED": { step: "E12-LINKED", records: [...recordsOf(W_SETS, ["deal"]), R("COW", "bt1"), R("NYW", "bcba"), R("NYW", "bt1"), R("COW", "bcba"), R("NJW", "bt2"), R("NJW", "bt1")], hubspot: [], kql: { since: "3h" } },
  "E12-UNLINK": { step: "E12-UNLINK", records: [R("NJW", "bcba"), R("NJW", "bt1"), R("NYW", "bt1"), R("COW", "deal")], hubspot: [], kql: { since: "3h" } }, // 12/11 pruning review: the NJ-W Case and the CO-W BCBA left with LV-12
  "E13-BLANK": { step: "E13-BLANK-e", records: [R("NYW", "deal"), R("NYW", "bcba"), R("NYW", "bt1"), R("NJW", "deal"), R("COW", "deal"), R("COW", "bt1")], unmappedRecords: [R("NYW", "bcba")], unmapped: "compare", hubspot: [H.status("success", "error")], kql: { since: "3h" } },
  // M5 source-driven blanks: the dedicated records created and linked, then the blanks read in CentralReach.
  "E13-SRC": { step: "E13-BLANK-SRC", records: [HM("U2-3-B", "exists"), HM("U2-3b-T", "exists"), HM("LV-31-T", "exists")], hubspot: [H.status("success")], kql: { since: "2h" } },
  "E13-SRC-BLANK": { step: "E13-BLANK-SRC", records: [
    { ...HM("U2-3-B", "exists"), expect: { core: { primaryEmail: "kept" } } },
    { ...HM("U2-3b-T", "exists"), expect: { core: { primaryEmail: "kept" } } },
    { ...HM("LV-31-T", "exists"), expect: { meta: { 147882: "" } } }], hubspot: [H.status("success")], kql: { since: "2h" } },
  "E14-HISTORYLOG": { step: "E13-BLANK-e", records: [], hubspot: [{ kind: "historyLog" }], kql: null },
  "E15-P2": { step: "E15-P2", records: [R("COW", "deal"), HM("U-44"), HM("LV-15"), R("COW", "bcba"), R("NYW", "bt1"), HM("LV-45R", "exists")], hubspot: [H.status("error", "success")], kql: { since: "3h" } }
});
export function checkIds(pattern) {
  if (!pattern.endsWith("*")) {
    if (!CHECKS[pattern]) throw new Error(`Unknown check ${pattern}. Known: ${Object.keys(CHECKS).join(", ")}`);
    return [pattern];
  }
  const ids = Object.keys(CHECKS).filter((id) => id.startsWith(pattern.slice(0, -1)));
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
    associations: v.associations, credentials: v.credentials, employeeContactDob: v.employeeContactDob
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
        state[e.record][prop] = value;
      }
      if (e.props?.$payorU1) state.credentials = CREDENTIAL_PLAN_U1(setId);
    }
  }
  return { state, unknown, step: target };
}
function resolveValue(raw, key, resolved) {
  if (raw && typeof raw === "object") {
    if ("$caseStatus" in raw) return GATE.caseStatusSetByWorkflow === false ? raw.$caseStatus : resolved[key];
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
  if (c.status === "owner") return skip(`owner ${ownerId} is not the test owner (names not saved): compare the three lines by hand (hash only)`);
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
// The staffing label expected: none on a rule-8 stage with a filled case_status, else the staffing_status label.
export const expectedStaffingLabels = (stageId, caseStatus, staffingValue) =>
  (!isBlank(caseStatus) && isInactiveOnly(stageId)) || !LABELS.staffing[trimmed(staffingValue)] ? [] : [LABELS.staffing[trimmed(staffingValue)]];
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
// saved in e2e-hubspot-state.json, spec 5.2). Falls back to the model only when no workflow owns it.
function heldValue(ctx, record, prop, modelled) {
  const v = ctx.hubspotState?.[record]?.[prop];
  if (v !== undefined) return { value: v };
  if (prop === "case_status" && GATE.caseStatusSetByWorkflow === false) return { value: modelled };
  return null;
}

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
    C36: !referral ? skip("the Guardian's how_did_you_hear_about_us_ is blank: the Case referral_source may hold an older value; compare by hand")
      : [meta(126222, referral.toLowerCase() === "other" ? (referralOther || "Other") : referral, ["guardianContact.how_did_you_hear_about_us_", "guardianContact.other___hear_about_us_"])],
    C37: ctx.ids?.deal ? [meta(138702, recordLink(TYPES.deal, ctx.ids.deal), [])] : skip("no HubSpot ID"),
    C38: skip("open (O-19)"),
    CL1: [labelRow(stateLabel ? [stateLabel] : [], [LABELS.client.NY, LABELS.client.CO, LABELS.client.NJ], ["guardianContact.location"])],
    CL2: [labelRow(HOME_LOCATIONS.includes(location) ? [LABELS.client.home] : [], [LABELS.client.home], ["deal.specific_home_location"])],
    // 12/04 (Zeke, later): a blank case_status leaves the main label as the client holds it (kept from before).
    CL3: caseStatus ? [isBlank(caseStatus.value) ? keptLabels([LABELS.client.active, LABELS.client.inactive], ["deal.case_status"])
      : labelRow(mainLabelStatus(d.dealstage, caseStatus.value) === "Warm" ? [LABELS.client.active] : mainLabelStatus(d.dealstage, caseStatus.value) === "Cold" ? [LABELS.client.inactive] : [],
        [LABELS.client.active, LABELS.client.inactive], ["deal.case_status", "deal.dealstage"])]
      : skip("case_status is set by a workflow (or G0-15 not read): run --e2e-status for this check first (it saves the HubSpot value)"),
    CL4: staffing && (caseStatus || !isInactiveOnly(d.dealstage))
      ? [labelRow(expectedStaffingLabels(d.dealstage, caseStatus?.value, staffing.value), LABELS.staffingGroup, [])]
      : skip(staffing ? "case_status not read on a Disqualified / Closed Lost Case (rule 8): run --e2e-status for this check first"
        : "staffing_status is set by the Stage Detail workflow: run --e2e-status for this check first (it saves the HubSpot value)"),
    CL5: [labelRow([], ctx.handLabels ? LABELS.funding.filter((id) => id !== 1082497) : LABELS.funding, [])],
    CL6: [labelRow([LABELS.client.all], [LABELS.client.all], [])],
    // 12/04: the Case stage labels (Docs CL-06 to CL-24), one group of 15 IDs, from dealstage; while case_status is
    // blank the group is not managed: the labels held stay (the stage is then not a source).
    "BR19 (Case stage labels, Docs CL-06 to CL-24)": caseStatus
      ? [isBlank(caseStatus.value) ? keptLabels(CASE_STAGE_LABEL_GROUP, ["deal.case_status"])
        : labelRow(expectedStageLabels(d.dealstage, caseStatus.value), CASE_STAGE_LABEL_GROUP, ["deal.dealstage", "deal.case_status"])]
      : skip("case_status is set by a workflow (or G0-15 not read): run --e2e-status for this check first (it saves the HubSpot value)")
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
    B4: [core("primaryEmail", b.ucaba_email_address, ["bcba.ucaba_email_address"], "ci")],
    B5: [core("dateOfBirth", dob, ["bcba.date_of_birth"], "date")],
    B6: [core("gender", genderWord(b.gender_new), ["bcba.gender_new"], "gender")],
    B7: c ? [core("addressLine1", c.address, ["bcbaContact.address"]), core("addressLine2", c.apartment, ["bcbaContact.apartment"]), core("city", c.city, ["bcbaContact.city"]),
      core("stateProvince", stateCodeOf(c.state_dropdown) ?? "", ["bcbaContact.state_dropdown"], "state"), core("zipPostalCode", c.zip, ["bcbaContact.zip"]),
      core("phoneCell", phoneDigits(c.phone), ["bcbaContact.phone"], "digits")] : skip(CONTACT_SYNCED_SKIP),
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
    BL3: skip("deferred (Zeke 2026-11-23): no New Mexico label"),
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
    const dob = c ? textDateToIso(c.date_of_birth) ?? "" : textDateToIso(t.date_of_birth ?? state.employeeContactDob?.[key]) ?? "";
    const src = (p) => `${key}.${p}`;
    const csrc = (p) => `${key}Contact.${p}`;
    const count = ctx.hubspotState?.[key]?.active_cases_count ?? (ctx.isCreate ? ctx.roundFile?.report?.[key]?.activeCasesCount : undefined);
    return {
      T1: screen("contact form: CR screen"),
      T2: [core("externalSystemId", ctx.externalId, []), core("firstName", t.first_name, [src("first_name")]), core("lastName", t.last_name, [src("last_name")]),
        core("primaryEmail", t.email, [src("email")], "ci"), core("dateOfBirth", dob, [c ? csrc("date_of_birth") : t.date_of_birth !== undefined ? src("date_of_birth") : `employeeContactDob.${key}`], "date")],
      "T2 (Workday ID 148668)": [meta(148668, trimmed(t.workday_id), [src("workday_id")])],
      T3: c ? [core("gender", genderWord(c.gender), [csrc("gender")], "gender")] : skip(CONTACT_SYNCED_SKIP),
      T4: c ? [core("addressLine1", c.address, [csrc("address")]), core("city", c.city, [csrc("city")]),
        core("stateProvince", stateCodeOf(c.state_dropdown) ?? "", [csrc("state_dropdown")], "state"),
        core("zipPostalCode", c.zip, [csrc("zip")]), core("phoneCell", phoneDigits(c.phone), [csrc("phone")], "digits")] : skip(CONTACT_SYNCED_SKIP),
      T5: [core("addressLine2", t.home_apt, [src("home_apt")])],
      T6: [meta(133819, workAddress, ["street_address__work_", "apartment__work", "city__work_", "state__work_", "postal_code__work_"].map(src))],
      T7: count !== undefined && count !== null ? [meta(147882, String(count), [])]
        : skip("active_cases_count is set by the Active Cases Sync workflow (G0-14): run --e2e-status for this check first"),
      T8: ctx.ids?.[key] ? [meta(138703, recordLink(TYPES.bt, ctx.ids[key]), [])] : skip("no HubSpot ID"),
      T9: skip("held (Zeke 2026-11-23): BT/RBT personal email (O-51)"),
      "B11-5 (no 140495 on a BT/RBT)": [meta(140495, "", [], "coordinator")],
      TL1: [labelRow(codes.map((s) => LABELS.employee[s]), [LABELS.employee.NY, LABELS.employee.CO, LABELS.employee.NJ], [src("location")])],
      TL2: skip("deferred (Zeke 2026-11-23): no Virginia label"),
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
  const isCreate = at.step === "create";
  const afterU1 = !isCreate && RUN_ORDER.indexOf(at.step) >= RUN_ORDER.indexOf("E4-U1W");
  const fullCtx = {
    ...ctx, ids, isCreate,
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
  for (const [id, list] of Object.entries(rows)) {
    if (!Array.isArray(list) || !list[0]?.keepFromBefore) continue;
    const steps = ["create", ...(target === "create" ? [] : RUN_ORDER.slice(0, RUN_ORDER.indexOf(target)).filter((p) => flatEdits(p).some((e) => e.set === setId)))];
    let held = [];
    for (const st of steps) {
      const earlier = rowsAtStep(setId, record, st, ctx).rows[id];
      const row = Array.isArray(earlier) ? earlier[0] : earlier;
      if (row?.type === "labels" && !row.keepFromBefore) held = row.want;
      else if (row?.type !== "labels") held = null; // that step's labels are unknown (a value resolved at push time)
    }
    rows[id] = held === null ? [skip(`labels held unchanged (case_status blank), but an earlier step's labels are unknown; compare with the last read by hand`)]
      : [{ ...list[0], want: [...held] }];
  }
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
// 12/04 rows NJ-WD and NJ-WD (BT/RBT 1): typed by hand at E12.4, set by no push.
export const MANUAL_WORKDAY_VALUES = Object.freeze({ "NJW.bcba": "1938204", "NJW.bt1": "2847316" });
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
export function preconditionProblems(pre, value, history = [], ownSource = null, gate = GATE) {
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
  else if (ownSource && src === ownSource) problems.push(`${pre.property} was last set by this script's own source (${src}), not by a workflow`);
  return problems;
}

// ---- Push log intents (should-fix S2) ----
// Every write is logged as an intent BEFORE it is sent and marked done after. An intent never marked done is
// a write whose answer was lost: it may or may not have landed. An Entered intent is never written again; any
// other pending intent refuses the part until the tester resolves it by hand.
export const pendingIntents = (pushId, log) => (log?.entries ?? []).filter((x) => x.push === pushId)
  .flatMap((x) => (x.edits ?? []).filter((e) => e.status === "intent").map((e) => ({ ...e, part: x.part })));

// ---- After an Entered write (should-fix S1) ----
// A FAIL here stops the rest of the part: the next Entered is never written after a creates-box or run FAIL.
export function enteredStopReason({ tick, run }) {
  if (!tick?.ok) return `the creates workflow did not tick ${CREATES_BOX}${tick?.detail ? ` (${tick.detail})` : ""}`;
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
  client_id_number: { pushes: ["E12-UNLINK", "E15-P2", "HELD-WORKDAY-ESID"], source: "E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md:463 (E12-UNLINK) and :469 (E15-P2)" },
  employee_id: { pushes: ["E12-UNLINK", "E15-P2", "HELD-WORKDAY-ESID"], source: "E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md:463 (E12-UNLINK) and :469 (E15-P2)" },
  ...Object.fromEntries(Object.values(LINK_PROPERTY).map((p) => [p, { pushes: ["E12-UNLINK", "HELD-WORKDAY-ESID"], source: "E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md:463 (E12-UNLINK: the link cleared with the CR ID)" }]))
});
// S7: properties no workflow may own for the script's stage moves; --e2e-preflight FAILs if a read flow sets one.
export const STAGE_PROPERTIES_SCRIPT_WRITES = Object.freeze(["dealstage", "hs_pipeline_stage"]);
