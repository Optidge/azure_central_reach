// 12/04 Danny (D-2026-12-04-22): the Medicaid ID state comes from the Case property
// referring_provider_medicaid_id_state (a two-letter code), not from the ID text. CentralReach
// has one field for the pair, 141233. Format proposed, not confirmed (D-2026-12-04-06):
// "<ID> <ST>"; the ID alone when the state is blank (unchanged output for every existing Case
// with no state); the ID as stored when it already ends with that state. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import { CENTRAL_REACH_CLIENT_METADATA_FIELDS } from "../../constants/centralReach.mjs";
import {
  buildClientMetadata,
  medicaidIdWithState
} from "../../mappings/client/buildClientMetadata.mjs";
import { CASE_PROPERTIES, caseRequestProperties } from "../../mappings/client/clientProperties.mjs";
import { runClientSyncWorkflow } from "../../workflows/clientSyncWorkflow.mjs";
import { clientWorkflowDeps, hubspotAnswer } from "./stage2Fakes.mjs";
import { linkedCase, setup } from "./stage3WorkerFakes.mjs";

const FIELD = CENTRAL_REACH_CLIENT_METADATA_FIELDS.REFERRING_PHYSICIAN_MEDICAID_ID;
const STATE = "referring_provider_medicaid_id_state";

const mapped = (properties) =>
  buildClientMetadata({ deal: { properties: { hs_object_id: "777", ...properties } } }).metadataValues[FIELD];

test("[C32][12/04][D-06] medicaidIdWithState: \"<ID> <ST>\"; the ID alone when the state is blank; as stored when it already ends with the state; nothing when the ID is blank", () => {
  const rows = [
    ["AB12345C", "NY", "AB12345C NY"],
    ["  AB12345C ", " NJ ", "AB12345C NJ"],
    ["AB12345C", "", "AB12345C"],
    ["AB12345C", "  ", "AB12345C"],
    ["AB12345C", null, "AB12345C"],
    ["AB12345C", undefined, "AB12345C"],
    ["AB12345C NY", "NY", "AB12345C NY"],
    ["AB12345CNY", "NY", "AB12345CNY"],
    ["AB12345C ny", "NY", "AB12345C ny"],
    ["", "NY", null],
    [null, "NY", null],
    [null, null, null]
  ];
  for (const [id, state, expected] of rows) {
    assert.equal(medicaidIdWithState(id, state), expected, JSON.stringify([id, state]));
  }
});

test("[C32][12/04] field 141233: a Case with a blank state sends exactly what was sent before 12/04 (the trimmed ID, or nothing)", () => {
  for (const id of ["AB12345C", "  AB12345C  ", "", null]) {
    const before = id === null || String(id).trim() === "" ? null : String(id).trim();
    for (const state of [null, "", undefined]) {
      assert.equal(mapped({ referring_provider_medicaid_id: id, [STATE]: state }), before);
    }
  }
  assert.equal(mapped({ referring_provider_medicaid_id: "AB12345C", [STATE]: "CO" }), "AB12345C CO");
});

test("[C32][12/04] referring_provider_medicaid_id_state is a mapped Case property: requested, and a missing key is a failed read", async () => {
  assert.equal(CASE_PROPERTIES.mapped.includes(STATE), true);
  assert.equal(caseRequestProperties().includes(STATE), true);

  const { cr } = setup();
  const record = linkedCase(cr, { referring_provider_medicaid_id: "AB12345C", [STATE]: "NY" });
  const result = await runClientSyncWorkflow(
    { dealId: "deal-1" },
    {
      ...clientWorkflowDeps({ record }),
      getDealById: async (_id, names) => {
        const answer = hubspotAnswer(record.read(), names);
        delete answer.properties[STATE];
        return answer;
      }
    }
  );
  assert.equal(result.status, "error");
  assert.match(record.properties.last_sync_error, /referring_provider_medicaid_id_state/);
  assert.deepEqual(cr.writes(), []);
});

test("[C32][12/04] filling the state later is a change: 141233 is sent once as \"<ID> <ST>\", then the Case is unchanged", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, { referring_provider_medicaid_id: "AB12345C", [STATE]: "" });
  const run = () => runClientSyncWorkflow({ dealId: "deal-1" }, clientWorkflowDeps({ record }));
  const fieldPuts = () =>
    cr.calls.filter((call) => call.method === "PUT" && call.url.endsWith(`/metadata/${FIELD}`));

  assert.equal((await run()).status, "success");
  assert.deepEqual(fieldPuts().map((call) => call.body.inputValue), ["AB12345C"]);
  assert.equal((await run()).operation, "noop");

  record.properties[STATE] = "NY";
  assert.equal((await run()).status, "success");
  assert.deepEqual(fieldPuts().map((call) => call.body.inputValue), ["AB12345C", "AB12345C NY"]);
  assert.equal((await run()).operation, "noop");
});

test("[C32][12/04] a Medicaid ID cleared in HubSpot while the state stays filled, after 141233 was written: one DELETE, never a PUT of the bare state", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, { referring_provider_medicaid_id: "AB12345C", [STATE]: "NY" });
  const run = () => runClientSyncWorkflow({ dealId: "deal-1" }, clientWorkflowDeps({ record }));
  assert.equal((await run()).status, "success");
  const fieldCalls = (method) =>
    cr.calls.filter((call) => call.method === method && call.url.endsWith(`/metadata/${FIELD}`));
  assert.deepEqual(fieldCalls("PUT").map((call) => call.body.inputValue), ["AB12345C NY"]);

  record.properties.referring_provider_medicaid_id = "";
  assert.equal((await run()).status, "success");
  assert.equal(fieldCalls("DELETE").length, 1);
  assert.deepEqual(fieldCalls("PUT").map((call) => call.body.inputValue), ["AB12345C NY"]);
});
