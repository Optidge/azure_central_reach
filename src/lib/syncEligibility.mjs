import {
  CASE_ENTRY_PROPERTY,
  CASE_EXCLUDED_STAGE_IDS,
  EMPLOYEE_CREATE_SIGNAL_PROPERTY,
  ENTRY_YES_VALUE,
  TEST_RECORD_PROPERTY
} from "../constants/hubspot.mjs";
import { PRODUCTION_PORTAL_ID } from "./config.mjs";
import { isMadeInactive } from "./enteredInCentralReach.mjs";

const EXCLUDED_STAGES = new Set(CASE_EXCLUDED_STAGE_IDS);

export const SKIP_REASONS = Object.freeze({
  RECORD_GATE: "record_gate",
  CREATE_GATE_NOT_CONFIGURED: "create_gate_not_configured",
  TEST_RECORD: "test_record",
  EXCLUDED_STAGE: "excluded_stage",
  ENTRY_NOT_YES: "entry_not_yes",
  // Zeke 12/18: a linked BCBA or BT/RBT marked entered_in_centralreach = "No- Made Inactive".
  MADE_INACTIVE: "made_inactive"
});

export function caseEntryIsYes(value) {
  return String(value ?? "")
    .split(";")
    .map((item) => item.trim())
    .includes(ENTRY_YES_VALUE);
}

export function isTestRecord(value) {
  return value === true || String(value ?? "").trim().toLowerCase() === "true";
}

// The employee create signal (Zeke 2026-12-15): `send_to_onboarding` is true (true or "true";
// blank, false, NA or anything else is not). The create gate box `centralreach_creates_only`
// (12/11) is no longer read.
export function employeeCreateSignalIsSet(properties) {
  return isTestRecord(properties?.[EMPLOYEE_CREATE_SIGNAL_PROPERTY]);
}

// Item 24 (D18), Zeke 2026-11-25 and 2026-12-15: the gate properties of each path; a record must
// have every one of them true. The record gate (SYNC_RECORD_GATE_PROPERTY, when set and not
// "none") is on both paths; SYNC_UPDATE_GATE_PROPERTY adds its property to the update path. The
// create path has no path property of its own (12/15: SYNC_CREATE_GATE_PROPERTY is not read); a
// create also needs the object's create signal (Case: enter_in_central_reach contains Yes;
// BCBA and BT/RBT: send_to_onboarding true), checked in decide() below. So:
//   record gate only:                 create [record gate], update [record gate]
//   record gate and the update gate:  create [record gate], update [record gate, updates]
//   update gate only (production):    create [],            update [updates]
// In that last row the create path is refused altogether (createPathRefused below).
// The one place the rule lives; both workers, the poller and the daily sweep use it.
export function gateProperties(sync) {
  const recordGate = sync?.recordGateProperty || null;
  const pathGates = (pathGate) => [...new Set([recordGate, pathGate || null].filter(Boolean))];
  return {
    create: pathGates(null),
    update: pathGates(sync?.updateGateProperty)
  };
}

// The gate properties a worker must read: both paths', whichever path the record is on.
export function gatePropertyNames(gates) {
  return [...new Set([...(gates?.create || []), ...(gates?.update || [])])];
}

// Fail closed until the production gate re-review (Zeke 2026-12-15: "Keep the update gate, and
// then we will re-review before launching into production"). On the production portal, with no
// gate property on the create path (no record gate configured), every record with no CR ID in
// HubSpot is refused: a new record, and a record linked only in Cosmos (HubSpot has no CR ID, the
// link record holds one). The update path (CR ID in HubSpot) and the sandbox, where the record
// gate is always required, are not touched by this rule.
export function createPathRefused({ portalId, gates }) {
  return (
    String(portalId ?? "").trim() === PRODUCTION_PORTAL_ID && (gates?.create || []).length === 0
  );
}

// The path follows the HubSpot CR ID, not the link record (D18 b): CR ID blank → create, filled →
// update. `linked` keeps its meaning for the entry rule.
function decide({
  properties,
  linked,
  hubspotHasCrId,
  portalId,
  includeTestRecords,
  excludedStage,
  entryIsYes,
  gates = null
}) {
  const path = hubspotHasCrId ? "update" : "create";
  if (path === "create" && createPathRefused({ portalId, gates })) {
    return { eligible: false, reason: SKIP_REASONS.CREATE_GATE_NOT_CONFIGURED };
  }
  // Fail closed: a gate value that is blank, unreadable or anything but true skips the record.
  const pathGates = gates?.[path] || [];
  if (pathGates.some((name) => !isTestRecord(properties?.[name]))) {
    return { eligible: false, reason: SKIP_REASONS.RECORD_GATE, gate: path };
  }
  if (!includeTestRecords && isTestRecord(properties?.[TEST_RECORD_PROPERTY])) {
    return { eligible: false, reason: SKIP_REASONS.TEST_RECORD };
  }
  if (excludedStage) {
    return { eligible: false, reason: SKIP_REASONS.EXCLUDED_STAGE };
  }
  if (!linked && !entryIsYes) {
    return { eligible: false, reason: SKIP_REASONS.ENTRY_NOT_YES };
  }
  return { eligible: true, reason: null };
}

// Requirement 1: create only when the entry property is Yes and no CR record is linked.
// Requirement 2: a linked Case keeps syncing whatever the entry value is.
export function caseSyncEligibility({
  properties,
  linked,
  hubspotHasCrId = false,
  portalId = null,
  includeTestRecords = false,
  gates = null
}) {
  return decide({
    properties,
    linked,
    hubspotHasCrId,
    portalId,
    includeTestRecords,
    gates,
    excludedStage: EXCLUDED_STAGES.has(String(properties?.dealstage ?? "").trim()),
    entryIsYes: caseEntryIsYes(properties?.[CASE_ENTRY_PROPERTY])
  });
}

// Same rules for BCBA and BT/RBT, except the create signal: an unlinked employee is created only
// when send_to_onboarding is true (employeeCreateSignalIsSet); the skip reason is still
// entry_not_yes. There is no stage exclusion for employees.
// Zeke 12/18: "Anything marked No-made inactive does not need updates in Central reach." A linked
// employee (a CR ID in HubSpot or in its link record) whose entered_in_centralreach is
// "No- Made Inactive" is skipped (made_inactive): no CentralReach call of any kind and no HubSpot
// write. Checked after the gates above, so a record they skip keeps its reason. A create (not
// linked) is not changed by it (src/lib/enteredInCentralReach.mjs).
export function employeeSyncEligibility({
  properties,
  linked,
  hubspotHasCrId = false,
  portalId = null,
  includeTestRecords = false,
  gates = null
}) {
  const decision = decide({
    properties,
    linked,
    hubspotHasCrId,
    portalId,
    includeTestRecords,
    gates,
    excludedStage: false,
    entryIsYes: employeeCreateSignalIsSet(properties)
  });
  if (decision.eligible && linked && isMadeInactive(properties)) {
    return { eligible: false, reason: SKIP_REASONS.MADE_INACTIVE };
  }
  return decision;
}
