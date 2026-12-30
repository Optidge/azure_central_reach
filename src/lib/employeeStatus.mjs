// 12/22: "The plan is for Entered in Central Reach in HubSpot to show Active or Inactive. When that
// status changes in HubSpot, the integration makes the same change in Central Reach, in both
// directions: Active to Inactive, and Inactive to Active."
//
//   HubSpot entered_in_centralreach     CentralReach isActive
//   "Yes" (Active)                      true
//   "No- Made Inactive" (Inactive)      false
//   blank, "Yes - Generic", other       nothing is sent
//
// It replaces, for this change, Zeke 12/18 "never deactivate the bt's/rbt's" and "Anything marked
// No-made inactive does not need updates": the change to Inactive is sent. Field and label updates of
// an Inactive employee stay held (syncEligibility.mjs, made_inactive) and go out with the run that
// sets it Active again.
//
// The link record holds the status CentralReach was last given, for the CR ID it was given to:
//   statusContactId, statusIsActive (true, false, or STATUS_SENDING)
// STATUS_SENDING is saved just before the PUT and replaced once it succeeded. If a run ends in between,
// CentralReach may hold either value, so the next run sends whatever HubSpot shows then.
// A change is a HubSpot value that differs from it. With nothing saved yet:
//   Inactive in HubSpot is sent (CentralReach gets no PUT when it already holds it).
//   Active in HubSpot is only saved, never sent: an employee that staff set Inactive by hand in
//   CentralReach, with HubSpot still on "Yes", must not get access back because of a field update.
import { ENTERED_IN_CENTRALREACH } from "../constants/hubspot.mjs";

export const STATUS_CODES = Object.freeze({
  ACTIVATED: "STATUS_ACTIVATED",
  DEACTIVATED: "STATUS_DEACTIVATED",
  ACTIVATE_FAILED: "STATUS_ACTIVATE_FAILED",
  DEACTIVATE_FAILED: "STATUS_DEACTIVATE_FAILED",
  DIFFERS: "CR_STATUS_DIFFERS",
  ALREADY_GENERIC: "STATUS_ALREADY_GENERIC",
  CONVERTED: "GENERIC_CONVERTED_TO_EMPLOYEE"
});

export const STATUS_SENDING = "sending";

// true (Active), false (Inactive) or null (HubSpot shows neither).
export function hubspotIsActive(properties) {
  const value = String(properties?.[ENTERED_IN_CENTRALREACH.property] ?? "").trim();
  if (value === ENTERED_IN_CENTRALREACH.ACTIVE) {
    return true;
  }
  return value === ENTERED_IN_CENTRALREACH.MADE_INACTIVE ? false : null;
}

function savedIsActive(linkData, contactId) {
  const id = String(contactId ?? "").trim();
  return id !== "" &&
    String(linkData?.statusContactId ?? "").trim() === id &&
    [true, false, STATUS_SENDING].includes(linkData?.statusIsActive)
    ? linkData.statusIsActive
    : null;
}

// The isActive this run must send for a linked employee: true, false or null (none).
export function statusChangeDue({ properties, linkData, contactId }) {
  const wanted = hubspotIsActive(properties);
  const saved = savedIsActive(linkData, contactId);
  if (!String(contactId ?? "").trim() || wanted === null || wanted === saved) {
    return null;
  }
  return wanted === true && saved === null ? null : wanted;
}

// True when HubSpot shows Active and no status was saved for this CR ID yet.
export function statusIsFirstSeenActive({ properties, linkData, contactId }) {
  return hubspotIsActive(properties) === true && savedIsActive(linkData, contactId) === null;
}

// "employee", "generic" or null (the read does not say). `contact` is what GET
// /contacts/employee/{ContactId} answers under contact; it answers for both kinds, and `type` names the
// kind (CentralReach API 26.12; live read of a generic, 12/24). Only an exact match counts, so an
// unclear read is never taken for a generic contact.
export function crContactType(contact) {
  return ["employee", "generic"].includes(contact?.type) ? contact.type : null;
}

export function statusFields(contactId, isActive) {
  return { statusContactId: String(contactId), statusIsActive: isActive };
}
