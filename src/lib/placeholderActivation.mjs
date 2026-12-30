// 12/22: "nobody entered as Generic or Inactive first." The HubSpot create workflows need
// the start date or the work email, and so does the create signal (syncEligibility.mjs) where it is
// asked for. From 12/29 the worker doesn't ask for it on a HubSpot webhook, so a record whose value is blank
// when the worker reads it still becomes a new placeholder, as do the ones created before 12/22.
//
// Danny item 4 (12/11; Zeke QU a, QV a, QW a, QX a, QY a): an employee the integration creates is
// a placeholder until it has a confirmed start date.
//
//   - Created with no start date: the create (POST) lands Active, so a PUT with isActive false is
//     sent right after it. Created with a start date: it stays Active, no PUT.
//   - It is set Active (PUT isActive true) once a start date is FILLED in HubSpot. BT/RBT: either
//     date counts. BCBA (Zeke 12/14): its "start date" is the United Care email,
//     `ucaba_email_address` (src/constants/hubspot.mjs), and it counts only when it is a valid
//     email ("The email needs to be valid."). A BCBA without one is created from `email` and set
//     Inactive; once it holds a valid one, one PUT sends isActive true. Zeke 12/19 (INA-B4): that
//     PUT keeps the email CentralReach holds (CentralReach's employee PUT cannot change the primary
//     email; buildEmployeePayloadForContactId in centralReachClient.mjs), and the worker logs
//     "CentralReach primary email differs from HubSpot" so staff change it by hand. Nothing in the
//     activation depends on the email. A malformed one activates nothing. With the Inactive signal
//     on (and covering BCBAs), the BCBA is not activated.
//   - After that no date or stage changes isActive: a cleared date, Terminated or Resigned leave it
//     Active. 12/22: only HubSpot's Active / Inactive status does (employeeStatus.mjs). An employee the integration did not create is never touched.
//   - Zeke 12/18: the placeholder's HubSpot entered_in_centralreach is set to "Yes - Generic" at
//     create and to "Yes" on activation (src/lib/enteredInCentralReach.mjs); a linked employee
//     marked "No- Made Inactive" gets no CentralReach call, so it is never activated.
//
// The link record holds where a placeholder stands, for the CentralReach ID it was created as:
//   placeholderStatus      DEACTIVATE_PENDING from just before the create until the isActive false
//                          PUT succeeds (a failed PUT leaves it, so a later run sends it again);
//                          AWAITING_START_DATE once it is Inactive; null when nothing is left to do.
//   placeholderContactId   the CR ID it is for. null while the create has no ID yet.
// isActive is sent in the PUT body only. It is never in the mapped payload, the hashes or
// MAPPING_VERSION, so no other employee is sent a PUT because of it.
//
// The Inactive signal (Zeke 12/11, S6; scope changed by Zeke 12/18): a linked employee whose
// HubSpot `inactive` = Inactive is set Inactive in CentralReach (PUT isActive false), once, in the
// same run, before labels, when its type is covered (inactiveSignalCovers below). Zeke 12/18:
//   BT/RBT: "For now never deactivate the bt's/rbt's." No PUT isActive false for the signal, on
//     a create run or an update run. Zeke confirmed the timeline: created Inactive as a placeholder
//     (no Final Confirmed Start Date 1/2), a start date filled sets it Active, and the integration
//     never deactivates it after that. Decided, Zeke 12/19 ("yes"): a placeholder not yet activated
//     whose signal is on when its start date is filled is activated (the signal is ignored for a
//     BT/RBT). That decision is one constant, BT_RBT_SIGNAL_HOLDS_PLACEHOLDER_ACTIVATION below
//     (false = activate), pinned by one test. Re-hire: "We won't need this for bt's/rbt's
//     they'll never be set inactive."
//   BCBA: unchanged by default. "For the bcba's include an option to also never deactivate bcba's
//     once Sara confirms": the app setting BCBA_INACTIVE_SIGNAL_DEACTIVATE (src/lib/config.mjs;
//     default false from 12/29). True: the signal sets the BCBA Inactive once, blocks its activation by the
//     United Care email, and it is never re-activated (re-hire: "For bcba's leave until Sara
//     confirms"; no re-activation code). False: the BCBA is treated as a BT/RBT is above.
//   The placeholder rule is unchanged ("Keep as is").
// Once the integration has set an employee Inactive for the signal it never re-activates it: the
// signal cleared or a start date filled leave it Inactive (the signal beats the placeholder
// activation above). This holds for a BT/RBT set Inactive before 12/18 too (its link record holds
// the marker and no placeholder status). 12/23: a BCBA not linked yet is not
// created while the signal is on (syncEligibility.mjs, inactive_not_created). Without the signal nothing changes: a cleared date or a stage move with
// `inactive` blank still never deactivates (QY a).
//   inactiveSignalContactId   the CR ID the integration set Inactive for the signal. null: never.
// Scope: every linked employee of a covered type the sync processes. In the sandbox the update
// flows' test-list gates keep it to test records; the production scope is on the cutover list.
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

// Zeke 12/18: the employee types the Inactive signal sets Inactive. BT/RBT never. BCBA unless
// bcbaInactiveSignalDeactivate is false (app setting BCBA_INACTIVE_SIGNAL_DEACTIVATE, config.mjs
// features, which always gives a value; a direct call that gives none is on, the 12/11 behaviour).
export function inactiveSignalCovers(employeeType, { bcbaInactiveSignalDeactivate } = {}) {
  return employeeType === HUBSPOT_EMPLOYEE_TYPES.BCBA && bcbaInactiveSignalDeactivate !== false;
}

// True when the signal is on and covers this employee's type: the only case it decides anything.
export function inactiveSignalApplies({ employeeType, properties, bcbaInactiveSignalDeactivate }) {
  return (
    inactiveSignalCovers(employeeType, { bcbaInactiveSignalDeactivate }) &&
    hasInactiveSignal(properties)
  );
}

// Decided, Zeke 12/19: a BT/RBT placeholder not yet activated whose Inactive signal is on when its
// start date is filled is activated. false (decided): it is activated, the signal is ignored for a
// BT/RBT. true: it would stay Inactive while the signal is on (still never deactivated by it).
// Flip it here only; the test "decided, Zeke 12/19" in src/tests/smoke/inactiveSignal.test.mjs pins the value.
export const BT_RBT_SIGNAL_HOLDS_PLACEHOLDER_ACTIVATION = false;

// No placeholder is activated while the Inactive signal applies (Zeke 12/11; 12/18: only where
// it covers the type), nor a BT/RBT with the signal on if the pending decision above says so.
// QAC, decided by Zeke 12/18 ("Anything marked No-made inactive does not need updates in Central
// reach"): a record marked entered_in_centralreach = "No- Made Inactive" is not activated. That
// rule is not here: the eligibility gate skips such a linked employee before any CentralReach call
// (SKIP_REASONS.MADE_INACTIVE, src/lib/syncEligibility.mjs), so no run reaches this check for it.
// The activation also writes entered_in_centralreach = "Yes" (src/lib/enteredInCentralReach.mjs).
export function activationAllowed({ employeeType, properties, bcbaInactiveSignalDeactivate }) {
  if (inactiveSignalApplies({ employeeType, properties, bcbaInactiveSignalDeactivate })) {
    return false;
  }
  const btRbtHeld =
    BT_RBT_SIGNAL_HOLDS_PLACEHOLDER_ACTIVATION &&
    employeeType === HUBSPOT_EMPLOYEE_TYPES.BT_RBT &&
    hasInactiveSignal(properties);
  return !btRbtHeld;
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
export function placeholderIsActive({
  status,
  employeeType,
  properties,
  bcbaInactiveSignalDeactivate
}) {
  if (!Object.values(PLACEHOLDER_STATUS).includes(status)) {
    return null;
  }
  if (
    hasConfirmedStartDate(employeeType, properties) &&
    activationAllowed({ employeeType, properties, bcbaInactiveSignalDeactivate })
  ) {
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

// --- The Inactive signal (Zeke 12/11, S6; 12/18: BCBA only, behind a setting) ---

export const INACTIVE_SIGNAL_CODES = Object.freeze({
  DEACTIVATED: "INACTIVE_SIGNAL_DEACTIVATED",
  DEACTIVATE_FAILED: "INACTIVE_SIGNAL_DEACTIVATE_FAILED"
});

// True when this run must send isActive false for the signal to this CR ID: the signal applies
// (on, and its type covered) and the integration has not yet set this employee Inactive for it.
// Once it has, nothing more is sent.
export function inactiveSignalDue({
  employeeType,
  properties,
  linkData,
  contactId,
  bcbaInactiveSignalDeactivate
}) {
  const id = String(contactId ?? "").trim();
  if (!id || !inactiveSignalApplies({ employeeType, properties, bcbaInactiveSignalDeactivate })) {
    return false;
  }
  return String(linkData?.inactiveSignalContactId ?? "").trim() !== id;
}

// The link record fields once CentralReach holds isActive false for the signal. The placeholder
// fields are cleared with it, so no start date ever re-activates the employee.
export function inactiveSignalFieldsAfter(contactId) {
  return { ...NO_PLACEHOLDER, inactiveSignalContactId: String(contactId) };
}
