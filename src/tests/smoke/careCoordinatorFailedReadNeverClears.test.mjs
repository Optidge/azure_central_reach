// 12/04 Zeke: the Care Coordinator (Case 138851, BCBA 140495) follows hubspot_owner_id as HubSpot
// returns it ("only update the Care Coordinator based on what's read from hubspot"): a removed
// owner clears it; a deactivated owner sends its name; an owner ID HubSpot returns no owner for
// leaves it untouched with a warning. SAFETY: a failed owner read (401/403 refused, 429 or 5xx after the client's own
// retries, a 200 with no usable owner) is never read as "no owner": the run fails before any
// CentralReach write of the field, so a Care Coordinator the integration wrote is never cleared by
// it. Nothing changes for the BT/RBT, which has no Care Coordinator field. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import {
  CENTRAL_REACH_CLIENT_METADATA_FIELDS,
  CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS
} from "../../constants/centralReach.mjs";
import { ownersReadRefusedError } from "../../lib/hubspotClient.mjs";
import { HubSpotReadError } from "../../lib/mappedState.mjs";
import { runClientSyncWorkflow } from "../../workflows/clientSyncWorkflow.mjs";
import { runEmployeeSyncWorkflow } from "../../workflows/employeeSyncWorkflow.mjs";
import { OWNER_NOT_FOUND } from "../../lib/hubspotClient.mjs";
import {
  FAKE_OWNER_ID,
  clientWorkflowDeps,
  employeeWorkflowDeps,
  fakeOwners,
  httpError
} from "./stage2Fakes.mjs";
import { CASE_LINK, BCBA_LINK, linkedBcba, linkedBt, linkedCase, setup } from "./stage3WorkerFakes.mjs";

const FAILED_READS = [
  ["401 refused", () => ownersReadRefusedError(401)],
  ["403 refused", () => ownersReadRefusedError(403)],
  ["429 after retries", () => httpError(429)],
  ["500 after retries", () => httpError(500)],
  ["503 after retries", () => httpError(503)],
  ["a 200 with no usable owner", () => new HubSpotReadError("owners", 200)]
];

const SIDES = [
  {
    id: "C10",
    name: "Case 138851",
    fieldId: CENTRAL_REACH_CLIENT_METADATA_FIELDS.CARE_COORDINATOR,
    link: CASE_LINK,
    record: (cr) => linkedCase(cr, { hubspot_owner_id: FAKE_OWNER_ID }),
    // The Case worker logs each mapper warning with its code and reason.
    warnedNotFound: (logs) =>
      logs.some(
        (entry) => entry.meta?.code === "care_coordinator_not_ready" && entry.meta.status === "owner_not_found"
      ),
    run: (record, getOwnerById, logs) =>
      runClientSyncWorkflow(
        { dealId: "deal-1" },
        { ...clientWorkflowDeps({ record, logs }), ...(getOwnerById ? { getOwnerById } : {}) }
      )
  },
  {
    id: "B11",
    name: "BCBA 140495",
    fieldId: CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.BCBA_CARE_COORDINATOR,
    link: BCBA_LINK,
    record: (cr) => linkedBcba(cr, { hubspot_owner_id: FAKE_OWNER_ID }),
    // The employee worker logs the mapper's warning codes only (warningCodes), never a reason.
    warnedNotFound: (logs) =>
      logs.some((entry) => (entry.meta?.warningCodes || []).includes("care_coordinator_not_ready")),
    run: (record, getOwnerById, logs) =>
      runEmployeeSyncWorkflow(
        { recordId: "HS2", employeeType: "bcba" },
        { ...employeeWorkflowDeps({ record, logs }), ...(getOwnerById ? { getOwnerById } : {}) }
      )
  }
];

const fieldWrites = (cr, fieldId) =>
  cr.calls.filter((call) => call.method !== "GET" && call.url.endsWith(`/metadata/${fieldId}`));

for (const side of SIDES) {
  test(`[${side.id}][12/04][SAFETY] ${side.name}: a failed owner read never clears the Care Coordinator, and the saved hash stays`, async () => {
    for (const [label, makeError] of FAILED_READS) {
      const { container, cr } = setup();
      const record = side.record(cr);
      await side.run(record);
      assert.equal(fieldWrites(cr, side.fieldId).length, 1, `${label}: the name was written`);
      const savedHash = container.get(side.link.pk, side.link.id).data.fieldHashes[`metadata.${side.fieldId}`];

      // The owner changes (so the run would write) and its read fails.
      record.properties.hubspot_owner_id = "9002";
      cr.calls.length = 0;
      const failing = async () => {
        throw makeError();
      };
      let outcome = null;
      try {
        outcome = await side.run(record, failing);
      } catch {
        outcome = "thrown";
      }
      assert.notEqual(outcome?.status, "success", label);
      assert.deepEqual(fieldWrites(cr, side.fieldId), [], `${label}: no PUT and no DELETE`);
      assert.deepEqual(
        cr.calls.filter((call) => call.method !== "GET"),
        [],
        `${label}: no CentralReach write at all`
      );
      assert.equal(
        container.get(side.link.pk, side.link.id).data.fieldHashes[`metadata.${side.fieldId}`],
        savedHash,
        label
      );
    }
  });

  test(`[${side.id}][12/04] ${side.name}: a deactivated owner is no clear: its name, as HubSpot returns it (archived), is sent`, async () => {
    const { cr } = setup();
    const record = side.record(cr);
    // The archived read answers the deactivated owner's name (getOwnerById, ?archived=true).
    const directory = {
      [FAKE_OWNER_ID]: { firstName: "Casey", lastName: "Jordan", email: "c@example.com" },
      9002: { firstName: "Dana", lastName: "Former", email: "d@example.com" }
    };
    await side.run(record, fakeOwners(directory).getOwnerById);
    record.properties.hubspot_owner_id = "9002";
    cr.calls.length = 0;
    const result = await side.run(record, fakeOwners(directory).getOwnerById);
    assert.equal(result.status, "success");
    const writes = fieldWrites(cr, side.fieldId);
    assert.deepEqual(writes.map((call) => call.method), ["PUT"]);
    assert.equal(JSON.stringify(writes[0].body).includes("Dana"), true);
  });

  test(`[${side.id}][12/04] ${side.name}: an owner ID HubSpot returns no owner for (404 on both reads) leaves the field untouched: no PUT, no DELETE, the saved hash stays, the warning names owner_not_found`, async () => {
    const { container, cr } = setup();
    const record = side.record(cr);
    await side.run(record);
    const savedHash = container.get(side.link.pk, side.link.id).data.fieldHashes[`metadata.${side.fieldId}`];
    record.properties.hubspot_owner_id = "9003";
    cr.calls.length = 0;
    const logs = [];
    const notFound = async () => OWNER_NOT_FOUND;
    const result = await side.run(record, notFound, logs);
    // Nothing else changed and the field is left out, so the run is a noop.
    assert.equal(result.status, "noop");
    assert.deepEqual(fieldWrites(cr, side.fieldId), []);
    assert.equal(
      container.get(side.link.pk, side.link.id).data.fieldHashes[`metadata.${side.fieldId}`],
      savedHash
    );
    assert.equal(side.warnedNotFound(logs), true);
  });
}

test("[B11][12/04] BT/RBT: no Care Coordinator field: an owner on the record is never read and nothing is sent to 140495", async () => {
  const { cr } = setup();
  const record = linkedBt(cr, { hubspot_owner_id: FAKE_OWNER_ID });
  const owners = fakeOwners();
  await runEmployeeSyncWorkflow(
    { recordId: "HS1", employeeType: "bt_rbt" },
    { ...employeeWorkflowDeps({ record }), getOwnerById: owners.getOwnerById }
  );
  assert.deepEqual(owners.calls, []);
  assert.deepEqual(
    fieldWrites(cr, CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS.BCBA_CARE_COORDINATOR),
    []
  );
});
