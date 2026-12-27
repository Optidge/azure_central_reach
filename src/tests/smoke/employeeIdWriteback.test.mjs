// 12/11 Zeke (BB4 follow-up 1, BB5 QA a): the CentralReach ContactId of a BCBA or BT/RBT is written
// into the HubSpot property employee_id after every successful create; on a later run only while
// employee_id is blank; a different value already in HubSpot is never written over (a warning is
// logged, names and codes only, BR21) and the run goes on. Cases are not in scope.
// Only HubSpot is faked. The mapper, the validator, the hash, cosmosState.mjs (in-memory
// container) and centralReachClient.mjs (fake HTTP adapter) are real. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import {
  CR_ID_DIFFERS_WARNING,
  runEmployeeSyncWorkflow
} from "../../workflows/employeeSyncWorkflow.mjs";
import {
  BCBA_PROPERTIES,
  BT_RBT_PROPERTIES,
  employeeMappedProperties
} from "../../mappings/employees/employeeProperties.mjs";
import { employeeWorkflowDeps, httpError } from "./stage2Fakes.mjs";
import {
  BCBA_LINK,
  BT_LINK,
  seedEmployee,
  setup,
  stage3Bcba,
  stage3Bt
} from "./stage3WorkerFakes.mjs";

const EMPLOYEE_POST = "POST /contacts/employee";
const CR_ID = "employee_id";

// One unlinked record per employee type: employee_id blank, nothing in Cosmos.
const TYPES = [
  {
    name: "BT/RBT",
    recordId: "HS1",
    employeeType: "bt_rbt",
    link: BT_LINK,
    linkProperty: "central_reach_link_to_rt_rbt",
    newRecord: () => stage3Bt({ employee_id: "" })
  },
  {
    name: "BCBA",
    recordId: "HS2",
    employeeType: "bcba",
    link: BCBA_LINK,
    linkProperty: "central_reach_record_link",
    newRecord: () =>
      stage3Bcba({ employee_id: "", email: "pat@uca.example", ucaba_email_address: "pat@unitedcareaba.com" })
  }
];

function run(type, record, overrides = {}, logs = []) {
  return runEmployeeSyncWorkflow(
    { recordId: type.recordId, employeeType: type.employeeType },
    { ...employeeWorkflowDeps({ record, logs }), ...overrides }
  );
}

function savedLink(container, key) {
  return container.get(key.pk, key.id)?.data || null;
}

function hubspotError(status) {
  return Object.assign(httpError(status), { provider: "hubspot" });
}

const writesOf = (record, name) => record.writes.filter((patch) => Object.hasOwn(patch, name));

for (const type of TYPES) {
  test(`[BB5-QA-a] ${type.name}: after a create the CentralReach ContactId is written into employee_id`, async () => {
    const { container, cr } = setup();
    const record = type.newRecord();
    const result = await run(type, record);

    assert.equal(result.status, "success");
    assert.equal(result.operation, "create");
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.match(String(result.crContactId), /^\d+$/);
    assert.equal(record.properties[CR_ID], String(result.crContactId));
    assert.equal(
      record.properties[type.linkProperty],
      `https://members.centralreach.com/#contacts/details/?id=${result.crContactId}`
    );
    // Cosmos first, then HubSpot: the saved link holds the same ContactId.
    assert.equal(savedLink(container, type.link).crContactId, String(result.crContactId));
    // Every employee_id write of the run carries that ContactId and nothing else.
    for (const patch of writesOf(record, CR_ID)) {
      assert.equal(patch[CR_ID], String(result.crContactId));
    }
  });

  test(`[BB5-QA-a] ${type.name}: a later run writes employee_id again only when it is blank`, async () => {
    const { cr } = setup();
    const record = type.newRecord();
    const created = await run(type, record);
    const id = String(created.crContactId);

    // Filled with the ContactId and a mapped field changed: an update, no employee_id write.
    record.properties.last_name = "Okonkwo";
    let mark = record.writes.length;
    const updated = await run(type, record);
    assert.equal(updated.status, "success");
    assert.equal(updated.operation, "update");
    assert.equal(writesOf({ writes: record.writes.slice(mark) }, CR_ID).length, 0);
    assert.equal(record.properties[CR_ID], id);

    // Blanked in HubSpot: the next run writes the saved ContactId back, and creates nothing.
    record.properties[CR_ID] = "";
    mark = record.writes.length;
    await run(type, record);
    const refills = writesOf({ writes: record.writes.slice(mark) }, CR_ID);
    assert.ok(refills.length >= 1);
    assert.ok(refills.every((patch) => patch[CR_ID] === id));
    assert.equal(record.properties[CR_ID], id);
    assert.equal(cr.count(EMPLOYEE_POST), 1);
  });

  test(`[BB5-QA-a][BR21] ${type.name}: a different employee_id in HubSpot is not written over; a warning without values is logged`, async () => {
    const { container, cr } = setup();
    const record = type.newRecord();
    const created = await run(type, record);
    const savedId = String(created.crContactId);

    // Someone puts another digits-only CR ID into HubSpot. That CentralReach employee exists and
    // holds this record's own External System ID, so the run can go on.
    const otherId = "7777";
    assert.notEqual(otherId, savedId);
    seedEmployee(cr, otherId, type.recordId);
    record.properties[CR_ID] = otherId;
    record.properties.last_name = "Okonkwo";
    const logs = [];
    const mark = record.writes.length;
    const result = await run(type, record, {}, logs);

    assert.notEqual(result.status, "error");
    assert.equal(writesOf({ writes: record.writes.slice(mark) }, CR_ID).length, 0);
    assert.equal(record.properties[CR_ID], otherId);
    assert.equal(cr.count(EMPLOYEE_POST), 1);

    const warnings = logs.filter((entry) => entry.message === CR_ID_DIFFERS_WARNING.message);
    assert.equal(warnings.length, 1);
    assert.equal(warnings[0].level, "warn");
    assert.equal(warnings[0].meta.code, CR_ID_DIFFERS_WARNING.code);
    assert.equal(warnings[0].meta.property, CR_ID);
    // BR21: neither value is in the warning.
    const text = JSON.stringify(warnings[0]);
    assert.equal(text.includes(otherId), false);
    assert.equal(text.includes(savedId), false);
    // The saved link follows HubSpot after the clean run, as before (HubSpot's CR ID decides).
    assert.equal(savedLink(container, type.link).crContactId, otherId);
  });

  test(`[BB5-QA-a] ${type.name}: no warning when HubSpot holds the ContactId the integration saved`, async () => {
    setup();
    const record = type.newRecord();
    await run(type, record);
    record.properties.last_name = "Okonkwo";
    const logs = [];
    await run(type, record, {}, logs);
    assert.equal(logs.some((entry) => entry.message === CR_ID_DIFFERS_WARNING.message), false);
  });

  test(`[BB5-QA-a] ${type.name}: a failed employee_id write right after the create does not fail the create`, async () => {
    const { container, cr } = setup();
    const record = type.newRecord();
    const logs = [];
    let calls = 0;
    const base = employeeWorkflowDeps({ record, logs });
    const result = await run(
      type,
      record,
      {
        // The first HubSpot write (the one right after the create) fails; later ones work.
        writeEmployeeWriteback: async (input) => {
          calls += 1;
          if (calls === 1) {
            throw hubspotError(503);
          }
          return base.writeEmployeeWriteback(input);
        }
      },
      logs
    );

    assert.equal(result.status, "success");
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.equal(record.properties[CR_ID], String(result.crContactId));
    assert.equal(savedLink(container, type.link).crContactId, String(result.crContactId));
    assert.ok(
      logs.some((entry) => entry.message === "Employee CR id writeback failed after the CentralReach write.")
    );
  });

  test(`[BB5-QA-a] ${type.name}: when every HubSpot write fails the create stands, the run is retried, and the retry writes employee_id without a second create`, async () => {
    const { container, cr } = setup();
    const record = type.newRecord();
    await assert.rejects(
      run(type, record, {
        writeEmployeeWriteback: async () => {
          throw hubspotError(503);
        }
      })
    );
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.equal(record.properties[CR_ID], "");
    const createdId = savedLink(container, type.link).crContactId;
    assert.match(String(createdId), /^\d+$/);

    // The queue's retry: HubSpot answers again.
    const retry = await run(type, record);
    assert.equal(retry.status, "success");
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.equal(record.properties[CR_ID], createdId);
  });

  test(`[BB5-QA-a] ${type.name}: no sync loop: the run after the write-back sends nothing and writes nothing`, async () => {
    const { cr } = setup();
    const record = type.newRecord();
    await run(type, record);
    assert.equal(record.properties.last_sync_status, "success");

    // The write-back moved the record, so a poller would queue it again.
    const crCalls = cr.calls.length;
    const hubspotWrites = record.writes.length;
    const again = await run(type, record);
    assert.equal(again.status, "noop");
    assert.equal(cr.calls.slice(crCalls).filter((call) => call.method !== "GET").length, 0);
    assert.equal(record.writes.length, hubspotWrites);
  });
}

test("[BB5-QA-a] no sync loop: employee_id is a system property, never a mapped or trigger property", () => {
  for (const [name, list, type] of [
    ["BT/RBT", BT_RBT_PROPERTIES, "bt_rbt"],
    ["BCBA", BCBA_PROPERTIES, "bcba"]
  ]) {
    assert.ok(list.system.includes(CR_ID), name);
    assert.equal(list.mapped.includes(CR_ID), false, name);
    assert.equal(list.mustTrigger.includes(CR_ID), false, name);
    assert.equal(list.signalOnly.includes(CR_ID), false, name);
    assert.equal(employeeMappedProperties(type).includes(CR_ID), false, name);
  }
});
