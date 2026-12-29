// 12/29 (Zeke): the two HubSpot checkboxes. exist_in_central_reach decides a create (only an explicit
// False), and with eligible_for_cr_integration_update an update (both True). The code ticks the
// eligible box after its own create, in the same HubSpot write as the CR ID, and never writes the
// exist box. A record found in CentralReach gets its ID and link only. No test calls a live service.
import { createHash } from "node:crypto";
import test from "node:test";
import assert from "node:assert/strict";
import { PRODUCTION_PORTAL_ID } from "../../lib/config.mjs";
import { PRIMARY_EMAIL_DIFFERS_WARNING, updateClientMetadata } from "../../lib/centralReachClient.mjs";
import { FOUND_IN_CENTRALREACH_NOT_UPDATED, WORK_LOCATION_NEEDED } from "../../constants/syncReasons.mjs";
import { gateProperties } from "../../lib/syncEligibility.mjs";
import { runClientSyncWorkflow } from "../../workflows/clientSyncWorkflow.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import {
  BCBA_SIGNAL,
  BT_SIGNAL,
  clientWorkflowDeps,
  employeeWorkflowDeps,
  httpError,
  workflowConfig
} from "./stage2Fakes.mjs";
import {
  BCBA_LINK,
  BT_LINK,
  CASE_LINK,
  METADATA_CLEAR,
  METADATA_PUT,
  seedClient,
  seedEmployee,
  setup,
  stage3Bcba,
  stage3Bt,
  stage3Case
} from "./stage3WorkerFakes.mjs";
import {
  CASE_TYPE,
  GATE,
  SANDBOX_BCBA_TYPE,
  SANDBOX_BT_TYPE,
  dealIds,
  pollerConfig,
  recordIds,
  setupPoller
} from "./stage3PollerFakes.mjs";

const CASE_SIGNAL = Object.freeze({
  dealstage: "1",
  hs_v2_date_entered_1213733979: "2026-01-01T00:00:00.000Z"
});
const EXIST = "exist_in_central_reach";
const ELIGIBLE = "eligible_for_cr_integration_update";
const SYNC = Object.freeze({ recordGateProperty: GATE, updateGateProperty: ELIGIBLE });

const run = (type, record, { sync = SYNC, portalId, features, logs = [] } = {}) => {
  const config = workflowConfig({ sync, features, ...(portalId ? { portalId } : {}) });
  return type === "Case"
    ? runClientSyncWorkflow(
        { dealId: "deal-1", source: "hubspotWorkflow" },
        { ...clientWorkflowDeps({ record, logs, config }), labelReadBackDelayMs: 0 }
      )
    : runEmployeeSyncWorkflow(
        { recordId: type === "bcba" ? "HS2" : "HS1", employeeType: type, source: "hubspotWorkflow" },
        { ...employeeWorkflowDeps({ record, logs, config }), labelReadBackDelayMs: 0 }
      );
};

const TYPES = [
  {
    type: "Case",
    make: (properties) => stage3Case(properties),
    id: "client_id_number",
    contactId: "2001",
    recordId: "deal-1",
    link: CASE_LINK,
    seed: seedClient,
    stored: (cr) => cr.clients,
    post: "POST /contacts/client"
  },
  {
    type: "bt_rbt",
    make: (properties) => stage3Bt(properties),
    id: "employee_id",
    contactId: "5001",
    recordId: "HS1",
    link: BT_LINK,
    seed: seedEmployee,
    stored: (cr) => cr.employees,
    post: "POST /contacts/employee"
  },
  {
    type: "bcba",
    make: (properties) => stage3Bcba(properties),
    id: "employee_id",
    contactId: "5002",
    recordId: "HS2",
    link: BCBA_LINK,
    seed: seedEmployee,
    stored: (cr) => cr.employees,
    post: "POST /contacts/employee"
  }
];

const linkData = (container, { pk, id }) => container.get(pk, id)?.data ?? null;

for (const item of TYPES) {
  const { type, id, contactId, recordId, post } = item;
  const unlinked = (properties = {}) =>
    item.make({ [GATE]: "true", [id]: "", [EXIST]: "false", [ELIGIBLE]: "", ...properties });
  const linked = (cr, properties = {}) => {
    item.seed(cr, contactId, recordId);
    return item.make({ [GATE]: "true", [id]: contactId, [EXIST]: "true", [ELIGIBLE]: "true", ...properties });
  };

  test(`[12/29] ${type}: exist True or not marked blocks the create: no CentralReach call, no HubSpot write`, async () => {
    for (const [value, reason] of [
      ["true", "exists_in_centralreach"],
      ["", "exist_not_marked"],
      [null, "exist_not_marked"],
      ["maybe", "exist_not_marked"]
    ]) {
      const { cr } = setup();
      const record = unlinked({ [EXIST]: value });
      const result = await run(type, record);
      assert.equal(result.status, "skipped", String(value));
      assert.equal(result.reason, reason, String(value));
      assert.deepEqual(cr.calls, [], String(value));
      assert.deepEqual(record.writes, [], String(value));
    }
  });

  test(`[12/29] ${type}: exist False creates once; the eligible tick is in the same HubSpot write as the CR ID, and exist is never written`, async () => {
    const { container, cr } = setup();
    const record = unlinked();
    const result = await run(type, record);
    assert.equal(result.status, "success");
    assert.equal(cr.count(post), 1);
    const first = record.writes.find((write) => write[id]);
    assert.equal(first[ELIGIBLE], "true");
    assert.equal(record.properties[ELIGIBLE], "true");
    assert.equal(record.writes.some((write) => EXIST in write), false);
    assert.equal(linkData(container, item.link).updateGrantContactId, null);
  });

  test(`[12/29] ${type}: an update needs both boxes True`, async () => {
    for (const [exist, eligible, sent] of [
      ["true", "true", true],
      ["true", "", false],
      ["true", "false", false],
      ["false", "true", false],
      ["", "true", false]
    ]) {
      const { cr } = setup();
      const record = linked(cr, { [EXIST]: exist, [ELIGIBLE]: eligible });
      const result = await run(type, record);
      const label = JSON.stringify([exist, eligible]);
      assert.equal(result.status, sent ? "success" : "skipped", label);
      assert.equal(cr.writes().length > 0, sent, label);
      assert.equal(cr.count(post), 0, label);
    }
  });

  test(`[12/29] ${type}: a create that fails halfway is finished by the next run, also before HubSpot has ticked exist`, async () => {
    const { container, cr } = setup();
    const record = unlinked();
    const metadata = METADATA_PUT;
    cr.fail(metadata, httpError(503), { times: 50 });
    await assert.rejects(run(type, record));
    assert.equal(cr.count(post), 1);
    assert.notEqual(record.properties[id], "");
    assert.equal(record.properties[ELIGIBLE], "true");
    assert.equal(linkData(container, item.link).updateGrantContactId, record.properties[id]);

    cr.clearFailures();
    assert.equal(record.properties[EXIST], "false");
    const result = await run(type, record);
    assert.equal(result.status, "success");
    assert.equal(cr.count(post), 1, "not created twice");
    assert.equal(linkData(container, item.link).updateGrantContactId, null);
    // Finished: from now on the exist box counts again.
    assert.equal((await run(type, record)).status, "skipped");
  });

  test(`[12/29] ${type}: the HubSpot write of the ID fails after the create: the next run sends the ID and the tick, and creates nothing`, async () => {
    const { cr } = setup();
    const record = unlinked();
    const write = record.write;
    record.write = () => {
      throw httpError(503);
    };
    await assert.rejects(run(type, record));
    assert.equal(cr.count(post), 1);
    assert.equal(record.properties[id], "");
    record.write = write;
    const result = await run(type, record);
    assert.notEqual(result.status, "waiting");
    assert.equal(cr.count(post), 1);
    assert.notEqual(record.properties[id], "");
    assert.equal(record.properties[ELIGIBLE], "true");
  });

  test(`[12/29] ${type}: a create CentralReach did but never answered is the integration's own: linked, ticked, not created again`, async () => {
    const { cr } = setup();
    const record = unlinked();
    cr.fail(post, Object.assign(new Error("timeout"), { code: "ECONNABORTED" }), { afterHandling: true });
    await assert.rejects(run(type, record));
    const result = await run(type, record);
    assert.equal(result.status, "success");
    assert.equal(cr.count(post), 1);
    assert.equal(record.properties[ELIGIBLE], "true");
  });

  test(`[12/29] ${type}: a record found in CentralReach gets its ID and link only: no create, no CentralReach write, no eligible tick`, async () => {
    const { cr } = setup();
    item.seed(cr, contactId, recordId);
    const record = unlinked();
    const result = await run(type, record);
    assert.equal(result.status, "waiting");
    assert.deepEqual(cr.writes(), []);
    assert.equal(record.properties[id], contactId);
    assert.equal(record.properties[ELIGIBLE], "");
    assert.equal(record.properties.last_sync_error, FOUND_IN_CENTRALREACH_NOT_UPDATED);
    assert.equal((await run(type, record)).status, "skipped");
    assert.deepEqual(cr.writes(), []);
  });

  test(`[12/29] ${type}: production without a record gate asks for the same boxes`, async () => {
    const options = { portalId: PRODUCTION_PORTAL_ID, sync: { recordGateProperty: null, updateGateProperty: ELIGIBLE } };
    for (const [value, creates] of [["", 0], ["true", 0], ["false", 1]]) {
      const { cr } = setup();
      await run(type, unlinked({ [EXIST]: value, [GATE]: "" }), options);
      assert.equal(cr.count(post), creates, JSON.stringify(value));
    }
  });
}

for (const [type, make] of [["bt_rbt", stage3Bt], ["bcba", stage3Bcba]]) {
  test(`[12/29] ${type}: no work location, or several, holds the create; one state creates with the state's form`, async () => {
    const { cr } = setup();
    const record = make({ [GATE]: "true", employee_id: "", [EXIST]: "false", location: "" });
    const held = await run(type, record);
    assert.equal(held.status, "waiting");
    assert.equal(record.properties.last_sync_error, WORK_LOCATION_NEEDED);
    assert.deepEqual(cr.writes(), []);
    // New Mexico has no form and no label: it still makes the choice unclear.
    for (const several of ["New York;Colorado", "New York;New Mexico"]) {
      record.write({ location: several });
      assert.equal((await run(type, record)).status, "waiting", several);
    }
    assert.deepEqual(cr.writes(), []);
    record.write({ location: "Colorado" });
    assert.equal((await run(type, record)).status, "success");
    const [created] = cr.calls.filter((call) => call.name === "POST /contacts/employee");
    assert.equal(
      created.body.ContactForm,
      type === "bcba" ? "CentralReach Integration BCBA CO" : "CentralReach Integration RBT CO"
    );
  });
}

test("[12/29] the External System ID of a create is the record ID; with the setting on, a valid Workday ID", async () => {
  const on = { allowEmployeeCreate: true, putOnlyMode: false, workdayIdIsExternalSystemId: true };
  for (const [make, type, recordId] of [[stage3Bt, "bt_rbt", "HS1"], [stage3Bcba, "bcba", "HS2"]]) {
    for (const [features, workdayId, expected] of [
      [undefined, "1234567", recordId],
      [on, "1234567", "1234567"],
      [on, "", recordId],
      [on, "3000001", recordId]
    ]) {
      const { cr } = setup();
      const record = make({ [GATE]: "true", employee_id: "", [EXIST]: "false", workday_id: workdayId });
      assert.equal((await run(type, record, { features })).status, "success");
      const [created] = cr.calls.filter((call) => call.name === "POST /contacts/employee");
      assert.equal(created.body.externalSystemId, expected);
      // The next update keeps it and creates nothing.
      record.write({ [EXIST]: "true", last_name: "Changed" });
      assert.equal((await run(type, record, { features })).status, "success");
      assert.equal(cr.count("POST /contacts/employee"), 1);
      const put = cr.calls.filter((call) => call.name === "PUT /contacts/employee/{id}").at(-1);
      assert.equal(put.body.externalSystemId, expected);
    }
  }
});

test("[12/29] a workday_id outside the format is saved nowhere, also not as a hash", async () => {
  const value = "3000001";
  for (const [make, type] of [[stage3Bt, "bt_rbt"], [stage3Bcba, "bcba"]]) {
    const { container, cr } = setup();
    const record = make({ [GATE]: "true", employee_id: "", [EXIST]: "false", workday_id: value });
    const logs = [];
    assert.equal((await run(type, record, { logs })).status, "success");
    const blank = setup();
    const same = make({ [GATE]: "true", employee_id: "", [EXIST]: "false", workday_id: "" });
    assert.equal((await run(type, same)).status, "success");
    assert.equal(record.properties.last_sync_hash, same.properties.last_sync_hash, "counts as blank");
    const hash = createHash("sha256").update(value).digest("hex");
    for (const text of [
      JSON.stringify([...container.docs]),
      JSON.stringify(cr.calls),
      JSON.stringify(record.writes),
      JSON.stringify(logs)
    ]) {
      assert.equal(text.includes(value) || text.includes(hash), false, type);
    }
    assert.ok(blank.cr.calls.length > 0);
  }
});

test("[12/29] the exist box is part of the gates only with the eligible box as the update gate", () => {
  assert.deepEqual(gateProperties(SYNC), { create: [GATE], update: [GATE, ELIGIBLE], exist: EXIST });
  assert.equal("exist" in gateProperties({ ...SYNC, updateGateProperty: "centralreach_updates_only" }), false);
});

test("[12/29] a changed Case email: CentralReach's own goes back on the PUT, and one warning without an address is logged", async () => {
  const { cr } = setup();
  seedClient(cr, "2001");
  Object.assign(cr.clients.get("2001"), { primaryEmail: "held@example.com" });
  const record = stage3Case({
    [GATE]: "true",
    client_id_number: "2001",
    [EXIST]: "true",
    [ELIGIBLE]: "true",
    email: "changed@example.com",
    location_city: "Troy"
  });
  const logs = [];
  assert.equal((await run("Case", record, { logs })).status, "success");
  const put = cr.calls.find((call) => call.name === "PUT /contacts/client/{id}");
  assert.equal(put.body.PrimaryEmail ?? put.body.primaryEmail, "held@example.com");
  const warnings = logs.filter((entry) => entry.message === PRIMARY_EMAIL_DIFFERS_WARNING.message);
  assert.equal(warnings.length, 1);
  assert.equal(/@/.test(JSON.stringify(warnings)), false);
});

test("[12/29] a metadata field is cleared with a PUT of null; a 404 or a value still shown is a failure, not cleared", async () => {
  for (const [fieldId, body] of [[138091, { inputValue: null }]]) {
    const { cr } = setup();
    const options = { clearFieldIds: [fieldId] };
    const done = await updateClientMetadata("2001", { [fieldId]: null }, options);
    assert.equal(done.failedCount, 0);
    const [call] = cr.calls.filter(({ name }) => name === METADATA_CLEAR);
    assert.deepEqual(call.body, body);
    assert.equal(call.url.endsWith(`/contacts/2001/metadata/${fieldId}`), true);

    cr.fail(METADATA_CLEAR, httpError(404));
    assert.deepEqual((await updateClientMetadata("2001", { [fieldId]: null }, options)).failedFieldIds, [fieldId]);
    cr.answer(METADATA_CLEAR, { fieldId, inputValue: "still here" });
    assert.deepEqual((await updateClientMetadata("2001", { [fieldId]: null }, options)).failedFieldIds, [fieldId]);
  }
});

for (const [name, now, changed] of [
  ["the hourly poller", "2026-11-20T07:00:00.000Z", "2026-11-20T05:30:00.000Z"],
  ["the daily sweep", "2026-11-20T08:00:00.000Z", "2026-11-10T12:00:00.000Z"]
]) {
  test(`[12/29] ${name} asks HubSpot for the same boxes, never with more than six filters in a group`, async () => {
    const poller = setupPoller({ config: { ...pollerConfig(), sync: { ...SYNC } }, now });
    const recent = name === "the hourly poller" ? poller.minutesAgo(30) : changed;
    const signals = { [CASE_TYPE]: CASE_SIGNAL, [SANDBOX_BT_TYPE]: BT_SIGNAL, [SANDBOX_BCBA_TYPE]: BCBA_SIGNAL };
    let next = 0;
    const expected = [];
    for (const [type, signal] of Object.entries(signals)) {
      const idProperty = type === CASE_TYPE ? "client_id_number" : "employee_id";
      for (const exist of ["true", "false", null]) {
        for (const eligible of ["true", null]) {
          for (const linked of [true, false]) {
            next += 1;
            poller.hubspot.add(type, next, {
              [GATE]: "true",
              [EXIST]: exist,
              [ELIGIBLE]: eligible,
              ...signal,
              [idProperty]: linked ? String(5000 + next) : "",
              hs_lastmodifieddate: linked ? recent : changed
            });
            if (linked ? exist === "true" && eligible === "true" : exist === "false") {
              expected.push(String(next));
            }
          }
        }
      }
    }
    await poller.run();
    const queued = [...dealIds(poller.queues.client), ...recordIds(poller.queues.employee)];
    assert.deepEqual([...new Set(queued)].sort(), expected.sort());
    for (const request of [...poller.hubspot.requests, ...poller.hubspot.backupCreateRequests]) {
      for (const { filters } of request.body.filterGroups) {
        assert.ok(filters.length <= 6, JSON.stringify(filters));
        assert.deepEqual(filters.filter((item) => item.propertyName === GATE).length, 1);
      }
    }
  });
}
