import axios from "axios";
import {
  FAILURE_KINDS,
  LABEL_POST_WINDOW_SECONDS,
  classifyFailure,
  metadataWriteFailedError,
  retryAfterSeconds,
  withRetry
} from "./retry.mjs";
import { CR_CALL_KINDS } from "./syncRunSummary.mjs";
import { redactedBodyText, safeLog } from "./safeLog.mjs";
import { unreadableAnswerError } from "./unreadableAnswer.mjs";
import {
  CENTRAL_REACH_METADATA_FIELD_TYPES,
  CENTRAL_REACH_SENDABLE_LABEL_IDS
} from "../constants/centralReach.mjs";
import { HUBSPOT_EMPLOYEE_TYPES } from "../constants/hubspot.mjs";
import { EMPLOYEE_CREATE_TURNED_OFF, missingRequiredField } from "../constants/syncReasons.mjs";
import {
  CLIENT_CORE_FIELDS,
  clientCoreReadKey,
  clientPutKey,
  clientWritePlan,
  keepHeldClientCoreFields,
  mappedKeysMatchRead,
  unusableHeldClientCoreField,
  unsendableSsnKey,
  updateBodyFromRead
} from "./mappedState.mjs";

let centralReachHttpClient = null;
let centralReachConfig = null;
let tokenCache = {
  accessToken: null,
  expiresAtMs: 0
};
// 12/29 (Zeke): the forms made for the integration, exact names. The login email is on for all five.
// There is no New Jersey BCBA form; a New Jersey BCBA gets the New York
// one for now (to be clarified for production).
const EMPLOYEE_CONTACT_FORMS = Object.freeze({
  [HUBSPOT_EMPLOYEE_TYPES.BT_RBT]: Object.freeze({
    NY: "CentralReach Integration Behavior Technician NY",
    CO: "CentralReach Integration RBT CO",
    NJ: "CentralReach Integration RBT NJ"
  }),
  [HUBSPOT_EMPLOYEE_TYPES.BCBA]: Object.freeze({
    NY: "CentralReach Integration BCBA NY",
    CO: "CentralReach Integration BCBA CO",
    NJ: "CentralReach Integration BCBA NY"
  })
});

// 12/30, BCBA only: with several work states, the first of these that is ticked picks the form. Every
// ticked state still gets its label.
const BCBA_CONTACT_FORM_STATE_ORDER = ["NY", "CO", "NJ"];

// CONTRACT P.5 (d): the contact form of an employee create (rule 5.9, row 5.13).
//   getEmployeeContactForm(employeeType, workStates)
//   employeeType  "bt_rbt" or "bcba" (HUBSPOT_EMPLOYEE_TYPES)
//   workStates    the mapper's workStates (src/mappings/employees/buildEmployeePayload.mjs):
//                 upper-case two-letter state codes, for example ["CO", "NY"]; empty when
//                 HubSpot `location` is blank
// Returns the ContactForm name, or null for an unknown employee type, for a BCBA with none of the three
// work states, and for a BT/RBT without exactly one (12/29: "require a selection rather than choosing
// the first listed state"). Home state and the Contact's state are never read. The worker then holds the
// create.
// The worker passes workStates to createOrUpdateEmployee, which passes it here on a create. It is
// never part of the request body.
export function getEmployeeContactForm(employeeType, workStates = []) {
  const states = [
    ...new Set((Array.isArray(workStates) ? workStates : []).map((state) => String(state).trim().toUpperCase()))
  ];
  const forms = EMPLOYEE_CONTACT_FORMS[String(employeeType || "").trim()] || {};
  if (employeeType === HUBSPOT_EMPLOYEE_TYPES.BCBA) {
    return forms[BCBA_CONTACT_FORM_STATE_ORDER.find((state) => states.includes(state))] ?? null;
  }
  return states.length === 1 ? (forms[states[0]] ?? null) : null;
}

export function createCentralReachClient(config) {
  centralReachConfig = config;
  centralReachHttpClient = axios.create({
    baseURL: config.centralReach.baseUrl,
    headers: {
      "Content-Type": "application/json",
      "x-api-key": config.centralReach.apiKey
    },
    timeout: 15000
  });

  return centralReachHttpClient;
}

// A token request that fails is a credentials or sign-in problem, not a problem with the
// record. Whatever the status, it is retried and ends in the dead-letter alert (decision 6).
function asAuthFailure(error) {
  error.code = "CR_AUTH_FAILED";
  return error;
}

export async function getCentralReachAccessToken() {
  if (!centralReachConfig) {
    throw new Error("CentralReach client is not initialized");
  }

  if (
    tokenCache.accessToken &&
    Number.isFinite(tokenCache.expiresAtMs) &&
    tokenCache.expiresAtMs - Date.now() > 60000
  ) {
    return tokenCache.accessToken;
  }

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: centralReachConfig.centralReach.clientId,
    client_secret: centralReachConfig.centralReach.clientSecret,
    scope: "cr-api"
  });

  let response;
  try {
    response = await withRetry(
      () =>
        axios.post(centralReachConfig.centralReach.tokenUrl, body.toString(), {
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            Accept: "application/json"
          },
          timeout: 15000
        }),
      {
        maxAttempts: 3,
        baseDelayMs: 400,
        maxDelayMs: 5000
      }
    );
  } catch (error) {
    throw asAuthFailure(error);
  }

  const accessToken = response?.data?.access_token;
  if (!accessToken) {
    throw asAuthFailure(new Error("CentralReach token request failed: access_token missing"));
  }

  const expiresIn = Number(response?.data?.expires_in || 3600);
  tokenCache = {
    accessToken,
    expiresAtMs: Date.now() + expiresIn * 1000
  };

  return accessToken;
}

// A CentralReach contact ID is digits only and greater than 0. Anything else is not read as an
// ID: it would end up in a request path or in HubSpot.
function readContactIdValue(value) {
  const text = typeof value === "number" || typeof value === "string" ? String(value) : "";
  return /^\d+$/.test(text) && Number(text) > 0 ? text : null;
}

// A create answers { contact: { contactId }, result, failed }. Only contact.contactId, then a
// top-level contactId, is read as the new CR ID. An answer that says failed, or names no readable
// ID, gives null: the caller treats the create as an unknown outcome.
function readCreatedContactId(data) {
  if (data?.failed === true) {
    return null;
  }
  return readContactIdValue(data?.contact?.contactId) ?? readContactIdValue(data?.contactId);
}

function readLookupContactId(data) {
  return readContactIdValue(data?.contact?.contactId);
}

// A 404 means "nobody holds this External System ID" only when CentralReach itself answered:
// a JSON body or no body. A 404 with an HTML or plain-text body comes from something in between
// (a gateway, a wrong path) and is not proof that the record is absent.
function lookupAnsweredNotFound(error) {
  if (error?.response?.status !== 404) {
    return false;
  }
  const body = error.response.data;
  if (body === null || body === undefined || typeof body === "object") {
    return true;
  }
  if (typeof body !== "string") {
    return false;
  }
  if (body.trim() === "") {
    return true;
  }
  try {
    const parsed = JSON.parse(body);
    return parsed !== null && typeof parsed === "object";
  } catch {
    return false;
  }
}

async function findByExternalSystemId(kind, id, options = {}) {
  const normalized = String(id ?? "").trim();
  if (!normalized) {
    const missing = new Error(`CentralReach ${kind} lookup needs an External System ID`);
    missing.code = "CR_EXTERNAL_ID_REQUIRED";
    throw missing;
  }
  let response;
  try {
    response = await crSend(
      `/contacts/${kind}/byExternalSystemId?ExternalSystemId=${encodeURIComponent(normalized)}`,
      { method: "GET", kind: "lookup", onCall: options?.onCall }
    );
  } catch (error) {
    if (lookupAnsweredNotFound(error)) {
      return { found: false, crContactId: null };
    }
    // Not 200 and not a clear 404: the answer is unclear. Retry later, whatever the status was.
    error.code = "CR_LOOKUP_UNKNOWN";
    throw error;
  }
  const crContactId = readLookupContactId(response?.data);
  if (!crContactId) {
    throw lookupWithoutContactId(kind, response);
  }
  return { found: true, crContactId };
}

// A 200 with no contact ID, or with one that is not digits greater than 0, cannot be read as
// found or as not found. It is a permanent error, never a create (BUILD-PLAN Stage 2, decision 4).
export function lookupWithoutContactId(kind, response) {
  return unreadableAnswerError({
    code: "CR_LOOKUP_UNREADABLE",
    call: `GET /contacts/${kind}/byExternalSystemId`,
    status: response?.status,
    expected: `the ${kind} under contact, with a contactId of digits greater than 0`,
    expectedFields: ["contact", "contact.contactId"],
    reasonField: "contact.contactId",
    answer: response?.data
  });
}

// SG-1: marks an error thrown before any CentralReach write was sent (createOrUpdateClient).
function markCrWriteNotSent(error) {
  if (error && typeof error === "object") {
    error.crWriteNotSent = true;
  }
  return error;
}

export function findEmployeeByExternalSystemId(id, options) {
  return findByExternalSystemId("employee", id, options);
}

export function findClientByExternalSystemId(id, options) {
  return findByExternalSystemId("client", id, options);
}

function readCrExternalSystemId(data) {
  const candidates = [
    data?.externalSystemId,
    data?.ExternalSystemId,
    data?.employee?.externalSystemId,
    data?.employee?.ExternalSystemId,
    data?.contact?.externalSystemId,
    data?.contact?.ExternalSystemId,
    data?.result?.externalSystemId,
    data?.result?.ExternalSystemId
  ];

  for (const candidate of candidates) {
    if (candidate !== null && candidate !== undefined && String(candidate).trim() !== "") {
      return String(candidate);
    }
  }

  return null;
}

// A create is sent once. A timeout or 5xx leaves the outcome unknown: Central Reach may have
// created the record. The next run finds it through the external-id lookup instead of posting again.
function markCreateOutcome(error) {
  const status = error?.response?.status;
  if (!status || status >= 500) {
    error.code = "CR_CREATE_OUTCOME_UNKNOWN";
  }
  return error;
}

// CentralReach answered the create with 200, but the answer says failed or names no readable
// contact ID. The record may exist, so this is an unknown outcome too, not a plain error and not
// a success: the next run looks the record up before it creates anything.
function createWithoutContactId(entity) {
  const error = new Error(`CentralReach ${entity} create returned no readable contactId`);
  error.code = "CR_CREATE_OUTCOME_UNKNOWN";
  return error;
}

async function crRequest(path, options) {
  const response = await crSend(path, options);
  return response?.data || null;
}

// Call observer (row 3.20). Every exported function that sends requests takes an optional
// `onCall` in its options: a function called as onCall({ kind, status }) once per HTTP request
// actually sent, in the order sent, including the in-process retries of withRetry. `status` is the
// HTTP status of the answer, success or failure, and null when there was no answer (a timeout, the
// network). It gets no URL, body or header. `kind` is one of CR_CALL_KINDS (src/lib/syncRunSummary.mjs):
//   lookup     GET by External System ID (client or employee), GET employee by contact ID, and
//              GET /contacts/client/{id} (the client read before an update, item B21)
//   create     POST /contacts/client and POST /contacts/employee
//   update     PUT /contacts/client/{id} and PUT /contacts/employee/{id}
//   convert    PUT /contacts/generics/{id}/convert-to-employee
//   metadata   PUT of a metadata field (a null value clears it), including the second route after a 404
//   labelRead  GET /contacts/{id}/labels (the read, the read-backs) and GET /contacts/labels
//   labelPost  POST /contacts/{id}/labels
// The token request is not listed. With no `onCall` nothing changes. An observer that throws is
// ignored: a log aid must not change what the run does.
function observedRequest(send, kind, onCall) {
  if (!CR_CALL_KINDS.includes(kind)) {
    throw new Error("CentralReach call observer: the call has no kind");
  }
  const report = (status) => {
    try {
      onCall({ kind, status: Number.isInteger(status) ? status : null });
    } catch {
      // See above.
    }
  };
  return async () => {
    try {
      const response = await send();
      report(response?.status);
      return response;
    } catch (error) {
      report(error?.response?.status);
      throw error;
    }
  };
}

// INA-B4 (Zeke 12/19): CentralReach's answer to a refused request, which the HubSpot status text
// ("CentralReach rejected the request (400).") does not carry. One `warn` line per HTTP answer
// that is not 2xx, for every call that goes through crSend (lookups, creates, updates, metadata,
// labels), retries included, so it pairs one to one with the run summary's crCalls entry of the
// same kind and status (same invocation, operation_Id in App Insights). It is its own line: the
// summary line holds names, codes and counts only (BR15, BR21).
// Meta: kind (a CR_CALL_KINDS value, as in crCalls), method, path (the request path without its
// query string), status, responseBody (redactedBodyText: emails and phone-like values redacted,
// cut at about 2 KB). Never a header, a token or the request body. A request with no answer (a
// timeout, the network) logs nothing here. Nothing about the call changes: the error is thrown on
// as it was.
export const CR_ERROR_RESPONSE_MESSAGE = "CentralReach error response.";

export function crErrorResponseMeta(error, { method, path, kind }) {
  const status = error?.response?.status;
  if (!Number.isInteger(status)) {
    return null;
  }
  return {
    kind: kind ?? null,
    method: String(method || "GET").toUpperCase(),
    path: String(path ?? "").split("?")[0],
    status,
    responseBody: redactedBodyText(error.response.data)
  };
}

function logCrErrorResponse(error, request) {
  try {
    const meta = crErrorResponseMeta(error, request);
    if (meta) {
      safeLog("warn", CR_ERROR_RESPONSE_MESSAGE, meta);
    }
  } catch {
    // A log aid must not change what the run does.
  }
}

// The contact form is only ever sent, never read back: no CentralReach GET answers it. One `info`
// line per create or convert request that got an answer, accepted or refused, is the proof of the
// form we sent. IDs, the form name and the HTTP status only.
export const CONTACT_FORM_SENT_MESSAGE = "CentralReach contact form sent.";

function logContactFormSent(path, body, kind, response) {
  try {
    if (body?.ContactForm && Number.isInteger(response?.status)) {
      safeLog("info", CONTACT_FORM_SENT_MESSAGE, {
        kind,
        contactForm: body.ContactForm,
        externalSystemId: body.externalSystemId ?? body.ExternalSystemId ?? null,
        // A convert names the person in its path, a create in its answer.
        crContactId: path.match(/^\/contacts\/generics\/(\d+)\//)?.[1] ?? readCreatedContactId(response.data),
        status: response.status
      });
    }
  } catch {
    // A log aid must not change what the run does.
  }
}

// The full response, for readers that need the HTTP status as well as the body. `headers` and
// `params` are extra request headers and query values; only the contact label read uses them.
async function crSend(
  path,
  { method = "GET", body, suppressRetry = false, kind, onCall, headers = {}, params } = {}
) {
  if (!centralReachHttpClient || !centralReachConfig) {
    throw new Error("CentralReach client is not initialized");
  }

  const token = await getCentralReachAccessToken();
  const send = async () => {
    try {
      const response = await centralReachHttpClient.request({
        url: path,
        method,
        data: body,
        params,
        headers: {
          ...headers,
          Authorization: `Bearer ${token}`,
          "x-api-key": centralReachConfig.centralReach.apiKey
        }
      });
      logContactFormSent(path, body, kind, response);
      return response;
    } catch (error) {
      logCrErrorResponse(error, { method, path, kind });
      logContactFormSent(path, body, kind, error?.response);
      throw error;
    }
  };
  const request = typeof onCall === "function" ? observedRequest(send, kind, onCall) : send;

  return suppressRetry ? request() : withRetry(request, {
    maxAttempts: 3,
    baseDelayMs: 400,
    maxDelayMs: 5000
  });
}

// CONTRACT P.5 (f): createOrUpdateClient keeps its signature while row 3.14 changes what it does.
//   createOrUpdateClient({ payload, existingContactId, externalSystemIdHeld })
//   payload               the mapped client payload (buildClientPayload.mjs), without the
//                         dateOfBirthStatus note. It holds ExternalSystemId (the Case record ID)
//                         and ContactForm. The payload passed in is not changed.
//   existingContactId     the CR ID the worker knows, or null / blank when the Case is not
//                         linked. It is trimmed once; a value of only spaces is "not linked".
//   externalSystemIdHeld  optional. Exactly true when the worker's linked-Case lookup found this
//                         client, by this Case's record ID, under the same CR ID as
//                         existingContactId: CentralReach is then known to hold
//                         payload.ExternalSystemId. Anything else counts as not known.
// Returns { operation: "create" | "update", crContactId }. Throws when the outcome is not clear:
// CR_CREATE_OUTCOME_UNKNOWN for a create whose answer never arrived, said failed, or named no
// readable contact ID; CR_LOOKUP_UNKNOWN or CR_LOOKUP_UNREADABLE for the lookup;
// CR_EXTERNAL_ID_REQUIRED (permanent) when there is no CR ID and payload.ExternalSystemId is
// blank, so no lookup and no create can be made. It never creates after an unclear lookup.
// Row 3.14 (rule 5.5): with no CR ID it looks the client up by payload.ExternalSystemId with the
// read-only GET. 404: one POST with the whole payload. Found: one PUT by the CR ID found. With a
// CR ID: one PUT by that ID and no lookup by External System ID; the worker compares the IDs of a
// linked Case before it calls. Every PUT follows the client read of item B21 (below). There is
// no client-create switch (decision 18): the record gate is the only control.
// What an update PUT carries (BR22, review fix L-R2; BR16, 2026-11-24):
//   ContactForm       never.
//   Every read key    (updateBodyFromRead) the client PUT blanks a text key it leaves out (live
//                     check 2026-11-24), so the body is the client read below, key for key with
//                     a capital first letter, and the mapped keys laid over it. When no mapped key
//                     differs from the read (mappedKeysMatchRead) no PUT is sent at all; the
//                     answer is the same { operation: "update", crContactId }.
//   ssn               (the SSN guard, checkHeldSsnSendable) only blank or a full 9-digit SSN
//                     is sent back; anything else is CR_CLIENT_READ_FAILED (permanent,
//                     reason field contact.ssn) and no PUT is sent. Not checked when no PUT is.
//   ExternalSystemId  the payload's value only when CentralReach is known to hold that same
//                     value: the lookup inside this call found the client (its own earlier
//                     create), or externalSystemIdHeld is true. Otherwise the value the client
//                     read holds is sent back as read, and when the read holds none (the key is
//                     absent) the key is left out. A blank value is never sent.
//   Core fields       (item B21, BR16, row 3.13) all 11 of CLIENT_CORE_FIELDS: before the PUT
//                     the client is read (GET /contacts/client/{id}, kind lookup) and a core
//                     field that is blank in the payload carries the value that read holds
//                     (keepHeldClientCoreFields), so an update never clears one. A read that
//                     cannot be used is CR_CLIENT_READ_FAILED (permanent) and no PUT is sent.
//                     This covers every update: the linked Case, the pending-create Case whose
//                     lookup found its client, and the lookup inside this call. A create sends
//                     the payload as it is and makes no client read.
// SG-1 (BR16, rule 5.8): any error from the lookup, the client read or the SSN guard, so before
// any write was sent, carries crWriteNotSent = true, whatever its code (a 5xx, a timeout, a
// token failure). The worker then puts its in-progress mark back. An error from the create POST
// or the core PUT never carries it: once a write is attempted it may have reached CentralReach.
export async function createOrUpdateClient(payloadOrOptions) {
  const isOptionsObject =
    payloadOrOptions &&
    typeof payloadOrOptions === "object" &&
    Object.prototype.hasOwnProperty.call(payloadOrOptions, "payload");

  const payload = isOptionsObject ? payloadOrOptions.payload : payloadOrOptions;
  const onCall = isOptionsObject ? payloadOrOptions.onCall : undefined;
  // Trimmed once, and this one value decides both the lookup and the write plan.
  const existingContactId = isOptionsObject
    ? String(payloadOrOptions.existingContactId ?? "").trim() || null
    : null;

  if (!payload || typeof payload !== "object") {
    throw new Error("CentralReach client payload must be an object");
  }

  // Everything before the first write: the lookup, the client read and the SSN guard.
  let plan;
  let putBody = null;
  let updated = null;
  try {
    let lookedUpContactId = null;
    if (!existingContactId) {
      const lookedUp = await findClientByExternalSystemId(payload.ExternalSystemId, { onCall });
      if (lookedUp.found) {
        lookedUpContactId = lookedUp.crContactId;
        // 12/29: a client found here was not created by this run, so it is only named.
        if (isOptionsObject && payloadOrOptions.linkOnlyIfFound === true && lookedUpContactId) {
          return { operation: "found", crContactId: lookedUpContactId };
        }
      }
    }

    plan = clientWritePlan({ existingContactId, lookedUpContactId });
    if (plan.operation === "update") {
      const externalSystemIdHeld =
        Boolean(lookedUpContactId) ||
        (isOptionsObject && payloadOrOptions.externalSystemIdHeld === true);
      const updatePayload = { ...payload };
      delete updatePayload.ContactForm;
      if (!externalSystemIdHeld || String(updatePayload.ExternalSystemId ?? "").trim() === "") {
        delete updatePayload.ExternalSystemId;
      }
      // Item B21: every update path ends here, so no client PUT is sent without this read.
      const heldClient = await getClientByContactId(plan.crContactId, {
        onCall,
        payload: updatePayload
      });
      // 12/29: the client PUT takes PrimaryEmail but never changes it (OpenAPI spec: "PrimaryEmail
      // is not updated by this endpoint"; seen on three test Cases 12/19), and no other call does.
      // The same rule as the employee PUT (INA-B4): CentralReach's own email goes back, and the
      // worker warns when HubSpot's differs, so staff change it by hand.
      const heldEmail = String(heldClient?.primaryEmail ?? "");
      const primaryEmailDiffers =
        String(updatePayload.PrimaryEmail ?? "").trim() !== "" &&
        !sameEmail(updatePayload.PrimaryEmail, heldEmail);
      if (primaryEmailDiffers) {
        updatePayload.PrimaryEmail = heldClient.primaryEmail;
      }
      updated = {
        operation: "update",
        crContactId: plan.crContactId,
        ...(primaryEmailDiffers ? { primaryEmailDiffers } : {})
      };
      const mappedBody = keepHeldClientCoreFields(updatePayload, heldClient);
      // BR16 (2026-11-24): no PUT when CentralReach already holds every mapped value; otherwise
      // the whole read goes back with the mapped keys laid over it (updateBodyFromRead).
      if (mappedKeysMatchRead(mappedBody, heldClient, clientCoreReadKey)) {
        return updated;
      }
      checkHeldSsnSendable("client", heldClient);
      putBody = updateBodyFromRead(mappedBody, heldClient, clientPutKey);
    }
  } catch (error) {
    throw markCrWriteNotSent(error);
  }

  if (plan.operation === "update") {
    await crRequest(`/contacts/client/${plan.crContactId}`, {
      method: "PUT",
      body: putBody,
      kind: "update",
      onCall
    });
    return updated;
  }

  let created;
  try {
    created = await crRequest("/contacts/client", {
      method: "POST",
      body: payload,
      suppressRetry: true,
      kind: "create",
      onCall
    });
  } catch (error) {
    throw markCreateOutcome(error);
  }

  const crContactId = readCreatedContactId(created);
  if (!crContactId) {
    throw createWithoutContactId("client");
  }

  return {
    operation: "create",
    crContactId
  };
}

function readEmployeeContactId(data) {
  const candidates = [
    data?.contact?.contactId,
    data?.contactId,
    data?.employee?.contactId,
    data?.result?.contactId
  ];
  for (const candidate of candidates) {
    if (candidate !== null && candidate !== undefined && String(candidate).trim() !== "") {
      return String(candidate).trim();
    }
  }
  return null;
}

// Item B21: the client read before an update. Returns `contact` of the answer. A failed read is
// no update (CR_CLIENT_READ_FAILED, permanent, logged by field names and types only): an answer
// that does not show this client (no contactId, or another one), that lacks any of the 11 core
// keys, or that holds a value the update would send back but cannot (options.payload is the
// update body: for each core field blank there, the held value must be text or null and a filled
// dateOfBirth must start with YYYY-MM-DD; with no payload every core field counts as blank).
// A missing key is never read as "CentralReach holds nothing": a field left out of the PUT may
// be cleared (O-35). The exception is CLIENT_KEYS_LEFT_OUT_WHEN_BLANK.
export async function getClientByContactId(contactId, options = {}) {
  const normalizedId = String(contactId || "").trim();
  if (!normalizedId) {
    throw new Error("CentralReach client contactId is required");
  }

  const response = await crSend(`/contacts/client/${normalizedId}`, {
    method: "GET",
    kind: "lookup",
    onCall: options?.onCall
  });
  const answer = response?.data ?? null;
  const contact = withLeftOutKeysBlank(answer?.contact);
  const failedField = unreadableClientField(contact, normalizedId, options?.payload);
  if (failedField) {
    throw unreadableAnswerError({
      code: "CR_CLIENT_READ_FAILED",
      call: "GET /contacts/client/{id}",
      status: response?.status,
      expected: "the requested client under contact, with its contactId and the 11 core fields",
      expectedFields: [
        "contact",
        "contact.contactId",
        ...CLIENT_CORE_FIELDS.map((field) => `contact.${clientCoreReadKey(field)}`)
      ],
      reasonField: failedField,
      answer
    });
  }
  return contact;
}

// CentralReach leaves these keys out of the answer when the client has no value for them (seen
// 2026-12-30: a client created with no apartment has no addressLine2 key, and other saved client
// reads lack the rest). They read as blank. contactId and primaryEmail were in every answer, so
// an answer without them still means a failed read.
const CLIENT_KEYS_LEFT_OUT_WHEN_BLANK = Object.freeze([
  "gender",
  "dateOfBirth",
  "phoneCell",
  "addressLine1",
  "addressLine2",
  "city",
  "stateProvince",
  "zipPostalCode",
  "guardianFirstName",
  "guardianLastName"
]);

function withLeftOutKeysBlank(contact) {
  if (!contact || typeof contact !== "object" || Array.isArray(contact)) {
    return contact;
  }
  const blanks = CLIENT_KEYS_LEFT_OUT_WHEN_BLANK.map((key) => [key, ""]);
  return { ...Object.fromEntries(blanks), ...contact };
}

// The first field that makes the client read unusable, or null when it can be used.
function unreadableClientField(contact, requestedId, payload) {
  if (!contact || typeof contact !== "object" || Array.isArray(contact)) {
    return "contact";
  }
  if (readContactIdValue(contact.contactId) !== requestedId) {
    return "contact.contactId";
  }
  for (const field of CLIENT_CORE_FIELDS) {
    if (!Object.prototype.hasOwnProperty.call(contact, clientCoreReadKey(field))) {
      return `contact.${clientCoreReadKey(field)}`;
    }
  }
  const unusableKey = unusableHeldClientCoreField(payload, contact);
  return unusableKey ? `contact.${unusableKey}` : null;
}

export async function getEmployeeByContactId(contactId, options = {}) {
  const normalizedId = String(contactId || "").trim();
  if (!normalizedId) {
    throw new Error("CentralReach employee contactId is required");
  }

  const response = await crSend(`/contacts/employee/${normalizedId}`, {
    method: "GET",
    kind: "lookup",
    onCall: options?.onCall
  });
  const employee = response?.data || null;
  // Rule 5.8: an answer that does not show this employee is a failed read. It is never read as
  // "CentralReach holds no External System ID and no email".
  const answeredId = readEmployeeContactId(employee);
  const unreadable = !answeredId && !readCrPrimaryEmail(employee);
  if (unreadable || (answeredId && answeredId !== normalizedId)) {
    throw unreadableAnswerError({
      code: "CR_EMPLOYEE_READ_FAILED",
      call: "GET /contacts/employee/{id}",
      status: response?.status,
      expected: "the requested employee under contact, with its contactId or primaryEmail",
      expectedFields: ["contact", "contact.contactId", "contact.primaryEmail"],
      reasonField: "contact.contactId",
      answer: employee
    });
  }
  return employee;
}

function readCrPrimaryEmail(data) {
  const held = readCrPrimaryEmailAsHeld(data);
  return held === null ? null : held.trim();
}

// The primary email exactly as the read holds it (not trimmed), so an update sends back the very
// value CentralReach compares against.
function readCrPrimaryEmailAsHeld(data) {
  const candidates = [
    data?.primaryEmail,
    data?.PrimaryEmail,
    data?.contact?.primaryEmail,
    data?.contact?.PrimaryEmail,
    data?.employee?.primaryEmail,
    data?.employee?.PrimaryEmail,
    data?.result?.primaryEmail,
    data?.result?.PrimaryEmail
  ];
  for (const candidate of candidates) {
    if (candidate !== null && candidate !== undefined && String(candidate).trim() !== "") {
      return String(candidate);
    }
  }
  return null;
}

// Zeke 12/19 (INA-B4): the message of the one warning line logged when HubSpot's primary email
// differs from the one CentralReach holds. Kind, HubSpot record ID and CR contact ID only, never
// an address.
export const PRIMARY_EMAIL_DIFFERS_WARNING = Object.freeze({
  message:
    "CentralReach primary email differs from HubSpot; change it by hand in CentralReach (the API cannot change it)",
  code: "CR_PRIMARY_EMAIL_DIFFERS"
});

// Two emails are the same email when they differ only in case or surrounding spaces (the rule of
// mappedKeysMatchRead, Zeke 12/14).
function sameEmail(left, right) {
  return String(left ?? "").trim().toLowerCase() === String(right ?? "").trim().toLowerCase();
}

export function buildEmployeePayloadForContactId(payload, existingEmployee = {}) {
  const nextPayload = payload && typeof payload === "object" ? { ...payload } : {};
  const existingExternalSystemId = readCrExternalSystemId(existingEmployee);
  const existingPrimaryEmail = readCrPrimaryEmail(existingEmployee);

  // An update never sets or changes an External System ID (12/04 Zeke, D-2026-12-04-27; Central
  // Reach also rejects a changed one, 400, tested 2026-11-16). The stored id is sent back as it
  // is; when CentralReach holds none, the key is left out (updateBodyFromRead never carries a
  // blank one), so nothing is set.
  const keepExistingExternalSystemId = Boolean(existingExternalSystemId);
  if (keepExistingExternalSystemId) {
    nextPayload.externalSystemId = existingExternalSystemId;
  } else {
    delete nextPayload.externalSystemId;
  }
  // Zeke 12/19 (INA-B4; replaces row 1.10's "a filled HubSpot email is sent" of 2026-11-21): the
  // employee PUT requires PrimaryEmail to equal the email on file (400 "The ExternalSystemId or
  // PrimaryEmail is invalid and does not match the current value.", OpenAPI spec and a replay on
  // test employee 5429328), and no endpoint changes it. So every update sends back the email this
  // read holds, exactly as held, like the External System ID above. "On every update, send the
  // email CentralReach already has. Every other field syncs as usual." A blank HubSpot email also
  // sends it back, so the row 3.13 clear never applies to this field. When the read holds no email
  // the payload's value is left as it is (CentralReach requires one at create, so this should not
  // happen). primaryEmailDiffers: HubSpot's filled email is not the one CentralReach holds; the
  // worker logs PRIMARY_EMAIL_DIFFERS_WARNING so staff change it by hand in CentralReach.
  const hubspotPrimaryEmail = String(nextPayload.primaryEmail ?? "").trim();
  const keepExistingPrimaryEmail = Boolean(existingPrimaryEmail);
  const heldPrimaryEmail = readCrPrimaryEmailAsHeld(existingEmployee);
  if (keepExistingPrimaryEmail) {
    nextPayload.primaryEmail = heldPrimaryEmail;
  }
  const primaryEmailDiffers =
    keepExistingPrimaryEmail &&
    hubspotPrimaryEmail !== "" &&
    !sameEmail(hubspotPrimaryEmail, existingPrimaryEmail);

  return {
    payload: nextPayload,
    preservedExternalSystemId: keepExistingExternalSystemId,
    preservedPrimaryEmail: keepExistingPrimaryEmail,
    primaryEmailDiffers,
    crExternalSystemId: existingExternalSystemId
  };
}

// BR16, row 3.13 (live check 2026-11-24): the employee PUT blanks a text key it leaves out, so
// an update is built from the read of the same run (heldContact: `contact` of
// GET /contacts/employee/{id}). That read must be a plain object whose contactId is this
// employee; anything else is CR_EMPLOYEE_READ_FAILED (permanent) and no PUT is sent. When no
// mapped key differs from the read, no PUT is sent (the same answer, no `update` call);
// otherwise the read's SSN must pass the SSN guard (checkHeldSsnSendable) and the body is the
// whole read with the mapped keys laid over it (updateBodyFromRead). The employee worker runs
// both checks itself before it marks the record in progress (review finding 7); they stay here
// so that a direct call is just as safe.
export function heldEmployeeContact(heldContact, contactId) {
  const usable =
    heldContact &&
    typeof heldContact === "object" &&
    !Array.isArray(heldContact) &&
    readContactIdValue(heldContact.contactId) === String(contactId ?? "").trim();
  if (!usable) {
    throw unreadableAnswerError({
      code: "CR_EMPLOYEE_READ_FAILED",
      call: "GET /contacts/employee/{id}",
      status: null,
      expected: "the requested employee under contact, with its contactId",
      expectedFields: ["contact", "contact.contactId"],
      reasonField: "contact.contactId",
      answer: { contact: heldContact }
    });
  }
  return heldContact;
}

// The SSN guard (BR16, row 3.13; unsendableSsnKey in mappedState.mjs), run only when a core PUT
// is about to be sent. A read SSN the PUT may not send back is a failed read of the same kind as
// the other values a read cannot supply (CR_EMPLOYEE_READ_FAILED / CR_CLIENT_READ_FAILED:
// permanent, no retry, HubSpot `error`), so the run summary and the log queries see the codes
// they already know. The reason sentence names the field (contact.ssn); the logged shape holds
// field names and types only. The value is never logged, hashed, saved or put in the error.
export function checkHeldSsnSendable(entity, heldContact) {
  const ssnKey = unsendableSsnKey(heldContact);
  if (!ssnKey) {
    return;
  }
  throw unreadableAnswerError({
    code: entity === "client" ? "CR_CLIENT_READ_FAILED" : "CR_EMPLOYEE_READ_FAILED",
    call: `GET /contacts/${entity}/{id}`,
    status: null,
    expected: `the ${entity}'s ssn under contact, blank or a full 9 digits (dashes 3-2-4 allowed)`,
    expectedFields: ["contact", `contact.${ssnKey}`],
    reasonField: `contact.${ssnKey}`,
    answer: { contact: heldContact }
  });
}

async function updateEmployeeByContactId(contactId, payload, heldContact, onCall) {
  const normalizedId = String(contactId || "").trim();
  if (!normalizedId) {
    throw new Error("CentralReach employee contactId is required");
  }
  const held = heldEmployeeContact(heldContact, normalizedId);
  if (mappedKeysMatchRead(payload, held)) {
    return { operation: "update", crContactId: normalizedId };
  }
  checkHeldSsnSendable("employee", held);

  await crRequest(`/contacts/employee/${normalizedId}`, {
    method: "PUT",
    body: updateBodyFromRead(payload, held),
    kind: "update",
    onCall
  });

  return {
    operation: "update",
    crContactId: normalizedId
  };
}

// Changes a generic contact back to an employee with an Employee contact form, which also sends the
// setup email. The person stays Inactive (live test 12/24, with the form "BCBA CO"). Sent once: after a
// timeout or a 5xx it may have worked, so the next run reads the person before anything is sent again.
export async function convertGenericToEmployee(contactId, contactForm, { onCall } = {}) {
  await crRequest(`/contacts/generics/${contactId}/convert-to-employee`, {
    method: "PUT",
    body: { ContactForm: contactForm },
    suppressRetry: true,
    kind: "convert",
    onCall
  });
}

// Permanent (src/lib/retry.mjs): retrying cannot fill the date. The reason names the field only.
const EMPLOYEE_DATE_OF_BIRTH_PROPERTY = "dob";

function employeeDateOfBirthRequiredError() {
  const error = new Error("CentralReach employee create needs a date of birth");
  error.code = "CR_EMPLOYEE_DOB_REQUIRED";
  error.syncReason = missingRequiredField(EMPLOYEE_DATE_OF_BIRTH_PROPERTY);
  return error;
}

async function createEmployee(payload, workStates, onCall, placeholderDateOfBirth) {
  const createPayload = { ...payload };
  const contactForm = getEmployeeContactForm(payload?.employeeType, workStates);
  delete createPayload.employeeId;
  delete createPayload.contactId;
  delete createPayload.employeeType;
  if (contactForm) {
    createPayload.ContactForm = contactForm;
  }
  // 12/04 (Danny: no placeholder; Zeke: "Assume moving forward, any employees in HubSpot that are
  // not in CentralReach will have a date of birth value."): the create sends the real date only.
  // A blank one is an explicit error before the POST. Blank -> error is the team's proposal on
  // Zeke's assumption, not his words. The worker's validator stops it earlier
  // (validateEmployeePayload); this guard keeps a direct call just as safe.
  // owner 12/30 ("No, use a placeholder date"): with EMPLOYEE_PLACEHOLDER_DATE_OF_BIRTH set, a create
  // with no readable date sends that one. Only here: no update can ever carry the placeholder.
  if (String(createPayload.dateOfBirth ?? "").trim() === "" && placeholderDateOfBirth) {
    createPayload.dateOfBirth = placeholderDateOfBirth;
  }
  if (String(createPayload.dateOfBirth ?? "").trim() === "") {
    throw employeeDateOfBirthRequiredError();
  }

  let response;
  try {
    response = await crRequest("/contacts/employee", {
      method: "POST",
      body: createPayload,
      suppressRetry: true,
      kind: "create",
      onCall
    });
  } catch (error) {
    throw markCreateOutcome(error);
  }
  const crContactId = readCreatedContactId(response);
  if (!crContactId) {
    throw createWithoutContactId("employee");
  }

  return {
    operation: "create",
    crContactId
  };
}

// The reason is written to HubSpot last_sync_error, so it carries only the status, error codes and
// field names. Central Reach's free-text message can repeat submitted values and is left out.
export function extractCreateErrorReason(error) {
  const status = error?.response?.status;
  const data = error?.response?.data || {};
  const items = [
    ...(Array.isArray(data?.responseStatus?.errors) ? data.responseStatus.errors : []),
    ...(Array.isArray(data?.errors) ? data.errors : [])
  ];
  const safeToken = (value) =>
    typeof value === "string" && /^[A-Za-z0-9_.\- ]{1,60}$/.test(value.trim()) ? value.trim() : null;
  const unique = (values) => Array.from(new Set(values.filter(Boolean)));

  const fields = unique(items.map((item) => safeToken(item?.fieldName)));
  const codes = unique([
    safeToken(data?.responseStatus?.errorCode),
    ...items.map((item) => safeToken(item?.errorCode))
  ]);

  const parts = [`CentralReach rejected the employee create (${status || "no status"}).`];
  if (fields.length) {
    parts.push(`Fields: ${fields.join(", ")}.`);
  }
  if (codes.length) {
    parts.push(`Codes: ${codes.join(", ")}.`);
  }
  return parts.join(" ").slice(0, 500);
}

function mergeUniqueNumericIds(values) {
  return Array.from(
    new Set(
      (Array.isArray(values) ? values : [])
        .map((value) => Number(value))
        .filter((value) => Number.isFinite(value))
    )
  );
}

function metadataValueKey(fieldId) {
  return CENTRAL_REACH_METADATA_FIELD_TYPES[Number(fieldId)] === "TextArea"
    ? "textAreaValue"
    : "inputValue";
}

function metadataPutBody(fieldId, value) {
  return { [metadataValueKey(fieldId)]: String(value).trim() };
}

function readLabelIds(data) {
  const list = Array.isArray(data)
    ? data
    : Array.isArray(data?.labels)
      ? data.labels
      : Array.isArray(data?.labelIds)
        ? data.labelIds
        : Array.isArray(data?.results)
          ? data.results
          : null;
  if (!list) {
    return null;
  }
  // Only labelId, or a plain number, is read as a label ID. The answer shape is not confirmed
  // yet, and a wrong guess would post the wrong labels.
  const ids = [];
  for (const item of list) {
    const raw = item && typeof item === "object" ? item.labelId : item;
    const id = typeof raw === "number" || typeof raw === "string" ? Number(raw) : NaN;
    if (!Number.isInteger(id) || id <= 0 || String(raw).trim() === "") {
      return null;
    }
    ids.push(id);
  }
  return ids;
}

// Rule 5.6: for this long after a saved label POST no new label POST is made for the contact. A
// label read can be about two minutes behind a write (label test of 2026-11-20). The same window
// is the first wait before an unconfirmed POST is retried (retry.mjs, item 12).
const LABEL_POST_WINDOW_MS = LABEL_POST_WINDOW_SECONDS * 1000;
// After a POST the labels are read back this many times, this far apart (row L.3).
const LABEL_READ_BACK_TRIES = 3;
const LABEL_READ_BACK_DELAY_MS = 5000;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function sameLabelSet(left, right) {
  const rightSet = new Set(right);
  return new Set(left).size === rightSet.size && left.every((id) => rightSet.has(id));
}

// What the contact must hold: the labels it holds, minus managed, plus required (rule 5.6).
function labelSetToPost(heldLabelIds, managedLabelIds, requiredLabelIds) {
  const managed = new Set(managedLabelIds);
  return mergeUniqueNumericIds([
    ...heldLabelIds.filter((id) => !managed.has(id)),
    ...requiredLabelIds
  ]);
}

// The error carries label IDs only, never a label name.
function labelError(code, message, labelIds) {
  const error = new Error(message);
  error.code = code;
  error.labelIds = labelIds;
  return error;
}

// The mapper's list as positive whole numbers. An entry that is not one (a text, 1.5, -1, an
// object) is a code defect and stops the run before any CentralReach call: dropping it silently
// would take a label off the contact. The error names the list and the positions, never a value.
function readMapperLabelIds(list, listName) {
  const entries = Array.isArray(list) ? list : null;
  const ids = (entries || []).map((entry) => {
    const text = typeof entry === "number" || typeof entry === "string" ? String(entry).trim() : "";
    const id = text === "" ? NaN : Number(text);
    return Number.isInteger(id) && id > 0 ? id : null;
  });
  const positions = ids.flatMap((id, position) => (id === null ? [position] : []));
  if (!entries || positions.length) {
    const error = labelError(
      "CR_LABEL_NOT_SENDABLE",
      `${listName} is not a list of CentralReach label IDs`,
      []
    );
    error.labelList = listName;
    error.positions = positions;
    throw error;
  }
  return Array.from(new Set(ids));
}

// R-6 (Zeke, 2026-11-25: "Do a fresh read of the labels, then, please."): every contact label
// read asks CentralReach for a fresh answer, never a cached one. The POST replaces the whole set,
// so a stale read would undo a label staff just added or removed. Both forms were answered 200
// in the live label test of 2026-11-25 (test employee 5338681); the headers bypass a cache that
// honours them, the throwaway _t value one keyed by URL. Not proven for an edit made on the
// CentralReach screen (that test is paused). No extra call: this is the read that was made anyway.
const FRESH_LABEL_READ_HEADERS = Object.freeze({ "Cache-Control": "no-cache", Pragma: "no-cache" });

async function readContactLabelIds(contactId, onCall) {
  const response = await crSend(`/contacts/${contactId}/labels`, {
    method: "GET",
    kind: "labelRead",
    onCall,
    headers: FRESH_LABEL_READ_HEADERS,
    params: { _t: Date.now() }
  });
  const labelIds = readLabelIds(response?.data);
  if (!labelIds) {
    throw unreadableAnswerError({
      code: "CR_LABEL_READ_FAILED",
      call: "GET /contacts/{id}/labels",
      status: response?.status,
      expected: "a list of labels, each with a numeric labelId",
      expectedFields: ["labels", "labelIds", "results"],
      reasonField: "labels[].labelId",
      answer: response?.data
    });
  }
  return labelIds;
}

// CentralReach's live label catalog. Read once, by a run that is about to post (row L.1).
async function readLabelCatalogIds(onCall) {
  const response = await crSend("/contacts/labels", { method: "GET", kind: "labelRead", onCall });
  const labelIds = readLabelIds(response?.data);
  if (!labelIds) {
    throw unreadableAnswerError({
      code: "CR_LABEL_CATALOG_UNREADABLE",
      call: "GET /contacts/labels",
      status: response?.status,
      expected: "a list of labels, each with a numeric labelId",
      expectedFields: ["labels", "labelIds", "results"],
      reasonField: "labels[].labelId",
      answer: response?.data
    });
  }
  return labelIds;
}

// One body shape (row L.4). The POST replaces the contact's whole label set, and an empty list
// clears every label, so an empty set is refused here whatever the caller worked out. A 400 is
// thrown as it is: retry.mjs sorts it as permanent, and no second body shape is tried.
// The POST is sent once per run, with no in-process retry. When it fails with no HTTP status (a
// timeout, the network) or with a 5xx, CentralReach may have applied it: the error then carries
// labelPost, the set and the time, so the worker can save it and the 150-second window holds on
// the retry. A 4xx was refused, so it carries nothing. Returns the time of the POST.
async function postContactLabels(contactId, labelIds, leftOutLabelIds, onCall) {
  if (!labelIds.length) {
    throw new Error("CentralReach label POST refused: the label set is empty");
  }
  try {
    await crRequest(`/contacts/${contactId}/labels`, {
      method: "POST",
      body: { labels: labelIds.map((labelId) => ({ labelId })) },
      suppressRetry: true,
      kind: "labelPost",
      onCall
    });
  } catch (error) {
    const status = error?.response?.status;
    if (!status || status >= 500) {
      error.labelPost = {
        contactId,
        labelIds,
        postedAt: new Date().toISOString(),
        ...(leftOutLabelIds.length && { leftOutLabelIds })
      };
    }
    throw error;
  }
  return new Date().toISOString();
}

// True when one of the read-backs shows the posted set. A read-back that fails counts as "not
// shown": the POST was sent, so the caller must still get the posted set and its time.
async function readBackShowsLabels(contactId, postedLabelIds, ignoredLabelIds, delayMs, onCall) {
  for (let attempt = 1; attempt <= LABEL_READ_BACK_TRIES; attempt += 1) {
    if (attempt > 1) {
      await sleep(delayMs);
    }
    try {
      const shown = await readContactLabelIds(contactId, onCall);
      if (sameLabelSet(shown.filter((id) => !ignoredLabelIds.has(id)), postedLabelIds)) {
        return true;
      }
    } catch {
      // Not shown.
    }
  }
  return false;
}

// The saved POST, when it is for this contact and inside the 150-second window. Otherwise null.
// A saved POST that names another contactId is ignored (SP-R5). One with no contactId is used:
// the worst a wrongly used one can do is hold a POST back until the window ends.
function recentLabelPost(lastLabelPost, contactId) {
  const savedLabelIds = mergeUniqueNumericIds(lastLabelPost?.labelIds);
  const postedAtMs = Date.parse(lastLabelPost?.postedAt);
  if (!savedLabelIds.length || !Number.isFinite(postedAtMs)) {
    return null;
  }
  const savedContactId = String(lastLabelPost.contactId ?? "").trim();
  if (savedContactId && savedContactId !== contactId) {
    return null;
  }
  // Math.abs: a postedAt far in the future (a wrong clock) must not hold the labels back for good.
  return Math.abs(Date.now() - postedAtMs) < LABEL_POST_WINDOW_MS
    ? { savedLabelIds, leftOut: new Set(mergeUniqueNumericIds(lastLabelPost.leftOutLabelIds)) }
    : null;
}

function buildLabelResult(
  operation,
  { postedLabelIds = null, postedAt = null, confirmed = null, leftOut = {} } = {}
) {
  return { operation, postedLabelIds, postedAt, confirmed, ...leftOut };
}

// Contract P.5 (e), written out above updateClientMetadata.
async function updateContactLabels(
  contactId,
  { requiredLabelIds, managedLabelIds, lastLabelPost, contactCreatedThisRun, readBackDelayMs, onCall }
) {
  const required = readMapperLabelIds(requiredLabelIds, "requiredLabelIds");
  const managed = readMapperLabelIds(managedLabelIds, "managedLabelIds");
  if (!required.length) {
    return buildLabelResult("skip_empty");
  }

  // Row L.1: an ID the integration adds that is not in the sendable list is a code defect.
  const notSendable = required.filter((id) => !CENTRAL_REACH_SENDABLE_LABEL_IDS.includes(id));
  if (notSendable.length) {
    throw labelError(
      "CR_LABEL_NOT_SENDABLE",
      "A required CentralReach label is not in the sendable list",
      notSendable
    );
  }

  // Row L.3: inside the window nothing is posted. The set is worked out from the saved POST,
  // because the read may still show the labels from before it.
  // The labels that post left out (not in the catalog) are not expected here either.
  const recentPost = recentLabelPost(lastLabelPost, contactId);
  if (recentPost) {
    const { savedLabelIds, leftOut } = recentPost;
    const expected = required.filter((id) => !leftOut.has(id));
    if (!sameLabelSet(labelSetToPost(savedLabelIds, managed, expected), savedLabelIds)) {
      // The labels changed after the saved POST. The run is retried and posts after the window.
      return buildLabelResult("skip_window", { confirmed: false });
    }
    const shown = await readContactLabelIds(contactId, onCall);
    const stillMissing = required.filter((id) => leftOut.has(id));
    return buildLabelResult("skip_window", {
      confirmed: sameLabelSet(shown.filter((id) => !leftOut.has(id)), savedLabelIds),
      leftOut: stillMissing.length ? { missingLabelIds: stillMissing } : {}
    });
  }

  // R-6: the set to post is built only from this fresh read, made in the same step just before
  // the POST (only the catalog read sits between). No list from an earlier read, the link record
  // or the queue message is ever posted; a retry run reads again here. A read that fails throws,
  // so nothing is posted.
  const current = await readContactLabelIds(contactId, onCall);
  if (!current.length && !contactCreatedThisRun) {
    throw labelError(
      "CR_LABEL_READ_EMPTY",
      "The CentralReach label read came back empty for a contact this run did not create",
      []
    );
  }

  const toPost = labelSetToPost(current, managed, required);
  if (sameLabelSet(toPost, current)) {
    return buildLabelResult("skip_present", { confirmed: true });
  }

  // Row L.1, changed 12/29 (owner: "Definitely don't want one missing label to cause nothing to
  // send."): an ID that is not in the live catalog is left out and the rest is posted, both for a
  // label the integration adds and for one the contact holds. The POST replaces the whole set, so a
  // list that looks incomplete is not trusted and nothing is posted: one that holds none of the
  // required labels, or fewer than half of the labels the integration sends.
  const catalog = new Set(await readLabelCatalogIds(onCall));
  const notInCatalog = toPost.filter((id) => !catalog.has(id));
  const knownInCatalog = CENTRAL_REACH_SENDABLE_LABEL_IDS.filter((id) => catalog.has(id)).length;
  if (
    required.every((id) => !catalog.has(id)) ||
    knownInCatalog < CENTRAL_REACH_SENDABLE_LABEL_IDS.length / 2
  ) {
    throw labelError(
      "CR_LABEL_NOT_IN_CATALOG",
      "CentralReach's label catalog looks incomplete",
      notInCatalog
    );
  }

  const missingLabelIds = notInCatalog.filter((id) => required.includes(id));
  const droppedHeldLabelIds = notInCatalog.filter((id) => !required.includes(id));
  const leftOut = {
    ...(missingLabelIds.length && { missingLabelIds }),
    ...(droppedHeldLabelIds.length && { droppedHeldLabelIds })
  };
  const ignored = new Set(notInCatalog);
  const listed = toPost.filter((id) => !ignored.has(id));
  if (sameLabelSet(listed, current.filter((id) => !ignored.has(id)))) {
    return buildLabelResult("skip_present", { confirmed: true, leftOut });
  }

  const postedAt = await postContactLabels(contactId, listed, notInCatalog, onCall);
  const confirmed = await readBackShowsLabels(contactId, listed, ignored, readBackDelayMs, onCall);
  return buildLabelResult("updated", { postedLabelIds: listed, postedAt, confirmed, leftOut });
}

// 12/29: a field is cleared by a PUT with a null value ("If the matching property is omitted or
// null, the field's value is cleared", OpenAPI spec). The spec has no DELETE for a metadata value:
// the one sent before 12/29 got 404, was counted as cleared, and the value stayed in CentralReach
// (test Case, 12/19). A 404 is now a failure, and so is an answer that still shows a value.
async function clearMetadataField(contactId, fieldId, onCall) {
  const normalizedFieldId = Number(fieldId);
  const valueKey = metadataValueKey(normalizedFieldId);
  try {
    const answer = await crRequest(`/contacts/${contactId}/metadata/${normalizedFieldId}`, {
      method: "PUT",
      body: { [valueKey]: null },
      kind: "metadata",
      onCall
    });
    if (String(answer?.[valueKey] ?? "").trim() !== "") {
      return failedMetadataField(normalizedFieldId, null, "Metadata clear was not applied");
    }
    return { fieldId: normalizedFieldId, operation: "cleared" };
  } catch (error) {
    const status = error?.response?.status;
    if (status === 400 || status === 405 || status === 501) {
      return { fieldId: normalizedFieldId, operation: "clear_unsupported" };
    }
    return failedMetadataField(normalizedFieldId, error, "Metadata clear failed");
  }
}

// A failed field keeps its HTTP status and Retry-After, so the failure can be sorted as temporary
// or permanent and the retry can wait long enough.
function failedMetadataField(fieldId, error, fallbackMessage) {
  return {
    fieldId: Number(fieldId),
    operation: "error",
    status: error?.response?.status ?? null,
    retryAfterSeconds: retryAfterSeconds(error),
    errorMessage: String(error?.message || fallbackMessage).slice(0, 300)
  };
}

async function updateMetadataField(contactId, fieldId, value, onCall) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return { fieldId: Number(fieldId), operation: "skip_empty" };
  }

  const normalizedFieldId = Number(fieldId);
  const body = metadataPutBody(normalizedFieldId, value);

  try {
    await crRequest(`/contacts/${contactId}/metadata/${normalizedFieldId}`, {
      method: "PUT",
      body,
      kind: "metadata",
      onCall
    });

    return {
      fieldId: normalizedFieldId,
      operation: "updated",
      routeUsed: "/contacts/{ContactId}/metadata/{FieldId}"
    };
  } catch (error) {
    if (error?.response?.status !== 404) {
      throw error;
    }

    await crRequest(`/contacts/client/${contactId}/metadata/${normalizedFieldId}`, {
      method: "PUT",
      body,
      kind: "metadata",
      onCall
    });

    return {
      fieldId: normalizedFieldId,
      operation: "updated",
      routeUsed: "/contacts/client/{ContactId}/metadata/{FieldId}"
    };
  }
}

// CONTRACT P.5 (e): the label sender (rule 5.6, rows L.1 to L.4). The workers call it through
// updateClientMetadata, for clients and for employees.
//   updateClientMetadata(contactId, metadataValues, options)
// Label options, all passed by the worker:
//   requiredLabelIds       the mapper's requiredLabelIds: the labels the contact must hold now.
//                          The old option name `labelIds` is still read when requiredLabelIds is
//                          not passed.
//   managedLabelIds        the mapper's managedLabelIds. Default []: nothing is removed.
//                          Every entry of both lists must be a positive whole number (a number,
//                          or a text of digits). Anything else, or a value that is not a list,
//                          is CR_LABEL_NOT_SENDABLE before any CentralReach call; the error
//                          carries `labelList` (the list's name) and `positions`, never a value.
//   lastLabelPost          the last label POST the worker saved in the link record under
//                          `lastLabelPost`: { contactId, labelIds: [numbers], postedAt: ISO time },
//                          or null when none is saved. 12/29: leftOutLabelIds holds the IDs
//                          that post left out, when there were any. The worker passes null when the saved
//                          contactId is not the contact being synced (the CR ID changed).
//                          The sender also ignores a saved post that names another contactId;
//                          one with no contactId is used. A saved post is used only when
//                          labelIds is a list with at least one ID and postedAt can be read as a
//                          time.
//   contactCreatedThisRun  true when an empty label read may be taken as "no labels" (row L.2):
//                          this run created the contact, or the link record still holds
//                          `labelsPending: true`. The worker sets labelsPending when the
//                          integration creates the contact or links the record to its own earlier
//                          create, and clears it whenever labelResult.confirmed is exactly true,
//                          whatever the operation ("updated", "skip_present" or "skip_window"),
//                          not only after a POST. Without it, a create that timed out would
//                          leave a contact whose empty read is retried until the record ends as
//                          `error`.
//   labelReadBackDelayMs   the wait between the read-backs after a POST, in milliseconds.
//                          Default 5000. A test passes 0 (or a few milliseconds) so it does not
//                          sleep; the workers leave it out.
// The answer's labelResult always has the first four keys; the last two only when there is an ID:
//   operation       "skip_empty" (no required label: no CentralReach call), "skip_present"
//                   (nothing to change: no POST), "skip_window" (inside the 150-second window:
//                   no POST) or "updated" (a POST was sent)
//   postedLabelIds  the whole set posted in this run, as numbers; null when no POST was sent
//   postedAt        the ISO time of that POST; null when no POST was sent
//   confirmed       true when a read shows the set CentralReach must hold; false when the read
//                   does not show it yet, or when the set changed inside the window; null for
//                   "skip_empty", where nothing was read
//   missingLabelIds      12/29: required labels that are not in the catalog, left out
//   droppedHeldLabelIds  12/29: labels the contact held that are not in the catalog, left out
// The set to post is: what CentralReach holds, minus managed, plus required. No POST when that
// set equals what CentralReach holds. An empty set is never posted. Every required ID must be in
// CENTRAL_REACH_SENDABLE_LABEL_IDS, checked before any CentralReach call. The catalog check of
// row L.1 (GET /contacts/labels, read once, only when a POST would follow) runs on the set to
// post, after the managed labels are taken out, so a remove-only ID that CentralReach still
// holds never blocks a post. 12/29: an ID that is not in the catalog is left out and the rest is
// posted; only when it looks incomplete (none of the required
// labels, or fewer than half of the sendable ones) does the run fail (CR_LABEL_NOT_IN_CATALOG). The IDs left out are not looked for in a read-back.
// An empty read is "no labels" only when contactCreatedThisRun is true; otherwise it is the
// temporary failure CR_LABEL_READ_EMPTY.
// The label POST is sent once per run: it is never retried in-process. When it fails with no
// HTTP status (a timeout, the network) or with a 5xx, CentralReach may have applied it, so the
// thrown error carries `labelPost`: { contactId, labelIds, postedAt }. A 4xx carries none.
// After a POST that answered 200 the labels are read back three times, labelReadBackDelayMs
// apart, the first time at once. confirmed is true when a read-back shows exactly the posted
// set. A read-back that fails counts as not shown, so the posted set and its time are still
// returned.
// Inside the 150-second window after lastLabelPost the sender posts nothing (row L.3). It works
// out the set from the saved post instead of the read: saved labelIds, minus managed, plus
// required. If that set differs from the saved labelIds, the required labels changed after the
// post: confirmed is false, so the run is retried and posts after the window. If it equals the
// saved labelIds: confirmed is true when the read shows them and false when it does not. After
// the window the set is worked out from a fresh read again.
// R-6: every read of the contact's labels (the read before the POST, the read-backs, the read
// inside the window) is the fresh read: headers Cache-Control: no-cache and Pragma: no-cache, and
// a throwaway query value _t=<ms>. The catalog read GET /contacts/labels is a plain read.
// What the worker does with the answer, in this order:
//   1. It saves lastLabelPost first, before any throw: { contactId, labelIds: postedLabelIds,
//      postedAt } whenever postedLabelIds is not null; or, when updateClientMetadata throws an
//      error that carries `labelPost`, that object as it is, before it rethrows. This comes
//      before the throw for failed metadata fields (failedCount) too, because the labels were
//      posted before the fields were written.
//   2. It clears labelsPending when confirmed is exactly true.
//   3. It ends the run with the temporary failure CR_LABEL_POST_UNCONFIRMED only when confirmed
//      is exactly false.
// The label step runs before the metadata fields. 12/29: when it fails, the fields are still
// written, then the label error is thrown (with `labelPost` and the fields that failed). The fields
// stop at the first temporary failure, so a CentralReach that is down is not called once per field.
// When the label error is permanent and a field failed temporarily, the field error is thrown, so
// the run is retried. Error codes: contract (g) in src/lib/retry.mjs. A label error carries
// `labelIds` (IDs only) for the log.
export async function updateClientMetadata(contactId, metadataValues, options = {}) {
  const normalizedContactId = String(contactId || "").trim();
  if (!normalizedContactId) {
    throw new Error("CentralReach contactId is required");
  }

  const values = metadataValues && typeof metadataValues === "object" ? metadataValues : {};
  let labelResult = null;
  let labelFailure = null;
  const labelOptions = {
    requiredLabelIds: options.requiredLabelIds ?? options.labelIds ?? [],
    managedLabelIds: options.managedLabelIds ?? [],
    lastLabelPost: options.lastLabelPost || null,
    contactCreatedThisRun: Boolean(options.contactCreatedThisRun),
    readBackDelayMs: options.labelReadBackDelayMs ?? LABEL_READ_BACK_DELAY_MS,
    onCall: options.onCall
  };
  try {
    labelResult = await updateContactLabels(normalizedContactId, labelOptions);
  } catch (error) {
    // 404: CentralReach has no such contact, so the fields would fail too.
    if (error?.response?.status === 404) {
      throw error;
    }
    labelFailure = error;
  }
  const clearFieldIds = new Set((options.clearFieldIds || []).map((value) => Number(value)));
  const results = [];

  for (const [fieldId, value] of Object.entries(values)) {
    try {
      const blank = value === undefined || value === null || String(value).trim() === "";
      const result =
        blank && clearFieldIds.has(Number(fieldId))
          ? await clearMetadataField(normalizedContactId, fieldId, options.onCall)
          : await updateMetadataField(normalizedContactId, fieldId, value, options.onCall);
      results.push(result);
    } catch (error) {
      results.push(failedMetadataField(fieldId, error, "Metadata update failed"));
    }
    if (labelFailure && failedTemporarily(results.at(-1))) {
      break;
    }
  }

  const failed = results.filter(
    (item) => item.operation === "error" || item.operation === "clear_unsupported"
  );

  const fieldSummary = {
    labelResult,
    totalFields: results.length,
    updatedCount: results.filter((item) => item.operation === "updated" || item.operation === "cleared").length,
    skippedEmptyCount: results.filter((item) => item.operation === "skip_empty").length,
    failedCount: failed.length,
    failedFieldIds: failed.map((item) => item.fieldId),
    failedFields: failed.map((item) => ({
      fieldId: item.fieldId,
      operation: item.operation,
      status: item.status ?? null,
      retryAfterSeconds: item.retryAfterSeconds ?? null
    })),
    clearUnsupportedFieldIds: results
      .filter((item) => item.operation === "clear_unsupported")
      .map((item) => item.fieldId),
    results
  };
  if (!labelFailure) {
    return fieldSummary;
  }
  if (classifyFailure(labelFailure) === FAILURE_KINDS.PERMANENT && failed.some(failedTemporarily)) {
    throw metadataWriteFailedError(fieldSummary);
  }
  labelFailure.failedFieldIds = fieldSummary.failedFieldIds;
  throw labelFailure;
}

function failedTemporarily(result) {
  return (
    result.operation === "error" &&
    classifyFailure(metadataWriteFailedError({ failedFields: [result] })) === FAILURE_KINDS.TEMPORARY
  );
}

export async function createOrUpdateEmployee(payload) {
  const options =
    payload && typeof payload === "object" && Object.prototype.hasOwnProperty.call(payload, "payload")
      ? payload
      : { payload };

  const employeePayload =
    options.payload && typeof options.payload === "object" ? options.payload : null;
  const existingContactId = String(options.existingContactId || "").trim() || null;
  const allowEmployeeCreate = Boolean(options.allowEmployeeCreate);
  const putOnlyMode =
    options.putOnlyMode === undefined || options.putOnlyMode === null
      ? true
      : Boolean(options.putOnlyMode);
  const employeeType = String(options.employeeType || "").trim();
  // Contract P.5 (d): used for the contact form of a create only.
  const workStates = Array.isArray(options.workStates) ? options.workStates : [];

  if (!employeePayload) {
    throw new Error("CentralReach employee payload must be an object");
  }

  if (existingContactId) {
    return updateEmployeeByContactId(
      existingContactId,
      employeePayload,
      options.heldContact,
      options.onCall
    );
  }

  // A lookup or create with no External System ID could match or duplicate the wrong employee.
  if (String(employeePayload.externalSystemId ?? "").trim() === "") {
    const missing = new Error("CentralReach employee lookup needs an External System ID");
    missing.code = "CR_EXTERNAL_ID_REQUIRED";
    throw missing;
  }

  if (putOnlyMode || !allowEmployeeCreate) {
    return {
      operation: "create_turned_off",
      crContactId: null,
      reason: EMPLOYEE_CREATE_TURNED_OFF
    };
  }

  try {
    return await createEmployee(
      {
        ...employeePayload,
        ...(employeeType ? { employeeType } : {})
      },
      workStates,
      options.onCall,
      options.placeholderDateOfBirth
    );
  } catch (error) {
    const status = error?.response?.status;
    if (status === 400 || status === 409) {
      return {
        operation: "create_rejected",
        crContactId: null,
        reason: extractCreateErrorReason(error)
      };
    }
    throw error;
  }
}
