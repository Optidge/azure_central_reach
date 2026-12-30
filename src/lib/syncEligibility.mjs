import {
  BCBA_CREATE_EMAIL_DOMAIN,
  BCBA_CREATE_EMAIL_PROPERTY,
  BT_RBT_CREATE_CHECKPOINT_PROPERTY,
  BT_RBT_CREATE_CHECKPOINT_VALUES,
  CASE_CREATE_REACHED_PROPERTY,
  CASE_CREATE_STAGE_ID,
  CASE_EXCLUDED_STAGE_IDS,
  EXIST_PROPERTY,
  HUBSPOT_EMPLOYEE_TYPES,
  TEST_RECORD_PROPERTY,
  UPDATE_ELIGIBLE_PROPERTY
} from "../constants/hubspot.mjs";
import { PRODUCTION_PORTAL_ID } from "./config.mjs";
import { isMadeInactive } from "./enteredInCentralReach.mjs";
import { readEmail } from "./fieldFormats.mjs";
import { isHubSpotWebhookSource } from "./mappedState.mjs";
import { hasConfirmedStartDate, inactiveSignalApplies } from "./placeholderActivation.mjs";

const EXCLUDED_STAGES = new Set(CASE_EXCLUDED_STAGE_IDS);

export const SKIP_REASONS = Object.freeze({
  RECORD_GATE: "record_gate",
  // 12/29, HubSpot holds no CR ID: exist_in_central_reach is True, or is not marked yet. Not created.
  EXISTS_IN_CENTRALREACH: "exists_in_centralreach",
  EXIST_NOT_MARKED: "exist_not_marked",
  CREATE_GATE_NOT_CONFIGURED: "create_gate_not_configured",
  TEST_RECORD: "test_record",
  EXCLUDED_STAGE: "excluded_stage",
  ENTRY_NOT_YES: "entry_not_yes",
  // Zeke 12/18: a linked BCBA or BT/RBT marked entered_in_centralreach = "No- Made Inactive".
  MADE_INACTIVE: "made_inactive",
  // 12/23: an unlinked BCBA or BT/RBT that HubSpot marks Inactive is not created.
  INACTIVE_NOT_CREATED: "inactive_not_created"
});

// The Case create signal (12/22): the Case is at Intake Complete, or has been. The stage is asked too
// because the webhook can arrive before HubSpot has filled the "Date entered" property.
export function caseReachedIntakeComplete(properties) {
  return (
    String(properties?.dealstage ?? "").trim() === CASE_CREATE_STAGE_ID ||
    String(properties?.[CASE_CREATE_REACHED_PROPERTY] ?? "").trim() !== ""
  );
}

export function isTestRecord(value) {
  return value === true || String(value ?? "").trim().toLowerCase() === "true";
}

function isMarkedFalse(value) {
  return value === false || String(value ?? "").trim().toLowerCase() === "false";
}

// The employee create signal (12/22). BCBA: a valid United Care email. BT/RBT: cleared to be assigned
// and a final confirmed start date. Any other type never has it.
export function employeeCreateSignalIsSet(employeeType, properties) {
  if (employeeType === HUBSPOT_EMPLOYEE_TYPES.BCBA) {
    const email = readEmail(properties?.[BCBA_CREATE_EMAIL_PROPERTY]);
    return email.status === "value" && email.value.endsWith(`@${BCBA_CREATE_EMAIL_DOMAIN}`);
  }
  if (employeeType === HUBSPOT_EMPLOYEE_TYPES.BT_RBT) {
    const checkpoints = String(properties?.[BT_RBT_CREATE_CHECKPOINT_PROPERTY] ?? "")
      .split(";")
      .map((item) => item.trim());
    return (
      BT_RBT_CREATE_CHECKPOINT_VALUES.some((value) => checkpoints.includes(value)) &&
      hasConfirmedStartDate(employeeType, properties)
    );
  }
  return false;
}

// 12/23: HubSpot marks the employee Inactive: "No- Made Inactive", or for a BCBA the Inactive signal
// while it applies (BCBA_INACTIVE_SIGNAL_DEACTIVATE).
export function employeeIsMarkedInactive({ employeeType, properties, bcbaInactiveSignalDeactivate }) {
  return (
    isMadeInactive(properties) ||
    inactiveSignalApplies({ employeeType, properties, bcbaInactiveSignalDeactivate })
  );
}

// Item 24 (D18), Zeke 2026-11-25 and 2026-12-15: the gate properties of each path; a record must
// have every one of them true. The record gate (SYNC_RECORD_GATE_PROPERTY, when set and not
// "none") is on both paths; SYNC_UPDATE_GATE_PROPERTY adds its property to the update path. The
// create path has no path property of its own (12/15: SYNC_CREATE_GATE_PROPERTY is not read); a
// create also needs the object's create signal (12/22: caseReachedIntakeComplete,
// employeeCreateSignalIsSet), checked in decide() below, except for a HubSpot webhook with the exist
// check in use (entryRuleApplies). So:
//   record gate only:                 create [record gate], update [record gate]
//   record gate and the update gate:  create [record gate], update [record gate, updates]
//   update gate only (production):    create [],            update [updates]
// 12/29: when the update gate is eligible_for_cr_integration_update (always so in production),
// exist_in_central_reach decides too (`exist`, there only then). A create needs it to be False, as
// the HubSpot create workflows do: a blank one may be an old record that nobody marked yet, and the
// ongoing-update workflows send every edited record here. An update needs it True. With any other
// update gate (no `exist`) the create path of the last row is refused altogether
// (createPathRefused below).
// The one place the rule lives; both workers, the poller and the daily sweep use it.
export function gateProperties(sync) {
  const recordGate = sync?.recordGateProperty || null;
  const pathGates = (pathGate) => [...new Set([recordGate, pathGate || null].filter(Boolean))];
  return {
    create: pathGates(null),
    update: pathGates(sync?.updateGateProperty),
    ...(sync?.updateGateProperty === UPDATE_ELIGIBLE_PROPERTY ? { exist: EXIST_PROPERTY } : {})
  };
}

// The gate properties a worker must read: both paths', whichever path the record is on.
export function gatePropertyNames(gates) {
  return [
    ...new Set([
      ...(gates?.create || []),
      ...(gates?.update || []),
      ...(gates?.exist ? [gates.exist] : [])
    ])
  ];
}

// Whether the hourly poller and the daily sweep search backup creates: the create path has a gate
// property (the sandbox's record gate), or SYNC_BACKUP_CREATES_ENABLED is on and
// exist_in_central_reach decides a create (production). Never on the create signal alone.
export function backupCreatesAreSearched(sync) {
  const gates = gateProperties(sync);
  return gates.create.length > 0 || (sync?.backupCreatesEnabled === true && Boolean(gates.exist));
}

// Fail closed until the production gate re-review (Zeke 2026-12-15: "Keep the update gate, and
// then we will re-review before launching into production"). On the production portal, with nothing
// that decides a create (no record gate and no `exist` check), every record with no CR ID in
// HubSpot is refused: a new record, and a record linked only in Cosmos (HubSpot has no CR ID, the
// link record holds one). The update path (CR ID in HubSpot) and the sandbox, where the record
// gate is always required, are not touched by this rule.
export function createPathRefused({ portalId, gates }) {
  return (
    String(portalId ?? "").trim() === PRODUCTION_PORTAL_ID &&
    (gates?.create || []).length === 0 &&
    !gates?.exist
  );
}

// owner 12/29: "The create triggers for each entity are handled in the workflows, not in the code." With
// the exist check in use, a record sent by a HubSpot webhook was chosen by its create workflow, so its
// create signal is not asked for. Every other source has no workflow in front of it and still needs
// the signal, and so does any older gate setting.
function entryRuleApplies({ gates, source }) {
  return !(gates?.exist && isHubSpotWebhookSource(source));
}

// createUnfinished (12/29): the integration's own create wrote the CR ID to HubSpot but has not finished
// (updateGrantIsDue). Its retry may come before HubSpot's exist check has ticked exist_in_central_reach,
// so that box is not asked for.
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
  source = null,
  gates = null,
  createUnfinished = false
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
  if (gates?.exist) {
    const exists = isTestRecord(properties?.[gates.exist]);
    if (path === "create" && exists) {
      return { eligible: false, reason: SKIP_REASONS.EXISTS_IN_CENTRALREACH };
    }
    if (path === "create" && !isMarkedFalse(properties?.[gates.exist])) {
      return { eligible: false, reason: SKIP_REASONS.EXIST_NOT_MARKED };
    }
    if (path === "update" && !exists && !createUnfinished) {
      return { eligible: false, reason: SKIP_REASONS.RECORD_GATE, gate: path };
    }
  }
  if (!includeTestRecords && isTestRecord(properties?.[TEST_RECORD_PROPERTY])) {
    return { eligible: false, reason: SKIP_REASONS.TEST_RECORD };
  }
  if (excludedStage) {
    return { eligible: false, reason: SKIP_REASONS.EXCLUDED_STAGE };
  }
  if (!linked && !entryIsYes && entryRuleApplies({ gates, source })) {
    return { eligible: false, reason: SKIP_REASONS.ENTRY_NOT_YES };
  }
  return { eligible: true, reason: null };
}

// Requirement 1: create only when the Case has reached Intake Complete (asked for unless a HubSpot
// webhook sent it; entryRuleApplies) and no CR record is linked.
// Requirement 2: a linked Case keeps syncing whatever the create signal says.
export function caseSyncEligibility({
  properties,
  linked,
  hubspotHasCrId = false,
  portalId = null,
  includeTestRecords = false,
  source = null,
  gates = null,
  createUnfinished = false
}) {
  return decide({
    properties,
    linked,
    hubspotHasCrId,
    portalId,
    includeTestRecords,
    source,
    gates,
    createUnfinished,
    excludedStage: EXCLUDED_STAGES.has(String(properties?.dealstage ?? "").trim()),
    entryIsYes: caseReachedIntakeComplete(properties)
  });
}

// Same rules for BCBA and BT/RBT, except the create signal: an unlinked employee is created only
// when its create signal is set (employeeCreateSignalIsSet; not asked for on a HubSpot webhook, see
// entryRuleApplies); the skip reason is still entry_not_yes. There is no stage exclusion for employees.
// Zeke 12/18: "Anything marked No-made inactive does not need updates in Central reach." A linked
// employee (a CR ID in HubSpot or in its link record) whose entered_in_centralreach is
// "No- Made Inactive" is skipped (made_inactive): no field or label update. 12/22: the change to
// Inactive itself is sent once by the worker (src/lib/employeeStatus.mjs). Checked after the gates above, so a record they skip keeps its reason.
// 12/23: an employee that is not linked and is marked Inactive is not created (inactive_not_created);
// it is created, Active, once HubSpot says otherwise. createPending: a create was sent and its answer
// never arrived, so the worker looks it up first and decides there (it may exist in CentralReach).
export function employeeSyncEligibility({
  employeeType,
  properties,
  linked,
  hubspotHasCrId = false,
  portalId = null,
  includeTestRecords = false,
  source = null,
  gates = null,
  createUnfinished = false,
  createPending = false,
  bcbaInactiveSignalDeactivate
}) {
  const decision = decide({
    properties,
    linked,
    hubspotHasCrId,
    portalId,
    includeTestRecords,
    source,
    gates,
    createUnfinished,
    excludedStage: false,
    entryIsYes: employeeCreateSignalIsSet(employeeType, properties)
  });
  if (decision.eligible && linked && isMadeInactive(properties)) {
    return { eligible: false, reason: SKIP_REASONS.MADE_INACTIVE };
  }
  if (
    decision.eligible &&
    !linked &&
    !createPending &&
    employeeIsMarkedInactive({ employeeType, properties, bcbaInactiveSignalDeactivate })
  ) {
    return { eligible: false, reason: SKIP_REASONS.INACTIVE_NOT_CREATED };
  }
  return decision;
}
