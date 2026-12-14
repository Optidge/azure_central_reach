// Row 1.10 (owner's decision 2026-11-21): "any field on the requirements matrix needs to be pushed
// from hubspot to central reach when updated". A linked employee update sends HubSpot's primary
// email (BT/RBT `email`, BCBA `ucaba_email_address` since 12/02 Zeke, Q-058; `email` only on a create or a placeholder held Inactive, Zeke 12/14) like any other mapped core field, and the
// email takes part in the changed-field comparison. A blank HubSpot email never clears the email
// CentralReach holds: the stored one is sent back. A filled bad email: Q8 (12/09) skips it on an
// update (the stored one is sent back) and still ends a create as `error`. A CentralReach refusal of the update (for example an email another contact holds) ends as
// `error` through the normal CentralReach failure sorting (every 4xx except 401, 408 and 429).
// Since decision 50 Meta 138069 reads `personal_email` on both employee types, so an `email`
// change counts the primary email only. Only HubSpot is faked. The mapper, the worker, cosmosState.mjs (in-memory container) and
// centralReachClient.mjs (fake HTTP adapter) are real. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import { mappedKeysMatchRead } from "../../lib/mappedState.mjs";
import { employeeWorkflowDeps, httpError } from "./stage2Fakes.mjs";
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
      stage3Bcba({ email: "pat@uca.example", ucaba_email_address: "pat@uca.example", ...properties }),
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

for (const side of SIDES) {
  test(`[${side.id}][1.10] ${side.label} update: a changed ${side.emailProperty} is sent to CentralReach and counted as a changed field`, async () => {
    const { cr } = linkedSide(side);
    const record = side.record({ [side.emailProperty]: "first@example.com" });
    assert.equal((await side.run(record)).status, "success");
    assert.equal(puts(cr).at(-1).body.primaryEmail, "first@example.com");

    record.properties[side.emailProperty] = " Changed@Example.com ";
    const logs = [];
    assert.equal((await side.run(record, logs)).status, "success");
    assert.equal(puts(cr).length, 2, "the changed email alone sends an update");
    assert.equal(puts(cr).at(-1).body.primaryEmail, "changed@example.com");
    assert.equal(puts(cr).at(-1).body.externalSystemId, side.externalSystemId);
    assert.deepEqual([...summaryOf(logs).changedFieldNames].sort(), side.changedFields);

    const before = cr.calls.length;
    await side.run(record);
    assert.equal(puts(cr).length, 2, "no change: no update");
    assert.equal(cr.calls.length, before, "no change: no CentralReach call");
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

  test(`[${side.id}][1.10] ${side.label} update: CentralReach refusing the new email (a 400 or 409, as for an email another contact holds) ends as error`, async () => {
    for (const status of [400, 409]) {
      const { cr } = linkedSide(side);
      const record = side.record({ [side.emailProperty]: "first@example.com" });
      assert.equal((await side.run(record)).status, "success");

      record.properties[side.emailProperty] = "taken@example.com";
      cr.fail(EMPLOYEE_PUT, httpError(status, { data: { message: "Email already in use" } }));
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

test("[B4][1.10] 12/02 Zeke (Q-058): BCBA primary email from ucaba_email_address: with both filled and different, ucaba_email_address is sent and email is not", async () => {
  const { cr } = setup();
  seedStoredEmployee(cr, "5002", "1000002");
  const record = stage3Bcba({ email: "own@uca.example", ucaba_email_address: "work@uca.example" });
  const run = SIDES.find((side) => side.id === "B4").run;
  assert.equal((await run(record)).status, "success");
  assert.equal(puts(cr).at(-1).body.primaryEmail, "work@uca.example");
});

test("[B4][1.10] 12/02 Zeke (Q-058): BCBA primary email from ucaba_email_address: with ucaba_email_address filled, a change to email alone sends no update", async () => {
  const { cr } = setup();
  seedStoredEmployee(cr, "5002", "1000002");
  const record = stage3Bcba({ email: "own@uca.example", ucaba_email_address: "work@uca.example" });
  const run = SIDES.find((side) => side.id === "B4").run;
  assert.equal((await run(record)).status, "success");
  const before = cr.calls.length;

  record.properties.email = "changed@uca.example";
  await run(record);
  assert.equal(puts(cr).length, 1, "email is not read for the BCBA");
  assert.equal(cr.calls.length, before, "no CentralReach call");
});

test("[B4][1.10] Zeke 12/14 (review S1): a linked BCBA the integration did not create as a placeholder: a blank ucaba_email_address never sends `email`; a change to `email` sends nothing; a valid ucaba_email_address is sent", async () => {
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

  record.properties.ucaba_email_address = " Work@UCA.example ";
  assert.equal((await run(record)).status, "success");
  assert.equal(puts(cr).length, 2);
  assert.equal(puts(cr).at(-1).body.primaryEmail, "work@uca.example");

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
