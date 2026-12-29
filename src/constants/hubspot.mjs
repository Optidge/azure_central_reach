export const HUBSPOT_OBJECTS = {
  DEAL: "deal",
  CONTACT: "contact",
  BT_RBT: "bt_rbt",
  BCBA: "bcba"
};

// The HubSpot object type ID of a Case (a Deal). The same in the sandbox and in production
// (BUILD-PLAN section 3, IDs). Used to build the link to the Case record.
export const HUBSPOT_CASE_OBJECT_TYPE_ID = "0-3";

export const HUBSPOT_DEAL_PROPERTIES = {
  STAGE: "dealstage",
  PIPELINE: "pipeline"
};

export const HUBSPOT_EMPLOYEE_TYPES = {
  BT_RBT: "bt_rbt",
  BCBA: "bcba"
};

export const HUBSPOT_EMPLOYEE_TYPE_SET = new Set(Object.values(HUBSPOT_EMPLOYEE_TYPES));

// OUT OF DATE (marked 2026-12-27): the next comment describes placeholders made before 12/22. Now nobody is
// created without one of these values and everyone enters Active (src/lib/syncEligibility.mjs). Since 12/19
// an update keeps CentralReach's primary email, so filling the United Care email no longer switches it.
// The 12/22 rules use the BT/RBT start date names below; whether Sara has confirmed them is not recorded here.
// Danny item 4 (12/11; Zeke QU a, QV a): the property that makes a created employee Active. An
// employee the integration creates without one is set Inactive in CentralReach, and set Active once
// any of these is filled (src/lib/placeholderActivation.mjs). This is the only place they are named.
// BT/RBT: a confirmed start date (sandbox names; Sara's final choice is PENDING).
// BCBA, Zeke 12/14: the United Care email, `ucaba_email_address` (was `bcba_informed_start_date`).
// A BCBA without it is created from `email` (buildEmployeePayload.mjs) and set Inactive; filling it
// with a valid email sets the BCBA Active and switches the CentralReach primary email to it, in one PUT.
export const EMPLOYEE_START_DATE_PROPERTIES = Object.freeze({
  [HUBSPOT_EMPLOYEE_TYPES.BCBA]: Object.freeze(["ucaba_email_address"]),
  [HUBSPOT_EMPLOYEE_TYPES.BT_RBT]: Object.freeze([
    "final_confirmed_start_date_1",
    "final_confirmed_start_date_2"
  ])
});

// OUT OF DATE (marked 2026-12-27): since 12/18 this signal deactivates BCBAs only, and since 12/22 a change of
// `entered_in_centralreach` to "Yes" can set a person Active again (src/lib/employeeStatus.mjs).
// The Inactive signal (Zeke 12/11, S6): the BCBA and BT/RBT property `inactive` = "Inactive", set
// by the HubSpot "Make Inactive" flows on Disqualified / Terminated / Resigned. A linked employee
// that carries it is set Inactive in CentralReach and never re-activated by the integration
// (src/lib/placeholderActivation.mjs).
export const EMPLOYEE_INACTIVE_SIGNAL = Object.freeze({
  property: "inactive",
  value: "Inactive"
});

// OUT OF DATE (marked 2026-12-27): the BCBA option list below is from 12/19. Production has had the BCBA option
// "No- Made Inactive" since (read 12/23); the sandbox still had only "Yes" then.
// Zeke 12/18: the BCBA and BT/RBT property `entered_in_centralreach` (BT/RBT "Entered in Central
// Reach", BCBA "Enter BCBA in CentralReach"). Stored option values, read 12/19 in sandbox 52311591
// and production 50317927:
//   BT/RBT: "Yes" (label "Yes - Active" / "Active"), "Yes - Generic", "No- Made Inactive".
//   BCBA:   "Yes" only. "Yes - Generic" and "No- Made Inactive" are not options of the BCBA
//           property, so the integration does not write "Yes - Generic" to a BCBA
//           (ENTERED_IN_CENTRALREACH_WRITABLE below). For a BCBA to be made Inactive from HubSpot,
//           the property needs an option with the stored value "No- Made Inactive".
// 12/22: this property is the Active / Inactive status. "Yes" is Active and "No- Made Inactive" is
// Inactive; a change between them is sent to CentralReach (src/lib/employeeStatus.mjs). While
// Inactive, a linked employee gets no other update (src/lib/syncEligibility.mjs).
// "Yes - Generic" / "Yes": written by the integration for a placeholder it creates and for its
// activation (src/lib/enteredInCentralReach.mjs). The integration never writes "No- Made Inactive".
export const ENTERED_IN_CENTRALREACH = Object.freeze({
  property: "entered_in_centralreach",
  ACTIVE: "Yes",
  GENERIC: "Yes - Generic",
  MADE_INACTIVE: "No- Made Inactive"
});

// The values the integration may write, per employee type: only options the property holds.
// Add "Yes - Generic" to the BCBA list once the BCBA property has that option.
export const ENTERED_IN_CENTRALREACH_WRITABLE = Object.freeze({
  [HUBSPOT_EMPLOYEE_TYPES.BT_RBT]: Object.freeze([
    ENTERED_IN_CENTRALREACH.ACTIVE,
    ENTERED_IN_CENTRALREACH.GENERIC
  ]),
  [HUBSPOT_EMPLOYEE_TYPES.BCBA]: Object.freeze([ENTERED_IN_CENTRALREACH.ACTIVE])
});

// Guide Requirement 2: skip a Case in these Client Pipeline stages for create and update,
// regardless of Active status or CR ID. Same ids in production 50317927 and sandbox 52311591
// (sandbox read 2026-11-16).
export const CASE_EXCLUDED_STAGE_IDS = Object.freeze([
  "1383894301", // Prior Service Cleanup
  "1383894303", // Prior In Process Cleanup
  "1383894302", // Contact Only Cleanup
  "1332962645" // Lost in the Shuffle
]);

// The Case create signal (12/22): "When the case reaches Intake Complete." Client Pipeline stage
// 1213733979, the same ID in production 50317927 and sandbox 52311591. HubSpot fills the "Date
// entered" property of a stage when a Case enters it and keeps it when the Case moves on, so a Case
// that already left Intake Complete still counts as having reached it. It replaces
// enter_in_central_reach contains Yes, which the code no longer reads.
export const CASE_CREATE_STAGE_ID = "1213733979";
export const CASE_CREATE_REACHED_PROPERTY = `hs_v2_date_entered_${CASE_CREATE_STAGE_ID}`;
// The BCBA and BT/RBT create signals (12/22), decided in src/lib/syncEligibility.mjs
// (employeeCreateSignalIsSet). They replace send_to_onboarding = true, which is no longer read.
//   BCBA:   the United Care email, `ucaba_email_address`, holds a valid @unitedcareaba.com email.
//   BT/RBT: Hiring Checkpoints, `checkpoints__hiring` (checkboxes, stored ";"-separated), contains
//           one of the values below AND a final confirmed start date (1 or 2) is filled.
// Production 12/23: the later checkpoints usually replace "1. Cleared to be Assigned" instead of
// being added to it. To count a later checkpoint as cleared, add its stored value to this list.
export const BCBA_CREATE_EMAIL_PROPERTY = "ucaba_email_address";
export const BCBA_CREATE_EMAIL_DOMAIN = "unitedcareaba.com";
export const BT_RBT_CREATE_CHECKPOINT_PROPERTY = "checkpoints__hiring";
export const BT_RBT_CREATE_CHECKPOINT_VALUES = Object.freeze(["1. Cleared to be Assigned"]);
// Sandbox rounds are named in docs/workstreams/architecture-update/SANDBOX-TEST-PLAN.md.
// sandbox_test_field = true. test_record stays blank. npm test does not create those records.
export const TEST_RECORD_PROPERTY = "test_record";

// The two checkboxes of 12/29 (Case, BCBA, BT/RBT).
// EXIST_PROPERTY: the record is, or may be, in CentralReach. HubSpot's "Exist in CentralReach Check"
// workflows tick it once the CR ID and the link are filled; the integration only reads it.
// UPDATE_ELIGIBLE_PROPERTY: the record may get updates. The integration ticks it after its own create.
export const EXIST_PROPERTY = "exist_in_central_reach";
export const UPDATE_ELIGIBLE_PROPERTY = "eligible_for_cr_integration_update";

// The option shown as "External System ID (Workday)" is stored as "External System ID".
export const BT_RBT_CHECKLIST_PROPERTY = "btrbt_in_cr_checklist";
export const BCBA_CHECKLIST_PROPERTY = "bcba_in_cr_checklist";
export const EXTERNAL_SYSTEM_ID_CHECKLIST_VALUE = "External System ID";
