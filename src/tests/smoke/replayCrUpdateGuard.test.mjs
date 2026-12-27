// INA-B4 (Zeke 12/19): the one diagnostic replay (scripts/sandbox/replay-cr-update.mjs) may only
// ever touch CentralReach employee 5429328 and HubSpot sandbox 52311591, and prints no email.
import test from "node:test";
import assert from "node:assert/strict";
import {
  TARGET_CR_EMPLOYEE_ID,
  buildReplayRequest,
  displayValue,
  parseArgs,
  pathEmployeeId,
  portalProblem,
  requestLines,
  targetEmployeeProblem
} from "../../../scripts/sandbox/replay-cr-update.mjs";
import { PLACEHOLDER_STATUS } from "../../lib/placeholderActivation.mjs";
import { stage3Bcba } from "./stage3WorkerFakes.mjs";
import { workflowConfig } from "./stage2Fakes.mjs";

test("[INA-B4] replay guard: only CentralReach employee 5429328, exactly", () => {
  assert.equal(TARGET_CR_EMPLOYEE_ID, "5429328");
  assert.equal(targetEmployeeProblem("5429328"), null);
  for (const other of ["5338681", "54293280", " 5429328", "5429328 ", "", null, undefined, 5429329, "abc"]) {
    assert.match(String(targetEmployeeProblem(other)), /stopped/, `refuses ${JSON.stringify(other)}`);
  }
  assert.equal(pathEmployeeId("/contacts/employee/5429328"), "5429328");
  assert.equal(pathEmployeeId("/contacts/employee/5429328/labels"), null);
  assert.equal(pathEmployeeId("/contacts/client/5429328"), null);
});

test("[INA-B4] replay guard: HubSpot sandbox 52311591 only", () => {
  assert.equal(portalProblem({ portalId: 52311591 }), null);
  assert.match(portalProblem({ portalId: 50317927 }), /not sandbox 52311591/);
  assert.match(portalProblem({}), /not sandbox/);
});

test("[INA-B4] replay arguments: dry run by default, --send explicit, unknown flags refused", () => {
  assert.deepEqual(parseArgs([]), { send: false, placeholder: "awaiting_start_date" });
  assert.equal(parseArgs(["--send"]).send, true);
  assert.equal(parseArgs(["--placeholder", "none"]).placeholder, "none");
  assert.throws(() => parseArgs(["--retry"]), /Unknown argument/);
  assert.throws(() => parseArgs(["--placeholder", "active"]), /--placeholder must be one of/);
});

test("[INA-B4] replay printing: emails and phones redacted, the SSN as its shape only", () => {
  assert.equal(displayValue("primaryEmail", "a.b+azure_test@example.com"), '"[REDACTED_EMAIL]"');
  assert.equal(displayValue("phoneCell", "518-555-0142"), '"[REDACTED_PHONE]"');
  assert.ok(!displayValue("phoneCell", "(518) 555-0142").includes("555"));
  assert.equal(displayValue("ssn", "123456789"), "<9 digits>");
  assert.equal(displayValue("SSN", "123-45-6789"), "<3-2-4 digits>");
  assert.equal(displayValue("ssn", ""), "<blank>");
  assert.equal(displayValue("isActive", false), "false");
});

test("[INA-B4] replay body: built by the integration's functions, the read laid under the mapped keys", () => {
  const email = "pat.new+azure_test@example.com";
  const record = stage3Bcba({ email, ucaba_email_address: "" });
  const crRead = {
    contact: {
      contactId: TARGET_CR_EMPLOYEE_ID,
      externalSystemId: "HS2",
      firstName: "Pat",
      lastName: "Morgan",
      primaryEmail: "pat.old+azure_test@example.com",
      dateOfBirth: "1985-03-02T00:00:00",
      isActive: false,
      notMappedKey: "kept"
    }
  };
  const request = buildReplayRequest({
    record,
    crRead,
    careCoordinator: null,
    config: { ...workflowConfig(), features: { bcbaInactiveSignalDeactivate: true } },
    placeholderStatus: PLACEHOLDER_STATUS.AWAITING_START_DATE
  });
  assert.equal(request.method, "PUT");
  assert.equal(request.path, "/contacts/employee/5429328");
  // Zeke 12/19: the update sends back the email CentralReach holds (the API cannot change it).
  assert.equal(
    request.body.primaryEmail,
    "pat.old+azure_test@example.com",
    "CentralReach's email is sent back, not the HubSpot one"
  );
  assert.equal(request.body.notMappedKey, "kept", "a read key the mapper leaves out is sent back");
  assert.ok(!request.differingKeys.includes("primaryEmail"));
  assert.equal(request.facts.sentPrimaryEmailEqualsHubSpotEmail, false);
  assert.equal(request.facts.crPrimaryEmailEqualsHubSpotEmail, false);
  const printed = requestLines(request).join("\n");
  assert.ok(!printed.includes("@example.com"), "no email address is printed");
});
