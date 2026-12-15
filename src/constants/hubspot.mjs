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

// The Inactive signal (Zeke 12/11, S6): the BCBA and BT/RBT property `inactive` = "Inactive", set
// by the HubSpot "Make Inactive" flows on Disqualified / Terminated / Resigned. A linked employee
// that carries it is set Inactive in CentralReach and never re-activated by the integration
// (src/lib/placeholderActivation.mjs).
export const EMPLOYEE_INACTIVE_SIGNAL = Object.freeze({
  property: "inactive",
  value: "Inactive"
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

// Guide Requirement 1 entry gate (the Case create signal): a multi-checkbox that must contain Yes.
export const CASE_ENTRY_PROPERTY = "enter_in_central_reach";
export const ENTRY_YES_VALUE = "Yes";
// The BCBA and BT/RBT create signal (Zeke 2026-12-15: "Sandbox Test = True plus the employee's own
// create trigger"; the HubSpot create workflows enrol on it). An unlinked employee is created only
// when it is true (stored value "true", shown as Yes; BT/RBT also has the option NA, which is not
// true). It replaces the create gate box `centralreach_creates_only` (12/11), which the code no
// longer reads (src/lib/syncEligibility.mjs employeeCreateSignalIsSet).
export const EMPLOYEE_CREATE_SIGNAL_PROPERTY = "send_to_onboarding";
// Sandbox rounds are named in docs/workstreams/architecture-update/SANDBOX-TEST-PLAN.md.
// sandbox_test_field = true. test_record stays blank. npm test does not create those records.
export const TEST_RECORD_PROPERTY = "test_record";

// The option shown as "External System ID (Workday)" is stored as "External System ID".
export const BT_RBT_CHECKLIST_PROPERTY = "btrbt_in_cr_checklist";
export const BCBA_CHECKLIST_PROPERTY = "bcba_in_cr_checklist";
export const EXTERNAL_SYSTEM_ID_CHECKLIST_VALUE = "External System ID";
