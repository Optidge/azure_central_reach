// The permission to update a record in CentralReach (12/29, eligible_for_cr_integration_update).
// Only the integration's own create gives it. The tick goes to HubSpot in the same write as the CR ID:
// from then on the record is on the update path, and a retry of a half-finished create would be
// skipped without it. The link record remembers it (updateGrantContactId) until a run finishes, so
// it survives a failed HubSpot write. A record that was found in CentralReach never gets it.
import { UPDATE_ELIGIBLE_PROPERTY } from "../constants/hubspot.mjs";

export const NO_UPDATE_GRANT = Object.freeze({ updateGrantContactId: null });

// The link record fields of an own create; none when the exist check is off.
export function updateGrantFields(gates, contactId) {
  return gates?.exist && contactId ? { updateGrantContactId: String(contactId) } : {};
}

export function updateGrantIsDue(gates, linkData, contactId) {
  const granted = String(linkData?.updateGrantContactId ?? "").trim();
  return Boolean(gates?.exist) && granted !== "" && granted === String(contactId ?? "").trim();
}

// Add to every HubSpot write that sends a CR ID HubSpot does not hold yet.
export function updateGrantProperties(due) {
  return due ? { [UPDATE_ELIGIBLE_PROPERTY]: "true" } : {};
}
