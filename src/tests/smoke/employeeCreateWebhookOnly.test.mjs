// 12/04 Zeke: "The workflow in hubspot that contains a webhook sending the event is what handles
// the creates. The pollers are for back ups only." A BT/RBT or BCBA is created from the HubSpot
// workflow webhook. The hourly poller and the daily sweep may create an unlinked employee whose
// create signal is set (12/22: BCBA a United Care email; BT/RBT cleared to be assigned and a final
// confirmed start date) only as a backup create, once it has waited at least
// EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES (60 when not set). The clock is hs_lastmodifieddate: setting
// the signal moves it, so a record is never created early. The Case's rule (caseCreateWebhookOnly.test.mjs) is unchanged.
// HubSpot is faked, Cosmos is the in-memory container and CentralReach the fake HTTP adapter.
// No live call.
import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES,
  caseBackupCreateSettings,
  employeeBackupCreateSettings,
  getConfig,
  getIntakePollerConfig
} from "../../lib/config.mjs";
import { BACKUP_CREATE_CLOCK_UNREADABLE, BACKUP_CREATE_NOT_DUE } from "../../lib/mappedState.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import {
  GATE,
  SANDBOX_BCBA_TYPE,
  SANDBOX_BT_TYPE,
  recordIds,
  pollerConfig,
  setupPoller
} from "./stage3PollerFakes.mjs";
import { BCBA_SIGNAL, BT_SIGNAL, SANDBOX_PORTAL, employeeConfig, employeeWorkflowDeps } from "./stage2Fakes.mjs";
import { counters, linkedBt, setup, stage3Bcba, stage3Bt } from "./stage3WorkerFakes.mjs";

const REQ = "12/04 Zeke: employee creates come from the webhook; the poller is a backup";
const EMPLOYEE_POST = "POST /contacts/employee";
const gated = (properties) => ({ [GATE]: "true", ...properties });

// ---------------------------------------------------------------------------------------------
// The worker
// ---------------------------------------------------------------------------------------------

const WORKER_NOW = Date.parse("2026-12-04T15:00:00.000Z");
const minutesBefore = (minutes) => new Date(WORKER_NOW - minutes * 60000).toISOString();

const TYPES = [
  ["bt_rbt", "HS1", "employee_id", (props) => stage3Bt(props)],
  [
    "bcba",
    "HS2",
    "employee_id",
    (props) => stage3Bcba({ employee_id: "", ucaba_email_address: "pat@unitedcareaba.com", ...props })
  ]
];

function runEmployee({ employeeType, recordId, record, source, logs = [], sync = {} }) {
  return runEmployeeSyncWorkflow(
    { recordId, employeeType, source },
    { ...employeeWorkflowDeps({ record, logs, config: employeeConfig({ sync }) }), now: () => WORKER_NOW }
  );
}

for (const [employeeType, recordId, idProperty, makeRecord] of TYPES) {
  for (const source of ["employeePoller", "dailySweep"]) {
    test(`[BR1][3.9] ${REQ}: ${employeeType}, a ${source} message for an unlinked employee last changed 59 minutes ago is skipped as not due: no CentralReach call, no HubSpot write`, async () => {
      const { container, cr } = setup();
      const record = makeRecord({ hs_lastmodifieddate: minutesBefore(59) });
      const count = counters({ container, cr, record });
      const start = count.mark();

      const result = await runEmployee({ employeeType, recordId, record, source });

      assert.equal(result.status, "skipped");
      assert.equal(result.reason, BACKUP_CREATE_NOT_DUE);
      const done = count.since(start);
      assert.deepEqual(done.crCalls, []);
      assert.equal(done.hubspotWrites.length, 0);
      assert.equal(done.stateWrites.length, 0);
    });

    for (const [label, clock] of [
      ["exactly 60 minutes ago (the boundary)", minutesBefore(60)],
      ["3 hours ago (epoch milliseconds)", String(WORKER_NOW - 180 * 60000)]
    ]) {
      test(`[BR1][3.9] ${REQ}: ${employeeType}, a ${source} message for an unlinked employee last changed ${label} creates it once`, async () => {
        const { cr } = setup();
        const record = makeRecord({ hs_lastmodifieddate: clock });

        const result = await runEmployee({ employeeType, recordId, record, source });

        assert.notEqual(result.status, "skipped");
        assert.equal(cr.count(EMPLOYEE_POST), 1);
        assert.notEqual(String(record.properties[idProperty] || ""), "");

        // A second backup message for the same employee is not a second create.
        await runEmployee({ employeeType, recordId, record, source });
        assert.equal(cr.count(EMPLOYEE_POST), 1);
      });
    }

    for (const [label, clock] of [
      ["a blank hs_lastmodifieddate", ""],
      ["an unreadable hs_lastmodifieddate", "not a date"]
    ]) {
      test(`[BR1][3.9] ${REQ}: ${employeeType}, a ${source} message for an unlinked employee with ${label} is skipped with a warning, never created`, async () => {
        const { container, cr } = setup();
        const record = makeRecord({ hs_lastmodifieddate: clock });
        const logs = [];
        const count = counters({ container, cr, record });
        const start = count.mark();

        const result = await runEmployee({ employeeType, recordId, record, source, logs });

        assert.equal(result.status, "skipped");
        assert.equal(result.reason, BACKUP_CREATE_CLOCK_UNREADABLE);
        const done = count.since(start);
        assert.deepEqual(done.crCalls, []);
        assert.equal(done.hubspotWrites.length, 0);
        const warned = logs.filter(
          (entry) => entry.level === "warn" && entry.meta?.reason === BACKUP_CREATE_CLOCK_UNREADABLE
        );
        assert.equal(warned.length, 1);
        assert.equal(JSON.stringify(warned).includes("Rivera"), false);
      });
    }
  }

  test(`[BR1][3.9] ${REQ}: ${employeeType}, the webhook create path is unchanged: an employee changed a moment ago is created from the HubSpot workflow webhook`, async () => {
    for (const source of ["hubspotWorkflow", undefined]) {
      const { cr } = setup();
      const record = makeRecord({ hs_lastmodifieddate: minutesBefore(0) });
      const result = await runEmployee({ employeeType, recordId, record, source });
      assert.notEqual(result.status, "skipped", String(source));
      assert.equal(cr.count(EMPLOYEE_POST), 1, String(source));
    }
  });

  test(`[BR1][3.9] ${REQ}: ${employeeType}, EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES sets the wait: with 90, 60 minutes is not due and 90 is`, async () => {
    const sync = { employeeBackupCreate: { waitMinutes: 90 } };
    let { cr } = setup();
    const young = makeRecord({ hs_lastmodifieddate: minutesBefore(60) });
    const skipped = await runEmployee({ employeeType, recordId, record: young, source: "employeePoller", sync });
    assert.equal(skipped.reason, BACKUP_CREATE_NOT_DUE);
    assert.equal(cr.count(EMPLOYEE_POST), 0);

    ({ cr } = setup());
    const due = makeRecord({ hs_lastmodifieddate: minutesBefore(90) });
    await runEmployee({ employeeType, recordId, record: due, source: "employeePoller", sync });
    assert.equal(cr.count(EMPLOYEE_POST), 1);
  });
}

test(`[BR2][3.9] ${REQ}: a linked employee changed a moment ago is never held by the waiting time: a poller message is an update, never a create`, async () => {
  const { cr } = setup();
  const record = linkedBt(cr, { hs_lastmodifieddate: minutesBefore(1), first_name: "Alexis" });

  const result = await runEmployee({ employeeType: "bt_rbt", recordId: "HS1", record, source: "employeePoller" });

  assert.notEqual(result.status, "skipped");
  assert.equal(cr.count(EMPLOYEE_POST), 0);
});

// ---------------------------------------------------------------------------------------------
// The poller
// ---------------------------------------------------------------------------------------------

test(`[BR1][3.2] ${REQ}: the poller queues an unlinked employee with its create signal once, from the backup search, only after the waiting time`, async () => {
  const start = Date.parse("2026-12-04T06:00:00.000Z");
  const at = (minutes) => new Date(start + minutes * 60000).toISOString();
  const poller = setupPoller({ config: pollerConfig(), now: at(0) });
  const changed = at(-30);
  poller.hubspot.add(SANDBOX_BT_TYPE, "11", gated({ ...BT_SIGNAL, hs_lastmodifieddate: changed }));
  poller.hubspot.add(SANDBOX_BCBA_TYPE, "21", gated({ ...BCBA_SIGNAL, hs_lastmodifieddate: changed }));
  // Cleared with no start date, a start date but not cleared, the old send_to_onboarding signal, and
  // a record outside the record gate: never queued by the backup search.
  poller.hubspot.add(SANDBOX_BT_TYPE, "12", gated({ checkpoints__hiring: BT_SIGNAL.checkpoints__hiring, hs_lastmodifieddate: changed }));
  poller.hubspot.add(SANDBOX_BT_TYPE, "13", gated({ final_confirmed_start_date_1: "2027-01-04", send_to_onboarding: "true", hs_lastmodifieddate: changed }));
  poller.hubspot.add(SANDBOX_BCBA_TYPE, "22", { ...BCBA_SIGNAL, hs_lastmodifieddate: changed });

  // 30 minutes after the change: not due, not queued.
  await poller.run();
  assert.deepEqual(recordIds(poller.queues.employee), []);

  // 70 minutes after the change: queued once, by the backup search.
  poller.queues.clear();
  poller.setNow(at(40));
  await poller.run();
  assert.deepEqual(recordIds(poller.queues.employee), ["11", "21"]);
  for (const message of poller.queues.employee) {
    assert.equal(message.body.source, "employeePoller");
    assert.equal(message.body.portalId, SANDBOX_PORTAL);
  }

  // The window moved on: a later run does not queue them again.
  poller.queues.clear();
  poller.setNow(at(55));
  await poller.run();
  assert.deepEqual(recordIds(poller.queues.employee), []);
});

// ---------------------------------------------------------------------------------------------
// The setting
// ---------------------------------------------------------------------------------------------

test(`[BR1] ${REQ}: the wait is read from EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES, defaults to 60, is validated like the Case setting and is separate from it`, () => {
  assert.equal(DEFAULT_EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES, 60);
  assert.deepEqual(employeeBackupCreateSettings({}), { waitMinutes: 60 });
  assert.deepEqual(employeeBackupCreateSettings({ EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES: " 90 " }), { waitMinutes: 90 });
  for (const bad of ["0", "-5", "1.5", "an hour"]) {
    assert.throws(
      () => employeeBackupCreateSettings({ EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES: bad }),
      /Invalid configuration: EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES/
    );
  }
  // Each setting reads only its own name.
  assert.deepEqual(employeeBackupCreateSettings({ CASE_BACKUP_CREATE_WAIT_MINUTES: "45" }), { waitMinutes: 60 });
  assert.equal(caseBackupCreateSettings({ EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES: "45" }).waitMinutes, 60);

  const env = {
    HUBSPOT_PRIVATE_APP_TOKEN: "token",
    HUBSPOT_BASE_URL: "https://hubspot.invalid",
    HUBSPOT_PORTAL_ID: SANDBOX_PORTAL,
    SYNC_RECORD_GATE_PROPERTY: GATE,
    LEASE_TTL_SECONDS: "660",
    SUCCESS_TTL_SECONDS: "60",
    FAIL_TTL_SECONDS: "60",
    COSMOS_ENDPOINT: "https://cosmos.invalid",
    COSMOS_KEY: "key",
    COSMOS_DATABASE_ID: "db",
    COSMOS_CONTAINER_ID: "container",
    SERVICE_BUS_CONNECTION_STRING: "sb",
    CLIENT_SYNC_QUEUE_NAME: "client-sync-queue",
    EMPLOYEE_SYNC_QUEUE_NAME: "employee-sync-queue",
    // Placeholders: getConfig only checks that they are set; nothing is called.
    CR_CLIENT_ID: "id",
    CR_CLIENT_SECRET: "secret",
    CR_API_KEY: "key",
    CR_BASE_URL: "https://centralreach.invalid",
    CR_TOKEN_URL: "https://centralreach.invalid/token",
    HUBSPOT_CR_CONTACT_ID_PROPERTY: "client_id_number",
    CASE_BACKUP_CREATE_WAIT_MINUTES: "45",
    EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES: "30"
  };
  const saved = { ...process.env };
  try {
    for (const name of Object.keys(process.env)) {
      delete process.env[name];
    }
    Object.assign(process.env, env);
    assert.deepEqual(getIntakePollerConfig().sync.employeeBackupCreate, { waitMinutes: 30 });
    assert.equal(getIntakePollerConfig().sync.caseBackupCreate.waitMinutes, 45);
    assert.deepEqual(getConfig().sync.employeeBackupCreate, { waitMinutes: 30 });
  } finally {
    for (const name of Object.keys(process.env)) {
      delete process.env[name];
    }
    Object.assign(process.env, saved);
  }
});
