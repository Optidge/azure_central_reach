// Run rules of 2026-12-15 (Zeke), shared by the sandbox scripts that move a stage (stage-walk.mjs, create-test-records.mjs
// --e2e-push) and by e2e-check.sh. Run sheet section "Run rules (2026-12-15)".
//
// RULE 1, the settle wait. Zeke: "pause after each stage update so the workflows can trigger properly and we give the
// labels time to update." After each stage update (Case pipeline stage, employee stage, Send to Credentialing / Onboarding,
// Inactive, any status move that triggers a HubSpot workflow or the integration): wait SETTLE_FIRST_WAIT_MS, read HubSpot
// and CentralReach; while an expected field or label has not settled, wait SETTLE_RECHECK_MS and read again, up to
// SETTLE_MAX_MS in all. The settle time is recorded in minutes. Not settled at SETTLE_MAX_MS = FAIL with the time noted.
// One stage update at a time: never a second stage move on a record before the read.
//
// RULE 2, the Azure logs. Zeke reads Application Insights himself (no az from the run). Each step records its UTC start
// and end, the HubSpot and CentralReach IDs, and a ready-to-paste KQL file (record-timeline.kql filled with the record ID
// and the step's time window) for Logs on the Function App below.
import { readFileSync, mkdirSync, writeFileSync, appendFileSync } from "node:fs";
import { join } from "node:path";
import { CASE_STAGE_LABEL_GROUP_IDS } from "../../src/mappings/client/caseStageLabels.mjs";
import { buildClientMetadata } from "../../src/mappings/client/buildClientMetadata.mjs";
import {
  CENTRAL_REACH_CLIENT_LABELS as CL, CENTRAL_REACH_CLIENT_STAFFING_LABELS as STAFFING, CENTRAL_REACH_REMOVE_ONLY_LABEL_IDS
} from "../../src/constants/centralReach.mjs";
import { EXCLUDED_CASE_STAGES } from "./e2e-plan.mjs";

export const SETTLE_FIRST_WAIT_MS = 5 * 60 * 1000;
export const SETTLE_RECHECK_MS = 5 * 60 * 1000;
export const SETTLE_MAX_MS = 20 * 60 * 1000;
export const SETTLE = Object.freeze({ firstWaitMs: SETTLE_FIRST_WAIT_MS, recheckMs: SETTLE_RECHECK_MS, maxMs: SETTLE_MAX_MS });

export const FUNCTION_APP = "centralreachserverless";
export const RESOURCE_GROUP = "centralreachintegration";
export const APP_INSIGHTS_APP_ID = "df1c0c8f-12fe-41b7-a022-e3e5f1989f2e";
// The KQL window around a step: from a little before its start (the write) to well after its end (a late webhook or a
// poller run still shows; the webhook path proof allows 15 minutes).
export const KQL_WINDOW_BEFORE_MIN = 5;
export const KQL_WINDOW_AFTER_MIN = 15;
// Under the scripts' run folder (ROUNDS_DIR): one JSON line per step, and the step KQL files.
export const STEP_LEDGER_FILE = "e2e-step-ledger.jsonl";
export const STEP_KQL_DIR = "step-kql";

const minutes = (ms) => Math.round(ms / 60000);

// The read schedule: the first read after firstWaitMs, then one every recheckMs while it fits in maxMs (5, 10, 15, 20 min).
export function settleReadCount({ firstWaitMs, recheckMs, maxMs } = SETTLE) {
  if (!(recheckMs > 0) || maxMs <= firstWaitMs) return 1;
  return 1 + Math.floor((maxMs - firstWaitMs) / recheckMs);
}

// The wait-then-recheck loop (Rule 1), with no API call of its own. read() returns { settled, stop?, ...anything };
// stop ends the loop at once (a hijack: waiting does not undo it). sleep(ms) is injected (a fake clock in the tests).
// Returns the last read with settled, settleMinutes (the minute of the settling read, else null), waitedMinutes, reads.
export async function settleLoop({ read, sleep, settle = SETTLE, onRead = () => {} }) {
  const maxReads = settleReadCount(settle);
  let waitedMs = 0;
  let result = null;
  for (let reads = 1; reads <= maxReads; reads += 1) {
    const waitMs = reads === 1 ? settle.firstWaitMs : settle.recheckMs;
    await sleep(waitMs);
    waitedMs += waitMs;
    result = await read();
    const last = Boolean(result?.settled || result?.stop || reads === maxReads);
    onRead({ result, reads, waitedMinutes: minutes(waitedMs), last });
    if (last) {
      const settled = Boolean(result?.settled);
      return { ...result, settled, settleMinutes: settled ? minutes(waitedMs) : null, waitedMinutes: minutes(waitedMs), reads };
    }
  }
  throw new Error("settleLoop: no read was made");
}

// A push pause: what is left of the first wait after a write made at writeMs (a run-seen check may have used some of it).
export const pauseRemainingMs = (writeMs, nowMs, firstWaitMs = SETTLE_FIRST_WAIT_MS) => Math.max(0, writeMs + firstWaitMs - nowMs);
// The push's settle schedule for a write made at writeMs: the rest of the first wait, then rechecks, up to SETTLE_MAX_MS
// after the write (reads at 5, 10, 15, 20 min after it when the read starts right after the write).
export function pushSettleSchedule(writeMs, nowMs, settle = SETTLE) {
  const firstWaitMs = pauseRemainingMs(writeMs, nowMs, settle.firstWaitMs);
  const elapsedAtFirstRead = nowMs + firstWaitMs - writeMs;
  return { firstWaitMs, recheckMs: settle.recheckMs, maxMs: firstWaitMs + Math.max(0, settle.maxMs - elapsedAtFirstRead) };
}

// The CentralReach client labels a settle read judges (stage-walk.mjs and the push): Active Client, In-Active Client,
// the 15-ID stage group and the staffing labels (the four sent and the two retired, remove-only). State and Home
// labels follow their own sources and are not judged.
export const STAFFING_LABEL_IDS = Object.freeze([...Object.values(STAFFING), ...CENTRAL_REACH_REMOVE_ONLY_LABEL_IDS]);
export const JUDGED_LABEL_IDS = Object.freeze([CL.ACTIVE_CLIENT, CL.IN_ACTIVE_CLIENT, ...CASE_STAGE_LABEL_GROUP_IDS, ...STAFFING_LABEL_IDS]);
export const judgedLabels = (ids) => [...new Set(ids)].filter((id) => JUDGED_LABEL_IDS.includes(id)).sort((a, b) => a - b);
// The judged labels the real mapper requires for a Case on `stageId` with `caseStatus` and `staffingStatus`.
export function expectedLabels(stageId, caseStatus, staffingStatus = "") {
  const { requiredLabelIds } = buildClientMetadata({ deal: { properties: { dealstage: stageId, case_status: caseStatus, staffing_status: staffingStatus } } });
  return judgedLabels(requiredLabelIds);
}

// 12/19 (W4, FZ-2 E4.1): a CentralReach label read lags a label write by about 2 minutes (BL-CLIENT and BL-ALL printed FAIL
// on a read seconds after the POST; the re-read at about 9 minutes held the labels). A label read-back right after a
// write is re-read every CR_LABEL_READ_POLL_MS until it holds what was written or CR_LABEL_READ_LAG_MS have passed since
// the write; only then is it judged (bounded: at most labelReadBackMaxReads() reads).
export const CR_LABEL_READ_LAG_MS = 150 * 1000;
export const CR_LABEL_READ_POLL_MS = 60 * 1000;
export const labelReadBackMaxReads = (lagMs = CR_LABEL_READ_LAG_MS, pollMs = CR_LABEL_READ_POLL_MS) => 1 + Math.ceil(lagMs / pollMs);
// read() returns the read value; ok(value) says it holds what was written; writeMs is the write time; now and sleep are
// injected (a fake clock in the tests). Returns { value, ok, reads, waitedMs } (waitedMs: from the write to the last read).
export async function readBackUntil({ read, ok, writeMs, now = Date.now, sleep, lagMs = CR_LABEL_READ_LAG_MS, pollMs = CR_LABEL_READ_POLL_MS }) {
  const maxReads = labelReadBackMaxReads(lagMs, pollMs);
  for (let reads = 1; ; reads += 1) {
    const value = await read();
    const held = Boolean(ok(value));
    const left = writeMs + lagMs - now();
    if (held || left <= 0 || reads >= maxReads) return { value, ok: held, reads, waitedMs: Math.max(0, now() - writeMs) };
    await sleep(Math.min(pollMs, left));
  }
}

// last_sync_at as HubSpot returns it (epoch ms digits or an ISO date) -> ms, else NaN.
export const syncAtMs = (raw) => { const s = String(raw ?? "").trim(); return /^\d+$/.test(s) ? Number(s) : Date.parse(s); };

// 12/19 (R-HIRE part 3): a noop integration run (nothing to send) writes no last_sync_at and no last_sync_status, so the
// only HubSpot sign of a run is missing. When that is the ONLY problem left at the cap, the outcome is "no HubSpot settle
// signal" (Zeke confirms the noop in App Insights with the step's KQL file), not "not settled"; the step goes on to its
// check. Any other problem (labels, isActive, no CentralReach record) stays NOT_SETTLED (FAIL). No Azure call here.
export const NO_RUN_PROBLEM = "no integration run since the write";
export function settleOutcome(problems = []) {
  if (!problems.length) return "SETTLED";
  return problems.every((p) => String(p).includes(NO_RUN_PROBLEM)) ? "NO_HUBSPOT_SIGNAL" : "NOT_SETTLED";
}
export const noHubspotSignalText = (kqlFile) => `NO HUBSPOT SETTLE SIGNAL: confirm noop in App Insights (KQL file ${kqlFile ?? "none written"})`;

// Rule 1 in a push (pure): what has not settled on one record, read from HubSpot and CentralReach after a stage update
// ([] = settled). Only what holds for every push edit is judged; the full row verdicts stay with e2e-check.sh.
//   object "deal" | "bcba" | "bt"; props: the HubSpot read; writeMs: the write time; expectRun: the edit's path sends a
//   webhook (P.updatePath webhook / createFlow); judge: false for a row that sends nothing or expects an error (read only).
//   cr: null = no CentralReach record holds the HubSpot ID; else { labels: ids | null (unreadable), isActive: raw value }.
export function pushSettleProblems({ object, props = {}, writeMs, expectRun, judge = true, cr }) {
  if (!judge) return [];
  const stage = String(props.dealstage ?? "");
  // An excluded Case stage is skipped by the integration (C-5, CU-5), and a blank case_status leaves the labels unmanaged.
  if (object === "deal" && EXCLUDED_CASE_STAGES.includes(stage)) return [];
  const out = [];
  const syncAt = syncAtMs(props.last_sync_at);
  if (expectRun && !(syncAt >= writeMs - 5000)) out.push(`${NO_RUN_PROBLEM} (last_sync_at ${props.last_sync_at || "blank"})`);
  if (cr === null) {
    if (expectRun) out.push("no CentralReach record holds the HubSpot ID");
    return out;
  }
  if (object === "deal" && String(props.case_status ?? "").trim()) {
    const want = expectedLabels(stage, String(props.case_status).trim(), String(props.staffing_status ?? "").trim());
    const got = cr.labels ? judgedLabels(cr.labels) : null;
    if (!got) out.push("CentralReach label answer not readable");
    else if (want.join() !== got.join()) {
      out.push(`labels: missing [${want.filter((id) => !got.includes(id)).join(", ")}], extra [${got.filter((id) => !want.includes(id)).join(", ")}]`);
    }
  }
  // The Inactive signal (src/constants/hubspot.mjs EMPLOYEE_INACTIVE_SIGNAL): a linked employee HubSpot holds Inactive is
  // isActive false in CentralReach. Not judged the other way (a placeholder stays Inactive until its start date).
  if (object !== "deal" && String(props.inactive ?? "").trim() === "Inactive" && String(cr.isActive ?? "").toLowerCase() !== "false") {
    out.push(`HubSpot inactive = Inactive, CentralReach isActive ${cr.isActive ?? "not read"}`);
  }
  return out;
}

// One ledger record per step (Rule 2). The field names are the ledger columns.
export function stepRecord({ script, run, step, stageUpdate, hubspotIds = [], crIds = [], startUtc, endUtc, settled = null, settleMinutes = null,
  waitedMinutes = null, reads = null, verdict, problems = [], kqlFile = null, note = null }) {
  return { script, run, step, stageUpdate, hubspotIds: hubspotIds.filter(Boolean).map(String), crIds: crIds.filter(Boolean).map(String),
    startUtc, endUtc, settled, settleMinutes, waitedMinutes, reads, verdict, problems, kqlFile, ...(note ? { note } : {}) }; // note: 12/16 --settle-only
}

// A KQL template made paste-ready for one time window: every `timestamp > ago(since)` becomes a fixed window, so the
// query gives the same rows whenever it is run (the Logs time picker shows "Set in query").
export function windowKql(text, { startUtc, endUtc, beforeMin = KQL_WINDOW_BEFORE_MIN, afterMin = KQL_WINDOW_AFTER_MIN }) {
  const lets = `let windowStart = datetime(${startUtc}) - ${beforeMin}m;\nlet windowEnd = datetime(${endUtc}) + ${afterMin}m;`;
  return text
    .replace(/^let since = .*$/m, (m) => `${m}\n${lets}`)
    .replaceAll("timestamp > ago(since)", "timestamp between (windowStart .. windowEnd)");
}

// record-timeline.kql filled for one step: the record ID, the edit time (minutesAfterEdit) and the step's window.
export function fillRecordTimelineKql(template, { recordId, startUtc, endUtc, title }) {
  const head = [`// ${title}`, `// Paste into Application Insights > Logs of Function App ${FUNCTION_APP} (resource group ${RESOURCE_GROUP}, ` +
    `App Insights appId ${APP_INSIGHTS_APP_ID}). Window: ${startUtc} - ${KQL_WINDOW_BEFORE_MIN} min to ${endUtc} + ${KQL_WINDOW_AFTER_MIN} min (UTC).`];
  const body = template
    .replace(/^let recordId = .*$/m, `let recordId = "${recordId}";`)
    .replace(/^let editTime = .*$/m, `let editTime = datetime(${startUtc});`);
  return `${head.join("\n")}\n${windowKql(body, { startUtc, endUtc })}`;
}
let timelineTemplate = null;
export function recordTimelineKql(opts) {
  timelineTemplate ??= readFileSync(new URL("./kql/record-timeline.kql", import.meta.url), "utf8");
  return fillRecordTimelineKql(timelineTemplate, opts);
}

// A file-name-safe stamp of a UTC time: 2026-12-15T15:04:05.123Z -> 20261215T150405Z.
export const utcStamp = (iso) => String(iso).replace(/\.\d+Z$/, "Z").replace(/[-:]/g, "");
const safe = (s) => String(s).replace(/[^A-Za-z0-9._-]+/g, "_");
// Writes the step's KQL file (when given) and appends the record to the ledger; returns the record with kqlFile.
export function saveStepOutput(dir, record, kqlText) {
  let kqlFile = record.kqlFile;
  if (kqlText) {
    mkdirSync(join(dir, STEP_KQL_DIR), { recursive: true });
    kqlFile = join(dir, STEP_KQL_DIR, `${safe(record.run)}-${safe(record.step)}-${safe(record.hubspotIds[0] ?? "none")}-${utcStamp(record.startUtc)}.kql`);
    writeFileSync(kqlFile, kqlText);
  }
  const saved = { ...record, kqlFile };
  mkdirSync(dir, { recursive: true });
  appendFileSync(join(dir, STEP_LEDGER_FILE), `${JSON.stringify(saved)}\n`);
  return saved;
}
