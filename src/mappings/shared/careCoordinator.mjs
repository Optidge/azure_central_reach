// O-17: the Care Coordinator, one rule for both objects. The Case sends it to Client Meta 138851
// (C10), the BCBA to Employee Meta 140495 (B11). A BT/RBT has no Care Coordinator field.
// Source (Zeke 2026-12-02, Q-054): the record owner, `hubspot_owner_id`, read through the HubSpot
// owners API (getOwnerById in src/lib/hubspotClient.mjs). The worker reads the owner and passes
// it in; this mapper calls no API. The workflow-set coordinator properties are no longer read.
// Zeke 12/04 (replaces the earlier "clear when the owner is deactivated"): "only update the Care
// Coordinator based on what's read from hubspot". The field follows hubspot_owner_id as HubSpot
// returns it; a deactivated owner is no special case.
//   owner found  (active, or deactivated / archived: getOwnerById reads it with ?archived=true)
//                first name, last name, email, one per line ("\n" only). Each part is trimmed and
//                its inner whitespace (line breaks too) becomes one space. A blank part is
//                skipped, never an empty line. All three blank: left out, as "not read" below.
//   no owner     (null: a blank hubspot_owner_id only) blank: clears only a value the integration
//                wrote, as the old no_owner status did.
//   not found    ({ notFound: true }, OWNER_NOT_FOUND in src/lib/hubspotClient.mjs: the owner ID
//                is set and HubSpot returns no owner for it, active or archived): left out, as
//                "not read" below, with the reason owner_not_found. Never a clear.
//   not read     (undefined) or an owner whose three parts are all blank: left out (not sent, not
//                cleared, saved hash kept, row 3.18), with the warning care_coordinator_not_ready.
//                It names the reason, never a name or email. A failed owner read (401/403, 429,
//                5xx, a bad answer) never gets here: the worker's run fails first, so it never
//                clears the field.
export const CARE_COORDINATOR_OWNER_PROPERTY = "hubspot_owner_id";

// LF only, never CRLF (open point CC-1: whether CentralReach keeps it in an `input` field).
export const COORDINATOR_LINE_SEPARATOR = "\n";

// The owner fields, in line order (the owners API answer, as getOwnerById returns it).
const OWNER_LINE_FIELDS = Object.freeze(["firstName", "lastName", "email"]);

// The reasons the warning may name.
export const COORDINATOR_NOT_READY_REASONS = Object.freeze({
  NOT_READ: "owner_not_read",
  OWNER_INCOMPLETE: "owner_incomplete",
  OWNER_NOT_FOUND: "owner_not_found"
});

const OMIT = Object.freeze({ omit: true });

// Trimmed, every run of whitespace one space, so no part carries its own line break. null if blank.
function singleSpacedOrNull(value) {
  if (value === undefined || value === null) {
    return null;
  }
  return String(value).trim().replace(/\s+/g, " ") || null;
}

function coordinatorNotReady(reason) {
  return {
    ...OMIT,
    warning: {
      code: "care_coordinator_not_ready",
      property: CARE_COORDINATOR_OWNER_PROPERTY,
      status: reason,
      message: `The Care Coordinator is not ready (${reason}); the field is not sent.`
    }
  };
}

// owner: { firstName, lastName, email } from getOwnerById (active or archived), null (blank owner
// ID), { notFound: true } (no owner returned for the ID) or undefined (not read). Returns
// { value }, { value: null } or { omit: true, warning }.
export function careCoordinatorValue(owner) {
  if (owner === null) {
    return { value: null };
  }
  if (!owner) {
    return coordinatorNotReady(COORDINATOR_NOT_READY_REASONS.NOT_READ);
  }
  if (owner.notFound === true) {
    return coordinatorNotReady(COORDINATOR_NOT_READY_REASONS.OWNER_NOT_FOUND);
  }
  const lines = OWNER_LINE_FIELDS.map((name) => singleSpacedOrNull(owner[name])).filter(Boolean);
  return lines.length
    ? { value: lines.join(COORDINATOR_LINE_SEPARATOR) }
    : coordinatorNotReady(COORDINATOR_NOT_READY_REASONS.OWNER_INCOMPLETE);
}
