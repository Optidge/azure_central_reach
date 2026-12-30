import { employeeBackupCreateOf, getConfig, hubspotPortalSettings } from "../lib/config.mjs";
import { safeLog } from "../lib/safeLog.mjs";
import { buildErrorLog } from "../lib/errors.mjs";
import { acquireLease, createStateClient, getState, putState, releaseLease } from "../lib/cosmosState.mjs";
import {
  createHubSpotClient,
  getBtRbtRecordById,
  getBcbaRecordById,
  updateEmployeeWritebackWithFallback
} from "../lib/hubspotClient.mjs";
import {
  createCentralReachClient,
  createOrUpdateEmployee,
  convertGenericToEmployee,
  getEmployeeContactForm,
  findEmployeeByExternalSystemId,
  getEmployeeByContactId,
  buildEmployeePayloadForContactId,
  checkHeldSsnSendable,
  PRIMARY_EMAIL_DIFFERS_WARNING,
  heldEmployeeContact,
  updateClientMetadata
} from "../lib/centralReachClient.mjs";
import {
  findHubSpotRecordsByEmployeeId,
  findHubSpotRecordsByWorkdayId,
  getOwnerById
} from "../lib/hubspotClient.mjs";
import { readCareCoordinatorOwner } from "./careCoordinatorOwner.mjs";
import {
  CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS,
  centralReachLabelText
} from "../constants/centralReach.mjs";
import {
  CHANGE_NOT_FROM_WEBHOOK,
  HubSpotReadError,
  MAPPING_VERSION,
  canonicalizeLabels,
  changedMetadata,
  changedNamesFromHashes,
  explicitMetadata,
  fieldHashes,
  hashMappedState,
  BACKUP_CREATE_CLOCK_UNREADABLE,
  BACKUP_CREATE_NOT_DUE,
  hubspotTimeMs,
  isBackupPathSource,
  isStateClientUnavailable,
  keepOmittedFieldHashes,
  keepSavedFieldHashes,
  keepUnwrittenCoreFields,
  mappedKeysMatchRead,
  metadataClearFieldIds,
  unusableHeldEmployeeDateOfBirth,
  writtenFieldHashes
} from "../lib/mappedState.mjs";
import {
  NO_IN_PROGRESS,
  NO_PENDING_CONVERT,
  NO_PENDING_CREATE,
  hashesForContact,
  inProgressFields,
  inProgressHashesFor,
  isDigitsOnly,
  labelFieldsAfterSend,
  labelPostFromError,
  labelsPendingFields,
  labelsPendingFor,
  lastLabelPostFor,
  pendingConvertFields,
  pendingConvertFor,
  pendingConvertIsRecent,
  pendingCreateFields,
  pendingCreateHasTime,
  pendingCreateIsRecent,
  pendingCreateStamp,
  saveLinkRecord,
  savedHashesForContact
} from "../lib/linkRecord.mjs";
import { unreadableAnswerError } from "../lib/unreadableAnswer.mjs";
import {
  INACTIVE_SIGNAL_CODES,
  NO_PLACEHOLDER,
  PLACEHOLDER_STATUS,
  holdsPendingCreate,
  inactiveSignalApplies,
  inactiveSignalDue,
  inactiveSignalFieldsAfter,
  placeholderCreateFields,
  placeholderFailureCode,
  placeholderFieldsAfter,
  placeholderIsActive,
  placeholderLogCode,
  placeholderStatusAtCreate,
  placeholderStatusFor,
  startDateProperties
} from "../lib/placeholderActivation.mjs";
import {
  enteredPendingFields,
  enteredPendingOf,
  enteredValueAfterCreate,
  enteredValueAfterIsActive,
  enteredWritebackPatch
} from "../lib/enteredInCentralReach.mjs";
import {
  STATUS_CODES,
  STATUS_SENDING,
  crContactType,
  hubspotIsActive,
  statusChangeDue,
  statusFields,
  statusIsFirstSeenActive
} from "../lib/employeeStatus.mjs";
import { createSyncRunSummary, reasonCodeOfError } from "../lib/syncRunSummary.mjs";
import {
  FAILURE_KINDS,
  classifyFailure,
  contactTypeUnclearError,
  convertStillPendingError,
  createStillPendingError,
  isLastAttempt,
  labelPostUnconfirmedError,
  metadataWriteFailedError,
  permanentFailureReason
} from "../lib/retry.mjs";
import {
  NO_UPDATE_GRANT,
  updateGrantFields,
  updateGrantIsDue,
  updateGrantProperties
} from "../lib/updateGrant.mjs";
import { filterWritebackProperties } from "../lib/writebackAllowlist.mjs";
import { buildEmployeePayload } from "../mappings/employees/buildEmployeePayload.mjs";
import {
  employeeMappedProperties,
  employeeRequestProperties,
  knownMetadataFieldIds
} from "../mappings/employees/employeeProperties.mjs";
import { UNMAPPED_LABEL_VALUE } from "../mappings/shared/unmappedLabelValue.mjs";
import { validateEmployeePayload } from "../mappings/employees/validateEmployeePayload.mjs";
import { STATE_TYPES } from "../constants/state.mjs";
import {
  BCBA_CHECKLIST_PROPERTY,
  BT_RBT_CHECKLIST_PROPERTY,
  BCBA_CREATE_EMAIL_PROPERTY,
  BT_RBT_CREATE_CHECKPOINT_PROPERTY,
  EMPLOYEE_INACTIVE_SIGNAL,
  ENTERED_IN_CENTRALREACH,
  HUBSPOT_EMPLOYEE_TYPES,
  TEST_RECORD_PROPERTY
} from "../constants/hubspot.mjs";
import {
  LABEL_LEFT_OUT_CODE,
  LABEL_LEFT_OUT_MESSAGE,
  ANOTHER_HUBSPOT_RECORD_LINKED,
  CONFLICTING_EXTERNAL_IDS,
  BCBA_CONVERT_LOCATION_NEEDED,
  BCBA_WORK_LOCATION_NEEDED,
  CONVERT_LOCATION_NEEDED,
  CONVERT_TURNED_OFF,
  convertRefused,
  crIdNotDigits,
  missingPropertiesReason,
  RETRIES_USED_UP,
  STATUS_IDENTITY_NOT_CONFIRMED,
  unreadableDate,
  unreadableValue,
  unreadableValuesSkipped,
  withLabelsLeftOut,
  WORKDAY_ALREADY_IN_CENTRALREACH,
  FOUND_IN_CENTRALREACH_NOT_UPDATED,
  WORK_LOCATION_NEEDED,
  WORKDAY_ID_MISMATCH
} from "../constants/syncReasons.mjs";
import { UNREADABLE_SKIP_WARNINGS, UNREADABLE_SKIPPED_REASON_CODE } from "../lib/fieldFormats.mjs";
import {
  CHECKLIST_TICKED_WORKDAY_BLANK,
  RECORD_ID_WITH_CHECKLIST_TICKED,
  checklistTicked,
  employeeCreateLookupDecision,
  linkedEmployeeIdentity,
  statusIdentityConfirmed,
  workdayIdIsValid
} from "../lib/syncDecisions.mjs";
import {
  SKIP_REASONS,
  employeeIsMarkedInactive,
  employeeSyncEligibility,
  gateProperties,
  gatePropertyNames
} from "../lib/syncEligibility.mjs";

// The link record never expires. Attempt details (last error, invocation) are a second record
// that may expire. Both ids start with the portal ID.
const EMPLOYEE_LINK_PK = "sync:employee";
const EMPLOYEE_ATTEMPT_PK = "sync-attempt:employee";

// Row 3.20: the reason codes of the summary line, for the outcomes this worker decides on
// purpose. A code, never the sentence written to HubSpot.
const DECIDED_CODES = Object.freeze({
  CR_ID_NOT_DIGITS: "CR_ID_NOT_DIGITS",
  HUBSPOT_PROPERTY_MISSING: "HUBSPOT_PROPERTY_MISSING",
  UNREADABLE_DATE: "UNREADABLE_DATE",
  UNREADABLE_VALUE: "UNREADABLE_VALUE",
  VALIDATION_FAILED: "VALIDATION_FAILED",
  ANOTHER_HUBSPOT_RECORD_LINKED: "ANOTHER_HUBSPOT_RECORD_LINKED",
  CONFLICTING_EXTERNAL_IDS: "CONFLICTING_EXTERNAL_IDS",
  WORKDAY_ALREADY_IN_CENTRALREACH: "WORKDAY_ALREADY_IN_CENTRALREACH",
  FOUND_IN_CENTRALREACH: "FOUND_IN_CENTRALREACH",
  WORK_LOCATION_NEEDED: "WORK_LOCATION_NEEDED",
  EMPLOYEE_CREATE_TURNED_OFF: "EMPLOYEE_CREATE_TURNED_OFF",
  CR_CREATE_REJECTED: "CR_CREATE_REJECTED",
  CONVERT_TURNED_OFF: "CONVERT_TURNED_OFF",
  CONVERT_REFUSED: "CONVERT_REFUSED"
});

// Rule 5.4: the code of each identity check sentence (src/lib/syncDecisions.mjs).
const IDENTITY_CODES = new Map([
  [WORKDAY_ID_MISMATCH, "WORKDAY_ID_MISMATCH"],
  [STATUS_IDENTITY_NOT_CONFIRMED, "STATUS_IDENTITY_NOT_CONFIRMED"]
]);

// Rule 5.4 (Q-070): the info line of each checklist note.
const Q070_NOTE_MESSAGES = new Map([
  [
    RECORD_ID_WITH_CHECKLIST_TICKED,
    "CentralReach holds the HubSpot record ID as External System ID and the checklist is ticked (Q-070)."
  ],
  [CHECKLIST_TICKED_WORKDAY_BLANK, "The checklist is ticked and the Workday ID is blank in HubSpot (Q-070)."]
]);

// 12/11 Zeke (BB4 follow-up 1, BB5 QA a): the CentralReach ContactId is written into employee_id
// after a create, and on a later run only while employee_id is blank. A different value already in
// HubSpot is never overwritten: this warning is logged (names and codes only, never either value,
// BR21) and the run goes on with HubSpot's value, as before.
export const CR_ID_DIFFERS_WARNING = Object.freeze({
  message:
    "Employee CR ID in HubSpot differs from the CentralReach ContactId the integration saved; HubSpot's value is kept, not overwritten.",
  code: "CR_ID_DIFFERS_FROM_SAVED_LINK"
});

function identityCode(reason) {
  return IDENTITY_CODES.get(reason) ?? null;
}

// A run that is held on purpose and retried: another run holds the record, or a create or a
// change from generic to employee was sent a short time ago and CentralReach does not show it yet. The summary line says `waiting`, as the
// Case worker's does.
const WAITING_CODES = new Set(["SYNC_IN_PROGRESS", "CR_CREATE_PENDING", "CR_CONVERT_PENDING"]);

function ensureRecordId(recordId) {
  const normalized = String(recordId || "").trim();
  if (!normalized) {
    throw new Error("recordId is required");
  }
  return normalized;
}

function ensureEmployeeType(employeeType) {
  const normalized = String(employeeType || "").trim();
  if (
    normalized !== HUBSPOT_EMPLOYEE_TYPES.BT_RBT &&
    normalized !== HUBSPOT_EMPLOYEE_TYPES.BCBA
  ) {
    throw new Error("employeeType must be bt_rbt or bcba");
  }
  return normalized;
}

function hashPayload(payload) {
  return hashMappedState(payload);
}

function asReadFailure(error, scope) {
  if (error?.code === "HUBSPOT_READ_FAILED") {
    return error;
  }
  const status = error?.response?.status;
  if (status === 401 || status === 403) {
    return new HubSpotReadError(scope, status);
  }
  return null;
}

async function claimRecordLock(claim, input) {
  try {
    return await claim(input);
  } catch (error) {
    if (isStateClientUnavailable(error)) {
      return true;
    }
    throw error;
  }
}

async function readPriorSyncState(readState, pk, id) {
  try {
    return await readState({ pk, id });
  } catch (error) {
    if (isStateClientUnavailable(error)) {
      return null;
    }
    throw error;
  }
}

function buildCentralReachContactUrl(contactId) {
  const id = String(contactId || "").trim();
  if (!id) {
    return null;
  }
  return `https://members.centralreach.com/#contacts/details/?id=${id}`;
}

// includeCrId false: the link URL only. Used when HubSpot already holds a CR ID, which is never
// written over (12/11 Zeke, BB5 QA a).
function linkProperties({ employeeType, employeeIdProperty, contactId, includeCrId = true }) {
  if (!contactId) {
    return {};
  }
  const linkProperty =
    employeeType === HUBSPOT_EMPLOYEE_TYPES.BT_RBT
      ? "central_reach_link_to_rt_rbt"
      : "central_reach_record_link";
  return {
    ...(includeCrId ? { [employeeIdProperty]: String(contactId) } : {}),
    [linkProperty]: buildCentralReachContactUrl(contactId)
  };
}

function buildWritebackPropertyPatch({
  employeeType,
  employeeIdProperty,
  payloadHash,
  status,
  contactId,
  includeCrId = true,
  errorMessage
}) {
  const now = new Date().toISOString();
  const base = {
    last_sync_status: status,
    last_sync_at: now,
    last_sync_error: errorMessage || "",
    integration_last_write: now,
    updated_by_integration: true
  };

  if (payloadHash && status !== "error") {
    base.last_sync_hash = payloadHash;
  }
  return {
    ...base,
    ...linkProperties({ employeeType, employeeIdProperty, contactId, includeCrId })
  };
}

// Row 3.7: does HubSpot already show the status and the reason this run would write?
function statusIsShown(properties, status, reason) {
  return (
    String(properties?.last_sync_status ?? "").trim() === status &&
    String(properties?.last_sync_error ?? "").trim() === String(reason || "").trim()
  );
}

// Row 4.18 (rule 5.8): HubSpot answers a blank property with a null key (P.7 (b), 2026-11-20),
// so a requested property whose key is missing from the answer was not read. Returns those names.
function missingKeys(properties, names) {
  const answer = properties && typeof properties === "object" ? properties : {};
  return names.filter((name) => !Object.hasOwn(answer, name));
}

function missingMappedProperties(employeeType, properties) {
  return missingKeys(properties, employeeMappedProperties(employeeType));
}

// The requested properties, besides the mapped ones, that the gate and the status check read
// before anything is mapped (rule 5.1, row 3.7). The configured gate properties (record gate and
// update gate) are added by the worker, and so are the create signal's properties
// (createSignalProperties, 12/22), read on every run. The CR ID property and the checklist are checked after the gate.
// Zeke 12/18: entered_in_centralreach too ("No- Made Inactive" skips a linked employee): a key
// not read decides nothing.
const EMPLOYEE_GATE_AND_STATUS_PROPERTIES = Object.freeze([
  TEST_RECORD_PROPERTY,
  ENTERED_IN_CENTRALREACH.property,
  "last_sync_status",
  "last_sync_error"
]);

// 12/22: the properties that decide a create (employeeCreateSignalIsSet, syncEligibility.mjs).
function createSignalProperties(employeeType) {
  return employeeType === HUBSPOT_EMPLOYEE_TYPES.BCBA
    ? [BCBA_CREATE_EMAIL_PROPERTY]
    : [BT_RBT_CREATE_CHECKPOINT_PROPERTY, ...startDateProperties(employeeType)];
}

// Rule 5.7: the employee read cannot supply the date of birth the PUT must send back.
function unusableDateOfBirthError(answer) {
  return unreadableAnswerError({
    code: "CR_EMPLOYEE_READ_FAILED",
    call: "GET /contacts/employee/{id}",
    status: null,
    expected: "the employee's date of birth under contact, blank or starting with YYYY-MM-DD",
    expectedFields: ["contact", "contact.dateOfBirth"],
    reasonField: "contact.dateOfBirth",
    answer
  });
}

// Row 3.20: the operation of the summary line from the answer of createOrUpdateEmployee. A create
// that CentralReach rejected was still sent; a create that is turned off was not.
function operationOf(syncResult) {
  if (syncResult?.operation === "create" || syncResult?.operation === "create_rejected") {
    return "create";
  }
  return syncResult?.operation === "update" ? "update" : "none";
}

function getWorkflowStateId(portalId, employeeType, recordId) {
  return `${portalId}:${employeeType}:${recordId}`;
}

function syncInProgress() {
  const busy = new Error("SyncInProgress");
  busy.code = "SYNC_IN_PROGRESS";
  return busy;
}

// lastAttempt is set by the queue worker when this message has used its five retries. attempt is
// the number of retries the message has used (row 3.20, the summary line); null when not passed.
// With source it also decides whether a failure is the last attempt (item 20: one retry for a
// daily sweep message, isLastAttempt in retry.mjs).
export async function runEmployeeSyncWorkflow(
  { recordId, employeeType, hsLastModifiedDate, source, context, lastAttempt = false, attempt = null },
  dependencies = {}
) {
  const getRuntimeConfig = dependencies.getConfig || getConfig;
  const initHubSpot = dependencies.createHubSpotClient || createHubSpotClient;
  const initCentralReach = dependencies.createCentralReachClient || createCentralReachClient;
  const initState = dependencies.createStateClient || createStateClient;
  const fetchBtRbt = dependencies.getBtRbtRecordById || getBtRbtRecordById;
  const fetchBcba = dependencies.getBcbaRecordById || getBcbaRecordById;
  const getOwner = dependencies.getOwnerById || getOwnerById;
  const upsertEmployee = dependencies.createOrUpdateEmployee || createOrUpdateEmployee;
  const findByExternalId =
    dependencies.findEmployeeByExternalSystemId || findEmployeeByExternalSystemId;
  const findHolders =
    dependencies.findHubSpotRecordsByEmployeeId || findHubSpotRecordsByEmployeeId;
  const findWorkdayHolders =
    dependencies.findHubSpotRecordsByWorkdayId || findHubSpotRecordsByWorkdayId;
  const fetchCrEmployeeById = dependencies.getEmployeeByContactId || getEmployeeByContactId;
  const convertToEmployee = dependencies.convertGenericToEmployee || convertGenericToEmployee;
  const preserveIdentifiers =
    dependencies.buildEmployeePayloadForContactId || buildEmployeePayloadForContactId;
  const pushMetadata = dependencies.updateClientMetadata || updateClientMetadata;
  const writeEmployeeWriteback =
    dependencies.writeEmployeeWriteback ||
    (async ({ objectTypeId, recordId, properties, employeeIdProperty }) =>
      updateEmployeeWritebackWithFallback({
        objectTypeId,
        recordId,
        properties,
        employeeIdProperty
      }));
  const saveState = dependencies.putState || putState;
  const readState = dependencies.getState || getState;
  const claimLock = dependencies.acquireLease || acquireLease;
  const unlock = dependencies.releaseLease || releaseLease;
  const mapPayload = dependencies.buildEmployeePayload || buildEmployeePayload;
  const validatePayload = dependencies.validateEmployeePayload || validateEmployeePayload;
  const decideEligibility = dependencies.employeeSyncEligibility || employeeSyncEligibility;
  const digestPayload = dependencies.hashPayload || hashPayload;
  const logger = dependencies.safeLog || safeLog;
  const buildError = dependencies.buildErrorLog || buildErrorLog;
  // The clock, in milliseconds. Row 3.15 measures the age of a pending create with it.
  const now = dependencies.now || Date.now;
  // Row L.3: the wait between the label read-backs. Only a test sets it; otherwise the sender's
  // own default applies.
  const labelReadBackOptions =
    dependencies.labelReadBackDelayMs === undefined
      ? {}
      : { labelReadBackDelayMs: dependencies.labelReadBackDelayMs };

  const normalizedRecordId = ensureRecordId(recordId);
  const normalizedEmployeeType = ensureEmployeeType(employeeType);
  const isBcba = normalizedEmployeeType === HUBSPOT_EMPLOYEE_TYPES.BCBA;

  // Row 3.20: one `Sync run summary.` line per run, logged in `finally`, also when configuration
  // or a client fails (the portal is set once it is known). Only names, IDs, codes and counts:
  // never a field value.
  const summary = createSyncRunSummary({
    workflow: `employeeSync:${normalizedEmployeeType}`,
    recordId: normalizedRecordId,
    portalId: null,
    source: source || null,
    invocationId: context?.invocationId || null,
    attempt
  });
  // Every CentralReach call of the run reports itself here (src/lib/centralReachClient.mjs).
  const onCall = summary.onCall;

  // Set at the start of the `try` below, so a configuration or client failure still ends in
  // `finally` with its summary line. Until they are set, nothing is read or written.
  let config = null;
  let portalId = null;
  let objectTypeId = null;
  let employeeIdProperty = "employee_id";
  // Item 24: the gate of each path; both are read on every run.
  let gates = gateProperties(null);
  let checklistProperty = null;
  let properties = [];
  let stateId = null;
  const prepareRun = () => {
    config = getRuntimeConfig();
    // Any portal that is not in the table is invalid configuration: nothing is read or written.
    ({ portalId } = hubspotPortalSettings(config.hubspot?.hubspotPortalId));
    summary.setPortalId(portalId);
    objectTypeId =
      normalizedEmployeeType === HUBSPOT_EMPLOYEE_TYPES.BT_RBT
        ? config.hubspot.btRbtObjectTypeId
        : config.hubspot.bcbaObjectTypeId;
    employeeIdProperty = config.hubspot.employeeIdProperty || "employee_id";
    gates = gateProperties(config.sync);
    checklistProperty =
      normalizedEmployeeType === HUBSPOT_EMPLOYEE_TYPES.BT_RBT
        ? BT_RBT_CHECKLIST_PROPERTY
        : BCBA_CHECKLIST_PROPERTY;
    properties = [...employeeRequestProperties(normalizedEmployeeType), employeeIdProperty];
    for (const name of gatePropertyNames(gates)) {
      if (!properties.includes(name)) {
        properties.push(name);
      }
    }

    initHubSpot(config);
    initCentralReach(config);
    initState(config);
    stateId = getWorkflowStateId(portalId, normalizedEmployeeType, normalizedRecordId);
  };

  const readLink = () => readPriorSyncState(readState, EMPLOYEE_LINK_PK, stateId);
  // Every link record write merges into what is stored (src/lib/linkRecord.mjs).
  const saveLinkFields = (changes) =>
    saveLinkRecord({
      readState: readLink,
      saveState,
      pk: EMPLOYEE_LINK_PK,
      id: stateId,
      changes
    });
  const saveAttempt = (type, data) =>
    saveState({
      pk: EMPLOYEE_ATTEMPT_PK,
      id: stateId,
      type,
      ttlSeconds:
        type === STATE_TYPES.SUCCESS ? config.ttl.successTtlSeconds : config.ttl.failTtlSeconds,
      data: {
        workflow: "employeeSync",
        employeeType: normalizedEmployeeType,
        ...data,
        hsLastModifiedDate: hsLastModifiedDate ? String(hsLastModifiedDate) : null,
        invocationId: context?.invocationId || null,
        updatedAt: new Date().toISOString()
      }
    });

  // The record lease. Its etag is the owner token: only this run can release it.
  let lease = null;
  // Known CR id. A failure must keep it (Requirement 9: retries never duplicate a create).
  let linkedContactId = null;
  let hubspotHasContactId = false;
  // Rule 5.1: a record the gate would skip gets no HubSpot writeback. Until the gate has been
  // checked and passed, a failure writes nothing to HubSpot; the dead-letter alert reports it.
  let gatePassed = false;
  // Row 3.7: the status and reason HubSpot shows, from the read of this run and then from this
  // run's own writes. A status HubSpot already shows is not written again: every write moves
  // hs_lastmodifieddate, and the hourly poller would queue the record again without end.
  let shown = null;
  const writeHubSpot = async (patch) => {
    const result = await writeEmployeeWriteback({
      objectTypeId,
      recordId: normalizedRecordId,
      employeeIdProperty,
      properties: filterWritebackProperties(patch, {
        kind: "employee",
        idProperty: employeeIdProperty
      })
    });
    summary.noteWriteback(patch.last_sync_status);
    if (patch.last_sync_status !== undefined) {
      shown = {
        last_sync_status: patch.last_sync_status,
        last_sync_error: patch.last_sync_error
      };
    }
    return result;
  };
  // Contract P.5 (e): true once this run created the employee or linked the record to its own
  // earlier create. The catch block then saves labelsPending with the CR id.
  let ownCreateThisRun = false;
  // 12/29: true while the integration's own create still owes HubSpot the update tick
  // (src/lib/updateGrant.mjs). It goes out with the CR ID, in every write that sends the ID.
  let grantDue = false;
  const newLinkProperties = (contactId) => ({
    ...linkProperties({ employeeType: normalizedEmployeeType, employeeIdProperty, contactId }),
    ...updateGrantProperties(grantDue)
  });
  // Zeke 12/18: the entered_in_centralreach value this run's CentralReach step decided ("Yes - Generic"
  // or "Yes"; null: none), and whether the final writeback has written it. A run that fails before
  // that keeps it in the link record (enteredInCentralReachPending) for the next run.
  let enteredThisRun = null;
  let enteredWritten = false;
  // Danny item 4 (review N1): true once this run's link is to a create whose placeholder status was
  // saved before it had a CR ID (this run created it, or CentralReach holds its pending create ID).
  // Only then is that status bound to the CR ID, in saveLink and in the catch block.
  let placeholderOwnedThisRun = false;
  try {
    prepareRun();
    lease = await claimRecordLock(claimLock, {
      pk: "sync-lock:employee",
      id: stateId,
      ttlSeconds: config.ttl.leaseTtlSeconds
    });
    if (!lease) {
      throw syncInProgress();
    }

    const fetchRecord = async () => {
      try {
        return normalizedEmployeeType === HUBSPOT_EMPLOYEE_TYPES.BT_RBT
          ? await fetchBtRbt(normalizedRecordId, objectTypeId, properties)
          : await fetchBcba(normalizedRecordId, objectTypeId, properties);
      } catch (error) {
        const readError = asReadFailure(error, "employee");
        if (readError) {
          throw readError;
        }
        throw error;
      }
    };

    const hubspotRecord = await fetchRecord();
    const hubspotProps = hubspotRecord?.properties || {};
    shown = {
      last_sync_status: hubspotProps.last_sync_status,
      last_sync_error: hubspotProps.last_sync_error
    };

    // Rule 5.8, row 4.18: a key the gate or the status check reads that is not in the HubSpot
    // answer was not read. A missing test_record would let a test record through, a missing
    // entry or gate key would decide the gate from nothing, and a missing status key would write
    // the status again on every run. Nothing is decided and nothing is written to HubSpot (rule
    // 5.1: the gate has not passed); the run is retried.
    const missingGateKeys = missingKeys(hubspotProps, [
      ...EMPLOYEE_GATE_AND_STATUS_PROPERTIES,
      ...createSignalProperties(normalizedEmployeeType),
      ...gatePropertyNames(gates)
    ]);
    if (missingGateKeys.length > 0) {
      throw new HubSpotReadError(`employee:${missingGateKeys.join(",")}`);
    }

    const prior = (await readLink())?.data || {};
    const hubspotContactId = String(hubspotProps?.[employeeIdProperty] || "").trim();
    let existingContactId = hubspotContactId || String(prior.crContactId || "").trim() || null;
    linkedContactId = existingContactId;
    hubspotHasContactId = Boolean(hubspotContactId);
    let linkSaved = false;
    const createUnfinished = updateGrantIsDue(gates, prior, existingContactId);
    grantDue = !hubspotContactId && createUnfinished;
    // 12/29: a value outside the Workday ID format may be a Social Security number. From here on it
    // counts as blank: not compared, looked up, saved (also not as a hash) or sent.
    const workdayId = workdayIdIsValid(hubspotProps.workday_id)
      ? String(hubspotProps.workday_id).trim()
      : "";
    // Zeke 12/18: what decides whether the Inactive signal applies to this record (its type, its
    // `inactive` value and the BCBA_INACTIVE_SIGNAL_DEACTIVATE setting; src/lib/config.mjs).
    const signalRule = {
      employeeType: normalizedEmployeeType,
      properties: hubspotProps,
      bcbaInactiveSignalDeactivate: config.features?.bcbaInactiveSignalDeactivate
    };

    const eligibility = decideEligibility({
      employeeType: normalizedEmployeeType,
      properties: hubspotProps,
      linked: Boolean(existingContactId),
      hubspotHasCrId: hubspotHasContactId,
      portalId,
      includeTestRecords: Boolean(config.sync?.includeTestRecords),
      source,
      gates,
      createUnfinished,
      createPending: String(prior.pendingCreateExternalId ?? "").trim() !== "",
      bcbaInactiveSignalDeactivate: signalRule.bcbaInactiveSignalDeactivate
    });
    // No Central Reach call and no HubSpot writeback for a skipped employee.
    const skipRun = (reason, gate = null) => {
      summary.setOutcome("skipped", reason);
      logger("info", "Employee sync skipped by eligibility gate.", {
        workflow: "employeeSync",
        recordId: normalizedRecordId,
        employeeType: normalizedEmployeeType,
        source: source || null,
        reason,
        gate,
        linked: Boolean(existingContactId),
        invocationId: context?.invocationId || null
      });
      return {
        ok: true,
        recordId: normalizedRecordId,
        employeeType: normalizedEmployeeType,
        status: "skipped",
        reason
      };
    };
    // 12/22: an employee marked Inactive in HubSpot gets that one change (setInactiveOnly below) and
    // is skipped from then on.
    const statusDue = statusChangeDue({
      properties: hubspotProps,
      linkData: prior,
      contactId: existingContactId
    });
    const setInactiveOnly =
      eligibility.reason === SKIP_REASONS.MADE_INACTIVE && statusDue === false;
    if (!eligibility.eligible && !setInactiveOnly) {
      // Item 24: only a record_gate skip names its path; setGate throws for anything else.
      if (eligibility.reason === SKIP_REASONS.RECORD_GATE) {
        summary.setGate(eligibility.gate);
      }
      return skipRun(eligibility.reason, eligibility.gate || null);
    }
    // 12/04 Zeke: "The workflow in hubspot that contains a webhook sending the event is what
    // handles the creates. The pollers are for back ups only." An unlinked employee queued by the
    // poller or the daily sweep is a backup create, allowed only once its clock, read in this run,
    // is at least EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES old. The clock is hs_lastmodifieddate (no
    // stamp property exists for the create signal being set; config.mjs employeeBackupCreateSettings).
    // Otherwise it is skipped: no CentralReach call and no HubSpot write (a write would move the
    // clock). An unreadable clock is skipped with a warning, never created early.
    if (!existingContactId && isBackupPathSource(source)) {
      const { waitMs } = employeeBackupCreateOf(config.sync);
      const clockMs = hubspotTimeMs(hubspotProps.hs_lastmodifieddate);
      const reason = !Number.isFinite(clockMs)
        ? BACKUP_CREATE_CLOCK_UNREADABLE
        : now() - clockMs < waitMs
          ? BACKUP_CREATE_NOT_DUE
          : null;
      if (reason) {
        logger(
          reason === BACKUP_CREATE_CLOCK_UNREADABLE ? "warn" : "info",
          reason === BACKUP_CREATE_CLOCK_UNREADABLE
            ? "Employee sync skipped: a backup create has no readable clock (hs_lastmodifieddate)."
            : "Employee sync skipped: a backup create waits for the waiting time.",
          {
            workflow: "employeeSync",
            recordId: normalizedRecordId,
            employeeType: normalizedEmployeeType,
            source,
            reason,
            invocationId: context?.invocationId || null
          }
        );
        summary.setOutcome("skipped", reason);
        return {
          ok: true,
          recordId: normalizedRecordId,
          employeeType: normalizedEmployeeType,
          status: "skipped",
          reason
        };
      }
    }
    gatePassed = true;

    // The status is written only when HubSpot does not show it yet; the CR id and the link when
    // HubSpot lacks them.
    // Row 3.20: callers write `return await decided(...)`, so the summary line in `finally` is
    // logged after the writes.
    const decided = async ({ status, reason, code, contactId = null, fail = false }) => {
      const patch = {
        ...(statusIsShown(shown, status, reason)
          ? {}
          : buildWritebackPropertyPatch({
              employeeType: normalizedEmployeeType,
              employeeIdProperty,
              status,
              errorMessage: reason || ""
            })),
        ...(contactId && !hubspotHasContactId
          ? newLinkProperties(contactId)
          : {})
      };
      if (Object.keys(patch).length > 0) {
        await writeHubSpot(patch);
      }
      // A CR id this run learned is kept. The merge leaves the last good hashes as they are.
      if (contactId && !linkSaved && String(prior.crContactId || "") !== String(contactId)) {
        await saveLinkFields({ crContactId: String(contactId) });
      }
      if (fail) {
        await saveAttempt(STATE_TYPES.FAIL, {
          status,
          errorMessage: String(reason || "").slice(0, 500)
        });
      }
      summary.setOutcome(status, code);
      return {
        ok: true,
        recordId: normalizedRecordId,
        employeeType: normalizedEmployeeType,
        status,
        crContactId: contactId
      };
    };

    // Row 4.18: a mapped property missing from the HubSpot answer is a failed read. It never
    // becomes a blank sent to CentralReach (rule 5.8): error, no CentralReach call. The reason
    // names the first ten missing properties; the log names all of them.
    // Row 4.18 (D-R1 on the Case side): the CR ID property decides "linked" or "not linked", and
    // so a create. A missing key is not "not linked" (a null key is). Checked before anything
    // uses the CR ID; the link record is not touched.
    if (missingKeys(hubspotProps, [employeeIdProperty]).length > 0) {
      linkedContactId = null;
      logger("warn", "Employee HubSpot answer is missing requested properties.", {
        workflow: "employeeSync",
        recordId: normalizedRecordId,
        employeeType: normalizedEmployeeType,
        missingProperties: [employeeIdProperty],
        invocationId: context?.invocationId || null
      });
      return await decided({
        status: "error",
        reason: missingPropertiesReason([employeeIdProperty]),
        code: DECIDED_CODES.HUBSPOT_PROPERTY_MISSING,
        fail: true
      });
    }

    // 12/29: an employee that is in CentralReach but was not created by the integration. HubSpot
    // gets the ID and the link; CentralReach gets nothing until the record is eligible for updates.
    const linkFoundEmployee = async (contactId) => {
      linkedContactId = String(contactId);
      await saveLinkFields({
        ...NO_PENDING_CREATE,
        workflow: "employeeSync",
        employeeType: normalizedEmployeeType,
        portalId,
        crContactId: linkedContactId
      });
      linkSaved = true;
      return await decided({
        status: "waiting",
        reason: FOUND_IN_CENTRALREACH_NOT_UPDATED,
        code: DECIDED_CODES.FOUND_IN_CENTRALREACH,
        contactId: linkedContactId
      });
    };
    if (gates.exist && existingContactId && !hubspotContactId && !grantDue) {
      return await linkFoundEmployee(existingContactId);
    }

    // 12/22: Active to Inactive. One PUT: this run's read of the employee with isActive false. No
    // mapped field, metadata or label is sent, so a field problem never holds up the change.
    if (setInactiveOnly) {
      if (hubspotContactId && !isDigitsOnly(hubspotContactId)) {
        linkedContactId = null;
        return await decided({
          status: "error",
          reason: crIdNotDigits(employeeIdProperty),
          code: DECIDED_CODES.CR_ID_NOT_DIGITS,
          fail: true
        });
      }
      if (missingKeys(hubspotProps, ["workday_id", checklistProperty]).length > 0) {
        throw new HubSpotReadError("employee");
      }
      const crEmployee = await fetchCrEmployeeById(existingContactId, { onCall });
      const heldContact = heldEmployeeContact(crEmployee?.contact, existingContactId);
      const preserved = preserveIdentifiers({ isActive: false }, crEmployee);
      // The same check as an update, and a positive match (12/23): never deactivate an employee that
      // is another person's record. The status is not saved, so a later run sends it again.
      const held = linkedEmployeeIdentity({
        crExternalSystemId: preserved.crExternalSystemId,
        workdayId,
        recordId: normalizedRecordId,
        checklistIsTicked: checklistTicked(hubspotProps[checklistProperty])
      });
      const confirmed = statusIdentityConfirmed({
        crExternalSystemId: preserved.crExternalSystemId,
        workdayId,
        recordId: normalizedRecordId
      });
      if (!held.sendUpdate || !confirmed) {
        const reason = held.reason || STATUS_IDENTITY_NOT_CONFIRMED;
        return await decided({
          status: "error",
          reason,
          code: identityCode(reason),
          fail: true,
          contactId: existingContactId
        });
      }
      // Staff already made this person generic in CentralReach, so there is no employee to set
      // Inactive. The status is saved, so that a later change to Active is seen as a return.
      if (crContactType(heldContact) === "generic") {
        await saveLinkFields({ ...statusFields(existingContactId, false), ...NO_PLACEHOLDER });
        logger(
          heldContact.isActive === false ? "info" : "warn",
          "Employee is already a generic contact in CentralReach; nothing sent.",
          {
            workflow: "employeeSync",
            recordId: normalizedRecordId,
            employeeType: normalizedEmployeeType,
            crContactId: String(existingContactId),
            code: STATUS_CODES.ALREADY_GENERIC,
            crIsInactive: heldContact.isActive === false,
            invocationId: context?.invocationId || null
          }
        );
        return await decided({
          status: "success",
          reason: "",
          code: STATUS_CODES.ALREADY_GENERIC,
          contactId: existingContactId
        });
      }
      // 12/23: as an update with every HubSpot field blank: each core field is sent back as this read
      // holds it. The date of birth must be named here: updateBodyFromRead never carries it, and a
      // date left out of the PUT is cleared.
      if (unusableHeldEmployeeDateOfBirth(preserved.payload, heldContact)) {
        throw unusableDateOfBirthError(crEmployee);
      }
      const payload = keepUnwrittenCoreFields(preserved.payload, null, heldContact);
      if (!mappedKeysMatchRead(payload, heldContact)) {
        checkHeldSsnSendable("employee", heldContact);
        await saveLinkFields(statusFields(existingContactId, STATUS_SENDING));
      }
      try {
        const result = await upsertEmployee({
          payload,
          heldContact,
          employeeType: normalizedEmployeeType,
          existingContactId,
          allowEmployeeCreate: Boolean(config.features?.allowEmployeeCreate),
          putOnlyMode: config.features?.putOnlyMode !== false,
          onCall
        });
        summary.setOperation(operationOf(result));
      } catch (error) {
        logger("warn", "Employee isActive was not set in CentralReach; the next run sends it again.", {
          workflow: "employeeSync",
          recordId: normalizedRecordId,
          employeeType: normalizedEmployeeType,
          crContactId: String(existingContactId),
          code: STATUS_CODES.DEACTIVATE_FAILED,
          errorCode: error?.code ?? null,
          status: error?.response?.status ?? null,
          invocationId: context?.invocationId || null
        });
        throw error;
      }
      // No start date re-activates it: only HubSpot's status does.
      await saveLinkFields({ ...statusFields(existingContactId, false), ...NO_PLACEHOLDER });
      logger("info", "Employee isActive is set in CentralReach.", {
        workflow: "employeeSync",
        recordId: normalizedRecordId,
        employeeType: normalizedEmployeeType,
        crContactId: String(existingContactId),
        code: STATUS_CODES.DEACTIVATED,
        invocationId: context?.invocationId || null
      });
      return await decided({
        status: "success",
        reason: "",
        code: STATUS_CODES.DEACTIVATED,
        contactId: existingContactId
      });
    }

    // The mapped properties, the checklist the identity check reads (rule 5.4), the start dates
    // that decide a placeholder's isActive (Danny item 4) and the Inactive signal (Zeke 12/11): a
    // key not read decides nothing. Each named once (the BCBA activation property, Zeke 12/14
    // `ucaba_email_address`, is also mapped).
    const missingProperties = [
      ...new Set([
        ...missingMappedProperties(normalizedEmployeeType, hubspotProps),
        ...missingKeys(hubspotProps, [
          checklistProperty,
          ...startDateProperties(normalizedEmployeeType),
          EMPLOYEE_INACTIVE_SIGNAL.property
        ])
      ])
    ];
    if (missingProperties.length > 0) {
      logger("warn", "Employee HubSpot answer is missing requested properties.", {
        workflow: "employeeSync",
        recordId: normalizedRecordId,
        employeeType: normalizedEmployeeType,
        missingProperties,
        invocationId: context?.invocationId || null
      });
      return await decided({
        status: "error",
        reason: missingPropertiesReason(missingProperties),
        code: DECIDED_CODES.HUBSPOT_PROPERTY_MISSING,
        fail: true
      });
    }

    // B11 (Q-054, Zeke 2026-12-02): the BCBA Care Coordinator is the record owner, read from each
    // record read's hubspot_owner_id. A BT/RBT has no Care Coordinator field: no owner read.
    const careCoordinatorOf = (record) =>
      normalizedEmployeeType === HUBSPOT_EMPLOYEE_TYPES.BCBA
        ? readCareCoordinatorOwner({
            properties: record?.properties,
            getOwner,
            logger,
            logFields: {
              workflow: "employeeSync",
              recordId: normalizedRecordId,
              employeeType: normalizedEmployeeType,
              invocationId: context?.invocationId || null
            }
          })
        : null;
    // Zeke 12/14 (review S1, "for when we are creating employees"): the BCBA primary email falls
    // back to `email` only on a create (no CR ID yet) and on a placeholder this integration created
    // and still holds Inactive: a placeholder status saved for this CR ID, or saved before the CR
    // ID was known while Cosmos still holds this record's pending create (review B2-S4). Decided
    // once, so the confirm mapping below hashes the same way.
    const allowEmailFallback =
      !existingContactId ||
      placeholderStatusFor(prior, existingContactId, {
        ownCreate: String(prior.pendingCreateExternalId ?? "").trim() !== ""
      }) !== null;
    const mapped = mapPayload({
      record: hubspotRecord,
      employeeType: normalizedEmployeeType,
      config,
      careCoordinator: await careCoordinatorOf(hubspotRecord),
      allowEmailFallback
    });
    const mappingWarnings = Array.isArray(mapped.warnings) ? mapped.warnings : [];
    const unmappedProperties = mappingWarnings
      .filter((item) => item?.code === UNMAPPED_LABEL_VALUE)
      .map((item) => item.property);
    if (mappingWarnings.length > 0) {
      logger("warn", "Employee mapping warnings.", {
        workflow: "employeeSync",
        recordId: normalizedRecordId,
        employeeType: normalizedEmployeeType,
        warningCodes: mappingWarnings.map((item) => item?.code).filter(Boolean),
        ...(unmappedProperties.length && { unmappedProperties }),
        invocationId: context?.invocationId || null
      });
    }

    // Rule 5.5, row 3.16: a CR ID from HubSpot must be digits only. The value is not used, not
    // saved and not logged.
    if (hubspotContactId && !isDigitsOnly(hubspotContactId)) {
      linkedContactId = null;
      return await decided({
        status: "error",
        reason: crIdNotDigits(employeeIdProperty),
        code: DECIDED_CODES.CR_ID_NOT_DIGITS,
        fail: true
      });
    }
    // 12/11 (BB5 QA a): HubSpot holds a CR ID that is not the one the integration saved for this
    // record. HubSpot's value stays (nothing writes over it); a warning says so, without values.
    const savedContactId = String(prior.crContactId || "").trim();
    if (hubspotContactId && savedContactId && savedContactId !== hubspotContactId) {
      logger("warn", CR_ID_DIFFERS_WARNING.message, {
        workflow: "employeeSync",
        recordId: normalizedRecordId,
        employeeType: normalizedEmployeeType,
        property: employeeIdProperty,
        code: CR_ID_DIFFERS_WARNING.code,
        invocationId: context?.invocationId || null
      });
    }

    // Q8 (Zeke 12/09, D-2026-12-09-18; Q8-2 a): a create cannot be sent without a readable date
    // of birth or primary email (CentralReach requires both), so an unreadable one still ends a
    // create as `error`, nothing sent, with today's reason. Checked before the validator, so a
    // filled bad email on a create is "unreadable", not "missing"; a blank one is still "missing".
    const unreadableValueProperties = mapped.unreadableValueProperties || [];
    const emailField = mapped.emailField || "email";
    const dateOfBirthField = mapped.dateOfBirthField || "dob";
    // owner 12/30: a create with no readable date sends this one when it is set (createEmployee only).
    const placeholderDateOfBirth = config.features?.placeholderDateOfBirth || null;
    if (!existingContactId && mapped.dateOfBirthStatus === "unreadable" && !placeholderDateOfBirth) {
      return await decided({
        status: "error",
        reason: unreadableDate(dateOfBirthField),
        code: DECIDED_CODES.UNREADABLE_DATE,
        fail: true
      });
    }
    if (!existingContactId && unreadableValueProperties.includes(emailField)) {
      return await decided({
        status: "error",
        reason: unreadableValue(unreadableValueProperties.join(", ")),
        code: DECIDED_CODES.UNREADABLE_VALUE,
        fail: true
      });
    }
    // Q8: every other filled value that cannot be converted (and, on an update, the date of birth
    // and primary email too) is skipped: not sent, CentralReach keeps its value, the rest of the
    // record syncs. One warning per property, name only (BR21). The run ends `success` with
    // skippedReason in last_sync_error, on every success path (no flip between runs).
    const skippedProperties = [
      ...unreadableValueProperties.map((property) => ({
        code: UNREADABLE_SKIP_WARNINGS.VALUE,
        property
      })),
      ...(mapped.dateOfBirthStatus === "unreadable"
        ? [{ code: UNREADABLE_SKIP_WARNINGS.DATE, property: dateOfBirthField }]
        : [])
    ];
    for (const { code, property } of skippedProperties) {
      logger("warn", "Employee unreadable value skipped.", {
        workflow: "employeeSync",
        recordId: normalizedRecordId,
        employeeType: normalizedEmployeeType,
        code,
        property,
        invocationId: context?.invocationId || null
      });
    }
    const skippedReason = unreadableValuesSkipped(skippedProperties.map((item) => item.property));
    const skippedCoreFields = mapped.unreadableCoreFields || [];
    // The reason a success run writes: the identity reason when there is one, else the skip text.
    // 12/29: the labels CentralReach's list does not hold are named too. They are saved with a clean
    // run, so a run with nothing to change writes the same text.
    let missingLabelIds = null;
    const labelsLeftOut = () => missingLabelIds ?? prior.missingLabelIds ?? [];
    const successReasonOf = (status, reason) =>
      reason ||
      (status === "success"
        ? withLabelsLeftOut(skippedReason, labelsLeftOut().map(centralReachLabelText))
        : "");
    const successCodeOf = (status, reason) =>
      identityCode(reason) ??
      (status !== "success"
        ? null
        : skippedReason
          ? UNREADABLE_SKIPPED_REASON_CODE
          : labelsLeftOut().length > 0
            ? LABEL_LEFT_OUT_CODE
            : null);

    // 12/04: a workday_id outside the client's format no longer stops the run (item 15 of
    // 2026-11 did, when workday_id was the External System ID). The mapper leaves it out and
    // warns workday_id_unexpected_format (src/mappings/employees/buildEmployeePayload.mjs).

    const validation = validatePayload(mapped.employeePayload, {
      linked: Boolean(existingContactId),
      emailField,
      dateOfBirthField,
      dateOfBirthRequired: !placeholderDateOfBirth
    });
    if (!validation.isValid) {
      return await decided({
        status: "error",
        reason: validation.errors?.[0] || "Employee sync failed",
        code: DECIDED_CODES.VALIDATION_FAILED,
        fail: true
      });
    }

    let outboundPayload = mapped.employeePayload;
    // Zeke 12/19 (INA-B4): true when this run's CentralReach read holds another primary email than
    // HubSpot's (the update kept CentralReach's).
    let primaryEmailDiffers = false;
    // BR16, row 3.13: `contact` of the CentralReach read before an update. The update body is
    // built from it (createOrUpdateEmployee). Never logged or saved.
    let crContact = null;
    let identity = null;
    let syncResult = null;
    let createdThisRun = false;
    // Danny item 4: the placeholder status this run's create saved (null: none, or no create).
    let placeholderAtCreate = null;
    // Zeke 12/11: the Inactive signal applied when this run's create was sent.
    let signalAtCreate = false;
    // True when this run linked the record to its own earlier create (rule 5.3).
    let linkedToOwnCreate = false;
    const warnPlaceholderDateOfBirth = (message) => {
      if (!placeholderDateOfBirth || mapped.dateOfBirthStatus === "date") {
        return;
      }
      logger("warn", message, {
        workflow: "employeeSync",
        recordId: normalizedRecordId,
        employeeType: normalizedEmployeeType,
        code: "PLACEHOLDER_DATE_OF_BIRTH_SENT",
        property: dateOfBirthField,
        invocationId: context?.invocationId || null
      });
    };
    // Danny item 4 (review B2-S3, B2-S4, N1): true only when the CentralReach employee holds the ID
    // this record's pending create was sent with. Only then does a placeholder status saved before
    // the create had a CR ID count on this run, and only then (or after this run's own create) is
    // that status bound to the CR ID, so a link found any other way (the record-ID lookup) never
    // sends an isActive to an employee the integration did not create, on this run or later.
    let crHoldsPendingCreate = false;
    // Names and codes only, never a value (BR21). Logged on every run whose isActive PUT fails;
    // the caller rethrows, so the failure is classified as before (permanent: error; temporary:
    // retried by the queue).
    // code: placeholderFailureCode(isActive), or INACTIVE_SIGNAL_CODES.DEACTIVATE_FAILED.
    const warnIsActiveNotSet = (error, crContactId, code) => {
      logger(
        "warn",
        "Employee isActive was not set in CentralReach; the next run sends it again.",
        {
          workflow: "employeeSync",
          recordId: normalizedRecordId,
          employeeType: normalizedEmployeeType,
          crContactId: String(crContactId),
          code,
          errorCode: error?.code ?? null,
          status: error?.response?.status ?? null,
          invocationId: context?.invocationId || null
        }
      );
    };
    // Contract P.5 (e): a contact the integration created, or its own earlier create that a run
    // linked to, may show an empty label read until a label read confirms its labels.
    let labelsPending = labelsPendingFor(prior, existingContactId);
    // True once this run changed a returning employee from generic to employee.
    let convertedThisRun = false;

    // A CR id that HubSpot does not hold yet is saved before any later step can fail: first in
    // Cosmos, then on the HubSpot record. Saving the CR id also ends a pending create.
    // ownCreate: the integration created this contact, in this run or in an earlier one.
    const saveLink = async (contactId, externalSystemId, { ownCreate = false } = {}) => {
      // Set first: if the Cosmos save fails, the catch block still sends the id to HubSpot and
      // still saves labelsPending.
      linkedContactId = String(contactId);
      if (ownCreate) {
        labelsPending = true;
        ownCreateThisRun = true;
        placeholderOwnedThisRun = createdThisRun || crHoldsPendingCreate;
        grantDue = Boolean(gates.exist) && placeholderOwnedThisRun;
      }
      await saveLinkFields({
        workflow: "employeeSync",
        employeeType: normalizedEmployeeType,
        portalId,
        crContactId: String(contactId),
        ...(externalSystemId ? { externalSystemId: String(externalSystemId) } : {}),
        ...NO_PENDING_CREATE,
        ...(grantDue ? updateGrantFields(gates, contactId) : {}),
        // The in-progress hashes a create saved before it had a CR id belong to this contact.
        ...(ownCreate
          ? {
              ...labelsPendingFields(contactId),
              inProgressContactId: String(contactId),
              // Danny item 4: a placeholder status saved before the create belongs to this ID,
              // only when this run created it or CentralReach holds its pending ID (review N1).
              // Otherwise the placeholder fields are left as they are: a blank-ID status stays
              // unbound and never counts.
              ...(placeholderOwnedThisRun ? { placeholderContactId: String(contactId) } : {})
            }
          : {}),
        // 12/22: a create lands Active in CentralReach.
        ...(createdThisRun && !placeholderAtCreate && !signalAtCreate
          ? statusFields(contactId, true)
          : {})
      });
      linkSaved = true;
      try {
        await writeEmployeeWriteback({
          objectTypeId,
          recordId: normalizedRecordId,
          employeeIdProperty,
          properties: filterWritebackProperties(newLinkProperties(contactId), {
            kind: "employee",
            idProperty: employeeIdProperty
          })
        });
        summary.noteWriteback();
      } catch (linkError) {
        // Not fatal: Cosmos holds the id and the final writeback sends it again.
        logger(
          "error",
          "Employee CR id writeback failed after the CentralReach write.",
          buildError({
            workflow: "employeeSync",
            stage: "writeLinkAfterUpsert",
            error: linkError,
            recordId: normalizedRecordId
          })
        );
      }
    };

    // Contract P.5 (c) in src/mappings/employees/buildEmployeePayload.mjs: a field whose input
    // could not be read is named here, so it is not compared, not sent and not cleared.
    // `dependencies.omitFieldIds` is a seam for tests (lane B I-1). The list also depends on the
    // record (B11: a Care Coordinator that is not ready leaves 140495 out), so the confirm
    // mapping builds its own from the confirm read: an owner change between the two reads makes
    // the two hashes differ and the run ends SYNC_STALE (the Case pattern, decision 66a).
    const omitFieldIdsOf = (mappedRecord) => {
      const warningCodes = new Set((mappedRecord.warnings || []).map((item) => item?.code));
      return [
        ...(warningCodes.has("missing_hubspot_portal_id")
          ? [
              CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.HUBSPOT_LINK_TO_BT_RBT_RECORD,
              CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.HUBSPOT_LINK_TO_BCBA_RECORD
            ]
          : []),
        ...(warningCodes.has("care_coordinator_not_ready")
          ? [CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.BCBA_CARE_COORDINATOR]
          : []),
        // 11/26 Zeke: fields the mapper keeps as CentralReach holds them (a blank BCBA
        // personal_email never clears 138069).
        ...(mappedRecord.keepFieldIds || []),
        ...(dependencies.omitFieldIds || [])
      ];
    };
    const omitFieldIds = omitFieldIdsOf(mapped);
    // Row 3.7: the compared state is built from HubSpot data only: the mapped payload before
    // any CentralReach read, plus the two inputs of the identity check (rule 5.4).
    const comparedStateOf = (mappedRecord, recordProperties) => ({
      employee: mappedRecord.employeePayload,
      metadata: explicitMetadata(
        mappedRecord.metadataValues,
        knownMetadataFieldIds(normalizedEmployeeType),
        omitFieldIdsOf(mappedRecord)
      ),
      labels: canonicalizeLabels(mappedRecord.requiredLabelIds),
      identity: {
        workdayId: workdayIdIsValid(recordProperties?.workday_id)
          ? String(recordProperties.workday_id).trim()
          : null,
        checklistTicked: checklistTicked(recordProperties?.[checklistProperty])
      }
    });
    const comparedState = comparedStateOf(mapped, hubspotProps);
    const metadataForCompare = comparedState.metadata;
    const payloadHash = digestPayload(comparedState);
    const comparedFieldHashes = fieldHashes(comparedState);

    if (!existingContactId) {
      // 12/04: the ID a create sends is always the HubSpot record ID (buildEmployeePayload).
      const externalId = String(mapped.employeePayload.externalSystemId || normalizedRecordId).trim();
      // Row 1.8: the create lock stays keyed on a filled workday_id, as before 12/04, so two
      // HubSpot records with one Workday ID never create at the same time. Note: from 12/04 the
      // second record's lookups no longer find the first record's create once it is done (its
      // External System ID is the first record's ID, the Workday ID is only in 148668).
      const lockWorkdayId = workdayId;
      const createLockId = `${portalId}:${lockWorkdayId || externalId}`;
      let createLease = null;
      try {
        createLease = await claimRecordLock(claimLock, {
          pk: "create-lock:employee",
          id: createLockId,
          ttlSeconds: config.ttl.leaseTtlSeconds
        });
        if (!createLease) {
          throw syncInProgress();
        }

        // Each External System ID is looked up once per run.
        const lookedUp = new Map();
        const lookup = async (id) => {
          if (!lookedUp.has(id)) {
            lookedUp.set(id, await findByExternalId(id, { onCall }));
          }
          return lookedUp.get(id);
        };
        const otherHolders = async (crContactId) => {
          const holders = await findHolders({
            bcbaObjectTypeId: config.hubspot.bcbaObjectTypeId,
            btRbtObjectTypeId: config.hubspot.btRbtObjectTypeId,
            employeeId: crContactId,
            excludeRecordId: normalizedRecordId,
            employeeIdProperty
          });
          return Array.isArray(holders) ? holders : [];
        };

        // 12/04 review fix: true when another BCBA or BT/RBT record holding this workday_id is
        // linked (a CR ID in HubSpot or in its Cosmos link record) or has a pending create.
        const otherHolderOfWorkday = async () => {
          const workday = workdayId;
          if (!workday) {
            return false;
          }
          const holders = await findWorkdayHolders({
            bcbaObjectTypeId: config.hubspot.bcbaObjectTypeId,
            btRbtObjectTypeId: config.hubspot.btRbtObjectTypeId,
            workdayId: workday,
            excludeRecordId: normalizedRecordId,
            excludeObjectTypeId: objectTypeId,
            employeeIdProperty
          });
          for (const holder of Array.isArray(holders) ? holders : []) {
            if (holder?.employeeId) {
              return true;
            }
            const holderType =
              String(holder?.objectTypeId) === String(config.hubspot.btRbtObjectTypeId)
                ? HUBSPOT_EMPLOYEE_TYPES.BT_RBT
                : HUBSPOT_EMPLOYEE_TYPES.BCBA;
            const holderLink = await readPriorSyncState(
              readState,
              EMPLOYEE_LINK_PK,
              getWorkflowStateId(portalId, holderType, String(holder?.id ?? ""))
            );
            const data = holderLink?.data || {};
            if (String(data.crContactId || "").trim() || String(data.pendingCreateExternalId || "").trim()) {
              return true;
            }
          }
          return false;
        };

        // Rows 2.3 and 3.15: a create whose answer never arrived is looked up first, by the ID it
        // was sent with, even if workday_id was edited since. Found: it is this record's own
        // create. 404 less than 15 minutes after the create was sent: CentralReach may not show
        // it yet, so no create is sent and the run is retried. 404 later: nothing was created,
        // so the pending ID is cleared. Anything else is thrown and the pending ID stays.
        let decision = null;
        const pendingId = String(prior.pendingCreateExternalId || "").trim();
        if (pendingId) {
          const byPending = await lookup(pendingId);
          if (byPending?.found && byPending.crContactId) {
            // A pending Workday ID could since have been created and linked by another HubSpot
            // record. One CR employee, one HubSpot record: that is an error, not a link.
            const holders =
              pendingId === normalizedRecordId ? [] : await otherHolders(byPending.crContactId);
            if (holders.length > 0) {
              return await decided({
                status: "error",
                reason: ANOTHER_HUBSPOT_RECORD_LINKED,
                code: DECIDED_CODES.ANOTHER_HUBSPOT_RECORD_LINKED,
                fail: true
              });
            }
            decision = {
              outcome: "link_own",
              crContactId: String(byPending.crContactId),
              externalSystemId: pendingId
            };
            crHoldsPendingCreate = true;
          } else if (pendingCreateIsRecent(prior, now())) {
            // A marker with no readable time is stamped now; the 15 minutes run from here.
            if (!pendingCreateHasTime(prior)) {
              await saveLinkFields(pendingCreateStamp(now()));
            }
            throw createStillPendingError();
          } else {
            // Nothing was created, so the placeholder status saved with that create goes too
            // (review B2-S3, as for a rejected create below).
            await saveLinkFields({ ...NO_PENDING_CREATE, ...NO_PLACEHOLDER });
          }
        }
        // 12/23: the earlier create does not exist and HubSpot marks the employee Inactive.
        if (!decision && employeeIsMarkedInactive(signalRule)) {
          return skipRun(SKIP_REASONS.INACTIVE_NOT_CREATED);
        }
        if (!decision) {
          const byRecord = await lookup(normalizedRecordId);
          const workday = workdayId;
          const byWorkday = workday ? await lookup(workday) : { found: false, crContactId: null };
          decision = employeeCreateLookupDecision({
            byRecordId: byRecord,
            byWorkday,
            workdayFilled: Boolean(workday)
          });
        }
        if (decision.outcome === "conflicting_ids") {
          return await decided({
            status: "error",
            reason: CONFLICTING_EXTERNAL_IDS,
            code: DECIDED_CODES.CONFLICTING_EXTERNAL_IDS,
            fail: true
          });
        }
        if (decision.outcome === "found_by_workday") {
          const holders = await otherHolders(decision.crContactId);
          if (holders.length > 0) {
            return await decided({
              status: "error",
              reason: ANOTHER_HUBSPOT_RECORD_LINKED,
              code: DECIDED_CODES.ANOTHER_HUBSPOT_RECORD_LINKED,
              fail: true
            });
          }
          return await decided({
            status: "waiting",
            reason: WORKDAY_ALREADY_IN_CENTRALREACH,
            code: DECIDED_CODES.WORKDAY_ALREADY_IN_CENTRALREACH,
            fail: false
          });
        }
        if (decision.outcome === "link_own" && gates.exist && !crHoldsPendingCreate) {
          return await linkFoundEmployee(decision.crContactId);
        }
        if (decision.outcome === "link_own") {
          // This record's own earlier create: save the link and go on as linked (rule 5.4).
          existingContactId = decision.crContactId;
          linkedToOwnCreate = true;
          // The run that sent the create got no answer, so it could not say this.
          warnPlaceholderDateOfBirth(
            "Employee linked to its own earlier create, which may hold the placeholder date of birth."
          );
          await saveLink(existingContactId, decision.externalSystemId || normalizedRecordId, {
            ownCreate: true
          });
        } else {
          // 12/04 review fix (row 1.8): the CentralReach lookups cannot see a Workday ID that is
          // held only in 148668, so another HubSpot record holding this workday_id that is
          // already linked, or has a create in flight, stops this create: one Workday ID, one
          // CentralReach employee (Q-025). A failed search is thrown (retried), never a create.
          if (await otherHolderOfWorkday()) {
            return await decided({
              status: "error",
              reason: ANOTHER_HUBSPOT_RECORD_LINKED,
              code: DECIDED_CODES.ANOTHER_HUBSPOT_RECORD_LINKED,
              fail: true
            });
          }
          // 12/29: the work location picks the contact form. Without a form nothing is created;
          // choosing one is an edit, and that run creates. Several hold a BT/RBT, not a BCBA (12/30).
          if (
            (!isBcba && mapped.workLocationCount > 1) ||
            !getEmployeeContactForm(normalizedEmployeeType, mapped.workStates)
          ) {
            return await decided({
              status: "waiting",
              reason: isBcba ? BCBA_WORK_LOCATION_NEEDED : WORK_LOCATION_NEEDED,
              code: DECIDED_CODES.WORK_LOCATION_NEEDED,
              fail: false
            });
          }
          const createAllowed =
            Boolean(config.features?.allowEmployeeCreate) && config.features?.putOnlyMode === false;
          // Danny item 4 (QX a): no start date at create, so the employee is set Inactive after it.
          placeholderAtCreate = placeholderStatusAtCreate(normalizedEmployeeType, hubspotProps);
          // Zeke 12/11: the Inactive signal already on at create sets it Inactive after it too.
          // Zeke 12/18: BCBA only, and only while BCBA_INACTIVE_SIGNAL_DEACTIVATE is on.
          // 12/23: never true any more, an employee marked Inactive is not created.
          signalAtCreate = inactiveSignalApplies(signalRule);
          if (createAllowed) {
            // Rows 2.3, 2.4 and 3.15: the ID about to be used is saved with the time, and the
            // record is marked in progress, before the create is sent. If this save fails, no
            // create is sent.
            await saveLinkFields({
              workflow: "employeeSync",
              employeeType: normalizedEmployeeType,
              portalId,
              ...pendingCreateFields(externalId, now()),
              // Saved with the pending create, so a run that fails after the POST still knows.
              ...placeholderCreateFields(placeholderAtCreate),
              // If the run fails after the create, the next run still knows what was sent.
              ...inProgressFields(
                writtenFieldHashes(inProgressHashesFor(prior, null), comparedFieldHashes),
                null
              ),
              clean: false
            });
          }
          syncResult = await upsertEmployee({
            payload: outboundPayload,
            employeeType: normalizedEmployeeType,
            // Contract P.5 (d): the work states pick the contact form of the create.
            workStates: mapped.workStates,
            existingContactId: null,
            allowEmployeeCreate: Boolean(config.features?.allowEmployeeCreate),
            putOnlyMode: config.features?.putOnlyMode !== false,
            placeholderDateOfBirth,
            onCall
          });
          summary.setOperation(operationOf(syncResult));
          createdThisRun = syncResult?.operation === "create";
          if (createdThisRun) {
            warnPlaceholderDateOfBirth("Employee created with the placeholder date of birth.");
          }
          if (syncResult?.operation === "create_turned_off") {
            return await decided({
              status: "waiting",
              reason: syncResult.reason,
              code: DECIDED_CODES.EMPLOYEE_CREATE_TURNED_OFF,
              fail: false
            });
          }
          if (syncResult?.operation === "create_rejected") {
            // CentralReach said no (400 or 409): nothing was created, so nothing is pending.
            await saveLinkFields({ ...NO_PENDING_CREATE, ...NO_PLACEHOLDER });
            return await decided({
              status: "error",
              reason: syncResult.reason,
              code: DECIDED_CODES.CR_CREATE_REJECTED,
              fail: true
            });
          }
          // Row 1.8: the lease also covers saving the new CR id (Cosmos first), so a second
          // record with the same Workday ID, run after it under the same lock, finds this record
          // as a linked holder (otherHolderOfWorkday below).
          if (createdThisRun && syncResult.crContactId) {
            // Zeke 12/18: a placeholder (no start date) is "Yes - Generic", a create with a start
            // date "Yes"; nothing when the Inactive signal sets it Inactive right after the create.
            enteredThisRun = enteredValueAfterCreate({
              employeeType: normalizedEmployeeType,
              placeholderStatus: placeholderAtCreate,
              signalAtCreate
            });
            await saveLink(syncResult.crContactId, externalId, { ownCreate: true });
          }
        }
      } finally {
        if (createLease) {
          try {
            await unlock({ pk: "create-lock:employee", id: createLockId, etag: createLease.etag });
          } catch (releaseError) {
            if (!isStateClientUnavailable(releaseError)) {
              throw releaseError;
            }
          }
        }
      }
    }

    // 12/22 to 12/29 no create reached this step. From 12/29 a HubSpot webhook create can (its create
    // signal is not asked for, syncEligibility.mjs): one whose start date or work email is blank
    // when this run reads it.
    // Danny item 4 (QW a): an employee this run created with no start date is set Inactive right
    // after the create, before labels and metadata. The PUT is built as an update is: the read of
    // the new employee with the mapped keys laid over it, plus isActive false. If it fails, the
    // create stands (its CR ID is already saved in Cosmos and written to HubSpot employee_id), the
    // status stays DEACTIVATE_PENDING and the run fails like any CentralReach write (R1 to R4):
    // retried when temporary, `error` on the record when permanent. The next run sends it again.
    // Zeke 12/11: the same PUT when the Inactive signal is on at create (start date or not); the
    // next run sends it again while the signal is on (inactiveSignalDue).
    if (
      createdThisRun &&
      (placeholderAtCreate === PLACEHOLDER_STATUS.DEACTIVATE_PENDING || signalAtCreate)
    ) {
      const createdId = String(syncResult.crContactId);
      try {
        const createdRead = await fetchCrEmployeeById(createdId, { onCall });
        const createdContact = heldEmployeeContact(createdRead?.contact, createdId);
        const preserved = preserveIdentifiers(mapped.employeePayload, createdRead);
        // A blank HubSpot value is sent back as the read holds it: a null date of birth would clear
        // the placeholder the create just sent.
        if (unusableHeldEmployeeDateOfBirth(preserved.payload, createdContact)) {
          throw unusableDateOfBirthError(createdRead);
        }
        await upsertEmployee({
          payload: { ...keepUnwrittenCoreFields(preserved.payload, null, createdContact), isActive: false },
          heldContact: createdContact,
          employeeType: normalizedEmployeeType,
          existingContactId: createdId,
          allowEmployeeCreate: Boolean(config.features?.allowEmployeeCreate),
          putOnlyMode: config.features?.putOnlyMode !== false,
          onCall
        });
      } catch (error) {
        // The create stands (its CR ID is saved); the next run sends the Inactive PUT again.
        warnIsActiveNotSet(
          error,
          createdId,
          signalAtCreate ? INACTIVE_SIGNAL_CODES.DEACTIVATE_FAILED : placeholderFailureCode(false)
        );
        throw error;
      }
      await saveLinkFields(
        signalAtCreate ? inactiveSignalFieldsAfter(createdId) : placeholderFieldsAfter(false, createdId)
      );
      logger("info", "Employee isActive is set in CentralReach.", {
        workflow: "employeeSync",
        recordId: normalizedRecordId,
        employeeType: normalizedEmployeeType,
        crContactId: createdId,
        code: signalAtCreate ? INACTIVE_SIGNAL_CODES.DEACTIVATED : placeholderLogCode(false),
        invocationId: context?.invocationId || null
      });
    }
    // Danny item 4: the isActive a placeholder the integration created needs on this run (true,
    // false, or null: not sent). Only a status saved for this CR ID counts, so an employee the
    // integration did not create is never touched. A create run has already sent its own.
    const placeholderActiveFor = (ownCreate) =>
      createdThisRun
        ? null
        : placeholderIsActive({
            status: placeholderStatusFor(prior, existingContactId, { ownCreate }),
            employeeType: normalizedEmployeeType,
            properties: hubspotProps,
            bcbaInactiveSignalDeactivate: signalRule.bcbaInactiveSignalDeactivate
          });
    let placeholderActive = placeholderActiveFor(crHoldsPendingCreate);
    // Zeke 12/11: a linked employee whose HubSpot record carries the Inactive signal is set
    // Inactive once (any linked employee, not only one the integration created). It goes in this
    // run's PUT instead of a placeholder isActive. A create run has already sent its own.
    // Zeke 12/18: BCBA only (BT/RBT never), and only while BCBA_INACTIVE_SIGNAL_DEACTIVATE is on.
    const signalDeactivate =
      !createdThisRun &&
      inactiveSignalDue({ ...signalRule, linkData: prior, contactId: existingContactId });

    // 12/22: Inactive to Active. It goes in this run's PUT, and the fields held while the employee was
    // Inactive go with it. The BCBA Inactive signal still wins while it is on.
    const statusActivate =
      !createdThisRun && statusDue === true && !inactiveSignalApplies(signalRule);
    if (
      !createdThisRun &&
      statusIsFirstSeenActive({
        properties: hubspotProps,
        linkData: prior,
        contactId: existingContactId
      })
    ) {
      await saveLinkFields(statusFields(existingContactId, true));
    }

    // Rows 2.2 and 3.7: the saved hashes count only for the CR id they were synced to and for
    // the current mapping version. Otherwise every field is treated as changed.
    const previousFieldHashes = hashesForContact(prior, existingContactId);
    // Rule 5.8: what the integration is known to have written to this employee. The last clean
    // copy counts under any mapping version, and so do the hashes of runs that did not finish
    // clean (for a record just linked to its own create: the hashes that create saved before it
    // had a CR id). This is the basis for a clear, for a core field sent blank and for an
    // omitted field's kept hash, not for "did anything change".
    const savedAnyVersion = savedHashesForContact(prior, existingContactId);
    const unfinishedFieldHashes = createdThisRun
      ? null
      : inProgressHashesFor(prior, linkedToOwnCreate ? null : existingContactId);
    const writtenBefore = writtenFieldHashes(savedAnyVersion, unfinishedFieldHashes);
    // Row 3.18: an omitted field keeps its saved hash and is not a changed field. After a run
    // that did not finish clean it may keep the unsettled hash instead (keepOmittedFieldHashes).
    // Q8: a core field skipped for an unreadable value keeps its saved hash the same way.
    const nextFieldHashes = keepSavedFieldHashes(
      keepOmittedFieldHashes(comparedFieldHashes, savedAnyVersion, omitFieldIds, unfinishedFieldHashes),
      savedAnyVersion,
      skippedCoreFields.map((field) => `employee.${field}`),
      unfinishedFieldHashes
    );
    const changedFields = changedNamesFromHashes(previousFieldHashes, nextFieldHashes);
    summary.setChangedFieldNames(changedFields);
    // Rows 2.4 and 3.7: "nothing changed" needs a clean last run and matching hashes in Cosmos.
    // HubSpot's last_sync_hash is not asked.
    const lastRunClean = prior.clean === true;
    // Danny item 4: a placeholder isActive to send is a change, although no hash moved (the start
    // date is not hashed).
    const unchanged =
      !syncResult &&
      lastRunClean &&
      Boolean(previousFieldHashes) &&
      changedFields.length === 0 &&
      placeholderActive === null &&
      !signalDeactivate &&
      !statusActivate;

    // Row 3.7: nothing changed, so nothing is sent to CentralReach and nothing is saved. HubSpot
    // is written only when it does not show what this run would write: the status, or the CR id.
    const finishUnchanged = async ({ status, reason: identityReason }) => {
      const reason = successReasonOf(status, identityReason);
      const patch = {
        ...(statusIsShown(shown, status, reason)
          ? {}
          : buildWritebackPropertyPatch({
              employeeType: normalizedEmployeeType,
              employeeIdProperty,
              status,
              errorMessage: reason
            })),
        ...(hubspotHasContactId
          ? {}
          : newLinkProperties(existingContactId))
      };
      let writebackResult = null;
      if (Object.keys(patch).length > 0) {
        writebackResult = await writeHubSpot(patch);
      }
      // `noop` is a log value only; the status written above, if any, is the real one.
      summary.setOutcome("noop", successCodeOf(status, identityReason));
      logger("info", "Employee sync compared mapped state.", {
        workflow: "employeeSync",
        recordId: normalizedRecordId,
        employeeType: normalizedEmployeeType,
        source: source || null,
        mappingVersion: MAPPING_VERSION,
        outcome: "noop",
        changedFieldNames: changedFields,
        invocationId: context?.invocationId || null
      });
      return {
        ok: true,
        recordId: normalizedRecordId,
        employeeType: normalizedEmployeeType,
        status: "noop",
        operation: "noop",
        crContactId: existingContactId,
        writebackFallbackUsed: Boolean(writebackResult?.fallbackUsed)
      };
    };

    if (existingContactId) {
      // Row 3.7: the CentralReach read for the ID check is skipped only when the last status is
      // success and nothing changed. No update is sent then either.
      if (unchanged && String(hubspotProps.last_sync_status ?? "").trim() === "success") {
        return await finishUnchanged({ status: "success", reason: "" });
      }
      const readLinkedEmployee = async () => {
        const answer = await fetchCrEmployeeById(existingContactId, { onCall });
        // Row 3.13: an update sends back what this read holds under `contact`. A read with no
        // `contact` object would leave every blank core field out, and a field that is left out
        // is cleared in CentralReach. So no update is sent: the answer cannot be read (Stage 2
        // decision 4: permanent, logged by field names and types).
        const contact = answer?.contact;
        if (!contact || typeof contact !== "object" || Array.isArray(contact)) {
          throw unreadableAnswerError({
            code: "CR_EMPLOYEE_READ_FAILED",
            call: "GET /contacts/employee/{id}",
            status: null,
            expected: "the employee's core fields under contact",
            expectedFields: ["contact"],
            reasonField: "contact",
            answer
          });
        }
        // BR16 (review finding 7): the update body is this read, so it must show this employee
        // (its contactId). Checked here, before the record is marked in progress below, so a read
        // that cannot be used leaves the saved hashes as they were.
        heldEmployeeContact(contact, existingContactId);
        return answer;
      };
      let existingCrEmployee = await readLinkedEmployee();
      crContact = existingCrEmployee.contact;
      // 12/22: HubSpot shows Active, CentralReach Inactive, and nothing the integration did or is
      // about to do explains it (someone changed it in CentralReach). Not changed; staff decide.
      if (
        crContact.isActive === false &&
        hubspotIsActive(hubspotProps) === true &&
        !statusActivate &&
        placeholderActive === null &&
        !inactiveSignalApplies(signalRule)
      ) {
        logger("warn", "Employee is Active in HubSpot and Inactive in CentralReach; not changed.", {
          workflow: "employeeSync",
          recordId: normalizedRecordId,
          employeeType: normalizedEmployeeType,
          crContactId: String(existingContactId),
          code: STATUS_CODES.DIFFERS,
          invocationId: context?.invocationId || null
        });
      }
      let preserved = preserveIdentifiers(mapped.employeePayload, existingCrEmployee);
      // Zeke 12/19 (INA-B4): the update keeps CentralReach's primary email (the API cannot change
      // it). When HubSpot's differs, one warning says so, so staff change it by hand; the run is
      // not failed for it. Kind and IDs only, never an address. Its code joins the run's mapping
      // warning codes (the success attempt record).
      if (preserved.primaryEmailDiffers) {
        primaryEmailDiffers = true;
        logger("warn", PRIMARY_EMAIL_DIFFERS_WARNING.message, {
          workflow: "employeeSync",
          kind: "employee",
          recordId: normalizedRecordId,
          employeeType: normalizedEmployeeType,
          crContactId: String(existingContactId),
          code: PRIMARY_EMAIL_DIFFERS_WARNING.code,
          invocationId: context?.invocationId || null
        });
      }
      // Row 3.13: a blank core field the integration did not write carries the value this read
      // holds. A copy: the mapped payload that the stale check hashes is not changed.
      // Q8: a core field skipped for an unreadable value always carries the value this read holds,
      // even when the integration wrote it before (the PUT replaces the whole record).
      const payloadFromRead = () => {
        const payload = keepUnwrittenCoreFields(
          preserved.payload,
          writtenBefore,
          crContact,
          skippedCoreFields
        );
        // 12/04 owner (D-2026-12-04-27): an update never sets or changes an External System ID. When
        // CR holds none, none is sent (checked after keepUnwrittenCoreFields, which could otherwise
        // send the key back as a blank).
        if (!preserved.crExternalSystemId) {
          delete payload.externalSystemId;
        }
        return payload;
      };
      outboundPayload = payloadFromRead();
      // Danny item 4 (review B2-S4): a record linked through HubSpot's employee_id while Cosmos
      // still holds its pending create (both saves after the create failed) is its own create when
      // CentralReach holds the pending ID, so the status saved before the create counts. A pending
      // create means the last run was not clean, so `unchanged` is false and this read was made.
      if (!crHoldsPendingCreate && holdsPendingCreate(prior, preserved.crExternalSystemId)) {
        crHoldsPendingCreate = true;
        placeholderActive = placeholderActiveFor(true);
        // Its create run never sent labels, so an empty label read is expected (contract P.5 (e)).
        labelsPending = true;
      }
      // Danny item 4: a placeholder's isActive goes in this run's PUT. When CentralReach already
      // holds it and no mapped key differs, no PUT is sent (mappedKeysMatchRead).
      // Zeke 12/11: the Inactive signal sends false instead (activation is not allowed while it
      // is on, so the two never disagree).
      if (signalDeactivate) {
        outboundPayload = { ...outboundPayload, isActive: false };
      } else if (statusActivate) {
        outboundPayload = { ...outboundPayload, isActive: true };
      } else if (placeholderActive !== null) {
        outboundPayload = { ...outboundPayload, isActive: placeholderActive };
      }
      identity = linkedEmployeeIdentity({
        crExternalSystemId: preserved.crExternalSystemId,
        workdayId,
        recordId: normalizedRecordId,
        checklistIsTicked: checklistTicked(hubspotProps?.[checklistProperty])
      });
      // Q-070: the checklist is ticked where it decides nothing (CR holds the record ID, or the
      // Workday ID is blank). Not an error from 12/04; logged so the open question can be answered
      // from the logs.
      const q070Message = Q070_NOTE_MESSAGES.get(identity.note);
      if (q070Message) {
        logger("info", q070Message, {
          workflow: "employeeSync",
          recordId: normalizedRecordId,
          employeeType: normalizedEmployeeType,
          crContactId: existingContactId,
          invocationId: context?.invocationId || null
        });
      }
      if (!identity.sendUpdate) {
        return await decided({
          status: identity.status,
          reason: identity.reason,
          code: identityCode(identity.reason),
          fail: true,
          contactId: existingContactId
        });
      }
      // 12/23: a status needs a positive match. Nothing is sent and the status is not saved.
      const statusIdentityFails = () =>
        !statusIdentityConfirmed({
          crExternalSystemId: preserved.crExternalSystemId,
          workdayId,
          recordId: normalizedRecordId
        });
      const endIdentityNotConfirmed = () =>
        decided({
          status: "error",
          reason: STATUS_IDENTITY_NOT_CONFIRMED,
          code: identityCode(STATUS_IDENTITY_NOT_CONFIRMED),
          fail: true,
          contactId: existingContactId
        });
      if ((statusActivate || signalDeactivate) && statusIdentityFails()) {
        return await endIdentityNotConfirmed();
      }
      // Row 3.7: the ID check ran; with no change only the status can differ.
      if (unchanged) {
        return await finishUnchanged({ status: identity.status, reason: identity.reason });
      }
      const checkUpdateSendable = () => {
        // Rule 5.7 (item 1, option (a)): a blank HubSpot date of birth sends back the date this
        // read holds. A read that cannot supply it is a failed read and no update is sent: a date
        // left out of the PUT is cleared, and an update never sends the placeholder.
        if (unusableHeldEmployeeDateOfBirth(mapped.employeePayload, crContact)) {
          throw unusableDateOfBirthError(existingCrEmployee);
        }
        // Q8: a skipped core field must carry the value this read holds. A read without the key
        // cannot supply it, and a key left out of the PUT is cleared: no update is sent.
        const unheldSkippedField = skippedCoreFields.find(
          (field) => !Object.prototype.hasOwnProperty.call(outboundPayload, field)
        );
        if (unheldSkippedField) {
          throw unreadableAnswerError({
            code: "CR_EMPLOYEE_READ_FAILED",
            call: "GET /contacts/employee/{id}",
            status: null,
            expected: `the employee's ${unheldSkippedField} key under contact`,
            expectedFields: ["contact", `contact.${unheldSkippedField}`],
            reasonField: `contact.${unheldSkippedField}`,
            answer: existingCrEmployee
          });
        }
        // BR16, the SSN guard: a core PUT sends the read's SSN back, so it runs only when that PUT
        // will be sent (a mapped key differs from the read), and before the in-progress save, so a
        // failure leaves the saved hashes as they were. A run that sends no core PUT goes on.
        if (!mappedKeysMatchRead(outboundPayload, crContact)) {
          checkHeldSsnSendable("employee", crContact);
        }
      };
      checkUpdateSendable();

      // Returning staff (owner 12/23, Option A; 12/29): Inactive to Active for a person staff made
      // generic. The person is changed back to an employee first, then this run goes on as for any
      // employee. Everything the Active PUT needs was checked above, so the setup email of the
      // conversion does not go out for a person who cannot be set Active.
      if (statusActivate) {
        const contactType = crContactType(crContact);
        if (!contactType) {
          throw contactTypeUnclearError();
        }
        if (contactType === "generic") {
          if (pendingConvertFor(prior, existingContactId)) {
            const recent = pendingConvertIsRecent(prior, now());
            if (recent === null) {
              // No readable time: the 15 minutes run from here.
              await saveLinkFields(pendingConvertFields(existingContactId, now()));
            }
            if (recent !== false) {
              throw convertStillPendingError();
            }
          }
          if (
            !config.features?.convertReturningEmployees ||
            !config.features?.allowEmployeeCreate ||
            config.features?.putOnlyMode !== false
          ) {
            return await decided({
              status: "waiting",
              reason: CONVERT_TURNED_OFF,
              code: DECIDED_CODES.CONVERT_TURNED_OFF,
              contactId: existingContactId
            });
          }
          const contactForm =
            !isBcba && mapped.workLocationCount > 1
              ? null
              : getEmployeeContactForm(normalizedEmployeeType, mapped.workStates);
          if (!contactForm) {
            return await decided({
              status: "waiting",
              reason: isBcba ? BCBA_CONVERT_LOCATION_NEEDED : CONVERT_LOCATION_NEEDED,
              code: DECIDED_CODES.WORK_LOCATION_NEEDED,
              contactId: existingContactId
            });
          }
          await saveLinkFields(pendingConvertFields(existingContactId, now()));
          try {
            await convertToEmployee(existingContactId, contactForm, { onCall });
          } catch (error) {
            const refusedStatus = Number(error?.response?.status);
            // Not applied for certain, so the next try need not wait: a 4xx (a 408 is a timeout), or no
            // token, so nothing was sent.
            if (
              error?.code === "CR_AUTH_FAILED" ||
              (refusedStatus >= 400 && refusedStatus <= 499 && refusedStatus !== 408)
            ) {
              await saveLinkFields(NO_PENDING_CONVERT);
            }
            if (classifyFailure(error) !== FAILURE_KINDS.PERMANENT) {
              throw error;
            }
            return await decided({
              status: "error",
              reason: convertRefused(refusedStatus),
              code: DECIDED_CODES.CONVERT_REFUSED,
              fail: true,
              contactId: existingContactId
            });
          }
          convertedThisRun = true;
          logger("info", "Employee is changed from generic to employee in CentralReach.", {
            workflow: "employeeSync",
            recordId: normalizedRecordId,
            employeeType: normalizedEmployeeType,
            crContactId: String(existingContactId),
            code: STATUS_CODES.CONVERTED,
            invocationId: context?.invocationId || null
          });
          existingCrEmployee = await readLinkedEmployee();
          crContact = existingCrEmployee.contact;
          if (crContactType(crContact) !== "employee") {
            throw convertStillPendingError();
          }
          preserved = preserveIdentifiers(mapped.employeePayload, existingCrEmployee);
          if (statusIdentityFails()) {
            return await endIdentityNotConfirmed();
          }
          outboundPayload = { ...payloadFromRead(), isActive: true };
          checkUpdateSendable();
        }
      }
    }

    if (isBackupPathSource(source) && changedFields.length > 0) {
      // Row 3.9: field names only, never values.
      logger("warn", CHANGE_NOT_FROM_WEBHOOK, {
        workflow: "employeeSync",
        recordId: normalizedRecordId,
        employeeType: normalizedEmployeeType,
        source,
        changedFieldNames: changedFields,
        invocationId: context?.invocationId || null
      });
    }

    if (!syncResult) {
      // Row 2.4: in progress before the first CentralReach write of this run. The run's field
      // hashes are saved too: if it fails halfway, the next run still knows what may have
      // reached CentralReach (rule 5.8).
      await saveLinkFields({
        clean: false,
        ...inProgressFields(
          writtenFieldHashes(unfinishedFieldHashes, nextFieldHashes),
          existingContactId
        ),
        ...(statusActivate ? statusFields(existingContactId, STATUS_SENDING) : {})
      });
      // BR16 (2026-11-24): the update body is this read with the mapped keys laid over it, and
      // no PUT is sent when CentralReach already holds every mapped value: the answer is still
      // an update, the summary's crCalls show no `update` call, and the run goes on to metadata
      // and labels as usual.
      try {
        syncResult = await upsertEmployee({
          payload: outboundPayload,
          heldContact: crContact,
          employeeType: normalizedEmployeeType,
          existingContactId,
          allowEmployeeCreate: Boolean(config.features?.allowEmployeeCreate),
          putOnlyMode: config.features?.putOnlyMode !== false,
          onCall
        });
      } catch (error) {
        // Review B2-S2: a failed placeholder PUT is flagged on every run, not only the create run.
        // Zeke 12/11: so is a failed Inactive-signal PUT, with its own code.
        if (signalDeactivate) {
          warnIsActiveNotSet(error, existingContactId, INACTIVE_SIGNAL_CODES.DEACTIVATE_FAILED);
        } else if (statusActivate) {
          warnIsActiveNotSet(error, existingContactId, STATUS_CODES.ACTIVATE_FAILED);
        } else if (placeholderActive !== null) {
          warnIsActiveNotSet(error, existingContactId, placeholderFailureCode(placeholderActive));
        }
        throw error;
      }
      summary.setOperation(operationOf(syncResult));
      if (syncResult?.operation === "create_turned_off") {
        return await decided({
          status: "waiting",
          reason: syncResult.reason,
          code: DECIDED_CODES.EMPLOYEE_CREATE_TURNED_OFF,
          fail: false
        });
      }
      if (syncResult?.operation === "create_rejected") {
        return await decided({
          status: "error",
          reason: syncResult.reason,
          code: DECIDED_CODES.CR_CREATE_REJECTED,
          fail: true
        });
      }
      // Danny item 4: CentralReach holds the placeholder's isActive now. Once Active, nothing is
      // left to do (QY a). Zeke 12/11: once Inactive for the signal, nothing is left to do either,
      // ever (the placeholder fields are cleared with it, so no start date re-activates it).
      if (statusActivate && !signalDeactivate) {
        // The Inactive signal's marker goes too, so a later signal is sent again.
        await saveLinkFields({
          ...statusFields(existingContactId, true),
          ...NO_PLACEHOLDER,
          ...NO_PENDING_CONVERT,
          inactiveSignalContactId: null
        });
        logger("info", "Employee isActive is set in CentralReach.", {
          workflow: "employeeSync",
          recordId: normalizedRecordId,
          employeeType: normalizedEmployeeType,
          crContactId: existingContactId,
          code: STATUS_CODES.ACTIVATED,
          invocationId: context?.invocationId || null
        });
      } else if (signalDeactivate || placeholderActive !== null) {
        await saveLinkFields({
          ...(signalDeactivate
            ? inactiveSignalFieldsAfter(existingContactId)
            : placeholderFieldsAfter(placeholderActive, existingContactId)),
          // The activation also writes "Yes" to HubSpot, so that is the status last sent.
          ...(!signalDeactivate && placeholderActive === true
            ? statusFields(existingContactId, true)
            : {})
        });
        // Zeke 12/18: activated: "Yes"; the placeholder's Inactive step sent again: "Yes - Generic".
        if (!signalDeactivate) {
          enteredThisRun = enteredValueAfterIsActive({
            employeeType: normalizedEmployeeType,
            isActive: placeholderActive
          });
        }
        logger("info", "Employee isActive is set in CentralReach.", {
          workflow: "employeeSync",
          recordId: normalizedRecordId,
          employeeType: normalizedEmployeeType,
          crContactId: existingContactId,
          code: signalDeactivate ? INACTIVE_SIGNAL_CODES.DEACTIVATED : placeholderLogCode(placeholderActive),
          invocationId: context?.invocationId || null
        });
      }
    }

    // 12/04 Zeke: a create with a blank workday_id is success (the External System ID is the
    // record ID; the Workday ID reaches 148668 when it is filled in), never waiting.
    const status = identity?.status || "success";
    const contactId = syncResult.crContactId || existingContactId || null;
    if (identity?.reason) {
      syncResult.reason = identity.reason;
    }
    linkedContactId = contactId;
    let metadataSyncSummary = null;

    // A create or a match by external id saved its link inside the create lease. A CR id that
    // only Cosmos held is written to HubSpot here.
    if (contactId && !hubspotHasContactId && !linkSaved) {
      await saveLink(contactId);
    }

    const labelIds = canonicalizeLabels(mapped.requiredLabelIds);
    if (contactId && (Object.keys(metadataForCompare).length > 0 || labelIds.length > 0)) {
      const clearFieldIds = metadataClearFieldIds(writtenBefore, metadataForCompare);
      // Row 3.8: only the changed fields are sent; all of them when there is no saved copy or
      // the last run was not clean, or after a conversion from generic (CentralReach may drop
      // custom fields then). Contract P.5 (e) in src/lib/centralReachClient.mjs.
      try {
        metadataSyncSummary = await pushMetadata(
          contactId,
          changedMetadata(
            metadataForCompare,
            lastRunClean && !convertedThisRun && !pendingConvertFor(prior, contactId)
              ? previousFieldHashes
              : null,
            nextFieldHashes
          ),
          {
            labelIds,
            managedLabelIds: mapped.managedLabelIds ?? [],
            lastLabelPost: lastLabelPostFor(prior, contactId),
            contactCreatedThisRun: createdThisRun || labelsPending,
            clearFieldIds,
            ...labelReadBackOptions,
            onCall
          }
        );
        summary.setLabels(metadataSyncSummary?.labelResult);
      } catch (error) {
        // Row L.3: a label POST that failed with a timeout or a 5xx may still have been applied.
        // The sender attaches it to the error; it is saved, then the same error is rethrown. If
        // the save fails, that is logged and the label error still stands.
        // Row 3.20: a POST that was sent and not confirmed is still shown in the summary line.
        summary.setLabelsFromError(error);
        const failedPost = labelPostFromError(error);
        if (Object.keys(failedPost).length > 0) {
          try {
            await saveLinkFields(failedPost);
          } catch (stateError) {
            logger(
              "error",
              "Employee label POST could not be saved after a failed label step.",
              buildError({
                workflow: "employeeSync",
                stage: "saveLabelPostAfterFailure",
                error: stateError,
                recordId: normalizedRecordId
              })
            );
          }
        }
        throw error;
      }
      // Row L.3: a label POST is saved before anything else can end the run, also before the
      // throw for a failed metadata field.
      const labelChanges = labelFieldsAfterSend({
        labelResult: metadataSyncSummary?.labelResult,
        contactId,
        labelsPending: createdThisRun || labelsPending
      });
      if (Object.keys(labelChanges).length > 0) {
        await saveLinkFields(labelChanges);
      }
      const { missingLabelIds: missing = [], droppedHeldLabelIds = [] } =
        metadataSyncSummary?.labelResult ?? {};
      missingLabelIds = missing;
      if (missing.length > 0 || droppedHeldLabelIds.length > 0) {
        logger("warn", LABEL_LEFT_OUT_MESSAGE, {
          workflow: "employeeSync",
          recordId: normalizedRecordId,
          employeeType: normalizedEmployeeType,
          crContactId: contactId,
          code: LABEL_LEFT_OUT_CODE,
          missingLabelIds: missing,
          droppedHeldLabelIds,
          invocationId: context?.invocationId || null
        });
      }
      if ((metadataSyncSummary?.failedCount || 0) > 0) {
        logger("warn", "Employee metadata write had failures.", {
          workflow: "employeeSync",
          recordId: normalizedRecordId,
          employeeType: normalizedEmployeeType,
          crContactId: contactId,
          failedCount: metadataSyncSummary.failedCount,
          failedFieldIds: metadataSyncSummary.failedFieldIds || [],
          invocationId: context?.invocationId || null
        });
        throw metadataWriteFailedError(metadataSyncSummary);
      }
      if (metadataSyncSummary?.labelResult?.confirmed === false) {
        throw labelPostUnconfirmedError();
      }
    }

    const confirmedRecord = await fetchRecord();
    // Row 4.18: the confirm read is a HubSpot answer too. A missing key there is a failed read
    // (temporary): the writes are done, and the run is retried.
    if (missingMappedProperties(normalizedEmployeeType, confirmedRecord?.properties).length > 0) {
      throw new HubSpotReadError("employee");
    }
    const confirmedMapped = mapPayload({
      record: confirmedRecord,
      employeeType: normalizedEmployeeType,
      config,
      careCoordinator: await careCoordinatorOf(confirmedRecord),
      allowEmailFallback
    });
    const confirmedHash = digestPayload(
      comparedStateOf(confirmedMapped, confirmedRecord?.properties || {})
    );
    if (confirmedHash !== payloadHash) {
      const stale = new Error("SyncStale");
      stale.code = "SYNC_STALE";
      throw stale;
    }

    logger("info", "Employee sync compared mapped state.", {
      workflow: "employeeSync",
      recordId: normalizedRecordId,
      employeeType: normalizedEmployeeType,
      source: source || null,
      mappingVersion: MAPPING_VERSION,
      outcome: status,
      changedFieldNames: changedFields,
      invocationId: context?.invocationId || null
    });

    const writebackResult = await writeHubSpot({
      ...buildWritebackPropertyPatch({
        employeeType: normalizedEmployeeType,
        employeeIdProperty,
        payloadHash,
        status,
        contactId,
        // 12/11 (BB5 QA a): employee_id only while HubSpot held none at the start of the run.
        includeCrId: !hubspotHasContactId,
        errorMessage: successReasonOf(status, syncResult.reason)
      }),
      ...updateGrantProperties(grantDue),
      // Zeke 12/18: this run's value, else one an earlier run could not write; only when HubSpot
      // does not show it and does not show "No- Made Inactive".
      ...enteredWritebackPatch({
        employeeType: normalizedEmployeeType,
        value: enteredThisRun ?? enteredPendingOf(prior),
        properties: hubspotProps
      })
    });
    enteredWritten = true;

    // Every CentralReach write of this run succeeded, so the run is clean and its hashes are
    // saved.
    await saveLinkFields({
      workflow: "employeeSync",
      employeeType: normalizedEmployeeType,
      portalId,
      crContactId: contactId,
      externalSystemId: outboundPayload.externalSystemId ?? null,
      payloadHash,
      fieldHashes: nextFieldHashes,
      hashesContactId: contactId,
      mappingVersion: MAPPING_VERSION,
      missingLabelIds: labelsLeftOut(),
      ...NO_PENDING_CREATE,
      ...NO_IN_PROGRESS,
      ...enteredPendingFields(null),
      ...(gates.exist ? NO_UPDATE_GRANT : {}),
      clean: true
    });
    summary.setOutcome(
      status,
      status === "success"
        ? successCodeOf(status, "")
        : identityCode(syncResult.reason)
    );
    await saveAttempt(STATE_TYPES.SUCCESS, {
      status,
      operation: syncResult.operation,
      changedFieldNames: changedFields,
      metadataUpdatedCount: metadataSyncSummary?.updatedCount ?? null,
      metadataFailedCount: metadataSyncSummary?.failedCount ?? null,
      writebackFallbackUsed: Boolean(writebackResult?.fallbackUsed),
      mappingWarningCodes: [
        ...mappingWarnings.map((item) => item?.code).filter(Boolean),
        ...(primaryEmailDiffers ? [PRIMARY_EMAIL_DIFFERS_WARNING.code] : [])
      ]
    });

    return {
      ok: true,
      recordId: normalizedRecordId,
      employeeType: normalizedEmployeeType,
      status,
      operation: syncResult.operation,
      crContactId: contactId,
      metadataUpdatedCount: metadataSyncSummary?.updatedCount ?? 0,
      metadataFailedCount: metadataSyncSummary?.failedCount ?? 0,
      writebackFallbackUsed: Boolean(writebackResult?.fallbackUsed)
    };
  } catch (error) {
    // Row 2.7: one classifier sorts the failure. Permanent: `error` on the record, no retry, the
    // message completes. Temporary or unknown create: thrown, so the queue worker schedules the
    // retry. HubSpot keeps its last status until the last attempt (decision 1).
    const failureKind = classifyFailure(error);
    const permanent = failureKind === FAILURE_KINDS.PERMANENT;
    // Item 20: no retry is left for this failure. The worker says so when all five are used; a
    // daily sweep message has one, except for the failures that keep the full schedule.
    const retriesUsedUp =
      Boolean(lastAttempt) ||
      (Number.isInteger(attempt) && isLastAttempt({ attempt, source, error }));
    summary.setOutcome(
      WAITING_CODES.has(error?.code) ? "waiting" : "error",
      reasonCodeOfError(error)
    );
    logger(
      permanent || retriesUsedUp ? "error" : "warn",
      "Employee sync workflow failed.",
      buildError({
        workflow: "employeeSync",
        stage: "runEmployeeSyncWorkflow",
        error,
        recordId: normalizedRecordId,
        extra: {
          employeeType: normalizedEmployeeType,
          failureKind,
          lastAttempt: retriesUsedUp,
          invocationId: context?.invocationId || null,
          hsLastModifiedDate: hsLastModifiedDate ? String(hsLastModifiedDate) : null
        }
      })
    );
    if (error?.answerShape) {
      // Decision 4: field names and types only, never a value.
      logger("error", "CentralReach answer could not be read.", error.answerShape);
    }

    // The CR id goes to HubSpot when HubSpot does not hold it yet, with or without a status.
    // Row 3.7: a status and reason HubSpot already shows are not written again.
    const errorReason = permanent ? permanentFailureReason(error) : RETRIES_USED_UP;
    const errorPatch = {
      ...((permanent || retriesUsedUp) && !statusIsShown(shown, "error", errorReason)
        ? buildWritebackPropertyPatch({
            employeeType: normalizedEmployeeType,
            employeeIdProperty,
            status: "error",
            errorMessage: errorReason
          })
        : {}),
      ...(linkedContactId && !hubspotHasContactId
        ? newLinkProperties(linkedContactId)
        : {})
    };
    let writebackError = null;
    if (gatePassed && Object.keys(errorPatch).length > 0) {
      try {
        await writeEmployeeWriteback({
          objectTypeId,
          recordId: normalizedRecordId,
          employeeIdProperty,
          properties: filterWritebackProperties(errorPatch, {
            kind: "employee",
            idProperty: employeeIdProperty
          })
        });
        summary.noteWriteback(errorPatch.last_sync_status);
      } catch (failed) {
        writebackError = failed;
        logger(
          "error",
          "Employee sync error writeback failed.",
          buildError({
            workflow: "employeeSync",
            stage: "writeErrorWriteback",
            error: failed,
            recordId: normalizedRecordId
          })
        );
      }
    }

    // A run that does not hold the record lease writes no state. Otherwise the merge keeps the
    // CR id, the last good hashes and a pending create; only the attempt record says what failed.
    if (lease) {
      try {
        if (linkedContactId) {
          // An employee this run created or linked to its own create keeps its labelsPending
          // fields and loses its pending marker, also when the save right after the create was
          // the step that failed.
          await saveLinkFields({
            crContactId: linkedContactId,
            ...(ownCreateThisRun
              ? {
                  ...labelsPendingFields(linkedContactId),
                  ...(grantDue ? updateGrantFields(gates, linkedContactId) : {}),
                  inProgressContactId: linkedContactId,
                  // Danny item 4: a placeholder status saved before the create is this ID's,
                  // only when this run owns it (review N1).
                  ...(placeholderOwnedThisRun ? { placeholderContactId: linkedContactId } : {}),
                  ...NO_PENDING_CREATE
                }
              : {}),
            // Zeke 12/18: a value this run decided and did not write goes to the next run.
            ...(enteredThisRun && !enteredWritten ? enteredPendingFields(enteredThisRun) : {})
          });
        }
        await saveAttempt(STATE_TYPES.FAIL, {
          status: "error",
          failureKind,
          errorCode: String(error?.code ?? ""),
          errorMessage: String(error?.message || "Employee sync failed").slice(0, 500),
          failedFieldIds: error?.failedFieldIds || []
        });
      } catch (stateError) {
        logger(
          "error",
          "Employee sync fail-state write failed.",
          buildError({
            workflow: "employeeSync",
            stage: "putFailState",
            error: stateError,
            recordId: normalizedRecordId
          })
        );
      }
    }

    if (!permanent) {
      throw error;
    }
    // The status could not be written and HubSpot may take it later: retry the message.
    if (writebackError && classifyFailure(writebackError) !== FAILURE_KINDS.PERMANENT) {
      throw writebackError;
    }
    return {
      ok: true,
      recordId: normalizedRecordId,
      employeeType: normalizedEmployeeType,
      status: "error",
      crContactId: linkedContactId
    };
  } finally {
    // Row 3.20: one summary line per run, on every outcome, once the run has ended.
    summary.log(logger);
    if (lease) {
      try {
        await unlock({ pk: "sync-lock:employee", id: stateId, etag: lease.etag });
      } catch (releaseError) {
        if (!isStateClientUnavailable(releaseError)) {
          logger(
            "error",
            "Employee sync lock release failed.",
            buildError({
              workflow: "employeeSync",
              stage: "releaseLock",
              error: releaseError,
              recordId: normalizedRecordId
            })
          );
        }
      }
    }
  }
}
