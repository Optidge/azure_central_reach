// Q8 (Zeke 12/09, Message U; Change log D-2026-12-09-18): "skip only the bad field with a
// warning, and let the rest of the record sync." Confirmed answers: Q8-1 a (status stays
// success; last_sync_error names the property, never the value), Q8-2 a (a bad value in a field
// CentralReach requires to create the record fails the create as today and is skipped on an
// update), Q8-3 a (the Case state warning is also written to last_sync_error).
// Fields (scope q8-skip-bad-field-scope-2026-12-09.md, section 1): Case C-1 email, C-2 phone,
// C-3 phi_gender, C-6 phi_date_of_birth (create-required), C-7..C-11 metadata dates and hours;
// BCBA B-1 ucaba_email_address and B-6 date_of_birth (create-required), B-2 personal_email,
// B-3 employee_phone, B-4 state_home, B-5 gender_new; BT/RBT T-1 email and T-5 date_of_birth
// (create-required), T-2 employee_phone, T-3 state_home, T-4 gender.
// The trap: the employee update PUT replaces the whole CentralReach record (live check
// 2026-11-24), so a skipped phone, state or gender the integration wrote before must carry the
// value CentralReach holds, never null (a null would clear it), and BCBA 138069 must be neither
// sent nor deleted.
// Only HubSpot is faked. The mappers, the workers, cosmosState.mjs (in-memory container) and
// centralReachClient.mjs (fake HTTP adapter) are real. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import { unreadableValuesSkipped } from "../../constants/syncReasons.mjs";
import { CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS } from "../../constants/centralReach.mjs";
import { UNREADABLE_SKIP_WARNINGS } from "../../lib/fieldFormats.mjs";
import { sha256 } from "../../lib/hash.mjs";
import { keepSavedFieldHashes, keepUnwrittenCoreFields } from "../../lib/mappedState.mjs";
import { buildClientMetadata } from "../../mappings/client/buildClientMetadata.mjs";
import { buildClientPayload } from "../../mappings/client/buildClientPayload.mjs";
import { validateClientPayload } from "../../mappings/client/validateClientPayload.mjs";
import { buildEmployeePayload } from "../../mappings/employees/buildEmployeePayload.mjs";
import { runClientSyncWorkflow } from "../../workflows/clientSyncWorkflow.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import { caseDeps, metadataWriteCount } from "./laneDFakes.mjs";
import { employeeWorkflowDeps, workflowConfig } from "./stage2Fakes.mjs";
import {
  BCBA_LINK,
  BT_LINK,
  CASE_LINK,
  STAFF_LABEL,
  counters,
  seedStoredEmployee,
  setup,
  stage3Bcba,
  stage3Bt,
  stage3Case
} from "./stage3WorkerFakes.mjs";

const SUMMARY = "Sync run summary.";
const EMPLOYEE_PUT = "PUT /contacts/employee/{id}";
const EMPLOYEE_POST = "POST /contacts/employee";
const CLIENT_PUT = "PUT /contacts/client/{id}";
const CLIENT_POST = "POST /contacts/client";
const PERSONAL_EMAIL = CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.PERSONAL_EMAIL;

const sentence = (...names) => `Synced; not sent (unreadable value): ${names.join(", ")}`;

// Distinctive filled values no reader accepts. None may appear in a status, a log or a request.
const BAD = Object.freeze({
  phone: "555-01",
  email: "guardian-at-example",
  state: "Xanadu",
  gender: "Unknown-Zq",
  textDate: "02/30/1990",
  pickerDate: "2016-02-30",
  hours: "nine-ish"
});

const runCase = (record, logs = []) =>
  runClientSyncWorkflow({ dealId: "deal-1", source: "hubspotWorkflow" }, caseDeps({ record, logs }));
const runBt = (record, logs = []) =>
  runEmployeeSyncWorkflow({ recordId: "HS1", employeeType: "bt_rbt" }, employeeWorkflowDeps({ record, logs }));
const runBcba = (record, logs = []) =>
  runEmployeeSyncWorkflow({ recordId: "HS2", employeeType: "bcba" }, employeeWorkflowDeps({ record, logs }));

const lastCall = (cr, name) => cr.calls.filter((call) => call.name === name).at(-1);
const reasonCodeOf = (logs) => logs.find((entry) => entry.message === SUMMARY)?.meta?.reasonCode;

// One skip run: success, the sentence, the summary code, one warning per property naming it,
// and the bad value nowhere (HubSpot writes, logs, CentralReach requests).
async function assertSkip({ cr, record, run, properties, values }) {
  const logs = [];
  const result = await run(record, logs);
  assert.notEqual(result.status, "error", properties.join(","));
  assert.equal(record.properties.last_sync_status, "success");
  assert.equal(record.properties.last_sync_error, sentence(...[...properties].sort()));
  assert.equal(reasonCodeOf(logs), "UNREADABLE_VALUE_SKIPPED");
  for (const property of properties) {
    const warning = logs.find(
      (entry) => entry.meta?.property === property && /_unreadable_skipped$/.test(entry.meta?.code ?? "")
    );
    assert.ok(warning, `${property}: skip warning logged with the property name`);
  }
  for (const value of values) {
    assert.equal(JSON.stringify([record.writes, logs, cr.calls]).includes(value), false, `${value} never shown`);
  }
  return { result, logs };
}

// --- shared pieces ---

test("[Q8][D-2026-12-09-18] the skip sentence names properties only, sorted and without repeats, so every run builds the same text; nothing skipped gives \"\"", () => {
  assert.equal(unreadableValuesSkipped(["phone"]), "Synced; not sent (unreadable value): phone");
  assert.equal(
    unreadableValuesSkipped(["state_home", "employee_phone", "state_home"]),
    "Synced; not sent (unreadable value): employee_phone, state_home"
  );
  assert.equal(unreadableValuesSkipped([]), "");
  assert.equal(unreadableValuesSkipped(undefined), "");
  assert.deepEqual(UNREADABLE_SKIP_WARNINGS, {
    VALUE: "value_unreadable_skipped",
    DATE: "date_unreadable_skipped"
  });
});

test("[Q8][T4][3.13] keepUnwrittenCoreFields: a skipped core field written before carries the held value; a blank one written before is still cleared (rule 5.8 unchanged)", () => {
  const saved = { "employee.phoneCell": sha256("2125550103"), "employee.gender": sha256("Male") };
  const held = { phoneCell: "5185550100", gender: "Female" };
  const payload = { phoneCell: null, gender: null };
  assert.deepEqual(keepUnwrittenCoreFields(payload, saved, held, ["phoneCell"]), {
    phoneCell: "5185550100",
    gender: null
  });
  // No skipped list: exactly as before Q8.
  assert.deepEqual(keepUnwrittenCoreFields(payload, saved, held), { phoneCell: null, gender: null });
  // A skipped field the read does not hold is left out (updateBodyFromRead never invents it).
  assert.equal(Object.hasOwn(keepUnwrittenCoreFields(payload, saved, {}, ["phoneCell"]), "phoneCell"), false);
});

test("[Q8][3.18] keepSavedFieldHashes keeps the saved hash of a full field name and leaves the others as computed", () => {
  const next = { "core.PhoneCell": sha256("null"), "core.City": sha256("Troy") };
  const saved = { "core.PhoneCell": sha256("2125550101"), "core.City": sha256("Albany") };
  assert.deepEqual(keepSavedFieldHashes(next, saved, ["core.PhoneCell", "core.DateOfBirth"]), {
    "core.PhoneCell": sha256("2125550101"),
    "core.City": sha256("Troy")
  });
});

test("[Q8][C8][T4][B7] the mappers name the core keys of unreadable values (date of birth included) and the Case metadata field IDs they left out", () => {
  const bt = buildEmployeePayload({
    record: { id: "HS9", properties: { hs_object_id: "HS9", employee_phone: BAD.phone, gender: BAD.gender, date_of_birth: BAD.textDate } },
    employeeType: "bt_rbt",
    config: workflowConfig()
  });
  assert.deepEqual([...bt.unreadableCoreFields].sort(), ["dateOfBirth", "gender", "phoneCell"]);
  const bcba = buildEmployeePayload({
    record: { id: "HS9", properties: { hs_object_id: "HS9", ucaba_email_address: BAD.email, state_home: BAD.state, gender_new: BAD.gender, personal_email: BAD.email } },
    employeeType: "bcba",
    config: workflowConfig()
  });
  assert.deepEqual([...bcba.unreadableCoreFields].sort(), ["gender", "primaryEmail", "stateProvince"]);
  assert.equal(bcba.keepFieldIds.includes(PERSONAL_EMAIL), true);
  assert.equal(Object.hasOwn(bcba.metadataValues, PERSONAL_EMAIL), false);

  const casePayload = buildClientPayload({
    deal: { id: "deal-1", properties: { phone: BAD.phone, email: BAD.email, phi_gender: BAD.gender, phi_date_of_birth: BAD.pickerDate } }
  });
  assert.deepEqual([...casePayload.unreadableCoreFields].sort(), ["DateOfBirth", "Gender", "PhoneCell", "PrimaryEmail"]);

  const metadata = buildClientMetadata({
    deal: {
      id: "deal-1",
      properties: {
        ongoing_auth_period_start_date: BAD.pickerDate,
        most_recent_asd_diagnosis_date_1: BAD.pickerDate,
        most_recent_asd_diagnosis_date_medicaid: BAD.pickerDate,
        phi__policy_holder_dob: BAD.pickerDate,
        bt_rbt_2_work_schedule: BAD.hours,
        primary_bt_2__record_id__for_automation: "7002"
      }
    },
    portalId: "1"
  });
  assert.deepEqual([...metadata.skippedFieldIds].sort(), [131195, 134331, 134672, 137667, 138701]);
  for (const id of [131195, 134331, 134672, 137667, 138701]) {
    assert.equal(Object.hasOwn(metadata.metadataValues, String(id)), false, String(id));
  }
  const codes = metadata.warnings.filter((item) => /_unreadable_skipped$/.test(item.code));
  assert.deepEqual(
    codes.map((item) => `${item.code}:${item.property}`).sort(),
    [
      "date_unreadable_skipped:most_recent_asd_diagnosis_date_1",
      "date_unreadable_skipped:most_recent_asd_diagnosis_date_medicaid",
      "date_unreadable_skipped:ongoing_auth_period_start_date",
      "date_unreadable_skipped:phi__policy_holder_dob",
      "value_unreadable_skipped:bt_rbt_2_work_schedule"
    ]
  );
});

test("[Q8][C9][1.4] validateClientPayload: an unreadable date of birth fails a create and is not an error on an update", () => {
  const payload = { FirstName: "A", LastName: "B", dateOfBirthStatus: "unreadable" };
  assert.deepEqual(validateClientPayload(payload).errors, ["Unreadable date: phi_date_of_birth"]);
  assert.equal(validateClientPayload(payload, { linked: true }).isValid, true);
});

// --- employees: the trap, every skippable field, the five create-required fields ---

const EMPLOYEE_SIDES = [
  {
    id: "T",
    label: "BT/RBT",
    contactId: "5001",
    externalSystemId: "1000001",
    link: BT_LINK,
    run: runBt,
    record: (properties) => stage3Bt({ employee_id: "5001", ...properties }),
    createRecord: (properties) => stage3Bt(properties),
    props: { phone: "employee_phone", state: "state_home", gender: "gender", email: "email", dob: "date_of_birth" },
    good: { employee_phone: "2125550103", state_home: "CO", gender: "male", email: "alex@example.com" }
  },
  {
    id: "B",
    label: "BCBA",
    contactId: "5002",
    externalSystemId: "1000002",
    link: BCBA_LINK,
    run: runBcba,
    record: (properties) => stage3Bcba(properties),
    createRecord: (properties) =>
      stage3Bcba({ employee_id: "", email: "pat@uca.example", ucaba_email_address: "pat@unitedcareaba.com", ...properties }),
    props: { phone: "employee_phone", state: "state_home", gender: "gender_new", email: "ucaba_email_address", dob: "date_of_birth" },
    good: { employee_phone: "2125550104", state_home: "CO", gender_new: "Male", ucaba_email_address: "pat@unitedcareaba.com" }
  }
];

// The values seedStoredEmployee gives the CentralReach employee (STORED_EMPLOYEE), which the fake
// PUT never overwrites: a value equal to one of these was sent back from the read.
const HELD = Object.freeze({
  phoneCell: "5185550100",
  stateProvince: "NY",
  gender: "Female",
  primaryEmail: "stored@example.com",
  dateOfBirth: "1988-04-09T00:00:00.000Z"
});

function linkedEmployee(side, properties = {}) {
  const { container, cr } = setup();
  seedStoredEmployee(cr, side.contactId, side.externalSystemId);
  const record = side.record({ ...side.good, ...properties });
  return { container, cr, record };
}

for (const side of EMPLOYEE_SIDES) {
  const fields = [
    [side.props.phone, BAD.phone, "phoneCell"],
    [side.props.state, BAD.state, "stateProvince"],
    [side.props.gender, BAD.gender, "gender"],
    [side.props.email, BAD.email, "primaryEmail"],
    [side.props.dob, BAD.textDate, "dateOfBirth"]
  ];

  test(`[Q8][${side.id}][3.13] ${side.label} update, THE TRAP: a phone, state or gender the integration wrote before, now unreadable, is sent back as CentralReach holds it (never null); the paired edit syncs; status success`, async () => {
    for (const [property, value, coreField] of fields.slice(0, 3)) {
      const { cr, record } = linkedEmployee(side);
      assert.equal((await side.run(record)).status, "success", `${property}: first run writes it`);
      assert.equal(lastCall(cr, EMPLOYEE_PUT).body[coreField] !== HELD[coreField], true, `${property}: HubSpot value was sent`);

      record.properties[property] = value;
      record.properties.first_name = "Renamed";
      await assertSkip({ cr, record, run: side.run, properties: [property], values: [value] });
      const put = lastCall(cr, EMPLOYEE_PUT);
      assert.equal(put.body[coreField], HELD[coreField], `${property}: held value, not null`);
      assert.equal(put.body.firstName, "Renamed", `${property}: the rest of the record syncs`);
    }
  });

  test(`[Q8][${side.id}][1.4][1.10] ${side.label} update: an unreadable primary email or date of birth (create-required) is skipped on an update; CentralReach keeps its value; the paired edit syncs`, async () => {
    for (const [property, value, coreField] of fields.slice(3)) {
      const { cr, record } = linkedEmployee(side);
      assert.equal((await side.run(record)).status, "success");
      record.properties[property] = value;
      record.properties.last_name = "Changed";
      await assertSkip({ cr, record, run: side.run, properties: [property], values: [value] });
      const put = lastCall(cr, EMPLOYEE_PUT);
      assert.equal(put.body[coreField], HELD[coreField], property);
      assert.equal(put.body.lastName, "Changed", property);
    }
  });

  test(`[Q8][${side.id}][1.4][1.10] ${side.label} create: an unreadable primary email or date of birth creates nothing: error naming the property (a BCBA email: skipped, no create signal)`, async () => {
    for (const [property, value, , reason] of [
      [side.props.email, BAD.email, null, `Unreadable value: ${side.props.email}`],
      [side.props.dob, BAD.textDate, null, `Unreadable date: ${side.props.dob}`]
    ]) {
      const { cr } = setup();
      const record = side.createRecord({ [property]: value });
      const result = await side.run(record);
      // 12/22: a bad ucaba_email_address is not the BCBA's create signal, so nothing is created.
      if (property === "ucaba_email_address") {
        assert.equal(result.reason, "entry_not_yes");
        assert.deepEqual(cr.calls, []);
        continue;
      }
      assert.equal(result.status, "error", property);
      assert.equal(cr.count(EMPLOYEE_POST), 0, property);
      assert.deepEqual(cr.writes(), [], property);
      assert.equal(record.properties.last_sync_error, reason, property);
    }
  });

  test(`[Q8][${side.id}][5.9] ${side.label} create: an unreadable phone, state and gender together are skipped (sent as nothing), the employee is created, all three named`, async () => {
    const { cr } = setup();
    const record = side.createRecord({
      [side.props.phone]: BAD.phone,
      [side.props.state]: BAD.state,
      [side.props.gender]: BAD.gender
    });
    await assertSkip({
      cr,
      record,
      run: side.run,
      properties: [side.props.phone, side.props.state, side.props.gender],
      values: [BAD.phone, BAD.state, BAD.gender]
    });
    const post = lastCall(cr, EMPLOYEE_POST);
    assert.equal(post.body.phoneCell, null);
    assert.equal(post.body.stateProvince, null);
    assert.equal(post.body.gender, null);
  });

  test(`[Q8][${side.id}][3.7][3.18] ${side.label}: the warning is stable: the next run with the same bad value is a noop (no CentralReach call, no HubSpot write, no link record write)`, async () => {
    const { container, cr, record } = linkedEmployee(side);
    await side.run(record);
    record.properties[side.props.phone] = BAD.phone;
    record.properties.first_name = "Renamed";
    await assertSkip({ cr, record, run: side.run, properties: [side.props.phone], values: [BAD.phone] });

    const count = counters({ container, cr, record });
    const start = count.mark();
    const logs = [];
    const result = await side.run(record, logs);
    const done = count.since(start);
    assert.equal(result.status, "noop");
    assert.deepEqual(done.crCalls, []);
    assert.deepEqual(done.hubspotWrites, []);
    assert.deepEqual(done.stateWrites, []);
    assert.equal(record.properties.last_sync_error, sentence(side.props.phone));
    assert.equal(reasonCodeOf(logs), "UNREADABLE_VALUE_SKIPPED");
  });

  test(`[Q8][${side.id}][3.13][3.18] ${side.label}: bad value, then blank in HubSpot: the saved hash was kept, so the clear is sent (null) as for any written field`, async () => {
    const { cr, record } = linkedEmployee(side);
    await side.run(record);
    record.properties[side.props.phone] = BAD.phone;
    record.properties.first_name = "Renamed";
    await side.run(record);

    record.properties[side.props.phone] = "";
    assert.equal((await side.run(record)).status, "success");
    assert.equal(lastCall(cr, EMPLOYEE_PUT).body.phoneCell, null);
    assert.equal(record.properties.last_sync_error, "");
  });

  test(`[Q8][${side.id}][5.9] ${side.label}: bad value fixed to a new good value: the value is sent and the sentence goes back to ""`, async () => {
    const { cr, record } = linkedEmployee(side);
    await side.run(record);
    record.properties[side.props.phone] = BAD.phone;
    await side.run(record);
    assert.equal(record.properties.last_sync_error, sentence(side.props.phone));

    record.properties[side.props.phone] = "(212) 555-0199";
    assert.equal((await side.run(record)).status, "success");
    assert.equal(lastCall(cr, EMPLOYEE_PUT).body.phoneCell, "2125550199");
    assert.equal(record.properties.last_sync_status, "success");
    assert.equal(record.properties.last_sync_error, "");
  });

  test(`[Q8][${side.id}] ${side.label}: with no bad value the run is as before Q8: last_sync_error "" and no summary reason code`, async () => {
    const { record } = linkedEmployee(side);
    const logs = [];
    assert.equal((await side.run(record, logs)).status, "success");
    assert.equal(record.properties.last_sync_error, "");
    assert.equal(reasonCodeOf(logs), null);
  });

  test(`[Q8][${side.id}][3.13] ${side.label} update: a skipped phone, state or gender the read has no key for ends CR_EMPLOYEE_READ_FAILED: error, GET only, no PUT (a key left out of the PUT is cleared)`, async () => {
    for (const [property, value, coreField] of fields.slice(0, 3)) {
      const { cr, record } = linkedEmployee(side);
      assert.equal((await side.run(record)).status, "success", `${property}: first run writes it`);
      delete cr.employees.get(side.contactId)[coreField];

      record.properties[property] = value;
      record.properties.first_name = "Renamed";
      const start = cr.calls.length;
      const logs = [];
      const result = await side.run(record, logs);
      const calls = cr.calls.slice(start).map((call) => call.name);
      assert.equal(result.status, "error", property);
      assert.equal(reasonCodeOf(logs), "CR_EMPLOYEE_READ_FAILED", property);
      assert.equal(calls.includes(EMPLOYEE_PUT), false, `${property}: no PUT`);
      assert.equal(calls.includes(EMPLOYEE_POST), false, `${property}: no POST`);
      assert.equal(JSON.stringify([record.writes, logs, cr.calls]).includes(value), false, `${property}: value never shown`);
    }
  });
}

test("[Q8][B9][6.4] BCBA personal_email written before, now unreadable, with a paired edit: 138069 is neither sent nor deleted, the rest syncs, status success", async () => {
  const side = EMPLOYEE_SIDES[1];
  const { cr, record } = linkedEmployee(side, { personal_email: "pat.home@example.com" });
  await side.run(record);
  assert.equal(metadataWriteCount(cr, PERSONAL_EMAIL, "PUT"), 1, "first run writes 138069");

  record.properties.personal_email = BAD.email;
  record.properties.first_name = "Renamed";
  await assertSkip({ cr, record, run: side.run, properties: ["personal_email"], values: [BAD.email] });
  assert.equal(metadataWriteCount(cr, PERSONAL_EMAIL, "PUT"), 1, "not sent again");
  assert.equal(metadataWriteCount(cr, PERSONAL_EMAIL, "CLEAR"), 0, "not cleared");
  assert.equal(lastCall(cr, EMPLOYEE_PUT).body.firstName, "Renamed");
});

// --- the Case ---

// A CentralReach client holding its own core values (the client read of item B21), so a value
// sent back from the read can be told apart from the HubSpot value.
const HELD_CLIENT = Object.freeze({
  gender: "Female",
  dateOfBirth: "2016-05-05T00:00:00",
  primaryEmail: "held@example.com",
  phoneCell: "2125559999",
  city: "Albany"
});

function linkedClient(properties = {}) {
  const { container, cr } = setup();
  cr.clients.set("2001", { contactId: "2001", externalSystemId: "deal-1", ...HELD_CLIENT });
  cr.labels.set("2001", [STAFF_LABEL]);
  const record = stage3Case({
    client_id_number: "2001",
    phone: "2125550101",
    email: "g@example.com",
    stateregion: "NY",
    location_city: "Troy",
    most_recent_asd_diagnosis_date_1: "2020-01-05",
    ...properties
  });
  return { container, cr, record };
}

const CASE_CORE = [
  ["phone", BAD.phone, "PhoneCell", HELD_CLIENT.phoneCell],
  ["email", BAD.email, "PrimaryEmail", HELD_CLIENT.primaryEmail],
  ["phi_gender", BAD.gender, "Gender", HELD_CLIENT.gender],
  ["phi_date_of_birth", BAD.pickerDate, "DateOfBirth", "2016-05-05T00:00:00.000Z"]
];

test("[Q8][C8][C6][C4][C9][4.1] Case update: an unreadable phone, email, gender or date of birth is skipped: the PUT carries CentralReach's own value, the paired edit (City) syncs, status success", async () => {
  for (const [property, value, field, held] of CASE_CORE) {
    const { container, cr, record } = linkedClient();
    assert.equal((await runCase(record)).status, "success", `${property}: first run`);
    record.properties[property] = value;
    record.properties.location_city = "Schenectady";
    await assertSkip({ cr, record, run: runCase, properties: [property], values: [value] });
    const put = lastCall(cr, CLIENT_PUT);
    assert.equal(put.body[field], held, property);
    assert.equal(put.body.City, "Schenectady", property);

    // Silent repeat: the core hash keep (core.<Field> from unreadableCoreFields) means the second
    // run with the same bad value changes nothing: no CentralReach call, no HubSpot write.
    const count = counters({ container, cr, record });
    const start = count.mark();
    const repeat = await runCase(record);
    const done = count.since(start);
    assert.equal(repeat.status, "noop", `${property}: repeat is a noop`);
    assert.deepEqual(done.crCalls, [], `${property}: repeat makes no CentralReach call`);
    assert.deepEqual(done.hubspotWrites, [], `${property}: repeat makes no HubSpot write`);
    assert.deepEqual(done.stateWrites, [], `${property}: repeat makes no state write`);
  }
});

test("[Q8][C8][C6][C4][C9][4.1] Case update, bad value only (no paired edit): after a clean run, an unreadable phone, email, gender or date of birth changes nothing: noop, no CentralReach call, no HubSpot write, no state write", async () => {
  for (const [property, value] of CASE_CORE) {
    const { container, cr, record } = linkedClient();
    assert.equal((await runCase(record)).status, "success", `${property}: first run`);
    record.properties[property] = value;
    const count = counters({ container, cr, record });
    const start = count.mark();
    const bad = await runCase(record);
    const done = count.since(start);
    assert.equal(bad.status, "noop", `${property}: bad-only run is a noop`);
    assert.deepEqual(done.crCalls, [], `${property}: bad-only run makes no CentralReach call`);
    // The only HubSpot write is the sync status note naming the skipped property.
    const STATUS_KEYS = ["integration_last_write", "last_sync_at", "last_sync_error", "last_sync_status", "updated_by_integration"];
    for (const write of done.hubspotWrites) {
      assert.deepEqual(Object.keys(write).sort(), STATUS_KEYS, `${property}: bad-only run writes only the status note`);
      assert.equal(write.last_sync_error, sentence(property), `${property}: status note names the skipped property`);
    }
    assert.deepEqual(done.stateWrites, [], `${property}: bad-only run makes no state write`);
  }
});

test("[Q8][C9][1.4] Case create: an unreadable date of birth still fails the create: error, no POST, \"Unreadable date: phi_date_of_birth\"", async () => {
  const { cr } = setup();
  const record = stage3Case({ phi_date_of_birth: BAD.pickerDate });
  const result = await runCase(record);
  assert.equal(result.status, "error");
  assert.equal(cr.count(CLIENT_POST), 0);
  assert.deepEqual(cr.writes(), []);
  assert.equal(record.properties.last_sync_error, "Unreadable date: phi_date_of_birth");
});

const CASE_METADATA = [
  ["ongoing_auth_period_start_date", BAD.pickerDate, 134672],
  ["ongoing_autrh_period_end_date", BAD.pickerDate, 134672],
  ["most_recent_asd_diagnosis_date_1", BAD.pickerDate, 131195],
  ["most_recent_asd_diagnosis_date_medicaid", BAD.pickerDate, 138701],
  ["phi__policy_holder_dob", BAD.pickerDate, 137667],
  ["hours_bt_work_schedule_1", BAD.hours, 134331],
  ["bt_rbt_2_work_schedule", BAD.hours, 134331]
];

test("[Q8][C23][C34][C20][4.6][4.8][4.12] Case update: each unreadable metadata date or hours input written before is skipped: that field is neither sent nor cleared, the paired edit syncs, status success", async () => {
  for (const [property, value, fieldId] of CASE_METADATA) {
    const good = {
      ongoing_auth_period_start_date: "2026-01-15",
      ongoing_autrh_period_end_date: "2026-07-14",
      most_recent_asd_diagnosis_date_medicaid: "2020-02-06",
      phi__policy_holder_dob: "1980-03-07",
      hours_bt_work_schedule_1: "10",
      bt_rbt_2_work_schedule: "5",
      primary_bt_2__record_id__for_automation: "7002"
    };
    const { cr, record } = linkedClient(good);
    assert.equal((await runCase(record)).status, "success", `${property}: first run`);
    assert.equal(metadataWriteCount(cr, fieldId, "PUT"), 1, `${property}: written before`);

    record.properties[property] = value;
    record.properties.location_city = "Schenectady";
    await assertSkip({ cr, record, run: runCase, properties: [property], values: [value] });
    assert.equal(metadataWriteCount(cr, fieldId, "PUT"), 1, `${property}: not sent`);
    assert.equal(metadataWriteCount(cr, fieldId, "CLEAR"), 0, `${property}: not cleared`);
    assert.equal(lastCall(cr, CLIENT_PUT).body.City, "Schenectady", `${property}: the rest syncs`);
  }
});

test("[Q8][C34][3.13][3.18] Case: an unreadable metadata date, then blank in HubSpot: the saved hash was kept, so the clear is sent", async () => {
  const { cr, record } = linkedClient();
  await runCase(record);
  record.properties.most_recent_asd_diagnosis_date_1 = BAD.pickerDate;
  await runCase(record);
  assert.equal(metadataWriteCount(cr, 131195, "CLEAR"), 0);

  record.properties.most_recent_asd_diagnosis_date_1 = "";
  assert.equal((await runCase(record)).status, "success");
  assert.equal(metadataWriteCount(cr, 131195, "CLEAR"), 1);
  assert.equal(record.properties.last_sync_error, "");
});

test("[Q8][C8][3.7] Case: the warning is stable: the next run with the same bad value is a noop (no CentralReach call, no HubSpot write, no link record write)", async () => {
  const { container, cr, record } = linkedClient();
  await runCase(record);
  record.properties.phone = BAD.phone;
  record.properties.location_city = "Schenectady";
  await assertSkip({ cr, record, run: runCase, properties: ["phone"], values: [BAD.phone] });

  const count = counters({ container, cr, record });
  const start = count.mark();
  const logs = [];
  const result = await runCase(record, logs);
  const done = count.since(start);
  assert.equal(result.status, "noop");
  assert.deepEqual(done.crCalls, []);
  assert.deepEqual(done.hubspotWrites, []);
  assert.deepEqual(done.stateWrites, []);
  assert.equal(record.properties.last_sync_error, sentence("phone"));
  assert.equal(reasonCodeOf(logs), "UNREADABLE_VALUE_SKIPPED");
  assert.equal(container.get(CASE_LINK.pk, CASE_LINK.id)?.data?.clean, true);
});

test("[Q8][C8][4.1] Case: bad phone fixed to a new good value: sent, the sentence goes back to \"\"", async () => {
  const { cr, record } = linkedClient();
  await runCase(record);
  record.properties.phone = BAD.phone;
  await runCase(record);
  record.properties.phone = "212.555.0188";
  assert.equal((await runCase(record)).status, "success");
  assert.equal(lastCall(cr, CLIENT_PUT).body.PhoneCell, "2125550188");
  assert.equal(record.properties.last_sync_error, "");
});

test("[Q8-3][C8][4.1] Case: the stateregion fallback warning is also written to last_sync_error (with location and with no fallback), together with another skip, names sorted", async () => {
  for (const location of ["New York", ""]) {
    const { cr } = setup();
    const record = stage3Case({ stateregion: BAD.state, location });
    const logs = [];
    assert.equal((await runCase(record, logs)).status, "success", location);
    assert.equal(record.properties.last_sync_status, "success", location);
    assert.equal(record.properties.last_sync_error, sentence("stateregion"), location);
    assert.equal(reasonCodeOf(logs), "UNREADABLE_VALUE_SKIPPED", location);
    assert.equal(JSON.stringify([record.writes, logs, cr.calls]).includes(BAD.state), false);
  }
  const { cr } = setup();
  const record = stage3Case({ stateregion: BAD.state, location: "New York", phone: BAD.phone });
  assert.equal((await runCase(record)).status, "success");
  assert.equal(record.properties.last_sync_error, sentence("phone", "stateregion"));
  assert.equal(lastCall(cr, CLIENT_POST).body.StateProvince, "NY");
});

test("[Q8][C8] Case: with no bad value the run is as before Q8: last_sync_error \"\" and no summary reason code", async () => {
  const { record } = linkedClient();
  const logs = [];
  assert.equal((await runCase(record, logs)).status, "success");
  assert.equal(record.properties.last_sync_error, "");
  assert.equal(reasonCodeOf(logs), null);
});
