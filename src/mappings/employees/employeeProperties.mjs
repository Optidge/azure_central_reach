// The HubSpot BT/RBT and BCBA properties the employee worker asks for, and the CentralReach
// metadata fields it knows for each employee type (BUILD-PLAN row P.1).
// Moved here from src/workflows/employeeSyncWorkflow.mjs so the mapper rows of Stage 5 change this
// file and not the workflow. The worker requests all four lists of its object together.
//
//   mapped       read by the mapper (buildEmployeePayload.mjs)
//   signalOnly   change signals no mapper reads (none for employees today)
//   mustTrigger  a HubSpot workflow must trigger on these although no mapper reads them
//   system       gate, status, link and ID properties. The integration writes most of them
//                (BR13), so a HubSpot workflow must not trigger on them. Zeke 12/18:
//                entered_in_centralreach was one. 12/22: it is in mustTrigger now, because a person's
//                change to Active or Inactive must reach CentralReach. The integration also writes
//                it (only when the value differs), and the run that write triggers is a noop.
//
// `npm run check:triggers` (row 3.10) reads mapped, signalOnly and mustTrigger.
// The create signals (12/22) must send the webhook too: BT/RBT Hiring Checkpoints and the start dates
// are in mustTrigger; the BCBA's `ucaba_email_address` is mapped.
// The CR ID property (employee_id unless configured otherwise) and the record gate property come
// from configuration; the workflow adds them to the request.
import { CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS } from "../../constants/centralReach.mjs";
import {
  BCBA_CHECKLIST_PROPERTY,
  BT_RBT_CHECKLIST_PROPERTY,
  BT_RBT_CREATE_CHECKPOINT_PROPERTY,
  EMPLOYEE_INACTIVE_SIGNAL,
  EMPLOYEE_START_DATE_PROPERTIES,
  ENTERED_IN_CENTRALREACH,
  HUBSPOT_EMPLOYEE_TYPES,
  TEST_RECORD_PROPERTY
} from "../../constants/hubspot.mjs";
import {
  BCBA_DATE_OF_BIRTH_PROPERTY,
  BCBA_FALLBACK_EMAIL_PROPERTY,
  BCBA_PRIMARY_EMAIL_PROPERTY,
  BT_RBT_DATE_OF_BIRTH_PROPERTY,
  EMPLOYEE_PERSONAL_EMAIL_PROPERTY
} from "./buildEmployeePayload.mjs";
import { CARE_COORDINATOR_OWNER_PROPERTY } from "../shared/careCoordinator.mjs";

export const BT_RBT_PROPERTIES = Object.freeze({
  mapped: Object.freeze([
    "workday_id",
    "first_name",
    "last_name",
    BT_RBT_DATE_OF_BIRTH_PROPERTY,
    "gender",
    "email",
    // T9 held (2026-11-23): no personal_email here until the field is confirmed (O-51).
    // Mailing address and phone (T4, T5)
    "street_home",
    "home_apt",
    "location_city",
    "state_home",
    "postal_code_home",
    "employee_phone",
    // Work State(s) and type: state labels, role labels and the contact form (TL1, TL3, T1)
    "location",
    "bt_rbt_type",
    "active_cases_count",
    // Work address (T6)
    "street_address__work_",
    "apartment__work",
    "city__work_",
    "state__work_",
    "postal_code__work_"
  ]),
  signalOnly: Object.freeze([]),
  // OUT OF DATE (marked 2026-12-27): placeholders are only those created before 12/22.
  // Danny item 4: a filled start date sets a placeholder employee Active, so it must send the
  // webhook (src/lib/placeholderActivation.mjs; names pending Sara, src/constants/hubspot.mjs).
  // Zeke 12/11 (S6): `inactive` = Inactive sets the employee Inactive, so it must send it too.
  // Not mapped: no hash, no MAPPING_VERSION change.
  // 12/22: Hiring Checkpoints, half of the create signal (read by the gate, not mapped).
  mustTrigger: Object.freeze([
    BT_RBT_CREATE_CHECKPOINT_PROPERTY,
    ENTERED_IN_CENTRALREACH.property,
    BT_RBT_CHECKLIST_PROPERTY,
    ...EMPLOYEE_START_DATE_PROPERTIES[HUBSPOT_EMPLOYEE_TYPES.BT_RBT],
    EMPLOYEE_INACTIVE_SIGNAL.property
  ]),
  system: Object.freeze([
    "hs_object_id",
    "employee_id",
    "hs_lastmodifieddate",
    TEST_RECORD_PROPERTY,
    "updated_by_integration",
    "integration_last_write",
    "last_sync_hash",
    "last_sync_at",
    "last_sync_status",
    "last_sync_error",
    "central_reach_link_to_rt_rbt"
  ])
});

export const BCBA_PROPERTIES = Object.freeze({
  mapped: Object.freeze([
    "workday_id",
    "first_name",
    "last_name",
    // Date of birth (B5): BCBA_DATE_OF_BIRTH_PROPERTY, `date_of_birth` (item 1, O-10). `dob` is not read.
    BCBA_DATE_OF_BIRTH_PROPERTY,
    "gender_new",
    // primaryEmail (B4, 12/02 Zeke Q-058) reads `ucaba_email_address`; personal email, Meta 138069 (B9, row 6.4,
    // decision 50) reads `personal_email`. Both are the BCBA record's own, not its Contact's.
    // Zeke 12/14: `email` while `ucaba_email_address` is not a valid email, on a create or a placeholder (BCBA_FALLBACK_EMAIL_PROPERTY).
    BCBA_PRIMARY_EMAIL_PROPERTY,
    BCBA_FALLBACK_EMAIL_PROPERTY,
    EMPLOYEE_PERSONAL_EMAIL_PROPERTY,
    // Mailing address and phone: read-only Contact mirrors (B7)
    "address",
    "apartment__home",
    "city_home",
    "state_home",
    "postal_code_home",
    "employee_phone",
    "medicaid_id__ny",
    "medicaid_id__nj",
    "medicaid_id__co",
    // Labels: Work State(s) (BL2), assignment and licensure (BL4), credentials (BL5, BL6; the keys
    // of BCBA_CREDENTIAL_LABELS_BY_PROPERTY), Salaried (B10), Billing Hold (BL7)
    "location",
    "assign_states",
    "lba_licensure__ny",
    "ny_insurance_labels",
    "co_insurance_labels",
    "nj_insurance_labels",
    "work_status",
    "cr_billing_hold_label",
    // Care Coordinator, Meta 140495 (B11, O-17, Q-054 Zeke 2026-12-02): the BCBA record owner,
    // read through the owners API. The workflow-set coordinator properties are no longer read.
    CARE_COORDINATOR_OWNER_PROPERTY
  ]),
  signalOnly: Object.freeze([]),
  // Zeke 12/11 (S6): the Inactive signal, as for BT/RBT above. The BCBA activation property
  // (Danny item 4; Zeke 12/14: `ucaba_email_address`) is mapped above, so it is not listed here.
  mustTrigger: Object.freeze([
    ENTERED_IN_CENTRALREACH.property,
    BCBA_CHECKLIST_PROPERTY,
    EMPLOYEE_INACTIVE_SIGNAL.property
  ]),
  system: Object.freeze([
    "hs_object_id",
    "employee_id",
    "hs_lastmodifieddate",
    TEST_RECORD_PROPERTY,
    "updated_by_integration",
    "integration_last_write",
    "last_sync_hash",
    "last_sync_at",
    "last_sync_status",
    "last_sync_error",
    "central_reach_record_link"
  ])
});

function listsFor(employeeType) {
  return employeeType === HUBSPOT_EMPLOYEE_TYPES.BT_RBT ? BT_RBT_PROPERTIES : BCBA_PROPERTIES;
}

// Row 4.18: the properties the mappers read. Every one must be a key in the HubSpot answer
// (HubSpot answers a blank property with a null key); a missing key is a failed read.
export function employeeMappedProperties(employeeType) {
  return [...listsFor(employeeType).mapped];
}

// Every property the worker asks HubSpot for on one employee object, before the configured CR ID
// and gate properties are added.
export function employeeRequestProperties(employeeType) {
  const lists = listsFor(employeeType);
  return [...lists.mapped, ...lists.signalOnly, ...lists.mustTrigger, ...lists.system];
}

// The CentralReach metadata fields the integration maps for each employee type. The worker
// compares and sends every field in this list: a field the mapper leaves out is sent as blank,
// unless the worker names it in its omit list (140495 when the Care Coordinator is not ready;
// 148668 when workday_id is blank; 138069 when the BCBA personal_email is blank).
export function knownMetadataFieldIds(employeeType) {
  if (employeeType === HUBSPOT_EMPLOYEE_TYPES.BT_RBT) {
    return [
      CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.WORK_ADDRESS,
      CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.ACTIVE_CASE_COUNT,
      CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.HUBSPOT_LINK_TO_BT_RBT_RECORD,
      CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.WORKDAY_ID
    ];
  }
  return [
    CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.PERSONAL_EMAIL,
    CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.BCBA_MEDICAID_ID_NY,
    CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.BCBA_MEDICAID_ID_NJ,
    CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.BCBA_MEDICAID_ID_CO,
    CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.HUBSPOT_LINK_TO_BCBA_RECORD,
    CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.BCBA_CARE_COORDINATOR,
    CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.WORKDAY_ID
  ];
}
