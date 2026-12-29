import { WORKDAY_ID_MISMATCH } from "../constants/syncReasons.mjs";
import { EXTERNAL_SYSTEM_ID_CHECKLIST_VALUE } from "../constants/hubspot.mjs";

// The Workday ID format the client gave (12/04): 7 digits, the first one 1 or 2, once trimmed.
// 12/04: it is no longer a reason to stop a sync (workday_id is no longer the External System
// ID); 12/28: a value that does not match is never sent, only warned about (buildEmployeePayload).
// If the format changes, change only this line.
export function workdayIdIsValid(value) {
  return /^[12]\d{6}$/.test(String(value ?? "").trim());
}

export function checklistTicked(value) {
  return String(value ?? "")
    .split(";")
    .map((item) => item.trim())
    .includes(EXTERNAL_SYSTEM_ID_CHECKLIST_VALUE);
}

// Rule 5.4. The first matching row wins. The mismatch row is the only error, and the only row
// that stops the update. 12/04 Zeke ("remove the checklist error"): the checklist tick never
// causes an error or a waiting outcome. Ticked with a blank workday_id on a profile that does not
// hold the record ID was the error "Checklist is ticked but the Workday ID is blank in HubSpot."
// (CHECKLIST_BLANK_WORKDAY); it is success, with `note` set so the worker logs it (Q-070).
// Q-070 (open with Danny, 12/04): from 12/04 every new employee is created with the HubSpot record
// ID as its External System ID and keeps it (Zeke: "Always send the HubSpot record ID as the
// External System ID"; "we will not update or override any existing external system IDs"). So
// CentralReach holding the record ID is the normal, finished state, not a temporary one: it is
// success whether workday_id is blank or filled (the Workday ID goes only to field 148668, often
// days later), ticked or not. With the tick, `note` is set so the worker logs it (a non-error
// line), until Q-070 says what the tick means.
// 12/04 Zeke ("remove this from the code."): no waiting outcome here any more. Before, a blank
// workday_id was waiting "Waiting for the Workday ID", and before that a filled one was waiting
// "Replace the temporary External System ID in CentralReach with the Workday ID, then tick the
// checklist." (or with the tick the error "Checklist is ticked but CentralReach still holds the
// temporary External System ID."). Restore from git history if the rule changes back.
export const RECORD_ID_WITH_CHECKLIST_TICKED = "record_id_with_checklist_ticked";
export const CHECKLIST_TICKED_WORKDAY_BLANK = "checklist_ticked_workday_blank";

export function linkedEmployeeIdentity({
  crExternalSystemId,
  workdayId,
  recordId,
  checklistIsTicked
}) {
  const crId = String(crExternalSystemId ?? "").trim();
  const workday = String(workdayId ?? "").trim();
  const record = String(recordId ?? "").trim();
  const holdsRecordId = crId !== "" && crId === record;
  const holdsWorkday = workday !== "" && crId === workday;

  if (holdsWorkday) {
    return { sendUpdate: true, status: "success", reason: "" };
  }
  if (holdsRecordId) {
    return checklistIsTicked
      ? { sendUpdate: true, status: "success", reason: "", note: RECORD_ID_WITH_CHECKLIST_TICKED }
      : { sendUpdate: true, status: "success", reason: "" };
  }
  if (workday === "" && checklistIsTicked) {
    return { sendUpdate: true, status: "success", reason: "", note: CHECKLIST_TICKED_WORKDAY_BLANK };
  }
  if (workday !== "" && crId !== "" && crId !== workday) {
    return { sendUpdate: false, status: "error", reason: WORKDAY_ID_MISMATCH };
  }
  return { sendUpdate: true, status: "success", reason: "" };
}

// 12/23: isActive takes away or gives back a person's access, so a status needs a positive match: the
// External System ID CentralReach holds is this record's Workday ID or its HubSpot record ID. A blank
// one on either side is no match. A field update keeps the rule above.
export function statusIdentityConfirmed({ crExternalSystemId, workdayId, recordId }) {
  const crId = String(crExternalSystemId ?? "").trim();
  return crId !== "" && [workdayId, recordId].some((id) => String(id ?? "").trim() === crId);
}

// Rule 5.3, after both read-only lookups have answered 200 or 404.
export function employeeCreateLookupDecision({ byRecordId, byWorkday, workdayFilled }) {
  const recordFound = Boolean(byRecordId?.found && byRecordId.crContactId);
  const workdayFound = Boolean(workdayFilled && byWorkday?.found && byWorkday.crContactId);
  if (recordFound && workdayFound && String(byRecordId.crContactId) !== String(byWorkday.crContactId)) {
    return { outcome: "conflicting_ids" };
  }
  if (recordFound) {
    return { outcome: "link_own", crContactId: String(byRecordId.crContactId) };
  }
  if (workdayFound) {
    return { outcome: "found_by_workday", crContactId: String(byWorkday.crContactId) };
  }
  return { outcome: "create" };
}
