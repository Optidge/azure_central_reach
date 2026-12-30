/**
 * CentralReach: no account/tenant ID env var — OAuth/API uses CR_CLIENT_ID,
 * CR_CLIENT_SECRET, CR_API_KEY with CR_BASE_URL / CR_TOKEN_URL only.
 *
 * Not loaded by this repo (omit from Azure for this app): HUBSPOT_FIELD_ADMIN_TOKEN,
 * HUBSPOT_SETTINGS_CLIENT_SECRET, HUBSPOT_FIELD_ADMIN_USER_IDS, HUBSPOT_PUBLIC_BASE_URL,
 * FIELD_MAPPING_DEMO_MODE, ALLOW_UNVERIFIED_TYPED_METADATA_WRITES.
 *
 * Retired in Stage 3 (rows 3.2 and 3.11), no longer read: MAX_DEALS_PER_RUN, MAX_BT_RBT_PER_RUN,
 * MAX_BCBA_PER_RUN, MAX_SEARCH_REQUESTS_PER_SECTION, LOOKBACK_MINUTES, LINKED_RECHECK_ENABLED,
 * DEDUPE_TTL_SECONDS, HUBSPOT_WEBHOOK_COALESCE_SECONDS, STATE_PROVIDER, STATE_TTL_ATTR.
 *
 * Optional, read outside this file: INTAKE_POLLER_SCHEDULE (src/functions/intakePoller.mjs), the
 * poller's six-field NCRONTAB schedule. Hourly when it is not set.
 * Optional, read here: SYNC_UPDATE_GATE_PROPERTY (item 24), the gate of the update path. Required
 * in production (exact name); with it set, SYNC_RECORD_GATE_PROPERTY is optional in production,
 * and when it is set a record needs it true as well (Zeke 2026-11-25; src/lib/syncEligibility.mjs
 * gateProperties). On the sandbox the record gate is always required, and "none" is invalid next
 * to the update gate setting (decision 77).
 * No longer read (Zeke 2026-12-15): SYNC_CREATE_GATE_PROPERTY. The app runs the same with it set
 * to any value or left out; when it is set, one warning per process says it is ignored. A create
 * needs the record gate (when set) and the object's create signal (12/22;
 * src/lib/syncEligibility.mjs; not on a HubSpot webhook with the exist check in use). 12/29: the production update gate is
 * eligible_for_cr_integration_update; with it, a create needs exist_in_central_reach False
 * and an update needs it True.
 * Optional, read here: BCBA_INACTIVE_SIGNAL_DEACTIVATE (Zeke 12/18), whether the Inactive signal
 * sets a BCBA Inactive in CentralReach. true: yes (the 12/11 rule); false or not set: never. Any
 * other value is invalid configuration for the queue workers (validateConfig, getConfig); the
 * poller does not read it. BT/RBT are never set Inactive for the signal.
 * See README.md → Configuration Notes for optional keys that are read elsewhere in src/.
 */
import { CASE_CREATE_REACHED_PROPERTY, UPDATE_ELIGIBLE_PROPERTY } from "../constants/hubspot.mjs";
import { readDate } from "./dates.mjs";
import { safeLog } from "./safeLog.mjs";

const REQUIRED_ENV_NAMES = [
  "CR_CLIENT_ID",
  "CR_CLIENT_SECRET",
  "CR_API_KEY",
  "HUBSPOT_PRIVATE_APP_TOKEN",
  "CR_BASE_URL",
  "CR_TOKEN_URL",
  "HUBSPOT_BASE_URL",
  "HUBSPOT_CR_CONTACT_ID_PROPERTY",
  "LEASE_TTL_SECONDS",
  "SUCCESS_TTL_SECONDS",
  "FAIL_TTL_SECONDS",
  "COSMOS_ENDPOINT",
  "COSMOS_KEY",
  "COSMOS_DATABASE_ID",
  "COSMOS_CONTAINER_ID",
  "SERVICE_BUS_CONNECTION_STRING",
  "CLIENT_SYNC_QUEUE_NAME",
  "EMPLOYEE_SYNC_QUEUE_NAME",
  "SYNC_RECORD_GATE_PROPERTY",
  "HUBSPOT_PORTAL_ID"
];

const REQUIRED_INTAKE_ENV_NAMES = [
  "HUBSPOT_PRIVATE_APP_TOKEN",
  "HUBSPOT_BASE_URL",
  "LEASE_TTL_SECONDS",
  "COSMOS_ENDPOINT",
  "COSMOS_KEY",
  "COSMOS_DATABASE_ID",
  "COSMOS_CONTAINER_ID",
  "SERVICE_BUS_CONNECTION_STRING",
  "CLIENT_SYNC_QUEUE_NAME",
  "EMPLOYEE_SYNC_QUEUE_NAME",
  "SYNC_RECORD_GATE_PROPERTY",
  "HUBSPOT_PORTAL_ID"
];

// host.json functionTimeout is 00:10:00. A lease must outlive the longest run, so
// LEASE_TTL_SECONDS has to be larger than this (BUILD-PLAN Stage 2, decision 9: 660).
export const FUNCTION_TIMEOUT_SECONDS = 600;

export function getRequiredEnv(name) {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

export function getOptionalEnv(name, defaultValue = "") {
  const value = process.env[name];
  if (!value || value.trim() === "") {
    return defaultValue;
  }
  return value.trim();
}

/**
 * HubSpot portal values, keyed by portal ID. HUBSPOT_PORTAL_ID picks the row and must be one of
 * these two; any other value is invalid configuration (retired 50850427, never 246184070).
 * The table is read when a function runs, never when a module loads.
 *
 * Source: integration guide [SCURRENT] crosswalk and BUILD-PLAN section 3 "IDs".
 * No pipeline id or stage allowlist is needed. The guide syncs every pipeline and stage and
 * only skips CASE_EXCLUDED_STAGE_IDS (src/constants/hubspot.mjs), which match in both portals.
 *
 * excludedStaffingAssociationTypeIds: Case -> BCBA / BT/RBT association types that must not
 * sync (unlabeled BCBA, unlabeled BT/RBT, Potential IA, Potential Supervising, Potential BT 1,
 * Potential BT 2, Previous IA).
 *
 * staffingRoleAssociationTypeIds: the Case -> BCBA / BT/RBT role labels the Case worker reads
 * (items 9 and 10, GP §8.3 and §8.4). onLeaveBcba is named only and never read: the label itself
 * says "inactive" (GP §4.3). 236 is On Leave BCBA in production and Outgoing BT 2 in the sandbox.
 *
 * gradPermitSupervisorAssociationTypeId: the BCBA -> BCBA label "Grad Permit Supervisor
 * (supervises this BCBA)", read from the Grad Permit holder's side (item 9 rule 3, GP §8.1).
 */
export const HUBSPOT_PORTALS = Object.freeze({
  // Sandbox
  "52311591": Object.freeze({
    bcbaObjectTypeId: "2-72890322",
    btRbtObjectTypeId: "2-72890325",
    excludedStaffingAssociationTypeIds: Object.freeze([164, 187, 251, 249, 242, 218, 235]),
    staffingRoleAssociationTypeIds: Object.freeze({
      supervisingBcba: 247,
      initialAssessmentBcba: 223,
      reEvaluationBcba: 229,
      primaryBt1: 238,
      primaryBt2: 240,
      subBcba: 217,
      outgoingSubBcba: 221,
      outgoingSupervisingBcba: 253,
      onLeaveBcba: 233,
      outgoingBt1: 244,
      outgoingBt2: 236
    }),
    gradPermitSupervisorAssociationTypeId: 227
  }),
  // Production
  "50317927": Object.freeze({
    bcbaObjectTypeId: "2-48354212",
    btRbtObjectTypeId: "2-48354559",
    excludedStaffingAssociationTypeIds: Object.freeze([20, 64, 153, 80, 74, 164, 286]),
    staffingRoleAssociationTypeIds: Object.freeze({
      supervisingBcba: 82,
      initialAssessmentBcba: 86,
      reEvaluationBcba: 145,
      primaryBt1: 76,
      primaryBt2: 143,
      subBcba: 234,
      outgoingSubBcba: 288,
      outgoingSupervisingBcba: 135,
      onLeaveBcba: 236,
      outgoingBt1: 131,
      outgoingBt2: 166
    }),
    gradPermitSupervisorAssociationTypeId: 151
  })
});

// The object type settings no longer override the table. They may be left out; a value that
// differs from the table is invalid configuration.
const PORTAL_OBJECT_TYPE_ENV_NAMES = Object.freeze({
  HS_BCBA_OBJECT_TYPE_ID: "bcbaObjectTypeId",
  HS_BT_RBT_OBJECT_TYPE_ID: "btRbtObjectTypeId"
});

// Production portal only (items 14 and 24, D18): the update path's gate setting must name exactly
// this property, so a missing or misspelt name refuses to run. The sandbox may name any property,
// or none (then both paths are gated by SYNC_RECORD_GATE_PROPERTY alone).
// Zeke 2026-12-15: the create path has no gate setting any more; SYNC_CREATE_GATE_PROPERTY is not
// read and not required on any portal.
export const PRODUCTION_PORTAL_ID = "50317927";
export const PRODUCTION_GATE_PROPERTIES = Object.freeze({
  SYNC_UPDATE_GATE_PROPERTY: UPDATE_ELIGIBLE_PROPERTY
});
const PATH_GATE_ENV_NAMES = Object.freeze(Object.keys(PRODUCTION_GATE_PROPERTIES));

// The create gate of 12/11, retired 12/15. Neither is read to gate anything. The property name is
// kept only so the sandbox still refuses it as its record gate (recordGateIsPathProperty), and the
// setting name only for the one warning below.
const RETIRED_CREATE_GATE_ENV_NAME = "SYNC_CREATE_GATE_PROPERTY";
const RETIRED_CREATE_GATE_PROPERTY = "centralreach_creates_only";

// One warning per process when the left-over setting is still present. Never an error: the app
// runs the same with or without it.
let retiredCreateGateWarned = false;
export function warnRetiredCreateGateSetting(env = process.env, log = safeLog) {
  if (retiredCreateGateWarned || String(env[RETIRED_CREATE_GATE_ENV_NAME] ?? "").trim() === "") {
    return false;
  }
  retiredCreateGateWarned = true;
  try {
    log("warn", `${RETIRED_CREATE_GATE_ENV_NAME} is set but ignored: it is not read since 2026-12-15.`, {
      setting: RETIRED_CREATE_GATE_ENV_NAME
    });
  } catch {
    // A failed log line must never stop a configuration load.
  }
  return true;
}

// Tests only: lets the once-per-process warning be checked again.
export function resetRetiredCreateGateWarning() {
  retiredCreateGateWarned = false;
}

function invalidConfiguration(name) {
  return new Error(`Invalid configuration: ${name}`);
}

// The table row for one portal ID. Throws for any portal that is not in the table.
export function hubspotPortalSettings(portalId) {
  const id = String(portalId ?? "").trim();
  if (!Object.hasOwn(HUBSPOT_PORTALS, id)) {
    throw invalidConfiguration("HUBSPOT_PORTAL_ID");
  }
  return { portalId: id, ...HUBSPOT_PORTALS[id] };
}

function invalidPortalEnvNames(env) {
  const portalId = String(env.HUBSPOT_PORTAL_ID ?? "").trim();
  if (!portalId) {
    return [];
  }
  if (!Object.hasOwn(HUBSPOT_PORTALS, portalId)) {
    return ["HUBSPOT_PORTAL_ID"];
  }
  return Object.entries(PORTAL_OBJECT_TYPE_ENV_NAMES)
    .filter(([name, key]) => {
      const value = String(env[name] ?? "").trim();
      return value !== "" && value !== HUBSPOT_PORTALS[portalId][key];
    })
    .map(([name]) => name);
}

// The configured portal and its table row, read from the app settings at call time.
export function resolveHubSpotPortal(env = process.env) {
  const portal = hubspotPortalSettings(env.HUBSPOT_PORTAL_ID);
  const invalid = invalidPortalEnvNames(env);
  if (invalid.length > 0) {
    throw invalidConfiguration(invalid.join(", "));
  }
  return portal;
}

export function hubspotPortalId() {
  return resolveHubSpotPortal().portalId;
}

// Guide: skip test_record = true in normal processing. Set INCLUDE_TEST_RECORDS=true only for a
// deliberate end-to-end test run.
function isTrueSetting(value) {
  return String(value ?? "").trim().toLowerCase() === "true";
}

export function includeTestRecords() {
  return isTrueSetting(process.env.INCLUDE_TEST_RECORDS);
}

function settingValue(value) {
  return String(value ?? "").trim();
}

function isNoneSetting(value) {
  return settingValue(value).toLowerCase() === "none";
}

// The update gate setting is set: in production SYNC_RECORD_GATE_PROPERTY may then be left out.
// When it is set it is still enforced, on both paths, together with the update path's own
// property (gateProperties).
function pathGatesSet(env) {
  return PATH_GATE_ENV_NAMES.every((name) => settingValue(env[name]) !== "");
}

function anyPathGateSet(env) {
  return PATH_GATE_ENV_NAMES.some((name) => settingValue(env[name]) !== "");
}

// Decision 77: the record gate may be left out only in production with the update gate setting.
// On the sandbox it is always required, so a record is never let through on a path checkbox or a
// create signal alone (HubSpot workflows set those, and CentralReach has no sandbox).
function recordGateOptional(env) {
  return settingValue(env.HUBSPOT_PORTAL_ID) === PRODUCTION_PORTAL_ID && pathGatesSet(env);
}

// Required app setting, unless recordGateOptional. "none" turns the gate off on purpose.
// Anything else is the HubSpot checkbox property a record must have set to true.
export function syncRecordGateProperty(
  value = process.env.SYNC_RECORD_GATE_PROPERTY,
  { optional = false } = {}
) {
  const raw = settingValue(value);
  if (!raw) {
    if (optional) {
      return null;
    }
    throw new Error("Missing required environment variable: SYNC_RECORD_GATE_PROPERTY");
  }
  if (isNoneSetting(raw)) {
    return null;
  }
  return raw;
}

// SYNC_UPDATE_GATE_PROPERTY (item 24). Not set → null: the update path is gated by
// SYNC_RECORD_GATE_PROPERTY alone (syncEligibility.gateProperties). "none" is invalid on
// every portal: the only off switch is SYNC_RECORD_GATE_PROPERTY = none, sandbox only.
export function syncPathGateProperty(name, value = process.env[name]) {
  const raw = settingValue(value);
  if (!raw) {
    return null;
  }
  if (isNoneSetting(raw)) {
    throw invalidConfiguration(name);
  }
  return raw;
}

// The raw gate settings. Which properties gate each path is decided in
// syncEligibility.gateProperties, not here. SYNC_CREATE_GATE_PROPERTY is not read (Zeke 12/15);
// when it is still present, one warning says so.
function gateSettings(env = process.env) {
  warnRetiredCreateGateSetting(env);
  return {
    recordGateProperty: syncRecordGateProperty(env.SYNC_RECORD_GATE_PROPERTY, {
      optional: recordGateOptional(env)
    }),
    updateGateProperty: syncPathGateProperty(
      "SYNC_UPDATE_GATE_PROPERTY",
      env.SYNC_UPDATE_GATE_PROPERTY
    )
  };
}

// Decision 77 on the sandbox: the record gate must be its own property. Named the same as the
// update gate setting or the production update gate property (any case), gateProperties would
// merge it into the update path's property and gate that path on that checkbox alone. The retired
// create gate box is refused too, as before 12/15: HubSpot workflows still tick it, so as the
// record gate it would let a record through on a workflow's tick, with sandbox_test_field unread.
function recordGateIsPathProperty(env) {
  const recordGate = settingValue(env.SYNC_RECORD_GATE_PROPERTY).toLowerCase();
  const pathProperties = [
    ...PATH_GATE_ENV_NAMES.map((name) => env[name]),
    ...Object.values(PRODUCTION_GATE_PROPERTIES),
    RETIRED_CREATE_GATE_PROPERTY
  ];
  return (
    recordGate !== "" &&
    pathProperties.some((value) => settingValue(value).toLowerCase() === recordGate)
  );
}

// Items 14 and 24 (R-28, row 3.12): settings that would open a gate. SYNC_UPDATE_GATE_PROPERTY =
// none is invalid everywhere. In production, it must be exactly its production name, and
// SYNC_RECORD_GATE_PROPERTY = none and INCLUDE_TEST_RECORDS = true are invalid. The sandbox keeps
// both options, except that SYNC_RECORD_GATE_PROPERTY = none next to the update gate setting is
// invalid there (decision 77): "none" is the sandbox's off switch for the record gate alone. So is
// a record gate that names the update gate property (recordGateIsPathProperty).
// So is a record gate that names the retired create gate box, centralreach_creates_only.
// SYNC_CREATE_GATE_PROPERTY is never checked: any value, or none at all, is accepted (12/15).
function invalidGateEnvNames(env) {
  const invalid = PATH_GATE_ENV_NAMES.filter((name) => isNoneSetting(env[name]));
  if (settingValue(env.HUBSPOT_PORTAL_ID) !== PRODUCTION_PORTAL_ID) {
    // 12/29: any other update gate (centralreach_updates_only, another letter case) would leave out
    // the exist_in_central_reach check without a word, and CentralReach has no sandbox.
    for (const [name, exactName] of Object.entries(PRODUCTION_GATE_PROPERTIES)) {
      if (![exactName, ""].includes(settingValue(env[name])) && !invalid.includes(name)) {
        invalid.push(name);
      }
    }
    const recordGateRefused =
      isNoneSetting(env.SYNC_RECORD_GATE_PROPERTY) || recordGateIsPathProperty(env);
    if (anyPathGateSet(env) && recordGateRefused) {
      invalid.push("SYNC_RECORD_GATE_PROPERTY");
    }
    return invalid;
  }
  for (const [name, exactName] of Object.entries(PRODUCTION_GATE_PROPERTIES)) {
    if (settingValue(env[name]) !== exactName && !invalid.includes(name)) {
      invalid.push(name);
    }
  }
  if (isNoneSetting(env.SYNC_RECORD_GATE_PROPERTY)) {
    invalid.push("SYNC_RECORD_GATE_PROPERTY");
  }
  if (isTrueSetting(env.INCLUDE_TEST_RECORDS)) {
    invalid.push("INCLUDE_TEST_RECORDS");
  }
  return invalid;
}

// The backup create of a Case (Zeke 12/02). The HubSpot workflow webhook is the first and normal
// create path. The hourly poller and the daily sweep may create an unlinked Case that has
// reached Intake Complete (12/22) only once its clock is at least the waiting time old. The clock is
// the clock property (HubSpot's own date Intake Complete was entered) when it is filled, else
// hs_lastmodifieddate.
// Optional app settings:
//   CASE_BACKUP_CREATE_WAIT_MINUTES   a whole number of minutes above 0; 60 when not set.
//   CASE_BACKUP_CREATE_CLOCK_PROPERTY the Case's clock property; the date Intake Complete was entered
//                                     when not set; "none" = hs_lastmodifieddate only (a portal where
//                                     the property does not exist yet).
// Backup create wait for Cases (Zeke 12/02): 60 minutes for now; final duration to be determined.
export const DEFAULT_CASE_BACKUP_CREATE_WAIT_MINUTES = 60;
export const DEFAULT_CASE_BACKUP_CREATE_CLOCK_PROPERTY = CASE_CREATE_REACHED_PROPERTY;

// A whole number of minutes above 0; `fallback` when not set; anything else is invalid.
function backupCreateWaitMinutes(env, name, fallback) {
  const rawWait = settingValue(env[name]);
  const waitMinutes = rawWait === "" ? fallback : Number(rawWait);
  if (!Number.isInteger(waitMinutes) || waitMinutes <= 0) {
    throw invalidConfiguration(name);
  }
  return waitMinutes;
}

export function caseBackupCreateSettings(env = process.env) {
  const waitMinutes = backupCreateWaitMinutes(
    env,
    "CASE_BACKUP_CREATE_WAIT_MINUTES",
    DEFAULT_CASE_BACKUP_CREATE_WAIT_MINUTES
  );
  const rawClock = settingValue(env.CASE_BACKUP_CREATE_CLOCK_PROPERTY);
  const clockProperty = isNoneSetting(rawClock)
    ? null
    : rawClock || DEFAULT_CASE_BACKUP_CREATE_CLOCK_PROPERTY;
  return { waitMinutes, clockProperty };
}

// The settings a worker or the poller was given, with the defaults for any left out.
export function caseBackupCreateOf(sync) {
  const given = sync?.caseBackupCreate || {};
  return {
    waitMs: (given.waitMinutes ?? DEFAULT_CASE_BACKUP_CREATE_WAIT_MINUTES) * 60 * 1000,
    clockProperty:
      given.clockProperty === undefined ? DEFAULT_CASE_BACKUP_CREATE_CLOCK_PROPERTY : given.clockProperty
  };
}

// The backup create of a BT/RBT or BCBA (Zeke 12/04: "The workflow in hubspot that contains a
// webhook sending the event is what handles the creates. The pollers are for back ups only."). The
// poller and the daily sweep may create an unlinked employee whose create signal (12/22:
// employeeCreateSignalIsSet, syncEligibility.mjs) is set only once its clock is at least the waiting time old. There
// is no stamp property for "the signal was set", so the clock is hs_lastmodifieddate: setting it
// moves it, so it is never earlier than that moment, and a record is never created early (an edit
// after it only makes the wait longer).
// Optional app setting:
//   EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES  a whole number of minutes above 0; 60 when not set.
export const DEFAULT_EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES = 60;

export function employeeBackupCreateSettings(env = process.env) {
  return {
    waitMinutes: backupCreateWaitMinutes(
      env,
      "EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES",
      DEFAULT_EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES
    )
  };
}

// The settings a worker or the poller was given, with the default when left out. No clock
// property: hs_lastmodifieddate only.
export function employeeBackupCreateOf(sync) {
  const given = sync?.employeeBackupCreate || {};
  return {
    waitMs: (given.waitMinutes ?? DEFAULT_EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES) * 60 * 1000,
    clockProperty: null
  };
}

// SYNC_BACKUP_CREATES_ENABLED: the hourly poller and the daily sweep also search backup creates where
// the record gate does not already allow it (production; syncEligibility.backupCreatesAreSearched).
// Only the exact value "true" turns it on; not set, blank or anything else is off.
export const BACKUP_CREATES_ENABLED_ENV_NAME = "SYNC_BACKUP_CREATES_ENABLED";

export function backupCreatesEnabled(env = process.env) {
  return env[BACKUP_CREATES_ENABLED_ENV_NAME] === "true";
}

// Central Reach has no sandbox, so an employee create is always a production write. It needs both
// settings stated on purpose: ALLOW_EMPLOYEE_CREATE=true and PUT_ONLY_MODE=false. A missing
// setting blocks the create on every portal.
export function employeeCreateFeatures({ allowEmployeeCreate = "", putOnlyMode = "" } = {}) {
  const allowRaw = String(allowEmployeeCreate ?? "").trim();
  const putRaw = String(putOnlyMode ?? "").trim();
  return {
    allowEmployeeCreate: allowRaw.toLowerCase() === "true",
    putOnlyMode: putRaw.toLowerCase() !== "false"
  };
}

// EMPLOYEE_CONVERT_RETURNING_ENABLED: a returning employee that staff made generic in CentralReach is
// converted back to an employee before it is set Active (employeeSyncWorkflow.mjs). Only the exact
// value "true" turns it on. It also needs ALLOW_EMPLOYEE_CREATE=true and PUT_ONLY_MODE=false: a
// conversion makes an employee and sends the setup email, as a create does.
export const CONVERT_RETURNING_ENV_NAME = "EMPLOYEE_CONVERT_RETURNING_ENABLED";

export function convertReturningEnabled(env = process.env) {
  return env[CONVERT_RETURNING_ENV_NAME] === "true";
}

// Zeke 12/18: "For the bcba's include an option to also never deactivate bcba's once Sara
// confirms." BCBA_INACTIVE_SIGNAL_DEACTIVATE: `true` = the Inactive signal sets a
// BCBA Inactive once (the 12/11 rule); `false` or not set (blank) = never. 12/29: never is the
// default, because entered_in_centralreach is the only BCBA status field (Zeke 12/28). Matched in any case, trimmed.
// Any other value is invalid configuration: every queue worker run fails before any HubSpot or
// CentralReach call, naming the setting, so a typo never picks a side. The poller does not read
// it. BT/RBT are never set Inactive for the signal, whatever this holds
// (src/lib/placeholderActivation.mjs).
export const BCBA_INACTIVE_SIGNAL_DEACTIVATE_ENV_NAME = "BCBA_INACTIVE_SIGNAL_DEACTIVATE";

function bcbaInactiveSignalDeactivateValue(env) {
  const raw = settingValue(env[BCBA_INACTIVE_SIGNAL_DEACTIVATE_ENV_NAME]).toLowerCase();
  if (raw === "" || raw === "false") {
    return false;
  }
  return raw === "true" ? true : null;
}

function invalidBcbaSignalEnvNames(env) {
  return bcbaInactiveSignalDeactivateValue(env) === null
    ? [BCBA_INACTIVE_SIGNAL_DEACTIVATE_ENV_NAME]
    : [];
}

export function bcbaInactiveSignalDeactivate(env = process.env) {
  const value = bcbaInactiveSignalDeactivateValue(env);
  if (value === null) {
    throw invalidConfiguration(BCBA_INACTIVE_SIGNAL_DEACTIVATE_ENV_NAME);
  }
  return value;
}

// Zeke 12/29: the HubSpot record ID is the External System ID of a new employee; the Workday ID can
// take its place if Sara confirms. EMPLOYEE_EXTERNAL_SYSTEM_ID: `record_id` or not set (blank) = the
// record ID; `workday_id` = a valid Workday ID at the create, else the record ID. Creates only: an
// update never changes an External System ID. Any other value is invalid configuration for the queue
// workers.
export const EMPLOYEE_EXTERNAL_SYSTEM_ID_ENV_NAME = "EMPLOYEE_EXTERNAL_SYSTEM_ID";

function workdayIdIsExternalSystemIdValue(env) {
  const raw = settingValue(env[EMPLOYEE_EXTERNAL_SYSTEM_ID_ENV_NAME]).toLowerCase();
  if (raw === "" || raw === "record_id") {
    return false;
  }
  return raw === "workday_id" ? true : null;
}

// owner 12/30 ("No, use a placeholder date"): EMPLOYEE_PLACEHOLDER_DATE_OF_BIRTH, a real past date as
// YYYY-MM-DD, is the date of birth of a new employee whose HubSpot `dob` is blank or unreadable.
// Creates only: an update never sends it. Not set (blank): no placeholder, the create ends as `error`.
// Any other value is invalid configuration for the queue workers.
export const EMPLOYEE_PLACEHOLDER_DATE_OF_BIRTH_ENV_NAME = "EMPLOYEE_PLACEHOLDER_DATE_OF_BIRTH";

function placeholderDateOfBirthValue(env) {
  const raw = settingValue(env[EMPLOYEE_PLACEHOLDER_DATE_OF_BIRTH_ENV_NAME]);
  if (raw === "") {
    return null;
  }
  const isPastDay =
    /^\d{4}-\d{2}-\d{2}$/.test(raw) &&
    readDate(raw) === raw &&
    raw >= "1900-01-01" &&
    raw < new Date().toISOString().slice(0, 10);
  return isPastDay ? raw : undefined;
}

function invalidWorkerEnvNames(env) {
  return [
    ...(placeholderDateOfBirthValue(env) === undefined ? [EMPLOYEE_PLACEHOLDER_DATE_OF_BIRTH_ENV_NAME] : []),
    ...invalidBcbaSignalEnvNames(env),
    ...(workdayIdIsExternalSystemIdValue(env) === null ? [EMPLOYEE_EXTERNAL_SYSTEM_ID_ENV_NAME] : [])
  ];
}

function isPlaceholderValue(value) {
  if (!value) {
    return false;
  }

  const trimmed = value.trim();
  if (trimmed === "") {
    return false;
  }

  return (
    trimmed === "CHANGE_ME" ||
    trimmed.includes("CHANGE_ME") ||
    trimmed === "change_me_property_name" ||
    trimmed === "[\"CHANGE_ME\"]"
  );
}

function invalidLeaseEnvNames(env) {
  const raw = String(env.LEASE_TTL_SECONDS ?? "").trim();
  if (!raw) {
    return [];
  }
  const seconds = Number(raw);
  const outlivesTheRun = Number.isFinite(seconds) && seconds > FUNCTION_TIMEOUT_SECONDS;
  return outlivesTheRun ? [] : ["LEASE_TTL_SECONDS"];
}

// SYNC_RECORD_GATE_PROPERTY is required except in production with the update gate setting set.
function requiredEnvNames(names, env) {
  return recordGateOptional(env)
    ? names.filter((name) => name !== "SYNC_RECORD_GATE_PROPERTY")
    : names;
}

function validateEnvNames(requiredNames, extraInvalidNames = []) {
  const missing = [];
  const placeholders = [];

  requiredEnvNames(requiredNames, process.env).forEach((name) => {
    const value = process.env[name];
    if (!value || value.trim() === "") {
      missing.push(name);
      return;
    }

    if (isPlaceholderValue(value)) {
      placeholders.push(name);
    }
  });

  // Set, but with a value the integration must not run with.
  const invalid = [
    ...invalidPortalEnvNames(process.env),
    ...invalidLeaseEnvNames(process.env),
    ...invalidGateEnvNames(process.env),
    ...extraInvalidNames
  ];

  return {
    isValid: missing.length === 0 && placeholders.length === 0 && invalid.length === 0,
    missing,
    placeholders,
    invalid
  };
}

function assertValidConfiguration(validation) {
  if (validation.isValid) {
    return;
  }
  const details = [
    validation.missing.length > 0 ? `Missing variables: ${validation.missing.join(", ")}` : "",
    validation.placeholders.length > 0
      ? `Placeholder variables: ${validation.placeholders.join(", ")}`
      : "",
    validation.invalid.length > 0 ? `Invalid variables: ${validation.invalid.join(", ")}` : ""
  ]
    .filter(Boolean)
    .join(". ");
  throw new Error(`Configuration validation failed. ${details}`);
}

// The workers also check the settings only they read (BCBA_INACTIVE_SIGNAL_DEACTIVATE); the
// poller does not read it, so it does not refuse to run over it.
export function validateConfig() {
  return validateEnvNames(REQUIRED_ENV_NAMES, invalidWorkerEnvNames(process.env));
}

export function validateIntakePollerConfig() {
  return validateEnvNames(REQUIRED_INTAKE_ENV_NAMES);
}

export function getIntakePollerConfig() {
  assertValidConfiguration(validateIntakePollerConfig());
  const portal = resolveHubSpotPortal();

  return {
    hubspot: {
      privateAppToken: getRequiredEnv("HUBSPOT_PRIVATE_APP_TOKEN"),
      baseUrl: getRequiredEnv("HUBSPOT_BASE_URL"),
      hubspotPortalId: portal.portalId,
      btRbtObjectTypeId: portal.btRbtObjectTypeId,
      bcbaObjectTypeId: portal.bcbaObjectTypeId,
      // The properties that hold the CR ID. A record is linked when its property is filled.
      crContactIdProperty: getOptionalEnv("HUBSPOT_CR_CONTACT_ID_PROPERTY", "client_id_number"),
      employeeIdProperty: getOptionalEnv("HUBSPOT_EMPLOYEE_ID_PROPERTY", "employee_id")
    },
    // The poller and the daily sweep search inside the record gate (BUILD-PLAN row 3.4), one
    // gate per path (item 24).
    sync: {
      ...gateSettings(),
      backupCreatesEnabled: backupCreatesEnabled(),
      caseBackupCreate: caseBackupCreateSettings(),
      employeeBackupCreate: employeeBackupCreateSettings()
    },
    ttl: {
      leaseTtlSeconds: Number(getRequiredEnv("LEASE_TTL_SECONDS"))
    },
    state: {
      cosmosEndpoint: getRequiredEnv("COSMOS_ENDPOINT"),
      cosmosKey: getRequiredEnv("COSMOS_KEY"),
      cosmosDatabaseId: getRequiredEnv("COSMOS_DATABASE_ID"),
      cosmosContainerId: getRequiredEnv("COSMOS_CONTAINER_ID")
    },
    serviceBus: {
      connectionString: getRequiredEnv("SERVICE_BUS_CONNECTION_STRING"),
      clientSyncQueueName: getRequiredEnv("CLIENT_SYNC_QUEUE_NAME"),
      employeeSyncQueueName: getRequiredEnv("EMPLOYEE_SYNC_QUEUE_NAME")
    }
  };
}

export function getConfig() {
  assertValidConfiguration(validateConfig());
  const portal = resolveHubSpotPortal();

  return {
    centralReach: {
      clientId: getRequiredEnv("CR_CLIENT_ID"),
      clientSecret: getRequiredEnv("CR_CLIENT_SECRET"),
      apiKey: getRequiredEnv("CR_API_KEY"),
      baseUrl: getRequiredEnv("CR_BASE_URL"),
      tokenUrl: getRequiredEnv("CR_TOKEN_URL")
    },
    hubspot: {
      privateAppToken: getRequiredEnv("HUBSPOT_PRIVATE_APP_TOKEN"),
      baseUrl: getRequiredEnv("HUBSPOT_BASE_URL"),
      crContactIdProperty: getRequiredEnv("HUBSPOT_CR_CONTACT_ID_PROPERTY"),
      btRbtObjectTypeId: portal.btRbtObjectTypeId,
      bcbaObjectTypeId: portal.bcbaObjectTypeId,
      hubspotPortalId: portal.portalId,
      employeeIdProperty: getOptionalEnv("HUBSPOT_EMPLOYEE_ID_PROPERTY", "employee_id")
    },
    sync: {
      includeTestRecords: includeTestRecords(),
      ...gateSettings(),
      caseBackupCreate: caseBackupCreateSettings(),
      employeeBackupCreate: employeeBackupCreateSettings()
    },
    ttl: {
      leaseTtlSeconds: Number(getRequiredEnv("LEASE_TTL_SECONDS")),
      successTtlSeconds: Number(getRequiredEnv("SUCCESS_TTL_SECONDS")),
      failTtlSeconds: Number(getRequiredEnv("FAIL_TTL_SECONDS"))
    },
    state: {
      cosmosEndpoint: getRequiredEnv("COSMOS_ENDPOINT"),
      cosmosKey: getRequiredEnv("COSMOS_KEY"),
      cosmosDatabaseId: getRequiredEnv("COSMOS_DATABASE_ID"),
      cosmosContainerId: getRequiredEnv("COSMOS_CONTAINER_ID")
    },
    serviceBus: {
      connectionString: getRequiredEnv("SERVICE_BUS_CONNECTION_STRING"),
      clientSyncQueueName: getRequiredEnv("CLIENT_SYNC_QUEUE_NAME"),
      employeeSyncQueueName: getRequiredEnv("EMPLOYEE_SYNC_QUEUE_NAME")
    },
    features: {
      ...employeeCreateFeatures({
        allowEmployeeCreate: process.env.ALLOW_EMPLOYEE_CREATE,
        putOnlyMode: process.env.PUT_ONLY_MODE
      }),
      convertReturningEmployees: convertReturningEnabled(),
      bcbaInactiveSignalDeactivate: bcbaInactiveSignalDeactivate(),
      workdayIdIsExternalSystemId: workdayIdIsExternalSystemIdValue(process.env) === true,
      placeholderDateOfBirth: placeholderDateOfBirthValue(process.env) ?? null
    }
  };
}
