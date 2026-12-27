// 12/04 review fix (row 1.8, BR3, Q-025 "one Workday ID, one CentralReach employee"): a created
// employee now holds its HubSpot record ID as the External System ID and its Workday ID only in
// 148668, so the CentralReach lookup by Workday ID no longer finds it. Before a create, the worker
// searches HubSpot for another BCBA or BT/RBT record with the same workday_id (inside the
// Workday-ID create lock): if that record is linked (a CR ID in HubSpot or in its Cosmos link
// record) or has a create in flight, the create stops with ANOTHER_HUBSPOT_RECORD_LINKED (error,
// not retried), with no POST. A failed search fails the run (retried), never a create.
// Only HubSpot is faked; cosmosState.mjs (in-memory) and centralReachClient.mjs (fake HTTP) are
// real. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import { createHubSpotClient, findHubSpotRecordsByWorkdayId, ownersReadRefusedError } from "../../lib/hubspotClient.mjs";
import { HubSpotReadError } from "../../lib/mappedState.mjs";
import { putState } from "../../lib/cosmosState.mjs";
import { ANOTHER_HUBSPOT_RECORD_LINKED } from "../../constants/syncReasons.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import { SANDBOX_PORTAL, employeeWorkflowDeps, httpError, workflowConfig } from "./stage2Fakes.mjs";
import { answeringPortalCheck, portalCheckedHubSpotConfig } from "./hubspotPortalCheckFake.mjs";
import { setup, stage3Bcba, stage3Bt } from "./stage3WorkerFakes.mjs";

const CONFIG = workflowConfig();
const TYPE_ID = { bt_rbt: CONFIG.hubspot.btRbtObjectTypeId, bcba: CONFIG.hubspot.bcbaObjectTypeId };
const EMPLOYEE_POST = "POST /contacts/employee";
const W = "1000555";

function employee(type, id, properties = {}) {
  const base = { hs_object_id: id, employee_id: "", workday_id: W, ...properties };
  const record =
    type === "bt_rbt"
      ? stage3Bt(base)
      : stage3Bcba({ email: "pat@example.com", ucaba_email_address: "pat@unitedcareaba.com", ...base });
  return { type, id, record };
}

// A HubSpot search over the records of the test, as findHubSpotRecordsByWorkdayId answers.
function workdaySearch(all, searches = []) {
  return async ({ workdayId, excludeRecordId, excludeObjectTypeId }) => {
    searches.push(workdayId);
    return all
      .filter(({ type, id, record }) =>
        String(record.properties.workday_id ?? "").trim() === workdayId &&
        !(id === excludeRecordId && TYPE_ID[type] === excludeObjectTypeId))
      .map(({ type, id, record }) => ({
        id,
        objectTypeId: TYPE_ID[type],
        employeeId: String(record.properties.employee_id ?? "").trim() || null
      }));
  };
}

function run(one, all, overrides = {}) {
  return runEmployeeSyncWorkflow(
    { recordId: one.id, employeeType: one.type },
    {
      ...employeeWorkflowDeps({ record: one.record }),
      findHubSpotRecordsByWorkdayId: workdaySearch(all),
      labelReadBackDelayMs: 0,
      ...overrides
    }
  );
}

const PAIRS = [
  ["BCBA then BT/RBT (one person)", ["bcba", "HS2"], ["bt_rbt", "HS1"]],
  ["BT/RBT then BCBA (one person)", ["bt_rbt", "HS1"], ["bcba", "HS2"]],
  ["two BT/RBT records (a duplicate)", ["bt_rbt", "HS1"], ["bt_rbt", "HS3"]],
  ["two BCBA records (a duplicate)", ["bcba", "HS2"], ["bcba", "HS4"]]
];

for (const [name, [typeA, idA], [typeB, idB]] of PAIRS) {
  test(`[BR3][BR11][1.8][12/04] ${name} with one Workday ID: A is created, then B is error ANOTHER_HUBSPOT_RECORD_LINKED with no POST`, async () => {
    const { cr } = setup();
    const a = employee(typeA, idA);
    const b = employee(typeB, idB);
    const all = [a, b];

    assert.equal((await run(a, all)).status, "success");
    assert.equal(cr.count(EMPLOYEE_POST), 1);

    const result = await run(b, all);
    assert.equal(result.status, "error");
    assert.equal(b.record.properties.last_sync_error, ANOTHER_HUBSPOT_RECORD_LINKED);
    assert.equal(b.record.properties.employee_id, "");
    assert.equal(cr.count(EMPLOYEE_POST), 1);
    assert.equal(cr.employees.size, 1);
  });
}

test("[BR3][BR11][1.8][12/04] the holder counts as linked when only its Cosmos link record holds the CR ID (HubSpot not written yet)", async () => {
  const { cr } = setup();
  const a = employee("bt_rbt", "HS1");
  const b = employee("bcba", "HS2");
  await run(a, [a, b]);
  a.record.properties.employee_id = "";
  const result = await run(b, [a, b]);
  assert.equal(result.status, "error");
  assert.equal(b.record.properties.last_sync_error, ANOTHER_HUBSPOT_RECORD_LINKED);
  assert.equal(cr.count(EMPLOYEE_POST), 1);
});

test("[BR3][BR11][1.8][12/04] a holder with a create in flight (pending-create marker, no CR ID) stops the create", async () => {
  const { cr } = setup();
  const a = employee("bt_rbt", "HS1");
  const b = employee("bcba", "HS2");
  await putState({
    pk: "sync:employee",
    id: `${SANDBOX_PORTAL}:bt_rbt:HS1`,
    type: "link",
    ttlSeconds: -1,
    data: { pendingCreateExternalId: "HS1", pendingCreateSentAt: new Date().toISOString() }
  });
  const result = await run(b, [a, b]);
  assert.equal(result.status, "error");
  assert.equal(b.record.properties.last_sync_error, ANOTHER_HUBSPOT_RECORD_LINKED);
  assert.equal(cr.count(EMPLOYEE_POST), 0);
});

for (const order of [["A", "B"], ["B", "A"]]) {
  test(`[BR3][BR11][1.8][12/04] two unlinked records with one Workday ID, run ${order.join(" then ")}: exactly one POST; the second is ANOTHER_HUBSPOT_RECORD_LINKED`, async () => {
    const { cr } = setup();
    const records = { A: employee("bt_rbt", "HS1"), B: employee("bcba", "HS2") };
    const all = [records.A, records.B];
    const first = await run(records[order[0]], all);
    const second = await run(records[order[1]], all);
    assert.equal(first.status, "success");
    assert.equal(second.status, "error");
    assert.equal(records[order[1]].record.properties.last_sync_error, ANOTHER_HUBSPOT_RECORD_LINKED);
    assert.equal(cr.count(EMPLOYEE_POST), 1);
  });
}

test("[BR3][BR11][1.8][12/04] two runs with one Workday ID started together: the lock lets one through; the other, retried, is ANOTHER_HUBSPOT_RECORD_LINKED; one POST", async () => {
  const { cr } = setup();
  const a = employee("bt_rbt", "HS1");
  const b = employee("bcba", "HS2");
  const all = [a, b];
  let release;
  cr.holdNext(EMPLOYEE_POST, new Promise((resolve) => (release = resolve)));
  const firstRun = run(a, all);
  // Let A take the Workday-ID lock and reach its POST, then start B.
  for (let i = 0; i < 50 && cr.count(EMPLOYEE_POST) === 0; i += 1) {
    await new Promise((resolve) => setImmediate(resolve));
  }
  assert.equal(cr.count(EMPLOYEE_POST), 1);
  await assert.rejects(run(b, all), (error) => error.code === "SYNC_IN_PROGRESS");
  release();
  assert.equal((await firstRun).status, "success");

  const retried = await run(b, all);
  assert.equal(retried.status, "error");
  assert.equal(b.record.properties.last_sync_error, ANOTHER_HUBSPOT_RECORD_LINKED);
  assert.equal(cr.count(EMPLOYEE_POST), 1);
});

test("[BR3][12/04] a blank workday_id on both records: no Workday search, and both are created (no false block)", async () => {
  const { cr } = setup();
  const a = employee("bt_rbt", "HS1", { workday_id: "" });
  const b = employee("bcba", "HS2", { workday_id: "" });
  const searches = [];
  const overrides = { findHubSpotRecordsByWorkdayId: workdaySearch([a, b], searches) };
  // 12/04 Zeke: a create with a blank workday_id is success (it was waiting for the Workday ID).
  assert.equal((await run(a, [a, b], overrides)).status, "success");
  assert.equal((await run(b, [a, b], overrides)).status, "success");
  assert.equal(cr.count(EMPLOYEE_POST), 2);
  assert.deepEqual(searches, []);
});

test("[BR3][12/04] a failed Workday search (403, 429, 500, no results list) fails the run for a retry: no POST, no pending marker", async () => {
  for (const [label, makeError] of [
    ["403", () => ownersReadRefusedError(403)],
    ["429", () => httpError(429)],
    ["500", () => httpError(500)],
    ["no results list", () => new HubSpotReadError("search:2-72890325")]
  ]) {
    const { container, cr } = setup();
    const b = employee("bcba", "HS2");
    await assert.rejects(
      run(b, [b], {
        findHubSpotRecordsByWorkdayId: async () => {
          throw makeError();
        }
      }),
      label
    );
    assert.equal(cr.count(EMPLOYEE_POST), 0, label);
    const link = container.get("sync:employee", `${SANDBOX_PORTAL}:bcba:HS2`)?.data;
    assert.equal(link?.pendingCreateExternalId ?? null, null, label);
  }
});

test("[BR3][12/04] findHubSpotRecordsByWorkdayId: searches both employee objects by workday_id, leaves out only this record, returns the CR ID; a blank Workday ID makes no call; no results list is a failed read", async () => {
  const client = createHubSpotClient(portalCheckedHubSpotConfig());
  const requests = [];
  const search = (data) => {
    client.defaults.adapter = answeringPortalCheck(async (requestConfig) => {
      requests.push({ url: requestConfig.url, body: JSON.parse(requestConfig.data) });
      return { status: 200, headers: {}, config: requestConfig, data };
    });
    return findHubSpotRecordsByWorkdayId({
      bcbaObjectTypeId: TYPE_ID.bcba,
      btRbtObjectTypeId: TYPE_ID.bt_rbt,
      workdayId: ` ${W} `,
      excludeRecordId: "11",
      excludeObjectTypeId: TYPE_ID.bt_rbt
    });
  };

  const rows = [
    { id: "11", properties: { employee_id: "7001" } },
    { id: "12", properties: { employee_id: null } }
  ];
  assert.deepEqual(await search({ results: rows }), [
    { id: "11", objectTypeId: TYPE_ID.bcba, employeeId: "7001" },
    { id: "12", objectTypeId: TYPE_ID.bcba, employeeId: null },
    { id: "12", objectTypeId: TYPE_ID.bt_rbt, employeeId: null }
  ]);
  const searchCalls = requests.filter((request) => request.url.endsWith("/search"));
  assert.deepEqual(searchCalls.map((request) => request.url), [
    `/crm/v3/objects/${TYPE_ID.bcba}/search`,
    `/crm/v3/objects/${TYPE_ID.bt_rbt}/search`
  ]);
  assert.deepEqual(searchCalls[0].body.filterGroups, [
    { filters: [{ propertyName: "workday_id", operator: "EQ", value: W }] }
  ]);
  for (const data of [{}, { results: null }]) {
    await assert.rejects(search(data), (error) => error.code === "HUBSPOT_READ_FAILED");
  }
  requests.length = 0;
  assert.deepEqual(
    await findHubSpotRecordsByWorkdayId({ bcbaObjectTypeId: TYPE_ID.bcba, btRbtObjectTypeId: TYPE_ID.bt_rbt, workdayId: "  " }),
    []
  );
  assert.deepEqual(requests, []);
});
