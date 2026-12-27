// 12/02 Zeke (refines 11/26): the HubSpot workflow webhook creates a Case first. The hourly poller
// and the daily sweep are a backup: they may create an unlinked Case that reached Intake Complete
// (12/22) only once it has waited at least the waiting time (CASE_BACKUP_CREATE_WAIT_MINUTES, 60
// for now; final duration to be determined). The clock is the date HubSpot stamps when the Case
// enters Intake Complete, else hs_lastmodifieddate.
// Employees (BCBA, BT/RBT) follow the same rule from 12/04 (employeeCreateWebhookOnly.test.mjs).
// HubSpot is faked, Cosmos is the in-memory container and CentralReach the fake HTTP adapter.
// No live call.
import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_CASE_BACKUP_CREATE_CLOCK_PROPERTY,
  DEFAULT_CASE_BACKUP_CREATE_WAIT_MINUTES,
  caseBackupCreateSettings,
  getIntakePollerConfig
} from "../../lib/config.mjs";
import {
  BACKUP_CREATE_NOT_DUE,
  runClientSyncWorkflow
} from "../../workflows/clientSyncWorkflow.mjs";
import { CONTACT_FAN_OUT_SOURCE } from "../../workflows/contactFanOutWorkflow.mjs";
import { searchObjectPage } from "../../lib/hubspotClient.mjs";
import {
  CASE_TYPE,
  GATE,
  SANDBOX_BCBA_TYPE,
  SANDBOX_BT_TYPE,
  dealIds,
  filtersOf,
  pollerConfig,
  recordIds,
  setupPoller
} from "./stage3PollerFakes.mjs";
import { BCBA_SIGNAL, BT_SIGNAL, SANDBOX_PORTAL, clientWorkflowDeps, workflowConfig } from "./stage2Fakes.mjs";
import { CASE_LINK, counters, linkedCase, setup, stage3Case } from "./stage3WorkerFakes.mjs";

const REQ = "12/02 Zeke: backup create only after the waiting time";
const STAMP = "hs_v2_date_entered_1213733979";
const INTAKE_COMPLETE = "1213733979";
// The webhook can arrive before HubSpot has filled the date.
const NOT_STAMPED = { [STAMP]: "", dealstage: INTAKE_COMPLETE };
const CLIENT_POST = "POST /contacts/client";
const gated = (properties) => ({ [GATE]: "true", ...properties });

// ---------------------------------------------------------------------------------------------
// The worker
// ---------------------------------------------------------------------------------------------

const WORKER_NOW = Date.parse("2026-12-02T15:00:00.000Z");
const minutesBefore = (minutes) => new Date(WORKER_NOW - minutes * 60000).toISOString();

function runCase({ record, source, config = workflowConfig(), now = () => WORKER_NOW }) {
  return runClientSyncWorkflow(
    { dealId: "deal-1", source },
    { ...clientWorkflowDeps({ record, config }), now }
  );
}

for (const source of ["intakePoller", "dailySweep"]) {
  for (const [label, clock] of [
    ["stamped 59 minutes ago", { [STAMP]: minutesBefore(59), hs_lastmodifieddate: minutesBefore(59) }],
    ["at Intake Complete, not stamped yet, last changed 59 minutes ago", { ...NOT_STAMPED, hs_lastmodifieddate: minutesBefore(59) }],
    // A Case edited after it waited: the stamp decides, so it is due (next loop); here the stamp
    // is young and hs_lastmodifieddate (hand-made) old: the stamp still decides.
    ["stamped 10 minutes ago, last changed 2 hours ago", { [STAMP]: minutesBefore(10), hs_lastmodifieddate: minutesBefore(120) }],
    ["with no readable clock", { ...NOT_STAMPED, hs_lastmodifieddate: "not a date" }]
  ]) {
    test(`[BR1][3.9] ${REQ}: a ${source} message for an unlinked Case ${label} is skipped: no CentralReach call, no HubSpot write`, async () => {
      const { container, cr } = setup();
      const record = stage3Case(clock);
      const count = counters({ container, cr, record });
      const start = count.mark();

      const result = await runCase({ record, source });

      assert.equal(result.status, "skipped");
      assert.equal(result.reason, BACKUP_CREATE_NOT_DUE);
      const done = count.since(start);
      assert.deepEqual(done.crCalls, []);
      assert.equal(done.hubspotWrites.length, 0);
      assert.equal(done.stateWrites.length, 0);
    });
  }

  for (const [label, clock] of [
    ["stamped 61 minutes ago and edited 5 minutes ago", { [STAMP]: minutesBefore(61), hs_lastmodifieddate: minutesBefore(5) }],
    ["stamped exactly 60 minutes ago (the boundary)", { [STAMP]: minutesBefore(60), hs_lastmodifieddate: minutesBefore(60) }],
    ["at Intake Complete, not stamped yet, last changed exactly 60 minutes ago", { ...NOT_STAMPED, hs_lastmodifieddate: minutesBefore(60) }],
    ["at Intake Complete, not stamped yet, last changed 3 hours ago (epoch milliseconds)", { ...NOT_STAMPED, hs_lastmodifieddate: String(WORKER_NOW - 180 * 60000) }]
  ]) {
    test(`[BR1][3.9] ${REQ}: a ${source} message for an unlinked Case ${label} creates the client once and writes its CR ID`, async () => {
      const { cr } = setup();
      const record = stage3Case(clock);

      const result = await runCase({ record, source });

      assert.equal(result.status, "success");
      assert.equal(result.operation, "create");
      assert.equal(cr.count(CLIENT_POST), 1);
      assert.match(String(record.properties.client_id_number), /^\d+$/);

      // A second backup message for the same Case is an update, not a second create.
      const again = await runCase({ record, source });
      assert.equal(again.status === "noop" || again.status === "success", true);
      assert.equal(cr.count(CLIENT_POST), 1);
    });
  }
}

test(`[BR1][3.9] ${REQ}: the webhook create path is unchanged: a Case stamped a moment ago is created from the HubSpot workflow webhook`, async () => {
  const { cr } = setup();
  const record = stage3Case({ [STAMP]: minutesBefore(0), hs_lastmodifieddate: minutesBefore(0) });

  const result = await runCase({ record, source: "hubspotWorkflow" });

  assert.equal(result.status, "success");
  assert.equal(cr.count(CLIENT_POST), 1);
  assert.match(String(record.properties.client_id_number), /^\d+$/);
});

test(`[BR6.2][3.9] ${REQ}: a Contact fan-out message is not a backup source: an unlinked Case stamped a moment ago is created at once (unchanged; whether to block it is a separate decision)`, async () => {
  const { cr } = setup();
  const record = stage3Case({ [STAMP]: minutesBefore(0), hs_lastmodifieddate: minutesBefore(0) });

  const result = await runCase({ record, source: CONTACT_FAN_OUT_SOURCE });

  assert.equal(result.status, "success");
  assert.equal(cr.count(CLIENT_POST), 1);
});

test(`[BR5][3.9] ${REQ}: a Case already linked to CentralReach is still updated from the poller and the sweep, however young its clock`, async () => {
  for (const source of ["intakePoller", "dailySweep"]) {
    const { cr } = setup();
    const record = linkedCase(cr, {
      phi_last_name: "Changed",
      [STAMP]: minutesBefore(1),
      hs_lastmodifieddate: minutesBefore(1)
    });

    const result = await runCase({ record, source });

    assert.equal(result.status, "success", source);
    assert.equal(record.properties.client_id_number, "2001", source);
    assert.equal(cr.count(CLIENT_POST), 0, source);
  }
});

test(`[BR1][3.9] ${REQ}: the worker reads the wait and the clock property from config: with 120 minutes a Case stamped 90 minutes ago is skipped; with the clock property "none" only hs_lastmodifieddate counts`, async () => {
  const longWait = workflowConfig({ sync: { caseBackupCreate: { waitMinutes: 120, clockProperty: STAMP } } });
  {
    const { cr } = setup();
    const record = stage3Case({ [STAMP]: minutesBefore(90), hs_lastmodifieddate: minutesBefore(90) });
    const result = await runCase({ record, source: "intakePoller", config: longWait });
    assert.equal(result.reason, BACKUP_CREATE_NOT_DUE);
    assert.equal(cr.calls.length, 0);
  }
  const noClock = workflowConfig({ sync: { caseBackupCreate: { waitMinutes: 60, clockProperty: null } } });
  {
    // The stamp is old but not read; hs_lastmodifieddate is young: skipped.
    const { cr } = setup();
    const record = stage3Case({ [STAMP]: minutesBefore(600), hs_lastmodifieddate: minutesBefore(5) });
    const requested = [];
    const result = await runClientSyncWorkflow(
      { dealId: "deal-1", source: "intakePoller" },
      {
        ...clientWorkflowDeps({ record, config: noClock }),
        now: () => WORKER_NOW,
        getDealById: async (dealId, properties) => {
          requested.push(...properties);
          return { id: "deal-1", properties: Object.fromEntries(properties.map((name) => [name, record.properties[name] ?? null])) };
        }
      }
    );
    assert.equal(result.reason, BACKUP_CREATE_NOT_DUE);
    // Still read: it is the create signal, only not the clock.
    assert.equal(requested.includes(STAMP), true);
    assert.equal(cr.calls.length, 0);
  }
});

test(`[BR1][3.9] ${REQ}: a Case whose HubSpot answer has no ${STAMP} key is a failed read (it decides the create): no CentralReach call, no create`, async () => {
  const { cr } = setup();
  const record = stage3Case({ hs_lastmodifieddate: minutesBefore(61) });
  await assert.rejects(
    runClientSyncWorkflow(
      { dealId: "deal-1", source: "dailySweep" },
      {
        ...clientWorkflowDeps({ record }),
        now: () => WORKER_NOW,
        getDealById: async (dealId, properties) => ({
          id: "deal-1",
          properties: Object.fromEntries(
            properties.filter((name) => name !== STAMP).map((name) => [name, record.properties[name] ?? null])
          )
        })
      }
    ),
    (error) => error.code === "HUBSPOT_READ_FAILED"
  );
  assert.equal(cr.calls.length, 0);
});

test(`[BR1][3.15] ${REQ}: a backup message that meets the webhook run's lease makes no CentralReach call and is retried; after the webhook created the client it is an update`, async () => {
  const { container, cr } = setup();
  const record = stage3Case({ [STAMP]: minutesBefore(61), hs_lastmodifieddate: minutesBefore(61) });
  const held = { type: "lease", ttl: 660, expiresAt: new Date(Date.now() + 600000).toISOString() };
  await container.items.create({ ...held, pk: "sync-lock:client", id: CASE_LINK.id });

  await assert.rejects(runCase({ record, source: "intakePoller" }), { code: "SYNC_IN_PROGRESS" });
  assert.equal(cr.calls.length, 0);

  container.docs.delete(`sync-lock:client|${CASE_LINK.id}`);
  const webhook = await runCase({ record, source: "hubspotWorkflow" });
  assert.equal(webhook.operation, "create");
  const retried = await runCase({ record, source: "intakePoller" });
  assert.notEqual(retried.operation, "create");
  assert.equal(cr.count(CLIENT_POST), 1);
});

// ---------------------------------------------------------------------------------------------
// The hourly poller and the daily sweep
// ---------------------------------------------------------------------------------------------

const LONG_AGO = "2026-11-01T12:00:00.000Z";
// The clock's window in each group: the stamp property is also the create signal (HAS_PROPERTY).
const clockOf = (request, name) =>
  request.body.filterGroups.map((group) =>
    group.filters.find((filter) => filter.propertyName === name && filter.operator === "BETWEEN")
  );
const backupQueued = (poller) =>
  poller.queues.client.filter((message) => message.body.source === "intakePoller");

test(`[BR1][3.2] ${REQ}: the hourly backup search queues an unlinked Case that reached Intake Complete only once its clock is at least 60 minutes old, the boundary included; younger is not queued`, async () => {
  // Before 08:00 UTC, so only the hourly poll runs. The first run's window is 2 h to 1 h ago.
  const poller = setupPoller({ now: "2026-12-02T06:00:00.000Z" });
  const ago = poller.minutesAgo;
  poller.hubspot.add(CASE_TYPE, "1", gated({ [STAMP]: ago(59), hs_lastmodifieddate: ago(59) }));
  poller.hubspot.add(CASE_TYPE, "2", gated({ [STAMP]: ago(60), hs_lastmodifieddate: ago(60) }));
  // Stamped 90 minutes ago, edited since: the stamp counts.
  poller.hubspot.add(CASE_TYPE, "3", gated({ [STAMP]: ago(90), hs_lastmodifieddate: ago(10) }));
  // Reached long ago and edited 75 minutes ago (say, its CR ID was cleared): hs_lastmodifieddate counts.
  poller.hubspot.add(CASE_TYPE, "4", gated({ [STAMP]: LONG_AGO, hs_lastmodifieddate: ago(75) }));
  poller.hubspot.add(CASE_TYPE, "5", gated({ [STAMP]: LONG_AGO, hs_lastmodifieddate: ago(30) }));
  // Never at Intake Complete, linked, or outside the gate: never a backup create.
  poller.hubspot.add(CASE_TYPE, "6", gated({ enter_in_central_reach: "Yes", dealstage: "1", hs_lastmodifieddate: ago(75) }));
  poller.hubspot.add(CASE_TYPE, "7", gated({ [STAMP]: LONG_AGO, client_id_number: "5007", hs_lastmodifieddate: ago(75) }));
  poller.hubspot.add(CASE_TYPE, "8", { [STAMP]: LONG_AGO, hs_lastmodifieddate: ago(75) });

  const summary = await poller.run();

  assert.equal(summary.errorsCount, 0);
  assert.deepEqual(dealIds(backupQueued(poller).filter((m) => m.body.dealId !== "7")).sort(), ["2", "3", "4"]);
  // The linked Case 7 is not found by the backup search (its last change is older than the
  // changed-since window too).
  assert.equal(dealIds(poller.queues.client).includes("7"), false);

  const [request] = poller.hubspot.backupCreateRequests;
  assert.equal(request.objectTypeId, CASE_TYPE);
  const window = { value: ago(120), highValue: ago(60) };
  assert.deepEqual(clockOf(request, STAMP), [{ propertyName: STAMP, operator: "BETWEEN", ...window }, undefined]);
  assert.deepEqual(filtersOf(request, "hs_lastmodifieddate"), [
    undefined,
    { propertyName: "hs_lastmodifieddate", operator: "BETWEEN", ...window }
  ]);
  for (const group of request.body.filterGroups) {
    assert.ok(group.filters.length <= 6);
    assert.deepEqual(
      group.filters.filter((filter) => [GATE, "client_id_number"].includes(filter.propertyName) || filter.operator === "HAS_PROPERTY"),
      [
        { propertyName: GATE, operator: "EQ", value: "true" },
        { propertyName: STAMP, operator: "HAS_PROPERTY" },
        { propertyName: "client_id_number", operator: "NOT_HAS_PROPERTY" }
      ]
    );
  }
});

test(`[BR1][3.2] ${REQ}: the hourly backup search queues a Case once, in the first run after it waited, not at every hourly run`, async () => {
  const poller = setupPoller({ now: "2026-12-02T03:00:00.000Z" });
  poller.hubspot.add(CASE_TYPE, "1", gated({ [STAMP]: "2026-12-02T02:30:00.000Z", hs_lastmodifieddate: "2026-12-02T02:30:00.000Z" }));

  const queuedAt = [];
  for (let hour = 3; hour <= 7; hour += 1) {
    poller.setNow(`2026-12-02T0${hour}:00:00.000Z`);
    poller.queues.clear();
    assert.equal((await poller.run()).errorsCount, 0);
    if (dealIds(backupQueued(poller)).includes("1")) {
      queuedAt.push(hour);
    }
  }
  // Changed at 02:30, so due at 03:30: found by the 04:00 run only. The changed-since search of
  // the 03:00 run sees it but it is unlinked, so that search does not queue it.
  assert.deepEqual(queuedAt, [4]);
  assert.equal(
    poller.container.get("poller:checkpoint", `${SANDBOX_PORTAL}:client-backup-create`).data.checkpoint,
    "2026-12-02T06:00:00.000Z"
  );
});

test(`[BR14][3.3] ${REQ}: a failed backup search keeps its window for the next run and does not hold up the Case's changed-since search or the employees`, async () => {
  const poller = setupPoller({ now: "2026-12-02T05:00:00.000Z" });
  poller.hubspot.add(CASE_TYPE, "1", gated({ [STAMP]: LONG_AGO, hs_lastmodifieddate: "2026-12-02T03:30:00.000Z" }));
  poller.hubspot.add(CASE_TYPE, "2", gated({ client_id_number: "5002", hs_lastmodifieddate: "2026-12-02T04:30:00.000Z" }));
  poller.hubspot.add(SANDBOX_BT_TYPE, "11", gated({ employee_id: "7001", hs_lastmodifieddate: "2026-12-02T04:30:00.000Z" }));
  // The backup search fails once (told apart by the shape of its body); every other search works.
  let backupFailed = false;
  poller.dependencies.searchObjectPage = async (request) => {
    const isBackup = request.filterGroups.some((group) =>
      group.filters.some((filter) => filter.operator === "NOT_HAS_PROPERTY")
    );
    if (isBackup && !backupFailed) {
      backupFailed = true;
      throw new Error("socket hang up");
    }
    return searchObjectPage(request);
  };

  const failed = await poller.run();
  assert.equal(failed.errorsCount, 1);
  assert.deepEqual(dealIds(poller.queues.client), ["2"]);
  assert.deepEqual(recordIds(poller.queues.employee), ["11"]);
  // The first run saved the start of its window (03:00) before the search, and only that.
  assert.equal(
    poller.container.get("poller:checkpoint", `${SANDBOX_PORTAL}:client-backup-create`).data.checkpoint,
    "2026-12-02T03:00:00.000Z"
  );

  poller.queues.clear();
  poller.setNow("2026-12-02T06:00:00.000Z");
  const again = await poller.run();
  assert.equal(again.errorsCount, 0);
  // The next window starts where the failed one did (03:00 to 05:00), so Case 1 is found.
  assert.deepEqual(dealIds(backupQueued(poller)).filter((id) => id === "1"), ["1"]);
});

test(`[BR1][3.2] ${REQ}: with the clock property "none" the hourly backup search has the hs_lastmodifieddate group only`, async () => {
  const config = pollerConfig();
  config.sync.caseBackupCreate = { waitMinutes: 60, clockProperty: null };
  const poller = setupPoller({ config, now: "2026-12-02T06:00:00.000Z" });
  poller.hubspot.add(CASE_TYPE, "1", gated({ [STAMP]: poller.minutesAgo(90), hs_lastmodifieddate: poller.minutesAgo(10) }));
  poller.hubspot.add(CASE_TYPE, "2", gated({ [STAMP]: LONG_AGO, hs_lastmodifieddate: poller.minutesAgo(90) }));

  await poller.run();

  const [request] = poller.hubspot.backupCreateRequests;
  assert.equal(request.body.filterGroups.length, 1);
  assert.deepEqual(clockOf(request, STAMP), [undefined]);
  assert.deepEqual(dealIds(backupQueued(poller)), ["2"]);
});

test(`[BR1][3.2] ${REQ}: the hourly backup search uses the configured wait: 120 minutes moves the window back`, async () => {
  const config = pollerConfig();
  config.sync.caseBackupCreate = { waitMinutes: 120, clockProperty: STAMP };
  const poller = setupPoller({ config, now: "2026-12-02T06:00:00.000Z" });
  poller.hubspot.add(CASE_TYPE, "1", gated({ [STAMP]: poller.minutesAgo(90), hs_lastmodifieddate: poller.minutesAgo(90) }));
  poller.hubspot.add(CASE_TYPE, "2", gated({ [STAMP]: poller.minutesAgo(150), hs_lastmodifieddate: poller.minutesAgo(150) }));

  await poller.run();

  assert.deepEqual(clockOf(poller.hubspot.backupCreateRequests[0], STAMP)[0], {
    propertyName: STAMP,
    operator: "BETWEEN",
    value: poller.minutesAgo(180),
    highValue: poller.minutesAgo(120)
  });
  assert.deepEqual(dealIds(backupQueued(poller)), ["2"]);
});

test(`[BR10][3.5] ${REQ}: the daily sweep queues an unlinked Case that reached Intake Complete last changed at least 60 minutes ago, the boundary included, and not a younger one`, async () => {
  const eight = "2026-12-02T08:00:00.000Z";
  const poller = setupPoller({ now: eight });
  const ago = poller.minutesAgo;
  poller.hubspot.add(CASE_TYPE, "1", gated({ [STAMP]: LONG_AGO, hs_lastmodifieddate: ago(600) }));
  poller.hubspot.add(CASE_TYPE, "2", gated({ [STAMP]: LONG_AGO, hs_lastmodifieddate: ago(60) }));
  poller.hubspot.add(CASE_TYPE, "3", gated({ [STAMP]: LONG_AGO, hs_lastmodifieddate: ago(59) }));
  poller.hubspot.add(CASE_TYPE, "4", gated({ client_id_number: "5004", hs_lastmodifieddate: ago(600) }));
  poller.hubspot.add(CASE_TYPE, "5", gated({ enter_in_central_reach: "Yes", dealstage: "1", hs_lastmodifieddate: ago(600) }));

  await poller.run();

  const swept = (messages) => messages.filter((message) => message.body.source === "dailySweep");
  assert.deepEqual(dealIds(swept(poller.queues.client)), ["1", "2", "4"]);
  const caseSweep = poller.hubspot
    .requestsFor(CASE_TYPE)
    .find((request) => request.body.sorts[0].propertyName === "hs_object_id");
  assert.deepEqual(filtersOf(caseSweep, "hs_lastmodifieddate"), [
    undefined,
    { propertyName: "hs_lastmodifieddate", operator: "LTE", value: ago(60) }
  ]);
});

test(`[BR1][3.2] ${REQ}: from 12/04 the employees follow the same rule: their changed-since search has the linked group only, each has its own backup search, and none uses the Case's stamp property`, async () => {
    const poller = setupPoller({
    now: "2026-12-02T06:00:00.000Z",
    config: pollerConfig()
  });
  const recent = poller.minutesAgo(30);
  poller.hubspot.add(SANDBOX_BT_TYPE, "11", gated({ ...BT_SIGNAL, hs_lastmodifieddate: recent }));
  poller.hubspot.add(SANDBOX_BCBA_TYPE, "21", gated({ ...BCBA_SIGNAL, hs_lastmodifieddate: recent }));

  await poller.run();

  // Changed 30 minutes ago: inside the 60-minute employee wait.
  assert.deepEqual(recordIds(poller.queues.employee), []);
  for (const objectTypeId of [SANDBOX_BT_TYPE, SANDBOX_BCBA_TYPE]) {
    const [request] = poller.hubspot.requestsFor(objectTypeId);
    assert.equal(request.body.filterGroups.length, 1);
    assert.equal(JSON.stringify(request.body).includes(STAMP), false);
  }
  const backup = poller.hubspot.backupCreateRequests;
  assert.deepEqual(backup.map((request) => request.objectTypeId), [CASE_TYPE, SANDBOX_BT_TYPE, SANDBOX_BCBA_TYPE]);
  for (const request of backup.filter((item) => item.objectTypeId !== CASE_TYPE)) {
    assert.equal(JSON.stringify(request.body).includes(STAMP), false);
  }
});

// ---------------------------------------------------------------------------------------------
// The setting
// ---------------------------------------------------------------------------------------------

test(`[BR1] ${REQ}: the wait is read from CASE_BACKUP_CREATE_WAIT_MINUTES and defaults to 60 minutes; the clock property defaults to ${STAMP} and "none" turns it off`, () => {
  assert.equal(DEFAULT_CASE_BACKUP_CREATE_WAIT_MINUTES, 60);
  assert.equal(DEFAULT_CASE_BACKUP_CREATE_CLOCK_PROPERTY, STAMP);
  assert.deepEqual(caseBackupCreateSettings({}), { waitMinutes: 60, clockProperty: STAMP });
  assert.deepEqual(
    caseBackupCreateSettings({ CASE_BACKUP_CREATE_WAIT_MINUTES: "90", CASE_BACKUP_CREATE_CLOCK_PROPERTY: "None" }),
    { waitMinutes: 90, clockProperty: null }
  );
  for (const bad of ["0", "-5", "1.5", "an hour"]) {
    assert.throws(
      () => caseBackupCreateSettings({ CASE_BACKUP_CREATE_WAIT_MINUTES: bad }),
      /Invalid configuration: CASE_BACKUP_CREATE_WAIT_MINUTES/
    );
  }

  const env = {
    HUBSPOT_PRIVATE_APP_TOKEN: "token",
    HUBSPOT_BASE_URL: "https://hubspot.invalid",
    HUBSPOT_PORTAL_ID: SANDBOX_PORTAL,
    SYNC_RECORD_GATE_PROPERTY: GATE,
    LEASE_TTL_SECONDS: "660",
    COSMOS_ENDPOINT: "https://cosmos.invalid",
    COSMOS_KEY: "key",
    COSMOS_DATABASE_ID: "db",
    COSMOS_CONTAINER_ID: "container",
    SERVICE_BUS_CONNECTION_STRING: "sb",
    CLIENT_SYNC_QUEUE_NAME: "client-sync-queue",
    EMPLOYEE_SYNC_QUEUE_NAME: "employee-sync-queue",
    CASE_BACKUP_CREATE_WAIT_MINUTES: "45"
  };
  const saved = { ...process.env };
  try {
    for (const name of Object.keys(process.env)) {
      delete process.env[name];
    }
    Object.assign(process.env, env);
    assert.deepEqual(getIntakePollerConfig().sync.caseBackupCreate, { waitMinutes: 45, clockProperty: STAMP });
  } finally {
    for (const name of Object.keys(process.env)) {
      delete process.env[name];
    }
    Object.assign(process.env, saved);
  }
});
