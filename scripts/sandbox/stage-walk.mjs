// Stage walk (c121de9 label rules): moves ONE sandbox test Case through every Case stage of the label
// table (src/mappings/client/caseStageLabels.mjs CASE_STAGE_LABELS: the stages with a row on the
// workbook's Client dashboard labels sheet) and, after each move, prints the labels the real mapper
// (buildClientMetadata) expects for the Case's case_status beside the labels CentralReach holds,
// with PASS / FAIL per stage. Judged: Active Client, In-Active Client and the 15-ID stage group;
// state, Home and staffing labels follow their own sources and are not judged.
//
// SANDBOX ONLY, AND CENTRALREACH IS READ ONLY.
// - HubSpot: the token's portal must be sandbox 52311591 (production 50317927 refused) before any
//   other call. The one write is a PATCH of `dealstage` on the one Case given with --case, to a
//   walk stage or its starting stage, and only after a GET shows it is a planned test record of
//   this run: its ID in this run's set or hand-made files, the "Azure Test" marker, created on or
//   after the run start and sandbox_test_field true (create-test-records.mjs targetRefusals), and
//   the same-day rule passes (writeDayProblem). Every write also passes that script's write door.
// - CentralReach is production: every call goes through check-cr-record.mjs (guardedFetch: GET
//   only; its one POST is the token request). The client is found by External System ID = the
//   Case ID and must carry the "Azure Test" marker before its labels are read.
// - HUBSPOT_PRIVATE_APP_TOKEN and the CR_* settings are read from local.settings.json only in
//   --live (the same loaders as the other sandbox scripts), never printed.
// Dry run by default: prints the walk and the expected labels for Warm and Cold; no network call,
// no settings read. --live walks: move, wait (--wait, default 300 s: the run sheet's 5-minute wait
// for a stage move, E7.2b-IA; a CentralReach label read can lag the run's label call by ~150 s),
// read, judge. The starting stage is restored at the end and on error, also past midnight New York
// (the restore skips the same-day rule only). A case_status change mid-walk stops the walk (stop
// rule 15). Ctrl-C does not restore: put dealstage back to the starting stage by hand.
//
// Usage (repo root; NODE_USE_ENV_PROXY=1 when the sandbox needs the proxy):
//   node scripts/sandbox/stage-walk.mjs [--case <HubSpot Case ID>] [--dry-run]
//   node scripts/sandbox/stage-walk.mjs --case <HubSpot Case ID> --live [--wait <seconds>]
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { CASE_STAGE_LABELS, CASE_STAGE_LABEL_GROUP_IDS } from "../../src/mappings/client/caseStageLabels.mjs";
import { buildClientMetadata } from "../../src/mappings/client/buildClientMetadata.mjs";
import { CENTRAL_REACH_CLIENT_LABELS as CL, CENTRAL_REACH_CLIENT_STAGE_LABELS as SL } from "../../src/constants/centralReach.mjs";
import * as P from "./e2e-plan.mjs";
import * as CR from "./check-cr-record.mjs";
import { ROUNDS_DIR, allowedPushIds, targetRefusals, writeDayProblem, writeDoorProblems } from "./create-test-records.mjs";

export const DEFAULT_WAIT_SECONDS = 300;
// The walk: the stages of the mapper's table, in the table's key order.
export const WALK_STAGE_IDS = Object.freeze(Object.keys(CASE_STAGE_LABELS));
export const JUDGED_LABEL_IDS = Object.freeze([CL.ACTIVE_CLIENT, CL.IN_ACTIVE_CLIENT, ...CASE_STAGE_LABEL_GROUP_IDS]);
const CASE_TYPE = P.TYPES.deal;
const CASE_PROPERTIES = ["dealname", "dealstage", "case_status", P.RECORD_GATE, "createdate", "hs_createdate"];
const LABEL_NAMES = Object.fromEntries(Object.entries({ ...CL, ...SL }).map(([name, id]) => [id, name]));

const judged = (ids) => [...new Set(ids)].filter((id) => JUDGED_LABEL_IDS.includes(id)).sort((a, b) => a - b);
const named = (ids) => ids.map((id) => `${id} ${LABEL_NAMES[id] ?? "?"}`).join(", ");
const sameIds = (a, b) => a.length === b.length && a.every((id, i) => id === b[i]);

// The stage's group, for the printed lines only, from the fields CASE_STAGE_LABELS rows hold
// (caseStatus, labelIds, forcesMainLabel): "ia" (sends Active Client IA), "paused" / "discharged"
// (a rule-7 stage, named by its stage label), "active" (any other table row).
export function stageGroupOf(stageId) {
  const row = CASE_STAGE_LABELS[stageId];
  if (!row) return "no table row";
  if (row.labelIds.includes(SL.ACTIVE_CLIENT_IA)) return "ia";
  if (row.forcesMainLabel) return String(LABEL_NAMES[row.labelIds[0]] ?? "forced main label").toLowerCase();
  return "active";
}

// The judged labels the real mapper requires for a Case on `stageId` with `caseStatus`.
export function expectedLabels(stageId, caseStatus) {
  const { requiredLabelIds } = buildClientMetadata({ deal: { properties: { dealstage: stageId, case_status: caseStatus } } });
  return judged(requiredLabelIds);
}

// ---- Guards (pure) ----
export function portalProblem(account) {
  const id = String(account?.portalId ?? "");
  if (id === P.PRODUCTION_PORTAL) return `portal ${id} is HubSpot PRODUCTION: never touched`;
  if (id !== P.SANDBOX_PORTAL || account?.accountType !== "SANDBOX") return `portal ${id || "?"} (${account?.accountType ?? "?"}) is not sandbox ${P.SANDBOX_PORTAL}`;
  return null;
}

// Why the Case may not be walked ([] = it may): the other sandbox scripts' planned-test-record check.
export function caseRefusals(caseId, record, { allowedIds, started }) {
  const p = record?.properties ?? {};
  return [
    !allowedIds.has(String(caseId)) && `Case ${caseId} is not in this run's set or hand-made files (fresh test records only)`,
    ...targetRefusals("deal", p, { created: p.hs_createdate ?? p.createdate ?? record?.createdAt, started, recordGate: "true" })
  ].filter(Boolean);
}

// The HubSpot door: why a request is refused (null = allowed). s: { caseId, portalConfirmed,
// caseVerified, allowedStages, dayProblem, restoring }. The restore to the starting stage skips only
// the same-day rule, so a walk that crosses midnight New York can still put its Case back.
export function hubspotRequestProblem(method, path, body, s) {
  if (path === "/account-info/v3/details") return method === "GET" ? null : "account-info is read only";
  if (!s.portalConfirmed) return "the sandbox portal is not confirmed yet";
  const casePath = `/crm/v3/objects/${CASE_TYPE}/${s.caseId}`;
  if (method === "GET") return path.split("?")[0] === casePath ? null : "only the one Case is read";
  if (method !== "PATCH" || path !== casePath) return "the only write is a PATCH of the one Case";
  if (!s.caseVerified) return "the Case is not verified as a planned test record";
  const names = Object.keys(body?.properties ?? {});
  if (names.length !== 1 || names[0] !== "dealstage") return "the only property written is dealstage";
  if (!s.allowedStages.has(String(body.properties.dealstage))) return `stage ${body.properties.dealstage} is not a walk stage or the starting stage`;
  const door = writeDoorProblems(method, path, body);
  if (door.length) return door.join("; ");
  return s.restoring ? null : s.dayProblem() ?? null;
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
    allowedIds: allowedPushIds,
    runStarted: readRunStart,
    dayProblem: () => writeDayProblem()
  };
}

// ---- The walk ----
export async function liveWalk({ caseId, waitSeconds = DEFAULT_WAIT_SECONDS, io, log = console.log }) {
  // moved: a PATCH went out and the starting stage is not confirmed back. restoring: the final restore.
  const s = { caseId: String(caseId), portalConfirmed: false, caseVerified: false, allowedStages: new Set(WALK_STAGE_IDS), dayProblem: io.dayProblem,
    startStage: null, moved: false, restoring: false };
  const counts = { pass: 0, fail: 0, hubspotCalls: 0, patches: 0, crGets: 0 };
  const hs = (method, path, body) => {
    const problem = hubspotRequestProblem(method, path, body, s);
    if (problem) throw new Error(`Refused ${method} ${path.split("?")[0]}: ${problem}`);
    counts.hubspotCalls += 1;
    // A PATCH that errors may still have been applied, so from here the Case counts as moved.
    if (method === "PATCH") { counts.patches += 1; s.moved = true; }
    return io.hubspot(method, path, body);
  };
  const crRead = (read) => { counts.crGets += 1; return read(); };
  const readCase = () => hs("GET", `/crm/v3/objects/${CASE_TYPE}/${s.caseId}?properties=${CASE_PROPERTIES.join(",")}`);
  const moveTo = async (stageId) => {
    await hs("PATCH", `/crm/v3/objects/${CASE_TYPE}/${s.caseId}`, { properties: { dealstage: stageId } });
    if (stageId === s.startStage) s.moved = false;
  };
  const summary = (code) => log(`\nSUMMARY stage-walk ${s.caseId}: PASS ${counts.pass}, FAIL ${counts.fail}; HubSpot calls ${counts.hubspotCalls} ` +
    `(dealstage PATCHes ${counts.patches}); CentralReach GET calls ${counts.crGets} (the token request is a POST to CR_TOKEN_URL, not counted); exit ${code}`);

  const portal = portalProblem(await hs("GET", "/account-info/v3/details"));
  if (portal) throw new Error(`Stopped: ${portal}. Nothing was written.`);
  s.portalConfirmed = true;
  const first = await readCase();
  if (!first) throw new Error(`Case ${s.caseId} not found in sandbox ${P.SANDBOX_PORTAL}.`);
  const refusals = caseRefusals(s.caseId, first, { allowedIds: io.allowedIds(), started: io.runStarted() });
  if (refusals.length) throw new Error(`Case ${s.caseId} refused: ${refusals.join("; ")}. Nothing was written.`);
  const startStage = String(first.properties?.dealstage ?? "");
  if (!startStage) throw new Error(`Case ${s.caseId} has no dealstage. Nothing was written.`);
  const startStatus = String(first.properties?.case_status ?? "").trim();
  if (!startStatus) {
    throw new Error("case_status is blank: the main and stage labels are not managed (caseStageLabels.mjs rule 6), so there is nothing to judge. Nothing was written.");
  }
  s.startStage = startStage;
  s.allowedStages.add(startStage);
  s.caseVerified = true;
  log(`Sandbox ${P.SANDBOX_PORTAL} confirmed. Case ${s.caseId}: starting stage ${startStage}, case_status ${startStatus}. ` +
    `Wait ${waitSeconds} s between a move and its read. Ctrl-C does not restore: put dealstage back to ${startStage} by hand.`);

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

  const judge = async (tag, stageId) => {
    const props = (await readCase())?.properties ?? {};
    const status = String(props.case_status ?? "").trim();
    const held = CR.readLabelIds(await crRead(() => io.crLabels(crId)));
    const want = expectedLabels(stageId, status);
    const got = held ? judged(held) : null;
    const statusChanged = status && status !== startStatus && `case_status changed from ${startStatus} to ${status} (stop rule 15: a workflow?)`;
    const problems = [
      String(props.dealstage ?? "") !== stageId && `HubSpot dealstage is ${props.dealstage ?? "blank"}, not ${stageId} (stop rule 15: a workflow moved it?)`,
      !status && "case_status is blank now: labels unmanaged",
      statusChanged,
      !got && "CentralReach label answer not readable",
      got && !sameIds(want, got) && `missing [${want.filter((id) => !got.includes(id)).join(", ")}], extra [${got.filter((id) => !want.includes(id)).join(", ")}]`
    ].filter(Boolean);
    counts[problems.length ? "fail" : "pass"] += 1;
    log(`${problems.length ? "FAIL" : "PASS"} ${tag} stage ${stageId} (${stageGroupOf(stageId)}), case_status ${status || "blank"}: ` +
      `expected [${named(want)}]; CentralReach [${got ? named(got) : "-"}]${problems.length ? `; ${problems.join("; ")}` : ""}`);
    if (statusChanged) {
      throw new Error(`Stopped (stop rule 15): ${statusChanged}. The stage is put back; put case_status back to ${startStatus} by hand.`);
    }
  };

  let current = startStage;
  let completed = false;
  try {
    for (const [i, stageId] of WALK_STAGE_IDS.entries()) {
      if (current === stageId) log(`  ${i + 1}. already on ${stageId}: no move, read only`);
      else {
        await moveTo(stageId);
        current = stageId;
        await io.sleep(waitSeconds * 1000);
      }
      await judge(`${i + 1}/${WALK_STAGE_IDS.length}`, stageId);
    }
    if (current !== startStage) {
      await moveTo(startStage);
      current = startStage;
      await io.sleep(waitSeconds * 1000);
      await judge("back", startStage);
    }
    completed = true;
  } finally {
    // Restore whenever a PATCH went out and the start is not confirmed back (also when the first
    // PATCH errored after HubSpot applied it).
    if (s.moved) {
      s.restoring = true;
      try {
        await moveTo(startStage);
        log(`RESTORE Case ${s.caseId} moved back to its starting stage ${startStage} after an error (labels not read).`);
      } catch (e) {
        counts.fail += 1;
        log(`FAIL RESTORE Case ${s.caseId}: put dealstage back to ${startStage} by hand (${e.message}).`);
      }
    }
    const code = counts.fail || !completed ? 1 : 0;
    summary(code);
    process.exitCode = code;
  }
  return counts;
}

export function dryRun({ caseId, waitSeconds }, log = console.log) {
  log(`DRY RUN: no network call, no settings read. Case ${caseId ?? "(give --case with --live)"}; wait ${waitSeconds} s between a move and its read.`);
  log(`Walk: the ${WALK_STAGE_IDS.length} stages of CASE_STAGE_LABELS (table key order), then back to the Case's starting stage (read at --live).`);
  log("Judged: Active Client, In-Active Client and the 15-ID stage group. Expected labels from buildClientMetadata:");
  for (const [i, stageId] of WALK_STAGE_IDS.entries()) {
    log(`  ${i + 1}. ${stageId} (${stageGroupOf(stageId)}): Warm [${named(expectedLabels(stageId, "Warm"))}]; Cold [${named(expectedLabels(stageId, "Cold"))}]`);
  }
  log(`--live would make: HubSpot 1 portal GET, up to ${WALK_STAGE_IDS.length + 2} Case GETs, up to ${WALK_STAGE_IDS.length + 1} dealstage PATCHes; ` +
    `CentralReach 1 token request and up to ${WALK_STAGE_IDS.length + 3} GETs; about ${Math.ceil(((WALK_STAGE_IDS.length + 1) * waitSeconds) / 60)} minutes.`);
  return { stages: WALK_STAGE_IDS.length };
}

export function parseArgs(args) {
  const known = new Set(["--case", "--wait", "--live", "--dry-run"]);
  const valueOf = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
  const unknown = args.filter((a, i) => a.startsWith("--") ? !known.has(a) : !["--case", "--wait"].includes(args[i - 1]));
  if (unknown.length) throw new Error(`Unknown argument(s): ${unknown.join(" ")}`);
  if (args.includes("--live") && args.includes("--dry-run")) throw new Error("Give --live or --dry-run, not both.");
  const caseId = valueOf("--case");
  if (caseId !== undefined && !/^\d+$/.test(caseId)) throw new Error("--case must be digits (a HubSpot Case ID).");
  const wait = valueOf("--wait") ?? String(DEFAULT_WAIT_SECONDS);
  if (!/^\d+$/.test(wait) || Number(wait) > 3600) throw new Error("--wait must be whole seconds, 0 to 3600.");
  const live = args.includes("--live");
  if (live && !caseId) throw new Error("--live needs --case <HubSpot Case ID>.");
  return { caseId, waitSeconds: Number(wait), live };
}

export async function main(args = process.argv.slice(2), { io, log = console.log } = {}) {
  const a = parseArgs(args);
  if (!a.live) return dryRun(a, log);
  return liveWalk({ caseId: a.caseId, waitSeconds: a.waitSeconds, io: io ?? liveIo(), log });
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((e) => {
    console.error(`Stopped: ${e.message}`);
    process.exitCode = 1;
  });
}
