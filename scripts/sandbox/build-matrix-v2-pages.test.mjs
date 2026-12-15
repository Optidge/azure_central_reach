// Offline checks of scripts/sandbox/build-matrix-v2-pages.mjs: the matrix and ledger models built from the
// matrix-v2 JSON as it stands, verdict defaults, stored results, and safe embedding. No network, writes nothing.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import * as B from "./build-matrix-v2-pages.mjs";

const EMPTY = { records: {}, results: {} };
const inputs = () => ({ ...B.loadInputs(), store: EMPTY, steps: [] });
const dataOf = (ins, key) => ins.entities.find((e) => e.key === key).data;
const isChecks = (t) => t.kind === "checks";

test("[matrix-v2] matrix model: every entity and table keeps the JSON's row count and row order", () => {
  const ins = inputs();
  const model = B.buildMatrixModel(ins);
  assert.deepEqual(model.entities.map((e) => e.key), ["case", "bcba", "bt"]);
  for (const e of model.entities) {
    const data = dataOf(ins, e.key);
    assert.deepEqual(e.tables.map((t) => t.id), data.tables.map((t) => t.id), `${e.key} tables`);
    e.tables.forEach((t, i) => assert.deepEqual(t.rows.map((r) => r.id), data.tables[i].rows.map((r) => r.id), `${e.key} ${t.id}`));
    assert.equal(e.notMapped.length, data.notMapped.length, `${e.key} not mapped`);
    for (const t of e.tables) for (const r of t.rows) assert.ok(!("round1" in r) && !("round2" in r), "matrix rows carry no outcomes");
  }
});

test("[matrix-v2] ledger: every field and label row appears exactly once per record per round", () => {
  const ins = inputs();
  const model = B.buildLedgerModel(ins);
  for (const e of model.entities) {
    const ids = dataOf(ins, e.key).tables.filter((t) => !isChecks(t)).flatMap((t) => t.rows.map((r) => r.id));
    for (const r of e.rounds) {
      assert.deepEqual(r.records.map((x) => x.key), B.RECORDS[e.key][r.round].map((x) => x.key), `${e.key} round ${r.round} records`);
      for (const rec of r.records) assert.deepEqual(rec.rows.map((x) => x.rowId), ids, `${e.key} round ${r.round} ${rec.key}`);
    }
  }
  const bt = model.entities.find((e) => e.key === "bt");
  assert.equal(bt.rounds[0].records.length, 7, "BT Round 1: two per state plus NJ-B");
  assert.equal(bt.rounds[1].records.length, 6, "BT Round 2: NJ-B has no update");
});

test("[matrix-v2] ledger: checks go to the round they name, 'both' to each round; expected text comes from the record's state", () => {
  const ins = inputs();
  const model = B.buildLedgerModel(ins);
  for (const e of model.entities) {
    const checks = dataOf(ins, e.key).tables.filter(isChecks).flatMap((t) => t.rows);
    for (const r of e.rounds) {
      const want = checks.filter((c) => String(c.round) === r.round || c.round === "both").map((c) => c.id);
      assert.deepEqual(r.checks.rows.map((x) => x.rowId), want, `${e.key} round ${r.round} checks`);
    }
  }
  const caseData = dataOf(ins, "case");
  const first = caseData.tables[0].rows[0];
  const co = model.entities[0].rounds[1].records.find((x) => x.key === "CO-W");
  assert.equal(co.rows[0].expected, first.round2.CO);
});

test("[matrix-v2] verdict defaults: NOT RUN, and NOT PROVEN with the unit test name for a unit-only row", () => {
  const model = B.buildLedgerModel(inputs());
  let unitOnly = 0;
  for (const e of model.entities) for (const r of e.rounds) {
    for (const row of [...r.records.flatMap((x) => x.rows), ...r.checks.rows]) {
      if (e.defs[row.rowId].unitOnly) {
        unitOnly += 1;
        assert.equal(row.verdict, "NOT PROVEN", `${e.key} ${row.rowId}`);
        assert.match(row.note, /unit-only/);
        if (e.defs[row.rowId].unitTest) assert.ok(row.note.includes(e.defs[row.rowId].unitTest));
      } else {
        assert.equal(row.verdict, "NOT RUN", `${e.key} ${row.rowId}`);
      }
    }
  }
  assert.ok(unitOnly > 0, "the JSON holds at least one unit-only row");
  const synthetic = B.ledgerRow({ entity: "case", round: "1", recordKey: "NY-W", row: { id: "X", unitOnly: true, unitTest: "a.test.mjs" }, expected: "e", store: EMPTY });
  assert.equal(synthetic.verdict, "NOT PROVEN");
  assert.match(synthetic.note, /a\.test\.mjs/);
});

test("[matrix-v2] stored results and record IDs show on their row; counts add up; unknown keys are reported", () => {
  const ins = inputs();
  const rowId = dataOf(ins, "case").tables[0].rows[0].id;
  const store = {
    records: { "case|NY-W": { hubspotId: "123", crId: "456", createdAt: "2026-12-16T15:00:00Z" } },
    results: {
      [`case|1|NY-W|${rowId}`]: { hubspot: "a", centralreach: "b", verdict: "PASS", settleMinutes: 5, note: "", checkedAt: "t" },
      "case|1|NY-W|NO-SUCH-ROW": { verdict: "FAIL" },
    },
  };
  const model = B.buildLedgerModel({ ...ins, store });
  const r1 = model.entities[0].rounds[0];
  const ny = r1.records[0];
  assert.equal(ny.hubspotId, "123");
  assert.equal(ny.crId, "456");
  assert.equal(ny.rows[0].verdict, "PASS");
  assert.equal(ny.rows[0].settleMinutes, 5);
  assert.equal(ny.counts.PASS, 1);
  assert.equal(r1.counts.total, r1.records.reduce((n, x) => n + x.rows.length, 0) + r1.checks.rows.length);
  assert.deepEqual(B.orphanResults(model, store), ["case|1|NY-W|NO-SUCH-ROW"]);
});

test("[matrix-v2] a results file with an unknown verdict is refused", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ledger-"));
  const file = path.join(dir, B.RESULTS_FILE);
  fs.writeFileSync(file, JSON.stringify({ records: {}, results: { "case|1|NY-W|CF-01": { verdict: "OK" } } }));
  assert.throws(() => B.loadStore(file), /not one of PASS, FAIL, NOT PROVEN, NOT RUN/);
  assert.deepEqual(B.loadStore(path.join(dir, "missing.json")), EMPTY);
});

test("[matrix-v2] step ledger lines are read with their KQL text; no file means no steps", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "rounds-"));
  assert.deepEqual(B.loadSteps(dir), []);
  fs.mkdirSync(path.join(dir, B.STEP_KQL_DIR));
  fs.writeFileSync(path.join(dir, B.STEP_KQL_DIR, "r-s.kql"), "requests | take 1");
  fs.writeFileSync(path.join(dir, B.STEP_LEDGER_FILE), `${JSON.stringify({ step: "E3.1", kqlFile: "/elsewhere/step-kql/r-s.kql" })}\n\n`);
  const steps = B.loadSteps(dir);
  assert.equal(steps.length, 1);
  assert.equal(steps[0].kqlName, "r-s.kql");
  assert.equal(steps[0].kqlText, "requests | take 1");
});

test("[matrix-v2] pages embed the data as parseable JSON that cannot close the script tag", () => {
  const ins = inputs();
  const html = B.renderLedger(B.buildLedgerModel({ ...ins, steps: [{ step: "</script><b>x", hubspotIds: [], crIds: [], problems: [], kqlText: "" }] }));
  const m = html.match(/<script type="application\/json" id="data">([\s\S]*?)<\/script>/);
  assert.ok(m, "data block present");
  assert.ok(!m[1].includes("<"), "no raw < inside the data block");
  assert.equal(JSON.parse(m[1]).steps[0].step, "</script><b>x");
  assert.ok(B.renderMatrix(B.buildMatrixModel(ins)).startsWith("<!DOCTYPE html>"));
});
