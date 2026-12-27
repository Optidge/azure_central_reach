// Row 1.10. Zeke 12/19 (INA-B4; replaces the owner's decision of 2026-11-21 that a changed email is
// pushed): CentralReach's PUT /contacts/employee/{id} requires PrimaryEmail (and ExternalSystemId)
// to equal the values on file and refuses a changed one with 400 "The ExternalSystemId or
// PrimaryEmail is invalid and does not match the current value." (OpenAPI spec; replay on test
// employee 5429328). No endpoint changes it. "On every update, send the email CentralReach already
// has. Every other field syncs as usual, and a placeholder BCBA still goes Active once its United
// Care email is valid." So a linked employee update (BT/RBT `email`, BCBA `ucaba_email_address`
// since 12/02 Zeke, Q-058; `email` only on a create or a placeholder held Inactive, Zeke 12/14)
// always sends back the email CentralReach holds. HubSpot's email still takes part in the
// changed-field comparison: a changed one makes one update run that keeps CentralReach's email,
// logs one warning (kind and IDs, never an address), ends success, and then settles (no loop).
// A blank or unreadable HubSpot email also keeps CentralReach's (Q8, 12/09). Creates still send
// HubSpot's email. The fake CentralReach (stage2Fakes.mjs) enforces the real rule: an employee PUT
// with another primaryEmail than the one on file is a 400, so a test cannot pass while the worker
// sends a changed one. Since decision 50 Meta 138069 reads `personal_email` on both employee
// types, so an `email` change counts the primary email only. Only HubSpot is faked. The mapper,
// the worker, cosmosState.mjs (in-memory container) and centralReachClient.mjs (fake HTTP
// adapter) are real. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import { mappedKeysMatchRead } from "../../lib/mappedState.mjs";
import {
  PRIMARY_EMAIL_DIFFERS_WARNING,
  createOrUpdateEmployee
} from "../../lib/centralReachClient.mjs";
import {
  EMPLOYEE_IDENTITY_MISMATCH_MESSAGE,
  employeeWorkflowDeps,
  httpError
} from "./stage2Fakes.mjs";
import { seedStoredEmployee, setup, stage3Bcba, stage3Bt } from "./stage3WorkerFakes.mjs";

const EMPLOYEE_PUT = "PUT /contacts/employee/{id}";
const SUMMARY = "Sync run summary.";

const SIDES = [
  {
    id: "T2",
    label: "BT/RBT",
    emailProperty: "email",
    blankProperties: ["email"],
    changedFields: ["employee.primaryEmail"],
    contactId: "5001",
    externalSystemId: "1000001",
    record: (properties) => stage3Bt({ employee_id: "5001", ...properties }),
    run: (record, logs = []) =>
      runEmployeeSyncWorkflow(
        { recordId: "HS1", employeeType: "bt_rbt" },
        employeeWorkflowDeps({ record, logs })
      )
  },
  {
    id: "B4",
    label: "BCBA",
    // 12/02 Zeke (Q-058): the BCBA primary email reads ucaba_email_address (was `email`).
    emailProperty: "ucaba_email_address",
    // Zeke 12/14 (review S1): the `email` fall back is for a create and a placeholder held
    // Inactive only. This linked BCBA is neither, so a blank ucaba_email_address with `email`
    // filled is still a blank.
    blankProperties: ["ucaba_email_address"],
    changedFields: ["employee.primaryEmail"],
    contactId: "5002",
    externalSystemId: "1000002",
    record: (properties) =>
      stage3Bcba({ email: "pat@uca.example", ucaba_email_address: "pat@unitedcareaba.com", ...properties }),
    run: (record, logs = []) =>
      runEmployeeSyncWorkflow(
        { recordId: "HS2", employeeType: "bcba" },
        employeeWorkflowDeps({ record, logs })
      )
  }
];

function puts(cr) {
  return cr.calls.filter((call) => call.name === EMPLOYEE_PUT);
}

function summaryOf(logs) {
  return logs.find((entry) => entry.message === SUMMARY)?.meta;
}

function linkedSide(side) {
  const { container, cr } = setup();
  seedStoredEmployee(cr, side.contactId, side.externalSystemId);
  return { container, cr };
}

function emailWarnings(logs) {
  return logs.filter((entry) => entry.message === PRIMARY_EMAIL_DIFFERS_WARNING.message);
}

// CentralReach applies an accepted PUT: the stored employee becomes the body sent, so a later
// read holds what the integration wrote (the shared fake keeps the stored values by default).
function applyLastPut(cr, contactId) {
  const stored = cr.employees.get(contactId);
  Object.assign(stored, puts(cr).at(-1).body, { contactId });
}

function attemptWarningCodes(container) {
  const doc = Array.from(container.docs.values()).find((item) =>
    Array.isArray(item?.data?.mappingWarningCodes)
  );
  return doc ? doc.data.mappingWarningCodes : null;
}

for (const side of SIDES) {
  test(`[${side.id}][1.10] Zeke 12/19 ${side.label} update: a changed ${side.emailProperty} is counted as a changed field, the update keeps CentralReach's email, one warning, success, then it settles`, async () => {
    const { container, cr } = linkedSide(side);
    const record = side.record({ [side.emailProperty]: "first@example.com" });
    assert.equal((await side.run(record)).status, "success");
    assert.equal(puts(cr).at(-1).body.primaryEmail, "stored@example.com");
    applyLastPut(cr, side.contactId);

    record.properties[side.emailProperty] = " Changed@Example.com ";
    const logs = [];
    assert.equal((await side.run(record, logs)).status, "success");
    assert.deepEqual([...summaryOf(logs).changedFieldNames].sort(), side.changedFields);
    assert.equal(puts(cr).length, 1, "CentralReach already holds every value it can take: no PUT");
    assert.equal(record.properties.last_sync_status, "success");
    assert.equal(record.properties.last_sync_error, "");

    const warnings = emailWarnings(logs);
    assert.equal(warnings.length, 1, "one warning line");
    assert.equal(warnings[0].level, "warn");
    assert.equal(warnings[0].meta.code, PRIMARY_EMAIL_DIFFERS_WARNING.code);
    assert.equal(warnings[0].meta.kind, "employee");
    assert.equal(warnings[0].meta.recordId, record.properties.hs_object_id);
    assert.equal(warnings[0].meta.crContactId, side.contactId);
    assert.ok(!JSON.stringify(logs).includes("@example.com"), "no address is logged");
    assert.ok(attemptWarningCodes(container).includes(PRIMARY_EMAIL_DIFFERS_WARNING.code));

    // Settled: the saved hashes hold HubSpot's email, so the next run is a noop with no call.
    const before = cr.calls.length;
    const quiet = [];
    assert.equal((await side.run(record, quiet)).status, "noop");
    assert.equal(cr.calls.length, before, "no change: no CentralReach call");
    assert.equal(emailWarnings(quiet).length, 0);
  });

  test(`[${side.id}][1.10] Zeke 12/19 ${side.label} update: a changed ${side.emailProperty} with another edit: the other field syncs, CentralReach's email is sent back and accepted`, async () => {
    const { cr } = linkedSide(side);
    const record = side.record({ [side.emailProperty]: "first@example.com" });
    assert.equal((await side.run(record)).status, "success");
    applyLastPut(cr, side.contactId);

    record.properties[side.emailProperty] = "changed@example.com";
    record.properties.first_name = "Renamed";
    const logs = [];
    assert.equal((await side.run(record, logs)).status, "success");
    assert.equal(puts(cr).length, 2);
    assert.equal(puts(cr).at(-1).body.primaryEmail, "stored@example.com");
    assert.equal(puts(cr).at(-1).body.externalSystemId, side.externalSystemId);
    assert.equal(puts(cr).at(-1).body.firstName, "Renamed");
    assert.equal(emailWarnings(logs).length, 1);
    assert.equal(cr.employees.get(side.contactId).primaryEmail, "stored@example.com");
  });

  test(`[${side.id}][1.10] Zeke 12/19 ${side.label} update: HubSpot's ${side.emailProperty} equal to CentralReach's (case and spaces aside) logs no warning`, async () => {
    const { cr } = linkedSide(side);
    const record = side.record({ [side.emailProperty]: " Stored@Example.com " });
    const logs = [];
    assert.equal((await side.run(record, logs)).status, "success");
    assert.equal(puts(cr).at(-1).body.primaryEmail, "stored@example.com");
    assert.equal(emailWarnings(logs).length, 0);
  });

  test(`[${side.id}][1.10] ${side.label} update: a blank ${side.emailProperty} never clears CentralReach's primary email; the stored email is sent back`, async () => {
    const { cr } = linkedSide(side);
    const record = side.record({ [side.emailProperty]: "first@example.com" });
    assert.equal((await side.run(record)).status, "success");

    for (const property of side.blankProperties) {
      record.properties[property] = "  ";
    }
    assert.equal((await side.run(record)).status, "success");
    assert.equal(puts(cr).at(-1).body.primaryEmail, "stored@example.com");
  });

  test(`[${side.id}][1.10] Q8 ${side.label} update: a filled ${side.emailProperty} that is not an email is skipped: CentralReach keeps its email, a paired edit syncs, status success`, async () => {
    const { cr } = linkedSide(side);
    const record = side.record({ [side.emailProperty]: "first@example.com" });
    assert.equal((await side.run(record)).status, "success");

    record.properties[side.emailProperty] = "not-an-email";
    record.properties.first_name = "Renamed";
    assert.equal((await side.run(record)).status, "success");
    assert.equal(puts(cr).length, 2);
    assert.equal(puts(cr).at(-1).body.primaryEmail, "stored@example.com");
    assert.equal(puts(cr).at(-1).body.firstName, "Renamed");
    assert.equal(
      record.properties.last_sync_error,
      `Synced; not sent (unreadable value): ${side.emailProperty}`
    );
  });

  test(`[${side.id}][1.10] ${side.label} update: an update CentralReach refuses (a 400 or 409) ends as error`, async () => {
    for (const status of [400, 409]) {
      const { cr } = linkedSide(side);
      const record = side.record({ [side.emailProperty]: "first@example.com" });
      assert.equal((await side.run(record)).status, "success");

      record.properties.first_name = "Refused";
      cr.fail(EMPLOYEE_PUT, httpError(status, { data: { message: "Refused" } }));
      const result = await side.run(record);
      assert.equal(result.status, "error", String(status));
      assert.equal(record.properties.last_sync_status, "error", String(status));
      assert.equal(
        record.properties.last_sync_error,
        `CentralReach rejected the request (${status}).`,
        String(status)
      );
      assert.equal(puts(cr).length, 2, `${status}: one refused update, no retry`);
    }
  });
}

test("[T2][B4][1.10] Zeke 12/19: the fake CentralReach enforces the live rule: an employee PUT with another primaryEmail is a 400; the one on file is accepted", async () => {
  const { cr } = setup();
  seedStoredEmployee(cr, "5001", "1000001");
  const held = { ...cr.employees.get("5001") };
  await assert.rejects(
    createOrUpdateEmployee({
      payload: { primaryEmail: "changed@example.com", externalSystemId: "1000001" },
      heldContact: held,
      existingContactId: "5001"
    }),
    (error) => {
      assert.equal(error?.response?.status, 400);
      assert.equal(error.response.data.responseStatus.message, EMPLOYEE_IDENTITY_MISMATCH_MESSAGE);
      return true;
    }
  );
  const accepted = await createOrUpdateEmployee({
    payload: { primaryEmail: "stored@example.com", externalSystemId: "1000001", firstName: "New" },
    heldContact: held,
    existingContactId: "5001"
  });
  assert.equal(accepted.operation, "update");
});

test("[T2][1.10] Zeke 12/19: a create still sends HubSpot's email", async () => {
  const { cr } = setup();
  const record = stage3Bt({ email: "new.hire@example.com" });
  const logs = [];
  const result = await runEmployeeSyncWorkflow(
    { recordId: "HS1", employeeType: "bt_rbt" },
    employeeWorkflowDeps({ record, logs })
  );
  assert.equal(result.operation, "create");
  const post = cr.calls.find((call) => call.name === "POST /contacts/employee");
  assert.equal(post.body.primaryEmail, "new.hire@example.com");
  assert.equal(emailWarnings(logs).length, 0);
});

test("[B4][1.10] 12/02 Zeke (Q-058), 12/19: the BCBA email compared with CentralReach's is ucaba_email_address, not email; the update sends CentralReach's", async () => {
  const { cr } = setup();
  seedStoredEmployee(cr, "5002", "1000002");
  const record = stage3Bcba({ email: "own@uca.example", ucaba_email_address: "stored@example.com" });
  const run = SIDES.find((side) => side.id === "B4").run;
  const logs = [];
  assert.equal((await run(record, logs)).status, "success");
  assert.equal(puts(cr).at(-1).body.primaryEmail, "stored@example.com");
  assert.equal(emailWarnings(logs).length, 0, "ucaba_email_address matches; email is not read");

  record.properties.ucaba_email_address = "work@uca.example";
  const changed = [];
  assert.equal((await run(record, changed)).status, "success");
  assert.equal(puts(cr).at(-1).body.primaryEmail, "stored@example.com");
  assert.equal(emailWarnings(changed).length, 1);
});

test("[B4][1.10] 12/02 Zeke (Q-058): BCBA primary email from ucaba_email_address: with ucaba_email_address filled, a change to email alone sends no update", async () => {
  const { cr } = setup();
  seedStoredEmployee(cr, "5002", "1000002");
  const record = stage3Bcba({ email: "own@uca.example", ucaba_email_address: "work@unitedcareaba.com" });
  const run = SIDES.find((side) => side.id === "B4").run;
  assert.equal((await run(record)).status, "success");
  const before = cr.calls.length;

  record.properties.email = "changed@uca.example";
  await run(record);
  assert.equal(puts(cr).length, 1, "email is not read for the BCBA");
  assert.equal(cr.calls.length, before, "no CentralReach call");
});

test("[B4][1.10] Zeke 12/14 (review S1): a linked BCBA the integration did not create as a placeholder: a blank ucaba_email_address never sends `email`; a change to `email` sends nothing; a valid ucaba_email_address is compared (Zeke 12/19: CentralReach's email is sent)", async () => {
  const { cr } = setup();
  seedStoredEmployee(cr, "5002", "1000002");
  const record = stage3Bcba({ email: "own@uca.example", ucaba_email_address: "" });
  const run = SIDES.find((side) => side.id === "B4").run;
  assert.equal((await run(record)).status, "success");
  assert.equal(puts(cr).at(-1).body.primaryEmail, "stored@example.com");

  const before = cr.calls.length;
  record.properties.email = "own.new@uca.example";
  assert.equal((await run(record)).status, "noop");
  assert.equal(cr.calls.length, before, "no CentralReach call");

  // Zeke 12/19: a valid ucaba_email_address is compared and warned about, but the update sends
  // CentralReach's email (the API cannot change it).
  record.properties.ucaba_email_address = " Work@UCA.example ";
  const logs = [];
  assert.equal((await run(record, logs)).status, "success");
  assert.equal(puts(cr).length, 2);
  assert.equal(puts(cr).at(-1).body.primaryEmail, "stored@example.com");
  assert.equal(emailWarnings(logs).length, 1);

  // The UCA email cleared again: CentralReach keeps its email; `email` is not sent.
  record.properties.ucaba_email_address = "";
  record.properties.last_name = "Changed";
  assert.equal((await run(record)).status, "success");
  assert.equal(puts(cr).at(-1).body.primaryEmail, "stored@example.com");
});

test("[B4][1.10] Zeke 12/14: a held CentralReach email that differs only in case or surrounding spaces is the same email (no PUT for it alone); any other difference is a change", () => {
  assert.equal(mappedKeysMatchRead({ primaryEmail: "work@uca.example" }, { primaryEmail: " Work@UCA.example " }), true);
  assert.equal(mappedKeysMatchRead({ primaryEmail: "work@uca.example" }, { primaryEmail: "work2@uca.example" }), false);
  assert.equal(mappedKeysMatchRead({ primaryEmail: "work@uca.example" }, { primaryEmail: null }), false);
  // Other keys are still compared exactly.
  assert.equal(mappedKeysMatchRead({ firstName: "pat" }, { firstName: "Pat" }), false);
});

test("[B4][1.10] Zeke 12/14: BCBA update: a filled ucaba_email_address that is not an email is unreadable and does not fall back to email", async () => {
  const { cr } = setup();
  seedStoredEmployee(cr, "5002", "1000002");
  const record = stage3Bcba({ email: "own@uca.example", ucaba_email_address: "not-an-email" });
  const run = SIDES.find((side) => side.id === "B4").run;
  assert.equal((await run(record)).status, "success");
  assert.equal(puts(cr).at(-1).body.primaryEmail, "stored@example.com");
  assert.equal(record.properties.last_sync_error, "Synced; not sent (unreadable value): ucaba_email_address");
});

test("[B4][7.2] 12/02 Zeke (Q-058): BCBA primary email from ucaba_email_address: the expected BCBA workflow triggers (check-triggers --expected) list ucaba_email_address, and (Zeke 12/14) email; the BT/RBT keeps email", async () => {
  const { expectedTriggerProperties } = await import("../../../scripts/check-triggers.mjs");
  const expected = expectedTriggerProperties();
  assert.equal(expected.bcba.includes("ucaba_email_address"), true);
  assert.equal(expected.bcba.includes("email"), true);
  assert.equal(expected.btRbt.includes("email"), true);
});
