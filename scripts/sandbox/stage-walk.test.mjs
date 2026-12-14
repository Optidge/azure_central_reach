// Offline checks of scripts/sandbox/stage-walk.mjs (c121de9 label rules). No credentials, no network:
// fetch is stubbed to refuse every call (also in the E2 child processes), and the live walk runs on a fake I/O. Picked up by `npm test`.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { CASE_STAGE_LABELS, CASE_STAGE_LABEL_GROUP_IDS } from "../../src/mappings/client/caseStageLabels.mjs";
import { buildClientMetadata } from "../../src/mappings/client/buildClientMetadata.mjs";
import { CENTRAL_REACH_CLIENT_LABELS as CL, CENTRAL_REACH_CLIENT_STAGE_LABELS as SL } from "../../src/constants/centralReach.mjs";

// The sandbox scripts read their run files under E2E_ROUNDS_DIR: point it at an empty folder first.
process.env.E2E_ROUNDS_DIR = mkdtempSync(join(tmpdir(), "stage-walk-test-"));
const W = await import("./stage-walk.mjs");
const CR = await import("./check-cr-record.mjs");
const SRC = readFileSync(new URL("./stage-walk.mjs", import.meta.url), "utf8");

const CASE_ID = "900001";
const START = "1136629064"; // a sandbox stage outside the label table (E7.2b)
const quiet = () => {};

// A fake sandbox + CentralReach. CentralReach answers with exactly the labels the mapper expects
// (plus All Clients and a state label, which are not judged) unless `labelsFor` says otherwise.
// patchFails: { n: "before" | "after" }: the nth PATCH throws before or after HubSpot applies it.
// onPatch(record): a sandbox workflow reacting to the move.
function fakeIo({ account = { portalId: 52311591, accountType: "SANDBOX" }, props = {}, labelsFor, failLabelRead, patchFails = {}, onPatch,
  crLookup = { contact: { contactId: 7001 } }, crContact = { contact: { LastName: "Azure Test R13" } } } = {}) {
  const calls = { hubspot: [], cr: [] };
  const record = { dealname: "Azure Test R13 Case", dealstage: START, case_status: "Cold", sandbox_test_field: "true", hs_createdate: "2026-12-09T15:00:00Z", ...props };
  let labelReads = 0;
  let patchCount = 0;
  const io = {
    hubspot: async (method, path, body) => {
      calls.hubspot.push({ method, path, body });
      if (path === "/account-info/v3/details") return account;
      if (method === "PATCH") {
        patchCount += 1;
        if (patchFails[patchCount] === "before") throw new Error("PATCH refused in the test");
        record.dealstage = body.properties.dealstage;
        onPatch?.(record);
        if (patchFails[patchCount] === "after") throw new Error("PATCH answer lost in the test (applied)");
        return {};
      }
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
      const ids = labelsFor?.(record.dealstage) ?? W.expectedLabels(record.dealstage, record.case_status);
      return { labels: [CL.ALL_CLIENTS, CL.NJ_CLIENT, ...ids].map((labelId) => ({ labelId })) };
    },
    sleep: async () => {},
    allowedIds: () => new Set([CASE_ID]),
    runStarted: () => "2026-12-09T14:00:00Z",
    dayProblem: () => null
  };
  return { io, calls, record };
}
const patches = (calls) => calls.hubspot.filter((c) => c.method === "PATCH");

test("[stage walk] the walk covers exactly the stages of the mapper's table, and the judged group is the main labels + the 15-ID group", () => {
  assert.deepEqual([...W.WALK_STAGE_IDS].sort(), Object.keys(CASE_STAGE_LABELS).sort());
  assert.equal(W.WALK_STAGE_IDS.length, 14);
  assert.equal(new Set(W.WALK_STAGE_IDS).size, 14, "each stage once");
  assert.equal(CASE_STAGE_LABEL_GROUP_IDS.length, 15);
  assert.deepEqual([...W.JUDGED_LABEL_IDS].sort(), [CL.ACTIVE_CLIENT, CL.IN_ACTIVE_CLIENT, ...CASE_STAGE_LABEL_GROUP_IDS].sort());
  assert.match(SRC, /import \{ CASE_STAGE_LABELS, CASE_STAGE_LABEL_GROUP_IDS \} from "\.\.\/\.\.\/src\/mappings\/client\/caseStageLabels\.mjs"/);
  assert.doesNotMatch(SRC.replace(/^\/\/.*$/gm, ""), /\b1\d{6}\b|\b1\d{9}\b/, "no label or stage ID is written out in the helper");
});

test("[stage walk] expected labels come from the real mapper (buildClientMetadata), Warm and Cold, and match the c121de9 rules (C1 a, C2 a, C3 b)", () => {
  for (const stageId of W.WALK_STAGE_IDS) {
    for (const status of ["Warm", "Cold"]) {
      const { requiredLabelIds } = buildClientMetadata({ deal: { properties: { dealstage: stageId, case_status: status } } });
      assert.deepEqual(W.expectedLabels(stageId, status), requiredLabelIds.filter((id) => W.JUDGED_LABEL_IDS.includes(id)).sort((a, b) => a - b), `${stageId} ${status}`);
    }
  }
  const sorted = (ids) => [...ids].sort((a, b) => a - b);
  assert.deepEqual(W.expectedLabels("1213681739", "Cold"), sorted([CL.IN_ACTIVE_CLIENT, SL.ACTIVE_CLIENT_IA, SL.INITIAL_ASSESSMENT]), "IA + Cold: In-Active Client");
  assert.deepEqual(W.expectedLabels("1213681739", "Warm"), sorted([CL.ACTIVE_CLIENT, SL.ACTIVE_CLIENT_IA, SL.INITIAL_ASSESSMENT]), "IA + Warm: Active Client (C1 a)");
  assert.deepEqual(W.expectedLabels("1278121498", "Cold"), sorted([CL.IN_ACTIVE_CLIENT, SL.ONGOING, SL.FIRST_THREE_DAYS]), "active + Cold: In-Active Client (C2 a)");
  assert.deepEqual(W.expectedLabels("1344955718", "Warm"), sorted([SL.PAUSED, CL.IN_ACTIVE_CLIENT]), "Paused + Warm: In-Active Client forced (C3 b)");
  assert.deepEqual(W.expectedLabels("1344955718", "Cold"), sorted([SL.PAUSED, CL.IN_ACTIVE_CLIENT]), "Paused + Cold (C3 b)");
  assert.deepEqual(W.expectedLabels("1315313037", "Warm"), sorted([SL.DISCHARGED, CL.IN_ACTIVE_CLIENT]), "Discharged");
});

test("[stage walk] dry run is the default and makes no network call and reads no settings", async () => {
  const realFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = () => { calls += 1; throw new Error("network refused in the test"); };
  try {
    const out = [];
    const result = await W.main(["--case", CASE_ID], { log: (l) => out.push(l) });
    await W.main(["--dry-run", "--wait", "200"], { log: quiet });
    assert.equal(calls, 0);
    assert.equal(result.stages, 14);
    assert.match(out[0], /^DRY RUN: no network call, no settings read/);
    assert.equal(out.filter((l) => /^ {2}\d+\. \d+ \(/.test(l)).length, 14, "one line per stage, Warm and Cold");
    assert.equal(out.filter((l) => /^ {2}\d+\. \d+ \((ia|active|paused|discharged)\): /.test(l)).length, 14, "each stage line names its group");
  } finally {
    globalThis.fetch = realFetch;
  }
  assert.throws(() => W.parseArgs(["--live"]), /--live needs --case/);
  assert.throws(() => W.parseArgs(["--live", "--dry-run", "--case", "1"]), /not both/);
  assert.throws(() => W.parseArgs(["--case", "12a"]), /digits/);
  assert.throws(() => W.parseArgs(["--wait", "-5"]), /whole seconds/);
  assert.throws(() => W.parseArgs(["--write"]), /Unknown argument/);
  // S5: the run sheet's 5-minute wait for a stage move (E7.2b-IA), not 180 s.
  assert.equal(W.DEFAULT_WAIT_SECONDS, 300);
  assert.deepEqual(W.parseArgs(["--case", "5", "--live"]), { caseId: "5", waitSeconds: 300, live: true });
});

test("[stage walk] refuses a wrong portal (production or any non-sandbox) before any read of the Case or any write", async () => {
  assert.match(W.portalProblem({ portalId: 50317927, accountType: "STANDARD" }), /PRODUCTION/);
  assert.match(W.portalProblem({ portalId: 12345, accountType: "SANDBOX" }), /not sandbox 52311591/);
  assert.match(W.portalProblem({ portalId: 52311591, accountType: "STANDARD" }), /not sandbox/);
  assert.equal(W.portalProblem({ portalId: 52311591, accountType: "SANDBOX" }), null);
  for (const account of [{ portalId: 50317927, accountType: "STANDARD" }, { portalId: 999, accountType: "SANDBOX" }]) {
    const { io, calls } = fakeIo({ account });
    await assert.rejects(W.liveWalk({ caseId: CASE_ID, io, log: quiet }), /Stopped: portal/);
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
    await assert.rejects(W.liveWalk({ caseId: CASE_ID, io: { ...io, ...ioOverride }, log: quiet }), reason);
    assert.equal(patches(calls).length, 0, `no write (${reason})`);
  }
  const { io, calls } = fakeIo();
  await assert.rejects(W.liveWalk({ caseId: CASE_ID, io: { ...io, dayProblem: () => "STOP (same-day rule)" }, log: quiet }), /same-day rule/);
  assert.equal(patches(calls).length, 0);
});

test("[stage walk] the HubSpot door: only the one Case, only dealstage, only walk stages or the start", () => {
  const s = { caseId: CASE_ID, portalConfirmed: true, caseVerified: true, allowedStages: new Set([...W.WALK_STAGE_IDS, START]), dayProblem: () => null };
  const path = `/crm/v3/objects/0-3/${CASE_ID}`;
  assert.equal(W.hubspotRequestProblem("PATCH", path, { properties: { dealstage: W.WALK_STAGE_IDS[0] } }, s), null);
  assert.match(W.hubspotRequestProblem("PATCH", path, { properties: { dealstage: "1", case_status: "Cold" } }, s), /only property written is dealstage/);
  assert.match(W.hubspotRequestProblem("PATCH", path, { properties: { dealstage: "42" } }, s), /not a walk stage/);
  assert.match(W.hubspotRequestProblem("PATCH", "/crm/v3/objects/0-3/1", { properties: { dealstage: START } }, s), /PATCH of the one Case/);
  assert.match(W.hubspotRequestProblem("POST", "/crm/v3/objects/0-3", { properties: {} }, s), /PATCH of the one Case/);
  assert.match(W.hubspotRequestProblem("DELETE", path, null, s), /PATCH of the one Case/);
  assert.match(W.hubspotRequestProblem("GET", "/crm/v3/objects/0-1/5", null, s), /only the one Case is read/);
  assert.match(W.hubspotRequestProblem("GET", path, null, { ...s, portalConfirmed: false }), /not confirmed/);
  assert.match(W.hubspotRequestProblem("PATCH", path, { properties: { dealstage: START } }, { ...s, caseVerified: false }), /not verified/);
});

test("[stage walk] live walk on a fake I/O: every stage moved and judged, the start restored, GET calls counted", async () => {
  const { io, calls, record } = fakeIo();
  const out = [];
  try {
    const counts = await W.liveWalk({ caseId: CASE_ID, waitSeconds: 0, io, log: (l) => out.push(l) });
    assert.deepEqual(patches(calls).map((c) => c.body.properties.dealstage), [...W.WALK_STAGE_IDS, START]);
    assert.ok(patches(calls).every((c) => Object.keys(c.body.properties).join() === "dealstage"));
    assert.equal(record.dealstage, START, "starting stage restored");
    assert.equal(counts.pass, 15, "14 stages + the move back");
    assert.equal(counts.fail, 0);
    assert.equal(counts.crGets, 2 + 15, "lookup + contact + one label read per judged stage");
    assert.equal(calls.cr.length, counts.crGets);
    assert.match(out.at(-1), /CentralReach GET calls 17/);
  } finally {
    process.exitCode = undefined;
  }
  // A wrong CentralReach answer is a FAIL with the missing and extra IDs.
  const bad = fakeIo({ labelsFor: (stage) => (stage === "1344955718" ? [CL.ACTIVE_CLIENT, SL.PAUSED] : undefined) });
  const lines = [];
  try {
    const counts = await W.liveWalk({ caseId: CASE_ID, waitSeconds: 0, io: bad.io, log: (l) => lines.push(l) });
    assert.equal(counts.fail, 1);
    assert.match(lines.find((l) => l.startsWith("FAIL")), /1344955718 \(paused\), case_status Cold: .*missing \[1121488\], extra \[1125427\]/);
  } finally {
    process.exitCode = undefined;
  }
});

test("[stage walk] on an error mid-walk the starting stage is restored and the error is not swallowed", async () => {
  const { io, calls, record } = fakeIo({ failLabelRead: 3 });
  const out = [];
  try {
    await assert.rejects(W.liveWalk({ caseId: CASE_ID, waitSeconds: 0, io, log: (l) => out.push(l) }), /label read failed/);
    assert.equal(record.dealstage, START);
    assert.equal(patches(calls).at(-1).body.properties.dealstage, START);
    assert.equal(patches(calls).length, 4, "three walk moves, then the restore");
    assert.ok(out.some((l) => /^RESTORE Case 900001 moved back/.test(l)));
    assert.match(out.at(-1), /exit 1$/);
  } finally {
    process.exitCode = undefined;
  }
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
  const code = SRC.replace(/^\/\/.*$/gm, "");
  assert.equal((code.match(/\bfetch\(/g) ?? []).length, 1);
  assert.match(code, /fetch\(`https:\/\/api\.hubapi\.com\$\{path\}`/);
  assert.doesNotMatch(code, /io\.cr\w*\([^)]*method/, "no method passed to a CentralReach call");
  assert.doesNotMatch(code, /addLabels|removeLabels|\/labels\/(add|remove)|guardedFetch/);
});

test("[stage walk] S2: refuses the CentralReach client when none holds the Case ID, it is a never-touch ID, or it has no test marker, with no write", async () => {
  const P = await import("./e2e-plan.mjs");
  const cases = [
    [{ crLookup: null }, /No CentralReach client holds External System ID 900001/],
    [{ crLookup: { contact: { contactId: Number(P.NEVER_TOUCH_CR_IDS[0]) } } }, /never touched/],
    [{ crContact: { contact: { LastName: "Real Client" } } }, /no "Azure Test" marker/]
  ];
  for (const [options, reason] of cases) {
    const { io, calls } = fakeIo(options);
    await assert.rejects(W.liveWalk({ caseId: CASE_ID, io, log: quiet }), reason);
    assert.equal(patches(calls).length, 0, `no write (${reason})`);
    assert.ok(!calls.cr.some((c) => c.path.endsWith("/labels")), `no label read (${reason})`);
  }
});

test("[stage walk] S3: waits after every move, and a failed restore prints FAIL RESTORE with the stage and exits 1", async () => {
  const sleeps = [];
  const { io } = fakeIo();
  try {
    await W.liveWalk({ caseId: CASE_ID, waitSeconds: 7, io: { ...io, sleep: async (ms) => { sleeps.push(ms); } }, log: quiet });
    assert.deepEqual(sleeps, Array(15).fill(7000), "14 moves + the move back");
  } finally {
    process.exitCode = undefined;
  }
  const failed = fakeIo({ failLabelRead: 2, patchFails: { 3: "before" } });
  const out = [];
  try {
    await assert.rejects(W.liveWalk({ caseId: CASE_ID, waitSeconds: 0, io: failed.io, log: (l) => out.push(l) }), /label read failed/);
    assert.ok(out.some((l) => /^FAIL RESTORE Case 900001: put dealstage back to 1136629064 by hand/.test(l)), "FAIL RESTORE line");
    assert.match(out.at(-1), /FAIL 1; .*exit 1$/);
    assert.equal(process.exitCode, 1);
  } finally {
    process.exitCode = undefined;
  }
});

test("[stage walk] S4: the restore runs past midnight New York and after a first PATCH that errored once applied; no extra restore when the walk ends on the start", async () => {
  // (a) The same-day rule turns to STOP after three moves: the walk stops, the restore still goes out.
  let dayChecks = 0;
  const night = fakeIo();
  const out = [];
  try {
    const dayProblem = () => (++dayChecks > 3 ? "STOP (same-day rule: a new day in New York)" : null);
    await assert.rejects(W.liveWalk({ caseId: CASE_ID, waitSeconds: 0, io: { ...night.io, dayProblem }, log: (l) => out.push(l) }), /same-day rule/);
    assert.equal(night.record.dealstage, START);
    assert.deepEqual(patches(night.calls).map((c) => c.body.properties.dealstage), [...W.WALK_STAGE_IDS.slice(0, 3), START]);
    assert.ok(out.some((l) => /^RESTORE Case 900001 moved back/.test(l)));
  } finally {
    process.exitCode = undefined;
  }
  // (b) The first PATCH is applied by HubSpot, then its answer is lost: the start is still restored.
  const lost = fakeIo({ patchFails: { 1: "after" } });
  try {
    await assert.rejects(W.liveWalk({ caseId: CASE_ID, waitSeconds: 0, io: lost.io, log: quiet }), /answer lost/);
    assert.equal(lost.record.dealstage, START);
    assert.deepEqual(patches(lost.calls).map((c) => c.body.properties.dealstage), [W.WALK_STAGE_IDS[0], START]);
  } finally {
    process.exitCode = undefined;
  }
  // A Case that starts on the walk's last stage ends there: no move back, no restore.
  const last = W.WALK_STAGE_IDS.at(-1);
  const onLast = fakeIo({ props: { dealstage: last } });
  const lines = [];
  try {
    const counts = await W.liveWalk({ caseId: CASE_ID, waitSeconds: 0, io: onLast.io, log: (l) => lines.push(l) });
    assert.equal(patches(onLast.calls).length, 14);
    assert.equal(onLast.record.dealstage, last);
    assert.equal(counts.fail, 0);
    assert.ok(!lines.some((l) => /RESTORE/.test(l)), "no restore");
    assert.match(lines.at(-1), /exit 0$/);
  } finally {
    process.exitCode = undefined;
  }
  assert.match(SRC, /Ctrl-C does not restore: put dealstage back to \$\{startStage\} by hand/, "the start log says Ctrl-C does not restore");
});

test("[stage walk] S6: a case_status change mid-walk is a FAIL that stops the walk, and the stage is put back", async () => {
  const discharged = "1315313037";
  const { io, calls, record } = fakeIo({ onPatch: (r) => { if (r.dealstage === discharged) r.case_status = "Warm"; } });
  const out = [];
  try {
    await assert.rejects(W.liveWalk({ caseId: CASE_ID, waitSeconds: 0, io, log: (l) => out.push(l) }),
      /Stopped \(stop rule 15\): case_status changed from Cold to Warm .*put case_status back to Cold by hand/);
    assert.match(out.find((l) => l.startsWith("FAIL")), new RegExp(`stage ${discharged} .*case_status changed from Cold to Warm`));
    assert.equal(record.dealstage, START, "stage restored");
    assert.equal(patches(calls).length, W.WALK_STAGE_IDS.indexOf(discharged) + 2, "no move after the change but the restore");
    assert.match(out.at(-1), /exit 1$/);
  } finally {
    process.exitCode = undefined;
  }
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
    const run = spawnSync(process.execPath, ["--import", pathToFileURL(preload).href, script, "--live", "--case", CASE_ID, "--wait", "0"],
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
