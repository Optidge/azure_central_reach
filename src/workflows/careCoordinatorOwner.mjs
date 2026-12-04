// Q-054 (Zeke 2026-12-02): the Care Coordinator input of the Case (C10) and BCBA (B11) mappers is
// the record owner. The worker reads it here and passes it to the mapper, which calls no API.
// getOwner is getOwnerById from src/lib/hubspotClient.mjs (a test passes a fake): null for no
// owner, a 404 or an archived owner; the mapper then clears the field (12/04 Zeke, see
// src/mappings/shared/careCoordinator.mjs). A failed read is thrown, so it never clears it.
import { CARE_COORDINATOR_OWNER_PROPERTY } from "../mappings/shared/careCoordinator.mjs";

// A refused owners read (401/403, the missing scope) is logged as an error that names the scope,
// then thrown: the run fails and is retried. It is never read as "no owner".
export async function readCareCoordinatorOwner({ properties, getOwner, logger, logFields = {} }) {
  try {
    return await getOwner(properties?.[CARE_COORDINATOR_OWNER_PROPERTY]);
  } catch (error) {
    if (error?.requiredScope) {
      logger("error", `HubSpot refused the owners read: the private app needs the scope ${error.requiredScope}.`, {
        ...logFields,
        status: error.httpStatus ?? null,
        requiredScope: error.requiredScope
      });
    }
    throw error;
  }
}
