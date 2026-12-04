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

// Guide Requirement 2: skip a Case in these Client Pipeline stages for create and update,
// regardless of Active status or CR ID. Same ids in production 50317927 and sandbox 52311591
// (sandbox read 2026-11-16).
export const CASE_EXCLUDED_STAGE_IDS = Object.freeze([
  "1383894301", // Prior Service Cleanup
  "1383894303", // Prior In Process Cleanup
  "1383894302", // Contact Only Cleanup
  "1332962645" // Lost in the Shuffle
]);

// Guide Requirement 1 entry gate (the create signal). Case is a multi-checkbox that must contain Yes.
// Employees (Zeke 2026-12-04, Q-068, D-2026-12-04-17): BCBA and BT/RBT are created when
// `send_to_credentialing` (enumeration, options Yes / No, on both objects in production and the
// sandbox) is exactly Yes. It replaces `entered_in_centralreach`, which the integration no longer
// reads. Updates to a linked employee do not depend on it (Requirement 2).
export const CASE_ENTRY_PROPERTY = "enter_in_central_reach";
export const EMPLOYEE_ENTRY_PROPERTY = "send_to_credentialing";
export const ENTRY_YES_VALUE = "Yes";
export const EMPLOYEE_ENTRY_YES_VALUE = "Yes";
// Sandbox rounds are named in docs/workstreams/architecture-update/SANDBOX-TEST-PLAN.md.
// sandbox_test_field = true. test_record stays blank. npm test does not create those records.
export const TEST_RECORD_PROPERTY = "test_record";

// The option shown as "External System ID (Workday)" is stored as "External System ID".
export const BT_RBT_CHECKLIST_PROPERTY = "btrbt_in_cr_checklist";
export const BCBA_CHECKLIST_PROPERTY = "bcba_in_cr_checklist";
export const EXTERNAL_SYSTEM_ID_CHECKLIST_VALUE = "External System ID";
