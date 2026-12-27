// INA-B4 (Zeke 12/19): a CentralReach answer that is not 2xx is logged once per HTTP answer, with
// the status, method, path (no query string) and the response body, emails and phone-like values
// redacted and the body cut at about 2 KB. Nothing about the call changes: the same error is
// thrown and the HubSpot status text is untouched.
import test from "node:test";
import assert from "node:assert/strict";
import { mock } from "node:test";
import {
  CR_ERROR_RESPONSE_MESSAGE,
  createOrUpdateEmployee,
  crErrorResponseMeta,
  findEmployeeByExternalSystemId
} from "../../lib/centralReachClient.mjs";
import { RESPONSE_BODY_MAX_CHARS, redactedBodyText } from "../../lib/safeLog.mjs";
import { centralReachRejected } from "../../constants/syncReasons.mjs";
import { fakeCentralReach, httpError } from "./stage2Fakes.mjs";

const EMAIL = "pat.morgan+azure_test@example.com";
const PHONE = "(518) 555-0142";

async function capturedWarnings(fn) {
  const lines = [];
  const warn = mock.method(console, "warn", (...args) => lines.push(args));
  let thrown = null;
  try {
    await fn();
  } catch (error) {
    thrown = error;
  } finally {
    warn.mock.restore();
  }
  return { lines: lines.filter(([message]) => message === CR_ERROR_RESPONSE_MESSAGE), thrown };
}

const HELD = Object.freeze({ contactId: "5002", firstName: "Stored", lastName: "Person", primaryEmail: "old@example.com" });

test("[INA-B4] redactedBodyText redacts emails and phone-like values in an object body", () => {
  const text = redactedBodyText({
    responseStatus: { errorCode: "Invalid", message: `Email ${EMAIL} is in use; call ${PHONE}` }
  });
  assert.ok(!text.includes(EMAIL));
  assert.ok(!text.includes("555-0142"));
  assert.match(text, /\[REDACTED_EMAIL\]/);
  assert.match(text, /\[REDACTED_PHONE\]/);
  assert.match(text, /"errorCode":"Invalid"/);
});

test("[INA-B4] redactedBodyText redacts before it cuts, so no half address survives the cut", () => {
  const filler = "x".repeat(RESPONSE_BODY_MAX_CHARS - 5);
  const text = redactedBodyText(`${filler} ${EMAIL} tail`);
  assert.ok(!text.includes("pat.morgan"));
  assert.match(text, /\.\.\.\[truncated \d+ chars\]$/);
  assert.ok(text.length <= RESPONSE_BODY_MAX_CHARS + 40);
});

test("[INA-B4] redactedBodyText: blank, string and unreadable bodies", () => {
  assert.equal(redactedBodyText(undefined), "");
  assert.equal(redactedBodyText(""), "");
  assert.equal(redactedBodyText("<html>Bad Request</html>"), "<html>Bad Request</html>");
  const loop = {};
  loop.self = loop;
  assert.equal(redactedBodyText(loop), "[unreadable body]");
});

test("[INA-B4] crErrorResponseMeta strips the query string and logs nothing for a request with no answer", () => {
  const meta = crErrorResponseMeta(httpError(404, { data: { message: "nope" } }), {
    method: "get",
    path: "/contacts/employee/byExternalSystemId?ExternalSystemId=69159393830",
    kind: "lookup"
  });
  assert.deepEqual(meta, {
    kind: "lookup",
    method: "GET",
    path: "/contacts/employee/byExternalSystemId",
    status: 404,
    responseBody: '{"message":"nope"}'
  });
  const timeout = new Error("timeout");
  timeout.code = "ECONNABORTED";
  assert.equal(crErrorResponseMeta(timeout, { method: "PUT", path: "/x", kind: "update" }), null);
});

test("[INA-B4] a refused employee update PUT logs status, method, path and the redacted body; the error is unchanged", async () => {
  const cr = fakeCentralReach();
  const refusal = httpError(400, {
    data: { responseStatus: { errorCode: "Invalid", message: `PrimaryEmail ${EMAIL} rejected, phone ${PHONE}` } }
  });
  cr.fail("PUT /contacts/employee/{id}", refusal);
  const { lines, thrown } = await capturedWarnings(() =>
    createOrUpdateEmployee({
      payload: { primaryEmail: "new@example.com" },
      heldContact: { ...HELD },
      existingContactId: "5002",
      employeeType: "bcba"
    })
  );
  assert.equal(thrown, refusal, "the same error is thrown on");
  assert.equal(thrown.response.status, 400);
  assert.equal(centralReachRejected(thrown.response.status), "CentralReach rejected the request (400).");
  assert.equal(cr.count("PUT /contacts/employee/{id}"), 1, "a 400 is sent once");
  assert.equal(lines.length, 1);
  const [, meta] = lines[0];
  assert.equal(meta.kind, "update");
  assert.equal(meta.method, "PUT");
  assert.equal(meta.path, "/contacts/employee/5002");
  assert.equal(meta.status, "400");
  assert.match(meta.responseBody, /"errorCode":"Invalid"/);
  assert.ok(!JSON.stringify(meta).includes(EMAIL));
  assert.ok(!JSON.stringify(meta).includes("555-0142"));
  assert.ok(!JSON.stringify(meta).includes("Bearer"));
});

test("[INA-B4] the create POST shares the hook; a 200 logs nothing", async () => {
  const cr = fakeCentralReach();
  cr.fail("POST /contacts/employee", httpError(409, { data: { message: "duplicate" } }));
  const { lines } = await capturedWarnings(() =>
    createOrUpdateEmployee({
      payload: { externalSystemId: "HS9", dateOfBirth: "1985-03-02", primaryEmail: "a@example.com" },
      employeeType: "bcba",
      allowEmployeeCreate: true,
      putOnlyMode: false
    })
  );
  assert.equal(lines.length, 1);
  assert.equal(lines[0][1].kind, "create");
  assert.equal(lines[0][1].method, "POST");
  assert.equal(lines[0][1].path, "/contacts/employee");
  assert.equal(lines[0][1].responseBody, '{"message":"duplicate"}');

  cr.employees.set("5003", { contactId: "5003", externalSystemId: "HS3", primaryEmail: null });
  const quiet = await capturedWarnings(() => findEmployeeByExternalSystemId("HS3"));
  assert.equal(quiet.thrown, null);
  assert.equal(quiet.lines.length, 0);
});

test("[INA-B4] a lookup 404 logs the path without its query string", async () => {
  fakeCentralReach();
  const { lines, thrown } = await capturedWarnings(() => findEmployeeByExternalSystemId("HS-missing"));
  assert.equal(thrown, null, "a clear 404 is still 'not found'");
  assert.equal(lines.length, 1);
  assert.equal(lines[0][1].path, "/contacts/employee/byExternalSystemId");
  assert.equal(lines[0][1].status, "404");
});
