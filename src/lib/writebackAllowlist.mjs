import { UPDATE_ELIGIBLE_PROPERTY } from "../constants/hubspot.mjs";

const SHARED_WRITEBACK_PROPERTIES = [
  "last_sync_status",
  "last_sync_at",
  "last_sync_error",
  "last_sync_hash",
  "integration_last_write",
  "updated_by_integration",
  // 12/29: ticked after the integration's own create (src/lib/updateGrant.mjs).
  UPDATE_ELIGIBLE_PROPERTY
];

const CLIENT_WRITEBACK_PROPERTIES = [
  ...SHARED_WRITEBACK_PROPERTIES,
  "central_reach_link_to_client"
];

// Zeke 12/18: entered_in_centralreach ("Yes - Generic" for a placeholder the integration creates,
// "Yes" once it is Active; src/lib/enteredInCentralReach.mjs decides the value and the type).
const EMPLOYEE_WRITEBACK_PROPERTIES = [
  ...SHARED_WRITEBACK_PROPERTIES,
  "central_reach_link_to_rt_rbt",
  "central_reach_record_link",
  "entered_in_centralreach"
];

export function filterWritebackProperties(properties, { kind, idProperty } = {}) {
  const allowed = new Set(
    kind === "employee" ? EMPLOYEE_WRITEBACK_PROPERTIES : CLIENT_WRITEBACK_PROPERTIES
  );
  const idName = String(idProperty || "").trim();
  if (idName) {
    allowed.add(idName);
  }

  const filtered = {};
  for (const [key, value] of Object.entries(properties || {})) {
    if (allowed.has(key)) {
      filtered[key] = value;
    }
  }
  return filtered;
}
