// Lane D (wave 2), Case worker: rows 4.14 (staff names), 4.16 (Care Coordinator) and 4.18 (a missing
// property is a failed read), with the wave 1 duties of WAVE-1-LOG section 7 (C-R1, C-R6, C-R7,
// SP-R7, the omit list). Guide rows: [GER-CASE] and [G04] (staffing from associations, the role
// association IDs), the Architecture tab (staffing compared by record ID and role; a failed or
// refused read is never a clear).
// Only HubSpot is faked. The mapper, the validator, the hash, cosmosState.mjs (in-memory
// container) and centralReachClient.mjs (fake HTTP adapter) are real. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import { CENTRAL_REACH_CLIENT_METADATA_FIELDS } from "../../constants/centralReach.mjs";
import { buildClientMetadata } from "../../mappings/client/buildClientMetadata.mjs";
import { CASE_PROPERTIES, caseRequestProperties } from "../../mappings/client/clientProperties.mjs";
import * as hubspotClient from "../../lib/hubspotClient.mjs";
import { clearOwnerCache, createHubSpotClient, readObjectsBatch } from "../../lib/hubspotClient.mjs";
import { answeringPortalCheck, portalCheckedHubSpotConfig } from "./hubspotPortalCheckFake.mjs";
import { FAILURE_KINDS, classifyFailure } from "../../lib/retry.mjs";
import { runClientSyncWorkflow } from "../../workflows/clientSyncWorkflow.mjs";
import {
  DECISION_PROPERTIES,
  missingMappedProperties,
  omitFieldIdsFor,
  readStaffNames,
  staffRecordIdsByRole
} from "../../workflows/clientSyncInputs.mjs";
import {
  FIELD,
  ROLE_TYPE,
  SANDBOX_BCBA_TYPE,
  SANDBOX_BT_TYPE,
  caseDeps,
  logged,
  metadataWriteCount,
  refused,
  roleRow,
  sentValue,
  caseStaff
} from "./laneDFakes.mjs";
import {
  FAKE_OWNER,
  fakeOwners,
  httpError,
  hubspotAnswer,
  workflowConfig
} from "./stage2Fakes.mjs";
import {
  CASE_LINK,
  METADATA_DELETE,
  METADATA_PUT,
  linkedCase,
  setup,
  stage3Case
} from "./stage3WorkerFakes.mjs";

const SEVERITY = CENTRAL_REACH_CLIENT_METADATA_FIELDS.SEVERITY_LEVEL;
// Every role the worker reads, nobody in it.
const EMPTY_STAFF_NAMES = Object.freeze({
  initialAssessmentBcba: [],
  reEvaluationBcba: [],
  supervisingBcba: [],
  subBcba: [],
  outgoingSubBcba: [],
  outgoingSupervisingBcba: [],
  primaryBt1: [],
  primaryBt2: [],
  outgoingBt1: [],
  outgoingBt2: []
});
const run = (record, deps) => runClientSyncWorkflow({ dealId: "deal-1" }, deps);

// --- 4.14: staff names ---

test("[C11][4.14] the IA and RE BCBA names are read from the Case's BCBA associations by role and sent to fields 131314 and 144602", async () => {
  const { cr } = setup();
  const record = linkedCase(cr);
  const staff = caseStaff({
    bcbaRows: [roleRow("301", ROLE_TYPE.ia), roleRow("302", ROLE_TYPE.re)],
    names: {
      301: { first_name: "Pat", last_name: "Morgan" },
      302: { first_name: "Lee", last_name: "Ortiz" }
    }
  });
  const result = await run(record, caseDeps({ record, staff }));

  assert.equal(result.status, "success");
  assert.equal(sentValue(cr, FIELD.ia), "Pat Morgan");
  assert.equal(sentValue(cr, FIELD.re), "Lee Ortiz");
});

test("[C14][4.14] Primary BT 1 and 2 names are read from the BT/RBT associations and sent to fields 131313 and 138092", async () => {
  const { cr } = setup();
  const record = linkedCase(cr);
  const staff = caseStaff({
    btRows: [roleRow("501", ROLE_TYPE.bt1), roleRow("502", ROLE_TYPE.bt2)],
    names: {
      501: { first_name: "Sam", last_name: "Rivera" },
      502: { first_name: "Dana", last_name: "Kim" }
    }
  });
  await run(record, caseDeps({ record, staff }));

  assert.equal(sentValue(cr, FIELD.bt1), "Sam Rivera");
  assert.equal(sentValue(cr, FIELD.bt2), "Dana Kim");
});

test("[C14][4.14] several staff in one role are joined by \", \" in record-ID order", async () => {
  const { cr } = setup();
  const record = linkedCase(cr);
  // Record 10 comes after record 9 in number order, not in text order.
  const staff = caseStaff({
    btRows: [roleRow("10", ROLE_TYPE.bt1), roleRow("9", ROLE_TYPE.bt1)],
    names: {
      9: { first_name: "Nine", last_name: "Staff" },
      10: { first_name: "Ten", last_name: "Staff" }
    }
  });
  await run(record, caseDeps({ record, staff }));

  assert.equal(sentValue(cr, FIELD.bt1), "Nine Staff, Ten Staff");
});

test("[C11][4.14] only a USER_DEFINED association type is a role: a HUBSPOT_DEFINED type with the same ID is not", async () => {
  const { cr } = setup();
  const record = linkedCase(cr);
  const staff = caseStaff({
    bcbaRows: [
      { toObjectId: "301", types: [{ typeId: ROLE_TYPE.ia, category: "HUBSPOT_DEFINED" }] },
      roleRow("302", ROLE_TYPE.ia)
    ],
    names: {
      301: { first_name: "Not", last_name: "ARole" },
      302: { first_name: "Pat", last_name: "Morgan" }
    }
  });
  await run(record, caseDeps({ record, staff }));

  assert.equal(sentValue(cr, FIELD.ia), "Pat Morgan");
  // Only the staff holding a role are read.
  assert.deepEqual(staff.calls.batch[0].ids, ["302"]);
});

test("[C11][4.14] with no Grad Permit holder, one staff batch call per object type, asking first_name and last_name (and the BCBA's lba_licensure__ny), and none for a type with no staff on the Case", async () => {
  const { cr } = setup();
  const record = linkedCase(cr);
  const staff = caseStaff({
    bcbaRows: [roleRow("301", ROLE_TYPE.ia), roleRow("302", ROLE_TYPE.re)],
    names: {
      301: { first_name: "Pat", last_name: "Morgan" },
      302: { first_name: "Lee", last_name: "Ortiz" }
    }
  });
  await run(record, caseDeps({ record, staff }));

  assert.deepEqual(staff.calls.batch, [
    {
      objectTypeId: SANDBOX_BCBA_TYPE,
      ids: ["301", "302"],
      // Item 9: the BCBA read has its own list with the Grad Permit holder test.
      properties: ["first_name", "last_name", "lba_licensure__ny"]
    }
  ]);
  assert.equal(staff.calls.batch.some((call) => call.objectTypeId === SANDBOX_BT_TYPE), false);
});

test("[C11][4.14] no staff in a role sends a blank field, and a name the integration wrote before is cleared", async () => {
  const { cr } = setup();
  const record = linkedCase(cr);
  const named = caseStaff({
    bcbaRows: [roleRow("301", ROLE_TYPE.ia)],
    names: { 301: { first_name: "Pat", last_name: "Morgan" } }
  });
  await run(record, caseDeps({ record, staff: named }));
  assert.equal(sentValue(cr, FIELD.ia), "Pat Morgan");

  // The association is removed: nobody holds the role. The read worked, so this is a real blank.
  await run(record, caseDeps({ record, staff: caseStaff() }));
  assert.equal(metadataWriteCount(cr, FIELD.ia, "DELETE"), 1);
});

test("[BR16][4.14] a refused association read (403) stops the run: no CentralReach write, no clear, nothing saved as synced", async () => {
  const { container, cr } = setup();
  const record = linkedCase(cr);
  const staff = caseStaff();
  const deps = caseDeps({
    record,
    staff,
    listAssociations: async () => {
      throw refused(403);
    }
  });
  await assert.rejects(run(record, deps), (error) => {
    assert.equal(error.code, "HUBSPOT_READ_FAILED");
    assert.equal(classifyFailure(error), FAILURE_KINDS.TEMPORARY);
    return true;
  });
  assert.deepEqual(cr.writes(), []);
  assert.equal(container.get(CASE_LINK.pk, CASE_LINK.id)?.data?.fieldHashes, undefined);
});

test("[BR16][4.14] a refused name read (403) stops the run with no CentralReach write", async () => {
  const { cr } = setup();
  const record = linkedCase(cr);
  const staff = caseStaff({ bcbaRows: [roleRow("301", ROLE_TYPE.ia)] });
  const deps = caseDeps({
    record,
    staff,
    readObjectsBatch: async () => {
      throw refused(403);
    }
  });
  await assert.rejects(run(record, deps), (error) => error.code === "HUBSPOT_READ_FAILED");
  assert.deepEqual(cr.writes(), []);
});

test("[BR16][4.14] a staff record the batch answer lacks is a failed read, not a blank name", async () => {
  const { cr } = setup();
  const record = linkedCase(cr);
  // Record 302 holds the role but the batch answer has no row for it.
  const staff = caseStaff({
    bcbaRows: [roleRow("301", ROLE_TYPE.ia), roleRow("302", ROLE_TYPE.re)],
    names: { 301: { first_name: "Pat", last_name: "Morgan" } }
  });
  await assert.rejects(run(record, caseDeps({ record, staff })), (error) => {
    assert.equal(error.code, "HUBSPOT_READ_FAILED");
    return true;
  });
  assert.deepEqual(cr.writes(), []);
});

test("[BR16][4.14] a staff record whose name keys are missing from the batch answer is a failed read", async () => {
  for (const properties of [{}, { first_name: "Pat" }, { last_name: "Morgan" }]) {
    const { cr } = setup();
    const record = linkedCase(cr);
    const staff = caseStaff({
      btRows: [roleRow("501", ROLE_TYPE.bt1)],
      names: { 501: properties }
    });
    await assert.rejects(
      run(record, caseDeps({ record, staff })),
      (error) => error.code === "HUBSPOT_READ_FAILED"
    );
    assert.deepEqual(cr.writes(), []);
  }
});

test("[BR16][4.14] a staff name that is null in HubSpot (a blank, not a missing key) is a nameless record: the field is left out, not cleared", async () => {
  const { container, cr } = setup();
  // case_status is set, so only the staff warning is logged (12/04 stage labels rule 6).
  const record = linkedCase(cr, { case_status: "Warm" });
  const named = caseStaff({
    bcbaRows: [roleRow("301", ROLE_TYPE.ia)],
    names: { 301: { first_name: "Pat", last_name: "Morgan" } }
  });
  await run(record, caseDeps({ record, staff: named }));
  const savedHash = container.get(CASE_LINK.pk, CASE_LINK.id).data.fieldHashes[`metadata.${FIELD.ia}`];
  assert.equal(typeof savedHash, "string");

  const logs = [];
  const nameless = caseStaff({
    bcbaRows: [roleRow("301", ROLE_TYPE.ia)],
    names: { 301: { first_name: null, last_name: null } }
  });
  const writesBefore = cr.writes().length;
  const result = await run(record, caseDeps({ record, logs, staff: nameless }));

  // C-R6: the mapper's warning is logged by code and role, never a name. No write, no clear, and
  // the saved hash stays, so a later real blank still sends its clear.
  assert.equal(result.operation, "noop");
  assert.equal(cr.writes().length, writesBefore);
  assert.equal(
    container.get(CASE_LINK.pk, CASE_LINK.id).data.fieldHashes[`metadata.${FIELD.ia}`],
    savedHash
  );
  const warnings = logged(logs, "Client metadata mapper warning.");
  assert.equal(warnings.length, 1);
  assert.equal(warnings[0].level, "warn");
  assert.equal(warnings[0].meta.code, "staff_name_unreadable");
  assert.equal(warnings[0].meta.role, "initialAssessmentBcba");
  assert.equal(JSON.stringify(warnings[0].meta).includes("Pat"), false);
});

test("[BR17][4.14] staffing is compared by record ID and role: a new record with the same name is a change; the same record renamed sends the new name", async () => {
  const { cr } = setup();
  const record = linkedCase(cr);
  const staffOf = (recordId, last) =>
    caseStaff({
      bcbaRows: [roleRow(recordId, ROLE_TYPE.ia)],
      names: { [recordId]: { first_name: "Pat", last_name: last } }
    });
  await run(record, caseDeps({ record, staff: staffOf("301", "Morgan") }));

  // The same name, another record: not a no-op.
  const replaced = await run(record, caseDeps({ record, staff: staffOf("302", "Morgan") }));
  assert.equal(replaced.status, "success");
  assert.equal(replaced.changedFieldNames.some((name) => name.startsWith("relationships")), true);

  // The same record with a new name: the new name is sent.
  const renamed = await run(record, caseDeps({ record, staff: staffOf("302", "Stone") }));
  assert.equal(renamed.status, "success");
  assert.equal(sentValue(cr, FIELD.ia), "Pat Stone");

  // Nothing changed: a no-op.
  const same = await run(record, caseDeps({ record, staff: staffOf("302", "Stone") }));
  assert.equal(same.operation, "noop");
});

test("[BR17][4.14] both mappings of one run get the same staffNames and omitFieldIds, so the run does not end as changed during the run", async () => {
  const { cr } = setup();
  // A typed supplier, so 131308 is sent (a blank one with no BCBA is left out, insert E).
  const record = linkedCase(cr, { ongoing_central_reach_provider_supplier: "Jane Doe" });
  const inputs = [];
  const staff = caseStaff({
    bcbaRows: [roleRow("301", ROLE_TYPE.ia), roleRow("302", ROLE_TYPE.re)],
    names: {
      301: { first_name: "Pat", last_name: "Morgan" },
      // A nameless record: its field is omitted, so the omit list is not empty.
      302: { first_name: null, last_name: null }
    }
  });
  const result = await run(
    record,
    caseDeps({
      record,
      staff,
      omitFieldIds: [FIELD.bt2],
      buildClientMetadata: (input) => {
        inputs.push(input);
        return buildClientMetadata(input);
      }
    })
  );

  assert.equal(result.status, "success");
  assert.equal(inputs.length, 2);
  assert.deepEqual(inputs[1].staffNames, inputs[0].staffNames);
  assert.deepEqual(inputs[1].omitFieldIds, inputs[0].omitFieldIds);
  assert.equal(inputs[0].portalId, inputs[1].portalId);
  // The seam's field and the nameless role's field are both in the list.
  assert.deepEqual(
    inputs[0].omitFieldIds.map(Number).sort((a, b) => a - b),
    [FIELD.re, FIELD.bt2].sort((a, b) => a - b)
  );
});

// A Case reader whose second answer (the confirm read after the writes) holds `change`.
function changedOnConfirmRead(record, change) {
  let reads = 0;
  return async (_id, requested) => {
    reads += 1;
    const answer = record.read();
    if (reads === 2) {
      Object.assign(answer.properties, change);
    }
    return hubspotAnswer(answer, requested);
  };
}

test("[C12] a typed supplier filled in between the first read and the confirm read ends the run as changed during the run (SYNC_STALE), not success", async () => {
  const { cr } = setup();
  // No BCBA and a blank supplier: 131308 is left out on the first read (insert E).
  const record = linkedCase(cr, { ongoing_central_reach_provider_supplier: null });
  await assert.rejects(
    run(
      record,
      caseDeps({
        record,
        getDealById: changedOnConfirmRead(record, {
          ongoing_central_reach_provider_supplier: "Jane Doe"
        })
      })
    ),
    (error) => error.code === "SYNC_STALE"
  );
  assert.equal(metadataWriteCount(cr, FIELD.supervising, "PUT"), 0);
});

test("[C10] a Case owner set between the first read and the confirm read ends the run as changed during the run (SYNC_STALE), not success", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, ownedBy(""));
  await assert.rejects(
    run(
      record,
      ownerDeps({
        record,
        getDealById: changedOnConfirmRead(record, ownedBy("11"))
      })
    ),
    (error) => error.code === "SYNC_STALE"
  );
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "PUT"), 0);
});

test("[BR16][4.14] when the staff cannot be read at all (no object types), the staff fields are omitted, not sent blank", () => {
  // The Care Coordinator is sent (the Case owner was read), so only the staff fields are in the list.
  const omit = omitFieldIdsFor({ base: [], staffNames: undefined, deal: { properties: {} }, careCoordinator: FAKE_OWNER });
  // Item 9: Supervising BCBA 131308 and Grad Permit Holder 136052 are built from the staff too.
  assert.deepEqual(
    omit.map(Number).sort((a, b) => a - b),
    [FIELD.ia, FIELD.re, FIELD.bt1, FIELD.bt2, FIELD.supervising, FIELD.gradPermit].sort((a, b) => a - b)
  );
  // Staff that were read add nothing; the seam's list is kept as it is. (The Case has a typed
  // supplier: with none and no BCBA, 131308 is left out too, insert E.)
  const deal = { properties: { ongoing_central_reach_provider_supplier: "Jane Doe" } };
  assert.deepEqual(
    omitFieldIdsFor({ base: [111], staffNames: EMPTY_STAFF_NAMES, deal, careCoordinator: FAKE_OWNER }),
    ["111"]
  );
});

// 12/04 Zeke (replaces the Q-054 interim, where no owner was omitted too): no owner, not found or
// deactivated (null) is a blank that clears, so it is not in the omit list.
test("[C10][3.18] the omit list holds 138851 when the Case owner was not read or has all parts blank, whether or not the staff were read; not when the owner has a part, and not for no owner (null: a clear)", () => {
  const COORDINATOR = String(FIELD.careCoordinator);
  const deal = { properties: {} };
  for (const staffNames of [undefined, EMPTY_STAFF_NAMES]) {
    for (const careCoordinator of [undefined, { firstName: " ", lastName: "", email: null }]) {
      assert.equal(
        omitFieldIdsFor({ staffNames, deal, careCoordinator }).includes(COORDINATOR),
        true,
        JSON.stringify(careCoordinator)
      );
    }
    for (const careCoordinator of [FAKE_OWNER, { firstName: null, lastName: "Jordan", email: null }, null]) {
      assert.equal(
        omitFieldIdsFor({ staffNames, deal, careCoordinator }).includes(COORDINATOR),
        false,
        JSON.stringify(careCoordinator)
      );
    }
  }
});

test("[C11][4.14] staffRecordIdsByRole reads the portal's role IDs for a BCBA role and a BT/RBT role, in record-ID order", () => {
  const idsByRole = staffRecordIdsByRole({
    bcbaAssociations: [roleRow("12", ROLE_TYPE.re), roleRow("3", ROLE_TYPE.re, ROLE_TYPE.ia)],
    btRbtAssociations: [roleRow("501", ROLE_TYPE.bt2)],
    roleTypeIds: {
      initialAssessmentBcba: ROLE_TYPE.ia,
      reEvaluationBcba: ROLE_TYPE.re,
      primaryBt1: ROLE_TYPE.bt1,
      primaryBt2: ROLE_TYPE.bt2
    }
  });
  // Items 9 and 10: the new roles are listed too, empty here (no type ID passed for them).
  assert.deepEqual(idsByRole, {
    ...EMPTY_STAFF_NAMES,
    initialAssessmentBcba: ["3"],
    reEvaluationBcba: ["3", "12"],
    primaryBt2: ["501"]
  });
});

test("[C11][4.14] readObjectsBatch posts one batch read per 100 IDs, asks for the listed properties, and throws on a 403 or an answer with no results", async () => {
  const requests = [];
  const client = createHubSpotClient(portalCheckedHubSpotConfig());
  let mode = "ok";
  client.defaults.adapter = answeringPortalCheck(async (requestConfig) => {
    const body = JSON.parse(requestConfig.data);
    requests.push({ url: requestConfig.url, method: requestConfig.method, body });
    if (mode === "403") {
      throw httpError(403);
    }
    return {
      data: mode === "empty" ? {} : { results: body.inputs.map(({ id }) => ({ id, properties: { first_name: "A", last_name: "B" } })) },
      status: 200,
      headers: {},
      config: requestConfig
    };
  });
  const ids = Array.from({ length: 150 }, (_, index) => String(1000 + index));
  const rows = await readObjectsBatch({
    objectTypeId: SANDBOX_BCBA_TYPE,
    ids,
    properties: ["first_name", "last_name"]
  });
  assert.equal(rows.length, 150);
  assert.equal(requests.length, 2);
  assert.equal(requests[0].body.inputs.length, 100);
  assert.deepEqual(requests[0].body.properties, ["first_name", "last_name"]);
  assert.equal(requests[0].url, `/crm/v3/objects/${SANDBOX_BCBA_TYPE}/batch/read`);

  for (const failing of ["403", "empty"]) {
    mode = failing;
    await assert.rejects(
      readObjectsBatch({ objectTypeId: SANDBOX_BCBA_TYPE, ids: ["1"], properties: ["first_name"] }),
      (error) => error.code === "HUBSPOT_READ_FAILED"
    );
  }
});

test("[C11][4.14] readStaffNames makes no call for a type with no staff and keeps record-ID order inside a role", async () => {
  const calls = [];
  const staffNames = await readStaffNames({
    idsByRole: {
      initialAssessmentBcba: [],
      reEvaluationBcba: [],
      primaryBt1: ["8", "20"],
      primaryBt2: []
    },
    bcbaObjectTypeId: SANDBOX_BCBA_TYPE,
    btRbtObjectTypeId: SANDBOX_BT_TYPE,
    readBatch: async (request) => {
      calls.push(request.objectTypeId);
      return request.ids.map((id) => ({ id, properties: { first_name: `F${id}`, last_name: `L${id}` } }));
    }
  });
  assert.deepEqual(calls, [SANDBOX_BT_TYPE]);
  assert.deepEqual(staffNames.primaryBt1, [
    { recordId: "8", firstName: "F8", lastName: "L8" },
    { recordId: "20", firstName: "F20", lastName: "L20" }
  ]);
  assert.deepEqual(staffNames.initialAssessmentBcba, []);
});

// --- 4.16: the Care Coordinator (Q-054, Zeke 2026-12-02: the Case owner, read through the owners API) ---

// HubSpot's answer to the Case read, every requested key there except `name`.
function answerWithout(record, name) {
  return async (_id, requested) => {
    const answer = hubspotAnswer(record.read(), requested);
    delete answer.properties[name];
    return answer;
  };
}

// O-17 (11.a, 11.b): 138851 holds first name, last name and email, one per line. The owners API
// fake answers these owner IDs; any other ID answers OWNER_NOT_FOUND, as a 404 on both the plain
// and the archived read does (12/04). An archived owner is answered with its name, like an active one.
const COORDINATOR_EMAIL = "coordinator@example.com";
const owner = (firstName, lastName, email = COORDINATOR_EMAIL) => ({ firstName, lastName, email });
const OWNERS = {
  11: owner("Casey", "Jordan"),
  12: owner("Riley", "Chen"),
  14: owner("Ann", "Lee", "ann.lee@example.com"),
  15: owner("  Casey ", " Jordan  "),
  16: owner(" ", "", null),
  21: owner("Old", "One"),
  22: owner("New", "Two"),
  31: owner("X", "One"),
  32: owner("Y", "Two")
};
const NOT_FOUND = "199";
// case_status is set, so the stage-label warning of a blank one (12/04 rule 6) is not logged.
const ownedBy = (ownerId) => ({ hubspot_owner_id: ownerId, case_status: "Warm" });
// The worker's dependencies with the owners fake above. `owners` may be passed to count its calls.
const ownerDeps = ({ owners = fakeOwners(OWNERS), ...args }) =>
  caseDeps({ getOwnerById: owners.getOwnerById, ...args });
const lines = (first, last) => `${first}\n${last}\n${COORDINATOR_EMAIL}`;
const savedCoordinatorHash = (container) =>
  container.get(CASE_LINK.pk, CASE_LINK.id).data.fieldHashes[`metadata.${FIELD.careCoordinator}`];

test("[C10][4.16] the Case owner sends \"<first>\\n<last>\\n<email>\", trimmed, to field 138851; the owners API is called with the Case's owner ID", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, ownedBy("15"));
  const owners = fakeOwners(OWNERS);
  const result = await run(record, ownerDeps({ record, owners }));

  assert.equal(result.status, "success");
  assert.equal(sentValue(cr, FIELD.careCoordinator), lines("Casey", "Jordan"));
  // The first read and the confirm read each resolve the owner of their own answer.
  assert.deepEqual(owners.calls, ["15", "15"]);
});

test("[C10][4.16] a changed Case owner sends the new owner's value to field 138851", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, ownedBy("11"));
  await run(record, ownerDeps({ record }));
  const putsBefore = metadataWriteCount(cr, FIELD.careCoordinator, "PUT");

  Object.assign(record.properties, ownedBy("12"));
  const result = await run(record, ownerDeps({ record }));

  assert.equal(result.status, "success");
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "PUT"), putsBefore + 1);
  assert.equal(sentValue(cr, FIELD.careCoordinator), lines("Riley", "Chen"));
});

test("[C10][4.16] the same owner with a changed email (names the same) sends one PUT to field 138851 with the new three-line value", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, ownedBy("11"));
  const directory = { 11: owner("Casey", "Jordan") };
  await run(record, ownerDeps({ record, owners: fakeOwners(directory) }));
  const putsBefore = metadataWriteCount(cr, FIELD.careCoordinator, "PUT");
  const writesBefore = cr.writes().length;

  directory[11] = owner("Casey", "Jordan", "casey.new@example.com");
  const result = await run(record, ownerDeps({ record, owners: fakeOwners(directory) }));

  assert.equal(result.status, "success");
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "PUT"), putsBefore + 1);
  // The only metadata write of the run is 138851.
  const metadataWrites = cr.writes().slice(writesBefore).filter((call) => call.url.includes("/metadata/"));
  assert.deepEqual(
    metadataWrites.map((call) => `${call.method} ${call.url.split("/").at(-1)}`),
    [`PUT ${FIELD.careCoordinator}`]
  );
  assert.equal(sentValue(cr, FIELD.careCoordinator), "Casey\nJordan\ncasey.new@example.com");
});

test("[C10][4.16] a saved hash of the old one-line value \"Ann Lee\": the next run sends 138851 once in the three-line form, and the run after that is a noop", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, ownedBy("14"));
  // The code before O-17 sent "<first> <last>" and saved that value's hash.
  const oneLineMapper = (input) => {
    const mapped = buildClientMetadata(input);
    mapped.metadataValues[FIELD.careCoordinator] = "Ann Lee";
    return mapped;
  };
  assert.equal(
    (await run(record, ownerDeps({ record, buildClientMetadata: oneLineMapper }))).status,
    "success"
  );
  assert.equal(sentValue(cr, FIELD.careCoordinator), "Ann Lee");
  const putsBefore = metadataWriteCount(cr, FIELD.careCoordinator, "PUT");

  const result = await run(record, ownerDeps({ record }));
  assert.equal(result.status, "success");
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "PUT"), putsBefore + 1);
  assert.equal(sentValue(cr, FIELD.careCoordinator), "Ann\nLee\nann.lee@example.com");

  const writesBefore = cr.writes().length;
  const next = await run(record, ownerDeps({ record }));
  assert.equal(next.operation, "noop");
  assert.equal(cr.writes().length, writesBefore);
});

// 12/04 Zeke (replaces "clear when the owner is deactivated"): "only update the Care Coordinator
// based on what's read from hubspot". A removed owner clears the field; a deactivated owner is read
// with its name (getOwnerById, ?archived=true); an owner ID HubSpot returns no owner for is left out.
test("[C10][3.18] 12/04: after a name was written, a blank owner and a removed owner (null key) clear 138851 once; the run is success with no warning", async () => {
  for (const ownerId of ["", null]) {
    const { cr } = setup();
    const record = linkedCase(cr, ownedBy("11"));
    await run(record, ownerDeps({ record }));
    assert.equal(sentValue(cr, FIELD.careCoordinator), lines("Casey", "Jordan"));

    Object.assign(record.properties, ownedBy(ownerId));
    const logs = [];
    const result = await run(record, ownerDeps({ record, logs }));
    const label = String(ownerId);

    assert.equal(result.status, "success", label);
    assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "DELETE"), 1, label);
    assert.deepEqual(logged(logs, "Client metadata mapper warning."), [], label);

    // Cleared once: the next run with no owner sends nothing more.
    const writesBefore = cr.writes().length;
    const next = await run(record, ownerDeps({ record }));
    assert.equal(next.operation, "noop", label);
    assert.equal(cr.writes().length, writesBefore, label);
  }
});

test("[C10][3.18][12/04] an owner ID HubSpot returns no owner for (404 on both reads) is left out: no write, no clear, the saved hash stays, the warning names owner_not_found only", async () => {
  const { container, cr } = setup();
  const record = linkedCase(cr, ownedBy("11"));
  await run(record, ownerDeps({ record }));
  const savedHash = savedCoordinatorHash(container);
  assert.ok(savedHash);

  Object.assign(record.properties, ownedBy(NOT_FOUND));
  const logs = [];
  const writesBefore = cr.writes().length;
  const result = await run(record, ownerDeps({ record, logs }));

  assert.equal(result.operation, "noop");
  assert.equal(cr.writes().length, writesBefore);
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "DELETE"), 0);
  assert.equal(savedCoordinatorHash(container), savedHash);
  const warnings = logged(logs, "Client metadata mapper warning.");
  assert.deepEqual(
    warnings.map(({ meta }) => [meta.code, meta.property, meta.status]),
    [["care_coordinator_not_ready", "hubspot_owner_id", "owner_not_found"]]
  );
  assert.equal(/Casey|Jordan|coordinator@/.test(JSON.stringify(warnings)), false);
});

test("[C10][3.18] an owner with all parts blank is still left out: no write, no clear, the saved hash stays, the warning names the reason only", async () => {
  const { container, cr } = setup();
  const record = linkedCase(cr, ownedBy("11"));
  await run(record, ownerDeps({ record }));
  const savedHash = savedCoordinatorHash(container);
  assert.ok(savedHash);

  Object.assign(record.properties, ownedBy("16"));
  const logs = [];
  const writesBefore = cr.writes().length;
  const result = await run(record, ownerDeps({ record, logs }));

  assert.equal(result.operation, "noop");
  assert.equal(cr.writes().length, writesBefore);
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "DELETE"), 0);
  assert.equal(savedCoordinatorHash(container), savedHash);
  const warnings = logged(logs, "Client metadata mapper warning.");
  assert.deepEqual(
    warnings.map(({ meta }) => [meta.code, meta.property, meta.status]),
    [["care_coordinator_not_ready", "hubspot_owner_id", "owner_incomplete"]]
  );
  assert.equal(/Casey|Jordan|coordinator@/.test(JSON.stringify(warnings)), false);
});

test("[C10][3.18] a Case whose Care Coordinator was never written and has no owner sends nothing to field 138851, so a value entered in CentralReach stays; the old workflow-set properties are not read", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, {
    ...ownedBy(""),
    care_coordinator_name: "Casey Jordan",
    care_coordinator_first_name: "Casey",
    care_coordinator_last_name: "Jordan",
    care_coordinator_email: COORDINATOR_EMAIL,
    coordinator_export_status: "ready"
  });
  const result = await run(record, ownerDeps({ record }));

  assert.equal(result.status, "success");
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "PUT"), 0);
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "DELETE"), 0);
});

const isStale = (error) => error.code === "SYNC_STALE";

test("[C10][3.18] a name sent by a run that then went stale is sent again once the owner is back, also when it is back to the last clean value", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, ownedBy("21"));
  assert.equal((await run(record, ownerDeps({ record }))).status, "success");

  // The run sends "New Two"; the confirm read finds the owner removed.
  Object.assign(record.properties, ownedBy("22"));
  const removed = changedOnConfirmRead(record, ownedBy(""));
  await assert.rejects(run(record, ownerDeps({ record, getDealById: removed })), isStale);
  assert.equal(sentValue(cr, FIELD.careCoordinator), lines("New", "Two"));

  // The retry with no owner: 138851 is cleared (12/04) and the run ends clean.
  Object.assign(record.properties, ownedBy(""));
  assert.equal((await run(record, ownerDeps({ record }))).status, "success");
  const putsBefore = metadataWriteCount(cr, FIELD.careCoordinator, "PUT");

  // The old owner again: CentralReach may still hold "New Two", so the name is sent.
  Object.assign(record.properties, ownedBy("21"));
  const result = await run(record, ownerDeps({ record }));
  assert.equal(result.status, "success");
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "PUT"), putsBefore + 1);
  assert.equal(sentValue(cr, FIELD.careCoordinator), lines("Old", "One"));
});

test("[C10][3.18] two stale runs in a row (\"X One\", then \"Y Two\"), then a run with no owner: a later \"X One\" is sent again", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, ownedBy("21"));
  assert.equal((await run(record, ownerDeps({ record }))).status, "success");

  for (const ownerId of ["31", "32"]) {
    Object.assign(record.properties, ownedBy(ownerId));
    const getDealById = changedOnConfirmRead(record, ownedBy(""));
    await assert.rejects(run(record, ownerDeps({ record, getDealById })), isStale);
  }
  assert.equal(sentValue(cr, FIELD.careCoordinator), lines("Y", "Two"));

  Object.assign(record.properties, ownedBy(""));
  assert.equal((await run(record, ownerDeps({ record }))).status, "success");

  Object.assign(record.properties, ownedBy("31"));
  assert.equal((await run(record, ownerDeps({ record }))).status, "success");
  assert.equal(sentValue(cr, FIELD.careCoordinator), lines("X", "One"));
});

test("[C10][3.18] clean \"Old One\"; a stale run with no owner (138851 cleared from 12/04), then a stale run that sends \"New Two\", then a run with no owner that ends clean: a later \"Old One\" is sent again", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, ownedBy("21"));
  assert.equal((await run(record, ownerDeps({ record }))).status, "success");

  // Another field changed while the Case had no owner; the confirm read finds the owner back.
  Object.assign(record.properties, ownedBy(""), { severity_level_clinical: "Level 2" });
  const ownerBack = changedOnConfirmRead(record, ownedBy("21"));
  await assert.rejects(run(record, ownerDeps({ record, getDealById: ownerBack })), isStale);

  Object.assign(record.properties, ownedBy("22"));
  const removed = changedOnConfirmRead(record, ownedBy(""));
  await assert.rejects(run(record, ownerDeps({ record, getDealById: removed })), isStale);
  assert.equal(sentValue(cr, FIELD.careCoordinator), lines("New", "Two"));

  Object.assign(record.properties, ownedBy(""));
  assert.equal((await run(record, ownerDeps({ record }))).status, "success");
  const putsBefore = metadataWriteCount(cr, FIELD.careCoordinator, "PUT");

  Object.assign(record.properties, ownedBy("21"));
  assert.equal((await run(record, ownerDeps({ record }))).status, "success");
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "PUT"), putsBefore + 1);
  assert.equal(sentValue(cr, FIELD.careCoordinator), lines("Old", "One"));
});

test("[BR16][4.18] an answer without the hubspot_owner_id key ends as error with no owners call and no CentralReach call", async () => {
  const { container, cr } = setup();
  const record = linkedCase(cr, ownedBy("11"));
  const owners = fakeOwners(OWNERS);
  const result = await run(
    record,
    ownerDeps({ record, owners, getDealById: answerWithout(record, "hubspot_owner_id") })
  );

  assert.equal(result.status, "error");
  assert.deepEqual(cr.calls, []);
  assert.deepEqual(owners.calls, []);
  assert.equal(record.properties.last_sync_error, "Missing from the HubSpot answer: hubspot_owner_id");
  assert.equal(container.get(CASE_LINK.pk, CASE_LINK.id)?.data?.fieldHashes, undefined);
});

// The real HubSpot client behind a fake HTTP adapter: the owners read is a real GET.
function realOwnersClient(answer) {
  clearOwnerCache();
  const hubspotRequests = [];
  const client = createHubSpotClient(portalCheckedHubSpotConfig());
  client.defaults.adapter = answeringPortalCheck(async (requestConfig) => {
    hubspotRequests.push(`${requestConfig.method} ${requestConfig.url}`);
    return answer(requestConfig);
  });
  return hubspotRequests;
}

test("[C10][4.16] the Case run reads the owner through GET /crm/v3/owners/{hubspot_owner_id} and requests hubspot_owner_id, not the old coordinator properties (Q-054)", async () => {
  const { cr } = setup();
  const hubspotRequests = realOwnersClient((requestConfig) => ({
    status: 200,
    headers: {},
    config: requestConfig,
    data: { id: "9001", firstName: "Casey", lastName: "Jordan", email: COORDINATOR_EMAIL, archived: false }
  }));
  const record = linkedCase(cr, ownedBy("9001"));
  const requested = [];
  const result = await run(
    record,
    caseDeps({
      record,
      getOwnerById: hubspotClient.getOwnerById,
      getDealById: async (_id, properties) => {
        requested.push(...properties);
        return hubspotAnswer(record.read(), properties);
      }
    })
  );

  assert.equal(result.status, "success");
  // One owners call: the confirm read's lookup of the same owner is answered from the cache.
  assert.deepEqual(hubspotRequests, ["get /crm/v3/owners/9001"]);
  assert.equal(sentValue(cr, FIELD.careCoordinator), lines("Casey", "Jordan"));
  assert.equal(requested.includes("hubspot_owner_id"), true);
  for (const old of [
    "coordinator_export_status",
    "care_coordinator_first_name",
    "care_coordinator_last_name",
    "care_coordinator_email",
    "care_coordinator_name"
  ]) {
    assert.equal(requested.includes(old), false, old);
  }
});

test("[C10] a refused owners read (403: scope crm.objects.owners.read missing) fails the run as a temporary HUBSPOT_READ_FAILED with an error log naming the scope; nothing is sent to CentralReach and it is never read as no owner", async () => {
  const { cr } = setup();
  realOwnersClient(() => {
    throw httpError(403);
  });
  const record = linkedCase(cr, ownedBy("9001"));
  const logs = [];
  let thrown;
  await assert.rejects(
    run(record, caseDeps({ record, logs, getOwnerById: hubspotClient.getOwnerById })),
    (error) => {
      thrown = error;
      return error.code === "HUBSPOT_READ_FAILED";
    }
  );
  assert.equal(classifyFailure(thrown), FAILURE_KINDS.TEMPORARY);
  assert.match(thrown.message, /crm\.objects\.owners\.read/);
  assert.deepEqual(cr.writes(), []);
  const refusedLog = logs.find((entry) => entry.level === "error" && entry.message.includes("crm.objects.owners.read"));
  assert.ok(refusedLog, "the refused owners read is logged as an error naming the scope");
  assert.equal(refusedLog.meta.requiredScope, "crm.objects.owners.read");
});

// --- 4.18: a requested key that is missing from the answer ---

test("[BR16][4.18] a mapped property that is not a key of the HubSpot answer ends the run as error with no CentralReach write", async () => {
  // Every mapped property, one at a time: the real mapper, hash and CentralReach client run.
  // A mapped property the gate also reads (dealstage, 12/04) stops the run earlier as a failed
  // read; that is the decision-key test below.
  for (const name of CASE_PROPERTIES.mapped.filter((property) => !DECISION_PROPERTIES.includes(property))) {
    const { container, cr } = setup();
    const record = linkedCase(cr);
    const logs = [];
    const result = await run(
      record,
      caseDeps({
        record,
        logs,
        getDealById: async (_id, requested) => {
          const answer = hubspotAnswer(record.read(), requested);
          delete answer.properties[name];
          return answer;
        }
      })
    );
    assert.equal(result.status, "error", name);
    assert.deepEqual(cr.writes(), [], name);
    assert.equal(record.properties.last_sync_status, "error", name);
    assert.equal(record.properties.last_sync_error.includes(name), true, name);
    assert.equal(container.get(CASE_LINK.pk, CASE_LINK.id)?.data?.fieldHashes, undefined, name);
  }
});

test("[BR16][4.18] a blank property (a null key, or an empty text) is a real blank and still syncs", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, { severity_level_clinical: null, policy_holder_name: "" });
  const result = await run(record, caseDeps({ record }));

  assert.equal(result.status, "success");
  assert.deepEqual(missingMappedProperties(hubspotAnswer(record.read(), caseRequestProperties()).properties), []);
});

test("[BR16][4.18] a missing key never clears a value written before: no DELETE is sent", async () => {
  const { container, cr } = setup();
  const record = linkedCase(cr, { severity_level_clinical: "Level 2" });
  await run(record, caseDeps({ record }));
  const savedHash = container.get(CASE_LINK.pk, CASE_LINK.id).data.fieldHashes[`metadata.${SEVERITY}`] ?? null;
  assert.equal(cr.calls.some((call) => call.name === METADATA_PUT), true);

  const writesBefore = cr.writes().length;
  const result = await run(
    record,
    caseDeps({
      record,
      getDealById: async (_id, requested) => {
        const answer = hubspotAnswer(record.read(), requested);
        delete answer.properties.severity_level_clinical;
        return answer;
      }
    })
  );
  assert.equal(result.status, "error");
  assert.equal(cr.writes().length, writesBefore);
  assert.equal(cr.calls.some((call) => call.name === METADATA_DELETE), false);
  assert.equal(container.get(CASE_LINK.pk, CASE_LINK.id).data.fieldHashes[`metadata.${SEVERITY}`] ?? null, savedHash);
});

test("[BR16][4.18] the error reason names properties, never values", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, { policy_holder_name: "Jordan Distinctive" });
  const logs = [];
  await run(
    record,
    caseDeps({
      record,
      logs,
      getDealById: async (_id, requested) => {
        const answer = hubspotAnswer(record.read(), requested);
        delete answer.properties.referral_source;
        return answer;
      }
    })
  );
  assert.equal(record.properties.last_sync_error, "Missing from the HubSpot answer: referral_source");
  assert.equal(JSON.stringify(logs).includes("Jordan Distinctive"), false);
});

test("[BR16][4.18] phone_number__second_ is no longer requested from HubSpot (decision 36)", async () => {
  const { cr } = setup();
  const record = linkedCase(cr);
  const requested = [];
  await run(
    record,
    caseDeps({
      record,
      getDealById: async (_id, properties) => {
        requested.push(...properties);
        return hubspotAnswer(record.read(), properties);
      }
    })
  );
  assert.equal(requested.length > 0, true);
  assert.equal(requested.includes("phone_number__second_"), false);
});

test("[BR16][4.18] a Case the gate skips is skipped, not an error, even when the answer lacks mapped keys", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, { dealstage: "1383894301" });
  const result = await run(
    record,
    caseDeps({
      record,
      getDealById: async (_id, requested) => {
        // Every key the gate and the status check read is there; no mapped property is.
        const answer = hubspotAnswer({ id: "deal-1", properties: {} }, DECISION_KEYS);
        answer.properties.dealstage = "1383894301";
        answer.properties.client_id_number = "2001";
        return answer;
      }
    })
  );
  assert.equal(result.status, "skipped");
  assert.deepEqual(cr.writes(), []);
});

// D-R1: the keys the worker decides from, besides the mapped ones.
const DECISION_KEYS = [...DECISION_PROPERTIES, "client_id_number"];

test("[BR16][4.18] an answer without the CR ID key (client_id_number) ends as error: no CentralReach call, no create, link record untouched", async () => {
  const { container, cr } = setup();
  // A client linked by hand: CentralReach holds 2001 with no External System ID.
  cr.clients.set("2001", { contactId: "2001", externalSystemId: null, primaryEmail: null });
  cr.labels.set("2001", [1052619]);
  const record = stage3Case({ client_id_number: "2001" });
  const logs = [];
  const result = await run(
    record,
    caseDeps({
      record,
      logs,
      getDealById: async (_id, requested) => {
        const answer = hubspotAnswer(record.read(), requested);
        delete answer.properties.client_id_number;
        return answer;
      }
    })
  );
  assert.equal(result.status, "error");
  assert.deepEqual(cr.calls, []);
  assert.equal(cr.count("POST /contacts/client"), 0);
  assert.equal(record.properties.last_sync_error, "Missing from the HubSpot answer: client_id_number");
  assert.equal(container.get(CASE_LINK.pk, CASE_LINK.id)?.data?.fieldHashes, undefined);
});

test("[BR16][4.18] a null CR ID key still means not linked: the Case is looked up and created as before", async () => {
  const { cr } = setup();
  const record = stage3Case({ client_id_number: null });
  const result = await run(record, caseDeps({ record }));
  assert.equal(result.status, "success");
  assert.equal(result.operation, "create");
  assert.equal(cr.count("POST /contacts/client"), 1);
});

test("[BR16][4.18] a key the gate reads that is missing (dealstage, test_record, the Intake Complete date, the record gate property) is a failed read: nothing decided, nothing written to HubSpot or CentralReach", async () => {
  for (const key of ["dealstage", "test_record", "hs_v2_date_entered_1213733979", "last_sync_status", "last_sync_error", "sandbox_test_field"]) {
    const { cr } = setup();
    const record = linkedCase(cr, { sandbox_test_field: "true" });
    const config = { ...workflowConfig({ sync: { recordGateProperty: "sandbox_test_field" } }) };
    await assert.rejects(
      run(
        record,
        caseDeps({
          record,
          getConfig: () => config,
          getDealById: async (_id, requested) => {
            const answer = hubspotAnswer(record.read(), requested);
            delete answer.properties[key];
            return answer;
          }
        })
      ),
      (error) => error.code === "HUBSPOT_READ_FAILED",
      key
    );
    assert.deepEqual(cr.calls, [], key);
    assert.deepEqual(record.writes, [], key);
  }
});

// --- C-R1: an unreadable date ---

test("[BR16][4.18] Q8: a filled date that is not a real date is skipped: that field is neither sent nor cleared, the rest syncs, status success naming the property, never the value", async () => {
  // The guide's sandbox date format is YYYY-MM-DD; 2026-02-30 is not a calendar day.
  const dateFields = [
    ["ongoing_auth_period_start_date", 134672],
    ["ongoing_autrh_period_end_date", 134672],
    ["most_recent_asd_diagnosis_date_1", 131195],
    ["most_recent_asd_diagnosis_date_medicaid", 138701],
    ["phi__policy_holder_dob", 137667]
  ];
  for (const [property, fieldId] of dateFields) {
    const { cr } = setup();
    const record = linkedCase(cr, { [property]: "2026-02-30" });
    const logs = [];
    const result = await run(record, caseDeps({ record, logs }));

    assert.equal(result.status, "success", property);
    assert.equal(cr.count("PUT /contacts/client/{id}"), 1, `${property}: the rest syncs`);
    assert.equal(metadataWriteCount(cr, fieldId, "PUT"), 0, property);
    assert.equal(metadataWriteCount(cr, fieldId, "DELETE"), 0, property);
    assert.equal(record.properties.last_sync_status, "success", property);
    assert.equal(
      record.properties.last_sync_error,
      `Synced; not sent (unreadable value): ${property}`,
      property
    );
    assert.equal(JSON.stringify([record.writes, logs]).includes("2026-02-30"), false, property);
  }
});

test("[BR16][4.18] Q8: two unreadable dates are both named (sorted), and a readable date still syncs", async () => {
  const { cr } = setup();
  const bad = linkedCase(cr, {
    ongoing_auth_period_start_date: "tomorrow",
    most_recent_asd_diagnosis_date_1: "2026-13-01"
  });
  const result = await run(bad, caseDeps({ record: bad }));
  assert.equal(result.status, "success");
  assert.equal(
    bad.properties.last_sync_error,
    "Synced; not sent (unreadable value): most_recent_asd_diagnosis_date_1, ongoing_auth_period_start_date"
  );

  // Q8: the bad run synced, so the readable-date run starts from its own fresh fakes.
  const fresh = setup();
  const good = linkedCase(fresh.cr, { ongoing_auth_period_start_date: "2026-01-15", ongoing_autrh_period_end_date: "2026-07-14" });
  const ok = await run(good, caseDeps({ record: good }));
  assert.equal(ok.status, "success");
  assert.equal(good.properties.last_sync_error, "");
});

// --- the omit seam still works with the new reads ---

test("[BR16][3.18] dependencies.omitFieldIds still works with the new reads: the seam's field is left out", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, { severity_level_clinical: "Level 2" });
  await run(record, caseDeps({ record, omitFieldIds: [SEVERITY] }));

  assert.equal(metadataWriteCount(cr, SEVERITY, "PUT"), 0);
});

test("[BR16][4.18] the mapped list and the request list are what row 4.18 checks: hubspot_owner_id is a mapped and requested property; the old coordinator properties are neither (Q-054)", () => {
  assert.equal(CASE_PROPERTIES.mapped.includes("hubspot_owner_id"), true);
  assert.equal(caseRequestProperties().includes("hubspot_owner_id"), true);
  for (const old of ["coordinator_export_status", "care_coordinator_email"]) {
    assert.equal(CASE_PROPERTIES.mapped.includes(old), false, old);
    assert.equal(caseRequestProperties().includes(old), false, old);
  }
  assert.deepEqual(missingMappedProperties({}), [...CASE_PROPERTIES.mapped]);
  assert.deepEqual(missingMappedProperties(null), [...CASE_PROPERTIES.mapped]);
});

// --- 12/04 review fix pass (case review item 5): Care Coordinator clear edge cases ---

test("[C10][12/04] a Case create with no owner sends nothing to field 138851: no PUT and no clear", async () => {
  const { cr } = setup();
  const record = stage3Case(ownedBy(""));
  const result = await run(record, ownerDeps({ record }));
  assert.equal(result.operation, "create");
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "PUT"), 0);
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "DELETE"), 0);
});

test("[C10][12/04] a 404 on both reads is cached as not found for OWNER_CACHE_TTL_MS, then the owner is read again; while not found the field is left as it is (no clear), and the name is still there once the owner resolves", async () => {
  let status = 404;
  const hubspotRequests = realOwnersClient((requestConfig) => {
    if (status === 404) {
      throw httpError(404);
    }
    return {
      status: 200,
      headers: {},
      config: requestConfig,
      data: { id: "9001", firstName: "Casey", lastName: "Jordan", email: COORDINATOR_EMAIL, archived: false }
    };
  });
  let nowMs = Date.parse("2026-12-04T12:00:00.000Z");
  const now = () => nowMs;
  assert.equal(await hubspotClient.getOwnerById("9001", { now }), hubspotClient.OWNER_NOT_FOUND);
  status = 200;
  assert.equal(
    await hubspotClient.getOwnerById("9001", { now }),
    hubspotClient.OWNER_NOT_FOUND,
    "inside the TTL the not-found answer is kept"
  );
  nowMs += hubspotClient.OWNER_CACHE_TTL_MS + 1;
  assert.deepEqual(await hubspotClient.getOwnerById("9001", { now }), {
    firstName: "Casey",
    lastName: "Jordan",
    email: COORDINATOR_EMAIL
  });
  // The not-found read is the plain GET and the archived GET; then one plain GET after the TTL.
  assert.deepEqual(
    hubspotRequests.filter((request) => request.includes("/crm/v3/owners/")),
    ["get /crm/v3/owners/9001", "get /crm/v3/owners/9001?archived=true", "get /crm/v3/owners/9001"]
  );
  clearOwnerCache();

  // Run level: while the owner reads as not found the field is neither sent nor cleared; once it
  // resolves to the same name nothing has changed, so nothing is sent and the name is still there.
  const { cr } = setup();
  const record = linkedCase(cr, ownedBy("11"));
  const directory = { 11: owner("Casey", "Jordan") };
  await run(record, ownerDeps({ record, owners: fakeOwners(directory) }));
  const putsBefore = metadataWriteCount(cr, FIELD.careCoordinator, "PUT");
  delete directory[11];
  await run(record, ownerDeps({ record, owners: fakeOwners(directory) }));
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "DELETE"), 0);
  directory[11] = owner("Casey", "Jordan");
  const back = await run(record, ownerDeps({ record, owners: fakeOwners(directory) }));
  assert.equal(["success", "noop"].includes(back.status), true, back.status);
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "PUT"), putsBefore);
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "DELETE"), 0);
  assert.equal(sentValue(cr, FIELD.careCoordinator), lines("Casey", "Jordan"));
});

test("[C10][12/04] a 400 from the owners API ends the Case run as a permanent error: no clear, no write to 138851", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, ownedBy("11"));
  await run(record, ownerDeps({ record }));
  const writesBefore = cr.writes().length;
  Object.assign(record.properties, ownedBy("12"));
  const rejected = Object.assign(httpError(400), { provider: "hubspot" });
  assert.equal(classifyFailure(rejected), FAILURE_KINDS.PERMANENT);
  const result = await run(record, caseDeps({ record, getOwnerById: async () => { throw rejected; } }));
  assert.equal(result.status, "error");
  assert.equal(record.properties.last_sync_status, "error");
  assert.deepEqual(cr.writes().slice(writesBefore), []);
});

// HEAD scenario "a value first written by a run that then went stale is still cleared by a later
// no_owner", in its 12/04 form (owner IDs instead of coordinator statuses).
test("[C10][3.18][12/04] a name first sent by a run that then went stale is cleared by a later run with no owner", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, ownedBy(""));
  assert.equal((await run(record, ownerDeps({ record }))).status, "success");
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "PUT"), 0);

  Object.assign(record.properties, ownedBy("11"));
  const removed = changedOnConfirmRead(record, ownedBy(""));
  await assert.rejects(run(record, ownerDeps({ record, getDealById: removed })), isStale);
  assert.equal(sentValue(cr, FIELD.careCoordinator), lines("Casey", "Jordan"));

  Object.assign(record.properties, ownedBy(""));
  assert.equal((await run(record, ownerDeps({ record }))).status, "success");
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "DELETE"), 1);
});

// HEAD scenario "a no_owner run failed before its clear, then not ready: a later no_owner still
// clears", in its 12/04 form.
test("[C10][3.18][12/04] a clear that failed before it was sent, then an owner with no name (left out), then no owner: the clear is still sent", async () => {
  const { cr } = setup();
  const record = linkedCase(cr, ownedBy("11"));
  assert.equal((await run(record, ownerDeps({ record }))).status, "success");

  // The owner is removed, and the run fails at the label read (a 400, not retried), before any
  // metadata write.
  Object.assign(record.properties, ownedBy(""));
  cr.fail("GET /contacts/{id}/labels", httpError(400), { times: 1 });
  const failed = await run(record, ownerDeps({ record })).catch((error) => ({ status: "thrown", error }));
  assert.notEqual(failed.status, "success");
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "DELETE"), 0);

  Object.assign(record.properties, ownedBy("16"));
  await run(record, ownerDeps({ record }));
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "DELETE"), 0);

  Object.assign(record.properties, ownedBy(""));
  assert.equal((await run(record, ownerDeps({ record }))).status, "success");
  assert.equal(metadataWriteCount(cr, FIELD.careCoordinator, "DELETE"), 1);
});
