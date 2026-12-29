// INA-B4 diagnostic replay (Zeke 12/19: one replay of a refused update). The sandbox BCBA PH-NY-B
// (HubSpot 69159393830, object 2-72890322) is linked to CentralReach employee 5429328, which this
// test run created. The 2026-12-19T20:25:01Z poller run sent its employee update and CentralReach
// answered 400; the integration did not log the answer's body. This script rebuilds that PUT with
// the integration's own src functions and, with --send, sends it ONCE to read CentralReach's answer.
//
// WHAT IT CALLS
//   HubSpot (sandbox only): GET /account-info/v3/details (portal must be 52311591, else stop),
//     GET the BCBA record, GET its owner (the Care Coordinator input of the mapper). No write.
//   CentralReach: the token POST, GET /contacts/employee/5429328 (the read the update is built from).
//     With --send only: PUT /contacts/employee/5429328 once (never retried, whatever the answer),
//     then one GET /contacts/employee/5429328 to compare primaryEmail.
//   No Azure, Cosmos or Service Bus call.
// HARD GUARD: the CentralReach employee is the one HubSpot's employee_id names, and it must be exactly
//   5429328, checked before the first CentralReach call and again before the PUT.
// PRINTS: method, path, the body's keys with their values (emails and phone-like values redacted, the
//   SSN as its shape only), which keys differ from CentralReach's read, and with --send the HTTP
//   status and the answer body (redacted, cut at 4 KB), then primaryEmail == HubSpot email as
//   true/false. Never a token, a header, a settings value or an email address.
//
// HOW THE BODY IS BUILT (the update path of src/workflows/employeeSyncWorkflow.mjs, step by step):
//   buildEmployeePayload -> buildEmployeePayloadForContactId (with the CR read) -> keepUnwrittenCoreFields
//   -> the External System ID rule -> isActive (inactiveSignalDue / placeholderIsActive) ->
//   mappedKeysMatchRead (no PUT when nothing differs) -> checkHeldSsnSendable -> updateBodyFromRead.
// ASSUMPTIONS (the worker reads them from the Cosmos link record, which this script does not read):
//   - the placeholder status saved for 5429328 is --placeholder (default awaiting_start_date: E4.9 leg 1,
//     INA-B2, sent isActive false, after which the link holds awaiting_start_date for this CR ID). It
//     decides allowEmailFallback (BCBA primaryEmail from `email` when the UCA is blank) and isActive.
//     `none` replays a BCBA the integration did not create.
//   - no core field was written before and is now blank (keepUnwrittenCoreFields gets no saved hashes):
//     a blank core field carries the value CentralReach holds.
//   - the Inactive signal has not yet been applied to 5429328 (inactiveSignalContactId not saved).
//   - BCBA_INACTIVE_SIGNAL_DEACTIVATE is read from local.settings.json (12/29: not given = false in config.mjs).
//
// Usage (from the repo root; the sandbox needs NODE_USE_ENV_PROXY=1 and the HubSpot and CentralReach hosts):
//   node scripts/sandbox/replay-cr-update.mjs                    dry run: GETs only, prints the request
//   node scripts/sandbox/replay-cr-update.mjs --send             sends the PUT once, prints the answer
//   [--placeholder awaiting_start_date|deactivate_pending|none]  see ASSUMPTIONS
// Last line: REPLAY RESULT: status <n> (or status none, with the reason).
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import axios from "axios";
import { HUBSPOT_PORTALS, bcbaInactiveSignalDeactivate } from "../../src/lib/config.mjs";
import { HUBSPOT_EMPLOYEE_TYPES } from "../../src/constants/hubspot.mjs";
import { createHubSpotClient, getBcbaRecordById, getOwnerById } from "../../src/lib/hubspotClient.mjs";
import {
  buildEmployeePayloadForContactId,
  checkHeldSsnSendable,
  createCentralReachClient,
  getCentralReachAccessToken,
  getEmployeeByContactId,
  heldEmployeeContact
} from "../../src/lib/centralReachClient.mjs";
import { readCareCoordinatorOwner } from "../../src/workflows/careCoordinatorOwner.mjs";
import { buildEmployeePayload } from "../../src/mappings/employees/buildEmployeePayload.mjs";
import { employeeRequestProperties } from "../../src/mappings/employees/employeeProperties.mjs";
import { validateEmployeePayload } from "../../src/mappings/employees/validateEmployeePayload.mjs";
import {
  keepUnwrittenCoreFields,
  mappedKeysMatchRead,
  unusableHeldEmployeeDateOfBirth,
  updateBodyFromRead
} from "../../src/lib/mappedState.mjs";
import {
  PLACEHOLDER_STATUS,
  inactiveSignalApplies,
  inactiveSignalDue,
  placeholderIsActive
} from "../../src/lib/placeholderActivation.mjs";
import { redactedBodyText } from "../../src/lib/safeLog.mjs";

export const SANDBOX_PORTAL = "52311591";
export const BCBA_RECORD_ID = "69159393830";
export const BCBA_OBJECT_TYPE_ID = "2-72890322";
export const TARGET_CR_EMPLOYEE_ID = "5429328";
const ANSWER_BODY_MAX_CHARS = 4096;
const VALUE_MAX_CHARS = 200;
const BCBA = HUBSPOT_EMPLOYEE_TYPES.BCBA;
const PLACEHOLDER_CHOICES = Object.freeze({
  awaiting_start_date: PLACEHOLDER_STATUS.AWAITING_START_DATE,
  deactivate_pending: PLACEHOLDER_STATUS.DEACTIVATE_PENDING,
  none: null
});
const SETTING_NAMES = Object.freeze([
  "CR_CLIENT_ID",
  "CR_CLIENT_SECRET",
  "CR_API_KEY",
  "CR_BASE_URL",
  "CR_TOKEN_URL",
  "HUBSPOT_PRIVATE_APP_TOKEN",
  "HUBSPOT_BASE_URL",
  "HUBSPOT_PORTAL_ID"
]);

// ---- Guards (pure; each returns null when the call may go on, else the reason) ----

export function targetEmployeeProblem(crId) {
  const id = typeof crId === "string" || typeof crId === "number" ? String(crId) : "";
  return id === TARGET_CR_EMPLOYEE_ID
    ? null
    : `the CentralReach employee is not ${TARGET_CR_EMPLOYEE_ID} (got ${/^\d{1,12}$/.test(id) ? id : "a value that is not an ID"}): stopped`;
}

export function portalProblem(details) {
  const portalId = String(details?.portalId ?? "");
  return portalId === SANDBOX_PORTAL ? null : `HubSpot token answers for portal ${portalId || "unknown"}, not sandbox ${SANDBOX_PORTAL}: stopped`;
}

// The CR ID of a request path /contacts/employee/<id>, or null.
export function pathEmployeeId(path) {
  return String(path ?? "").match(/^\/contacts\/employee\/(\d+)$/)?.[1] ?? null;
}

export function parseArgs(argv) {
  const args = { send: false, placeholder: "awaiting_start_date" };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === "--send") args.send = true;
    else if (argv[i] === "--placeholder") args.placeholder = argv[++i];
    else throw new Error(`Unknown argument ${JSON.stringify(argv[i])}`);
  }
  if (!Object.prototype.hasOwnProperty.call(PLACEHOLDER_CHOICES, args.placeholder)) {
    throw new Error(`--placeholder must be one of ${Object.keys(PLACEHOLDER_CHOICES).join(", ")}`);
  }
  return args;
}

// ---- Printing (no value leaves here unredacted) ----

const sameEmail = (a, b) => String(a ?? "").trim().toLowerCase() === String(b ?? "").trim().toLowerCase();

function ssnShape(value) {
  if (value === null || value === undefined || value === "") return "<blank>";
  if (typeof value !== "string") return `<${typeof value}>`;
  if (/^\d{9}$/.test(value)) return "<9 digits>";
  if (/^\d{3}-\d{2}-\d{4}$/.test(value)) return "<3-2-4 digits>";
  return `<other, ${value.length} chars>`;
}

export function displayValue(key, value) {
  if (/ssn/i.test(key)) return ssnShape(value);
  if (value === undefined) return "<undefined>";
  if (value === null) return "null";
  return redactedBodyText(typeof value === "string" ? JSON.stringify(value) : value, VALUE_MAX_CHARS);
}

// A thrown error as one line: its code, status and message with any token or email taken out.
function safeErrorText(error) {
  const status = error?.response?.status ?? error?.httpStatus ?? null;
  const message = String(error?.message ?? "error")
    .replace(/Bearer\s+\S+/gi, "Bearer <token>")
    .slice(0, 300);
  return `${error?.code ? `${error.code} ` : ""}${status ? `HTTP ${status} ` : ""}${redactedBodyText(message, 300)}`;
}

// ---- Settings and config (names only are ever printed) ----

function loadSettings() {
  let values;
  try {
    values = JSON.parse(readFileSync(new URL("../../local.settings.json", import.meta.url), "utf8"))?.Values || {};
  } catch {
    throw new Error("local.settings.json could not be read as JSON.");
  }
  const missing = SETTING_NAMES.filter((name) => !String(values[name] ?? "").trim());
  if (missing.length) throw new Error(`Missing in local.settings.json Values: ${missing.join(", ")}`);
  if (String(values.HUBSPOT_PORTAL_ID).trim() !== SANDBOX_PORTAL) {
    throw new Error(`HUBSPOT_PORTAL_ID in local.settings.json is not sandbox ${SANDBOX_PORTAL}: stopped`);
  }
  return values;
}

// The parts of getConfig() (src/lib/config.mjs) the mapper and the two clients read, for sandbox
// 52311591. getConfig() itself also wants Cosmos, Service Bus and gate settings this script never uses.
function replayConfig(values) {
  const portal = HUBSPOT_PORTALS[SANDBOX_PORTAL];
  if (portal.bcbaObjectTypeId !== BCBA_OBJECT_TYPE_ID) throw new Error("Sandbox BCBA object type is not 2-72890322: stopped");
  const trimmed = (name) => String(values[name]).trim();
  return {
    centralReach: {
      clientId: trimmed("CR_CLIENT_ID"),
      clientSecret: trimmed("CR_CLIENT_SECRET"),
      apiKey: trimmed("CR_API_KEY"),
      baseUrl: trimmed("CR_BASE_URL"),
      tokenUrl: trimmed("CR_TOKEN_URL")
    },
    hubspot: {
      privateAppToken: trimmed("HUBSPOT_PRIVATE_APP_TOKEN"),
      baseUrl: trimmed("HUBSPOT_BASE_URL"),
      hubspotPortalId: SANDBOX_PORTAL,
      bcbaObjectTypeId: portal.bcbaObjectTypeId,
      btRbtObjectTypeId: portal.btRbtObjectTypeId,
      employeeIdProperty: String(values.HUBSPOT_EMPLOYEE_ID_PROPERTY ?? "").trim() || "employee_id"
    },
    features: {
      bcbaInactiveSignalDeactivate: bcbaInactiveSignalDeactivate(values)
    }
  };
}

// ---- The request the worker would send (pure: no call) ----

export function buildReplayRequest({ record, crRead, careCoordinator, config, placeholderStatus }) {
  const contactId = TARGET_CR_EMPLOYEE_ID;
  const properties = record?.properties || {};
  const allowEmailFallback = placeholderStatus !== null;
  const mapped = buildEmployeePayload({ record, employeeType: BCBA, config, careCoordinator, allowEmailFallback });
  const validation = validateEmployeePayload(mapped.employeePayload, {
    linked: true,
    emailField: mapped.emailField || "email",
    dateOfBirthField: mapped.dateOfBirthField || "date_of_birth"
  });
  const crContact = crRead?.contact;
  heldEmployeeContact(crContact, contactId);
  const preserved = buildEmployeePayloadForContactId(mapped.employeePayload, crRead);
  let outbound = keepUnwrittenCoreFields(preserved.payload, {}, crContact, mapped.unreadableCoreFields || []);
  if (!preserved.crExternalSystemId) delete outbound.externalSystemId;
  const signalRule = {
    employeeType: BCBA,
    properties,
    bcbaInactiveSignalDeactivate: config.features.bcbaInactiveSignalDeactivate
  };
  const signalDeactivate = inactiveSignalDue({ ...signalRule, linkData: {}, contactId });
  const placeholderActive = placeholderIsActive({ status: placeholderStatus, ...signalRule });
  if (signalDeactivate) outbound = { ...outbound, isActive: false };
  else if (placeholderActive !== null) outbound = { ...outbound, isActive: placeholderActive };

  const sendsPut = !mappedKeysMatchRead(outbound, crContact);
  if (sendsPut) checkHeldSsnSendable("employee", crContact);
  const differingKeys = Object.keys(outbound).filter(
    (key) => outbound[key] !== undefined && !mappedKeysMatchRead({ [key]: outbound[key] }, crContact)
  );
  return {
    method: "PUT",
    path: `/contacts/employee/${contactId}`,
    body: updateBodyFromRead(outbound, crContact),
    mappedKeys: Object.keys(outbound).filter((key) => outbound[key] !== undefined),
    differingKeys,
    sendsPut,
    facts: {
      placeholderStatus,
      allowEmailFallback,
      emailField: mapped.emailField || "email",
      validationOk: validation.isValid,
      validationErrors: validation.errors || [],
      mappingWarnings: (mapped.warnings || []).map((item) => item?.code).filter(Boolean),
      unreadableValueProperties: mapped.unreadableValueProperties || [],
      inactiveSignalApplies: inactiveSignalApplies(signalRule),
      signalDeactivate,
      placeholderActive,
      crHoldsExternalSystemId: Boolean(preserved.crExternalSystemId),
      heldDateOfBirthUnusable: unusableHeldEmployeeDateOfBirth(mapped.employeePayload, crContact),
      sentPrimaryEmailEqualsHubSpotEmail: sameEmail(outbound.primaryEmail, properties.email),
      crPrimaryEmailEqualsHubSpotEmail: sameEmail(crContact?.primaryEmail, properties.email)
    }
  };
}

export function requestLines(request) {
  const lines = [`REQUEST ${request.method} ${request.path}`];
  for (const [key, value] of Object.entries(request.facts)) {
    lines.push(`  fact ${key}: ${Array.isArray(value) ? `[${value.join(", ")}]` : value}`);
  }
  lines.push(`  mapped keys (${request.mappedKeys.length}): ${request.mappedKeys.join(", ")}`);
  lines.push(`  keys that differ from the CentralReach read: ${request.differingKeys.join(", ") || "none"}`);
  lines.push(`  body (${Object.keys(request.body).length} keys; M = mapped, D = differs from the read):`);
  for (const [key, value] of Object.entries(request.body)) {
    const marks = `${request.mappedKeys.includes(key) ? "M" : "-"}${request.differingKeys.includes(key) ? "D" : "-"}`;
    lines.push(`    ${marks} ${key}: ${displayValue(key, value)}`);
  }
  return lines;
}

// ---- Calls ----

async function confirmSandboxPortal(config) {
  const response = await axios.get(`${config.hubspot.baseUrl.replace(/\/+$/, "")}/account-info/v3/details`, {
    headers: { Authorization: `Bearer ${config.hubspot.privateAppToken}` },
    timeout: 15000,
    validateStatus: () => true
  });
  if (response.status !== 200) throw new Error(`HubSpot account details answered HTTP ${response.status}: stopped`);
  const problem = portalProblem(response.data);
  if (problem) throw new Error(problem);
}

// One request, no retry: any HTTP answer is returned, not thrown.
async function crOnce(crClient, method, path, body) {
  const problem = targetEmployeeProblem(pathEmployeeId(path));
  if (problem) throw new Error(`Refused ${method} ${path}: ${problem}`);
  const token = await getCentralReachAccessToken();
  return crClient.request({
    url: path,
    method,
    data: body,
    headers: { Authorization: `Bearer ${token}` },
    validateStatus: () => true
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const placeholderStatus = PLACEHOLDER_CHOICES[args.placeholder];
  const config = replayConfig(loadSettings());
  console.log(`Mode: ${args.send ? "SEND (one PUT, no retry)" : "dry run (GETs only)"}; placeholder assumption: ${args.placeholder}.`);

  await confirmSandboxPortal(config);
  console.log(`HubSpot sandbox ${SANDBOX_PORTAL} confirmed.`);
  createHubSpotClient(config);
  const properties = [...new Set([...employeeRequestProperties(BCBA), config.hubspot.employeeIdProperty])];
  const record = await getBcbaRecordById(BCBA_RECORD_ID, config.hubspot.bcbaObjectTypeId, properties);
  if (String(record?.id ?? "") !== BCBA_RECORD_ID) throw new Error("HubSpot did not answer with BCBA 69159393830: stopped");
  const linkedId = String(record.properties?.[config.hubspot.employeeIdProperty] ?? "").trim();
  const targetProblem = targetEmployeeProblem(linkedId);
  if (targetProblem) throw new Error(`HubSpot ${config.hubspot.employeeIdProperty}: ${targetProblem}`);
  console.log(`HubSpot BCBA ${BCBA_RECORD_ID} read; ${config.hubspot.employeeIdProperty} = ${linkedId}; last_sync_status = ${record.properties?.last_sync_status ?? "<blank>"}.`);

  const careCoordinator = await readCareCoordinatorOwner({
    properties: record.properties,
    getOwner: getOwnerById,
    logger: (level, message) => console.log(`  owner read ${level}: ${message}`)
  });

  const crClient = createCentralReachClient(config);
  const crRead = await getEmployeeByContactId(TARGET_CR_EMPLOYEE_ID);
  console.log(`CentralReach employee ${TARGET_CR_EMPLOYEE_ID} read.`);

  const request = buildReplayRequest({ record, crRead, careCoordinator, config, placeholderStatus });
  for (const line of requestLines(request)) console.log(line);

  if (!request.sendsPut) {
    console.log("No PUT: CentralReach already holds every mapped value (mappedKeysMatchRead); the worker sends none either.");
    console.log("REPLAY RESULT: status none (no PUT needed)");
    return;
  }
  if (!args.send) {
    console.log("Dry run: nothing sent. Add --send to send this PUT once.");
    console.log("REPLAY RESULT: status none (dry run)");
    return;
  }

  let answer;
  try {
    answer = await crOnce(crClient, request.method, request.path, request.body);
  } catch (error) {
    console.log(`PUT got no answer (not retried; the outcome is unknown): ${safeErrorText(error)}`);
    console.log("REPLAY RESULT: status none (no answer)");
    process.exitCode = 1;
    return;
  }
  console.log(`ANSWER HTTP ${answer.status}`);
  console.log(`ANSWER BODY: ${redactedBodyText(answer.data, ANSWER_BODY_MAX_CHARS) || "<empty>"}`);

  try {
    const readBack = await crOnce(crClient, "GET", request.path);
    const held = readBack.data?.contact?.primaryEmail ?? readBack.data?.primaryEmail;
    console.log(readBack.status === 200
      ? `READ-BACK primaryEmail equals HubSpot email: ${sameEmail(held, record.properties?.email)}`
      : `READ-BACK GET answered HTTP ${readBack.status}`);
  } catch (error) {
    console.log(`READ-BACK GET failed: ${safeErrorText(error)}`);
  }
  console.log(`REPLAY RESULT: status ${answer.status}`);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.log(`STOPPED: ${safeErrorText(error)}`);
    console.log("REPLAY RESULT: status none (stopped before any PUT)");
    process.exitCode = 1;
  });
}
