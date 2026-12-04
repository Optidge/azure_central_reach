// Offline checks of the E2E plan module and the plan modes (E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md
// Revision 3, section 9 points 3 and 5, and "Required fields check"; run sheet Revision 3; Zeke's rulings
// of 2026-11-25; E2E-PLAN-INDEPENDENT-CHECK-2 items N2, N3, N5, N7, N8, N10, SF4).
// No credentials, no network: fetch is stubbed to refuse every call. Picked up by `npm test`.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync, mkdtempSync, rmSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";
import * as P from "./e2e-plan.mjs";
import { CASE_PROPERTIES } from "../../src/mappings/client/clientProperties.mjs";
import { BCBA_PROPERTIES, BT_RBT_PROPERTIES } from "../../src/mappings/employees/employeeProperties.mjs";
import { CENTRAL_REACH_EMPLOYEE_LABELS as EL, CENTRAL_REACH_CLIENT_LABELS as CL } from "../../src/constants/centralReach.mjs";

// The scripts read and write their run files under E2E_ROUNDS_DIR: the tests use a fresh temporary folder,
// so they never read or touch the real sandbox-rounds files (set before the first dynamic import).
const ROUNDS = mkdtempSync(join(tmpdir(), "e2e-rounds-test-"));
process.env.E2E_ROUNDS_DIR = ROUNDS;
const writeRound = (file, data) => writeFileSync(join(ROUNDS, file), JSON.stringify(data));
const clearRounds = () => { rmSync(ROUNDS, { recursive: true, force: true }); mkdirSync(ROUNDS, { recursive: true }); };
// GATE fixtures: the hold MECHANISM is proven on these, never on the live constants (filling GATE never breaks a test).
const NULL_GATE = Object.freeze({ payorStatusPlan: null, caseStatusSetByWorkflow: null,
  stages: Object.fromEntries(Object.keys(P.GATE.stages).map((k) => [k, null])), promoteSegments: { deal: null, bcba: null, bt: null },
  g018: Object.fromEntries(Object.keys(P.GATE.g018).map((k) => [k, null])), open: { "E5-BACKUP.d.phone": null } });
const FILLED_GATE = Object.freeze({ caseStatusSetByWorkflow: false,
  payorStatusPlan: Object.fromEntries(P.SET_IDS.map((s) => [s, { create: { x: "1" }, u1: { x: "2" } }])),
  stages: Object.fromEntries(Object.keys(P.GATE.stages).map((k) => [k, "1"])), promoteSegments: { deal: "1", bcba: "2", bt: "3" },
  g018: Object.fromEntries(Object.keys(P.GATE.g018).map((k) => [k, "x"])), open: { "E5-BACKUP.d.phone": "303-555-0831" } });

const IDS = { deal: "900001", bcba: "900002", bcba2: "900003", bt1: "900004", bt2: "900005" };
const rowsOf = (setId, record, step, extra = {}) => P.expected(setId, record, step, { ids: IDS, ...extra });
const want = (rows, id, i = 0) => (Array.isArray(rows[id]) ? rows[id][i]?.want : `SKIP: ${rows[id]?.reason}`);
// Record first (Zeke 2026-11-25): the Guardian is the only Contact of a set the script creates.
const SET_RECORDS = ["guardianContact", "bcba", "bcba2", "bt1", "bt2", "deal"];
// Every planned write: { where, object, props, atCreate, edit }.
const PLANNED = [
  ...P.SET_IDS.flatMap((s) => {
    const v = P.createValues(s);
    return SET_RECORDS.map((r) => ({ where: `${s}/${r}`, object: P.objectOfRecord(r), props: v[r], atCreate: true }));
  }),
  ...Object.keys(P.HANDMADE).map((k) => ({ where: `HM ${k}`, object: P.HANDMADE[k].object, props: P.handmadeProps(k), atCreate: true })),
  ...Object.entries(P.PUSH_CREATED).map(([k, c]) => ({ where: `created ${k}`, object: c.object, props: c.props, atCreate: true })),
  ...P.RUN_ORDER.flatMap((id) => P.flatEdits(id).filter((e) => e.props).map((e) => ({ where: `${id} ${P.targetKey(e)} ${e.row}`, object: P.objectOfEdit(e), props: e.props, atCreate: false, edit: e, push: id })))
];
const literal = (props) => Object.fromEntries(Object.entries(props).filter(([k, v]) => !k.startsWith("$") && typeof v === "string"));

test("[E2E spec 10] SETS are NYW, COW, NJW, NJB; BT/RBT 2 is a pushed RBT on the W sets", () => {
  assert.deepEqual(P.SETS.map((s) => [s.id, s.round, s.state, s.pattern]),
    [["NYW", 13, "New York", "A"], ["COW", 11, "Colorado", "B"], ["NJW", 6, "New Jersey", "C-full"], ["NJB", 3, "New Jersey", "C"]]);
  assert.deepEqual(P.CREATE_ORDER, ["NYW", "COW", "NJW"]);
  assert.deepEqual(P.SET_IDS, ["NYW", "COW", "NJW", "NJB"]);
  for (const s of P.SETS) {
    assert.equal(P.STATES[P.slotOfRound(s.round)].name, s.state, `${s.id}: the state follows the round`);
    const v = P.createValues(s.id);
    assert.equal(v.bt1.bt_rbt_type, "BT");
    assert.equal(v.bt2.bt_rbt_type, s.bt2Pushed ? "RBT" : "BT");
    assert.equal(v.bt2.location, s.state, `${s.id} BT/RBT 2 works in the set's state`);
    assert.deepEqual(P.pushedRecords(s.id), s.bt2Pushed ? ["deal", "bcba", "bt1", "bt2"] : ["deal", "bcba", "bt1"]);
  }
  assert.equal(P.createValues("NJW").deal.postal_code, "07101", "C_FULL_FILLS on NJW");
  assert.equal(P.createValues("NJB").deal.postal_code, "", "NJB keeps the C blanks");
  for (const id of ["NYP", "COP", "NJP"]) assert.throws(() => P.setById(id));
});

test("[Zeke 2026-11-25] no employee create carries workday_id; employees record first with their email, no employee Contact; Guardian first", async () => {
  for (const w of PLANNED.filter((x) => x.atCreate && ["bcba", "bt"].includes(x.object))) assert.ok(!("workday_id" in w.props), `${w.where} creates with workday_id`);
  const { SET_CREATE_ORDER } = await import("./create-test-records.mjs");
  assert.deepEqual([...SET_CREATE_ORDER], ["guardianContact", "bcba", "bcba2", "bt1", "bt2", "deal"], "no employee Contact; the Guardian before the Case");
  for (const s of P.SET_IDS) {
    const v = P.createValues(s);
    for (const r of ["bcbaContact", "bt1Contact", "bt2Contact"]) assert.ok(!(r in v), `${s}: no ${r} (record first)`);
    for (const r of ["bcba", "bt1", "bt2"]) assert.ok(P.isValidEmail(v[r].email), `${s}/${r} carries its email at create`);
    assert.equal(new Set([v.bcba.email, v.bt1.email, v.bt2.email]).size, 3, `${s}: three distinct employee emails`);
  }
  for (const [k, h] of Object.entries(P.HANDMADE)) {
    if (h.object === "deal") continue;
    if (h.expectsMissing?.fields.includes("email")) assert.equal(P.handmadeProps(k).email, "", `${k}: the blank email is the negative`);
    else assert.match(P.handmadeProps(k).email, new RegExp(`^zeke\\+${h.object}_hm_${h.letter.toLowerCase()}_azure_test_\\d+@optidge\\.com$`), `${k} has its own email on the record`);
  }
  assert.equal(P.handmadeContactProps, undefined, "no hand-made employee Contact");
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  const handmadeWrite = src.slice(src.indexOf("for (const { key, h, p } of ready)"), src.indexOf("Hand-made records saved"));
  assert.doesNotMatch(handmadeWrite, /createTracked\("contact", (?!h\.guardian)/, "hand-made: the only Contact created is a Case's Guardian (G-5)");
  const createSet = src.slice(src.indexOf("async function createSet"), src.indexOf("async function readBackSet"));
  assert.doesNotMatch(createSet, /associate\(OBJECT_TYPE\[object\]/, "no employee Contact association");
  assert.match(createSet, /associate\(TYPES\.deal, out\.ids\.deal, TYPES\.contact, out\.ids\.guardianContact/, "the Guardian is still associated to the Case");
  // Every employee create ends waiting WAITING_FOR_WORKDAY_ID with External System ID = HubSpot ID.
  assert.deepEqual(P.EMPLOYEE_CREATE_OUTCOME, { status: "waiting", reason: "WAITING_FOR_WORKDAY_ID", reasonText: "Waiting for the Workday ID", externalSystemId: "the HubSpot record ID" });
  for (const s of P.SET_IDS) for (const r of ["bcba", "bt1"]) assert.equal(P.externalIdOf(s, r, "123"), "123");
  // The Workday IDs are set by update pushes.
  const wd = P.flatEdits("E4-WD").filter((e) => e.props?.workday_id).map((e) => `${e.set}.${e.record}=${e.props.workday_id}`);
  assert.deepEqual(wd.sort(), ["COW.bcba=3916582", "COW.bt1=5729364", "NYW.bcba=7741953", "NYW.bt1=6029417"]);
});

test("[Zeke 2026-11-25] Contact-fed fields are never written on the object (except spec-listed edits)", () => {
  for (const w of PLANNED) {
    const fed = Object.keys(w.props).filter((p) => (P.CONTACT_FED[w.object] ?? []).includes(p));
    if (!fed.length) continue;
    // M5: only an edit whose workflowValue names that exact property, and only on a HELD push (the malformed legs).
    for (const f of fed) assert.ok(w.edit?.workflowValue?.[f], `${w.where} writes Contact-fed ${f}`);
    assert.ok(P.editHolds(w.edit).some((h) => h === P.MALFORMED_EMAIL_HOLD), `${w.where} writes a Contact-fed value outside the held malformed legs`);
  }
  // Record first: the employee email is the script's own value; the Contact-synced fields stay refused.
  assert.deepEqual(P.workflowOwnedViolations("bcba", { email: "x@y.z" }), []);
  assert.deepEqual(P.workflowOwnedViolations("bt", { email: "x@y.z" }), []);
  assert.ok(P.workflowOwnedViolations("bcba", { address: "1" }).length === 1);
  assert.ok(P.workflowOwnedViolations("bt", { employee_phone: "1" }).length === 1);
});

test("[E2E rule 4][G-1] no planned write holds a gate box; the guard refuses one", () => {
  for (const w of PLANNED) for (const box of P.GATE_BOXES) assert.ok(!(box in w.props), `${w.where} holds ${box}`);
  assert.equal(P.writeViolations({ centralreach_creates_only: "true" }).length, 1);
  assert.equal(P.writeViolations({ centralreach_updates_only: "" }).length, 1);
});

test("[E2E rule 4][M2] sandbox_test_field: true at create (U-45a excepted); never true on an existing record; one untick", () => {
  for (const w of PLANNED.filter((x) => x.atCreate && x.object !== "contact")) {
    const hm = w.where.match(/^HM (\S+)$/)?.[1];
    assert.equal(w.props[P.RECORD_GATE], hm?.startsWith("U-45a") ? "" : "true", w.where);
  }
  const gateEdits = PLANNED.filter((w) => !w.atCreate && P.RECORD_GATE in w.props);
  assert.deepEqual(gateEdits.map((w) => [w.push, P.targetKey(w.edit), w.props[P.RECORD_GATE], Boolean(w.edit.forcedRecordGateUntick)]), [["E6-U45U", "HM.LV-32a", "", true]]);
  assert.equal(P.writeViolations({ [P.RECORD_GATE]: "true" }).length, 1, "re-tick refused");
  assert.equal(P.writeViolations({ [P.RECORD_GATE]: "true" }, { forcedRecordGateUntick: true }).length, 1, "re-tick refused even when forced");
  assert.equal(P.writeViolations({ [P.RECORD_GATE]: "" }).length, 1, "an untick outside E6-U45U refused");
  assert.equal(P.writeViolations({ [P.RECORD_GATE]: "" }, { forcedRecordGateUntick: true }).length, 0);
  assert.equal(P.writeViolations({ [P.RECORD_GATE]: "true" }, { atCreate: true }).length, 0);
});

test("[E2E spec 10.1] SSN-shape refusal: hubspot_owner_id exempt by name only; no other planned value has the shape", () => {
  for (const owner of ["161391908", "167266469", "28317035"]) assert.deepEqual(P.writeViolations({ hubspot_owner_id: owner }), []);
  assert.equal(P.writeViolations({ important_information: "123-45-6789" }).length, 1);
  assert.equal(P.writeViolations({ phone: "123456789" }).length, 1);
  assert.equal(P.writeViolations({ ssn: "x" }).length, 1);
  assert.equal(P.writeViolations({ social_number: "x" }).length, 1);
  for (const w of PLANNED) {
    for (const [name, value] of Object.entries(literal(w.props))) {
      if (P.SSN_VALUE.test(value.trim())) assert.equal(name, "hubspot_owner_id", `${w.where} ${name}`);
    }
  }
});

test("[E2E M4] workflow-set properties are written only by the spec-listed edits", () => {
  const listed = [];
  for (const w of PLANNED) {
    const owned = Object.keys(w.props).filter((p) => (P.WORKFLOW_OWNED[w.object] ?? []).includes(p) || (P.CONTACT_FED[w.object] ?? []).includes(p));
    if (!owned.length) continue;
    if (w.atCreate) { assert.deepEqual(owned, ["case_status"], `${w.where}: only case_status, written at create only when G0-15 finds no workflow`); continue; }
    // M5: the allowance names exactly the workflow-owned properties the edit writes, each with a reason.
    assert.deepEqual(Object.keys(w.edit.workflowValue ?? {}).sort(), [...owned].sort(), `${w.where} writes ${owned.join(", ")}: workflowValue must name exactly these`);
    listed.push(`${w.push}:${P.targetKey(w.edit)}:${owned.join("+")}`);
  }
  assert.deepEqual([...new Set(listed)].sort(), [
    "E13-BLANK-d:NJW.deal:case_status", "E4-U1W:COW.deal:case_status", "E4-U1W:NJW.deal:case_status", "E4-U1W:NYW.deal:case_status",
    "E7-RULES-c:NJW.deal:case_status", "E7-RULES-d:NJW.deal:case_status", "E7-RULES-d:NYW.deal:case_status"].sort());
  // No edit names a workflowValue it does not write, and no gate property is ever allowed.
  for (const w of PLANNED.filter((x) => x.edit?.workflowValue)) assert.deepEqual(P.workflowOwnedViolations(w.object, w.props, { allowed: w.edit.workflowValue }), [], w.where);
  for (const w of PLANNED.filter((x) => !x.atCreate)) assert.ok(!("staffing_status" in w.props), `${w.where} writes staffing_status`);
  for (const p of P.CREDENTIAL_PROPERTIES) assert.ok(PLANNED.every((w) => !(p in w.props)), `${p} is never written (payor workflow)`);
});

test("[E2E rule 5] every push target is a record of this run's set or hand-made files", () => {
  const known = new Set([...Object.keys(P.HANDMADE), ...Object.keys(P.PUSH_CREATED), ...Object.keys(P.HANDMADE).map((k) => `${k}-guardian`)]);
  const targets = (e) => [e, ...[e.setLabels, e.addLabels, e.removeLabels].filter(Boolean).map((a) => (typeof a.to === "string" ? { set: e.set, record: a.to } : a.to))];
  for (const id of P.RUN_ORDER) {
    for (const e of P.flatEdits(id).filter((x) => !x.manual && !x.create && !x.hold)) {
      for (const t of targets(e)) {
        if (t.set) {
          assert.ok(P.SET_IDS.includes(t.set), `${id}: set ${t.set}`);
          assert.ok(["deal", "bcba", "bcba2", "bt1", "bt2", "guardianContact"].includes(t.record), `${id}: record ${t.record}`);
        } else assert.ok(known.has(t.handmade ?? t.created), `${id}: target ${JSON.stringify(t)} is not a run record`);
      }
    }
  }
});

test("[E2E spec 3.5, 9.3] every push edit names a row; one failure cause per record per part; holds refuse --write", () => {
  for (const id of P.RUN_ORDER) {
    for (const e of P.PUSHES[id].edits) if (!e.manual) assert.ok(e.row, `${id}: an edit without a row`);
    assert.deepEqual(P.validatePush(id), [], id); // ruling a: U-28 left E11-ERR-A, so no push mixes a failure cause on one record
  }
  for (const id of ["E3-ENTER-W", "E3-ENTER-HM", "E3-CR400", "E3-LV30", "E4-META", "E4-U1W", "E4-WD", "E4-LV07", "E5-BACKUP", "E5-UNTICK",
    "E6-G4", "E6-G3", "E6-ENY", "E6-G5", "E6-X042", "E6-U45", "E6-U45U", "E6-G7", "E6-LV28", "E6-LV26", "E7-RULES-a", "E7-RULES-b",
    "E7-RULES-c", "E7-RULES-d", "E7-STAGE", "E7-RELABEL", "E7-RACE", "E7-B11", "E8-SETUP", "E8-AT", "E9-RESTORE", "E10-FAIL",
    "E11-ERR-A", "E11-RESTORE-A", "E11-TERM", "E4-WD-ESID", "E4-WD-U24", "E11-FORCED-LV18-MAL", "E13-BLANK-SRC", "E11-ERR-B", "E11-RESTORE-B", "E11-FORCED-LV08", "E11-FORCED-LV16", "E11-FORCED-LV18",
    "E11-FORCED-LV19", "E11-FORCED-LV25", "E11-FORCED-LV35", "E12-RESTORE", "E12-LINKED", "E12-UNLINK", "E13-BLANK-a",
    "E13-BLANK-b", "E13-BLANK-c", "E13-BLANK-d", "E13-BLANK-e", "E15-P2"]) assert.ok(P.PUSHES[id], `push ${id} is missing`);
  for (const id of ["E7-RELABEL", "E11-FORCED-LV19", "E11-FORCED-LV25", "E11-FORCED-LV18-MAL", "E12-UNLINK", "HELD-RECORD-FIRST"]) assert.ok(P.pushHolds(id).length, `${id} is held`);
  for (const id of ["E5-BACKUP-WD", "E11-ERR-A-U32"]) assert.ok(!P.PUSHES[id], `${id} dropped (ruling d)`);
  // GATE-driven holds on fixtures: with every GATE entry unread, these pushes are held; with all filled, not.
  for (const id of ["E4-U1W", "E5-BACKUP", "E11-FORCED-LV18"]) {
    assert.ok(P.pushHolds(id, NULL_GATE).length, `${id} held while its GATE entries are unread`);
    assert.deepEqual(P.pushHolds(id, FILLED_GATE), [], `${id} not held once its GATE entries are filled`);
  }
  // The first create push is held only by G0-6 while unread; nothing else holds it.
  assert.ok(P.pushHolds("E3-ENTER-W", NULL_GATE).length && P.pushHolds("E3-ENTER-W", NULL_GATE).every((h) => /^promote segment: G0-6 not read/.test(h.hold)), "E3-ENTER-W: G0-6 holds only");
  assert.deepEqual(P.pushHolds("E3-ENTER-W", FILLED_GATE), []);
  assert.deepEqual(P.pushHolds("E4-WD-ESID"), [], "ruling b: the replace step is live");
  assert.deepEqual(P.flatEdits("E3-ENTER-W").map((e) => `${e.set}.${e.record}`).slice(0, 4), ["NYW.bt1", "NYW.bt2", "NYW.bcba", "NYW.deal"]);
});

test("[Required fields] every planned create passes; a missing field is refused by name; expectsMissing allows exactly that field", () => {
  for (const s of P.SET_IDS) {
    const v = P.createValues(s);
    for (const r of P.pushedRecords(s)) {
      const object = P.objectOfRecord(r);
      assert.deepEqual(P.createRequirementProblems(object, v[r]), [], `${s}/${r}`);
    }
  }
  for (const [k, h] of Object.entries(P.HANDMADE)) {
    if (h.copiesFrom) continue;
    const stageId = h.stage ? P.STAGES[h.stage] : undefined;
    const problems = P.createRequirementProblems(h.object, P.handmadeProps(k), { stageId, expectsMissing: h.expectsMissing?.fields });
    assert.deepEqual(problems, [], k);
    if (h.expectsMissing) {
      assert.ok(h.expectsMissing.outcome, `${k} names its expected outcome`);
      assert.ok(P.createRequirementProblems(h.object, P.handmadeProps(k), { stageId }).length, `${k} is refused without expectsMissing`);
    }
  }
  const v = P.createValues("NYW");
  assert.match(P.createRequirementProblems("deal", { ...v.deal, phi_date_of_birth: "" }).join(), /phi_date_of_birth missing/);
  assert.match(P.createRequirementProblems("bcba", { ...v.bcba, email: "" }).join(), /email missing or wrong \(B-8: the BCBA email, written on the record at create/);
  assert.match(P.createRequirementProblems("bt", { ...v.bt1, email: "not-an-email" }).join(), /email missing or wrong \(T-7/);
  assert.match(P.createRequirementProblems("bt", { ...v.bt1, first_name: "" }).join(), /first_name missing/);
  assert.match(P.createRequirementProblems("bcba", { ...v.bcba, address: "1 St" }).join(), /Contact-fed/);
  assert.match(P.createRequirementProblems("bt", { ...v.bt1, workday_id: "6029417" }).join(), /workday_id at create/);
  assert.deepEqual(P.createRequirementProblems("deal", { ...v.deal, phi_last_name: "" }, { expectsMissing: ["phi_last_name"] }), []);
  assert.match(P.createRequirementProblems("deal", { ...v.deal, phi_last_name: "", phi_first_name__cloned_: "" }, { expectsMissing: ["phi_last_name"] }).join(), /phi_first_name__cloned_ missing/, "only the named field is allowed");
  // Update conditions (section (b)) and the entry read.
  const linked = { [P.RECORD_GATE]: "true", [P.UPDATES_BOX]: "true", client_id_number: "123", phi_first_name__cloned_: "Z", phi_last_name: "S", dealstage: "1" };
  assert.deepEqual(P.updateRequirementProblems("deal", linked), []);
  assert.match(P.updateRequirementProblems("deal", { ...linked, [P.UPDATES_BOX]: "" }).join(), /centralreach_updates_only missing/);
  assert.match(P.updateRequirementProblems("deal", { ...linked, client_id_number: "12a" }).join(), /client_id_number missing or wrong \(CU-3/);
  assert.match(P.updateRequirementProblems("bcba", { [P.RECORD_GATE]: "true", [P.UPDATES_BOX]: "true", employee_id: "5", first_name: "a", last_name: "b", workday_id: "1" }, { esid: "7741953" }).join(), /workday_id/);
  assert.match(P.entryRequirementProblems("bcba", { [P.RECORD_GATE]: "true", first_name: "a", last_name: "b", email: "" }).join(), /email missing.*B-8: the BCBA email written at create/);
  // Every push edit that expects a gap names its outcome.
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id)) if (e.expectsMissing) assert.ok(e.expectsMissing.fields.length && e.expectsMissing.outcome, `${id} ${e.row}`);
});

test("[E2E spec 2] create values and expected(set, record, 'create') agree for every set", () => {
  for (const s of P.SETS) {
    const v = P.createValues(s.id);
    const c = rowsOf(s.id, "deal", "create");
    assert.equal(want(c, "C2", 0), v.deal.phi_first_name__cloned_);
    assert.equal(want(c, "C3"), v.deal.phi_date_of_birth);
    assert.equal(want(c, "C6"), v.guardianContact.email);
    assert.equal(want(c, "C8", 5), P.phoneDigits(v.guardianContact.phone));
    assert.equal(want(c, "C28", 1), v.deal.important_information);
    assert.equal(want(c, "C37"), P.recordLink(P.TYPES.deal, IDS.deal));
    const b = rowsOf(s.id, "bcba", "create");
    assert.equal(want(b, "B2"), IDS.bcba, `${s.id} BCBA External System ID = HubSpot ID`);
    assert.equal(want(b, "B4"), v.bcba.email, "B4 = the BCBA email written at create (record first)");
    assert.match(want(b, "B7"), /^SKIP: record first/, "B7: Contact-synced, compared by hand");
    assert.equal(want(b, "B5"), P.textDateToIso(v.bcba.date_of_birth) ?? "2000-01-01");
    for (const r of s.bt2Pushed ? ["bt1", "bt2"] : ["bt1"]) {
      const t = rowsOf(s.id, r, "create");
      assert.equal(want(t, "T2", 0), IDS[r]);
      assert.equal(want(t, "T2", 3), v[r].email, `${s.id} ${r} email written at create (record first)`);
      for (const id of ["T2 dateOfBirth", "T3", "T4"]) assert.match(want(t, id), /^SKIP: record first/, `${s.id} ${r} ${id}: Contact-synced`);
      assert.equal(want(t, "T5"), v[r].home_apt);
    }
  }
  assert.equal(want(rowsOf("NYW", "deal", "create"), "C24"), "1301 Azure Test St Apt 13A\nNew York NY 10001");
  assert.equal(want(rowsOf("COW", "deal", "create"), "C24"), "200 Service Rd Suite 11\nDenver CO 80202");
  assert.equal(want(rowsOf("COW", "deal", "create"), "C13"), "Zeke Swanson BCBA Azure Test R11 Grad Permit Holder");
  assert.equal(want(rowsOf("NJW", "deal", "create"), "C20"), "20");
  assert.equal(want(rowsOf("NJB", "deal", "create"), "C20"), "14");
  assert.equal(rowsOf("NYW", "deal", "create").CL4.type, "skip", "staffing comes from HubSpot (spec 5.2)");
  assert.deepEqual(want(rowsOf("NYW", "deal", "create", { hubspotState: { deal: { staffing_status: "Staffed 97153" } } }), "CL4"), [1156746]);
});

test("[E2E spec 5.2] per-state labels; BT/RBT 2 RBT labels; label IDs equal src constants", () => {
  const cl1 = (setId) => want(rowsOf(setId, "deal", "create"), "CL1");
  assert.deepEqual(cl1("NYW"), [CL.NY_CLIENT]);
  assert.deepEqual(cl1("COW"), [CL.CO_CLIENT]);
  assert.deepEqual(cl1("NJW"), [CL.NJ_CLIENT]);
  assert.deepEqual(cl1("NJB"), [], "NJ-B: no Guardian state at create");
  const tl = (setId, r) => [want(rowsOf(setId, r, "create"), "TL1"), want(rowsOf(setId, r, "create"), "TL3")];
  assert.deepEqual(tl("NYW", "bt1"), [[EL.NY_EMPLOYEE], [EL.BT_NY]]);
  assert.deepEqual(tl("NYW", "bt2"), [[EL.NY_EMPLOYEE], [EL.RBT_NY]]);
  assert.deepEqual(tl("COW", "bt2"), [[EL.CO_EMPLOYEE], [EL.RBT_CO]]);
  assert.deepEqual(tl("NJW", "bt2"), [[EL.NJ_EMPLOYEE], [EL.RBT_NJ]]);
  assert.deepEqual(tl("NJB", "bt1"), [[EL.NJ_EMPLOYEE], [EL.BT_NJ]]);
  assert.deepEqual(P.LABELS.role, { BT: { NY: EL.BT_NY, NJ: EL.BT_NJ, CO: EL.BT_CO }, RBT: { NY: EL.RBT_NY, NJ: EL.RBT_NJ, CO: EL.RBT_CO } });
  assert.deepEqual([P.LABELS.client.NY, P.LABELS.client.CO, P.LABELS.client.NJ], [CL.NY_CLIENT, CL.CO_CLIENT, CL.NJ_CLIENT]);
  assert.deepEqual([...want(rowsOf("COW", "bcba", "create", { roundFile: { credentialOptions: P.CREDENTIAL_PLAN("COW") } }), "BL6")].sort(), [EL.AETNA, EL.CIGNA, EL.CARELON, EL.CO_MEDICAID].sort());
});

// Contact fields a property sync copies onto the record (U1 changes the Guardian Contact, not the Case).
// Employees (record first, Zeke 2026-11-25): the email is on the record; the Contact-synced fields are held
// (HELD-RECORD-FIRST): `null` = not changed by E4-U1W.
const MIRRORS = {
  deal: { email: "guardianContact.email", phone: "guardianContact.phone", guardian_first_name: "guardianContact.firstname",
    guardian_last_name: "guardianContact.lastname", location: "guardianContact.location", referral_source: "guardianContact.how_did_you_hear_about_us_",
    referral_other: "guardianContact.other___hear_about_us_" },
  bcba: Object.fromEntries(P.CONTACT_FED.bcba.map((p) => [p, null])),
  bt: () => Object.fromEntries(P.CONTACT_FED.bt.map((p) => [p, null]))
};
// Mapped properties U1 leaves alone, with the spec's reason.
const NOT_IN_U1 = new Set(["workday_id" /* E4-WD */, "active_cases_count", "staffing_status" /* 10.2 */, "case_status" /* conditional, $caseStatus */,
  ...P.COORDINATOR_PROPERTIES, ...P.CREDENTIAL_PROPERTIES /* payor workflow */]);
// Q-054 (2026-12-02): hubspot_owner_id is now a mapped property (the Care Coordinator source); the
// plan moves the owner on NYW only (10.4 items 1 and 2).
const U1_EXCEPTIONS = { "deal.location": "10.2: the Guardian state is not moved (NYW only: U-48)", "deal.service__stateregion_2": "10.2: not moved (NYW only: C24-F)",
  "deal.hubspot_owner_id": "10.4: the owner is moved on NYW only (U-49)", "bcba.hubspot_owner_id": "10.4: the owner is moved on NYW only (B11-4)" };

test("[E2E spec 4, 10.2, 10.4] U1 changes every mapped property exactly once on the W sets", () => {
  for (const s of P.W_SETS) {
    const v = P.createValues(s);
    const edits = P.flatEdits("E4-U1W").filter((e) => e.set === s && e.props);
    const count = (key) => edits.filter((e) => e.record === key.split(".")[0] && key.split(".")[1] in e.props).length;
    for (const [record, list, mirrors] of [["deal", CASE_PROPERTIES, MIRRORS.deal], ["bcba", BCBA_PROPERTIES, MIRRORS.bcba], ["bt1", BT_RBT_PROPERTIES, MIRRORS.bt("bt1")], ["bt2", BT_RBT_PROPERTIES, MIRRORS.bt("bt2")]]) {
      for (const prop of list.mapped) {
        if (NOT_IN_U1.has(prop)) continue;
        if (U1_EXCEPTIONS[`${record}.${prop}`] && s !== "NYW") continue;
        if (mirrors[prop] === null) continue; // held: a read-only property sync on the record (record first)
        const key = mirrors[prop] ?? `${record}.${prop}`;
        const [r, p] = key.split(".");
        const n = count(key);
        if (n === 0 && (v[r][p] === "" || v[r][p] === undefined)) continue; // blank stays blank
        assert.equal(n, 1, `${s} ${record}.${prop} (${key}) changed ${n} times`);
      }
    }
  }
});

test("[E2E spec 10.2 to 10.4] the U1 value rule, worked values per state", () => {
  const ny = P.U1("NYW");
  const co = P.U1("COW");
  const nj = P.U1("NJW");
  assert.deepEqual([ny.deal.postal_code, co.deal.postal_code, nj.deal.postal_code], ["10002", "80202", "07102"], "ZIP + 1");
  assert.deepEqual([ny.deal.stateregion, co.deal.stateregion, nj.deal.stateregion], ["New York", "Colorado", "New Jersey"], "state code -> name");
  assert.deepEqual([ny.bt1.state__work_, co.bt1.state__work_, nj.bt1.state__work_], ["CO", "NJ", "NY"], "next state code");
  assert.equal(ny.guardianContact.phone, "+1 212.555.1321");
  assert.equal(co.guardianContact.phone, "303-555-1121 x12");
  assert.equal(nj.guardianContact.phone, "(973) 555-0621");
  for (const u of [ny, co, nj]) for (const r of ["bcbaContact", "bt1Contact", "bt2Contact"]) assert.ok(!(r in u), `no ${r} U1 (record first)`);
  // 12/02 Zeke (Q-058): the BCBA U1 changes `ucaba_email_address` (its primary-email source), not `email`.
  assert.deepEqual([co.bcba.ucaba_email_address, co.bt1.email, co.bt2.email], ["zeke+bcba_azure_test_11_u1@optidge.com", "zeke+bt_azure_test_11_u1@optidge.com", "zeke+bt2_azure_test_11_u1@optidge.com"], "U1 writes the primary-email source");
  assert.ok(!("email" in co.bcba), "12/02 Q-058: no BCBA `email` U1 (not read for a BCBA)");
  assert.equal(ny.guardianContact.email, "zeke+swanson_azure_test_13_u1@optidge.com");
  assert.deepEqual([ny.deal.phi_date_of_birth, co.deal.phi_date_of_birth, nj.deal.phi_date_of_birth], ["2016-01-16", "2017-02-17", "2018-03-18"]);
  assert.deepEqual([co.bcba.date_of_birth, nj.bcba.date_of_birth], ["Feb 17, 1991", "3/6/1992"], "typed dates keep their form");
  assert.deepEqual([ny.deal.hours_bt_work_schedule_1, co.deal.hours_bt_work_schedule_1, nj.deal.hours_bt_work_schedule_1], ["11", "8", "15"]);
  assert.deepEqual([ny.deal.npi_number, co.deal.npi_number, nj.deal.npi_number], ["1000000014", "1000000012", "1000000007"]);
  assert.deepEqual([ny.deal.severity_level_clinical, co.deal.severity_level_clinical, nj.deal.severity_level_clinical], ["Level 1", "Level 3", "Level 2"]);
  assert.equal(co.deal.important_information, "AzT 11 parent note U1");
  assert.deepEqual([ny.deal.allergies, ny.deal.allergies__yes__explain, co.deal.allergies__yes__explain, nj.deal.allergies__yes__explain], ["Confirmed", "unknown", "Not sure", "NKA"]);
  assert.equal(co.deal.physician_name, "Dr AzT 11 U1, MD");
  assert.deepEqual([ny.bcba.location, co.bcba.location, nj.bcba.location], ["Colorado;New York", "New Jersey", "New York"]);
  assert.deepEqual([ny.bt1.location, co.bt1.location, nj.bt1.location], ["Colorado", "New Jersey", "New York"]);
  assert.deepEqual([ny.bt1.bt_rbt_type, ny.bt2.bt_rbt_type], ["RBT", "BT"]);
  assert.equal(ny.bcba.assign_states, "Assign CO");
  assert.deepEqual([ny.bcba.cr_billing_hold_label, co.bcba.cr_billing_hold_label, nj.bcba.cr_billing_hold_label], ["No", "Yes", "Yes"]);
  assert.equal(co.bcba.lba_licensure__ny, "No", "10.7 CO-5: U1 moves the COW licence to No");
  assert.ok(!("location" in co.guardianContact) && !("location" in nj.guardianContact), "Guardian state not moved (COW, NJW)");
  assert.ok(!("staffing_status" in ny.deal));
  assert.deepEqual(ny.deal.case_status, { $caseStatus: "Cold" });
  assert.deepEqual(co.deal.case_status, { $caseStatus: "Warm" });
  assert.deepEqual(ny.associations, { bt1: [240], bt2: [238, 242], bcba2: [229, 251, 249, 223] });
  // 10.4 NYW additions.
  assert.deepEqual([ny.deal.hubspot_owner_id, ny.bcba.hubspot_owner_id], ["167266469", "167266469"]);
  assert.equal(ny.bcba.date_of_birth, "", "U2-4");
  assert.ok(P.flatEdits("HELD-RECORD-FIRST").some((e) => e.set === "NYW" && e.record === "bt1" && /U2-5/.test(e.row) && e.hold), "U2-5 (BT/RBT 1 Contact date of birth) is held");
  assert.deepEqual([ny.guardianContact.location, ny.deal.service__stateregion_2, ny.deal.ongoing_auth_period_start_date], ["New Jersey", "", ""]);
  assert.equal(ny.deal.specific_home_location, "Other Location");
  // 10.3 credential lists.
  assert.deepEqual(P.CREDENTIAL_PLAN_U1("NYW").ny_insurance_labels, ["Cigna-NY", "Carelon-NY"]);
  assert.deepEqual(P.CREDENTIAL_PLAN_U1("COW").co_insurance_labels, ["MCD-CO", "Cigna-CO"]);
  assert.deepEqual(P.CREDENTIAL_PLAN_U1("NJW").nj_insurance_labels, ["MCD-NJ", "Horizon-NJ"]);
  assert.throws(() => P.U1("NJB"), /NJB gets no U1/);
  // Expected after U1 (case_status Warm -> Cold resolved): C24-F and X01-3.
  const dealEdit = P.flatEdits("E4-U1W").find((e) => e.set === "NYW" && e.record === "deal" && e.props);
  const resolved = { [`E4-U1W#${dealEdit.idx}.case_status`]: "Cold" };
  const u1 = rowsOf("NYW", "deal", "u1", { resolved });
  assert.equal(want(u1, "C24"), "200 Service Rd U1 Suite 13 U1\nNew York U1 NY 10003");
  assert.equal(want(u1, "C23"), "05/01/2027");
  assert.equal(want(rowsOf("NYW", "bcba", "u1"), "B5"), "1990-01-15", "a blank date keeps the CR value (U2-4)");
});

test("[E2E rule 7] record links: format, and every create goes through the one linked create call", () => {
  assert.equal(P.linkLine("NYW/deal", "deal", "123"), "LINK NYW/deal https://app.hubspot.com/contacts/52311591/record/0-3/123");
  assert.equal(P.linkLine("NYW/bt2", "bt", "9"), "LINK NYW/bt2 https://app.hubspot.com/contacts/52311591/record/2-72890325/9");
  assert.match(P.linkRow("t", "NYW", "bcba", "bcba", "5"), /\| t \| NYW \| bcba \| https:\/\/app\.hubspot\.com\/contacts\/52311591\/record\/2-72890322\/5 \|/);
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  const creates = [...src.matchAll(/hs\("POST", `\/crm\/v3\/objects\/\$\{OBJECT_TYPE\[object\]\}`/g)];
  assert.equal(creates.length, 1, "one create call");
  const body = src.slice(src.indexOf("async function createTracked"), src.indexOf("// Spec rule 5"));
  assert.match(body, /announceLink\(/);
  assert.ok(!/createRecord\(|hs\("POST", `\/crm\/v3\/objects\/\$\{TYPES/.test(src), "no other create path");
  for (const mode of ["createSet", "e2eHandmade", "e2ePush"]) assert.match(src.slice(src.indexOf(`async function ${mode}`)), /createTracked\(/, `${mode} creates through createTracked`);
});

test("[E2E M5] every 138851 / 140495 row is compared as a coordinator value (hashed)", () => {
  const rows = rowsOf("NYW", "deal", "create", { roundFile: { report: { deal: { coordinator: { status: "blank" } } } } });
  assert.equal(rows.C10[0].kind, "coordinator");
  assert.equal(rowsOf("NYW", "bt1", "create")["B11-5 (no 140495 on a BT/RBT)"][0].kind, "coordinator");
  const src = readFileSync(new URL("./check-cr-record.mjs", import.meta.url), "utf8");
  assert.match(src, /COORDINATOR_FIELDS = new Set\(\[138851, 140495\]\)/);
});

test("[E2E spec 9.5] plan modes print the plan with a fetch that refuses every call", async () => {
  const realFetch = globalThis.fetch;
  const realLog = console.log;
  let calls = 0;
  const out = [];
  globalThis.fetch = () => { calls += 1; throw new Error("network refused in the test"); };
  console.log = (...a) => out.push(a.join(" "));
  try {
    const script = await import("./create-test-records.mjs");
    await script.main(["--e2e-sets", "--offline"]);
    await script.main(["--e2e-sets", "--only", "NYW", "--offline"]);
    await script.main(["--e2e-handmade", "--offline"]);
    await script.main(["--e2e-push", "E3-ENTER-W", "--only", "NYW", "--offline"]);
    await script.main(["--e2e-push", "E7-RULES-d", "--offline"]);
    await assert.rejects(script.hs("PATCH", "/crm/v3/objects/0-3/1", { properties: { important_information: "x" } }), /not confirmed/);
    await assert.rejects(script.main(["--e2e-push", "E7-RULES", "--offline"]), /sub-pushes/);
    await assert.rejects(script.main(["--e2e-sets", "--refresh"]), /removed/);
  } finally {
    globalThis.fetch = realFetch;
    console.log = realLog;
    process.exitCode = undefined;
  }
  assert.equal(calls, 0, "no network call");
  const text = out.join("\n");
  for (const id of ["NYW", "COW", "NJW", "NJB"]) assert.match(text, new RegExp(`\\n${id}: round`));
  assert.match(text, /E2E sets NYW \(spec 3.2\)/);
  if (P.GATE.payorStatusPlan === null) assert.match(text, /HOLD G0-12 not read: .*GATE\.payorStatusPlan\.NYW\.create/);
  assert.match(text, /waiting WAITING_FOR_WORKDAY_ID/);
  assert.match(text, /Push E3-ENTER-W \(run sheet E3.1\), part 1 of 2, only set NYW/);
  assert.match(text, /MANUAL: CHECK \(NY-W smoke, N3\)/);
  assert.match(text, /row NYW-T2 NYW\/bt2/);
  assert.match(text, /CREATE contact X02-5-G2/);
  assert.match(text, /SUMMARY e2e-sets offline/);
  assert.doesNotMatch(text, /centralreach_(creates|updates)_only=/, "no gate box in any plan line");
  assert.doesNotMatch(text, /workday_id=/, "no Workday ID at create in any create plan");
});

// ---- Second build (Revision 3 + rulings + independent check 2), 2026-11-25 ----

test("[Zeke 2026-11-25][N8] employee creates expect waiting under the HubSpot ID; Case creates success", () => {
  assert.deepEqual(P.CREATE_STATUS, { deal: ["success"], bcba: ["waiting"], bt: ["waiting"] });
  for (const id of ["E3-W", "E3-NYW"]) assert.ok(P.CHECKS[id].hubspot.some((h) => h.kind === "status" && h.byObject === P.CREATE_STATUS), `${id} judges the create status per object`);
  assert.deepEqual(P.CHECKS["E6-LV26"].hubspot.find((h) => h.kind === "status").values, ["waiting"], "LV-26: no Workday ID at create");
  assert.deepEqual(P.CHECKS["E6-LV26"].records, [{ handmade: "HM-LV26", cr: "exists" }], "ruling e: LV-26 on a hand-made BT/RBT");
  assert.deepEqual(P.CHECKS["E4-WD"].records.map((r) => `${r.set}.${r.record}`), ["NYW.bcba", "NYW.bt1", "COW.bcba", "COW.bt1"]);
  assert.deepEqual(P.CHECKS["E4-WD"].hubspot.find((h) => h.kind === "status").values, ["waiting"], "a Workday ID set by update first ends waiting");
  assert.deepEqual(P.setById("NJB").workday, {});
  assert.ok(!P.SU9_WORKDAY_VALUES.includes("8146275"), "8146275 is set by no step");
  assert.doesNotMatch(JSON.stringify(P.PUSHES["E6-LV26"]), /8146275/);
  // Every create value set (sets and hand-made) carries no workday_id; the Workday IDs are update edits only.
  for (const s of P.SET_IDS) for (const r of ["bcba", "bcba2", "bt1", "bt2"]) assert.ok(!("workday_id" in P.createValues(s)[r]), `${s}/${r}`);
  for (const k of Object.keys(P.HANDMADE)) assert.ok(!("workday_id" in P.handmadeProps(k)), k);
});

test("[Rulings b, c] E4-WD-ESID is live; the three-step Workday chain; U-24 on the CO-W BCBA in its own push", () => {
  assert.deepEqual(P.pushHolds("E4-WD-ESID"), []);
  const esid = P.pushParts("E4-WD-ESID");
  assert.deepEqual(esid[0][0].perRecord, P.ESID_SWAP, "the manual step names each record");
  for (const { set, record } of P.ESID_SWAP) assert.match(esid[0][0].manual, new RegExp(`${set} .*External System ID -> ${P.setById(set).workday[record]}`));
  assert.match(esid[0][0].manual, /tick \\?"External System ID\\?"/);
  for (const e of esid[1]) {
    assert.equal(e.requiresChecklist, P.CHECKLIST_WORKDAY, "the tick is checked before the write");
    assert.equal(e.esid, P.setById(e.set).workday[e.record]);
    assert.match(e.note, /^success/);
  }
  assert.deepEqual(P.ESID_SWAP.map((x) => `${x.set}.${x.record}`), ["NYW.bt1", "COW.bcba"]);
  for (const { set, record } of P.ESID_SWAP) {
    for (const step of ["create", "E4-WD"]) assert.equal(P.externalIdOf(set, record, "777", step), "777", `${set}.${record} at ${step}: temporary`);
    for (const step of ["E4-WD-ESID", "E12-UNLINK", "E15-P2"]) assert.equal(P.externalIdOf(set, record, "777", step), P.setById(set).workday[record], `${set}.${record} at ${step}: the Workday ID`);
  }
  assert.equal(P.externalIdOf("NYW", "bcba", "777", "E15-P2"), "777", "the NY-W BCBA keeps its temporary ID (WD-1/2/3, NY-WD)");
  for (const e of P.flatEdits("E4-WD").filter((x) => x.props?.workday_id)) assert.equal(e.note, P.WD_STEP2);
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id)) assert.doesNotMatch(e.note ?? "", /pending/, `${id} ${e.row}`);
  const u24 = P.flatEdits("E4-WD-U24");
  assert.deepEqual(u24.filter((e) => !e.manual).map((e) => `${e.set}.${e.record}`), ["COW.bcba", "COW.bcba"]);
  assert.match(u24[0].note, /WORKDAY_ID_MISMATCH/);
  assert.ok(P.RUN_ORDER.indexOf("E4-WD-U24") === P.RUN_ORDER.indexOf("E4-WD-ESID") + 1);
  assert.ok(!P.flatEdits("E11-ERR-A").some((e) => /U-24/.test(e.row ?? "")), "U-24 is not in a push with U-29");
  assert.match(P.flatEdits("E11-ERR-A").find((e) => /U-30/.test(e.row)).note, /WORKDAY_ID_MISMATCH: CentralReach holds 6029417/);
});

test("[N3] NY-W smoke: create and Enter NY-W only, stop for Zeke's word, then CO-W and NJ-W with no double Entered", async () => {
  const parts = P.pushParts("E3-ENTER-W");
  assert.equal(parts.length, 2);
  assert.deepEqual(parts[0].filter((e) => !e.manual).map((e) => `${e.set}.${e.record}`), ["NYW.bt1", "NYW.bt2", "NYW.bcba", "NYW.deal"]);
  assert.match(parts[0].at(-1).manual, /CHECK \(NY-W smoke, N3\).*E3-NYW.*no wait.*part 2.*only client stop is before poller-on at E5\.1/);
  assert.deepEqual([...new Set(parts[1].map((e) => e.set))], ["COW", "NJW"]);
  assert.deepEqual(P.CHECKS["E3-NYW"].records.map((r) => `${r.set}.${r.record}`), ["NYW.deal", "NYW.bcba", "NYW.bt1", "NYW.bt2"]);
  // --only NYW on part 1, then the push log holds those Entered edits: a re-run writes nothing again.
  const first = P.editsToWrite("E3-ENTER-W", 1, { only: "NYW" });
  assert.equal(first.edits.length, 4);
  const log = { entries: [{ push: "E3-ENTER-W", part: 1, edits: first.edits.map((e) => ({ idx: e.idx })) }] };
  assert.deepEqual(P.editsToWrite("E3-ENTER-W", 1, { log }).edits, [], "no Entered value written twice");
  assert.equal(P.editsToWrite("E3-ENTER-W", 1, { log }).alreadyEntered.length, 4);
  // Part 2: CO-W at once, NJ-W 3 minutes after CO-W; with --only NJW the spacing wait is dropped.
  const second = P.editsToWrite("E3-ENTER-W", 2, { log });
  assert.equal(second.edits[0].set, "COW");
  assert.ok(!second.edits[0].waitSeconds);
  assert.equal(second.edits.find((e) => e.set === "NJW").waitSeconds, 180);
  assert.ok(!P.editsToWrite("E3-ENTER-W", 2, { only: "NJW" }).edits[0].waitSeconds);
  // The set create takes one set: --e2e-sets --only NYW (offline plan, no network).
  const script = await import("./create-test-records.mjs");
  assert.deepEqual(script.parseArgs(["--e2e-sets", "--only", "NYW"]).only, "NYW");
  assert.equal(script.parseArgs(["--e2e-readback", "--only", "NYW", "--write"]).write, false, "the read-back is read-only");
});

test("[Rule 5][M3] a record not in this run's files, or created before the run, is refused", async () => {
  const { targetProblem, targetRefusals, pushPartPlan } = await import("./create-test-records.mjs");
  assert.match(targetProblem({ id: "123", label: "NYW/deal" }, new Set(["456"])), /not in this run's set or hand-made files \(rule 5/);
  assert.match(targetProblem({ id: null, label: "NYW/deal" }, new Set()), /no saved HubSpot ID/);
  assert.equal(targetProblem({ id: "456", label: "NYW/deal" }, new Set(["456"])), null);
  const ok = { dealname: "CR Azure Test R10", [P.RECORD_GATE]: "true" };
  const started = "2026-11-25T15:00:00.000Z";
  assert.deepEqual(targetRefusals("deal", ok, { created: "2026-11-25T15:05:00.000Z", started }), []);
  assert.match(targetRefusals("deal", ok, { created: "2026-11-24T10:00:00.000Z", started }).join(), /before this run's start/);
  assert.match(targetRefusals("deal", ok, { created: "2026-11-25T15:05:00.000Z", started: null }).join(), /no run file/);
  assert.match(targetRefusals("deal", { ...ok, dealname: "Real Client" }, { created: "2026-11-25T15:05:00.000Z", started }).join(), /no "Azure Test" marker/);
  assert.match(targetRefusals("bcba", { last_name: "Swanson BCBA Azure Test R10", [P.RECORD_GATE]: "" }, { created: "2026-11-25T15:05:00.000Z", started }).join(), /sandbox_test_field is blank/);
  // Without saved run files every push target is refused before any write.
  const plan = pushPartPlan("E4-META", 1, { allowed: new Set(), log: { entries: [] } });
  assert.ok(plan.problems.filter((p) => /no saved HubSpot ID|rule 5/.test(p)).length >= 3);
});

test("[Required fields] every entity, create and update: present passes, each missing field is named", () => {
  const v = P.createValues("NYW");
  const create = { deal: v.deal, bcba: v.bcba, bt: v.bt1 };
  const createRequired = { deal: ["phi_first_name__cloned_", "phi_last_name", "phi_date_of_birth", P.RECORD_GATE], bcba: ["first_name", "last_name", P.RECORD_GATE], bt: ["first_name", "last_name", P.RECORD_GATE] };
  for (const object of ["deal", "bcba", "bt"]) {
    assert.deepEqual(P.createRequirementProblems(object, create[object]), [], `${object} create`);
    for (const f of createRequired[object]) assert.match(P.createRequirementProblems(object, { ...create[object], [f]: "" }).join(), new RegExp(`${f} missing`), `${object} create ${f}`);
    if (object !== "deal") assert.match(P.createRequirementProblems(object, { ...create[object], email: "" }).join(), /email missing/, `${object} create: the record email`);
    assert.match(P.createRequirementProblems(object, { ...create[object], [P.CR_ID_PROPERTY[object]]: "1" }).join(), /blank at create/);
  }
  const linked = {
    deal: { [P.RECORD_GATE]: "true", [P.UPDATES_BOX]: "true", client_id_number: "1", phi_first_name__cloned_: "Z", phi_last_name: "S", dealstage: "1" },
    bcba: { [P.RECORD_GATE]: "true", [P.UPDATES_BOX]: "true", employee_id: "2", first_name: "Z", last_name: "S" },
    bt: { [P.RECORD_GATE]: "true", [P.UPDATES_BOX]: "true", employee_id: "3", first_name: "J", last_name: "S" }
  };
  const updateRequired = { deal: [P.RECORD_GATE, P.UPDATES_BOX, "client_id_number", "phi_first_name__cloned_", "phi_last_name"], bcba: [P.RECORD_GATE, P.UPDATES_BOX, "employee_id", "first_name", "last_name"], bt: [P.RECORD_GATE, P.UPDATES_BOX, "employee_id", "first_name", "last_name"] };
  for (const object of ["deal", "bcba", "bt"]) {
    assert.deepEqual(P.updateRequirementProblems(object, linked[object]), [], `${object} update`);
    for (const f of updateRequired[object]) assert.match(P.updateRequirementProblems(object, { ...linked[object], [f]: "" }).join(), new RegExp(`${f} missing`), `${object} update ${f}`);
    assert.match(P.updateRequirementProblems(object, { ...linked[object], test_record: "true" }).join(), /test_record missing or wrong/);
  }
  assert.match(P.updateRequirementProblems("deal", { ...linked.deal, dealstage: P.EXCLUDED_CASE_STAGES[0] }).join(), /dealstage/);
  // Before Entered = Yes: a blank email (written at create, record first) is refused by name.
  assert.match(P.entryRequirementProblems("bt", { [P.RECORD_GATE]: "true", first_name: "J", last_name: "S", email: "" }).join(), /T-7: the BT\/RBT email written at create/);
  assert.match(P.entryRequirementProblems("bcba", { [P.RECORD_GATE]: "true", first_name: "Z", last_name: "S", email: "" }).join(), /B-8: the BCBA email written at create/);
  assert.match(P.entryRequirementProblems("deal", { [P.RECORD_GATE]: "true", phi_first_name__cloned_: "Z", phi_last_name: "S", phi_date_of_birth: "" }).join(), /phi_date_of_birth missing/);
});

test("[N10][M4] case_status is written only through the G0-15 read; never staffing_status or a gate box", () => {
  for (const id of P.RUN_ORDER) {
    for (const e of P.flatEdits(id).filter((x) => x.props && "case_status" in x.props)) {
      assert.ok(e.props.case_status && typeof e.props.case_status === "object" && "$caseStatus" in e.props.case_status, `${id} ${e.row}: case_status written without the G0-15 condition`);
      if (P.GATE.caseStatusSetByWorkflow === null) assert.ok(P.editHolds(e).some((h) => /G0-15 not read/.test(h)), `${id} ${e.row} held while G0-15 is unread`);
    }
  }
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id).filter((x) => x.props)) {
    for (const box of [...P.GATE_BOXES, "staffing_status"]) assert.ok(!(box in e.props), `${id} ${e.row} writes ${box}`);
  }
});

test("[Task 5] each null GATE entry is a hard hold that names the read and the one constant to fill (GATE fixture, not the live values)", async () => {
  assert.match(P.gateHold("payorStatusPlan", "NYW", "create"), /^G0-12 not read: .*Payor Credentialed.*GATE\.payorStatusPlan\.NYW\.create in scripts\/sandbox\/e2e-plan\.mjs/);
  assert.match(P.gateHold("caseStatusSetByWorkflow"), /^G0-15 not read: .*GATE\.caseStatusSetByWorkflow .*true .* or false/);
  assert.match(P.gateHold("stages", "paused"), /--e2e-preflight prints "G0-15 Case stage.*GATE\.stages\.paused/);
  assert.match(P.gateHold("g018", "caseGender"), /^G0-18 not read: .*phi_gender.*GATE\.g018\.caseGender/);
  assert.match(P.gateHold("open", "E5-BACKUP.d.phone"), /GATE\.open\["E5-BACKUP\.d\.phone"\]/);
  assert.match(P.gateHold("promoteSegments", "deal"), /^G0-6 not read: .*GATE\.promoteSegments\.deal/);
  const holds = P.pushHolds("E5-BACKUP", NULL_GATE).map((h) => h.hold).join("\n");
  assert.match(holds, /GATE\.open\["E5-BACKUP\.d\.phone"\]/);
  assert.match(holds, /GATE\.stages\.serviceReady/);
  assert.match(P.pushHolds("E11-FORCED-LV18", NULL_GATE).map((h) => h.hold).join("\n"), /GATE\.g018\.caseHoursText/);
  assert.match(P.pushHolds("E4-U1W", NULL_GATE).map((h) => h.hold).join("\n"), /GATE\.payorStatusPlan\.NYW\.u1[\s\S]*GATE\.caseStatusSetByWorkflow|GATE\.caseStatusSetByWorkflow[\s\S]*GATE\.payorStatusPlan\.NYW\.u1/);
  const { setPlan } = await import("./create-test-records.mjs");
  for (const s of P.SET_IDS) {
    const held = setPlan(s, { gate: NULL_GATE });
    assert.deepEqual(held.problems, [], `${s} plan passes the guards`);
    assert.ok(held.holds.some((h) => h.includes(`GATE.payorStatusPlan.${s}.create`)), `${s} held on G0-12`);
    assert.ok(held.holds.some((h) => h.includes("GATE.caseStatusSetByWorkflow")), `${s} held on G0-15`);
    assert.deepEqual(setPlan(s, { gate: FILLED_GATE }).holds, [], `${s}: no hold once G0-12 and G0-15 are filled`);
  }
  // The live values the orchestrator supplied (2026-11-25) are strings, as the constants use.
  for (const v of [P.GATE.promoteSegments.deal, P.GATE.promoteSegments.bt, P.GATE.stages.serviceReady]) assert.ok(v === null || typeof v === "string");
});

test("[N7][Ruling d] held rows say what unblocks them; the duplicate-Workday rows are approved exceptions, never created or pushed", async () => {
  for (const id of ["E7-RELABEL", "E11-FORCED-LV19", "E11-FORCED-LV25", "E11-FORCED-LV18-MAL", "HELD-RECORD-FIRST"]) assert.match(P.pushHolds(id).map((h) => h.hold).join(), /UNBLOCKED BY:/, id);
  for (const k of ["LV-29a", "LV-29b", "U-26", "U-32"]) {
    assert.ok(P.HANDMADE[k].exception && !P.HANDMADE[k].hold, `${k} is an exception, not a hold`);
    assert.match(P.HANDMADE[k].exception, /Just start a new test if there are any duplicate Workday IDs/);
    for (const id of P.RUN_ORDER) assert.ok(!P.flatEdits(id).some((e) => e.handmade === k), `${k} is pushed by ${id}`);
  }
  assert.deepEqual(Object.keys(P.EXCEPTIONS).sort(), ["LV-29a", "LV-29b", "U-26", "U-32", "X07a-2"].sort());
  assert.ok(!P.SU9_WORKDAY_VALUES.includes("5163947"), "LV-29's Workday ID is no longer set");
  const script = await import("./create-test-records.mjs");
  await assert.rejects(script.main(["--e2e-handmade", "--only", "U-32", "--offline"]), /approved EXCEPTION/);
});

test("[Fresh records] the CentralReach test records made before today are never touched; preflight stops on older gated records", async () => {
  assert.deepEqual(P.NEVER_TOUCH_CR_IDS, ["5338681", "5384589"]);
  const cr = await import("./check-cr-record.mjs");
  await assert.rejects(cr.main(["--fresh-label-read"]), /needs --cr-id/);
  await assert.rejects(cr.main(["--fresh-label-read", "--cr-id", "5338681"]), /never touched/);
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.match(src, /SF4 \$\{gated \? .*STOP before E5\.1/);
});

// ---- Review 2a (create path) and 2b F1 fixes, 2026-11-25 ----

test("[Review 2a must-fix 1][G0-15] case_status: in the Case create body only when false, and the write door lets exactly that through", async () => {
  const { setPlan, writeDoorProblems } = await import("./create-test-records.mjs");
  const caseCreate = (props, opts) => writeDoorProblems("POST", `/crm/v3/objects/${P.TYPES.deal}`, { properties: props }, opts);
  const off = setPlan("NYW", { caseStatusSetByWorkflow: false });
  assert.equal(off.records.deal.case_status, "Warm", "G0-15 false: the Case create carries case_status");
  assert.deepEqual(off.problems, [], "G0-15 false: nothing in the plan is refused");
  assert.deepEqual(caseCreate(off.records.deal, { allowedWorkflowProps: P.createAllowedWorkflowProps("deal", false) }), []);
  assert.match(caseCreate(off.records.deal, {}).join(), /case_status is set by a workflow/, "without the allowance the door refuses it");
  assert.match(writeDoorProblems("PATCH", `/crm/v3/objects/${P.TYPES.deal}/1`, { properties: { case_status: "Warm" } }, { allowedWorkflowProps: ["case_status"] }).join(), /case_status/, "an update never gets the allowance");
  assert.match(caseCreate({ ...off.records.deal, staffing_status: "x" }, { allowedWorkflowProps: ["case_status", "staffing_status"] }).join(), /staffing_status/, "only case_status is ever allowed");
  const on = setPlan("NYW", { caseStatusSetByWorkflow: true });
  assert.ok(!("case_status" in on.records.deal), "G0-15 true: case_status is not in the body");
  assert.deepEqual(on.problems, []);
  assert.deepEqual(P.createAllowedWorkflowProps("deal", true), []);
  assert.deepEqual(P.createAllowedWorkflowProps("bcba", false), []);
  assert.ok(setPlan("NYW", { caseStatusSetByWorkflow: null }).holds.some((h) => /^G0-15 not read/.test(h)), "null: HELD");
});

test("[Review 2a must-fix 1] pre-flight: a planned write the door would refuse stops the run before the first create", async () => {
  const { setPlan, setWritePreflight } = await import("./create-test-records.mjs");
  const { records } = setPlan("NYW", { caseStatusSetByWorkflow: false });
  assert.deepEqual(setWritePreflight("NYW", records, { caseStatusSetByWorkflow: false }), []);
  assert.match(setWritePreflight("NYW", records, { caseStatusSetByWorkflow: true }).join(), /NYW\/deal create: case_status/, "G0-15 true with case_status in the body is refused in the pre-flight");
  assert.match(setWritePreflight("NYW", { ...records, bt2: { ...records.bt2, [P.CREATES_BOX]: "true" } }).join(), /NYW\/bt2 create: centralreach_creates_only is a gate box/);
  assert.match(setWritePreflight("NYW", {}, { decoys: { bcba: [{ name: "ny_insurance_labels", value: "x" }] } }).join(), /NYW\/bcba decoy ny_insurance_labels/, "decoys go through the door too");
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  const sets = src.slice(src.indexOf("async function e2eSets"), src.indexOf("// Creates one set"));
  const preflight = sets.indexOf("setWritePreflight(id");
  assert.ok(preflight > 0 && preflight < sets.indexOf("runStart({ create: true })") && preflight < sets.indexOf("await createSet("), "pre-flight runs before the run starts and before the first create");
  assert.match(sets, /if \(refused\.length\) \{ console\.log\("STOP before the first create\. Nothing was written\."\); return summary/);
  assert.match(src, /const problems = writeDoorProblems\(method, path, body, opts\);/, "hs() applies the same door rules");
});

test("[Review 2a finding 3] E3-W / E3-NYW: Case success; employees waiting with the WAITING_FOR_WORKDAY_ID text, exactly", async () => {
  const { WAITING_FOR_WORKDAY_ID } = await import("../../src/constants/syncReasons.mjs");
  assert.equal(P.EMPLOYEE_CREATE_OUTCOME.reasonText, WAITING_FOR_WORKDAY_ID, "the text HubSpot last_sync_error holds");
  const waiting = { last_sync_status: "waiting", last_sync_error: WAITING_FOR_WORKDAY_ID };
  assert.deepEqual(P.createOutcomeProblems("deal", { last_sync_status: "success" }), []);
  assert.equal(P.createOutcomeProblems("deal", waiting).length, 1, "a waiting Case fails");
  for (const object of ["bcba", "bt"]) {
    assert.deepEqual(P.createOutcomeProblems(object, waiting), [], object);
    assert.ok(P.createOutcomeProblems(object, { last_sync_status: "success" }).length, `${object}: success fails`);
    assert.ok(P.createOutcomeProblems(object, { last_sync_status: "waiting", last_sync_error: "Employee create is turned off" }).length, `${object}: create turned off fails`);
  }
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.match(src, /exp\.kind === "status" && exp\.byObject\) \{[\s\S]{0,200}P\.createOutcomeProblems\(object, p\)/);
});

test("[Review 2a finding 4] a read-only required-for-create property stops the run; others are dropped and printed", async () => {
  const { requiredDropped } = await import("./create-test-records.mjs");
  assert.deepEqual(requiredDropped("deal", { readOnly: ["phi_last_name", "n2_what_type_of_insurance"] }), ["phi_last_name"]);
  assert.deepEqual(requiredDropped("bt", { readOnly: [P.RECORD_GATE] }), [P.RECORD_GATE]);
  assert.deepEqual(requiredDropped("bcba", { readOnly: ["dob"] }), []);
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.match(src, /is required for the create but HubSpot reports it read-only/);
});

test("[Review 2a decoys] decoy PATCHes are opt-in (--decoys) and listed by the offline plan", async () => {
  const script = await import("./create-test-records.mjs");
  assert.equal(script.parseArgs(["--e2e-sets"]).decoys, false);
  assert.equal(script.parseArgs(["--e2e-sets", "--decoys"]).decoys, true);
  const realFetch = globalThis.fetch;
  const realLog = console.log;
  const out = [];
  globalThis.fetch = () => { throw new Error("network refused in the test"); };
  console.log = (...a) => out.push(a.join(" "));
  try {
    await script.main(["--e2e-sets", "--only", "NYW", "--offline"]);
    await script.main(["--e2e-sets", "--only", "NYW", "--offline", "--decoys"]);
  } finally {
    globalThis.fetch = realFetch;
    console.log = realLog;
    process.exitCode = undefined;
  }
  const text = out.join("\n");
  assert.match(text, /Decoys off: no decoy PATCH is written/);
  assert.match(text, /Decoys ON \(--decoys.*deal \[n2_what_type_of_insurance.*bcba \[credentialed_insurances__ny, external_system_id, dob\]; bt1 \[bt_to_rbt_path, external_system_id\]/);
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.match(src, /if \(decoyPlans\) \{/, "createSet writes decoys only when planned");
});

test("[Review 2b F1] E12-UNLINK part 7 is HELD: no --part or --only gets past it", async () => {
  const { pushPartPlan } = await import("./create-test-records.mjs");
  assert.ok(P.pushHolds("E12-UNLINK").some((h) => h.row === "LV-12" && /^F1 \(review 2b\).*re-linking the CO-W BCBA/.test(h.hold)));
  const parts = P.pushParts("E12-UNLINK");
  assert.equal(parts.length, 7);
  assert.ok(parts[6].some((e) => e.hold && e.props?.workday_id === "5284617"), "the hold sits on the part 7 Workday ID edit");
  for (const [part, only] of [[7, null], [7, "COW"], [7, "NJW"], [1, null], [3, "COW"]]) {
    const plan = pushPartPlan("E12-UNLINK", part, { allowed: new Set(), only, log: { entries: [] } });
    assert.ok(plan.problems.some((p) => /^HOLD LV-12: F1/.test(p)), `part ${part} only ${only}: --write refused`);
  }
});

test("[Review 2a finding 2][S4] check-cr-record: lookup hit decided before the contact GET; legacy rounds refused", async () => {
  const src = readFileSync(new URL("./check-cr-record.mjs", import.meta.url), "utf8");
  const body = src.slice(src.indexOf("async function checkRecord"), src.indexOf("if (unmapped) {", src.indexOf("async function checkRecord")));
  assert.ok(body.indexOf("lookedUpId !== crId") < body.indexOf("crGet(`/contacts/${kind}/${crId}`"), "S4: the lookup hit is decided before the contact GET");
  assert.match(body, /if \(!lookupHit \|\| !hasMarker\) \{[\s\S]*nothing compared, no value printed[\s\S]*return false;/);
  const cr = await import("./check-cr-record.mjs");
  for (const round of ["1", "2", "4"]) await assert.rejects(cr.main(["--round", round, "--record", "bt1"]), /legacy rounds are refused/, `round ${round}`);
});

test("G0-5: a rolling 'create date is today' filter reads as accepting today; a fixed or shifted one does not", async () => {
  const { createDateFilter } = await import("./create-test-records.mjs");
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  const point = (offset) => ({ timezoneSource: "CUSTOM", zoneId: "US/Eastern", indexReference: { referenceType: "TODAY" }, ...(offset ? { offset } : {}), timeType: "INDEXED" });
  const flow = (property, lower, upper) => ({ isEnabled: true, enrollmentCriteria: { listFilterBranch: { filters: [{ property, operation: {
    operator: "IS_BETWEEN", lowerBoundEndpointBehavior: "INCLUSIVE", upperBoundEndpointBehavior: "EXCLUSIVE", lowerBoundTimePoint: lower, upperBoundTimePoint: upper, type: "TIME_RANGED" } }] } } });
  assert.equal(createDateFilter(flow("createdate", point(), point({ days: 1 }))), today);
  assert.equal(createDateFilter(flow("hs_createdate", point(), point({ days: 1 }))), today);
  assert.equal(createDateFilter(flow("hs_createdate", point({ days: 1 }), point({ days: 2 }))), null);
  assert.equal(createDateFilter(flow("closedate", point(), point({ days: 1 }))), null);
  assert.equal(createDateFilter({}), null);
});

// ---- Third build (safety review 2 fixes), 2026-11-25 ----

const withStubs = async (fn) => {
  const realFetch = globalThis.fetch;
  const realLog = console.log;
  const out = [];
  let calls = 0;
  globalThis.fetch = () => { calls += 1; throw new Error("network refused in the test"); };
  console.log = (...a) => out.push(a.join(" "));
  try {
    await fn();
  } finally {
    globalThis.fetch = realFetch;
    console.log = realLog;
    process.exitCode = undefined;
  }
  return { text: out.join("\n"), calls };
};

test("[M4] the same-day guard refuses every writing mode on an earlier-day run file, before any call", async () => {
  const now = Date.parse("2026-11-25T18:00:00Z");
  assert.equal(P.runDayProblem({ startedAt: "2026-11-25T14:00:00Z" }, now), null, "today passes");
  assert.match(P.runDayProblem({ startedAt: "2026-11-24T14:00:00Z" }, now), /STOP \(same-day rule/);
  assert.match(P.runDayProblem(null, now), /no e2e-run\.json/);
  assert.equal(P.runDayProblem(null, now, { allowMissing: true }), null, "--e2e-sets may start the run");
  assert.match(P.runDayProblem({ startedAt: "2026-11-24T14:00:00Z", continuedOn: ["2026-11-25"] }, now), /STOP/, "a continuation needs the recorded ruling");
  assert.equal(P.runDayProblem({ startedAt: "2026-11-24T14:00:00Z", continuedOn: ["2026-11-25"], continuationRuling: "orchestrator: day 2" }, now), null);
  assert.equal(P.runDayProblem({ startedAt: "2026-11-26T03:30:00Z" }, Date.parse("2026-11-25T23:00:00Z")), null, "New York day, not UTC day");
  const script = await import("./create-test-records.mjs");
  clearRounds();
  writeRound("e2e-run.json", { startedAt: "2026-11-20T15:00:00.000Z" });
  try {
    for (const argv of [["--e2e-sets", "--only", "NYW"], ["--e2e-sets", "--only", "NYW", "--write"], ["--e2e-handmade"], ["--e2e-handmade", "--write"],
      ["--e2e-push", "E4-META"], ["--e2e-push", "E3-ENTER-W", "--part", "1", "--write"], ["--grad-permit-link", "--set", "COW", "--write"]]) {
      const { text, calls } = await withStubs(() => script.main(argv));
      assert.match(text, /STOP \(same-day rule, review 2 M4\): e2e-run\.json is from 2026-11-20/, argv.join(" "));
      assert.equal(calls, 0, `${argv.join(" ")}: no call`);
    }
    assert.match(script.writeDayProblem(), /2026-11-20/, "the one guard hs() calls before every write");
  } finally {
    clearRounds();
  }
});

test("[M5] workflowValue is per property: any other workflow-owned or gate property is refused", async () => {
  assert.deepEqual(P.workflowOwnedViolations("deal", { case_status: "Warm", dealname: "x" }, { allowed: { case_status: "10.2" } }), []);
  assert.equal(P.workflowOwnedViolations("deal", { case_status: "Warm", staffing_status: "x" }, { allowed: { case_status: "10.2" } }).length, 1, "a second owned property is refused");
  assert.equal(P.workflowOwnedViolations("bcba", { address: "a" }, { allowed: true }).length, 1, "no blanket pass");
  assert.match(P.workflowOwnedViolations("bt", { home_apt: "x", [P.RECORD_GATE]: "" }, { allowed: { [P.RECORD_GATE]: "x" } }).join(), /gate property is never allowed/);
  assert.match(P.workflowOwnedViolations("bt", { home_apt: "x" }, { allowed: { home_apt: "x" } }).join(), /not workflow-owned/);
  assert.match(P.workflowOwnedViolations("deal", { dealname: "x" }, { allowed: { case_status: "x" } }).join(), /stale allowance/);
  assert.match(P.workflowOwnedViolations("bt", { active_cases_count: "" }, { allowed: { active_cases_count: " " } }).join(), /no reason/);
  const { writeDoorProblems } = await import("./create-test-records.mjs");
  const patch = (props, workflowValue) => writeDoorProblems("PATCH", `/crm/v3/objects/${P.TYPES.bt}/1`, { properties: props }, { workflowValue });
  assert.match(patch({ active_cases_count: "" }, { email: "x" }).join(), /active_cases_count is set by a workflow/, "the door: an allowance for one property does not cover another");
  // LV-31 is produced through the source (no edit writes active_cases_count). U2-3 / U2-3b (record first, Zeke
  // 2026-11-25): the email is the script's own record value, blanked and restored on the hand-made record only.
  const src = P.flatEdits("E13-BLANK-SRC");
  for (const e of src.filter((x) => x.props)) assert.ok(!("active_cases_count" in e.props), e.row);
  // 12/02 Zeke (Q-058): U2-3 (BCBA) blanks and restores `ucaba_email_address`; U2-3b (BT/RBT) `email`.
  const srcProp = (e) => (e.handmade === "U2-3-B" ? "ucaba_email_address" : "email");
  assert.deepEqual(src.filter((e) => e.props && srcProp(e) in e.props).map((e) => `${e.handmade}:${typeof e.props[srcProp(e)] === "string" ? JSON.stringify(e.props[srcProp(e)]) : "before"}`),
    ["U2-3-B:\"\"", "U2-3b-T:\"\"", "U2-3-B:before", "U2-3b-T:before"]);
  assert.deepEqual(src.filter((e) => e.precondition).map((e) => `${e.handmade}:${e.precondition.property}:${e.precondition.want}`),
    ["LV-31-T:active_cases_count:set", "LV-31-T:active_cases_count:blank"]);
  assert.ok(!P.flatEdits("E13-BLANK-b").some((e) => /^U2-3/.test(e.row)) && !P.flatEdits("E13-BLANK-e").some((e) => e.row === "LV-31"));
  // The read-back: blank and set by a workflow, or the write stops.
  const own = "INTEGRATION 123";
  assert.deepEqual(P.preconditionProblems({ property: "email", want: "blank" }, "", [{ value: "", timestamp: "2", sourceType: "AUTOMATION_PLATFORM", sourceId: "9" }], own), []);
  assert.match(P.preconditionProblems({ property: "email", want: "blank" }, "a@b.c", [{ value: "a@b.c", timestamp: "1" }], own).join(), /not blank/);
  assert.match(P.preconditionProblems({ property: "active_cases_count", want: "blank" }, "0", [{ value: "0", timestamp: "1", sourceType: "AUTOMATION_PLATFORM" }], own).join(), /0, not blank/);
  assert.match(P.preconditionProblems({ property: "email", want: "blank" }, "", [{ value: "", timestamp: "2", sourceType: "INTEGRATION", sourceId: "123" }], own).join(), /this script's own source/);
  assert.match(P.preconditionProblems({ property: "active_cases_count", want: "set" }, "", [], own).join(), /blank: the workflow has not set it/);
  // The malformed legs stay held and say what ruling unblocks them.
  assert.equal(P.pushHolds("E11-FORCED-LV18-MAL", FILLED_GATE).filter((h) => h.hold === P.MALFORMED_EMAIL_HOLD).length, 4, "every malformed leg and its restore is held, whatever the GATE");
  assert.equal(P.pushHolds("E11-FORCED-LV18-MAL", FILLED_GATE).length, 4);
  assert.match(P.MALFORMED_EMAIL_HOLD, /UNBLOCKED BY: the client's ruling/);
});

test("[M2] the label-lag script refuses 5338681 / 5384589 in every mode and needs --cr-id for --restore --run", () => {
  const script = new URL("./test-cr-label-read-lag.mjs", import.meta.url).pathname;
  const run = (args) => spawnSync(process.execPath, [script, ...args], { env: { ...process.env, E2E_ROUNDS_DIR: ROUNDS }, encoding: "utf8" });
  for (const id of P.NEVER_TOUCH_CR_IDS) {
    for (const args of [["--part", "1"], ["--part", "2", "--run"], ["--part", "1", "--run"], ["--restore", "--run"], ["--restore"]]) {
      const r = run([...args, "--cr-id", id]);
      assert.equal(r.status, 1, `${args.join(" ")} --cr-id ${id}`);
      assert.match(r.stderr, /never touched/);
    }
  }
  for (const args of [["--restore", "--run"], ["--part", "2", "--run"], ["--part", "2"]]) assert.match(run(args).stderr, /--cr-id <this run's test employee> is required in every mode/, args.join(" "));
  assert.match(run(["--part", "2", "--contact", "5338681"]).stderr, /--contact is retired/);
});

test("[M3] --cr-id is accepted only when recorded for one of this run's records; an 'Azure Test' name alone is not enough", async () => {
  const now = Date.parse("2026-11-25T18:00:00Z");
  const runFile = { startedAt: "2026-11-25T15:00:00Z" };
  const setFiles = { NYW: { set: "NYW", ids: { bt1: "900004", bcba: "900002" } } };
  const state = { "NYW.bt1": { hsId: "900004", crId: "6100001", readAt: "2026-11-25T16:00:00Z" } };
  const ok = P.crIdBinding({ crId: "6100001", runFile, setFiles, hubspotState: state, now });
  assert.deepEqual(ok.problems, []);
  assert.deepEqual(ok.match, { key: "NYW.bt1", hsId: "900004", esids: ["900004", "6029417"] }, "after the swap the Workday ID is also accepted");
  assert.match(P.crIdBinding({ crId: "6100002", runFile, setFiles, hubspotState: state, now }).problems.join(), /not recorded as the CR ID/, "an Azure Test employee of another run");
  assert.match(P.crIdBinding({ crId: "6100001", runFile, setFiles, hubspotState: { "NYW.bt1": { ...state["NYW.bt1"], readAt: "2026-11-25T10:00:00Z" } }, now }).problems.join(), /not recorded/, "read before this run's start");
  assert.match(P.crIdBinding({ crId: "6100001", runFile, setFiles: { NYW: { set: "NYW", ids: { bt1: "111" } } }, hubspotState: state, now }).problems.join(), /not recorded/, "a different HubSpot record");
  assert.match(P.crIdBinding({ crId: "6100001", runFile: { startedAt: "2026-11-24T15:00:00Z" }, setFiles, hubspotState: state, now }).problems.join(), /same-day rule/);
  assert.match(P.crIdBinding({ crId: "5338681", runFile, setFiles, hubspotState: state, now }).problems.join(), /never touched/);
  assert.deepEqual(P.crIdBinding({ crId: "6200001", runFile, setFiles, handmadeIds: { "U2-3b-T": "77" }, hubspotState: { "HM.U2-3b-T": { hsId: "77", crId: "6200001", readAt: "2026-11-25T16:00:00Z" } }, now }).match,
    { key: "HM.U2-3b-T", hsId: "77", esids: ["77"] });
  // The scripts refuse an unbound --cr-id before any setting is read or any call is made.
  clearRounds();
  const lag = spawnSync(process.execPath, [new URL("./test-cr-label-read-lag.mjs", import.meta.url).pathname, "--part", "2", "--run", "--cr-id", "6100009"],
    { env: { ...process.env, E2E_ROUNDS_DIR: ROUNDS }, encoding: "utf8" });
  assert.match(lag.stdout, /STOPPED: no e2e-run\.json/);
  assert.match(lag.stdout, /CentralReach calls this run: 0/);
  const cr = await import("./check-cr-record.mjs");
  await assert.rejects(cr.main(["--fresh-label-read", "--cr-id", "6100009"]), /no e2e-run\.json/);
});

test("[S2] the push-log intent is on disk before the PATCH: a lost answer never causes a second Entered write", async () => {
  const { createIntentLog, writeWithIntent, pushPartPlan } = await import("./create-test-records.mjs");
  const saved = [];
  const entry = { push: "E3-ENTER-W", part: 1, at: "t", edits: [] };
  const log = createIntentLog(entry, (x) => saved.push(JSON.parse(JSON.stringify(x))));
  const first = P.editsToWrite("E3-ENTER-W", 1, { log: { entries: [] } }).edits[0];
  let sentWith = null;
  await assert.rejects(writeWithIntent(log, { idx: first.idx, row: first.row, target: P.targetKey(first), entry: true }, async () => {
    sentWith = saved.at(-1); // what was on disk when the PATCH went out
    throw new Error("answer lost");
  }), /answer lost/);
  assert.equal(sentWith.edits[0].status, "intent", "the intent was saved before the PATCH");
  assert.equal(entry.edits[0].status, "intent", "never marked done");
  const onDisk = { entries: [saved.at(-1)] };
  assert.equal(P.pendingIntents("E3-ENTER-W", onDisk).length, 1);
  const again = P.editsToWrite("E3-ENTER-W", 1, { log: onDisk });
  assert.ok(!again.edits.some((e) => e.idx === first.idx) && again.alreadyEntered.some((e) => e.idx === first.idx), "the Entered edit is never written again");
  // A pending non-Entered intent refuses the part until resolved by hand.
  const meta = P.editsToWrite("E4-META", 1, { log: { entries: [] } }).edits[0];
  const pending = { entries: [{ push: "E4-META", part: 1, edits: [{ idx: meta.idx, row: meta.row, target: "NYW.bt1", status: "intent", time: "t" }] }] };
  assert.ok(pushPartPlan("E4-META", 1, { allowed: new Set(), log: pending, su9: null }).problems.some((p) => /^PENDING INTENT E4-META/.test(p)));
  // A done write is marked done.
  const ok = await writeWithIntent(log, { idx: "9", row: "x", target: "y" }, async () => "fine");
  assert.equal(ok.rec.status, "done");
});

test("[S1] a creates-box or run FAIL after an Entered write stops the next Entered write", async () => {
  const { runPushEdits } = await import("./create-test-records.mjs");
  const edits = P.editsToWrite("E3-ENTER-W", 1, { log: { entries: [] } }).edits;
  assert.equal(edits.length, 4);
  const runWith = async (outcome) => {
    const applied = [];
    const r = await runPushEdits(edits, { apply: async (e) => { applied.push(e.idx); return { wrote: true, object: "bt", id: "1" }; },
      afterEntered: async () => P.enteredStopReason(outcome) });
    return { applied, r };
  };
  const tickFail = await runWith({ tick: { ok: false, detail: "not ticked" }, run: { ok: false } });
  assert.deepEqual(tickFail.applied, [edits[0].idx], "only the first Entered was written");
  assert.match(tickFail.r.stopped, /did not tick centralreach_creates_only/);
  assert.equal(tickFail.r.notWritten.length, 3);
  const noRun = await runWith({ tick: { ok: true }, run: { ok: false, detail: "no last_sync_at" } });
  assert.deepEqual(noRun.applied, [edits[0].idx]);
  assert.match(noRun.r.stopped, /no integration run seen/);
  const fine = await runWith({ tick: { ok: true }, run: { ok: true } });
  assert.equal(fine.applied.length, 4);
  assert.equal(fine.r.stopped, null);
});

test("[S3] no workday_id write without today's SU-9 PASS; a held test Workday ID stops for a new value", async () => {
  const now = Date.parse("2026-11-25T18:00:00Z");
  const pass = { at: "2026-11-25T15:00:00Z", pass: true, values: [...P.SU9_WORKDAY_VALUES], held: {} };
  assert.deepEqual(P.workdayWriteProblems({ home_apt: "x" }, null, now), []);
  assert.match(P.workdayWriteProblems({ workday_id: "7741953" }, null, now).join(), /no SU-9 PASS recorded today/);
  assert.match(P.workdayWriteProblems({ workday_id: "7741953" }, { ...pass, at: "2026-11-24T15:00:00Z" }, now).join(), /no SU-9 PASS recorded today/);
  assert.match(P.workdayWriteProblems({ workday_id: "7741953" }, { ...pass, pass: false, held: { "7741953": "1" } }, now).join(), /Just start a new test/);
  assert.match(P.workdayWriteProblems({ workday_id: "1234567" }, pass, now).join(), /not in today's SU-9 check/);
  assert.deepEqual(P.workdayWriteProblems({ workday_id: "7741953" }, pass, now), []);
  assert.deepEqual(P.workdayWriteProblems({ workday_id: "" }, pass, now), []);
  const { pushPartPlan } = await import("./create-test-records.mjs");
  assert.ok(pushPartPlan("E4-WD", 1, { allowed: new Set(), log: { entries: [] }, su9: null }).problems.some((p) => /SU-9/.test(p)), "E4-WD refused without SU-9");
  assert.ok(!pushPartPlan("E4-WD", 1, { allowed: new Set(), log: { entries: [] }, su9: { ...pass, at: new Date().toISOString() } }).problems.some((p) => /SU-9/.test(p)));
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id)) {
    const v = e.props?.workday_id;
    if (typeof v === "string" && /^\d{7}$/.test(v)) assert.ok(P.SU9_WORKDAY_VALUES.includes(v), `${id} ${e.row}: ${v} is checked by SU-9`);
  }
});

test("[Ruling e] NJ-B BT/RBT 1 is created by the poller inside WH-503; the window needs the operator's flag; LV-26 on HM-LV26", async () => {
  const part2 = P.pushParts("E5-BACKUP")[1].filter((e) => !e.manual);
  assert.ok(part2.some((e) => e.set === "NJB" && e.record === "bt1" && e.entry), "NJB BT/RBT 1 Entered inside the window");
  assert.ok(part2.every((e) => e.window === "WH-503"));
  assert.ok(!P.flatEdits("E6-LV26").some((e) => e.set === "NJB"));
  assert.ok(P.flatEdits("E6-LV26").some((e) => e.handmade === "HM-LV26" && e.entry));
  assert.ok(P.CHECKS["E5-BACKUP"].records.some((r) => r.set === "NJB" && r.record === "bt1"));
  const { pushPartPlan, parseArgs } = await import("./create-test-records.mjs");
  const plan = (windowsOpen) => pushPartPlan("E5-BACKUP", 2, { allowed: new Set(), log: { entries: [] }, windowsOpen, su9: null });
  assert.ok(plan([]).problems.some((p) => /^WINDOW WH-503 not confirmed open: pass --wh503-window-open/.test(p)));
  assert.ok(!plan(["WH-503"]).problems.some((p) => /^WINDOW/.test(p)));
  assert.deepEqual(parseArgs(["--e2e-push", "E5-BACKUP", "--wh503-window-open"]).windowsOpen, ["WH-503"]);
  assert.deepEqual(parseArgs(["--e2e-push", "E5-BACKUP"]).windowsOpen, []);
});

test("[12/02 Zeke] the NJ-B Case is a backup create only after the wait; one constant, the stamp read-back, WH-503 kept open", () => {
  // 12/02 Zeke: backup create wait, 60 minutes for now; the window is the wait plus one poll cycle.
  assert.equal(P.CASE_BACKUP_CREATE_WAIT_MINUTES, 60);
  assert.equal(P.BACKUP_WINDOW_MINUTES, P.CASE_BACKUP_CREATE_WAIT_MINUTES + P.POLL_CYCLE_MINUTES);
  assert.equal(P.CASE_BACKUP_CLOCK_PROPERTY, "entered_in_centralreach_at");
  assert.deepEqual(P.CASE_BACKUP_SOURCES, ["intakePoller", "dailySweep"]);
  // 12/02 Zeke: the NJB set's Case is created by the backup create (intakePoller or dailySweep), not at once by the poller.
  const njb = P.setById("NJB").createdBy;
  assert.doesNotMatch(njb, /poller \(Case/);
  assert.match(njb, /Case by the backup create \(intakePoller or dailySweep\)/);
  assert.match(njb, new RegExp(`entered_in_centralreach_at is ${P.CASE_BACKUP_CREATE_WAIT_MINUTES} min old`));
  // 12/02 Zeke: the NJ-B Case Entered edit names the expected gap (no run during the wait), so S1 does not stop part 2.
  const part2 = P.pushParts("E5-BACKUP")[1].filter((e) => !e.manual);
  const njbCase = part2.find((e) => e.set === "NJB" && e.record === "deal" && e.entry);
  assert.ok(njbCase && njbCase.window === "WH-503");
  assert.deepEqual(njbCase.expectsMissing.fields, ["client_id_number"]);
  assert.match(njbCase.expectsMissing.outcome, /skipped backup_create_not_due/);
  // 12/02 Zeke: the NJ-B BCBA and BT/RBT 1 Entered edits skip S1 too (the poller creates them inside WH-503).
  for (const record of ["bcba", "bt1"]) {
    const emp = part2.find((e) => e.set === "NJB" && e.record === record && e.entry);
    assert.ok(emp && emp.window === "WH-503", `NJB ${record} Entered inside the window`);
    assert.deepEqual(emp.expectsMissing.fields, ["employee_id"]);
    assert.match(emp.expectsMissing.outcome, /poller within one or two poll cycles.*E5-BACKUP check/);
  }
  assert.ok(["bcba", "bt1"].every((record) => P.CHECKS["E5-BACKUP"].records.some((r) => r.set === "NJB" && r.record === record)), "E5-BACKUP verifies both employees");
  // 12/02 Zeke: no "two poll cycles"; stamp read-back with STOP, a check before and after the wait, the window kept open.
  const text = P.PUSHES["E5-BACKUP"].edits.at(-1).manual;
  assert.equal(text, P.E5_BACKUP_WAIT_TEXT);
  assert.doesNotMatch(text, /two poll cycles/);
  assert.match(text, /read entered_in_centralreach_at on the NJ-B Case/);
  assert.match(text, /STOP if it is blank .* or date-only \/ exactly 00:00:00 UTC/);
  assert.match(text, new RegExp(`BEFORE THE WAIT .*before T \\+ ${P.CASE_BACKUP_CREATE_WAIT_MINUTES} min\\): \`e2e-check.sh E5-BACKUP-EARLY\``));
  assert.match(text, /reasonCode backup_create_not_due is acceptable evidence/);
  assert.match(text, new RegExp(`Keep WH-503 open until at least T \\+ ${P.BACKUP_WINDOW_MINUTES} min`));
  assert.match(text, new RegExp(`AFTER T \\+ ${P.BACKUP_WINDOW_MINUTES} min: \`e2e-check.sh E5-BACKUP\``));
  assert.match(text, /exactly one run from intakePoller or dailySweep .* operation create, outcome success/);
  assert.match(text, /client_id_number written/);
  assert.ok(text.indexOf("(d) AFTER") < text.indexOf("restores the secret at E5.4"), "the secret is restored only after the after-wait check");
});

test("[12/02 Zeke] S1 does not stop E5-BACKUP part 2 while the NJ-B Case waits for the backup create", async () => {
  const { runPushEdits } = await import("./create-test-records.mjs");
  const edits = P.editsToWrite("E5-BACKUP", 2, { log: { entries: [] } }).edits;
  const applied = [];
  const checked = [];
  // No run is seen within S1's 3 minutes on the NJ-B Case (backup create only after the wait) nor on the NJ-B
  // BCBA and BT/RBT 1 (12/02 Zeke: the poller, every 5 minutes, creates them inside WH-503).
  const r = await runPushEdits(edits, { apply: async (e) => { applied.push(e.idx); return { wrote: true, object: e.record === "deal" ? "deal" : "bt", id: "1" }; },
    afterEntered: async (e) => { checked.push(`${e.set} ${e.record}`); return e.set === "NJB" ? P.enteredStopReason({ tick: { ok: true }, run: { ok: false } }) : null; } });
  assert.equal(r.stopped, null);
  assert.equal(applied.length, edits.length, "every edit of part 2 written");
  assert.ok(!checked.some((c) => c.startsWith("NJB ")), "S1 skipped on every NJ-B Entered edit");
  assert.ok(["deal", "bcba", "bt1"].every((rec) => edits.some((e) => e.set === "NJB" && e.record === rec && e.entry)), "all three NJ-B Entered edits are in part 2");
});

test("[12/02 Zeke] checks before and after the wait; KQL windows cover the wait; the NJ-B Case steps come after E5-BACKUP", () => {
  const minutes = (since) => Number(/^(\d+)h$/.exec(since)[1]) * 60;
  // 12/02 Zeke: the negative check: a Case younger than the wait is not created (creates box ticked, no CR ID).
  assert.deepEqual(P.CHECKS["E5-BACKUP-EARLY"].records, [{ set: "NJB", record: "deal" }]);
  assert.deepEqual(P.CHECKS["E5-BACKUP-EARLY"].hubspot, [{ kind: "createsTickedNoCrId" }]);
  assert.equal(P.CHECKS["E5-BACKUP-EARLY"].step, "E5-BACKUP");
  assert.deepEqual(P.checkIds("E5-BACKUP-EARLY"), ["E5-BACKUP-EARLY"]);
  // 12/02 Zeke: the after-wait and retry windows cover the wait (unchanged 2h / 6h at 60 minutes).
  assert.ok(minutes(P.CHECKS["E5-BACKUP"].kql.since) >= P.CASE_BACKUP_CREATE_WAIT_MINUTES + 60);
  assert.ok(minutes(P.CHECKS["E5-BACKUP-EARLY"].kql.since) >= P.CASE_BACKUP_CREATE_WAIT_MINUTES);
  assert.ok(minutes(P.CHECKS["E5-RETRY"].kql.since) >= P.CASE_BACKUP_CREATE_WAIT_MINUTES + 300);
  assert.equal(P.CHECKS["E5-BACKUP"].kql.since, "2h");
  assert.equal(P.CHECKS["E5-RETRY"].kql.since, "6h");
  assert.ok(P.CHECKS["E5-BACKUP"].records.some((r) => r.set === "NJB" && r.record === "deal"));
  // 12/02 Zeke: U2-6, S8-3c and the E7-RULES / E10-FAIL checks need the NJ-B Case created by E5-BACKUP first.
  const at = (id) => P.RUN_ORDER.indexOf(id);
  assert.ok(at("E5-BACKUP") >= 0 && at("E5-BACKUP") < at("E7-RULES-c") && at("E5-BACKUP") < at("E10-FAIL"));
  assert.ok(P.flatEdits("E7-RULES-c").some((e) => e.set === "NJB" && e.record === "deal" && e.row === "U2-6"));
  assert.ok(P.flatEdits("E10-FAIL").some((e) => e.set === "NJB" && e.record === "deal" && e.row === "S8-3c"));
  // 12/02 Zeke: the KQL path proof accepts dailySweep as well as intakePoller and shows the operation.
  const kql = readFileSync(new URL("./kql/e2e-runs.kql", import.meta.url), "utf8");
  assert.match(kql, /source intakePoller or\n\/\/ dailySweep \(Case\)/);
  assert.match(kql, /backup_create_not_due/);
  assert.match(kql, /operation = kv\(text, "operation"\)/);
});

test("[Ruling a] U-28 runs after E11-RESTORE-A in its own push; the X01-1 BCBA Resigned move comes from an active stage", () => {
  assert.ok(!P.flatEdits("E11-ERR-A").some((e) => e.row === "U-28"));
  assert.ok(!P.flatEdits("E11-RESTORE-A").some((e) => e.set === "COW" && e.record === "bcba" && P.STAGE_PROPERTY.bcba in (e.props ?? {})));
  assert.equal(P.RUN_ORDER.indexOf("E11-TERM"), P.RUN_ORDER.indexOf("E11-RESTORE-A") + 1);
  const parts = P.pushParts("E11-TERM").map((p) => p.filter((e) => !e.manual).map((e) => e.row));
  assert.deepEqual(parts, [["U-28"], ["restore U-28"], ["X01-1, X07b-2"]]);
});

test("[S5] the SSN shape is refused with dots, spaces or embedded; planned values pass", () => {
  for (const v of ["123-45-6789", "123.45.6789", "123 45 6789", "123456789", "ssn 123-45-6789 here"]) assert.equal(P.writeViolations({ important_information: v }).length, 1, v);
  for (const v of ["212-555-1001", "+1 212.555.1021", "001 212 555 1003", "1000000010", "(973) 555-0601"]) assert.deepEqual(P.writeViolations({ important_information: v }), [], v);
});

test("[S7] integration-written properties are written only by their spec-approved pushes", () => {
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id)) {
    for (const prop of Object.keys(e.props ?? {}).filter((k) => P.INTEGRATION_WRITTEN.includes(k))) {
      assert.ok(P.APPROVED_SCRIPT_WRITES[prop]?.pushes.includes(id), `${id} ${e.row} writes ${prop} (not spec-approved)`);
    }
  }
  assert.deepEqual([...P.STAGE_PROPERTIES_SCRIPT_WRITES], ["dealstage", "hs_pipeline_stage"]);
});

// ---- Record first and NJ labels (Zeke 2026-11-25, build chat 4) ----

test("[Zeke 2026-11-25] record first: no planned write sets a Contact-synced employee field; the Contact legs are held in their own push", () => {
  for (const w of PLANNED.filter((x) => ["bcba", "bt"].includes(x.object))) {
    const synced = Object.keys(w.props).filter((p) => P.CONTACT_FED[w.object].includes(p));
    assert.deepEqual(synced, [], `${w.where} writes the read-only property sync ${synced.join(", ")}`);
  }
  const held = P.flatEdits("HELD-RECORD-FIRST");
  assert.deepEqual(held.map((e) => `${e.set}.${e.record} ${e.row}`), [
    "NYW.bcba NYW-U1 (BCBA Contact fields)", "NYW.bt1 NYW-U1, U2-5 (BT/RBT 1 Contact fields)", "NYW.bt2 NYW-T2-U1 (BT/RBT 2 Contact fields)",
    "COW.bcba COW-U1 (BCBA Contact fields)", "COW.bt1 COW-U1, U-33 (BT/RBT 1 Contact fields)", "COW.bt2 COW-T2-U1 (BT/RBT 2 Contact fields)",
    "NJW.bcba NJW-U1 (BCBA Contact fields)", "NJW.bt1 NJW-U1, U-33 (BT/RBT 1 Contact fields)", "NJW.bt2 NJW-T2-U1 (BT/RBT 2 Contact fields)",
    "NJB.bcba NJ-19", "NJB.bt1 NJ-9", "NJW.bt1 U-39, restore U-39", "NJW.bt1 BT-084, restore BT-084", "COW.bt2 BT-088, restore BT-088", "NYW.bcba U2-7b"]);
  for (const e of held) {
    assert.ok(!e.props, `${e.row}: a held leg writes nothing`);
    assert.match(e.hold, /^HELD \(record first, Zeke 2026-11-25\).*UNBLOCKED BY: Zeke's ruling/, e.row);
  }
  assert.deepEqual(P.pushHolds("HELD-RECORD-FIRST", FILLED_GATE).length, held.length, "held whatever the GATE");
  // The pushes that carried those legs are no longer held by them.
  for (const id of ["E7-RULES-c", "E11-ERR-A", "E11-RESTORE-A", "E12-RESTORE", "E13-BLANK-b"]) assert.deepEqual(P.pushHolds(id, FILLED_GATE), [], id);
  // U1 writes the employee email on the record (the U1 email no longer travels through a Contact).
  for (const s of P.W_SETS) for (const r of ["bcba", "bt1", "bt2"]) {
    const e = P.flatEdits("E4-U1W").find((x) => x.set === s && x.record === r && x.props);
    const name = r === "bcba" ? "ucaba_email_address" : "email"; // 12/02 Zeke (Q-058): the BCBA primary-email source
    assert.equal(e.props[name], P.createValues(s)[r][name].replace("@", "_u1@"), `${s}/${r} U1 ${name}`);
  }
  assert.ok(!P.CHECKS["E4-U1W"].hubspot.some((h) => h.property === "email"), "no mirror source check on the script-written email");
});

test("[Zeke 2026-11-25] NJ sets: no Aetna / Cigna in the sandbox credential plans; G0-12 statuses filled; NJW U1 payor step dropped", () => {
  for (const s of ["NJW", "NJB"]) {
    for (const plan of [P.CREDENTIAL_PLAN(s), P.CREDENTIAL_PLAN_U1(s)].filter(Boolean)) {
      assert.ok(!plan.nj_insurance_labels.some((o) => /aetna|cigna/i.test(o)), `${s}: ${plan.nj_insurance_labels}`);
    }
  }
  assert.deepEqual(P.CREDENTIAL_PLAN("NJW").nj_insurance_labels, ["MCD-NJ", "Horizon-NJ"]);
  assert.deepEqual(P.CREDENTIAL_PLAN("NJB").nj_insurance_labels, ["MCD-NJ"]);
  assert.deepEqual(P.GATE.payorStatusPlan.NJW, { create: { nj_medicaid__status: "Credentialed", nj_horizon__status: "Credentialed" }, u1: null });
  assert.deepEqual(P.GATE.payorStatusPlan.NJB, { create: { nj_medicaid__status: "Credentialed" }, u1: null });
  // NYW / COW payor values unchanged.
  assert.deepEqual(P.GATE.payorStatusPlan.NYW.create, { ny_medicaid__status: "Credentialing", ny_cigna__status: "Credentialed", ny_carelon__status: "Credentialed",
    nj_medicaid__status: "Credentialed", nj_horizon__status: "Credentialed" });
  assert.deepEqual(P.GATE.payorStatusPlan.COW.create, { enrollment_status__ny_aetna: "Credentialed", co_medicaid__status: "Credentialed", co_cigna__status: "Credentialed",
    co_carelon__status: "Credentialed", nj_medicaid__status: "Credentialed" });
  const bcbaU1 = (s) => P.flatEdits("E4-U1W").find((e) => e.set === s && e.record === "bcba" && e.props);
  assert.ok(!("$payorU1" in bcbaU1("NJW").props), "NJW: the U1 credential list equals create (no-op): dropped");
  assert.ok(bcbaU1("NYW").props.$payorU1 && bcbaU1("COW").props.$payorU1, "NYW / COW keep the U1 payor step");
  // The plan's own label table knows both NJ spellings (as src does since 2026-11-25).
  assert.deepEqual([P.CREDENTIAL_LABELS.nj_insurance_labels["Aetna-NJ"], P.CREDENTIAL_LABELS.nj_insurance_labels["Cigna-NJ"]], [EL.AETNA, EL.CIGNA]);
});

test("[Zeke 2026-11-25] fresh re-run: new rounds for the sets made Contact-first tonight; old round files are never a target", async () => {
  assert.deepEqual(P.SETS.map((s) => `${s.id}:${s.round}`), ["NYW:13", "COW:11", "NJW:6", "NJB:3"]);
  for (const s of P.SETS) assert.equal(P.STATES[P.slotOfRound(s.round)].name, s.state, `${s.id}: same state slot`);
  assert.ok(!P.E2E_ROUNDS.includes(10) && !P.E2E_ROUNDS.includes(8), "rounds 10 and 8 (Contact-first, never entered) are not this run's");
  assert.equal(P.createValues("NYW").deal.dealname, "CR Azure Test R13");
  assert.equal(P.createValues("COW").bcba.bcba_name, "Zeke Swanson Bcba Azure Test Round Eleven");
  assert.equal(P.handmadeProps("CR-400-B").last_name, "Swanson BCBA Azure Test R13 HM #400");
  const script = await import("./create-test-records.mjs");
  clearRounds();
  try {
    writeRound("round-10.json", { set: "NYW", ids: { deal: "68722016142" } });
    writeRound("round-8.json", { set: "COW", ids: { deal: "68724886089" } });
    assert.equal(script.resolveTarget({ set: "NYW", record: "deal" }).id, null, "the old NYW round file is not read");
    assert.equal(script.allowedPushIds().size, 0, "no old record is a push target");
  } finally {
    clearRounds();
  }
});

test("workflow ticks: an AUTOMATION_PLATFORM enrolment entry counts as a workflow write; an API or script write does not", async () => {
  const { byWorkflow } = await import("./create-test-records.mjs");
  assert.equal(byWorkflow({ sourceType: "AUTOMATION_PLATFORM", sourceId: "enrollmentId:3005965071431;actionExecutionIndex:0" }, "1936103012"), true);
  assert.equal(byWorkflow({ sourceType: "WORKFLOWS", sourceId: "1936103012" }, "1936103012"), true);
  assert.equal(byWorkflow({ sourceType: "INTEGRATION", sourceId: "61797839" }, "1936103012"), false);
  assert.equal(byWorkflow({ sourceType: "CRM_UI", sourceId: "userId:1" }, "1936103012"), false);
  assert.equal(byWorkflow(undefined, "1936103012"), false);
});

test("[12/02 Zeke] B4 reads ucaba_email_address (Q-058); blank BCBA personal_email keeps 138069 (U2-7a); 1131825 on every BT/RBT, never a BCBA (Q-052)", () => {
  for (const s of P.SETS) {
    const v = P.createValues(s.id);
    assert.ok(P.isValidEmail(v.bcba.ucaba_email_address), `${s.id}: the BCBA create fills ucaba_email_address`);
    const b4 = rowsOf(s.id, "bcba", "create").B4[0];
    assert.deepEqual([b4.want, b4.src], [v.bcba.ucaba_email_address, ["bcba.ucaba_email_address"]], `${s.id} B4 source`);
    assert.ok(!want(rowsOf(s.id, "bcba", "create"), "BL8").includes(EL.BT_RBT) && rowsOf(s.id, "bcba", "create").BL8[0].group.includes(EL.BT_RBT), `${s.id} BCBA never holds 1131825`);
    for (const r of s.bt2Pushed ? ["bt1", "bt2"] : ["bt1"]) assert.deepEqual(want(rowsOf(s.id, r, "create"), "TL4"), [EL.ALL_EMPLOYEES, EL.BT_RBT, EL.CLINICAL], `${s.id} ${r} TL4`);
  }
  assert.equal(P.LABELS.employee.btRbt, EL.BT_RBT);
  assert.match(P.createRequirementProblems("bcba", { ...P.createValues("NYW").bcba, ucaba_email_address: "" }).join(), /ucaba_email_address missing/);
  assert.match(P.entryRequirementProblems("bcba", { [P.RECORD_GATE]: "true", first_name: "a", last_name: "b", email: "a@b.co", ucaba_email_address: "" }).join(), /ucaba_email_address missing/);
  assert.deepEqual([P.handmadeProps("NJ-5").ucaba_email_address, P.isValidEmail(P.handmadeProps("NJ-5").email)], ["", true], "NJ-5 blanks the source, email stays");
  const u2 = P.flatEdits("E13-BLANK-b").find((e) => e.row === "U2-7a");
  assert.equal(u2.props.personal_email, "");
  assert.equal(want(rowsOf("NYW", "bcba", "E13-BLANK-b"), "B9"), P.U1("NYW").bcba.personal_email, "U2-7a: 138069 kept (the U1 value), not cleared");
});
