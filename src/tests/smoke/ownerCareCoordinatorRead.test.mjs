// Q-054 (Zeke 2026-12-02): the Care Coordinator of the Case (C10) and the BCBA (B11) is the record
// owner, read with GET /crm/v3/owners/{ownerId} (getOwnerById in src/lib/hubspotClient.mjs).
// The real HubSpot client runs behind a fake HTTP adapter. No live call.
import test from "node:test";
import assert from "node:assert/strict";
import {
  OWNERS_READ_SCOPE,
  OWNER_CACHE_TTL_MS,
  OWNER_NOT_FOUND,
  clearOwnerCache,
  createHubSpotClient,
  getOwnerById
} from "../../lib/hubspotClient.mjs";
import { FAILURE_KINDS, classifyFailure } from "../../lib/retry.mjs";
import { answeringPortalCheck, portalCheckedHubSpotConfig } from "./hubspotPortalCheckFake.mjs";
import { httpError } from "./stage2Fakes.mjs";

const OWNER_ANSWER = Object.freeze({
  id: "9001",
  email: "casey@example.com",
  firstName: "Casey",
  lastName: "Jordan",
  userId: 1,
  archived: false,
  teams: []
});

// Every owners request reaches `answer`; the requests are returned for counting.
function ownersClient(answer) {
  clearOwnerCache();
  const requests = [];
  const client = createHubSpotClient(portalCheckedHubSpotConfig());
  client.defaults.adapter = answeringPortalCheck(async (requestConfig) => {
    requests.push(`${requestConfig.method} ${requestConfig.url}`);
    const data = await answer(requestConfig, requests.length);
    return { status: 200, headers: {}, config: requestConfig, data };
  });
  return requests;
}

test("[C10][B11] getOwnerById reads GET /crm/v3/owners/{id} and returns the first name, last name and email only", async () => {
  const requests = ownersClient(() => OWNER_ANSWER);
  assert.deepEqual(await getOwnerById(" 9001 "), {
    firstName: "Casey",
    lastName: "Jordan",
    email: "casey@example.com"
  });
  assert.deepEqual(requests, ["get /crm/v3/owners/9001"]);
});

test("[C10][B11] Q-054 interim: a blank owner ID makes no call and is no owner (null)", async () => {
  const requests = ownersClient(() => OWNER_ANSWER);
  for (const ownerId of ["", "  ", null, undefined]) {
    assert.equal(await getOwnerById(ownerId), null, String(ownerId));
  }
  assert.deepEqual(requests, []);
});

// 12/04 Zeke ("only update the Care Coordinator based on what's read from hubspot"): a deactivated
// owner is read too. Its plain GET answers 404 (sandbox 12/02), so the same owner ID is read once
// more with ?archived=true, which answers the owner with archived=true.
const ARCHIVED_PATH = "get /crm/v3/owners/9001?archived=true";

test("[C10][B11][12/04] a 404 on the plain GET is read once more with ?archived=true for that owner ID only; a deactivated owner answers its first name, last name and email", async () => {
  const requests = ownersClient((requestConfig) => {
    if (!requestConfig.url.endsWith("?archived=true")) {
      throw httpError(404, { data: "" });
    }
    return { ...OWNER_ANSWER, archived: true };
  });
  assert.deepEqual(await getOwnerById("9001"), {
    firstName: "Casey",
    lastName: "Jordan",
    email: "casey@example.com"
  });
  assert.deepEqual(requests, ["get /crm/v3/owners/9001", ARCHIVED_PATH]);
});

test("[C10][B11][12/04] an active owner makes one call only: no archived read", async () => {
  const requests = ownersClient(() => OWNER_ANSWER);
  await getOwnerById("9001");
  assert.deepEqual(requests, ["get /crm/v3/owners/9001"]);
});

test("[C10][B11][12/04] a 404 on both the plain and the archived GET is OWNER_NOT_FOUND (HubSpot returns no owner for the ID): not a failure and never null (null is a clear)", async () => {
  for (const data of [{}, "", undefined]) {
    const requests = ownersClient(() => {
      throw httpError(404, { data });
    });
    const answer = await getOwnerById("9001");
    assert.equal(answer, OWNER_NOT_FOUND, JSON.stringify(data));
    assert.deepEqual(answer, { notFound: true });
    assert.deepEqual(requests, ["get /crm/v3/owners/9001", ARCHIVED_PATH], JSON.stringify(data));
  }
});

test("[C10][B11][12/04] a failed archived read (403, 500, 400, a 200 with no owner) is thrown as the plain read's would be: never not found, never no owner", async () => {
  const failures = [
    ["403", () => httpError(403), (error) => error.requiredScope === OWNERS_READ_SCOPE],
    ["500", () => httpError(500, { headers: { "retry-after": "0" } }), (error) => error?.response?.status === 500],
    ["400", () => httpError(400), (error) => error?.response?.status === 400],
    ["200 with no owner", null, (error) => error.code === "HUBSPOT_READ_FAILED"]
  ];
  for (const [label, makeError, check] of failures) {
    ownersClient((requestConfig) => {
      if (!requestConfig.url.endsWith("?archived=true")) {
        throw httpError(404);
      }
      if (makeError) {
        throw makeError();
      }
      return {};
    });
    await assert.rejects(getOwnerById("9001"), check, label);
  }
});

test("[C10][B11] a 200 with an empty or ownerless body is a failed read (HUBSPOT_READ_FAILED, temporary), never no owner, and is not cached", async () => {
  for (const body of [undefined, "", {}, { firstName: "Casey" }]) {
    let answer = body;
    const requests = ownersClient(() => answer);
    await assert.rejects(getOwnerById("9001"), (error) => {
      assert.equal(error.code, "HUBSPOT_READ_FAILED");
      assert.equal(classifyFailure(error), FAILURE_KINDS.TEMPORARY);
      return true;
    }, JSON.stringify(body));
    answer = OWNER_ANSWER;
    assert.equal((await getOwnerById("9001")).firstName, "Casey", JSON.stringify(body));
    assert.equal(requests.length, 2, JSON.stringify(body));
  }
});

test("[C10][B11] a 400 (an owner ID HubSpot cannot parse) is thrown as it is: permanent, like every HubSpot 400", async () => {
  ownersClient(() => {
    throw httpError(400);
  });
  await assert.rejects(getOwnerById("abc"), (error) => {
    assert.equal(error?.response?.status, 400);
    assert.equal(classifyFailure(error), FAILURE_KINDS.PERMANENT);
    return true;
  });
});

test("[C10][B11][12/04] an answer marked archived keeps its name: a deactivated owner is never read as no owner", async () => {
  ownersClient(() => ({ ...OWNER_ANSWER, archived: true }));
  assert.deepEqual(await getOwnerById("9001"), {
    firstName: "Casey",
    lastName: "Jordan",
    email: "casey@example.com"
  });
});

test("[C10][B11] a 403 or 401 is a failed read that names the scope crm.objects.owners.read: HUBSPOT_READ_FAILED, temporary like every other refused HubSpot read, never no owner", async () => {
  for (const status of [403, 401]) {
    ownersClient(() => {
      throw httpError(status);
    });
    await assert.rejects(getOwnerById("9001"), (error) => {
      assert.equal(error.code, "HUBSPOT_READ_FAILED");
      assert.equal(error.httpStatus, status);
      assert.equal(error.requiredScope, OWNERS_READ_SCOPE);
      assert.equal(OWNERS_READ_SCOPE, "crm.objects.owners.read");
      assert.match(error.message, /crm\.objects\.owners\.read/);
      assert.equal(classifyFailure(error), FAILURE_KINDS.TEMPORARY);
      return true;
    }, String(status));
  }
});

test("[C10][B11] a 429 goes through the in-process retry like the other HubSpot reads; a 500 that does not clear is thrown as it is", async () => {
  const requests = ownersClient((_config, count) => {
    if (count === 1) {
      throw httpError(429, { headers: { "retry-after": "0" } });
    }
    return OWNER_ANSWER;
  });
  assert.equal((await getOwnerById("9001")).firstName, "Casey");
  assert.equal(requests.length, 2);

  ownersClient(() => {
    throw httpError(500, { headers: { "retry-after": "0" } });
  });
  await assert.rejects(getOwnerById("9001"), (error) => error?.response?.status === 500);
});

test("[C10][B11] the cache: N lookups of the same owner make one owners call (a poller sweep over many records with one owner)", async () => {
  const requests = ownersClient(() => OWNER_ANSWER);
  const answers = await Promise.all(Array.from({ length: 25 }, () => getOwnerById("9001")));
  for (let index = 0; index < 10; index += 1) {
    answers.push(await getOwnerById("9001"));
  }
  assert.equal(answers.every((answer) => answer.firstName === "Casey"), true);
  assert.deepEqual(requests, ["get /crm/v3/owners/9001"]);
  // Another owner is its own call; a not-found owner is cached too.
  await getOwnerById("9002");
  await getOwnerById("9002");
  assert.equal(requests.length, 2);
});

test("[C10][B11] the cache: a failed read is not kept, and an owner is read again after OWNER_CACHE_TTL_MS, so a renamed owner reaches CentralReach", async () => {
  let fail = true;
  const requests = ownersClient(() => {
    if (fail) {
      throw httpError(403);
    }
    return OWNER_ANSWER;
  });
  await assert.rejects(getOwnerById("9001"));
  fail = false;
  let clock = 1_000;
  const now = () => clock;
  assert.equal((await getOwnerById("9001", { now })).lastName, "Jordan");
  assert.equal(requests.length, 2);

  clock += OWNER_CACHE_TTL_MS - 1;
  await getOwnerById("9001", { now });
  assert.equal(requests.length, 2);
  clock += 1;
  await getOwnerById("9001", { now });
  assert.equal(requests.length, 3);
});
