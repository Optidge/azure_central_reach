// Danny item 4 (12/11; Zeke QU a, QV a, QW a, QX a, QY a): an employee the integration creates is
// a placeholder until it has a confirmed start date.
//
//   - Created with no start date: the create (POST) lands Active, so a PUT with isActive false is
//     sent right after it. Created with a start date: it stays Active, no PUT.
//   - It is set Active (PUT isActive true) once a start date is FILLED in HubSpot. BT/RBT: either
//     date counts. BCBA (Zeke 12/14): its "start date" is the United Care email,
//     `ucaba_email_address` (src/constants/hubspot.mjs), and it counts only when it is a valid
//     email ("The email needs to be valid."). A BCBA without one is created from `email` and set
//     Inactive; once it holds a valid one, the same PUT that sends isActive true carries the new
//     primary email (it is a mapped field). A malformed one activates nothing and switches
//     nothing. With the Inactive signal on, the email still changes but the BCBA is not activated.
//   - After that the integration never touches isActive again: a cleared date, Terminated or
//     Resigned leave it Active. An employee the integration did not create is never touched.
//
// The link record holds where a placeholder stands, for the CentralReach ID it was created as:
//   placeholderStatus      DEACTIVATE_PENDING from just before the create until the isActive false
//                          PUT succeeds (a failed PUT leaves it, so a later run sends it again);
//                          AWAITING_START_DATE once it is Inactive; null when nothing is left to do.
//   placeholderContactId   the CR ID it is for. null while the create has no ID yet.
// isActive is sent in the PUT body only. It is never in the mapped payload, the hashes or
// MAPPING_VERSION, so no other employee is sent a PUT because of it.
//
// The Inactive signal (Zeke 12/11, S6): a linked employee whose HubSpot `inactive` = Inactive is
// set Inactive in CentralReach (PUT isActive false), once, in the same run, before labels. Once
// the integration has done that it never re-activates the employee: the signal cleared or a start
// date filled leave it Inactive (the signal beats the placeholder activation above). A create run
// with the signal on sends the PUT right after the POST. Without the signal nothing changes: a
// cleared date or a stage move with `inactive` blank still never deactivates (QY a).
//   inactiveSignalContactId   the CR ID the integration set Inactive for the signal. null: never.
// Scope: every linked employee the sync processes. In the sandbox the update flows' test-list
// gates keep it to test records; the production scope is on the cutover list (no switch here).
import {
  EMPLOYEE_INACTIVE_SIGNAL,
  EMPLOYEE_START_DATE_PROPERTIES,
  HUBSPOT_EMPLOYEE_TYPES
} from "../constants/hubspot.mjs";
import { readEmail } from "./fieldFormats.mjs";

export const PLACEHOLDER_STATUS = Object.freeze({
  DEACTIVATE_PENDING: "deactivate_pending",
  AWAITING_START_DATE: "awaiting_start_date"
});

export const NO_PLACEHOLDER = Object.freeze({
  placeholderStatus: null,
  placeholderContactId: null
});

// The start-date properties of the employee type (one list, in src/constants/hubspot.mjs).
export function startDateProperties(employeeType) {
  return [...(EMPLOYEE_START_DATE_PROPERTIES[employeeType] || [])];
}

// QU a: filled is enough (the date itself is not compared with today). QV a: any one of them.
// BCBA (Zeke 12/14): the United Care email counts only when it is a valid email (readEmail, the
// same check as the create).
function activationValueCounts(employeeType, value) {
  if (employeeType === HUBSPOT_EMPLOYEE_TYPES.BCBA) {
    return readEmail(value).status === "value";
  }
  return String(value ?? "").trim() !== "";
}

export function hasConfirmedStartDate(employeeType, properties) {
  return startDateProperties(employeeType).some((name) =>
    activationValueCounts(employeeType, properties?.[name])
  );
}

// True when the HubSpot record carries the Inactive signal (`inactive` = Inactive).
export function hasInactiveSignal(properties) {
  return (
    String(properties?.[EMPLOYEE_INACTIVE_SIGNAL.property] ?? "").trim() === EMPLOYEE_INACTIVE_SIGNAL.value
  );
}

// No placeholder is activated while the Inactive signal is on (Zeke 12/11). QAC is not decided
// (whether a record set to entered_in_centralreach = "No- Made Inactive" is still activated); if
// a skip rule is decided, it goes here too, with its property added to the request.
export function activationAllowed(properties) {
  return !hasInactiveSignal(properties);
}

// The status saved with the pending create, before the POST (QX a: a filled date means no
// Inactive step).
export function placeholderStatusAtCreate(employeeType, properties) {
  return hasConfirmedStartDate(employeeType, properties)
    ? null
    : PLACEHOLDER_STATUS.DEACTIVATE_PENDING;
}

export function placeholderCreateFields(status) {
  return { placeholderStatus: status, placeholderContactId: null };
}

// The saved status, when it belongs to this CR ID. ownCreate: this run linked the record to its
// own earlier create, whose status was saved before the CR ID was known.
export function placeholderStatusFor(linkData, contactId, { ownCreate = false } = {}) {
  const status = linkData?.placeholderStatus;
  const id = String(contactId ?? "").trim();
  if (!id || !Object.values(PLACEHOLDER_STATUS).includes(status)) {
    return null;
  }
  const savedFor = String(linkData?.placeholderContactId ?? "").trim();
  return savedFor === id || (ownCreate && savedFor === "") ? status : null;
}

// True when the CentralReach employee holds the External System ID this record's pending create
// was sent with: it is that create (the rule the pending-create lookup already uses, rows 2.3 and
// 3.15). Only then does a status saved before the create had a CR ID count (ownCreate above).
export function holdsPendingCreate(linkData, crExternalSystemId) {
  const pending = String(linkData?.pendingCreateExternalId ?? "").trim();
  return pending !== "" && pending === String(crExternalSystemId ?? "").trim();
}

// The isActive this run sends: true, false, or null (not sent; CentralReach keeps what it holds).
export function placeholderIsActive({ status, employeeType, properties }) {
  if (!Object.values(PLACEHOLDER_STATUS).includes(status)) {
    return null;
  }
  if (hasConfirmedStartDate(employeeType, properties) && activationAllowed(properties)) {
    return true;
  }
  return status === PLACEHOLDER_STATUS.DEACTIVATE_PENDING ? false : null;
}

// The link record fields once CentralReach holds the isActive a run sent. Activated: nothing is
// left to do, ever (QY a).
export function placeholderFieldsAfter(isActive, contactId) {
  return isActive === true
    ? { ...NO_PLACEHOLDER }
    : {
        placeholderStatus: PLACEHOLDER_STATUS.AWAITING_START_DATE,
        placeholderContactId: String(contactId)
      };
}

// The log line of a sent isActive: a code, never a field value (BR21).
export function placeholderLogCode(isActive) {
  return isActive === true ? "PLACEHOLDER_ACTIVATED" : "PLACEHOLDER_DEACTIVATED";
}

// The warning code of an isActive PUT that failed, on any run (create run or a later one).
export function placeholderFailureCode(isActive) {
  return isActive === true ? "PLACEHOLDER_ACTIVATE_FAILED" : "PLACEHOLDER_DEACTIVATE_FAILED";
}

// --- The Inactive signal (Zeke 12/11, S6) ---

export const INACTIVE_SIGNAL_CODES = Object.freeze({
  DEACTIVATED: "INACTIVE_SIGNAL_DEACTIVATED",
  DEACTIVATE_FAILED: "INACTIVE_SIGNAL_DEACTIVATE_FAILED"
});

// True when this run must send isActive false for the signal to this CR ID: the signal is on and
// the integration has not yet set this employee Inactive for it. Once it has, nothing more is sent.
export function inactiveSignalDue({ properties, linkData, contactId }) {
  const id = String(contactId ?? "").trim();
  if (!id || !hasInactiveSignal(properties)) {
    return false;
  }
  return String(linkData?.inactiveSignalContactId ?? "").trim() !== id;
}

// The link record fields once CentralReach holds isActive false for the signal. The placeholder
// fields are cleared with it, so no start date ever re-activates the employee.
export function inactiveSignalFieldsAfter(contactId) {
  return { ...NO_PLACEHOLDER, inactiveSignalContactId: String(contactId) };
}
