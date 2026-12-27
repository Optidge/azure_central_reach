// Offline checks of scripts/sandbox/settle.mjs (run rules of 2026-12-15): the settle loop on a fake clock, the push
// pause, the step record and the paste-ready KQL. No network. Picked up by `npm test`.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import * as S from "./settle.mjs";

const MIN = 60000;
// A fake clock: sleep advances it; each read sees the minute it was made at.
function fakeClock() {
  let now = 0;
  return { now: () => now, sleep: async (ms) => { now += ms; } };
}

test("[settle] rule 1 constants: 5 min first wait, 5 min rechecks, 20 min cap, in one place; reads at 5, 10, 15, 20 min", () => {
  assert.equal(S.SETTLE_FIRST_WAIT_MS, 5 * MIN);
  assert.equal(S.SETTLE_RECHECK_MS, 5 * MIN);
  assert.equal(S.SETTLE_MAX_MS, 20 * MIN);
  assert.equal(S.settleReadCount(), 4);
  assert.equal(S.settleReadCount({ firstWaitMs: 0, recheckMs: 0, maxMs: 0 }), 1, "no move: one read, no loop");
});

test("[settle] settles at the first read, at a recheck, or not at all (FAIL time = 20 min); a stop ends the loop at once", async () => {
  const run = async (settledAtMinute, stopAtMinute) => {
    const clock = fakeClock();
    const readAt = [];
    const r = await S.settleLoop({ sleep: clock.sleep, read: async () => {
      const m = clock.now() / MIN;
      readAt.push(m);
      return { settled: settledAtMinute !== null && m >= settledAtMinute, stop: stopAtMinute !== null && m >= stopAtMinute, problems: ["x"] };
    } });
    return { r, readAt };
  };
  const first = await run(5, null);
  assert.deepEqual(first.readAt, [5]);
  assert.equal(first.r.settled, true);
  assert.equal(first.r.settleMinutes, 5);
  const later = await run(15, null);
  assert.deepEqual(later.readAt, [5, 10, 15]);
  assert.equal(later.r.settleMinutes, 15);
  assert.equal(later.r.reads, 3);
  const never = await run(null, null);
  assert.deepEqual(never.readAt, [5, 10, 15, 20], "no read after the 20-minute cap");
  assert.equal(never.r.settled, false);
  assert.equal(never.r.settleMinutes, null);
  assert.equal(never.r.waitedMinutes, 20);
  const stopped = await run(null, 10);
  assert.deepEqual(stopped.readAt, [5, 10]);
  assert.equal(stopped.r.settled, false);
  assert.equal(stopped.r.stop, true);
});

test("[settle] the push pause waits what is left of the 5 minutes after the write", () => {
  assert.equal(S.pauseRemainingMs(1000, 1000), 5 * MIN);
  assert.equal(S.pauseRemainingMs(0, 3 * MIN), 2 * MIN, "a 3-minute run-seen check used part of it");
  assert.equal(S.pauseRemainingMs(0, 9 * MIN), 0);
});

test("[settle] rule 2: record-timeline KQL filled with the record ID, edit time and a fixed window; the template file is unchanged", () => {
  const startUtc = "2026-12-15T15:00:00.000Z";
  const endUtc = "2026-12-15T15:10:30.000Z";
  const kql = S.recordTimelineKql({ recordId: "123456", startUtc, endUtc, title: "test step" });
  assert.match(kql, /^\/\/ test step\n\/\/ Paste into Application Insights > Logs of Function App centralreachserverless \(resource group centralreachintegration, App Insights appId df1c0c8f-12fe-41b7-a022-e3e5f1989f2e\)/);
  assert.match(kql, /^let recordId = "123456";$/m);
  assert.match(kql, /^let editTime = datetime\(2026-12-15T15:00:00.000Z\);$/m);
  assert.match(kql, /^let windowStart = datetime\(2026-12-15T15:00:00.000Z\) - 5m;\nlet windowEnd = datetime\(2026-12-15T15:10:30.000Z\) \+ 15m;$/m);
  assert.equal((kql.match(/timestamp between \(windowStart \.\. windowEnd\)/g) ?? []).length, 3, "calls, host rows and exceptions");
  assert.doesNotMatch(kql, /ago\(since\)|REPLACE_WITH/);
  const template = readFileSync(new URL("./kql/record-timeline.kql", import.meta.url), "utf8");
  assert.match(template, /REPLACE_WITH_HUBSPOT_RECORD_ID/);
  // Every KQL template windows the same way (e2e-runs.kql for e2e-check.sh).
  const runs = S.windowKql(readFileSync(new URL("./kql/e2e-runs.kql", import.meta.url), "utf8"), { startUtc, endUtc });
  assert.doesNotMatch(runs, /ago\(since\)/);
  assert.match(runs, /^let windowStart = /m);
});

test("[settle] the step record carries the ledger fields; saveStepOutput writes the KQL file and appends one JSON line", () => {
  const dir = mkdtempSync(join(tmpdir(), "settle-test-"));
  const rec = S.stepRecord({ script: "e2e-push", run: "E7-STAGE", step: "X07b-3b", stageUpdate: "dealstage", hubspotIds: ["11", null], crIds: [22],
    startUtc: "2026-12-15T15:00:00.000Z", endUtc: "2026-12-15T15:05:01.000Z", settleMinutes: 5, waitedMinutes: 5, reads: 1, verdict: "PAUSED" });
  assert.deepEqual(rec.hubspotIds, ["11"]);
  assert.deepEqual(rec.crIds, ["22"]);
  const saved = S.saveStepOutput(dir, rec, "// kql");
  assert.equal(saved.kqlFile, join(dir, S.STEP_KQL_DIR, "E7-STAGE-X07b-3b-11-20261215T150000Z.kql"));
  assert.ok(existsSync(saved.kqlFile));
  const lines = readFileSync(join(dir, S.STEP_LEDGER_FILE), "utf8").trim().split("\n");
  assert.equal(lines.length, 1);
  assert.deepEqual(JSON.parse(lines[0]), saved);
  S.saveStepOutput(dir, { ...rec, step: "next" }, null);
  assert.equal(readFileSync(join(dir, S.STEP_LEDGER_FILE), "utf8").trim().split("\n").length, 2, "a record with no KQL is still logged");
});

test("[settle] push schedule: the rest of the 5 minutes, then rechecks up to 20 minutes after the write", () => {
  assert.deepEqual(S.pushSettleSchedule(0, 0), { firstWaitMs: 5 * MIN, recheckMs: 5 * MIN, maxMs: 20 * MIN });
  const afterRunSeen = S.pushSettleSchedule(0, 3 * MIN); // a 3-minute run-seen check used part of the first wait
  assert.deepEqual(afterRunSeen, { firstWaitMs: 2 * MIN, recheckMs: 5 * MIN, maxMs: 17 * MIN });
  assert.equal(S.settleReadCount(afterRunSeen), 4, "reads at 5, 10, 15, 20 min after the write");
  const late = S.pushSettleSchedule(0, 7 * MIN);
  assert.equal(late.firstWaitMs, 0);
  assert.equal(late.maxMs, 13 * MIN, "the cap stays 20 min after the write");
});

test("[settle] push read (rule 1): Case labels against the mapper, the run seen, the Inactive signal; read-only rows and excluded stages not judged", async () => {
  const P = await import("./e2e-plan.mjs");
  const stage = String(P.STAGES.ongoing);
  const want = S.expectedLabels(stage, "Warm", "Staffed 97153");
  const deal = { dealstage: stage, case_status: "Warm", staffing_status: "Staffed 97153", last_sync_at: String(10 * MIN) };
  const base = { object: "deal", props: deal, writeMs: 9 * MIN, expectRun: true };
  assert.deepEqual(S.pushSettleProblems({ ...base, cr: { crId: "1", labels: [...want, 999999] } }), [], "a label outside the judged group is not judged");
  assert.match(S.pushSettleProblems({ ...base, cr: { crId: "1", labels: want.slice(1) } }).join(), /labels: missing \[/);
  assert.match(S.pushSettleProblems({ ...base, writeMs: 11 * MIN, cr: { crId: "1", labels: want } }).join(), /no integration run since the write/);
  assert.match(S.pushSettleProblems({ ...base, cr: null }).join(), /no CentralReach record/);
  assert.deepEqual(S.pushSettleProblems({ ...base, expectRun: false, cr: null }), [], "no webhook path, not linked: nothing to settle");
  assert.deepEqual(S.pushSettleProblems({ ...base, judge: false, cr: { crId: "1", labels: [] } }), [], "an error / nothing-sent row is read, not judged");
  assert.deepEqual(S.pushSettleProblems({ ...base, props: { ...deal, dealstage: P.EXCLUDED_CASE_STAGES[0] }, cr: { crId: "1", labels: [] } }), [], "an excluded stage is skipped");
  assert.deepEqual(S.pushSettleProblems({ ...base, props: { ...deal, case_status: "" }, cr: { crId: "1", labels: [] } }), [], "blank case_status: labels unmanaged");
  const bt = { object: "bt", writeMs: 9 * MIN, expectRun: true, props: { inactive: "Inactive", last_sync_at: new Date(10 * MIN).toISOString() } };
  assert.match(S.pushSettleProblems({ ...bt, cr: { crId: "2", isActive: true } }).join(), /HubSpot inactive = Inactive, CentralReach isActive true/);
  assert.deepEqual(S.pushSettleProblems({ ...bt, cr: { crId: "2", isActive: false } }), []);
  assert.deepEqual(S.pushSettleProblems({ ...bt, props: { ...bt.props, inactive: "" }, cr: { crId: "2", isActive: false } }), [], "a placeholder may stay Inactive");
});

test("[settle] every push stage update is read in HubSpot AND CentralReach, with the settle loop, before the next edit", () => {
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  const body = src.slice(src.indexOf("  const settle = async (e, result) => {"), src.indexOf("const outcome = await runPushEdits("));
  assert.match(body, /settleLoop\(\{ read: readAll, sleep, settle: schedule \}\)/);
  assert.match(body, /CR\.crGet\(`\/contacts\/\$\{kind\}\/byExternalSystemId/);
  assert.match(body, /CR\.freshLabels\(crId\)/);
  assert.match(body, /pushSettleProblems\(/);
  assert.doesNotMatch(body, /hs\("(PATCH|POST|PUT|DELETE)"/, "reads only");
});

test("[settle][12/16] a step-ledger line carries a note only when given (--settle-only resume)", () => {
  const base = { script: "e2e-push", run: "E3-ENTER-HM part 1", step: "Q8-4b", stageUpdate: "Entered", startUtc: "a", endUtc: "b", verdict: "SETTLED" };
  assert.ok(!("note" in S.stepRecord(base)));
  assert.equal(S.stepRecord({ ...base, note: "settle-only" }).note, "settle-only");
});

test("[settle][12/19] a label read-back right after a write is re-read until it holds or 150 s have passed (bounded)", async () => {
  assert.equal(S.CR_LABEL_READ_LAG_MS, 150 * 1000);
  assert.equal(S.labelReadBackMaxReads(), 4, "reads at 0, 60, 120 and 150 s after the write");
  const clock = (start) => { let t = start; return { now: () => t, sleep: async (ms) => { t += ms; } }; };
  // Never holds: judged only at 150 s after the write, after 4 reads.
  let c = clock(1000);
  let reads = [];
  const never = await S.readBackUntil({ writeMs: 1000, ...c, ok: () => false, read: async () => { reads.push(c.now() - 1000); return [1]; } });
  assert.deepEqual(reads, [0, 60000, 120000, 150000]);
  assert.equal(never.ok, false);
  assert.equal(never.waitedMs, 150000);
  // Holds at the second read: no more reads.
  c = clock(0);
  let n = 0;
  const late = await S.readBackUntil({ writeMs: 0, ...c, ok: (v) => v.includes(7), read: async () => (++n >= 2 ? [7] : []) });
  assert.deepEqual([late.ok, late.reads, late.waitedMs], [true, 2, 60000]);
  // A read made 150 s or more after the write is judged at once.
  c = clock(200000);
  const old = await S.readBackUntil({ writeMs: 0, ...c, ok: () => false, read: async () => [] });
  assert.equal(old.reads, 1);
  // A clock that never moves still stops (the read cap).
  const stuck = await S.readBackUntil({ writeMs: 0, now: () => 0, sleep: async () => {}, ok: () => false, read: async () => [] });
  assert.equal(stuck.reads, S.labelReadBackMaxReads());
  // --fz2 uses it for its label read-back (the W4 FAIL: a read seconds after the POST).
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  const fz2 = src.slice(src.indexOf("async function fz2("), src.indexOf("// ============================ Main"));
  assert.match(fz2, /readBackUntil\(\{ writeMs: postMs, sleep, ok: holds,/);
  assert.ok(fz2.indexOf("readBackUntil(") > fz2.indexOf('crCall("POST"'), "re-read after the POST");
});

test("[settle][12/19] only 'no integration run' left = NO HUBSPOT SETTLE SIGNAL (a noop writes no status), not FAIL; anything else stays NOT_SETTLED", () => {
  assert.equal(S.settleOutcome([]), "SETTLED");
  const noRun = `HM CR-400-B hs:69136877098: ${S.NO_RUN_PROBLEM} (last_sync_at 2026-12-17T02:14:49.667Z)`;
  assert.equal(S.settleOutcome([noRun]), "NO_HUBSPOT_SIGNAL");
  assert.equal(S.settleOutcome([noRun, "HM X hs:1: labels: missing [1], extra []"]), "NOT_SETTLED");
  assert.equal(S.settleOutcome(["HM X hs:1: no CentralReach record holds the HubSpot ID", noRun]), "NOT_SETTLED");
  assert.equal(S.noHubspotSignalText("step-kql/a.kql"), "NO HUBSPOT SETTLE SIGNAL: confirm noop in App Insights (KQL file step-kql/a.kql)");
  // pushSettleProblems words the missing run with the shared text.
  assert.equal(S.settleOutcome(S.pushSettleProblems({ object: "bt", props: { last_sync_at: "1000" }, writeMs: 60000, expectRun: true, cr: { crId: "2", isActive: false } })), "NO_HUBSPOT_SIGNAL");
  // The push prints it (with the KQL file) instead of the FAIL line, and makes no Azure call.
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  const body = src.slice(src.indexOf("  const settle = async (e, result) => {"), src.indexOf("const outcome = await runPushEdits("));
  assert.match(body, /if \(outcome === "NOT_SETTLED"\) line\("FAIL"/);
  assert.match(body, /noHubspotSignalText\(saved\.kqlFile\)/);
  assert.doesNotMatch(body, /\baz\b|spawn|execSync/);
});
