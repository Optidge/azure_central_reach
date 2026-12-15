// Stage walk (QP 3.1; stage-walk plan section 2, chat 10 2026-12-11): walks ONE sandbox test Case through a
// planned segment of Case stages and, after each step, judges the labels CentralReach holds against the
// labels the real mapper (buildClientMetadata) requires for the Case's read-back dealstage, case_status and
// staffing_status. Three segments (WALK_PLANS), each step with its route:
//   case          (A) the walk Case WALK-C, Intake Complete -> Ongoing (10 steps; step 1 is the create stage);
//   after-ongoing (B) WALK-C after Ongoing: B1-B6, then B7-B10 (API in, read, API back to Ongoing, read);
//   restaffing    (R) the staffed CO-W Case, from First Three Days through R1-R4 and back.
// API = a PATCH of dealstage; WORKFLOW = a PATCH of the step's trigger properties, after which a sandbox workflow
// moves the stage (the script polls until it lands, about 10 minutes at most: a timeout is FAIL).
// Run rules 2026-12-15 (settle.mjs; run sheet "Run rules (2026-12-15)"): after each move the script waits 5 minutes,
// reads HubSpot and CentralReach, and while a judged value has not settled reads again every 5 minutes, up to 20 minutes
// (a WORKFLOW step's clock starts when the workflow has moved the Case). Not settled at 20 minutes = FAIL with the time.
// Each step prints a STEP line (UTC start / end, Case and CentralReach IDs, settle minutes, verdict) and writes a
// paste-ready record-timeline KQL file for Zeke (no az call); both go to sandbox-rounds (settle.mjs STEP_LEDGER_FILE).
// Judged: Active Client, In-Active Client, the 15-ID stage group and the staffing labels (the four sent and the
// two retired, remove-only). State and Home labels follow their own sources and are not judged. case_status is
// judged against workflow 1925703301 (Cold on Paused / Disqualified / Discharged / Closed Lost / Lost in the
// Shuffle, else Warm: P.caseStatusByStage) and staffing_status against the plan; a dealstage other than the step's
// (a hijack, plan 2.4) is a FAIL that stops the walk.
//
// SANDBOX ONLY, AND CENTRALREACH IS READ ONLY.
// - HubSpot: the token's portal must be sandbox 52311591 (production 50317927 refused) before any other call.
//   The writes are PATCHes of the one Case given with --case, and only after a GET shows it is a planned test
//   record of this run (create-test-records.mjs targetRefusals) and the segment's preconditions hold (the
//   hijack guards H1-H9: a failed one stops with no write, NOT RUN). Each PATCH holds exactly dealstage (an API
//   step, to a plan stage or the segment-R start) or exactly the step's trigger / set-up properties (a WORKFLOW
//   step or the R4 set-up). case_status and staffing_status are never written. The same-day rule
//   (writeDayProblem) and that script's write door apply to every write. Reads: the one Case and the property
//   definitions of the plan's trigger properties (to pick "any option" values).
// - CentralReach is production: every call goes through check-cr-record.mjs (guardedFetch: GET only; its one
//   POST is the token request). The client is found by External System ID = the Case ID and must carry the
//   "Azure Test" marker before its labels are read.
// - HUBSPOT_PRIVATE_APP_TOKEN and the CR_* settings are read from local.settings.json only in --live, never printed.
// Dry run by default: prints the plan with the routes and the expected labels; no network call, no settings read.
// --live --walk <segment> walks it. Segments A and B are never moved back (Intake Complete re-arms H1-H4 and
// 1925715582 / 1925725488 enrol once per record): on an error the Case stays where it is. Segment R ends back on
// its start and its set-up date is cleared; on an error the start is restored (also past midnight New York: the
// restore skips the same-day rule only). Ctrl-C does not restore: put dealstage back by hand.
//
// Usage (repo root; NODE_USE_ENV_PROXY=1 when the sandbox needs the proxy):
//   node scripts/sandbox/stage-walk.mjs [--walk case|after-ongoing|restaffing] [--case <HubSpot Case ID>] [--dry-run]
//   node scripts/sandbox/stage-walk.mjs --walk <segment> --case <HubSpot Case ID> --live
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  CENTRAL_REACH_CLIENT_LABELS as CL, CENTRAL_REACH_CLIENT_STAGE_LABELS as SL,
  CENTRAL_REACH_CLIENT_STAFFING_LABELS as STAFFING, CENTRAL_REACH_REMOVE_ONLY_LABEL_IDS
} from "../../src/constants/centralReach.mjs";
import * as P from "./e2e-plan.mjs";
import * as CR from "./check-cr-record.mjs";
import { ROUNDS_DIR, allowedPushIds, targetRefusals, writeDayProblem, writeDoorProblems } from "./create-test-records.mjs";
import { SETTLE, FUNCTION_APP, settleLoop, stepRecord, recordTimelineKql, saveStepOutput, STAFFING_LABEL_IDS, JUDGED_LABEL_IDS, judgedLabels as judged,
  expectedLabels } from "./settle.mjs";

// A WORKFLOW step: poll the Case until the workflow moved it (QP 3.1 item 11: about 10 minutes, then FAIL).
export const MOVE_TIMEOUT_SECONDS = 600;
export const POLL_SECONDS = 30;
// The judged labels and the mapper's expectation live in settle.mjs (shared with the push's settle read).
export { STAFFING_LABEL_IDS, JUDGED_LABEL_IDS, expectedLabels };
const CASE_TYPE = P.TYPES.deal;
// Never written by the walk (QP 3.1 item 9): workflows own them.
export const NEVER_WRITTEN = Object.freeze(["case_status", "staffing_status"]);
const OUTGOING_NAMES = Object.freeze(["outgoing_btrbt_1_name", "outgoing_btrbt_2_name", "outgoing_supervising_bcba_name"]);
// The Case properties each read asks for (QP 3.1 item 6): the judged values and every precondition field.
export const CASE_PROPERTIES = Object.freeze(["dealname", "dealstage", "case_status", "staffing_status", P.RECORD_GATE, "createdate", "hs_createdate",
  "case_fail", "case_startfail_status_bt2", "supervising_bcba_name", "current_primary_bt", "current_primary_bt_2", "btrbt_countparent",
  "confirmed_start_date", "confirmed_start_date_2", "confirmed_reassessment_start_date", "initial_auth_tracks", ...OUTGOING_NAMES, ...P.WALK_C_BLANKS]);
const LABEL_NAMES = Object.fromEntries([...Object.entries({ ...CL, ...SL }), ...Object.entries(STAFFING).map(([name, id]) => [name.replace(/\s+/g, "_").toUpperCase(), id])]
  .map(([name, id]) => [id, name]));
for (const id of CENTRAL_REACH_REMOVE_ONLY_LABEL_IDS) LABEL_NAMES[id] ??= "RETIRED_STAFFING";

const named = (ids) => ids.map((id) => `${id} ${LABEL_NAMES[id] ?? "?"}`).join(", ");
const sameIds = (a, b) => a.length === b.length && a.every((id, i) => id === b[i]);
const blank = (v) => String(v ?? "").trim() === "";

// ---- The plan (QP 3.1 item 4; stage-walk plan 2.1-2.3) ----
// A step: { n, stageKey (P.STAGES key), route "API" | "WORKFLOW", workflowKey (P.STAGE_MOVE_WORKFLOWS key), props (the
// trigger properties; "$any" = an option / a date picked from the property definition at run time), setup (written
// before the move, R4), cleanup (written after the segment's move back, R4), expectStaffing (the staffing_status
// Stage Detail writes there), note, row }. case_status is expected from P.caseStatusByStage (workflow 1925703301).
const api = (n, stageKey, expectStaffing, row, extra = {}) => ({ n, stageKey, route: "API", expectStaffing, row, ...extra });
const wf = (n, stageKey, props, expectStaffing, row, extra = {}) => ({ n, stageKey, route: "WORKFLOW", workflowKey: stageKey, props, expectStaffing, row, ...extra });
const STAFFED = "Staffed 97153";
const X97153 = "X 97153";
const back = (n) => api(n, "ongoing", STAFFED, "back on Ongoing (Active Client + Ongoing + Staffed 97153)", { back: true });
export const WALK_PLANS = Object.freeze({
  case: Object.freeze({ segment: "A", start: "intakeComplete", label: "the walk Case WALK-C, Intake Complete to Ongoing", steps: Object.freeze([
    api("A1", "intakeComplete", "Pending 97151 Services", "WALK-C create (QO), ST-EIGHT, CL3, CL4-P97151", { note: "the create stage: read only; case_status Warm is the create value (QO)" }),
    api("A2", "initialAssessment", "97151 Services", "ST-01, CL4"),
    api("A3", "pendingIaAuth", "97151 Services", "ST-02, CL4"),
    wf("A4", "iaInProcess", { initial_assessment_bcba_assigned_date: "$any" }, "97151 Services", "ST-03, CL4"),
    api("A5", "pendingOngoingAuth", "97151 Services", "ST-05, CL4"),
    wf("A6", "iaComplete", { ia_signed_by_parentguardian: "Yes" }, "Starting 97153 Services", "ST-04, CL4 (retired value: no staffing label)",
      { note: "the workflow enrols once per record and notifies the owner user" }),
    wf("A7", "serviceReady", { crentered_ongoing_auth: "Yes" }, "Pending 97153 Services", "ST-06, CL4 (retired value)", { note: "route A; the supplier is filled at create" }),
    api("A8", "srWithStartDate", "Starting 97153 Services", "ST-EIGHT, CL4 (retired value)", { note: "case_fail blank and confirmed_start_date not set (H8)" }),
    wf("A9", "firstThreeDays", { case_fail: "Success BT/RBT1" }, STAFFED, "ST-09, CL4", { note: "the workflow moves the Case about 1 minute after the write" }),
    wf("A10", "ongoing", { n1st_day_check_in: "$any", n2nd_day_check_in: "$any", day_3_check_in: "$any", btrbt_3_days_session_note_tracker: "$any" }, STAFFED,
      "ST-08, CL4", { note: "btrbt_countparent 1 and current_primary_bt_2 blank, else the workflow goes to Ongoing-2nd BT Needed" })
  ]) }),
  "after-ongoing": Object.freeze({ segment: "B", start: "ongoing", label: "the walk Case WALK-C after Ongoing", steps: Object.freeze([
    api("B1", "ongoing2ndBt", STAFFED, "ST-10, CL4"),
    api("B2", "restaffingBcbaNeeded", STAFFED, "ST-11, CL4 (stable on a bare Case)"),
    wf("B3", "reassessment", { confirmed_reassessment_start_date: "$any" }, X97153, "ST-12, CL4 (underlying stage on a bare Case: X 97153)"),
    api("B4", "restaffingPausedNoBt", X97153, "ST-07, CL4 (stable on a bare Case)"),
    api("B5", "restaffingBcbaBt", X97153, "ST-EIGHT (stable: no BCBA or BT name)"),
    api("B6", "restaffingNewBcbaSr", STAFFED, "ST-EIGHT"),
    api("B7", "paused", "", "SW-B7, U-16, CL4 (no staffing label, QAA a)"), back("B7 back"),
    api("B8", "discharged", "", "SW-B8, DIS-COLD, CL4 (no staffing label)"), back("B8 back"),
    api("B9", "disqualified", "", "SW-B9, ST-DISQ, CL4 (no staffing label)"), back("B9 back"),
    api("B10", "closedLost", "", "SW-B10, ST-CLOSEDLOST, CL4 (no staffing label)"), back("B10 back")
  ]) }),
  restaffing: Object.freeze({ segment: "R", start: "firstThreeDays", label: "the staffed CO-W Case, Restaffing stages", steps: Object.freeze([
    api("R1", "restaffingBtReplaced", STAFFED, "SW-R1, ST-EIGHT"),
    api("R2", "restaffingSr", X97153, "SW-R2, ST-EIGHT"),
    api("R3", "restaffingF3d", STAFFED, "SW-R3, ST-EIGHT"),
    // FLAG 1 / ledger SW-R4 (Zeke QAB b): the date is set first so the restaffing flow (H5) does not move the Case on; the
    // Zapier flow may fire on it (accepted: test records only). Which record holds the stage is NOT PROVEN live.
    api("R4", "restaffingSrStart", X97153, "SW-R4, ST-EIGHT", { setup: { confirmed_start_date: "$any" }, cleanup: { confirmed_start_date: "" },
      note: "confirmed_start_date set first (H5); the Zapier flow may fire (Zeke QAB b: test records only); the date is cleared after the move back" }),
    api("R back", "firstThreeDays", STAFFED, "back on First Three Days", { back: true })
  ]) })
});
export const WALK_NAMES = Object.freeze(Object.keys(WALK_PLANS));
export const stageIdOf = (stageKey) => String(P.STAGES[stageKey]);
export const expectedCaseStatusOf = (step) => P.caseStatusByStage(stageIdOf(step.stageKey));
// The stages an API PATCH may name (QP 3.1 item 10): every API stage of the plan and the segment-R start.
export const ALLOWED_API_STAGES = Object.freeze([...new Set([...Object.values(WALK_PLANS).flatMap((w) => w.steps.filter((s) => s.route === "API").map((s) => stageIdOf(s.stageKey))),
  stageIdOf(WALK_PLANS.restaffing.start)])]);
// The trigger and set-up properties a step may write (QP 3.1 item 9).
export const stepWriteNames = (step) => (step.route === "WORKFLOW" ? Object.keys(step.props) : ["dealstage"]);
export const TRIGGER_PROPERTIES = Object.freeze([...new Set(Object.values(WALK_PLANS).flatMap((w) => w.steps.flatMap((s) => [
  ...(s.route === "WORKFLOW" ? Object.keys(s.props) : []), ...Object.keys(s.setup ?? {})])))]);

// ---- Guards (pure) ----
export function portalProblem(account) {
  const id = String(account?.portalId ?? "");
  if (id === P.PRODUCTION_PORTAL) return `portal ${id} is HubSpot PRODUCTION: never touched`;
  if (id !== P.SANDBOX_PORTAL || account?.accountType !== "SANDBOX") return `portal ${id || "?"} (${account?.accountType ?? "?"}) is not sandbox ${P.SANDBOX_PORTAL}`;
  return null;
}

// The segment's preconditions (QP 3.1 item 8; plan 2.1-2.4, hijack guards H1-H9): [] = the walk may start.
export function segmentPreconditionProblems(walk, props) {
  const p = props ?? {};
  const plan = WALK_PLANS[walk];
  const out = [];
  const mustBlank = (names, why) => { for (const n of names) if (!blank(p[n])) out.push(`${n} is filled (${why}): must be blank`); };
  if (String(p.dealstage ?? "") !== stageIdOf(plan.start)) out.push(`dealstage is ${p.dealstage || "blank"}: segment ${plan.segment} starts on ${plan.start} ${stageIdOf(plan.start)}`);
  if (walk === "case") {
    mustBlank(P.WALK_C_BLANKS, "hijack guard H1-H4 / H8");
    mustBlank(["supervising_bcba_name", "current_primary_bt"], "a bare walk Case: no staff associations");
    if (!["", "1"].includes(String(p.btrbt_countparent ?? "").trim())) out.push(`btrbt_countparent is ${p.btrbt_countparent}: blank or 1 (step A10)`);
    if (String(p.initial_auth_tracks ?? "").trim() !== "Prior Authorization Required") out.push("initial_auth_tracks is not Prior Authorization Required (step A6)");
  } else if (walk === "after-ongoing") {
    mustBlank(["supervising_bcba_name", "current_primary_bt", "current_primary_bt_2", ...OUTGOING_NAMES], "a bare walk Case (H5, H7, H9)");
    mustBlank(["confirmed_reassessment_start_date", "confirmed_start_date"], "H10 fires only at B3; H5");
  } else {
    for (const n of ["supervising_bcba_name", "current_primary_bt"]) if (blank(p[n])) out.push(`${n} is blank: segment R needs a staffed Case (H6)`);
    mustBlank(["current_primary_bt_2", ...OUTGOING_NAMES, "case_fail", "case_startfail_status_bt2", "confirmed_start_date", "confirmed_start_date_2"], "H5, H8, H9");
    if (String(p.btrbt_countparent ?? "").trim() !== "1") out.push(`btrbt_countparent is ${p.btrbt_countparent || "blank"}: must be 1 (H7)`);
  }
  return out;
}

// Why the Case may not be walked ([] = it may): the other sandbox scripts' planned-test-record check, the
// blank case_status refusal (rule 6: nothing to judge) and the segment's preconditions.
export function caseRefusals(caseId, record, { allowedIds, started, walk }) {
  const p = record?.properties ?? {};
  return [
    !allowedIds.has(String(caseId)) && `Case ${caseId} is not in this run's set or hand-made files (fresh test records only)`,
    ...targetRefusals("deal", p, { created: p.hs_createdate ?? p.createdate ?? record?.createdAt, started, recordGate: "true" }),
    blank(p.case_status) && "case_status is blank: the main and stage labels are not managed (caseStageLabels.mjs rule 6), so there is nothing to judge",
    ...(walk ? segmentPreconditionProblems(walk, p).map((x) => `precondition (NOT RUN): ${x}`) : [])
  ].filter(Boolean);
}

// The HubSpot door: why a request is refused (null = allowed). s: { caseId, portalConfirmed, caseVerified,
// allowedStages, write: { names } (the property names the current step's definition writes: stepWriteNames, or its
// set-up / clean-up; never taken from the body), dayProblem, restoring }.
export function hubspotRequestProblem(method, path, body, s) {
  if (path === "/account-info/v3/details") return method === "GET" ? null : "account-info is read only";
  if (!s.portalConfirmed) return "the sandbox portal is not confirmed yet";
  const casePath = `/crm/v3/objects/${CASE_TYPE}/${s.caseId}`;
  if (method === "GET") {
    if (path.split("?")[0] === casePath) return null;
    const def = path.match(new RegExp(`^/crm/v3/properties/${CASE_TYPE}/([a-z0-9_]+)$`));
    return def && TRIGGER_PROPERTIES.includes(def[1]) ? null : "only the one Case and the plan's trigger property definitions are read";
  }
  if (method !== "PATCH" || path !== casePath) return "the only write is a PATCH of the one Case";
  if (!s.caseVerified) return "the Case is not verified as a planned test record";
  const names = Object.keys(body?.properties ?? {}).sort();
  const never = names.filter((n) => NEVER_WRITTEN.includes(n));
  if (never.length) return `${never.join(", ")} is never written (workflows own it)`;
  const foreign = names.filter((n) => n !== "dealstage" && !TRIGGER_PROPERTIES.includes(n));
  if (foreign.length) return `${foreign.join(", ")} is not dealstage or a plan trigger / set-up property`;
  const want = [...(s.write?.names ?? [])].sort();
  if (!want.length || names.join() !== want.join()) return `this step writes exactly [${want.join(", ")}], not [${names.join(", ")}]`;
  if (names.includes("dealstage")) {
    if (names.length !== 1) return "dealstage is written alone";
    if (!s.allowedStages.has(String(body.properties.dealstage))) return `stage ${body.properties.dealstage} is not a plan API stage or the segment-R start`;
  }
  const door = writeDoorProblems(method, path, body);
  if (door.length) return door.join("; ");
  return s.restoring ? null : s.dayProblem() ?? null;
}

// The value of a "$any" trigger property from its definition: the first option (an enumeration), today (a date),
// now (a datetime), else a marked text.
export function anyValueOf(def, now = new Date()) {
  if (def?.type === "enumeration") {
    const option = (def.options ?? []).find((o) => !o.hidden && !blank(o.value));
    if (!option) throw new Error(`property ${def.name} has no visible option`);
    return option.value;
  }
  if (def?.type === "date") return now.toISOString().slice(0, 10);
  if (def?.type === "datetime") return now.toISOString();
  if (def?.type === "number") return "1";
  if (def?.type === "bool") return "true";
  if (!def) throw new Error("property definition not found");
  return `${P.TEST_MARKER} walk`;
}

// ---- Live I/O (only built for --live) ----
// A bearer token is RFC 6750 b64token characters only (a HubSpot private app token is
// "pat-<region>-<hex and hyphens>"). Anything else (CR, LF, NUL, a space, a tab, a trailing newline)
// is refused before fetch, whose invalid-header error would quote the whole "Bearer <token>" value.
const TOKEN_FORMAT = /^[A-Za-z0-9\-._~+/]+=*$/;
// Why the token may not be used (null = it may). The message names the variable only, never the value.
export function hubspotTokenProblem(token) {
  if (token === undefined || token === null || token === "") return "HUBSPOT_PRIVATE_APP_TOKEN is not in local.settings.json";
  if (typeof token !== "string" || !TOKEN_FORMAT.test(token)) {
    return "HUBSPOT_PRIVATE_APP_TOKEN in local.settings.json has a character outside a bearer token " +
      "(a line break, NUL, space or other): fix the value; it is not printed.";
  }
  return null;
}
let hubspotToken = null;
function loadHubspotToken() {
  let settings;
  try {
    settings = JSON.parse(readFileSync(resolve("local.settings.json"), "utf8"));
  } catch {
    // The parser's own message can quote the file, so it is not passed on.
    throw new Error("local.settings.json could not be read as JSON (run from the repo root).");
  }
  const token = settings?.Values?.HUBSPOT_PRIVATE_APP_TOKEN;
  const problem = hubspotTokenProblem(token);
  if (problem) throw new Error(problem);
  return token;
}
async function hubspotFetch(method, path, body) {
  hubspotToken ??= loadHubspotToken();
  let res;
  try {
    res = await fetch(`https://api.hubapi.com${path}`, {
      method,
      headers: { Authorization: `Bearer ${hubspotToken}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined
    });
  } catch {
    // Rebuilt with no cause: a fetch error (an invalid header value, a network or proxy error) can
    // quote the request headers, so neither its message nor its cause is passed on.
    throw new Error(`${method} ${path.split("?")[0]} got no answer (network, proxy or token format).`);
  }
  if (res.status === 404 && method === "GET") return null;
  if (!res.ok) throw new Error(`${method} ${path.split("?")[0]} -> HTTP ${res.status}`);
  const text = await res.text();
  return text ? JSON.parse(text) : {};
}
const readRunStart = () => {
  try {
    return JSON.parse(readFileSync(resolve(ROUNDS_DIR, "e2e-run.json"), "utf8"))?.startedAt ?? null;
  } catch {
    return null;
  }
};
export function liveIo() {
  return {
    hubspot: hubspotFetch,
    crOpen: CR.openSession,
    crGet: CR.crGet,
    crLabels: CR.freshLabels,
    sleep: (ms) => new Promise((r) => setTimeout(r, ms)),
    saveStep: (record, kqlText) => saveStepOutput(ROUNDS_DIR, record, kqlText),
    allowedIds: allowedPushIds,
    runStarted: readRunStart,
    dayProblem: () => writeDayProblem()
  };
}

// ---- The walk ----
const settleText = (settle) => `${settle.firstWaitMs / 60000} min, then every ${settle.recheckMs / 60000} min up to ${settle.maxMs / 60000} min`;
export async function liveWalk({ caseId, walk, settle = SETTLE, timeoutSeconds = MOVE_TIMEOUT_SECONDS, pollSeconds = POLL_SECONDS, io, log = console.log }) {
  const plan = WALK_PLANS[walk];
  if (!plan) throw new Error(`Unknown walk ${walk}: ${WALK_NAMES.join(", ")}.`);
  const restorable = walk === "restaffing"; // QP 3.1 item 16: the restore applies to segment R only
  // moved: a PATCH went out and the segment-R start is not confirmed back. restoring: the final restore.
  const s = { caseId: String(caseId), portalConfirmed: false, caseVerified: false, allowedStages: new Set(ALLOWED_API_STAGES), dayProblem: io.dayProblem,
    write: { names: [] }, moved: false, restoring: false, setupWritten: null };
  const counts = { pass: 0, fail: 0, hubspotCalls: 0, patches: 0, crGets: 0 };
  const hs = (method, path, body) => {
    const problem = hubspotRequestProblem(method, path, body, s);
    if (problem) throw new Error(`Refused ${method} ${path.split("?")[0]}: ${problem}`);
    counts.hubspotCalls += 1;
    // A PATCH that errors may still have been applied, so from here the Case counts as moved.
    if (method === "PATCH") { counts.patches += 1; s.moved = true; }
    return io.hubspot(method, path, body);
  };
  // names: the property names the step's definition writes (the door compares the body with them).
  const patch = (names, properties) => {
    s.write = { names };
    return hs("PATCH", `/crm/v3/objects/${CASE_TYPE}/${s.caseId}`, { properties });
  };
  const crRead = (read) => { counts.crGets += 1; return read(); };
  const readCase = () => hs("GET", `/crm/v3/objects/${CASE_TYPE}/${s.caseId}?properties=${CASE_PROPERTIES.join(",")}`);
  const defs = new Map();
  const resolveProps = async (props) => {
    const out = {};
    for (const [name, value] of Object.entries(props)) {
      if (value !== "$any") { out[name] = value; continue; }
      if (!defs.has(name)) defs.set(name, await hs("GET", `/crm/v3/properties/${CASE_TYPE}/${name}`));
      out[name] = anyValueOf(defs.get(name));
    }
    return out;
  };
  const summary = (code) => log(`\nSUMMARY stage-walk ${walk} ${s.caseId}: PASS ${counts.pass}, FAIL ${counts.fail}; HubSpot calls ${counts.hubspotCalls} ` +
    `(PATCHes ${counts.patches}); CentralReach GET calls ${counts.crGets} (the token request is a POST to CR_TOKEN_URL, not counted); exit ${code}`);

  const portal = portalProblem(await hs("GET", "/account-info/v3/details"));
  if (portal) throw new Error(`Stopped: ${portal}. Nothing was written.`);
  s.portalConfirmed = true;
  const first = await readCase();
  if (!first) throw new Error(`Case ${s.caseId} not found in sandbox ${P.SANDBOX_PORTAL}.`);
  const refusals = caseRefusals(s.caseId, first, { allowedIds: io.allowedIds(), started: io.runStarted(), walk });
  if (refusals.length) throw new Error(`Case ${s.caseId} refused: ${refusals.join("; ")}. Nothing was written.`);
  const startStage = String(first.properties.dealstage);
  s.caseVerified = true;
  log(`Sandbox ${P.SANDBOX_PORTAL} confirmed. Case ${s.caseId}: walk ${walk} (segment ${plan.segment}, ${plan.label}), starting stage ${startStage}, ` +
    `case_status ${first.properties.case_status}. Settle reads after a move (run rule 1, 12/15): ${settleText(settle)}; a WORKFLOW move times out after ${timeoutSeconds} s. ` +
    `Ctrl-C does not restore: put dealstage back to ${startStage} by hand${restorable ? "" : " only if the plan says so (segments A and B are not moved back)"}.`);

  await io.crOpen();
  const lookup = await crRead(() => io.crGet(`/contacts/client/byExternalSystemId?ExternalSystemId=${encodeURIComponent(s.caseId)}`, "/contacts/client/byExternalSystemId"));
  const crId = /^\d+$/.test(String(lookup?.contact?.contactId ?? "")) ? String(lookup.contact.contactId) : null;
  if (!crId) throw new Error(`No CentralReach client holds External System ID ${s.caseId}. Nothing was written.`);
  if (P.NEVER_TOUCH_CR_IDS.includes(crId)) throw new Error(`CentralReach ${crId} is a test record from before today: never touched.`);
  const contact = await crRead(() => io.crGet(`/contacts/client/${crId}`, "/contacts/client/{id}"));
  const root = contact?.contact && typeof contact.contact === "object" ? contact : { contact };
  if (!String(CR.findField(root, "LastName")?.value ?? "").includes(P.TEST_MARKER)) {
    throw new Error(`CentralReach client ${crId} has no "${P.TEST_MARKER}" marker: not a confirmed test record. Nothing was written.`);
  }

  // QP 3.1 items 13-14: FAIL only on a value that differs from the plan; a different dealstage is a hijack: FAIL + stop.
  // One read of HubSpot and CentralReach: settled = no problem; a hijack stops the settle loop at once.
  const readStep = async (step) => {
    const stageId = stageIdOf(step.stageKey);
    const props = (await readCase())?.properties ?? {};
    const status = String(props.case_status ?? "").trim();
    const staffing = String(props.staffing_status ?? "").trim();
    const held = CR.readLabelIds(await crRead(() => io.crLabels(crId)));
    const want = expectedLabels(stageId, status, staffing);
    const got = held ? judged(held) : null;
    const hijack = String(props.dealstage ?? "") !== stageId && `HubSpot dealstage is ${props.dealstage ?? "blank"}, not ${stageId} (a workflow moved it: hijack)`;
    const problems = [
      hijack,
      status !== expectedCaseStatusOf(step) && `case_status is ${status || "blank"}, expected ${expectedCaseStatusOf(step)} (the stage rule of the case_status workflow)`,
      staffing !== step.expectStaffing && `staffing_status is ${staffing || "blank"}, expected ${step.expectStaffing || "blank"}`,
      !got && "CentralReach label answer not readable",
      got && !sameIds(want, got) && `missing [${want.filter((id) => !got.includes(id)).join(", ")}], extra [${got.filter((id) => !want.includes(id)).join(", ")}]`
    ].filter(Boolean);
    return { settled: !problems.length, stop: Boolean(hijack), hijack, problems,
      text: `${step.n} stage ${stageId} (${step.stageKey}, ${step.route}), case_status ${status || "blank"}, staffing_status ${staffing || "blank"}: ` +
        `expected [${named(want)}]; CentralReach [${got ? named(got) : "-"}]` };
  };
  // Run rule 1 (12/15): after a move, the settle loop (5 min, then every 5 min up to 20 min); a step with no move is read
  // once. Run rule 2: the STEP line and the paste-ready KQL file for Zeke.
  const judge = async (step, { moved, startUtc }) => {
    const r = await settleLoop({ read: () => readStep(step), sleep: io.sleep, settle: moved ? settle : { firstWaitMs: 0, recheckMs: 0, maxMs: 0 },
      onRead: ({ result, waitedMinutes, last }) => {
        if (!last) log(`  NOT SETTLED ${step.n} at ${waitedMinutes} min: ${result.problems.join("; ")}; reading again in ${settle.recheckMs / 60000} min`);
      } });
    const problems = [...r.problems, ...(moved && !r.settled && !r.stop ? [`not settled at ${r.waitedMinutes} min (run rule 1 cap)`] : [])];
    const verdict = problems.length ? "FAIL" : "PASS";
    counts[verdict === "FAIL" ? "fail" : "pass"] += 1;
    const when = !moved ? "no move: read once" : r.settled ? `settled in ${r.settleMinutes} min` : `not settled at ${r.waitedMinutes} min`;
    log(`${verdict} ${r.text}${problems.length ? `; ${problems.join("; ")}` : ""} [${when}] (${step.row})`);
    const endUtc = new Date().toISOString();
    const how = step.route === "API" ? "dealstage" : `WORKFLOW ${P.STAGE_MOVE_WORKFLOWS[step.workflowKey]} via ${Object.keys(step.props).join(", ")}`;
    const rec = io.saveStep(stepRecord({ script: "stage-walk", run: walk, step: step.n,
      stageUpdate: moved ? `${how} -> ${stageIdOf(step.stageKey)} ${step.stageKey}` : `none (already on ${stageIdOf(step.stageKey)})`,
      hubspotIds: [s.caseId], crIds: [crId], startUtc, endUtc, settled: r.settled, settleMinutes: r.settleMinutes, waitedMinutes: r.waitedMinutes,
      reads: r.reads, verdict, problems }),
    recordTimelineKql({ recordId: s.caseId, startUtc, endUtc, title: `stage-walk ${walk} ${step.n}: Case ${s.caseId}, CentralReach ${crId}` }));
    log(`STEP ${JSON.stringify(rec)}`);
    log(`  KQL for Application Insights (${FUNCTION_APP}): ${rec.kqlFile}`);
    if (r.hijack) throw new Error(`Stopped: ${r.hijack}.`);
  };
  // QP 3.1 item 11: PATCH, then poll until the Case is on the target (a WORKFLOW move); the settle wait is in judge.
  const applyStep = async (step) => {
    const target = stageIdOf(step.stageKey);
    if (step.setup) { await patch(Object.keys(step.setup), await resolveProps(step.setup)); s.setupWritten = step.cleanup ?? null; }
    await patch(stepWriteNames(step), step.route === "API" ? { dealstage: target } : await resolveProps(step.props));
    let waited = 0;
    let stage = step.route === "API" ? target : String((await readCase())?.properties?.dealstage ?? "");
    while (stage !== target) {
      if (waited >= timeoutSeconds) {
        counts.fail += 1;
        log(`FAIL ${step.n} stage ${target} (${step.stageKey}, WORKFLOW ${P.STAGE_MOVE_WORKFLOWS[step.workflowKey]}): the Case is still on ${stage || "blank"} after ${waited} s (the workflow did not move it)`);
        throw new Error(`Stopped: ${step.n} did not move to ${target} within ${timeoutSeconds} s.`);
      }
      await io.sleep(pollSeconds * 1000);
      waited += pollSeconds;
      stage = String((await readCase())?.properties?.dealstage ?? "");
    }
  };

  let current = startStage;
  let completed = false;
  try {
    for (const step of plan.steps) {
      const target = stageIdOf(step.stageKey);
      const startUtc = new Date().toISOString();
      const moved = !(current === target && step.route === "API" && !step.setup);
      if (!moved) log(`  ${step.n}. already on ${target}: no move, read only`);
      else {
        await applyStep(step);
        current = target;
      }
      await judge(step, { moved, startUtc });
    }
    if (restorable && s.setupWritten) { await patch(Object.keys(s.setupWritten), s.setupWritten); s.setupWritten = null; }
    if (restorable && current === startStage) s.moved = false;
    completed = true;
  } finally {
    if (restorable && s.moved) {
      // Segment R: put the Case back on its start whenever a PATCH went out and the start is not confirmed back
      // (also when the first PATCH errored after HubSpot applied it), then clear the R4 set-up date.
      s.restoring = true;
      try {
        await patch(["dealstage"], { dealstage: startStage });
        if (s.setupWritten) await patch(Object.keys(s.setupWritten), s.setupWritten);
        log(`RESTORE Case ${s.caseId} moved back to its starting stage ${startStage} after an error (labels not read).`);
      } catch (e) {
        counts.fail += 1;
        log(`FAIL RESTORE Case ${s.caseId}: put dealstage back to ${startStage} by hand${s.setupWritten ? " and clear confirmed_start_date" : ""} (${e.message}).`);
      }
    } else if (!completed && s.moved) {
      log(`NOT RESTORED Case ${s.caseId}: segment ${plan.segment} is never moved back (the start re-arms H1-H4; the IA flows enrol once); it stays on ${current}.`);
    }
    const code = counts.fail || !completed ? 1 : 0;
    summary(code);
    process.exitCode = code;
  }
  return counts;
}

// The dry run: every segment (or the one given), each step with its route, trigger properties and expected labels.
export function dryRun({ caseId, walk }, log = console.log) {
  const walks = walk ? [walk] : WALK_NAMES;
  log(`DRY RUN: no network call, no settings read. Case ${caseId ?? "(give --case with --live)"}; settle reads after a move (run rule 1, 12/15): ${settleText(SETTLE)}; ` +
    `a WORKFLOW move is polled every ${POLL_SECONDS} s for up to ${MOVE_TIMEOUT_SECONDS} s.`);
  log("Judged: Active Client, In-Active Client, the 15-ID stage group and the staffing labels. Expected labels from buildClientMetadata " +
    "with the expected case_status (the stage rule of the case_status workflow) and staffing_status:");
  let steps = 0;
  let patchesMax = 0;
  for (const w of walks) {
    const plan = WALK_PLANS[w];
    log(`--walk ${w} (segment ${plan.segment}, ${plan.label}), start ${plan.start} ${stageIdOf(plan.start)}:`);
    for (const step of plan.steps) {
      const stageId = stageIdOf(step.stageKey);
      const how = step.route === "API" ? "API dealstage" : `WORKFLOW ${P.STAGE_MOVE_WORKFLOWS[step.workflowKey]} via ${Object.keys(step.props).join(", ")}`;
      log(`  ${step.n}. ${stageId} (${step.stageKey}) ${how}${step.setup ? ` (set-up ${Object.keys(step.setup).join(", ")})` : ""}: case_status ` +
        `${expectedCaseStatusOf(step)}, staffing_status ${step.expectStaffing || "blank"}: [${named(expectedLabels(stageId, expectedCaseStatusOf(step), step.expectStaffing))}] (${step.row})`);
      steps += 1;
      patchesMax += 1 + (step.setup ? 2 : 0);
    }
  }
  log(`--live would make, for ${walks.length === 1 ? `--walk ${walks[0]}` : "the three walks"}: up to ${patchesMax} PATCHes, one judged read per step (${steps} steps); ` +
    `CentralReach 1 token request and ${steps + 2 * walks.length} GETs (more when a step needs a settle recheck); ` +
    `at least ${(steps * SETTLE.firstWaitMs) / 60000} minutes, at most ${(steps * SETTLE.maxMs) / 60000} minutes plus the WORKFLOW moves.`);
  return { walks, steps };
}

export function parseArgs(args) {
  if (args.includes("--wait")) throw new Error("--wait is removed (run rule 1, 12/15): the settle wait is fixed in settle.mjs (5 min, then every 5 min up to 20 min).");
  const known = new Set(["--case", "--live", "--dry-run", "--walk"]);
  const withValue = ["--case", "--walk"];
  const valueOf = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const unknown = args.filter((a, i) => a.startsWith("--") ? !known.has(a) : !withValue.includes(args[i - 1]));
  if (unknown.length) throw new Error(`Unknown argument(s): ${unknown.join(" ")}`);
  if (args.includes("--live") && args.includes("--dry-run")) throw new Error("Give --live or --dry-run, not both.");
  const caseId = valueOf("--case");
  if (caseId !== undefined && !/^\d+$/.test(caseId)) throw new Error("--case must be digits (a HubSpot Case ID).");
  const walk = valueOf("--walk");
  if (walk !== undefined && !WALK_PLANS[walk]) throw new Error(`--walk is one of ${WALK_NAMES.join(", ")}.`);
  const live = args.includes("--live");
  if (live && !caseId) throw new Error("--live needs --case <HubSpot Case ID>.");
  if (live && !walk) throw new Error(`--live needs --walk ${WALK_NAMES.join("|")}.`);
  return { caseId, live, walk };
}

export async function main(args = process.argv.slice(2), { io, log = console.log } = {}) {
  const a = parseArgs(args);
  if (!a.live) return dryRun(a, log);
  return liveWalk({ caseId: a.caseId, walk: a.walk, io: io ?? liveIo(), log });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((e) => {
    console.error(`Stopped: ${e.message}`);
    process.exitCode = 1;
  });
}
