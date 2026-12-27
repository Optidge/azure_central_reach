// Zeke 12/18: the BCBA and BT/RBT property `entered_in_centralreach` (ENTERED_IN_CENTRALREACH in
// src/constants/hubspot.mjs).
//
// 1. "Anything marked No-made inactive does not need updates in Central reach." A linked employee
//    whose value is "No- Made Inactive" gets no CentralReach call of any kind (no field update, no
//    placeholder activation, no Inactive-signal PUT, no labels) and no HubSpot write: the
//    eligibility gate skips it with reason `made_inactive` (src/lib/syncEligibility.mjs). An
//    employee not linked yet is not created while it holds it (12/23). 12/22: except the change to Inactive
//    itself, which is sent once (src/lib/employeeStatus.mjs).
// OUT OF DATE (marked 2026-12-27): point 2 applies only to placeholders created before 12/22. No new placeholder
// is made, so a new employee is never set to "Yes - Generic".
// 2. "update the Enter into CentralReach field to Yes - Generic when their start dates are
//    unknown. Then, when start dates are known, flip 'Entered into CentralReach' = yes and the
//    employee record in CentralReach to active." The integration writes:
//      "Yes - Generic"  when it creates a placeholder (no start date: created, then set Inactive),
//      "Yes"            when it activates that placeholder (src/lib/placeholderActivation.mjs), and
//                       when it creates an employee whose start date is already known (Active).
//    Nothing when the Inactive signal set the new employee Inactive at create. It never writes
//    "No- Made Inactive", never writes over a "No- Made Inactive" a person set, and writes only a
//    value the type's property holds (BCBA: "Yes" only; ENTERED_IN_CENTRALREACH_WRITABLE).
//
// The value is written with the run's final HubSpot writeback (the status write), only when
// HubSpot does not already show it. Until then it is kept in the link record as
// enteredInCentralReachPending, so a run that fails after the CentralReach step still writes it on
// the next successful run. Loop: the property is not mapped and not hashed, so a webhook that the
// write itself may trigger finds nothing changed (noop, no CentralReach call, no HubSpot write).
import {
  ENTERED_IN_CENTRALREACH,
  ENTERED_IN_CENTRALREACH_WRITABLE
} from "../constants/hubspot.mjs";

function enteredValueOf(properties) {
  return String(properties?.[ENTERED_IN_CENTRALREACH.property] ?? "").trim();
}

// True when the HubSpot record is marked "No- Made Inactive".
export function isMadeInactive(properties) {
  return enteredValueOf(properties) === ENTERED_IN_CENTRALREACH.MADE_INACTIVE;
}

// The value a type may be written, or null when its property has no such option.
export function writableEnteredValue(employeeType, value) {
  return (ENTERED_IN_CENTRALREACH_WRITABLE[employeeType] || []).includes(value) ? value : null;
}

// After this run created the employee. placeholderStatus: the status saved with the create (a
// non-null status means no start date: a placeholder). signalAtCreate: the Inactive signal set it
// Inactive right after the create, so it is neither Generic nor Active: nothing is written.
export function enteredValueAfterCreate({ employeeType, placeholderStatus, signalAtCreate }) {
  if (signalAtCreate) {
    return null;
  }
  return writableEnteredValue(
    employeeType,
    placeholderStatus ? ENTERED_IN_CENTRALREACH.GENERIC : ENTERED_IN_CENTRALREACH.ACTIVE
  );
}

// After a later run's placeholder isActive reached CentralReach: true (activated) is "Yes"; false
// (the placeholder's Inactive step, sent again after a failed create run) is "Yes - Generic".
export function enteredValueAfterIsActive({ employeeType, isActive }) {
  if (isActive === true) {
    return writableEnteredValue(employeeType, ENTERED_IN_CENTRALREACH.ACTIVE);
  }
  return isActive === false
    ? writableEnteredValue(employeeType, ENTERED_IN_CENTRALREACH.GENERIC)
    : null;
}

// The HubSpot patch for the value: empty when there is none, when the type cannot hold it, when
// HubSpot already shows it, or when HubSpot shows "No- Made Inactive" (a person's value).
export function enteredWritebackPatch({ employeeType, value, properties }) {
  const writable = value ? writableEnteredValue(employeeType, value) : null;
  if (!writable || isMadeInactive(properties) || enteredValueOf(properties) === writable) {
    return {};
  }
  return { [ENTERED_IN_CENTRALREACH.property]: writable };
}

// The link record field that keeps a value not yet written to HubSpot (null: none).
export function enteredPendingFields(value) {
  return { enteredInCentralReachPending: value || null };
}

export function enteredPendingOf(linkData) {
  return String(linkData?.enteredInCentralReachPending ?? "").trim() || null;
}
