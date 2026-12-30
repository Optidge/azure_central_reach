const EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const PHONE_REGEX = /\b(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/g;

// Log keys that hold a record or contact ID. A value under one of these keys that is a number or a
// text of digits only is an ID and is kept as it is: a ten-digit ID looks like a phone number to
// PHONE_REGEX, and a log line without its record ID cannot be used. Any other key is unchanged,
// and so is an ID key that holds anything else (for example 555-123-4567), which is still
// redacted.
const ID_KEYS = new Set([
  "recordId",
  "dealId",
  "portalId",
  "invocationId",
  "messageId",
  "contactId",
  "crContactId",
  "existingContactId",
  "employeeId",
  "externalSystemId"
]);

function isIdValue(key, value) {
  if (!ID_KEYS.has(key)) {
    return false;
  }
  return (
    (typeof value === "number" && Number.isSafeInteger(value) && value >= 0) ||
    (typeof value === "string" && /^\d+$/.test(value))
  );
}

export function safeString(value, max = 200) {
  if (value === null || value === undefined) {
    return "";
  }

  const stringValue = typeof value === "string" ? value : JSON.stringify(value);
  return stringValue.length > max ? `${stringValue.slice(0, max)}...` : stringValue;
}

// Values are cut at 2000 characters. The `crCalls` list of the run summary line holds only kinds
// and statuses, and a long failed run has more than 2000 characters of them: it gets a higher cap.
// `responseBody` (the CentralReach error line) is already redacted and cut by redactedBodyText;
// its cap leaves room for the truncation note.
const DEFAULT_VALUE_CAP = 2000;
export const RESPONSE_BODY_MAX_CHARS = 2048;
const VALUE_CAPS = Object.freeze({ crCalls: 16000, responseBody: RESPONSE_BODY_MAX_CHARS + 64 });

function redactEmailsAndPhones(text) {
  return text.replace(EMAIL_REGEX, "[REDACTED_EMAIL]").replace(PHONE_REGEX, "[REDACTED_PHONE]");
}

export function redactPotentialPhi(value, max = DEFAULT_VALUE_CAP) {
  return redactEmailsAndPhones(safeString(value, max));
}

// An HTTP response body as log text: emails and phone-like values redacted over the whole text
// first (so a cut never leaves half an address behind), then cut at `max` characters with a note
// of how much was left out. A body that is not text is JSON; one that cannot be read is named so.
export function redactedBodyText(data, max = RESPONSE_BODY_MAX_CHARS) {
  if (data === null || data === undefined || data === "") {
    return "";
  }
  let text;
  if (typeof data === "string") {
    text = data;
  } else if (Buffer.isBuffer(data)) {
    text = data.toString("utf8");
  } else {
    try {
      text = JSON.stringify(data) ?? String(data);
    } catch {
      text = "[unreadable body]";
    }
  }
  const redacted = redactEmailsAndPhones(text);
  return redacted.length > max
    ? `${redacted.slice(0, max)}...[truncated ${redacted.length - max} chars]`
    : redacted;
}

export function safeLog(level = "info", message = "", meta = {}) {
  const logLevel = typeof console[level] === "function" ? level : "log";
  const redactedMeta = {};

  for (const [key, value] of Object.entries(meta)) {
    redactedMeta[key] = isIdValue(key, value) ? safeString(value, 2000) : redactPotentialPhi(value, VALUE_CAPS[key] ?? DEFAULT_VALUE_CAP);
  }

  console[logLevel](redactPotentialPhi(message), redactedMeta);
}
