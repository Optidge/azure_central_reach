// Row 6.4 (B9, BR16; T9 held 2026-11-23, see the last tests): the employee personal email, CentralReach Meta 138069 (type `input`).
// Decision 50 (2026-11-23): on the BCBA and on the BT/RBT it is the record's own HubSpot
// `personal_email` ("Personal Email (backup only, never emailed)"); `email` stays the primary
// email only (decision 49). The linked Contact is not read for it (decision 42), and the portal
// table holds no BCBA -> Contact type. A blank `personal_email` never clears 138069 (11/26 Zeke:
// left out, not sent, not cleared, saved hash kept); a filled one that fails the format check is
// kept the same way and named in last_sync_error (Q8, 12/09; was `error`, decision 43); a
// missing `personal_email` key is a failed read (row 4.18,
// src/tests/smoke/stage4EmployeeMissingKeys.test.mjs covers every mapped key).
// Only HubSpot is faked. The mapper, the validator, the hash, cosmosState.mjs (in-memory
// container) and centralReachClient.mjs (fake HTTP adapter) are real. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import { CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS } from "../../constants/centralReach.mjs";
import { HUBSPOT_EMPLOYEE_TYPES } from "../../constants/hubspot.mjs";
import { hubspotPortalSettings } from "../../lib/config.mjs";
import {
  employeeMappedProperties,
  employeeRequestProperties
} from "../../mappings/employees/employeeProperties.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import { expectedTriggerProperties } from "../../../scripts/check-triggers.mjs";
import {
  PRODUCTION_PORTAL,
  SANDBOX_PORTAL,
  employeeWorkflowDeps,
  hubspotAnswer
} from "./stage2Fakes.mjs";
import {
  METADATA_DELETE,
  METADATA_PUT,
  counters,
  linkedBcba,
  linkedBt,
  setup,
  stage3Bcba
} from "./stage3WorkerFakes.mjs";

const PERSONAL_EMAIL = CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.PERSONAL_EMAIL;
const SUMMARY = "Sync run summary.";

// Any association or Contact read the worker would make. Row 6.4 makes none.
function contactReadSpy() {
  const reads = [];
  return {
    reads,
    deps: {
      listAssociations: async (input) => {
        reads.push({ kind: "associations", input });
        return [];
      },
      getContactById: async (contactId, properties) => {
        reads.push({ kind: "contact", contactId });
        return hubspotAnswer({ id: contactId, properties: { email: "contact@example.com" } }, properties);
      }
    }
  };
}

function runBcba(record, { logs = [], extra = {} } = {}) {
  return runEmployeeSyncWorkflow(
    { recordId: record.properties.hs_object_id, employeeType: HUBSPOT_EMPLOYEE_TYPES.BCBA },
    { ...employeeWorkflowDeps({ record, logs }), ...extra }
  );
}

function runBt(record, { logs = [], extra = {} } = {}) {
  return runEmployeeSyncWorkflow(
    { recordId: record.properties.hs_object_id, employeeType: HUBSPOT_EMPLOYEE_TYPES.BT_RBT },
    { ...employeeWorkflowDeps({ record, logs }), ...extra }
  );
}

function changedFieldNames(logs) {
  return [...(logs.find((entry) => entry.message === SUMMARY)?.meta?.changedFieldNames || [])];
}

function personalEmailCalls(crCalls, name) {
  return crCalls.filter(
    (call) => call.name === name && Number(call.url.split("/").at(-1)) === PERSONAL_EMAIL
  );
}

// Only the BCBA sends 138069 (B9). The BT/RBT half (T9) is held, 2026-11-23.
const SIDES = [
  { id: "B9", label: "BCBA", linked: linkedBcba, run: runBcba, readerName: "getBcbaRecordById" }
];

for (const side of SIDES) {
  test(`[${side.id}][6.4] ${side.label}: Meta 138069 is the record's own personal_email, never its email, and no Contact is read`, async () => {
    const { container, cr } = setup();
    const record = side.linked(cr, {
      email: "work@example.com",
      personal_email: "pat.personal@example.com"
    });
    const spy = contactReadSpy();
    const count = counters({ container, cr, record });
    const start = count.mark();

    const result = await side.run(record, { extra: spy.deps });
    const done = count.since(start);

    assert.equal(result.status, "success");
    const puts = personalEmailCalls(done.crCalls, METADATA_PUT);
    assert.equal(puts.length, 1);
    assert.equal(JSON.stringify(puts[0].body).includes("pat.personal@example.com"), true);
    assert.equal(JSON.stringify(puts[0].body).includes("work@example.com"), false);
    assert.equal(JSON.stringify(done.crCalls).includes("contact@example.com"), false);
    assert.deepEqual(spy.reads, []);
  });

  test(`[${side.id}][6.4] ${side.label}: a change to personal_email alone updates field 138069 only and is one changed field`, async () => {
    const { container, cr } = setup();
    const record = side.linked(cr, { personal_email: "pat.personal@example.com" });
    await side.run(record);

    record.properties.personal_email = "pat.new@example.com";
    const logs = [];
    const count = counters({ container, cr, record });
    const start = count.mark();
    const result = await side.run(record, { logs });
    const done = count.since(start);

    assert.equal(result.status, "success");
    const metadataCalls = done.crCalls.filter(
      (call) => call.name === METADATA_PUT || call.name === METADATA_DELETE
    );
    assert.equal(metadataCalls.length, 1);
    assert.equal(Number(metadataCalls[0].url.split("/").at(-1)), PERSONAL_EMAIL);
    assert.equal(JSON.stringify(metadataCalls[0].body).includes("pat.new@example.com"), true);
    assert.deepEqual(changedFieldNames(logs), [`metadata.${PERSONAL_EMAIL}`]);
  });

  // 12/02 Zeke (Q-058): the BCBA primary email reads ucaba_email_address, so that is the change.
  test(`[${side.id}][6.4] ${side.label}: a change to the primary email (ucaba_email_address) alone does not touch field 138069`, async () => {
    const { container, cr } = setup();
    const record = side.linked(cr, {
      email: "work@example.com",
      ucaba_email_address: "work@unitedcareaba.com",
      personal_email: "pat.personal@example.com"
    });
    await side.run(record);

    record.properties.ucaba_email_address = "work.new@example.com";
    const count = counters({ container, cr, record });
    const start = count.mark();
    assert.equal((await side.run(record)).status, "success");
    const done = count.since(start);

    assert.equal(personalEmailCalls(done.crCalls, METADATA_PUT).length, 0);
    assert.equal(personalEmailCalls(done.crCalls, METADATA_DELETE).length, 0);
  });

  // 11/26 Zeke (final): a blank BCBA Personal Email never clears CentralReach 138069. Before
  // 11/26 a blank cleared a value the integration wrote before.
  test(`[${side.id}][6.4] 11/26 Zeke: ${side.label}: a blank personal_email after a written value sends no value and no clear for 138069, and is not a changed field`, async () => {
    const { container, cr } = setup();
    const record = side.linked(cr, { personal_email: "pat.personal@example.com" });
    await side.run(record);

    record.properties.personal_email = "";
    const logs = [];
    const count = counters({ container, cr, record });
    const start = count.mark();
    const result = await side.run(record, { logs });
    const done = count.since(start);

    assert.equal(["success", "noop"].includes(result.status), true, result.status);
    assert.equal(personalEmailCalls(done.crCalls, METADATA_DELETE).length, 0);
    assert.equal(personalEmailCalls(done.crCalls, METADATA_PUT).length, 0);
    assert.equal(changedFieldNames(logs).includes(`metadata.${PERSONAL_EMAIL}`), false);
  });

  test(`[${side.id}][6.4] 11/26 Zeke: ${side.label}: a blank personal_email next to another change sends that change and no clear for 138069; the run is not SYNC_STALE`, async () => {
    const { container, cr } = setup();
    const record = side.linked(cr, { personal_email: "pat.personal@example.com" });
    await side.run(record);

    record.properties.personal_email = "";
    record.properties.medicaid_id__ny = "NYM-1";
    const logs = [];
    const count = counters({ container, cr, record });
    const start = count.mark();
    const result = await side.run(record, { logs });
    const done = count.since(start);

    assert.equal(result.status, "success");
    assert.notEqual(record.properties.last_sync_error, "SYNC_STALE");
    assert.equal(personalEmailCalls(done.crCalls, METADATA_DELETE).length, 0);
    assert.equal(personalEmailCalls(done.crCalls, METADATA_PUT).length, 0);
    assert.equal(changedFieldNames(logs).length, 1, "the medicaid change only");
    assert.equal(changedFieldNames(logs).includes(`metadata.${PERSONAL_EMAIL}`), false);
  });

  test(`[${side.id}][6.4] 11/26 Zeke: ${side.label}: a personal_email blanked and then refilled with a new value sends the new value to 138069`, async () => {
    const { container, cr } = setup();
    const record = side.linked(cr, { personal_email: "pat.personal@example.com" });
    await side.run(record);
    record.properties.personal_email = "";
    await side.run(record);

    record.properties.personal_email = "pat.refilled@example.com";
    const count = counters({ container, cr, record });
    const start = count.mark();
    const result = await side.run(record);
    const done = count.since(start);

    assert.equal(result.status, "success");
    const puts = personalEmailCalls(done.crCalls, METADATA_PUT);
    assert.equal(puts.length, 1);
    assert.equal(JSON.stringify(puts[0].body).includes("pat.refilled@example.com"), true);
    assert.equal(personalEmailCalls(done.crCalls, METADATA_DELETE).length, 0);
  });

  test(`[${side.id}][6.4] ${side.label}: a blank personal_email with no saved copy sends no value and no clear for 138069`, async () => {
    const { container, cr } = setup();
    const record = side.linked(cr, { email: "work@example.com", personal_email: null });
    const count = counters({ container, cr, record });
    const start = count.mark();

    const result = await side.run(record);
    const done = count.since(start);

    assert.equal(result.status, "success");
    assert.equal(personalEmailCalls(done.crCalls, METADATA_PUT).length, 0);
    assert.equal(personalEmailCalls(done.crCalls, METADATA_DELETE).length, 0);
  });

  test(`[${side.id}][6.4] Q8 ${side.label}: a badly formed personal_email the integration wrote before is skipped: no PUT and no DELETE of 138069 (nothing else changed, so no CentralReach call), status success naming the property`, async () => {
    const { container, cr } = setup();
    const record = side.linked(cr, { personal_email: "pat.personal@example.com" });
    await side.run(record);

    record.properties.personal_email = "pat-at-home";
    const count = counters({ container, cr, record });
    const start = count.mark();
    const result = await side.run(record);
    const done = count.since(start);

    assert.notEqual(result.status, "error");
    assert.deepEqual(done.crCalls, []);
    assert.equal(record.properties.last_sync_status, "success");
    assert.equal(
      record.properties.last_sync_error,
      "Synced; not sent (unreadable value): personal_email"
    );
  });

  test(`[${side.id}][6.4] ${side.label}: an answer without the personal_email key is a failed read: error, no CentralReach call, no clear`, async () => {
    const { container, cr } = setup();
    const record = side.linked(cr, { personal_email: "pat.personal@example.com" });
    await side.run(record);

    const reader = async (id, type, names) => {
      const answer = hubspotAnswer(record.read(), names);
      delete answer.properties.personal_email;
      return answer;
    };
    const count = counters({ container, cr, record });
    const start = count.mark();
    const result = await side.run(record, { extra: { [side.readerName]: reader } });
    const done = count.since(start);

    assert.equal(result.status, "error");
    assert.deepEqual(done.crCalls, []);
    assert.equal(record.properties.last_sync_error, "Missing from the HubSpot answer: personal_email");
  });
}

test("[B9][6.4] 12/02 Zeke (Q-058): BCBA primary email from ucaba_email_address: the BCBA worker requests and maps personal_email, ucaba_email_address and (Zeke 12/14, the fall back) email once each", () => {
  const type = HUBSPOT_EMPLOYEE_TYPES.BCBA;
  for (const name of ["ucaba_email_address", "email", "personal_email"]) {
    assert.equal(employeeMappedProperties(type).includes(name), true, `${type} maps ${name}`);
    assert.equal(
      employeeRequestProperties(type).filter((requested) => requested === name).length,
      1,
      `${type} requests ${name} once`
    );
  }
});

test("[T9][6.4] T9 is held (2026-11-23): the BT/RBT request list has no personal_email and its payload carries no Meta 138069", async () => {
  const type = HUBSPOT_EMPLOYEE_TYPES.BT_RBT;
  assert.equal(employeeMappedProperties(type).includes("personal_email"), false);
  assert.equal(employeeRequestProperties(type).includes("personal_email"), false);
  const { container, cr } = setup();
  const record = linkedBt(cr, { email: "work@example.com", personal_email: "pat.personal@example.com" });
  const count = counters({ container, cr, record });
  const start = count.mark();
  const result = await runBt(record);
  const done = count.since(start);
  assert.equal(result.status, "success");
  assert.equal(JSON.stringify(done.crCalls).includes("pat.personal@example.com"), false);
  assert.equal(personalEmailCalls(done.crCalls, METADATA_PUT).length, 0);
});

test("[T9][6.4] the expected workflow triggers (check-triggers --expected, row 7.2) list personal_email for the BCBA; the BT/RBT half is held", () => {
  const expected = expectedTriggerProperties();
  assert.equal(expected.bcba.includes("personal_email"), true, "BCBA");
  assert.equal(expected.btRbt.includes("personal_email"), false, "BT/RBT (T9 held)");
});

test("[B9][6.4] the portal table holds no BCBA → Contact association type any more", () => {
  for (const portalId of [SANDBOX_PORTAL, PRODUCTION_PORTAL]) {
    assert.equal(Object.hasOwn(hubspotPortalSettings(portalId), "bcbaContactAssociationTypeId"), false);
  }
});

test("[B9][6.4] 12/02 Zeke (Q-058): BCBA primary email from ucaba_email_address: a new BCBA is created with personal_email in 138069 and ucaba_email_address as primaryEmail", async () => {
  const { container, cr } = setup();
  const record = stage3Bcba({
    employee_id: "",
    email: "pat.own@example.com",
    ucaba_email_address: "pat.work@unitedcareaba.com",
    personal_email: "pat.personal@example.com"
  });
  const count = counters({ container, cr, record });
  const start = count.mark();

  const result = await runBcba(record);
  const done = count.since(start);

  assert.equal(result.operation, "create");
  const puts = personalEmailCalls(done.crCalls, METADATA_PUT);
  assert.equal(puts.length, 1);
  assert.equal(JSON.stringify(puts[0].body).includes("pat.personal@example.com"), true);
  const post = done.crCalls.find((call) => call.name === "POST /contacts/employee");
  assert.equal(post.body.primaryEmail, "pat.work@unitedcareaba.com");
});
