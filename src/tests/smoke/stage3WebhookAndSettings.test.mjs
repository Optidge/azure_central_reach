// Stage 3, lane A: the webhook does no Cosmos work, and settings the code no longer reads are
// not required (BUILD-PLAN row 3.11). No test calls a live service.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { computeHubSpotV2Signature, readWebhookSettings } from "../../lib/hubspotWebhook.mjs";
import { hubspotWebhook } from "../../functions/hubspotWebhook.mjs";
import axios from "axios";
import { processClientQueue } from "../../functions/processClientQueue.mjs";
import { processEmployeeQueue } from "../../functions/processEmployeeQueue.mjs";
import { intakePoller } from "../../functions/intakePoller.mjs";
import { intakePollerHttpTest } from "../../functions/intakePollerHttpTest.mjs";
import { connectivityTest } from "../../functions/connectivityTest.mjs";
import { runClientSyncWorkflow } from "../../workflows/clientSyncWorkflow.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import { runContactFanOutWorkflow } from "../../workflows/contactFanOutWorkflow.mjs";
import { useStateContainer } from "../../lib/cosmosState.mjs";
import {
  PRODUCTION_GATE_PROPERTIES,
  bcbaInactiveSignalDeactivate,
  getConfig,
  getIntakePollerConfig,
  validateConfig,
  validateIntakePollerConfig
} from "../../lib/config.mjs";
import { gateProperties } from "../../lib/syncEligibility.mjs";

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), "../../..");
const SANDBOX_PORTAL = "52311591";
const URI = "https://www.example.com/webhook_uri";

// What the app needs after Stage 3. Every retired name is left out.
const ENV = {
  CR_CLIENT_ID: "id",
  CR_CLIENT_SECRET: "secret",
  CR_API_KEY: "key",
  CR_BASE_URL: "https://cr.invalid",
  CR_TOKEN_URL: "https://token.invalid",
  HUBSPOT_PRIVATE_APP_TOKEN: "token",
  HUBSPOT_BASE_URL: "https://hubspot.invalid",
  HUBSPOT_CR_CONTACT_ID_PROPERTY: "client_id_number",
  HUBSPOT_PORTAL_ID: SANDBOX_PORTAL,
  SYNC_RECORD_GATE_PROPERTY: "sandbox_test_field",
  LEASE_TTL_SECONDS: "660",
  SUCCESS_TTL_SECONDS: "86400",
  FAIL_TTL_SECONDS: "3600",
  COSMOS_ENDPOINT: "https://cosmos.invalid",
  COSMOS_KEY: "key",
  COSMOS_DATABASE_ID: "db",
  COSMOS_CONTAINER_ID: "container",
  SERVICE_BUS_CONNECTION_STRING: "sb",
  CLIENT_SYNC_QUEUE_NAME: "client-sync-queue",
  EMPLOYEE_SYNC_QUEUE_NAME: "employee-sync-queue",
  HUBSPOT_WEBHOOK_CLIENT_SECRET: "yyyyyyyy-yyyy-yyyy-yyyy-yyyyyyyyyyyy",
  HUBSPOT_WEBHOOK_URI: URI,
  HS_BCBA_OBJECT_TYPE_ID: undefined,
  HS_BT_RBT_OBJECT_TYPE_ID: undefined
};

// Settings no code reads after Stage 3.
const RETIRED = [
  "HUBSPOT_WEBHOOK_COALESCE_SECONDS",
  "LINKED_RECHECK_ENABLED",
  "LOOKBACK_MINUTES",
  "MAX_SEARCH_REQUESTS_PER_SECTION",
  "DEDUPE_TTL_SECONDS",
  "MAX_DEALS_PER_RUN",
  "MAX_BT_RBT_PER_RUN",
  "MAX_BCBA_PER_RUN",
  "STATE_PROVIDER",
  "STATE_TTL_ATTR"
];

function withEnv(values, run) {
  const previous = {};
  for (const [name, value] of Object.entries(values)) {
    previous[name] = process.env[name];
    if (value === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = value;
    }
  }
  try {
    return run();
  } finally {
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = value;
      }
    }
  }
}

const withoutRetired = () => Object.fromEntries(RETIRED.map((name) => [name, undefined]));

function signedRequest(rawBody, settings) {
  const signature = computeHubSpotV2Signature({
    clientSecret: settings.clientSecret,
    method: "POST",
    uri: URI,
    rawBody
  });
  return {
    method: "POST",
    url: URI,
    headers: {
      get: (name) =>
        ({ "x-hubspot-signature": signature, "x-hubspot-signature-version": "v2" })[
          String(name).toLowerCase()
        ] || ""
    }
  };
}

// A Cosmos container that counts every call made to it.
function countingContainer() {
  const calls = [];
  const record = (operation) => async () => {
    calls.push(operation);
    return { resource: null };
  };
  return {
    calls,
    items: { create: record("create"), upsert: record("upsert") },
    item: () => ({ read: record("read"), delete: record("delete"), replace: record("replace") })
  };
}

test("[BR5][3.11] a repeat notice for the same record is still queued, and the webhook makes no Cosmos call", async () => {
  // An environment that still carries the old coalesce setting and the Cosmos settings.
  const settings = readWebhookSettings({ ...ENV, HUBSPOT_WEBHOOK_COALESCE_SECONDS: "30" });
  const container = countingContainer();
  useStateContainer(container);
  const rawBody = JSON.stringify({ objectTypeId: "0-3", recordId: "12345" });
  const sent = [];
  let coalesceClaims = 0;
  const dependencies = {
    settings,
    rawBody,
    // The hook the old coalesce step called.
    claimCoalesce: async () => {
      coalesceClaims += 1;
      return false;
    },
    sendClientSyncMessage: async (message) => {
      sent.push(message);
    }
  };

  const first = await hubspotWebhook(signedRequest(rawBody, settings), {}, dependencies);
  const second = await hubspotWebhook(signedRequest(rawBody, settings), {}, dependencies);

  for (const response of [first, second]) {
    assert.equal(response.status, 202);
    assert.equal(response.jsonBody.accepted, true);
    assert.equal("coalesced" in response.jsonBody, false);
  }
  assert.deepEqual(sent.map((message) => message.dealId), ["12345", "12345"]);
  assert.deepEqual(sent.map((message) => message.portalId), [SANDBOX_PORTAL, SANDBOX_PORTAL]);
  assert.equal(coalesceClaims, 0);
  assert.deepEqual(container.calls, []);
  // The webhook function does not load the Cosmos module at all.
  const source = readFileSync(path.join(ROOT, "src/functions/hubspotWebhook.mjs"), "utf8");
  assert.equal(source.includes("cosmosState"), false);
});

test("[BR5][3.11] a repeat notice for an employee record is still queued", async () => {
  const settings = readWebhookSettings(ENV);
  const rawBody = JSON.stringify({ objectTypeId: settings.btRbtObjectTypeId, recordId: "77" });
  const sent = [];
  const dependencies = {
    settings,
    rawBody,
    sendEmployeeSyncMessage: async (message) => {
      sent.push(message);
    }
  };

  await hubspotWebhook(signedRequest(rawBody, settings), {}, dependencies);
  const response = await hubspotWebhook(signedRequest(rawBody, settings), {}, dependencies);

  assert.equal(response.status, 202);
  assert.deepEqual(
    sent.map((message) => [message.recordId, message.employeeType, message.source]),
    [
      ["77", "bt_rbt", "hubspotWorkflow"],
      ["77", "bt_rbt", "hubspotWorkflow"]
    ]
  );
});

test("[BR14][3.11] the webhook settings no longer carry a coalesce window or a Cosmos check", () => {
  const settings = readWebhookSettings({ ...ENV, HUBSPOT_WEBHOOK_COALESCE_SECONDS: "30" });
  assert.deepEqual(Object.keys(settings).sort(), [
    "bcbaObjectTypeId",
    "btRbtObjectTypeId",
    "clientSecret",
    "portalId",
    "portalReady",
    "secretReady",
    "serviceBusReady",
    "webhookUri"
  ]);
  // Cosmos settings that are missing no longer matter to the webhook.
  const noCosmos = readWebhookSettings({
    ...ENV,
    COSMOS_ENDPOINT: undefined,
    COSMOS_KEY: undefined,
    COSMOS_DATABASE_ID: undefined,
    COSMOS_CONTAINER_ID: undefined
  });
  assert.deepEqual(noCosmos, settings);
});

test("[BR14][3.11] the settings the code no longer reads are not required by the workers or the poller", () => {
  withEnv({ ...ENV, ...withoutRetired() }, () => {
    const worker = validateConfig();
    assert.deepEqual(worker.missing, []);
    assert.equal(worker.isValid, true);
    const poller = validateIntakePollerConfig();
    assert.deepEqual(poller.missing, []);
    assert.equal(poller.isValid, true);

    const workerConfig = getConfig();
    assert.equal("limits" in workerConfig, false);
    assert.deepEqual(Object.keys(workerConfig.ttl).sort(), [
      "failTtlSeconds",
      "leaseTtlSeconds",
      "successTtlSeconds"
    ]);
    assert.equal("provider" in workerConfig.state, false);

    const pollerConfig = getIntakePollerConfig();
    assert.deepEqual(Object.keys(pollerConfig).sort(), ["hubspot", "serviceBus", "state", "sync", "ttl"]);
    assert.deepEqual(pollerConfig.ttl, { leaseTtlSeconds: 660 });
    assert.equal(pollerConfig.hubspot.crContactIdProperty, "client_id_number");
    assert.equal(pollerConfig.hubspot.employeeIdProperty, "employee_id");
  });
});

test("[BR14][3.11] a setting the code still reads is still required", () => {
  for (const name of ["LEASE_TTL_SECONDS", "SUCCESS_TTL_SECONDS", "FAIL_TTL_SECONDS", "COSMOS_ENDPOINT", "SERVICE_BUS_CONNECTION_STRING"]) {
    withEnv({ ...ENV, [name]: undefined }, () => {
      assert.equal(validateConfig().missing.includes(name), true);
    });
  }
  for (const name of ["LEASE_TTL_SECONDS", "COSMOS_ENDPOINT", "SERVICE_BUS_CONNECTION_STRING", "HUBSPOT_PORTAL_ID"]) {
    withEnv({ ...ENV, [name]: undefined }, () => {
      assert.equal(validateIntakePollerConfig().missing.includes(name), true);
    });
  }
});

test("[BR14][3.11] the example settings file holds no retired setting and every setting the workers require", () => {
  const example = JSON.parse(readFileSync(path.join(ROOT, "local.settings.example.json"), "utf8"));
  for (const name of RETIRED) {
    assert.equal(name in example.Values, false, name);
  }
  // With the example's own names set, nothing is reported missing.
  const values = Object.fromEntries(
    Object.keys(example.Values).map((name) => [name, ENV[name] ?? example.Values[name]])
  );
  withEnv({ ...Object.fromEntries(Object.keys(ENV).map((name) => [name, undefined])), ...withoutRetired(), ...values }, () => {
    assert.deepEqual(validateConfig().missing, []);
    assert.deepEqual(validateIntakePollerConfig().missing, []);
  });
});

// ---------------------------------------------------------------------------------------------
// Items 14 and 24 (R-28, row 3.12): the production guard and the update gate setting.
// Zeke 2026-12-15: SYNC_CREATE_GATE_PROPERTY is not read any more. The app loads and gates the
// same with it left out, blank, set to its old name, to another name or to "none", on both
// portals. The update gate rules (sandbox and production) are the ones from before 12/15.
// ---------------------------------------------------------------------------------------------

const PRODUCTION_PORTAL = "50317927";
// The create gate box of 12/11: only ever a value of the setting that is no longer read.
const CREATES = "centralreach_creates_only";
const UPDATES = "eligible_for_cr_integration_update";
// 12/29: with that update gate, exist_in_central_reach decides as well.
const withExist = (gates) =>
  gates.update.includes(UPDATES) ? { ...gates, exist: "exist_in_central_reach" } : gates;
const C = "SYNC_CREATE_GATE_PROPERTY";
const U = "SYNC_UPDATE_GATE_PROPERTY";
const R = "SYNC_RECORD_GATE_PROPERTY";
// Every state Azure may hold the retired setting in. "none" and a misspelt name were refused
// before 12/15; they change nothing now.
const CREATE_SETTING_STATES = [undefined, "", "   ", CREATES, ` ${CREATES} `, "centralreach_create_only", UPDATES, "sandbox_test_field", "none"];
// Every gate setting named, so the test process's own environment cannot leak in.
const GATE_ENV = {
  ...ENV,
  SYNC_CREATE_GATE_PROPERTY: undefined,
  SYNC_UPDATE_GATE_PROPERTY: undefined,
  INCLUDE_TEST_RECORDS: undefined
};
// Production as it must be set: the update gate by its exact name. The record gate is optional.
const PRODUCTION_ENV = {
  ...GATE_ENV,
  HUBSPOT_PORTAL_ID: PRODUCTION_PORTAL,
  SYNC_RECORD_GATE_PROPERTY: undefined,
  SYNC_UPDATE_GATE_PROPERTY: UPDATES
};
// The sandbox as Azure holds it today (read-only check 12/15), create setting included.
const LIVE_SANDBOX_ENV = {
  ...GATE_ENV,
  SYNC_RECORD_GATE_PROPERTY: "sandbox_test_field",
  SYNC_CREATE_GATE_PROPERTY: CREATES,
  SYNC_UPDATE_GATE_PROPERTY: UPDATES
};

// The worker and the poller both refuse the configuration and name the setting.
function assertRefused(env, name, label = JSON.stringify(env)) {
  withEnv(env, () => {
    assert.equal(validateConfig().invalid.includes(name), true, label);
    assert.equal(validateIntakePollerConfig().invalid.includes(name), true, label);
    assert.throws(() => getConfig(), new RegExp(`Invalid variables: .*${name}`), label);
    assert.throws(() => getIntakePollerConfig(), new RegExp(`Invalid variables: .*${name}`), label);
  });
}

// Valid for the worker and the poller, with these gate properties on each path.
function assertLoads(env, gates, label = JSON.stringify(env)) {
  withEnv(env, () => {
    for (const validation of [validateConfig(), validateIntakePollerConfig()]) {
      assert.equal(validation.isValid, true, label);
      assert.deepEqual(validation.missing, [], label);
      assert.deepEqual(validation.invalid, [], label);
    }
    for (const config of [getConfig(), getIntakePollerConfig()]) {
      assert.deepEqual(gateProperties(config.sync), withExist(gates), label);
      // The retired setting leaves no trace in the configuration.
      assert.equal("createGateProperty" in config.sync, false, label);
    }
  });
}

test("[BR4][3.12] the sandbox with no update gate setting reads sandbox_test_field on both paths", () => {
  withEnv(GATE_ENV, () => {
    for (const config of [getConfig(), getIntakePollerConfig()]) {
      assert.equal(config.sync.recordGateProperty, "sandbox_test_field");
      assert.equal(config.sync.updateGateProperty, null);
      assert.deepEqual(gateProperties(config.sync), {
        create: ["sandbox_test_field"],
        update: ["sandbox_test_field"]
      });
    }
  });
});

test("[BR4][3.12][12/15] SYNC_CREATE_GATE_PROPERTY present, absent, blank, misspelt or none: the sandbox and production load and gate exactly the same", () => {
  for (const create of CREATE_SETTING_STATES) {
    const label = `create setting ${JSON.stringify(create)}`;
    // The sandbox as it is set today: create on the record gate, update on both.
    assertLoads(
      { ...LIVE_SANDBOX_ENV, [C]: create },
      { create: ["sandbox_test_field"], update: ["sandbox_test_field", UPDATES] },
      `sandbox, ${label}`
    );
    // The sandbox with the record gate alone.
    assertLoads(
      { ...GATE_ENV, [C]: create },
      { create: ["sandbox_test_field"], update: ["sandbox_test_field"] },
      `sandbox record gate only, ${label}`
    );
    // Production without and with a record gate.
    assertLoads({ ...PRODUCTION_ENV, [C]: create }, { create: [], update: [UPDATES] }, `production, ${label}`);
    assertLoads(
      { ...PRODUCTION_ENV, [C]: create, [R]: "sandbox_test_field" },
      { create: ["sandbox_test_field"], update: ["sandbox_test_field", UPDATES] },
      `production with a record gate, ${label}`
    );
  }
});

test("[BR4][3.12][12/15] SYNC_CREATE_GATE_PROPERTY is never reported missing or invalid, on either portal", () => {
  for (const base of [GATE_ENV, LIVE_SANDBOX_ENV, PRODUCTION_ENV, { ...PRODUCTION_ENV, [U]: undefined }]) {
    for (const create of CREATE_SETTING_STATES) {
      withEnv({ ...base, [C]: create }, () => {
        for (const validation of [validateConfig(), validateIntakePollerConfig()]) {
          assert.equal(validation.missing.includes(C), false, JSON.stringify(create));
          assert.equal(validation.invalid.includes(C), false, JSON.stringify(create));
        }
      });
    }
  }
});

test("[BR4][3.12] SYNC_UPDATE_GATE_PROPERTY = none is invalid configuration on both portals", () => {
  for (const base of [GATE_ENV, LIVE_SANDBOX_ENV, PRODUCTION_ENV]) {
    for (const none of ["none", " NONE ", " None "]) {
      assertRefused({ ...base, [U]: none }, U);
    }
  }
});

test("[BR4][3.12] production refuses a missing, misspelt or other update gate property name, whatever SYNC_CREATE_GATE_PROPERTY holds", () => {
  const wrongNames = [
    undefined,
    "",
    // Case-sensitive: the name is sent to HubSpot as written.
    "Eligible_For_CR_Integration_Update",
    "centralreach_update_only",
    "sync_to_centralreach",
    "sandbox_test_field",
    // The old create name does not stand in for the update name.
    CREATES
  ];
  for (const name of wrongNames) {
    for (const create of [undefined, CREATES, UPDATES]) {
      assertRefused(
        { ...PRODUCTION_ENV, [U]: name, [C]: create, [R]: "sandbox_test_field" },
        U,
        JSON.stringify({ name, create })
      );
    }
  }
});

test("[BR4][3.12] production refuses SYNC_RECORD_GATE_PROPERTY = none and INCLUDE_TEST_RECORDS = true", () => {
  for (const none of ["none", " None "]) {
    assertRefused({ ...PRODUCTION_ENV, SYNC_RECORD_GATE_PROPERTY: none }, "SYNC_RECORD_GATE_PROPERTY");
  }
  for (const yes of ["true", " TRUE "]) {
    assertRefused({ ...PRODUCTION_ENV, INCLUDE_TEST_RECORDS: yes }, "INCLUDE_TEST_RECORDS");
  }
});

test("[BR4][3.12][12/15] production with the exact update gate name and no SYNC_RECORD_GATE_PROPERTY is valid; its create path then has no gate property", () => {
  // INCLUDE_TEST_RECORDS other than true (any case) is read as false at run time and not flagged.
  for (const extra of [
    {},
    { [U]: ` ${UPDATES} ` },
    { INCLUDE_TEST_RECORDS: "false" },
    { INCLUDE_TEST_RECORDS: "yes" },
    { INCLUDE_TEST_RECORDS: "1" }
  ]) {
    assertLoads({ ...PRODUCTION_ENV, ...extra }, { create: [], update: [UPDATES] }, JSON.stringify(extra));
    withEnv({ ...PRODUCTION_ENV, ...extra }, () => {
      assert.deepEqual(getConfig().sync.recordGateProperty, null);
      assert.equal(getConfig().sync.includeTestRecords, false);
    });
  }
});

// Decision 77: the update gate next to the record gate (the sandbox needs the record gate with
// the update gate setting); "none" only with no update gate setting.
test("[BR4][3.12] the sandbox accepts only the production update gate name (12/29: another one would leave out the exist check), SYNC_RECORD_GATE_PROPERTY = none without the update gate setting, and INCLUDE_TEST_RECORDS = true", () => {
  assertLoads(
    { ...GATE_ENV, [C]: "box_a", [U]: UPDATES },
    { create: ["sandbox_test_field"], update: ["sandbox_test_field", UPDATES] }
  );
  for (const other of ["box_b", "centralreach_updates_only", "Eligible_For_CR_Integration_Update"]) {
    assertRefused({ ...GATE_ENV, [U]: other }, U);
  }
  withEnv({ ...GATE_ENV, SYNC_RECORD_GATE_PROPERTY: "none", INCLUDE_TEST_RECORDS: "true" }, () => {
    assert.equal(validateConfig().isValid, true);
    const config = getConfig();
    assert.equal(config.sync.includeTestRecords, true);
    assert.deepEqual(gateProperties(config.sync), { create: [], update: [] });
  });
});

test("[BR4][3.12][12/15] with the update gate setting not set, SYNC_RECORD_GATE_PROPERTY is still required on both portals; the create setting does not stand in for it", () => {
  for (const portal of [SANDBOX_PORTAL, PRODUCTION_PORTAL]) {
    for (const create of [undefined, CREATES]) {
      withEnv(
        { ...GATE_ENV, HUBSPOT_PORTAL_ID: portal, [R]: undefined, [C]: create },
        () => {
          assert.equal(validateConfig().missing.includes(R), true, portal);
          assert.equal(validateIntakePollerConfig().missing.includes(R), true, portal);
        }
      );
    }
  }
});

// Zeke 2026-11-25 and 12/15: the record gate, when set, is enforced on both paths; the update
// gate adds its property to the update path. Every combination of the three settings, on both
// portals: what is missing, what is invalid, and the gate properties of each path when valid.
test("[BR4][3.12][12/15] every combination of the record gate, the retired create setting and the update gate, on the sandbox and in production", () => {
  const RECORD = "sandbox_test_field";
  const combos = [];
  for (const record of [undefined, RECORD]) {
    for (const creates of [undefined, CREATES]) {
      for (const updates of [undefined, UPDATES]) {
        combos.push({ record, creates, updates });
      }
    }
  }
  for (const portal of [SANDBOX_PORTAL, PRODUCTION_PORTAL]) {
    for (const { record, creates, updates } of combos) {
      const label = JSON.stringify({ portal, record, creates, updates });
      // Decision 77: only production may leave the record gate out, and only with the update gate.
      const recordOptional = portal === PRODUCTION_PORTAL && Boolean(updates);
      const expectedMissing = !record && !recordOptional ? [R] : [];
      // Production: the update gate must be its exact name, so a missing one is invalid.
      const expectedInvalid = portal === PRODUCTION_PORTAL && !updates ? [U] : [];
      withEnv(
        { ...GATE_ENV, HUBSPOT_PORTAL_ID: portal, [R]: record, [C]: creates, [U]: updates },
        () => {
          for (const validation of [validateConfig(), validateIntakePollerConfig()]) {
            assert.deepEqual(validation.missing, expectedMissing, label);
            assert.deepEqual(validation.invalid, expectedInvalid, label);
          }
          if (expectedMissing.length > 0 || expectedInvalid.length > 0) {
            assert.throws(() => getConfig(), /Configuration validation failed/, label);
            assert.throws(() => getIntakePollerConfig(), /Configuration validation failed/, label);
            return;
          }
          const expected = {
            create: [record].filter(Boolean),
            update: [record, updates].filter(Boolean)
          };
          for (const config of [getConfig(), getIntakePollerConfig()]) {
            assert.deepEqual(gateProperties(config.sync), withExist(expected), label);
          }
        }
      );
    }
  }
});

test("[BR4][3.12] SYNC_RECORD_GATE_PROPERTY = none with the update gate setting is refused on the sandbox (decision 77) and in production", () => {
  for (const create of [undefined, CREATES]) {
    const env = { ...GATE_ENV, [C]: create, [U]: UPDATES, [R]: "none" };
    assertRefused(env, R);
    assertRefused({ ...env, HUBSPOT_PORTAL_ID: PRODUCTION_PORTAL }, R);
  }
});

// ---------------------------------------------------------------------------------------------
// Decision 77 (Zeke 2026-11-25, "Build the guard"): on the sandbox the update gate setting never
// runs without the record gate. A missing, blank or "none" SYNC_RECORD_GATE_PROPERTY next to it
// is refused before any HubSpot or CentralReach call. Production unchanged.
// ---------------------------------------------------------------------------------------------

// Not set, blank, spaces, "none" in two cases. The first three are reported missing, "none" invalid.
const RECORD_GATE_REFUSED = [
  [undefined, "missing"],
  ["", "missing"],
  ["   ", "missing"],
  ["none", "invalid"],
  [" NONE ", "invalid"]
];
const SANDBOX_UPDATE_GATE_SETTINGS = [
  ["the update gate setting", { [U]: UPDATES }],
  ["the update gate setting next to the retired create setting", { [C]: CREATES, [U]: UPDATES }]
];

// The worker and the poller both refuse it, name SYNC_RECORD_GATE_PROPERTY and print no value.
function assertRecordGateRefused(env, kind, label) {
  withEnv(env, () => {
    for (const validation of [validateConfig(), validateIntakePollerConfig()]) {
      assert.equal(validation.isValid, false, label);
      assert.equal(validation[kind].includes("SYNC_RECORD_GATE_PROPERTY"), true, label);
    }
    for (const load of [getConfig, getIntakePollerConfig]) {
      let message = "";
      assert.throws(() => {
        try {
          load();
        } catch (error) {
          message = error.message;
          throw error;
        }
      }, label);
      const heading = kind === "missing" ? "Missing variables" : "Invalid variables";
      assert.match(message, new RegExp(`${heading}: .*SYNC_RECORD_GATE_PROPERTY`), label);
      assert.doesNotMatch(message, /none|sandbox_test_field|centralreach_/i, label);
    }
  });
}

test("[BR4][3.12] decision 77: on the sandbox, the update gate setting with SYNC_RECORD_GATE_PROPERTY not set, blank, spaces or none is refused and names the setting without its value", () => {
  for (const [paths, pathEnv] of SANDBOX_UPDATE_GATE_SETTINGS) {
    for (const [record, kind] of RECORD_GATE_REFUSED) {
      assertRecordGateRefused(
        { ...GATE_ENV, ...pathEnv, SYNC_RECORD_GATE_PROPERTY: record },
        kind,
        `${paths}, record gate ${JSON.stringify(record)}`
      );
    }
  }
});

test("[BR4][3.12][12/15] decision 77: on the sandbox, the retired create setting alone does not trip the guard: the record gate is still required, and none is the off switch as with no path setting", () => {
  for (const blank of [undefined, "", "   "]) {
    assertRecordGateRefused({ ...GATE_ENV, [C]: CREATES, [R]: blank }, "missing", JSON.stringify(blank));
  }
  for (const none of ["none", " NONE "]) {
    assertLoads({ ...GATE_ENV, [C]: CREATES, [R]: none }, { create: [], update: [] }, none);
  }
});

test("[BR4][3.12] decision 77: on the sandbox, the update gate setting with the record gate set is accepted and gates on the record gate too", () => {
  for (const [paths, pathEnv] of SANDBOX_UPDATE_GATE_SETTINGS) {
    assertLoads(
      { ...GATE_ENV, ...pathEnv, SYNC_RECORD_GATE_PROPERTY: " sandbox_test_field " },
      { create: ["sandbox_test_field"], update: ["sandbox_test_field", UPDATES] },
      paths
    );
  }
});

test("[BR4][3.12] decision 77: on the sandbox with no path setting, the record gate alone is unchanged (set: gated; none: off; not set or blank: missing)", () => {
  withEnv(GATE_ENV, () => {
    assert.deepEqual(gateProperties(getConfig().sync), {
      create: ["sandbox_test_field"],
      update: ["sandbox_test_field"]
    });
  });
  for (const none of ["none", " NONE "]) {
    withEnv({ ...GATE_ENV, SYNC_RECORD_GATE_PROPERTY: none }, () => {
      for (const validation of [validateConfig(), validateIntakePollerConfig()]) {
        assert.equal(validation.isValid, true, none);
      }
      for (const config of [getConfig(), getIntakePollerConfig()]) {
        assert.deepEqual(gateProperties(config.sync), { create: [], update: [] }, none);
      }
    });
  }
  for (const blank of [undefined, "", "   "]) {
    withEnv({ ...GATE_ENV, SYNC_RECORD_GATE_PROPERTY: blank }, () => {
      for (const validation of [validateConfig(), validateIntakePollerConfig()]) {
        assert.deepEqual(validation.missing, ["SYNC_RECORD_GATE_PROPERTY"], JSON.stringify(blank));
        assert.deepEqual(validation.invalid, [], JSON.stringify(blank));
      }
    });
  }
});

// Production, every combination of the record gate (not set / set / none) and the update gate
// (not set / set), each with the retired create setting left out and set. The outcomes are the
// 12/15 rule, written out by hand (not a comparison with d1568eb, which refused production
// without the create setting); the create setting is not reported and adds no gate property.
test("[BR4][3.12][12/15] production gate settings match the 12/15 rule: every combination of the record gate and the update gate gives the missing and invalid settings written out here, the same with and without SYNC_CREATE_GATE_PROPERTY", () => {
  const RECORD = "sandbox_test_field";
  // [record, updates, expected missing, expected invalid, gates when valid]
  const table = [
    [undefined, undefined, [R], [U]],
    [undefined, UPDATES, [], [], { create: [], update: [UPDATES] }],
    [RECORD, undefined, [], [U]],
    [RECORD, UPDATES, [], [], { create: [RECORD], update: [RECORD, UPDATES] }],
    ["none", UPDATES, [], [R]],
    ["none", undefined, [], [U, R]]
  ];
  for (const [record, updates, missing, invalid, gates] of table) {
    for (const creates of [undefined, CREATES]) {
      const label = JSON.stringify({ record, creates, updates });
      withEnv({ ...PRODUCTION_ENV, [R]: record, [C]: creates, [U]: updates }, () => {
        for (const validation of [validateConfig(), validateIntakePollerConfig()]) {
          assert.deepEqual(validation.missing, missing, label);
          assert.deepEqual(validation.invalid, invalid, label);
        }
        if (!gates) {
          assert.throws(() => getConfig(), /Configuration validation failed/, label);
          assert.throws(() => getIntakePollerConfig(), /Configuration validation failed/, label);
          return;
        }
        for (const config of [getConfig(), getIntakePollerConfig()]) {
          assert.deepEqual(gateProperties(config.sync), withExist(gates), label);
        }
      });
    }
  }
});

test("[BR4][3.12] the production update gate name is eligible_for_cr_integration_update (12/29) and it is the only production path gate", () => {
  assert.deepEqual({ ...PRODUCTION_GATE_PROPERTIES }, { SYNC_UPDATE_GATE_PROPERTY: "eligible_for_cr_integration_update" });
});

// A record gate named the same as the update gate property would be merged into the update path's
// property by gateProperties, gating that path on that checkbox alone.
test("[BR4][3.12] decision 77: on the sandbox, a record gate that names the update gate property (any case) is refused without its value; a different name is accepted", () => {
  for (const pathEnv of [{ [C]: "box_a", [U]: UPDATES }, { [U]: UPDATES }]) {
    for (const record of [UPDATES, ` ${UPDATES} `, "Eligible_For_CR_Integration_Update"]) {
      assertRecordGateRefused(
        { ...GATE_ENV, ...pathEnv, SYNC_RECORD_GATE_PROPERTY: record },
        "invalid",
        `${JSON.stringify(pathEnv)}, record gate ${JSON.stringify(record)}`
      );
    }
  }
  assertRecordGateRefused({ ...LIVE_SANDBOX_ENV, [R]: UPDATES }, "invalid", "production update name as the record gate");
  // 12/15: the retired create setting's value is not a path property, so it is not compared.
  assertLoads({ ...GATE_ENV, [C]: "box_a", [U]: UPDATES, [R]: "box_a" }, { create: ["box_a"], update: ["box_a", UPDATES] });
  assertLoads({ ...LIVE_SANDBOX_ENV, [R]: "box_c" }, { create: ["box_c"], update: ["box_c", UPDATES] });
});

// The portal ID is trimmed before the production check, so a padded production ID gets production
// rules: the record gate may be left out, and INCLUDE_TEST_RECORDS = true is refused.
test("[BR4][3.12] a space-padded production HUBSPOT_PORTAL_ID gets the production gate rules", () => {
  const padded = { ...PRODUCTION_ENV, HUBSPOT_PORTAL_ID: ` ${PRODUCTION_PORTAL} ` };
  assertLoads(padded, { create: [], update: [UPDATES] });
  assertRefused({ ...padded, INCLUDE_TEST_RECORDS: "true" }, "INCLUDE_TEST_RECORDS");
  assertRefused({ ...padded, [U]: undefined, [R]: "sandbox_test_field" }, U);
});

// ---------------------------------------------------------------------------------------------
// Decision 77, run level: with the guard tripped (sandbox, the update gate setting, record gate not
// set or "none"), every entry point stops before any HubSpot or CentralReach call. The real
// getConfig / getIntakePollerConfig run; every HubSpot, CentralReach, Cosmos and Service Bus
// dependency only counts its calls, and any axios request is counted too.
// ---------------------------------------------------------------------------------------------

const GUARD_TRIPPED_ENVS = [
  ["record gate not set", { ...GATE_ENV, SYNC_CREATE_GATE_PROPERTY: CREATES, SYNC_UPDATE_GATE_PROPERTY: UPDATES, SYNC_RECORD_GATE_PROPERTY: undefined }],
  ["record gate none", { ...GATE_ENV, SYNC_CREATE_GATE_PROPERTY: CREATES, SYNC_UPDATE_GATE_PROPERTY: UPDATES, SYNC_RECORD_GATE_PROPERTY: "none" }]
];

// The outside calls of the workers, the fan-out and the poller.
const OUTSIDE_CALLS = [
  "createHubSpotClient",
  "createCentralReachClient",
  "createStateClient",
  "createServiceBusClient",
  "ensureServiceBusClient",
  "getDealById",
  "getContactById",
  "getBtRbtRecordById",
  "getBcbaRecordById",
  "listAssociations",
  "readObjectsBatch",
  "updateDealProperties",
  "writeEmployeeWriteback",
  "findHubSpotRecordsByEmployeeId",
  "findHubSpotRecordsByWorkdayId",
  "searchObjectPage",
  "createOrUpdateClient",
  "findClientByExternalSystemId",
  "updateClientMetadata",
  "createOrUpdateEmployee",
  "findEmployeeByExternalSystemId",
  "getEmployeeByContactId",
  "sendClientSyncMessage",
  "acquireLease",
  "releaseLease",
  "getState",
  "putState"
];

function countingDependencies(calls) {
  const dependencies = Object.fromEntries(
    OUTSIDE_CALLS.map((name) => [
      name,
      (...args) => {
        void args;
        calls.push(name);
        return undefined;
      }
    ])
  );
  return { ...dependencies, safeLog: () => {}, buildErrorLog: ({ stage }) => ({ stage }) };
}

// Sets the settings for an async run, and counts every axios request made meanwhile.
async function withGuardTripped(env, run) {
  const previous = {};
  for (const [name, value] of Object.entries(env)) {
    previous[name] = process.env[name];
    if (value === undefined) {
      delete process.env[name];
    } else {
      process.env[name] = value;
    }
  }
  const previousAdapter = axios.defaults.adapter;
  const httpCalls = [];
  axios.defaults.adapter = async (requestConfig) => {
    httpCalls.push(requestConfig.url);
    throw new Error("no HTTP call is expected");
  };
  try {
    await run();
  } finally {
    axios.defaults.adapter = previousAdapter;
    for (const [name, value] of Object.entries(previous)) {
      if (value === undefined) {
        delete process.env[name];
      } else {
        process.env[name] = value;
      }
    }
  }
  return httpCalls;
}

// A queue run that fails is either thrown (dead-letter) or retried; both are a failed run.
async function queueOutcome(run) {
  const scheduled = [];
  let thrown = null;
  try {
    await run(async (message) => {
      scheduled.push(message);
    });
  } catch (error) {
    thrown = error;
  }
  return { failed: Boolean(thrown) || scheduled.length > 0, scheduled };
}

const QUEUE_RUNS = [
  [
    "Case worker",
    (calls) => (scheduleRetry) =>
      processClientQueue(
        { dealId: "deal-1", workflow: "clientSync", source: "hubspotWorkflow", portalId: SANDBOX_PORTAL },
        {},
        { runWorkflow: (input) => runClientSyncWorkflow(input, countingDependencies(calls)), scheduleRetry }
      )
  ],
  [
    "Contact fan-out on the Case queue",
    (calls) => (scheduleRetry) =>
      processClientQueue(
        { contactId: "c-1", workflow: "contactChange", source: "hubspotWorkflow", portalId: SANDBOX_PORTAL },
        {},
        { runContactFanOut: (input) => runContactFanOutWorkflow(input, countingDependencies(calls)), scheduleRetry }
      )
  ],
  [
    "BT/RBT worker",
    (calls) => (scheduleRetry) =>
      processEmployeeQueue(
        { recordId: "HS1", employeeType: "bt_rbt", workflow: "employeeSync", source: "hubspotWorkflow", portalId: SANDBOX_PORTAL },
        {},
        { runWorkflow: (input) => runEmployeeSyncWorkflow(input, countingDependencies(calls)), scheduleRetry }
      )
  ],
  [
    "BCBA worker",
    (calls) => (scheduleRetry) =>
      processEmployeeQueue(
        { recordId: "HS2", employeeType: "bcba", workflow: "employeeSync", source: "hubspotWorkflow", portalId: SANDBOX_PORTAL },
        {},
        { runWorkflow: (input) => runEmployeeSyncWorkflow(input, countingDependencies(calls)), scheduleRetry }
      )
  ]
];

for (const [label, env] of GUARD_TRIPPED_ENVS) {
  for (const [kind, makeRun] of QUEUE_RUNS) {
    test(`[BR4][3.12] decision 77: sandbox, two path settings, ${label}: the ${kind} fails the run with no HubSpot or CentralReach call`, async () => {
      const calls = [];
      let outcome;
      const httpCalls = await withGuardTripped(env, async () => {
        outcome = await queueOutcome(makeRun(calls));
      });
      assert.equal(outcome.failed, true);
      assert.deepEqual(calls, []);
      assert.deepEqual(httpCalls, []);
    });
  }

  test(`[BR4][3.12] decision 77: sandbox, two path settings, ${label}: the hourly poller fails the run with no HubSpot search and nothing queued`, async () => {
    const calls = [];
    const httpCalls = await withGuardTripped(env, async () => {
      await assert.rejects(
        intakePoller({}, {}, countingDependencies(calls)),
        /SYNC_RECORD_GATE_PROPERTY/
      );
    });
    assert.deepEqual(calls, []);
    assert.deepEqual(httpCalls, []);
  });

  test(`[BR4][3.12] decision 77: sandbox, two path settings, ${label}: the HTTP test functions refuse with no HubSpot or CentralReach call`, async () => {
    const httpCalls = await withGuardTripped(env, async () => {
      const poller = await intakePollerHttpTest({}, {});
      assert.equal(poller.status, 500);
      assert.equal(poller.jsonBody.error.code, "MISSING_REQUIRED_CONFIG");

      const connectivity = await connectivityTest({}, {});
      assert.equal(connectivity.jsonBody.ok, false);
      const named = [...connectivity.jsonBody.env.missingNames, ...connectivity.jsonBody.env.invalidNames];
      assert.deepEqual(named, ["SYNC_RECORD_GATE_PROPERTY"]);
      assert.deepEqual(connectivity.jsonBody.clients, {
        hubspot: false,
        centralReach: false,
        cosmos: false,
        serviceBus: false
      });
    });
    assert.deepEqual(httpCalls, []);
  });

  // The webhook reads no gate and makes no HubSpot or CentralReach call: it only queues the
  // record ID, and the worker that takes the message refuses it (the tests above).
  test(`[BR4][3.12] decision 77: sandbox, two path settings, ${label}: the webhook only queues the record ID, with no HubSpot or CentralReach call`, async () => {
    const sent = [];
    const httpCalls = await withGuardTripped(env, async () => {
      const settings = readWebhookSettings(process.env);
      const rawBody = JSON.stringify({ objectTypeId: "0-3", recordId: "12345" });
      const response = await hubspotWebhook(signedRequest(rawBody, settings), {}, {
        settings,
        rawBody,
        sendClientSyncMessage: async (message) => {
          sent.push(message);
        }
      });
      assert.equal(response.status, 202);
    });
    assert.deepEqual(sent.map((message) => message.dealId), ["12345"]);
    assert.deepEqual(httpCalls, []);
  });
}

// ---------------------------------------------------------------------------------------------
// Fix pass 12/15 (review SHOULD-FIX 2): the retired create gate box is still refused as the
// sandbox record gate (as d1568eb did), and a left-over SYNC_CREATE_GATE_PROPERTY gets one
// warning, never an error. The import is here, not at the top, so no earlier line of this file
// moves (the test matrix cites tests by line).
// ---------------------------------------------------------------------------------------------
import { resetRetiredCreateGateWarning, warnRetiredCreateGateSetting } from "../../lib/config.mjs";

test("[BR4][3.12][12/15] decision 77: on the sandbox, a record gate that names the retired box centralreach_creates_only (any case) is refused, with the create setting present or left out", () => {
  for (const createSetting of [undefined, CREATES, "box_a"]) {
    for (const record of [CREATES, ` ${CREATES} `, "CentralReach_Creates_Only", "CENTRALREACH_CREATES_ONLY"]) {
      assertRecordGateRefused(
        { ...GATE_ENV, [C]: createSetting, [U]: UPDATES, [R]: record },
        "invalid",
        `create setting ${JSON.stringify(createSetting)}, record gate ${JSON.stringify(record)}`
      );
    }
  }
  // The live sandbox value, and any other name, still loads.
  assertLoads(LIVE_SANDBOX_ENV, { create: ["sandbox_test_field"], update: ["sandbox_test_field", UPDATES] });
  assertLoads({ ...LIVE_SANDBOX_ENV, [R]: "centralreach_creates" }, { create: ["centralreach_creates"], update: ["centralreach_creates", UPDATES] });
});

test("[BR4][3.12][12/15] a left-over SYNC_CREATE_GATE_PROPERTY logs one warning at config load that it is ignored, never fails, and changes nothing; no warning when it is left out or blank", () => {
  const warnings = [];
  const realWarn = console.warn;
  console.warn = (...args) => warnings.push(args);
  try {
    // Left out or blank: no warning, however often the configuration loads.
    for (const value of [undefined, "", "   "]) {
      resetRetiredCreateGateWarning();
      withEnv({ ...LIVE_SANDBOX_ENV, [C]: value }, () => {
        getConfig();
        getIntakePollerConfig();
      });
      assert.deepEqual(warnings, [], JSON.stringify(value));
    }
    // Present, with any value, on either portal: one warning for the process, and the same load.
    for (const env of [LIVE_SANDBOX_ENV, PRODUCTION_ENV]) {
      for (const value of [CREATES, "centralreach_create_only", "none"]) {
        resetRetiredCreateGateWarning();
        warnings.length = 0;
        withEnv({ ...env, [C]: value }, () => {
          const first = getConfig();
          const again = getConfig();
          const poller = getIntakePollerConfig();
          assert.deepEqual(again.sync, first.sync);
          assert.deepEqual(gateProperties(poller.sync), gateProperties(first.sync));
          assert.equal("createGateProperty" in first.sync, false);
        });
        assert.equal(warnings.length, 1, value);
        assert.match(String(warnings[0][0]), /SYNC_CREATE_GATE_PROPERTY is set but ignored/, value);
        // The line names the setting, never its value.
        assert.equal(JSON.stringify(warnings[0]).includes(value), false, value);
      }
    }
    // A logger that throws does not stop the load.
    resetRetiredCreateGateWarning();
    assert.equal(
      warnRetiredCreateGateSetting({ [C]: CREATES }, () => {
        throw new Error("log failed");
      }),
      true
    );
    assert.equal(warnRetiredCreateGateSetting({ [C]: CREATES }), false);
  } finally {
    console.warn = realWarn;
    resetRetiredCreateGateWarning();
  }
});

// Zeke 12/18: "For the bcba's include an option to also never deactivate bcba's once Sara
// confirms." Not set or true: on (the 12/11 rule, the default); false: off. Any other value is
// refused by the workers (they read it), never guessed; the poller does not read it.
const BCBA_SIGNAL = "BCBA_INACTIVE_SIGNAL_DEACTIVATE";

test("[BR12][Danny-4] Zeke 12/18 BCBA_INACTIVE_SIGNAL_DEACTIVATE: true is on; not set, blank (12/29) or false is off (any case, trimmed); the employee create flags are unchanged", () => {
  const cases = [
    [undefined, false],
    ["", false],
    ["true", true],
    [" TRUE ", true],
    ["false", false],
    [" False ", false]
  ];
  for (const [value, expected] of cases) {
    withEnv({ ...ENV, ...withoutRetired(), [BCBA_SIGNAL]: value }, () => {
      assert.equal(validateConfig().isValid, true, String(value));
      const { features } = getConfig();
      assert.deepEqual(
        features,
        { allowEmployeeCreate: false, putOnlyMode: true, bcbaInactiveSignalDeactivate: expected, workdayIdIsExternalSystemId: false },
        String(value)
      );
      assert.equal(bcbaInactiveSignalDeactivate({ [BCBA_SIGNAL]: value }), expected, String(value));
    });
  }
});

test("[BR12][Danny-4] Zeke 12/18 BCBA_INACTIVE_SIGNAL_DEACTIVATE with any other value: the workers refuse the configuration and name it; the poller still loads", () => {
  for (const value of ["yes", "no", "on", "off", "0", "1", "flase", "none"]) {
    withEnv({ ...ENV, ...withoutRetired(), [BCBA_SIGNAL]: value }, () => {
      const worker = validateConfig();
      assert.equal(worker.isValid, false, value);
      assert.deepEqual(worker.invalid, [BCBA_SIGNAL], value);
      assert.throws(() => getConfig(), new RegExp(`Invalid variables: ${BCBA_SIGNAL}`), value);
      assert.throws(
        () => bcbaInactiveSignalDeactivate({ [BCBA_SIGNAL]: value }),
        new RegExp(`Invalid configuration: ${BCBA_SIGNAL}`),
        value
      );
      assert.equal(validateIntakePollerConfig().isValid, true, value);
      assert.doesNotThrow(() => getIntakePollerConfig(), value);
    });
  }
});

test("[12/29] EMPLOYEE_EXTERNAL_SYSTEM_ID: the record ID unless workday_id is set; any other value is refused", () => {
  const name = "EMPLOYEE_EXTERNAL_SYSTEM_ID";
  for (const [value, expected] of [[undefined, false], ["", false], ["record_id", false], [" Workday_ID ", true]]) {
    withEnv({ ...ENV, ...withoutRetired(), [name]: value }, () => {
      assert.equal(getConfig().features.workdayIdIsExternalSystemId, expected, String(value));
    });
  }
  withEnv({ ...ENV, ...withoutRetired(), [name]: "workday" }, () => {
    assert.throws(() => getConfig(), new RegExp(name));
  });
});
