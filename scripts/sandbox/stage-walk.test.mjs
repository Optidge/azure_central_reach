// Offline checks of scripts/sandbox/stage-walk.mjs (QP 3.2; stage-walk plan section 2, chat 10 2026-12-11). No
// credentials, no network: fetch is stubbed to refuse every call (also in the E2 child processes), and the live walk
// runs on a fake I/O that plays the sandbox workflows (1925703301 case_status by stage, Stage Detail staffing_status by
// stage, the WORKFLOW moves). Picked up by `npm test`.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { CASE_STAGE_LABEL_GROUP_IDS } from "../../src/mappings/client/caseStageLabels.mjs";
import { buildClientMetadata } from "../../src/mappings/client/buildClientMetadata.mjs";
import { CENTRAL_REACH_CLIENT_LABELS as CL, CENTRAL_REACH_CLIENT_STAGE_LABELS as SL } from "../../src/constants/centralReach.mjs";

// The sandbox scripts read their run files under E2E_ROUNDS_DIR: point it at an empty folder first.
process.env.E2E_ROUNDS_DIR = mkdtempSync(join(tmpdir(), "stage-walk-test-"));
const W = await import("./stage-walk.mjs");
const CR = await import("./check-cr-record.mjs");
const P = await import("./e2e-plan.mjs");
const SRC = readFileSync(new URL("./stage-walk.mjs", import.meta.url), "utf8");

const CASE_ID = "900001";
const S = (key) => String(P.STAGES[key]);
const START = S("intakeComplete"); // segment A starts on the create stage (QP 3.2 item 1)
const quiet = () => {};
const sorted = (ids) => [...ids].sort((a, b) => a - b);
const steps = (walk) => W.WALK_PLANS[walk].steps;

// The sandbox as the plan reads it: the stage a WORKFLOW trigger moves the Case to, and Stage Detail's staffing_status.
const WORKFLOW_TARGET = Object.fromEntries(Object.values(W.WALK_PLANS).flatMap((w) => w.steps.filter((s) => s.route === "WORKFLOW")
  .flatMap((s) => Object.keys(s.props).map((p) => [p, S(s.stageKey)]))));
const STAFFING_BY_STAGE = Object.fromEntries(Object.values(W.WALK_PLANS).flatMap((w) => w.steps.map((s) => [S(s.stageKey), s.expectStaffing])));
const START_PROPS = {
  case: { dealstage: START, staffing_status: "Pending 97151 Services", initial_auth_tracks: "Prior Authorization Required", btrbt_countparent: "" },
  "after-ongoing": { dealstage: S("ongoing"), staffing_status: "Staffed 97153", btrbt_countparent: "1", case_fail: "Success BT/RBT1" },
  restaffing: { dealstage: S("firstThreeDays"), staffing_status: "Staffed 97153", btrbt_countparent: "1", supervising_bcba_name: "Azure Test BCBA",
    current_primary_bt: "Azure Test BT" }
};

// A fake sandbox + CentralReach. CentralReach answers with exactly the labels the mapper expects for the Case as it is
// (plus All Clients and a state label, which are not judged) unless `labelsFor` says otherwise.
// patchFails: { n: "before" | "after" }: the nth PATCH throws before or after HubSpot applies it.
// stuck: a WORKFLOW trigger that moves nothing. hijack(record): a workflow that moves the Case on after a move.
// caseStatusFor(stage): a case_status writer other than 1925703301.
function fakeIo({ walk = "case", account = { portalId: 52311591, accountType: "SANDBOX" }, props = {}, labelsFor, failLabelRead, patchFails = {},
  stuck = false, hijack, caseStatusFor, crLookup = { contact: { contactId: 7001 } }, crContact = { contact: { LastName: "Azure Test R13" } } } = {}) {
  const calls = { hubspot: [], cr: [] };
  const record = { dealname: "Azure Test R13 Case", case_status: "Warm", sandbox_test_field: "true", hs_createdate: "2026-12-09T15:00:00Z",
    ...START_PROPS[walk], ...props };
  const settle = () => {
    record.case_status = caseStatusFor?.(record.dealstage) ?? P.caseStatusByStage(record.dealstage);
    record.staffing_status = STAFFING_BY_STAGE[record.dealstage] ?? record.staffing_status;
  };
  let labelReads = 0;
  let patchCount = 0;
  const steps = [];
  const io = {
    hubspot: async (method, path, body) => {
      calls.hubspot.push({ method, path, body });
      if (path === "/account-info/v3/details") return account;
      if (method === "PATCH") {
        patchCount += 1;
        if (patchFails[patchCount] === "before") throw new Error("PATCH refused in the test");
        Object.assign(record, body.properties);
        const moved = Object.keys(body.properties).map((p) => WORKFLOW_TARGET[p]).find(Boolean);
        if (moved && !stuck && !("dealstage" in body.properties) && !blankValue(body.properties)) record.dealstage = moved;
        if ("dealstage" in body.properties || moved) settle();
        hijack?.(record);
        if (patchFails[patchCount] === "after") throw new Error("PATCH answer lost in the test (applied)");
        return {};
      }
      const def = path.match(/^\/crm\/v3\/properties\/0-3\/(\w+)$/);
      if (def) return /date/.test(def[1]) ? { name: def[1], type: "date" } : { name: def[1], type: "enumeration", options: [{ value: "Yes", hidden: false }] };
      return { id: CASE_ID, properties: { ...record } };
    },
    crOpen: async () => {},
    crGet: async (path) => {
      calls.cr.push({ method: "GET", path });
      return path.includes("byExternalSystemId") ? crLookup : crContact;
    },
    crLabels: async (crId) => {
      calls.cr.push({ method: "GET", path: `/contacts/${crId}/labels` });
      labelReads += 1;
      if (failLabelRead === labelReads) throw new Error("label read failed in the test");
      const ids = labelsFor?.(record.dealstage) ?? W.expectedLabels(record.dealstage, record.case_status, record.staffing_status);
      return { labels: [CL.ALL_CLIENTS, CL.NJ_CLIENT, ...ids].map((labelId) => ({ labelId })) };
    },
    sleep: async () => {},
    saveStep: (rec, kql) => { steps.push({ rec, kql }); return { ...rec, kqlFile: `/fake/step-kql/${rec.step}.kql` }; },
    allowedIds: () => new Set([CASE_ID]),
    runStarted: () => "2026-12-09T14:00:00Z",
    dayProblem: () => null
  };
  return { io, calls, record, steps };
}
const blankValue = (properties) => Object.values(properties).every((v) => String(v ?? "") === "");
const patches = (calls) => calls.hubspot.filter((c) => c.method === "PATCH");
const walkOf = (walk, options = {}, log = quiet) => {
  const fake = fakeIo({ walk, ...options });
  return { fake, run: W.liveWalk({ caseId: CASE_ID, walk, io: fake.io, log }) };
};
const expectedPatchCount = (walk) => steps(walk).reduce((n, s, i) => n + (i === 0 && S(s.stageKey) === START_PROPS[walk].dealstage ? 0 : 1) + (s.setup ? 1 : 0) + (s.cleanup ? 1 : 0), 0);

test("[stage walk] QP 3.2 item 3: the plan: segment order, routes, API stages and each WORKFLOW step's trigger properties (stage-walk plan 2.1-2.3)", () => {
  assert.deepEqual(W.WALK_NAMES, ["case", "after-ongoing", "restaffing"]);
  assert.deepEqual(steps("case").map((s) => `${s.n}:${s.stageKey}:${s.route}`), ["A1:intakeComplete:API", "A2:initialAssessment:API", "A3:pendingIaAuth:API",
    "A4:iaInProcess:WORKFLOW", "A5:pendingOngoingAuth:API", "A6:iaComplete:WORKFLOW", "A7:serviceReady:WORKFLOW", "A8:srWithStartDate:API",
    "A9:firstThreeDays:WORKFLOW", "A10:ongoing:WORKFLOW"]);
  assert.deepEqual(steps("after-ongoing").map((s) => s.stageKey), ["ongoing2ndBt", "restaffingBcbaNeeded", "reassessment", "restaffingPausedNoBt",
    "restaffingBcbaBt", "restaffingNewBcbaSr", "paused", "ongoing", "discharged", "ongoing", "disqualified", "ongoing", "closedLost", "ongoing"]);
  assert.deepEqual(steps("restaffing").map((s) => s.stageKey), ["restaffingBtReplaced", "restaffingSr", "restaffingF3d", "restaffingSrStart", "firstThreeDays"]);
  assert.ok(Object.values(W.WALK_PLANS).every((w) => w.steps.every((s) => /^\d+$/.test(S(s.stageKey)) || S(s.stageKey) === "closedlost")), "every stage is a GATE.stages key");
  const props = Object.fromEntries(Object.values(W.WALK_PLANS).flatMap((w) => w.steps.filter((s) => s.route === "WORKFLOW").map((s) => [s.n, s.props])));
  assert.deepEqual(props, {
    A4: { initial_assessment_bcba_assigned_date: "$any" }, A6: { ia_signed_by_parentguardian: "Yes" }, A7: { crentered_ongoing_auth: "Yes" },
    A9: { case_fail: "Success BT/RBT1" },
    A10: { n1st_day_check_in: "$any", n2nd_day_check_in: "$any", day_3_check_in: "$any", btrbt_3_days_session_note_tracker: "$any" },
    B3: { confirmed_reassessment_start_date: "$any" }
  });
  const workflowIds = Object.values(W.WALK_PLANS).flatMap((w) => w.steps.filter((s) => s.route === "WORKFLOW").map((s) => P.STAGE_MOVE_WORKFLOWS[s.workflowKey]));
  assert.deepEqual(workflowIds, ["1925730152", "1925715582", "1925725488", "1925730309", "1925691755", "1925724586"]);
  assert.deepEqual(sorted(W.ALLOWED_API_STAGES.map(String)), sorted([...new Set(Object.values(W.WALK_PLANS).flatMap((w) => w.steps.filter((s) => s.route === "API")
    .map((s) => S(s.stageKey))))]), "the API stages (the segment-R start is one)");
  assert.ok(!W.ALLOWED_API_STAGES.includes(S("iaInProcess")), "a WORKFLOW-only stage is no API stage");
  assert.ok(Object.values(W.WALK_PLANS).every((w) => w.steps.every((s) => s.route !== "WORKFLOW" || !("dealstage" in s.props))));
  const text = JSON.stringify(W.WALK_PLANS);
  assert.doesNotMatch(text, /by hand|manual|Zeke (moves|ticks)/i, "no hand step (plan 2.0)");
  assert.doesNotMatch(text, /case_status"|staffing_status"/, "the plan never writes case_status or staffing_status");
  // R4 (ledger SW-R4, Zeke QAB b): confirmed_start_date set before the move and cleared after the move back.
  const r4 = steps("restaffing")[3];
  assert.deepEqual([r4.setup, r4.cleanup], [{ confirmed_start_date: "$any" }, { confirmed_start_date: "" }]);
  // The judged group and the mapper expectation live in settle.mjs (shared with the push's settle read), from src.
  assert.match(readFileSync(new URL("./settle.mjs", import.meta.url), "utf8"), /import \{ CASE_STAGE_LABEL_GROUP_IDS \} from "\.\.\/\.\.\/src\/mappings\/client\/caseStageLabels\.mjs"/);
  assert.match(SRC, /JUDGED_LABEL_IDS, judgedLabels as judged,\s+expectedLabels \} from "\.\/settle\.mjs"/);
  assert.doesNotMatch(SRC.replace(/^\s*\/\/.*$/gm, ""), /\b1\d{6}\b|\b1\d{9}\b/, "no label, stage or workflow ID is written out in the helper");
});

test("[stage walk] QP 3.2 item 4: expected labels come from the real mapper with case_status and staffing_status; judged group adds the staffing labels", () => {
  assert.deepEqual(sorted(W.JUDGED_LABEL_IDS), sorted([CL.ACTIVE_CLIENT, CL.IN_ACTIVE_CLIENT, ...CASE_STAGE_LABEL_GROUP_IDS, 1156742, 1156743, 1156746, 1156747, 1156744, 1156745]));
  for (const step of Object.values(W.WALK_PLANS).flatMap((w) => w.steps)) {
    const stageId = S(step.stageKey);
    const status = W.expectedCaseStatusOf(step);
    const { requiredLabelIds } = buildClientMetadata({ deal: { properties: { dealstage: stageId, case_status: status, staffing_status: step.expectStaffing } } });
    assert.deepEqual(W.expectedLabels(stageId, status, step.expectStaffing), sorted(requiredLabelIds.filter((id) => W.JUDGED_LABEL_IDS.includes(id))), step.n);
  }
  assert.deepEqual(W.expectedLabels(S("intakeComplete"), "Warm", "Pending 97151 Services"), sorted([CL.ACTIVE_CLIENT, 1156742]), "A1 (QO create leg)");
  assert.deepEqual(W.expectedLabels(S("firstThreeDays"), "Warm", "Staffed 97153"), sorted([CL.ACTIVE_CLIENT, SL.ONGOING, SL.FIRST_THREE_DAYS, 1156746]), "A9");
  assert.deepEqual(W.expectedLabels(S("iaComplete"), "Warm", "Starting 97153 Services"), sorted([CL.ACTIVE_CLIENT, SL.ACTIVE_CLIENT_IA, SL.IA_COMPLETE]),
    "a retired staffing value holds no staffing label (QP 3.2 item 11)");
  assert.deepEqual(W.expectedLabels(S("paused"), "Cold", "Staffed 97153"), sorted([CL.IN_ACTIVE_CLIENT, SL.PAUSED]), "no staffing label on Paused (rule 9)");
  assert.deepEqual(W.expectedLabels(S("disqualified"), "Cold", ""), [CL.IN_ACTIVE_CLIENT], "Disqualified: In-Active Client only");
  assert.deepEqual(steps("after-ongoing").filter((s) => ["paused", "discharged", "disqualified", "closedLost"].includes(s.stageKey))
    .map((s) => [W.expectedCaseStatusOf(s), s.expectStaffing]), Array(4).fill(["Cold", ""]), "B7-B10: Cold, staffing blank (1925703301, QM)");
});

test("[stage walk] QP 3.2 item 5: dry run is the default, prints every step with its route, and makes no network call", async () => {
  const realFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = () => { calls += 1; throw new Error("network refused in the test"); };
  try {
    const out = [];
    const result = await W.main(["--case", CASE_ID], { log: (l) => out.push(l) });
    const one = [];
    const segmentA = await W.main(["--dry-run", "--walk", "case"], { log: (l) => one.push(l) });
    assert.equal(calls, 0);
    assert.equal(result.steps, 29);
    assert.equal(segmentA.steps, 10);
    assert.match(out[0], /^DRY RUN: no network call, no settings read/);
    const stepLines = out.filter((l) => /^ {2}[ABR]\S* ?\S*\. \w+ \(\w+\) (API dealstage|WORKFLOW \d+ via )/.test(l));
    assert.equal(stepLines.length, 29, "one line per step, with its route");
    assert.equal(out.filter((l) => /^--walk /.test(l)).length, 3);
    assert.match(one.at(-1), /for --walk case: up to 10 PATCHes, one judged read per step \(10 steps\); CentralReach 1 token request and 12 GETs .*at least 50 minutes, at most 200 minutes/);
    assert.match(out[0], /settle reads after a move \(run rule 1, 12\/15\): 5 min, then every 5 min up to 20 min/);
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.throws(() => W.parseArgs(["--live", "--walk", "case"]), /--live needs --case/);
  assert.throws(() => W.parseArgs(["--live", "--case", "1"]), /--live needs --walk case\|after-ongoing\|restaffing/);
  assert.throws(() => W.parseArgs(["--walk", "table"]), /--walk is one of case, after-ongoing, restaffing/);
  assert.throws(() => W.parseArgs(["--live", "--dry-run", "--case", "1"]), /not both/);
  assert.throws(() => W.parseArgs(["--case", "12a"]), /digits/);
  assert.throws(() => W.parseArgs(["--wait", "300"]), /--wait is removed \(run rule 1, 12\/15\)/);
  assert.throws(() => W.parseArgs(["--write"]), /Unknown argument/);
  assert.equal(W.DEFAULT_WAIT_SECONDS, undefined, "run rule 1 (12/15): the wait lives in settle.mjs");
  assert.equal(W.MOVE_TIMEOUT_SECONDS, 600, "about 10 minutes for a WORKFLOW move (QP 3.1 item 11)");
  assert.deepEqual(W.parseArgs(["--case", "5", "--live", "--walk", "restaffing"]), { caseId: "5", live: true, walk: "restaffing" });
});

test("[stage walk] refuses a wrong portal (production or any non-sandbox) before any read of the Case or any write", async () => {
  assert.match(W.portalProblem({ portalId: 50317927, accountType: "STANDARD" }), /PRODUCTION/);
  assert.match(W.portalProblem({ portalId: 12345, accountType: "SANDBOX" }), /not sandbox 52311591/);
  assert.match(W.portalProblem({ portalId: 52311591, accountType: "STANDARD" }), /not sandbox/);
  assert.equal(W.portalProblem({ portalId: 52311591, accountType: "SANDBOX" }), null);
  for (const account of [{ portalId: 50317927, accountType: "STANDARD" }, { portalId: 999, accountType: "SANDBOX" }]) {
    const { io, calls } = fakeIo({ account });
    await assert.rejects(W.liveWalk({ caseId: CASE_ID, walk: "case", io, log: quiet }), /Stopped: portal/);
    assert.deepEqual(calls.hubspot.map((c) => c.path), ["/account-info/v3/details"], "only the portal read");
    assert.equal(calls.cr.length, 0, "no CentralReach call");
  }
});

test("[stage walk] refuses a Case that is not a planned test record, and a blank case_status, with no write", async () => {
  const cases = [
    [{ allowedIds: () => new Set(["1"]) }, {}, /not in this run's set or hand-made files/],
    [{}, { dealname: "Real client" }, /no "Azure Test" marker/],
    [{}, { sandbox_test_field: "" }, /sandbox_test_field is blank/],
    [{}, { hs_createdate: "2026-11-01T00:00:00Z" }, /before this run's start/],
    [{}, { case_status: "" }, /case_status is blank/]
  ];
  for (const [ioOverride, props, reason] of cases) {
    const { io, calls } = fakeIo({ props });
    await assert.rejects(W.liveWalk({ caseId: CASE_ID, walk: "case", io: { ...io, ...ioOverride }, log: quiet }), reason);
    assert.equal(patches(calls).length, 0, `no write (${reason})`);
  }
  const { io, calls } = fakeIo();
  await assert.rejects(W.liveWalk({ caseId: CASE_ID, walk: "case", io: { ...io, dayProblem: () => "STOP (same-day rule)" }, log: quiet }), /same-day rule/);
  assert.equal(patches(calls).length, 0, "A1 is a read; the first write (A2) is refused by the same-day rule before it is sent");
});

test("[stage walk] QP 3.2 item 6: a failed segment precondition (hijack guards H1-H9) stops with no write (NOT RUN)", async () => {
  const cases = [
    ["case", { currently_receiving_aba_services_: "Yes" }, /currently_receiving_aba_services_ is filled \(hijack guard H1-H4 \/ H8\)/],
    ["case", { prior_auth_steps_required: "Yes" }, /prior_auth_steps_required is filled/],
    ["case", { n2nd_eligibility_check_status: "INACTIVE" }, /n2nd_eligibility_check_status is filled/],
    ["case", { ia_bcba_name: "x", initial_assessment_bcba_assigned: "Confirmed" }, /ia_bcba_name is filled.*initial_assessment_bcba_assigned is filled/],
    ["case", { case_fail: "Success BT/RBT1" }, /case_fail is filled/],
    ["case", { supervising_bcba_name: "Azure Test BCBA" }, /supervising_bcba_name is filled \(a bare walk Case/],
    ["case", { btrbt_countparent: "2" }, /btrbt_countparent is 2/],
    ["case", { initial_auth_tracks: "" }, /initial_auth_tracks is not Prior Authorization Required/],
    ["case", { dealstage: S("initialAssessment") }, /segment A starts on intakeComplete/],
    ["after-ongoing", { outgoing_btrbt_1_name: "x" }, /outgoing_btrbt_1_name is filled \(a bare walk Case \(H5, H7, H9\)\)/],
    ["after-ongoing", { confirmed_reassessment_start_date: "2026-12-14" }, /confirmed_reassessment_start_date is filled/],
    ["restaffing", { current_primary_bt: "" }, /current_primary_bt is blank: segment R needs a staffed Case \(H6\)/],
    ["restaffing", { btrbt_countparent: "2" }, /btrbt_countparent is 2: must be 1 \(H7\)/],
    ["restaffing", { confirmed_start_date: "2026-12-14" }, /confirmed_start_date is filled \(H5, H8, H9\)/],
    ["restaffing", { outgoing_supervising_bcba_name: "x" }, /outgoing_supervising_bcba_name is filled/]
  ];
  for (const [walk, props, reason] of cases) {
    const { io, calls } = fakeIo({ walk, props });
    await assert.rejects(W.liveWalk({ caseId: CASE_ID, walk, io, log: quiet }), (e) => {
      assert.match(e.message, /precondition \(NOT RUN\)/, walk);
      assert.match(e.message, reason, walk);
      assert.match(e.message, /Nothing was written/);
      return true;
    });
    assert.equal(patches(calls).length, 0, `no write (${walk} ${Object.keys(props)})`);
    assert.equal(calls.cr.length, 0, "no CentralReach call");
  }
  for (const walk of W.WALK_NAMES) assert.deepEqual(W.segmentPreconditionProblems(walk, START_PROPS[walk]), [], `${walk}: the fake start passes`);
  assert.deepEqual(P.WALK_C_BLANKS.filter((p) => !W.CASE_PROPERTIES.includes(p)), [], "every WALK-C guard field is read");
});

test("[stage walk] QP 3.2 item 7: the HubSpot door: the one Case; dealstage on an API step, the step's trigger properties on a WORKFLOW step; never case_status or staffing_status", () => {
  const base = { caseId: CASE_ID, portalConfirmed: true, caseVerified: true, allowedStages: new Set(W.ALLOWED_API_STAGES), dayProblem: () => null };
  const api = { ...base, write: { names: ["dealstage"] } };
  const a6 = { ...base, write: { names: W.stepWriteNames(steps("case")[5]) } };
  const path = `/crm/v3/objects/0-3/${CASE_ID}`;
  assert.equal(W.hubspotRequestProblem("PATCH", path, { properties: { dealstage: S("initialAssessment") } }, api), null);
  assert.equal(W.hubspotRequestProblem("PATCH", path, { properties: { ia_signed_by_parentguardian: "Yes" } }, a6), null);
  assert.match(W.hubspotRequestProblem("PATCH", path, { properties: { dealstage: S("iaComplete") } }, a6), /writes exactly \[ia_signed_by_parentguardian\], not \[dealstage\]/);
  assert.match(W.hubspotRequestProblem("PATCH", path, { properties: { case_fail: "Success BT/RBT1" } }, a6), /writes exactly \[ia_signed_by_parentguardian\]/, "another step's trigger");
  assert.match(W.hubspotRequestProblem("PATCH", path, { properties: { dealstage: S("ongoing"), case_status: "Cold" } }, api), /case_status is never written/);
  assert.match(W.hubspotRequestProblem("PATCH", path, { properties: { staffing_status: "Staffed 97153" } }, { ...base, write: { names: ["staffing_status"] } }), /staffing_status is never written/);
  assert.match(W.hubspotRequestProblem("PATCH", path, { properties: { dealname: "x" } }, { ...base, write: { names: ["dealname"] } }), /not dealstage or a plan trigger/);
  assert.match(W.hubspotRequestProblem("PATCH", path, { properties: { dealstage: S("iaInProcess") } }, api), /not a plan API stage/);
  assert.match(W.hubspotRequestProblem("PATCH", path, { properties: { dealstage: "42" } }, api), /not a plan API stage/);
  assert.match(W.hubspotRequestProblem("PATCH", path, { properties: { dealstage: S("ongoing") } }, { ...base, write: { names: [] } }), /writes exactly \[\]/);
  assert.match(W.hubspotRequestProblem("PATCH", "/crm/v3/objects/0-3/1", { properties: { dealstage: S("ongoing") } }, api), /PATCH of the one Case/);
  assert.match(W.hubspotRequestProblem("POST", "/crm/v3/objects/0-3", { properties: {} }, api), /PATCH of the one Case/);
  assert.match(W.hubspotRequestProblem("DELETE", path, null, api), /PATCH of the one Case/);
  assert.match(W.hubspotRequestProblem("GET", "/crm/v3/objects/0-1/5", null, api), /only the one Case and the plan's trigger property definitions are read/);
  assert.equal(W.hubspotRequestProblem("GET", "/crm/v3/properties/0-3/case_fail", null, api), null);
  assert.match(W.hubspotRequestProblem("GET", "/crm/v3/properties/0-3/dealname", null, api), /only the one Case/);
  assert.match(W.hubspotRequestProblem("GET", path, null, { ...api, portalConfirmed: false }), /not confirmed/);
  assert.match(W.hubspotRequestProblem("PATCH", path, { properties: { dealstage: S("ongoing") } }, { ...api, caseVerified: false }), /not verified/);
  assert.match(W.hubspotRequestProblem("PATCH", path, { properties: { dealstage: S("ongoing") } }, { ...api, dayProblem: () => "STOP (same-day rule)" }), /same-day/);
  assert.equal(W.hubspotRequestProblem("PATCH", path, { properties: { dealstage: S("ongoing") } }, { ...api, restoring: true, dayProblem: () => "STOP" }), null, "the restore skips the day rule only");
  assert.equal(W.anyValueOf({ name: "d", type: "date" }, new Date("2026-12-14T15:00:00Z")), "2026-12-14");
  assert.equal(W.anyValueOf({ name: "e", type: "enumeration", options: [{ value: "Old", hidden: true }, { value: "Done", hidden: false }] }), "Done");
  assert.throws(() => W.anyValueOf({ name: "e", type: "enumeration", options: [] }), /no visible option/);
});

test("[stage walk] QP 3.2 item 8: segment A on a fake sandbox: every step moved (API or WORKFLOW) and judged, nothing moved back", async () => {
  const out = [];
  const { fake, run } = walkOf("case", {}, (l) => out.push(l));
  try {
    const counts = await run;
    const bodies = patches(fake.calls).map((c) => Object.keys(c.body.properties).join("+"));
    assert.deepEqual(bodies, ["dealstage", "dealstage", "initial_assessment_bcba_assigned_date", "dealstage", "ia_signed_by_parentguardian", "crentered_ongoing_auth",
      "dealstage", "case_fail", "n1st_day_check_in+n2nd_day_check_in+day_3_check_in+btrbt_3_days_session_note_tracker"]);
    assert.ok(patches(fake.calls).every((c) => !("case_status" in c.body.properties) && !("staffing_status" in c.body.properties)));
    assert.equal(fake.record.dealstage, S("ongoing"), "ends on Ongoing: no move back (QP 3.1 item 15)");
    assert.deepEqual([counts.pass, counts.fail], [10, 0]);
    assert.equal(counts.crGets, 2 + 10, "lookup + contact + one label read per step");
    assert.equal(fake.calls.cr.length, counts.crGets);
    assert.match(out.find((l) => l.startsWith("PASS A1")), /case_status Warm, staffing_status Pending 97151 Services/, "QO: the first read is Warm");
    assert.match(out.find((l) => l.startsWith("PASS A4")), /WORKFLOW/);
    assert.ok(!out.some((l) => /RESTORE/.test(l)));
    assert.match(out.at(-1), /CentralReach GET calls 12 .*exit 0$/);
  } finally {
    process.exitCode = undefined;
  }
});

test("[stage walk] segment B: B7-B10 are Cold with no staffing label, each moved back to Ongoing and judged Warm", async () => {
  const out = [];
  const { fake, run } = walkOf("after-ongoing", {}, (l) => out.push(l));
  try {
    const counts = await run;
    assert.deepEqual([counts.pass, counts.fail], [14, 0]);
    assert.equal(patches(fake.calls).length, expectedPatchCount("after-ongoing"));
    assert.match(out.find((l) => l.startsWith("PASS B8 ")), /case_status Cold, staffing_status blank: expected \[1052647 DISCHARGED, 1121488 IN_ACTIVE_CLIENT\]/);
    assert.equal(out.filter((l) => /^PASS B\d+ back stage 1310034488 .*case_status Warm/.test(l)).length, 4);
    assert.equal(fake.record.dealstage, S("ongoing"));
  } finally {
    process.exitCode = undefined;
  }
  // A wrong CentralReach answer is a FAIL with the missing and extra IDs (the walk goes on).
  const lines = [];
  const bad = walkOf("after-ongoing", { labelsFor: (stage) => (stage === S("paused") ? [CL.ACTIVE_CLIENT, SL.PAUSED, 1156746] : undefined) }, (l) => lines.push(l));
  try {
    const counts = await bad.run;
    assert.equal(counts.fail, 1);
    assert.match(lines.find((l) => l.startsWith("FAIL")), /^FAIL B7 stage 1344955718 .*missing \[1121488\], extra \[1125427, 1156746\]/);
    assert.match(lines.at(-1), /exit 1$/);
  } finally {
    process.exitCode = undefined;
  }
});

test("[stage walk] QP 3.2 item 9: segment R: R4 sets confirmed_start_date first, the Case ends back on its start and the date is cleared", async () => {
  const { fake, run } = walkOf("restaffing");
  try {
    const counts = await run;
    assert.deepEqual([counts.pass, counts.fail], [5, 0]);
    const bodies = patches(fake.calls).map((c) => c.body.properties);
    assert.deepEqual(bodies.map((b) => Object.keys(b).join()), ["dealstage", "dealstage", "dealstage", "confirmed_start_date", "dealstage", "dealstage", "confirmed_start_date"]);
    assert.match(bodies[3].confirmed_start_date, /^\d{4}-\d{2}-\d{2}$/);
    assert.equal(bodies.at(-1).confirmed_start_date, "", "cleared after the move back (H5 cannot fire off 1438735105)");
    assert.equal(fake.record.dealstage, S("firstThreeDays"));
  } finally {
    process.exitCode = undefined;
  }
  // An error after R4's set-up: the start is restored, then the date cleared.
  const out = [];
  const err = walkOf("restaffing", { failLabelRead: 4 }, (l) => out.push(l));
  try {
    await assert.rejects(err.run, /label read failed/);
    assert.equal(err.fake.record.dealstage, S("firstThreeDays"));
    assert.equal(err.fake.record.confirmed_start_date, "");
    assert.ok(out.some((l) => /^RESTORE Case 900001 moved back to its starting stage 1278121498/.test(l)));
    assert.match(out.at(-1), /exit 1$/);
  } finally {
    process.exitCode = undefined;
  }
  // A failed restore prints FAIL RESTORE with the stage and the date.
  const lines = [];
  const failed = walkOf("restaffing", { failLabelRead: 4, patchFails: { 6: "before" } }, (l) => lines.push(l));
  try {
    await assert.rejects(failed.run, /label read failed/);
    assert.ok(lines.some((l) => /^FAIL RESTORE Case 900001: put dealstage back to 1278121498 by hand and clear confirmed_start_date/.test(l)));
    assert.equal(process.exitCode, 1);
  } finally {
    process.exitCode = undefined;
  }
});

test("[stage walk] segments A and B are never moved back: an error mid-walk leaves the Case where it is, says so, and is not swallowed", async () => {
  const out = [];
  const { fake, run } = walkOf("case", { failLabelRead: 3 }, (l) => out.push(l));
  try {
    await assert.rejects(run, /label read failed/);
    assert.equal(fake.record.dealstage, S("pendingIaAuth"));
    assert.equal(patches(fake.calls).length, 2, "A2, A3; no restore PATCH");
    assert.ok(out.some((l) => /^NOT RESTORED Case 900001: segment A is never moved back/.test(l)));
    assert.match(out.at(-1), /exit 1$/);
  } finally {
    process.exitCode = undefined;
  }
});

test("[stage walk] QP 3.2 item 10: case_status following 1925703301 is PASS; another value is a FAIL that does not stop; a hijacked dealstage is FAIL + stop", async () => {
  const out = [];
  const wrong = walkOf("after-ongoing", { caseStatusFor: (stage) => (stage === S("discharged") ? "Warm" : P.caseStatusByStage(stage)) }, (l) => out.push(l));
  try {
    const counts = await wrong.run;
    assert.equal(counts.fail, 1);
    assert.equal(counts.pass, 13, "the walk went on");
    assert.match(out.find((l) => l.startsWith("FAIL")), /^FAIL B8 .*case_status is Warm, expected Cold/);
  } finally {
    process.exitCode = undefined;
  }
  const lines = [];
  const hijacked = walkOf("after-ongoing", { hijack: (r) => { if (r.dealstage === S("restaffingBcbaNeeded")) r.dealstage = S("restaffingSr"); } }, (l) => lines.push(l));
  try {
    await assert.rejects(hijacked.run, /Stopped: HubSpot dealstage is 1410598808, not 1350979584 \(a workflow moved it: hijack\)/);
    assert.match(lines.find((l) => l.startsWith("FAIL")), /^FAIL B2 .*hijack/);
    assert.equal(patches(hijacked.fake.calls).length, 2, "no move after the hijack");
    assert.match(lines.at(-1), /exit 1$/);
  } finally {
    process.exitCode = undefined;
  }
});

test("[stage walk] QP 3.2 item 11: a WORKFLOW step that never moves the Case times out as a FAIL; the poll waits in steps", async () => {
  const sleeps = [];
  const out = [];
  const { io, calls } = fakeIo({ stuck: true });
  try {
    await assert.rejects(W.liveWalk({ caseId: CASE_ID, walk: "case", timeoutSeconds: 90, pollSeconds: 30,
      io: { ...io, sleep: async (ms) => { sleeps.push(ms); } }, log: (l) => out.push(l) }), /Stopped: A4 did not move to 1216864594 within 90 s/);
    assert.match(out.find((l) => l.startsWith("FAIL")), /^FAIL A4 stage 1216864594 \(iaInProcess, WORKFLOW 1925730152\): the Case is still on 1348616086 after 90 s/);
    assert.deepEqual(sleeps, [0, 300000, 300000, 30000, 30000, 30000], "A1 read once (no move), A2 and A3 settle waits, then three polls");
    assert.equal(patches(calls).length, 3);
  } finally {
    process.exitCode = undefined;
  }
  // The settle wait after every move (run rule 1, 12/15): 5 minutes, and every value settled at the first read.
  const waits = [];
  const { io: io2 } = fakeIo({ walk: "restaffing" });
  try {
    await W.liveWalk({ caseId: CASE_ID, walk: "restaffing", io: { ...io2, sleep: async (ms) => { waits.push(ms); } }, log: quiet });
    assert.deepEqual(waits, Array(5).fill(300000), "one 5-minute wait per move");
  } finally {
    process.exitCode = undefined;
  }
});

test("[stage walk] run rules 12/15: settle reads at 5, 10, 15, 20 min; settled time recorded; not settled at 20 min is FAIL with the time; STEP line and KQL", async () => {
  const out = [];
  const sleeps = [];
  let a2Reads = 0;
  // A2's labels settle at the second read; A3's never do.
  const fake = fakeIo({ labelsFor: (stage) => (stage === S("initialAssessment") && (a2Reads += 1) === 1) || stage === S("pendingIaAuth") ? [] : undefined });
  try {
    const counts = await W.liveWalk({ caseId: CASE_ID, walk: "case", io: { ...fake.io, sleep: async (ms) => { sleeps.push(ms); } }, log: (l) => out.push(l) });
    assert.equal(counts.fail, 1, "only A3");
    assert.equal(counts.pass, 9);
    assert.deepEqual(sleeps.slice(0, 7), [0, 300000, 300000, 300000, 300000, 300000, 300000], "A1 read once; A2 two reads; A3 four reads (20 min cap)");
    assert.match(out.find((l) => l.startsWith("PASS A2")), /\[settled in 10 min\]/);
    assert.match(out.find((l) => l.startsWith("FAIL A3")), /not settled at 20 min \(run rule 1 cap\) \[not settled at 20 min\]/);
    assert.equal(out.filter((l) => /^ {2}NOT SETTLED A3 at (5|10|15) min/.test(l)).length, 3);
    const recs = fake.steps.map((x) => x.rec);
    assert.equal(recs.length, 10, "one ledger record per step");
    const a2 = recs.find((r) => r.step === "A2");
    assert.deepEqual(Object.keys(a2), ["script", "run", "step", "stageUpdate", "hubspotIds", "crIds", "startUtc", "endUtc", "settled", "settleMinutes",
      "waitedMinutes", "reads", "verdict", "problems", "kqlFile"]);
    assert.deepEqual({ ...a2, startUtc: "", endUtc: "" }, { script: "stage-walk", run: "case", step: "A2", stageUpdate: `dealstage -> ${S("initialAssessment")} initialAssessment`,
      hubspotIds: [CASE_ID], crIds: ["7001"], startUtc: "", endUtc: "", settled: true, settleMinutes: 10, waitedMinutes: 10, reads: 2, verdict: "PASS", problems: [], kqlFile: null });
    assert.ok(a2.startUtc <= a2.endUtc && /Z$/.test(a2.endUtc));
    const a3 = recs.find((r) => r.step === "A3");
    assert.equal(a3.settled, false);
    assert.equal(a3.settleMinutes, null);
    assert.equal(a3.waitedMinutes, 20);
    assert.equal(a3.verdict, "FAIL");
    assert.equal(recs[0].stageUpdate, `none (already on ${START})`);
    assert.match(recs.find((r) => r.step === "A4").stageUpdate, /^WORKFLOW 1925730152 via initial_assessment_bcba_assigned_date -> /);
    const kql = fake.steps.find((x) => x.rec.step === "A2").kql;
    assert.match(kql, /^\/\/ stage-walk case A2: Case 900001, CentralReach 7001\n\/\/ Paste into Application Insights > Logs of Function App centralreachserverless/);
    assert.match(kql, /^let recordId = "900001";$/m);
    assert.ok(kql.includes(`let editTime = datetime(${a2.startUtc});`));
    assert.ok(kql.includes(`let windowStart = datetime(${a2.startUtc}) - 5m;`) && kql.includes(`let windowEnd = datetime(${a2.endUtc}) + 15m;`));
    assert.doesNotMatch(kql, /ago\(since\)/);
    assert.match(out.find((l) => l.startsWith("STEP ") && l.includes('"step":"A2"')), /"kqlFile":"\/fake\/step-kql\/A2.kql"/);
    assert.ok(out.some((l) => l === "  KQL for Application Insights (centralreachserverless): /fake/step-kql/A2.kql"));
  } finally {
    process.exitCode = undefined;
  }
  assert.doesNotMatch(SRC, /az monitor|child_process/, "no az call: Zeke reads Application Insights (run rule 2)");
});

test("[stage walk] no code path issues a non-GET to CentralReach", () => {
  const live = W.liveIo();
  assert.equal(live.crGet, CR.crGet, "CentralReach reads go through check-cr-record.mjs crGet");
  assert.equal(live.crLabels, CR.freshLabels, "label reads go through check-cr-record.mjs freshLabels (a crGet)");
  assert.equal(live.crOpen, CR.openSession);
  assert.equal(Object.keys(live).filter((k) => k.startsWith("cr")).sort().join(), "crGet,crLabels,crOpen", "no other CentralReach member");
  // A CentralReach label write is a POST. Settings are not loaded in the test, so the POST refusal is
  // proven by "fetch never called" rather than by its message.
  const realFetch = globalThis.fetch;
  let fetches = 0;
  globalThis.fetch = () => { fetches += 1; throw new Error("network refused in the test"); };
  try {
    for (const method of ["POST", "PATCH", "PUT", "DELETE"]) {
      assert.throws(() => CR.guardedFetch("https://cr.invalid/contacts/1/labels", { method }), Error, method);
    }
    for (const method of ["PATCH", "PUT", "DELETE"]) {
      assert.throws(() => CR.guardedFetch("https://cr.invalid/contacts/1/labels", { method }), /read-only/, method);
    }
    assert.equal(fetches, 0, "no non-GET reached fetch");
  } finally {
    globalThis.fetch = realFetch;
  }
  // The helper's only fetch is the HubSpot one; it never names a CentralReach write path or method.
  const code = SRC.replace(/^\s*\/\/.*$/gm, "");
  assert.equal((code.match(/\bfetch\(/g) ?? []).length, 1);
  assert.match(code, /fetch\(`https:\/\/api\.hubapi\.com\$\{path\}`/);
  assert.doesNotMatch(code, /io\.cr\w*\([^)]*method/, "no method passed to a CentralReach call");
  assert.doesNotMatch(code, /addLabels|removeLabels|\/labels\/(add|remove)|guardedFetch/);
});

test("[stage walk] S2: refuses the CentralReach client when none holds the Case ID, it is a never-touch ID, or it has no test marker, with no write", async () => {
  const cases = [
    [{ crLookup: null }, /No CentralReach client holds External System ID 900001/],
    [{ crLookup: { contact: { contactId: Number(P.NEVER_TOUCH_CR_IDS[0]) } } }, /never touched/],
    [{ crContact: { contact: { LastName: "Real Client" } } }, /no "Azure Test" marker/]
  ];
  for (const [options, reason] of cases) {
    const { io, calls } = fakeIo(options);
    await assert.rejects(W.liveWalk({ caseId: CASE_ID, walk: "case", io, log: quiet }), reason);
    assert.equal(patches(calls).length, 0, `no write (${reason})`);
    assert.ok(!calls.cr.some((c) => c.path.endsWith("/labels")), `no label read (${reason})`);
  }
});

test("[stage walk] S4: segment R's restore runs past midnight New York and after a first PATCH that errored once applied", async () => {
  let dayChecks = 0;
  const night = fakeIo({ walk: "restaffing" });
  const out = [];
  try {
    const dayProblem = () => (++dayChecks > 2 ? "STOP (same-day rule: a new day in New York)" : null);
    await assert.rejects(W.liveWalk({ caseId: CASE_ID, walk: "restaffing", io: { ...night.io, dayProblem }, log: (l) => out.push(l) }), /same-day rule/);
    assert.equal(night.record.dealstage, S("firstThreeDays"));
    assert.deepEqual(patches(night.calls).map((c) => c.body.properties.dealstage), [S("restaffingBtReplaced"), S("restaffingSr"), S("firstThreeDays")]);
    assert.ok(out.some((l) => /^RESTORE Case 900001 moved back/.test(l)));
  } finally {
    process.exitCode = undefined;
  }
  const lost = fakeIo({ walk: "restaffing", patchFails: { 1: "after" } });
  try {
    await assert.rejects(W.liveWalk({ caseId: CASE_ID, walk: "restaffing", io: lost.io, log: quiet }), /answer lost/);
    assert.equal(lost.record.dealstage, S("firstThreeDays"));
    assert.deepEqual(patches(lost.calls).map((c) => c.body.properties.dealstage), [S("restaffingBtReplaced"), S("firstThreeDays")]);
  } finally {
    process.exitCode = undefined;
  }
  assert.match(SRC, /Ctrl-C does not restore: put dealstage back to \$\{startStage\} by hand/, "the start log says Ctrl-C does not restore");
});

test("[stage walk] S7: a malformed local.settings.json stops with a plain message that quotes none of the file", async () => {
  const dir = mkdtempSync(join(tmpdir(), "stage-walk-settings-"));
  writeFileSync(join(dir, "local.settings.json"), '{ "Values": { "HUBSPOT_PRIVATE_APP_TOKEN": pat-na1-FAKEFAKE } }');
  const cwd = process.cwd();
  const realFetch = globalThis.fetch;
  let fetches = 0;
  globalThis.fetch = () => { fetches += 1; throw new Error("network refused in the test"); };
  process.chdir(dir);
  try {
    await assert.rejects(W.liveIo().hubspot("GET", "/account-info/v3/details"), (e) => {
      assert.equal(e.message, "local.settings.json could not be read as JSON (run from the repo root).");
      assert.doesNotMatch(e.message, /pat-|FAKE|Values/);
      return true;
    });
    assert.equal(fetches, 0);
  } finally {
    process.chdir(cwd);
    globalThis.fetch = realFetch;
  }
});

// E2: a HubSpot token with a character fetch rejects in a header must never be quoted. Fake tokens only.
const FAKE_TOKEN = "pat-na1-qzxjqzxj-kvwkvwkv-jqzxjqzx-wkvwkvwkvwkv";
const BAD_TOKENS = {
  "inner CR": "pat-na1-qzxjqzxj-kvwk\rvwkv-jqzxjqzx-wkvwkvwkvwkv",
  "inner LF": "pat-na1-qzxjqzxj-kvwk\nvwkv-jqzxjqzx-wkvwkvwkvwkv",
  "inner NUL": "pat-na1-qzxjqzxj-kvwk\0vwkv-jqzxjqzx-wkvwkvwkvwkv",
  "trailing newline": `${FAKE_TOKEN}\n`
};
// Every 5-character piece of the token (split at the bad character) that appears in `text`.
const leaked = (token, text) => token.split(/[\r\n\0]/).flatMap((part) =>
  Array.from({ length: Math.max(part.length - 4, 0) }, (_, i) => part.slice(i, i + 5))).filter((w) => text.includes(w));
const settingsDir = (token) => {
  const dir = mkdtempSync(join(tmpdir(), "stage-walk-token-"));
  writeFileSync(join(dir, "local.settings.json"), JSON.stringify({ Values: { HUBSPOT_PRIVATE_APP_TOKEN: token } }));
  return dir;
};

test("[stage walk] E2: the token check refuses CR, LF, NUL, whitespace and other characters, naming the variable only", () => {
  assert.equal(W.hubspotTokenProblem(FAKE_TOKEN), null);
  assert.equal(W.hubspotTokenProblem("abc.DEF_123~+/x=="), null, "RFC 6750 b64token characters");
  assert.match(W.hubspotTokenProblem(undefined), /HUBSPOT_PRIVATE_APP_TOKEN is not in local.settings.json/);
  assert.match(W.hubspotTokenProblem(""), /is not in/);
  const others = { ...BAD_TOKENS, space: "pat-na1 qzxjqzxj", tab: "pat-na1\tqzxjqzxj", "zero-width space": "pat-na1​qzxjqzxj", quote: 'pat-"qzxjqzxj', number: 12345 };
  for (const [name, token] of Object.entries(others)) {
    const problem = W.hubspotTokenProblem(token);
    assert.match(problem, /^HUBSPOT_PRIVATE_APP_TOKEN in local.settings.json has a character outside a bearer token/, name);
    assert.deepEqual(leaked(String(token), problem), [], `${name}: no piece of the token in the message`);
  }
});

test("[stage walk] E2: a bad token stops the --live process before fetch; its output and thrown message hold no piece of the token", async () => {
  const { spawnSync } = await import("node:child_process");
  const script = new URL("./stage-walk.mjs", import.meta.url).pathname;
  for (const [name, token] of Object.entries(BAD_TOKENS)) {
    const dir = settingsDir(token);
    // Preload: fetch never reaches the network; a call is reported on stderr.
    const preload = join(dir, "no-fetch.mjs");
    writeFileSync(preload, 'globalThis.fetch = () => { process.stderr.write("FETCH-CALLED\\n"); throw new TypeError("network refused in the test"); };\n');
    const run = spawnSync(process.execPath, ["--import", pathToFileURL(preload).href, script, "--live", "--walk", "case", "--case", CASE_ID],
      { cwd: dir, env: { ...process.env, E2E_ROUNDS_DIR: dir }, encoding: "utf8" });
    const output = `${run.stdout}${run.stderr}`;
    assert.equal(run.status, 1, name);
    assert.match(run.stderr, /^Stopped: HUBSPOT_PRIVATE_APP_TOKEN in local.settings.json has a character outside a bearer token/, name);
    assert.doesNotMatch(output, /FETCH-CALLED/, `${name}: fetch not called`);
    assert.deepEqual(leaked(token, output), [], `${name}: no piece of the token in the process output`);
  }
  // In-process: the thrown message, and no fetch.
  const cwd = process.cwd();
  const realFetch = globalThis.fetch;
  let fetches = 0;
  globalThis.fetch = () => { fetches += 1; throw new Error("network refused in the test"); };
  try {
    for (const [name, token] of Object.entries(BAD_TOKENS)) {
      process.chdir(settingsDir(token));
      await assert.rejects(W.liveIo().hubspot("GET", "/account-info/v3/details"), (e) => {
        assert.match(e.message, /HUBSPOT_PRIVATE_APP_TOKEN in local.settings.json has a character outside/, name);
        assert.deepEqual(leaked(token, `${e.message}${e.stack}`), [], `${name}: no piece of the token in the error`);
        assert.equal(e.cause, undefined);
        return true;
      });
    }
    assert.equal(fetches, 0);
  } finally {
    process.chdir(cwd);
    globalThis.fetch = realFetch;
  }
});

test("[stage walk] E2: a good token is sent unchanged; a fetch error that quotes the header is rebuilt with no value and no cause", async () => {
  // Runs after the bad-token tests: the helper keeps the first good token it loads.
  const cwd = process.cwd();
  const realFetch = globalThis.fetch;
  const sent = [];
  process.chdir(settingsDir(FAKE_TOKEN));
  try {
    globalThis.fetch = async (url, options) => {
      sent.push({ url, options });
      return { status: 200, ok: true, text: async () => '{"portalId":52311591,"accountType":"SANDBOX"}' };
    };
    assert.deepEqual(await W.liveIo().hubspot("GET", "/account-info/v3/details"), { portalId: 52311591, accountType: "SANDBOX" });
    assert.equal(sent.length, 1);
    assert.equal(sent[0].url, "https://api.hubapi.com/account-info/v3/details");
    assert.equal(sent[0].options.headers.Authorization, `Bearer ${FAKE_TOKEN}`, "normal token path unchanged");
    // undici's invalid-header and network errors can carry the header value in the message or cause.
    globalThis.fetch = async () => {
      throw new TypeError(`Headers.append: "Bearer ${FAKE_TOKEN}" is an invalid header value.`, { cause: { header: `Bearer ${FAKE_TOKEN}` } });
    };
    await assert.rejects(W.liveIo().hubspot("GET", `/crm/v3/objects/0-3/${CASE_ID}?properties=dealstage`), (e) => {
      assert.equal(e.message, `GET /crm/v3/objects/0-3/${CASE_ID} got no answer (network, proxy or token format).`);
      assert.equal(e.cause, undefined, "the fetch error's cause is not passed on");
      assert.deepEqual(leaked(FAKE_TOKEN, `${e.message}${e.stack}`), []);
      return true;
    });
  } finally {
    process.chdir(cwd);
    globalThis.fetch = realFetch;
  }
});
