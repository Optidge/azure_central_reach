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

test("[Zeke 2026-11-25][12/04] no employee create carries workday_id (except the rows about one); employees record first with their email, no employee Contact; Guardian first", async () => {
  const aboutWorkday = (w) => P.HANDMADE[w.where.match(/^HM (\S+)$/)?.[1]]?.workdayAtCreate;
  for (const w of PLANNED.filter((x) => x.atCreate && ["bcba", "bt"].includes(x.object) && !aboutWorkday(x))) assert.ok(!("workday_id" in w.props), `${w.where} creates with workday_id`);
  assert.deepEqual(Object.keys(P.HANDMADE).filter((k) => P.HANDMADE[k].workdayAtCreate).sort(), ["HM-DUPWD-B", "HM-DUPWD-T"], "12/04 rule 9: only the duplicate-Workday rows");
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
    // Coverage fix 12/11: Q8-4b-T carries a malformed email (the unreadable negative), not a blank one.
    if (h.extra && "email" in h.extra) assert.equal(P.handmadeProps(k).email, h.extra.email, `${k}: its own email value is the negative`);
    else if (h.expectsMissing?.fields.includes("email")) assert.equal(P.handmadeProps(k).email, "", `${k}: the blank email is the negative`);
    else assert.match(P.handmadeProps(k).email, new RegExp(`^zeke\\+${h.object}_hm_${h.letter.toLowerCase()}_azure_test_\\d+_1216@optidge\\.com$`), `${k} has its own email on the record`);
  }
  assert.equal(P.handmadeContactProps, undefined, "no hand-made employee Contact");
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  const handmadeWrite = src.slice(src.indexOf("for (const { key, h, p } of ready)"), src.indexOf("Hand-made records saved"));
  assert.doesNotMatch(handmadeWrite, /createTracked\("contact", (?!h\.guardian)/, "hand-made: the only Contact created is a Case's Guardian (G-5)");
  const createSet = src.slice(src.indexOf("async function createSet"), src.indexOf("async function readBackSet"));
  assert.doesNotMatch(createSet, /associate\(OBJECT_TYPE\[object\]/, "no employee Contact association");
  assert.match(createSet, /associate\(TYPES\.deal, out\.ids\.deal, TYPES\.contact, out\.ids\.guardianContact/, "the Guardian is still associated to the Case");
  // 12/04: every employee create ends success with a blank last_sync_error and External System ID = HubSpot ID.
  assert.deepEqual(P.EMPLOYEE_CREATE_OUTCOME, { status: "success", reasonText: "", externalSystemId: "the HubSpot record ID (hs_object_id)" });
  for (const s of P.SET_IDS) for (const r of ["bcba", "bt1"]) assert.equal(P.externalIdOf(s, r, "123"), "123");
  // The Workday IDs are set by update pushes, in the 12/04 format (7 digits starting 1 or 2).
  const wd = P.flatEdits("E4-WD").filter((e) => e.props?.workday_id).map((e) => `${e.set}.${e.record}=${e.props.workday_id}`);
  assert.deepEqual(wd.sort(), ["COW.bcba=1391658", "COW.bt1=2572936", "NYW.bcba=1774195", "NYW.bt1=2602941"]);
  for (const x of wd) assert.match(x.split("=")[1], P.WORKDAY_ID_FORMAT);
});

test("[Zeke 2026-11-25] Contact-fed fields are never written on the object (except spec-listed edits)", () => {
  for (const w of PLANNED) {
    const fed = Object.keys(w.props).filter((p) => (P.CONTACT_FED[w.object] ?? []).includes(p));
    if (!fed.length) continue;
    // M5: only an edit whose workflowValue names that exact property (the malformed-email legs no longer write a Contact-fed value).
    for (const f of fed) assert.ok(w.edit?.workflowValue?.[f], `${w.where} writes Contact-fed ${f}`);
  }
  // Record first: the employee email is the script's own value; the Contact-synced fields stay refused.
  assert.deepEqual(P.workflowOwnedViolations("bcba", { email: "x@y.z" }), []);
  assert.deepEqual(P.workflowOwnedViolations("bt", { email: "x@y.z" }), []);
  assert.ok(P.workflowOwnedViolations("bcba", { address: "1" }).length === 1);
  assert.ok(P.workflowOwnedViolations("bt", { employee_phone: "1" }).length === 1);
  // B3 (Zeke 12/16): phone_number (writable) on every BCBA create, never employee_phone (read-only mirror); create only.
  assert.equal(P.BCBA_CREATE_PHONE, "phone_number");
  for (const s of P.SET_IDS) {
    assert.ok(P.createValues(s).bcba.phone_number, `${s}/bcba: B3 phone at create`);
    assert.ok(!("employee_phone" in P.createValues(s).bcba), `${s}/bcba: employee_phone is never written`);
  }
  assert.match(P.createRequirementProblems("bcba", { ...P.createValues("NYW").bcba, phone_number: "" }).join(), /phone_number missing or wrong \(B3/);
  assert.ok(P.REQUIRED_CREATE_PROPERTIES.bcba.includes("phone_number"), "read-only at create = STOP, named");
  assert.deepEqual(P.writeViolations({ phone_number: "1" }, { atCreate: false, object: "bcba" }).filter((x) => /create only/.test(x)).length, 1, "an update refuses it");
  assert.deepEqual(P.writeViolations({ phone_number: "1", sandbox_test_field: "true" }, { atCreate: true, object: "bcba" }).filter((x) => /create only/.test(x)), []);
  // W1 12/16 (HTTP 400 INVALID_PHONE_NUMBER): HubSpot's format '+18884827768' or '+18884827768 ext 123'; same 10 digits as MAN-B7.
  assert.deepEqual(Object.fromEntries(P.W_SETS.concat("NJB").map((s) => [s, P.createValues(s).bcba.phone_number])),
    { NYW: "+12125551304", COW: "+13035551104 ext 7", NJW: "+19735550604", NJB: "+19735550304" });
  for (const s of P.SET_IDS) {
    const v = P.createValues(s).bcba.phone_number;
    assert.match(v, P.HUBSPOT_PHONE_FORMAT, `${s}/bcba phone_number in HubSpot's format`);
    assert.equal(P.phoneDigits(v), P.phoneDigits(P.bcbaContactB7(s).phone), `${s}/bcba: the B7 Contact digits (BF-17 PhoneCell)`);
  }
  for (const bad of ["+1 212.555.1304", "303-555-1104 ext 7", "(973) 555-0604", "+12125551304 x7"]) {
    assert.equal(P.writeViolations({ phone_number: bad, sandbox_test_field: "true" }, { atCreate: true, object: "bcba" }).filter((x) => /HubSpot's phone format/.test(x)).length, 1, bad);
  }
  assert.deepEqual(P.writeViolations({ phone_number: "+13035551104 ext 7", sandbox_test_field: "true" }, { atCreate: true, object: "bcba" }).filter((x) => /phone format/.test(x)), []);
});

test("[E2E rule 4][G-1] no planned write holds a gate box; the guard refuses one", () => {
  for (const w of PLANNED) for (const box of P.GATE_BOXES) assert.ok(!(box in w.props), `${w.where} holds ${box}`);
  assert.equal(P.writeViolations({ centralreach_creates_only: "true" }).length, 1);
  assert.equal(P.writeViolations({ centralreach_updates_only: "" }).length, 1);
});

test("[E2E rule 4][M2][Zeke 12/15] sandbox_test_field: true at every create (no exception); never true on an existing record; one untick", () => {
  // 12/15 (Zeke: "every single record gets this field set ... Sandbox Test Field is equal to True"): the U-45a records are removed.
  // Zeke 12/17 (CK-22, TK-02): the two record-gate negatives are the only exception, created with the field left out.
  const gateNegative = (w) => P.isRecordGateNegative(w.where.replace(/^HM /, ""));
  for (const w of PLANNED.filter((x) => x.atCreate && x.object !== "contact" && !gateNegative(x))) assert.equal(w.props[P.RECORD_GATE], "true", w.where);
  for (const w of PLANNED.filter((x) => x.atCreate && !gateNegative(x))) assert.deepEqual(P.createRecordGateProblems(w.object, w.props), [], w.where);
  assert.deepEqual(PLANNED.filter((x) => x.atCreate && gateNegative(x)).map((w) => [w.where, P.RECORD_GATE in w.props]), [["HM RG-NEG-C", false], ["HM RG-NEG-T", false]]);
  assert.ok(!Object.keys(P.HANDMADE).some((k) => /^U-45a/.test(k)), "U-45a records removed");
  assert.ok(!P.PUSHES["E6-U45"], "push E6-U45 removed");
  assert.equal(P.ARCHIVE_AFTER_LAST_CHECK, undefined, "ARCHIVE_AFTER_LAST_CHECK removed with U-45a-T");
  const gateEdits = PLANNED.filter((w) => !w.atCreate && P.RECORD_GATE in w.props);
  // 12/11 pruning: E6-U45U (the one forced untick, U-45 race leg) is removed: no planned write unticks the record gate.
  assert.deepEqual(gateEdits.map((w) => [w.push, P.targetKey(w.edit), w.props[P.RECORD_GATE], Boolean(w.edit.forcedRecordGateUntick)]), []);
  assert.equal(P.writeViolations({ [P.RECORD_GATE]: "true" }).length, 1, "re-tick refused");
  assert.equal(P.writeViolations({ [P.RECORD_GATE]: "true" }, { forcedRecordGateUntick: true }).length, 1, "re-tick refused even when forced");
  assert.equal(P.writeViolations({ [P.RECORD_GATE]: "" }).length, 1, "an untick outside E6-U45U refused");
  assert.equal(P.writeViolations({ [P.RECORD_GATE]: "" }, { forcedRecordGateUntick: true }).length, 0);
  assert.equal(P.writeViolations({ [P.RECORD_GATE]: "true" }, { atCreate: true }).length, 0);
});

test("[Zeke 12/15] guard: a Case, BCBA or BT/RBT create body without sandbox_test_field = \"true\" is refused (plan and write door)", async () => {
  for (const object of ["deal", "bcba", "bt"]) {
    for (const bad of [{}, { [P.RECORD_GATE]: "" }, { [P.RECORD_GATE]: "false" }, { [P.RECORD_GATE]: "yes" }]) {
      assert.equal(P.createRecordGateProblems(object, bad).length, 1, `${object} ${JSON.stringify(bad)}`);
      assert.match(P.writeViolations(bad, { atCreate: true, object }).join(), /Sandbox Test = True/, `${object} ${JSON.stringify(bad)}`);
    }
    assert.deepEqual(P.createRecordGateProblems(object, { [P.RECORD_GATE]: " true " }), []);
    assert.deepEqual(P.writeViolations({ [P.RECORD_GATE]: "true" }, { atCreate: true, object }), []);
  }
  assert.deepEqual(P.createRecordGateProblems("contact", {}), [], "a Guardian Contact has no such property");
  const { writeDoorProblems, handmadePlan } = await import("./create-test-records.mjs");
  // The one create door (hs() -> writeDoorProblems): every create path (sets, hand-made, SDI, WALK-C, PH-*, CR-400, DUPWD,
  // negatives, push creates) goes through it.
  for (const object of ["deal", "bcba", "bt"]) {
    const path = `/crm/v3/objects/${P.TYPES[object]}`;
    assert.match(writeDoorProblems("POST", path, { properties: { first_name: "x" } }).join(), /Sandbox Test = True/, `${object} create without the field`);
    assert.doesNotMatch(writeDoorProblems("POST", path, { properties: { [P.RECORD_GATE]: "true" } }).join(), /Sandbox Test/, `${object} create with the field`);
  }
  assert.deepEqual(writeDoorProblems("POST", `/crm/v3/objects/${P.TYPES.contact}`, { properties: { firstname: "x" } }), [], "a Guardian create");
  assert.match(writeDoorProblems("POST", "/crm/v3/objects/2-99999", { properties: { [P.RECORD_GATE]: "true" } }).join(), /unknown object type/);
  // An update is not a create: no Sandbox Test requirement on a PATCH body (re-tick stays refused separately).
  assert.deepEqual(writeDoorProblems("PATCH", `/crm/v3/objects/${P.TYPES.bt}/1`, { properties: { home_apt: "x" } }), []);
  // Every hand-made plan passes the guard (no record is created without the field).
  for (const k of Object.keys(P.HANDMADE)) assert.ok(!handmadePlan(k, { su9: null }).problems.some((x) => /Sandbox Test/.test(x)), k);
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

// 12/16 (E3-ENTER-HM part 4 refused at 00:50Z): hs_pipeline 855656544 (the BCBA pipeline, added by withPipeline) had the
// SSN shape. A pipeline / stage property passes only with a known pipeline / stage ID; every other value keeps rule 3.
test("[E2E spec 10.1, 12/16] rule 3: a known pipeline / stage ID passes in its own property only; an SSN shape anywhere else is refused", async () => {
  // The refused body, as sent at 00:50Z, and its BT/RBT twin.
  assert.deepEqual(P.writeViolations({ hs_pipeline_stage: P.STAGES.bcbaDisqualified, hs_pipeline: P.OBJECT_PIPELINE.bcba }, { object: "bcba" }), []);
  assert.deepEqual(P.writeViolations({ hs_pipeline_stage: P.STAGES.btTerminated, hs_pipeline: P.OBJECT_PIPELINE.bt }, { object: "bt" }), []);
  const { writeDoorProblems } = await import("./create-test-records.mjs");
  assert.deepEqual(writeDoorProblems("PATCH", `/crm/v3/objects/${P.TYPES.bcba}/69154462786`,
    { properties: { hs_pipeline_stage: "1275697163", hs_pipeline: "855656544" } }), [], "the 00:50Z PATCH passes the door");
  for (const id of Object.values(P.OBJECT_PIPELINE)) for (const p of ["hs_pipeline", "pipeline"]) assert.deepEqual(P.writeViolations({ [p]: id }), [], `${p} ${id}`);
  for (const id of Object.values(P.STAGES).filter((v) => v !== "none")) for (const p of ["dealstage", "hs_pipeline_stage"]) assert.deepEqual(P.writeViolations({ [p]: id }), [], `${p} ${id}`);
  const ssn = (props) => P.writeViolations(props).filter((x) => /SSN shape \(rule 3, refused\)/.test(x)).length;
  // A real SSN-shaped value in a normal text property is still refused, in every shape (S5).
  for (const v of ["123-45-6789", "123456789", "123 45 6789", "123.45.6789", "note 123-45-6789"]) {
    for (const p of ["important_information", "home_apt", "description", "medicaid_id__ny"]) assert.equal(ssn({ [p]: v }), 1, `${p} ${v}`);
  }
  // The pipeline IDs themselves are not exempt outside the pipeline property (by value AND property, never by value alone).
  for (const id of ["855656544", "822050166"]) for (const p of ["important_information", "home_apt", "phone", "dealstage", "hs_pipeline_stage"]) assert.equal(ssn({ [p]: id }), 1, `${p} ${id}`);
  // The pipeline / stage properties are not exempt by name: an unknown 9-digit or SSN-shaped value is refused there.
  for (const p of ["hs_pipeline", "pipeline", "hs_pipeline_stage", "dealstage"]) for (const v of ["123456789", "123-45-6789", " 855656544x"]) assert.equal(ssn({ [p]: v }), 1, `${p} ${v}`);
  assert.deepEqual(P.SSN_SHAPE_EXEMPT_PROPERTIES, ["hubspot_owner_id"], "no new by-name exemption");
});

test("[E2E spec 10.1, 12/16] every planned write, with $stage / $open resolved and the pipeline added, passes rule 3", async () => {
  const W = await import("./stage-walk.mjs");
  const staticValue = (raw) => (raw === null || typeof raw !== "object" ? raw
    : "$stage" in raw ? P.STAGES[raw.$stage] : "$open" in raw ? P.GATE.open[raw.$open] : "$caseStatus" in raw ? raw.$caseStatus : undefined);
  const resolvedProps = (object, props) => P.withPipeline(object, Object.fromEntries(Object.entries(props ?? {})
    .filter(([k]) => !k.startsWith("$")).map(([k, v]) => [k, staticValue(v)]).filter(([, v]) => typeof v === "string")));
  const walks = Object.entries(W.WALK_PLANS).flatMap(([w, plan]) => plan.steps.flatMap((st) => [
    { where: `WALK ${w} ${st.n}`, object: "deal", props: st.route === "API" ? { dealstage: { $stage: st.stageKey } } : st.props },
    ...(st.setup ? [{ where: `WALK ${w} ${st.n} set-up`, object: "deal", props: st.setup }] : [])]));
  const payor = Object.entries(P.GATE.payorStatusPlan).flatMap(([s, plan]) => Object.entries(plan).filter(([, m]) => m).map(([k, m]) => ({ where: `payor ${s}.${k}`, object: "bcba", props: m })));
  const nine = new Set();
  let pipelineWrites = 0;
  for (const w of [...PLANNED, ...walks, ...payor]) {
    const props = resolvedProps(w.object, w.props);
    assert.deepEqual(P.writeViolations(props).filter((x) => /SSN shape/.test(x)), [], w.where);
    for (const [k, v] of Object.entries(props)) if (P.SSN_VALUE.test(v.trim())) nine.add(`${k}=${v}`);
    if ("hs_pipeline" in props) pipelineWrites += 1;
  }
  // The only 9-digit values the plan writes: the record owners (exempt by name, spec 10.1) and the two pipeline IDs.
  assert.deepEqual([...nine].filter((x) => !x.startsWith("hubspot_owner_id=")).sort(), ["hs_pipeline=822050166", "hs_pipeline=855656544"]);
  assert.ok(pipelineWrites >= 16, `BCBA / BT/RBT stage edits carrying their pipeline: ${pipelineWrites}`);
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
    "E13-BLANK-d:NJW.deal:case_status", "E4-U1W:COW.deal:case_status", "E4-U1W:NJW.deal:case_status", "E4-LB13:COW.deal:case_status",
    "E7-RULES-c:NJW.deal:case_status", "E7-RULES-d:NJW.deal:case_status", "E7-RULES-d:NYW.deal:case_status",
    // FIX PASS M2 / M3 / M5: LB13-COLD; the scripted credential legs (BL6-U2, CRED-RM); NY-W U1 writes no case_status.
    "E4-BL6U2:NJW.bcba:nj_insurance_labels+co_insurance_labels", "E4-BL6U2-RESTORE:NJW.bcba:nj_insurance_labels+co_insurance_labels",
    "E4-CREDRM:NYW.bcba:ny_insurance_labels", "E4-CREDRM:COW.bcba:ny_insurance_labels+co_insurance_labels"].sort());
  // No edit names a workflowValue it does not write, and no gate property is ever allowed.
  for (const w of PLANNED.filter((x) => x.edit?.workflowValue)) assert.deepEqual(P.workflowOwnedViolations(w.object, w.props, { allowed: w.edit.workflowValue }), [], w.where);
  for (const w of PLANNED.filter((x) => !x.atCreate)) assert.ok(!("staffing_status" in w.props), `${w.where} writes staffing_status`);
  for (const p of P.CREDENTIAL_PROPERTIES) assert.ok(PLANNED.every((w) => !(p in w.props) || ["E4-BL6U2", "E4-BL6U2-RESTORE", "E4-CREDRM"].includes(w.push)),
    `${p} is written only by the 12/14 scripted credential legs (payor workflow otherwise)`);
});

test("[E2E rule 5] every push target is a record of this run's set or hand-made files", () => {
  const known = new Set([...Object.keys(P.HANDMADE), ...Object.keys(P.PUSH_CREATED), ...Object.keys(P.HANDMADE).map((k) => `${k}-guardian`)]);
  const targets = (e) => [e, ...[e.setLabels, e.addLabels, e.removeLabels].filter(Boolean).map((a) => (typeof a.to === "string" ? { set: e.set, record: a.to } : a.to))];
  for (const id of P.RUN_ORDER) {
    for (const e of P.flatEdits(id).filter((x) => !x.manual && !x.create && !x.hold)) {
      for (const t of targets(e)) {
        if (t.set) {
          assert.ok(P.SET_IDS.includes(t.set), `${id}: set ${t.set}`);
          assert.ok(["deal", "bcba", "bcba2", "bt1", "bt2", "guardianContact", "bt1Contact", "bt2Contact", "bcbaContact"].includes(t.record), `${id}: record ${t.record}`); // PHASE C: MC-T; FIX PASS M2: MAN-B7
        } else assert.ok(known.has(t.handmade ?? t.created), `${id}: target ${JSON.stringify(t)} is not a run record`);
      }
    }
  }
});

test("[Zeke 12/15] Case entry guard: a Case meant to sync carries enter_in_central_reach = Yes (create body or its Entered edit); the rest is on CASE_ENTRY_OPEN", async () => {
  assert.deepEqual(P.caseEntryProblems(), [], "every Case the plan creates or edits passes the guard");
  for (const v of ["Yes", "CDE;Yes", "Yes;Insurance Card(s)", " Yes "]) assert.ok(P.caseEntryIsYes(v), v);
  for (const v of ["", "No", "Insurance Card(s)", "Yes please", null]) assert.ok(!P.caseEntryIsYes(v), String(v));
  assert.deepEqual(P.caseCreateEntryProblems({}), [], "no entry property: entered later by its push (checked plan-wide)");
  assert.deepEqual(P.caseCreateEntryProblems({ [P.ENTRY.deal]: "CDE;Yes" }), []);
  for (const bad of ["", "No", "Insurance Card(s)"]) assert.match(P.caseCreateEntryProblems({ [P.ENTRY.deal]: bad }).join(), /meant to sync carries Yes/, bad);
  const { writeDoorProblems } = await import("./create-test-records.mjs");
  const caseCreate = (entry) => writeDoorProblems("POST", `/crm/v3/objects/${P.TYPES.deal}`, { properties: { [P.RECORD_GATE]: "true", [P.ENTRY.deal]: entry } });
  assert.match(caseCreate("No").join(), /meant to sync carries Yes/, "the write door refuses a non-Yes Case create body");
  assert.doesNotMatch(caseCreate("Yes").join(), /meant to sync/);
  assert.doesNotMatch(writeDoorProblems("PATCH", `/crm/v3/objects/${P.TYPES.deal}/1`, { properties: { [P.ENTRY.deal]: "" } }).join(), /meant to sync/, "an update leg is judged by the plan guard, not the door");
  // The OPEN list (Zeke decides; nothing removed): records never Entered and legs that write blank or no Yes.
  assert.deepEqual(Object.keys(P.CASE_ENTRY_OPEN.records), ["HM.G-5", "HM.LV-31-C"]);
  assert.deepEqual(Object.keys(P.CASE_ENTRY_OPEN.legs), ["U-18", "U-20", "R2-30 (stop rule 2)", "X01-4 (stop rule 2)"]);
  // Where Yes is set: the set Cases by their Entered edit (E3-ENTER-W; NJ-B at E5.3 a), WALK-C and the SDI Cases in the create body.
  const enteredBy = (key) => P.RUN_ORDER.find((id) => P.flatEdits(id).some((e) => e.entry && P.targetKey(e) === key && P.caseEntryIsYes(e.props?.[P.ENTRY.deal])));
  assert.deepEqual(P.SET_IDS.map((sId) => [sId, enteredBy(`${sId}.deal`)]), [["NYW", "E3-ENTER-W"], ["COW", "E3-ENTER-W"], ["NJW", "E3-ENTER-W"], ["NJB", "E5-BACKUP"]]);
  for (const k of Object.keys(P.HANDMADE).filter((x) => P.HANDMADE[x].object === "deal" && (x === "WALK-C" || /^SDI-/.test(x)))) assert.ok(P.caseEntryIsYes(P.handmadeProps(k)[P.ENTRY.deal]), `${k}: Yes in the create body`);
  // The guard runs before any write: pushPartPlan, handmadePlan and setPlan carry its problems.
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.equal((src.match(/P\.createTriggerProblems\(\)/g) ?? []).length, 3, "setPlan, handmadePlan and pushPartPlan run both trigger guards");
  assert.match(src, /rule\.create && object === "deal" \? P\.caseCreateEntryProblems\(props\)/);
  assert.deepEqual(P.createTriggerProblems(), []);
});

test("[Zeke 12/15] employee trigger guard: every BCBA / BT/RBT meant to sync carries send_to_onboarding \"true\" + send_to_credentialing Yes (create body or Entered edit); the rest is on EMPLOYEE_ENTRY_OPEN", async () => {
  assert.deepEqual(P.employeeEntryProblems(), [], "every employee the plan creates or edits passes the guard");
  assert.deepEqual(P.employeeCreateEntryProblems({}), [], "no trigger at create: Entered later by its push (checked plan-wide)");
  assert.deepEqual(P.employeeCreateEntryProblems({ ...P.EMPLOYEE_ENTRY_PROPS }), []);
  for (const bad of [{ send_to_onboarding: "true" }, { send_to_onboarding: "", send_to_credentialing: "Yes" }, { send_to_onboarding: "Yes", send_to_credentialing: "Yes" }]) {
    assert.match(P.employeeCreateEntryProblems(bad).join(), /meant to sync carries/, JSON.stringify(bad));
  }
  const { writeDoorProblems, setPlan, handmadePlan, pushPartPlan } = await import("./create-test-records.mjs");
  for (const object of ["bcba", "bt"]) {
    const path = `/crm/v3/objects/${P.TYPES[object]}`;
    assert.match(writeDoorProblems("POST", path, { properties: { [P.RECORD_GATE]: "true", send_to_onboarding: "true" } }).join(), /meant to sync carries/, `${object}: one trigger only`);
    assert.doesNotMatch(writeDoorProblems("POST", path, { properties: { [P.RECORD_GATE]: "true", ...P.EMPLOYEE_ENTRY_PROPS } }).join(), /meant to sync/);
  }
  // Records never Entered and the stop-rule-2 clears: listed for Zeke, not removed; every key names a record or row the plan holds.
  assert.deepEqual(Object.keys(P.EMPLOYEE_ENTRY_OPEN.records), ["NYW.bcba2", "COW.bcba2", "NJW.bcba2", "NJB.bcba2", "NJB.bt2", "HM.G-4", "HM.U-44"]);
  assert.equal(Object.keys(P.EMPLOYEE_ENTRY_OPEN.legs).length, 8); // 12/16: X04-3, NJ-5, X03-1 removed (required fields)
  const rows = new Set(P.RUN_ORDER.flatMap((id) => P.flatEdits(id).map((e) => e.row)));
  for (const row of Object.keys(P.EMPLOYEE_ENTRY_OPEN.legs)) assert.ok(rows.has(row), row);
  // The plan-level guards reach every create path before a write.
  for (const sId of P.SET_IDS) assert.ok(!setPlan(sId).problems.some((x) => /^(Case entry|employee trigger):/.test(x)), sId);
  for (const k of Object.keys(P.HANDMADE)) assert.ok(!handmadePlan(k, { su9: null }).problems.some((x) => /meant to sync|employee trigger:|Case entry:/.test(x)), k);
  assert.ok(!pushPartPlan("E5-BACKUP", 1, { allowed: new Set(), log: { entries: [] }, su9: null }).problems.some((x) => /trigger|entry/i.test(x)));
});

test("[12/15 item 5] PROMOTE-TICK-<row>: judged at the first status read with a CR ID; a FAIL makes later legs and checks on that record NOT PROVEN", async () => {
  const at = "2026-12-15T15:00:00.000Z";
  const plus = (min) => Date.parse(at) + min * 60000;
  const base = { row: "NYW-C", object: "deal", checkId: "E3-W", crId: "123", crIdAt: at };
  assert.equal(P.promoteTickRead({ ...base, crId: "" , updatesBox: "" }), null, "no CR ID yet: nothing judged");
  const pass = P.promoteTickRead({ ...base, updatesBox: "true", now: plus(2) });
  assert.equal(pass.status, "PASS");
  assert.match(pass.text, /^PROMOTE-TICK-NYW-C: centralreach_updates_only true \(promote workflow 1935391552/);
  assert.equal(P.promoteTickRead({ ...base, saved: pass.entry, updatesBox: "", now: plus(60) }), null, "a PASS is not judged again");
  const wait = P.promoteTickRead({ ...base, updatesBox: "", now: plus(5) });
  assert.equal(wait.status, "WAIT");
  assert.equal(wait.entry, null, "WAIT saves nothing: the next read judges");
  const fail = P.promoteTickRead({ ...base, updatesBox: "", now: plus(P.PROMOTE_TICK_WAIT_MINUTES) });
  assert.equal(fail.status, "FAIL");
  assert.match(fail.text, /workflow problem at E3-W .* NOT PROVEN \(set-up changed\); the script never writes the tick/);
  assert.equal(P.promoteTickRead({ ...base, crIdAt: null, updatesBox: "" }).status, "NOT PROVEN", "an unreadable CR ID time is not judged");
  assert.deepEqual(Object.values(P.PROMOTE_WORKFLOWS), ["1935391552", "1935383679", "1935391616"]);
  // The block: the check that recorded the FAIL is judged as usual; any later check or leg is NOT PROVEN; a later true read is LATE.
  assert.equal(P.promoteSetUpBlock(fail.entry, "E3-W"), null);
  assert.match(P.promoteSetUpBlock(fail.entry, "E4-META"), /^NOT PROVEN \(set-up changed\): PROMOTE-TICK-NYW-C FAIL at E3-W/);
  const late = P.promoteTickRead({ ...base, saved: fail.entry, checkId: "E4-META", updatesBox: "true", now: plus(40) });
  assert.equal(late.entry.verdict, "LATE");
  assert.equal(P.promoteSetUpBlock(late.entry, "E5-POLLON"), null);
  const { promoteLegBlock } = await import("./create-test-records.mjs");
  const ticks = { "NYW.deal": fail.entry };
  assert.match(promoteLegBlock({ set: "NYW", record: "deal", props: { home_apt: "x" } }, ticks), /NOT PROVEN/);
  assert.match(promoteLegBlock({ set: "NYW", record: "guardianContact", props: { phone: "x" } }, ticks), /NOT PROVEN/, "a Guardian edit feeds the Case");
  assert.equal(promoteLegBlock({ set: "NYW", record: "deal", entry: true, props: {} }, ticks), null, "an Entered (create) leg is never blocked");
  assert.equal(promoteLegBlock({ set: "COW", record: "deal", props: {} }, ticks), null);
  // Wired: --e2e-status judges it from its own counted GET; the push and check-cr-record honour the block; the tick is never written.
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.match(src, /P\.promoteTickRead\(\{ saved: ticks\[key\]/);
  assert.match(src, /if \(promoteBlockedLine\(e, e\.row\)\) return \{ wrote: false \}/);
  const cr = readFileSync(new URL("./check-cr-record.mjs", import.meta.url), "utf8");
  assert.equal((cr.match(/P\.promoteSetUpBlock\(promoteTicks\[/g) ?? []).length, 2);
  assert.match(P.writeViolations({ [P.UPDATES_BOX]: "true" }).join(), /gate box/);
});

test("[E2E spec 3.5, 9.3] every push edit names a row; one failure cause per record per part; holds refuse --write", () => {
  for (const id of P.RUN_ORDER) {
    for (const e of P.PUSHES[id].edits) if (!e.manual) assert.ok(e.row, `${id}: an edit without a row`);
    assert.deepEqual(P.validatePush(id), [], id); // ruling a: U-28 left E11-ERR-A, so no push mixes a failure cause on one record
  }
  for (const id of ["E3-ENTER-W", "E3-ENTER-HM", "E3-CR400", "E3-Q8OPT", "E4-META", "E4-U1W", "E4-WD", "E4-DUPWD", "E5-BACKUP",
    "E6-G4", "E6-G5", "E7-RULES-a", "E7-RULES-b",
    "E7-RULES-c", "E7-RULES-d", "E7-STAGE", "E7-RELABEL", "E7-OWNER", "E8-SETUP",
    "E4-FZ2", "E4-ACT", "E4-PH", "E7-SDI", "E8-FZ2", "E10-NJ20", "E11-R89", "E13-SIG",
    "E11-ERR-A", "E11-RESTORE-A", "E11-TERM", "E11-FORCED-LV18-MAL", "E13-BLANK-SRC", "E11-ERR-B", "E11-RESTORE-B", "E11-FORCED-LV18",
    "E11-FORCED-LV19", "E11-FORCED-LV25", "E12-RESTORE", "E12-LINKED", "E12-UNLINK", "E13-BLANK-a",
    "E13-BLANK-b", "E13-BLANK-d", "E13-BLANK-e"]) assert.ok(P.PUSHES[id], `push ${id} is missing`);
  // Zeke 12/16 (required fields): E9-RESTORE (only the LV-42 restore) and E13-BLANK-c (X02-2) are removed with their legs.
  for (const id of ["E9-RESTORE", "E13-BLANK-c"]) assert.ok(!P.PUSHES[id], `${id} removed (required fields, 12/16)`);
  assert.ok(!P.CHECKS["E9-RESTORE"] && !P.CHECKS["E11-NAMEB"]);
  for (const id of ["E7-RELABEL", "E11-FORCED-LV19", "E11-FORCED-LV25", "HELD-RECORD-FIRST", "HELD-WORKDAY-ESID"]) assert.ok(P.pushHolds(id).length, `${id} is held`);
  for (const id of ["E5-BACKUP-WD", "E11-ERR-A-U32", "E4-WD-ESID", "E4-WD-U24", "E7-B11", "E3-REENROL"]) assert.ok(!P.PUSHES[id], `${id} dropped (ruling d; 12/04; E3-REENROL: coverage fix 12/11)`);
  // PHASE B: E6-LV26 / E8-AT (LV-26 / LV-04 removed, BT/RBT review) and E10-FAIL (E10.1 removed, ruling 3) are gone.
  for (const id of ["E6-LV26", "E8-AT", "E10-FAIL"]) assert.ok(!P.PUSHES[id] && !P.CHECKS[id], `${id} removed (phase B)`);
  assert.equal(P.HANDMADE["HM-LV26"], undefined);
  // 12/11 pruning (Zeke BB4 / BB5): no tick / untick tests, no stop-a-create test.
  for (const id of ["E6-G3", "E6-X042", "E6-U45U", "E6-G7", "E6-LV28", "E6-ENY"]) assert.ok(!P.PUSHES[id], `${id} dropped (12/11 pruning; E6-ENY: pruning review)`);
  // GATE-driven holds on fixtures: with every GATE entry unread, these pushes are held; with all filled, not.
  // 12/16: E11-FORCED-LV18 left this list: every G0-18 leg is false (dropped) and BT-088 is a real gender_employee change.
  for (const id of ["E4-U1W", "E5-BACKUP"]) {
    assert.ok(P.pushHolds(id, NULL_GATE).length, `${id} held while its GATE entries are unread`);
    assert.deepEqual(P.pushHolds(id, FILLED_GATE), [], `${id} not held once its GATE entries are filled`);
  }
  // The first create push is held only by G0-6 while unread; nothing else holds it.
  assert.ok(P.pushHolds("E3-ENTER-W", NULL_GATE).length && P.pushHolds("E3-ENTER-W", NULL_GATE).every((h) => /^promote segment: G0-6 not read/.test(h.hold)), "E3-ENTER-W: G0-6 holds only");
  assert.deepEqual(P.pushHolds("E3-ENTER-W", FILLED_GATE), []);
  // Zeke 12/04: the W-set employees carry Send to Onboarding = true (12/11) in their create body; E3-ENTER-W enters the Cases only.
  // Zeke 12/04 (BT/RBT date editable; switch false): the employees carry Yes at create, NY-W's BT/RBT 2 is entered in part 2.
  assert.equal(P.BTRBT_DOB_VIA_CONTACT, false);
  assert.deepEqual(P.flatEdits("E3-ENTER-W").filter((e) => !e.manual).map((e) => `${e.set}.${e.record}`), ["NYW.deal", "NYW.bt2", "COW.deal", "NJW.deal"]);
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
    const problems = P.createRequirementProblems(h.object, P.handmadeProps(k), { stageId, expectsMissing: h.expectsMissing?.fields, workdayAtCreate: h.workdayAtCreate,
      bcbaEmailFallback: h.bcbaEmailFallback });
    assert.deepEqual(problems, [], k);
    if (h.expectsMissing) {
      assert.ok(h.expectsMissing.outcome, `${k} names its expected outcome`);
      // 12/04: the BT/RBT date of birth is read on the record before Entered (it comes from the Contact), not at create.
      const atEntry = h.object === "bt" && h.expectsMissing.fields.includes("date_of_birth");
      if (atEntry) {
        const read = { [P.RECORD_GATE]: "true", first_name: "J", last_name: "S", email: "j@s.co", date_of_birth: "" };
        assert.match(P.entryRequirementProblems("bt", read).join(), /date_of_birth missing/, `${k} is refused at Entered without expectsMissing`);
        assert.deepEqual(P.entryRequirementProblems("bt", read, { expectsMissing: h.expectsMissing.fields }), [], k);
      } else assert.ok(P.createRequirementProblems(h.object, P.handmadeProps(k), { stageId, workdayAtCreate: h.workdayAtCreate }).length, `${k} is refused without expectsMissing`);
    }
  }
  const v = P.createValues("NYW");
  assert.match(P.createRequirementProblems("deal", { ...v.deal, phi_date_of_birth: "" }).join(), /phi_date_of_birth missing/);
  assert.match(P.createRequirementProblems("bcba", { ...v.bcba, email: "" }).join(), /email missing or wrong \(B-8: the BCBA email, written on the record at create/);
  assert.match(P.createRequirementProblems("bt", { ...v.bt1, email: "not-an-email" }).join(), /email missing or wrong \(T-7/);
  assert.match(P.createRequirementProblems("bt", { ...v.bt1, first_name: "" }).join(), /first_name missing/);
  assert.match(P.createRequirementProblems("bcba", { ...v.bcba, address: "1 St" }).join(), /Contact-fed/);
  assert.match(P.createRequirementProblems("bt", { ...v.bt1, workday_id: "2602941" }).join(), /workday_id at create/);
  assert.deepEqual(P.createRequirementProblems("bt", { ...v.bt1, workday_id: "2602941" }, { workdayAtCreate: true }), [], "12/04 rule 9 rows may hold one");
  // 12/04 (rule 4): a BCBA create needs a real date of birth; a Case create a stage.
  assert.match(P.createRequirementProblems("bcba", { ...v.bcba, date_of_birth: "" }).join(), /date_of_birth missing or wrong \(B5/);
  assert.match(P.createRequirementProblems("deal", { ...v.deal, dealstage: "" }).join(), /dealstage missing or wrong \(C-5: 12\/04/);
  assert.deepEqual(P.createRequirementProblems("deal", { ...v.deal, phi_last_name: "" }, { expectsMissing: ["phi_last_name"] }), []);
  assert.match(P.createRequirementProblems("deal", { ...v.deal, phi_last_name: "", phi_first_name__cloned_: "" }, { expectsMissing: ["phi_last_name"] }).join(), /phi_first_name__cloned_ missing/, "only the named field is allowed");
  // Update conditions (section (b)) and the entry read.
  const linked = { [P.RECORD_GATE]: "true", [P.UPDATES_BOX]: "true", client_id_number: "123", phi_first_name__cloned_: "Z", phi_last_name: "S", dealstage: "1" };
  assert.deepEqual(P.updateRequirementProblems("deal", linked), []);
  assert.match(P.updateRequirementProblems("deal", { ...linked, [P.UPDATES_BOX]: "" }).join(), /centralreach_updates_only missing/);
  assert.match(P.updateRequirementProblems("deal", { ...linked, client_id_number: "12a" }).join(), /client_id_number missing or wrong \(CU-3/);
  // 12/04 (rule 2): no update needs workday_id to equal the External System ID (EU-8 is gone).
  assert.deepEqual(P.updateRequirementProblems("bcba", { [P.RECORD_GATE]: "true", [P.UPDATES_BOX]: "true", employee_id: "5", first_name: "a", last_name: "b", workday_id: "1" }), []);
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
    // B3 (12/16): the phone is in the BCBA create body, so B7 compares PhoneCell; the address parts stay by hand.
    assert.equal(want(b, "B7"), P.phoneDigits(v.bcba.phone_number), "B7: the B3 phone at create");
    assert.equal(rowsOf(s.id, "bcba", "create").B7.length, 1, "B7: phone only before MAN-B7");
    // 12/04 (rule 4): a real date on every create; no 2000-01-01 placeholder.
    assert.equal(want(b, "B5"), P.textDateToIso(v.bcba.date_of_birth));
    assert.ok(want(b, "B5"), `${s.id} BCBA date of birth planned`);
    assert.equal(want(b, "B2 (Workday ID 148668)"), "", `${s.id}: 148668 not sent at create (no Workday ID)`);
    for (const r of s.bt2Pushed ? ["bt1", "bt2"] : ["bt1"]) {
      const t = rowsOf(s.id, r, "create");
      assert.equal(want(t, "T2", 0), IDS[r]);
      assert.equal(want(t, "T2", 3), v[r].email, `${s.id} ${r} email written at create (record first)`);
      assert.equal(want(t, "T2", 4), P.textDateToIso(v.employeeContactDob[r]), `${s.id} ${r} date of birth from its Contact (BTRBT_DOB_VIA_CONTACT)`);
      assert.ok(want(t, "T2", 4), `${s.id} ${r} date of birth planned`);
      assert.equal(want(t, "T2 (Workday ID 148668)"), "");
      // Zeke 12/16 (T2): T3 is judged from Round 1 (gender_employee written on the workflow-made Contact); T4 stays Contact-synced.
      assert.equal(want(t, "T3"), v.employeeContactGender[r] === "male" ? "Male" : "Female", `${s.id} ${r} T3 from the Round 1 gender_employee`);
      assert.match(want(t, "T4"), /^SKIP: record first/, `${s.id} ${r} T4: Contact-synced`);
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
  // Zeke 12/09 (C4): COW holds Aetna-NY + MCD-CO, Cigna-CO, Carelon-CO: Aetna (from NY) and CO Medicaid only.
  assert.deepEqual([...want(rowsOf("COW", "bcba", "create", { roundFile: { credentialOptions: P.CREDENTIAL_PLAN("COW") } }), "BL6")].sort(), [EL.AETNA, EL.CO_MEDICAID].sort());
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
  ...P.CREDENTIAL_PROPERTIES /* payor workflow */]);
// Q-054 (2026-12-02): hubspot_owner_id is now a mapped property (the Care Coordinator source); the
// plan moves the owner on NYW only (10.4 items 1 and 2).
const U1_EXCEPTIONS = { "deal.location": "10.2: the Guardian state is not moved (NYW only: U-48)", "deal.service__stateregion_2": "10.2: not moved (NYW only: C24-F)",
  "deal.hubspot_owner_id": "10.4: the owner is moved on NYW only (U-49)", "bcba.hubspot_owner_id": "10.4: the owner is moved on NYW only (B11-4)",
  "deal.dealstage": "12/04: every Case is created in a stage; U1 moves it on NYW only (U-19), the others move in E5-BACKUP and E7" };
// Zeke 12/14 (option b, with the S1 scope of the BCBA activation build): the BCBA `email` is the fall back primary
// email, read only on a create and on a placeholder the integration holds Inactive, and only while
// ucaba_email_address is not a valid email. Every W-set BCBA is created with a valid ucaba_email_address (so
// Active, not a placeholder), so a U1 change to `email` sends nothing; the fall back path is its own matrix rows (phase B).
const NOT_IN_U1_BY_RECORD = new Set(["bcba.email"]);

test("[E2E spec 4, 10.2, 10.4] U1 changes every mapped property exactly once on the W sets", () => {
  for (const s of P.W_SETS) {
    const v = P.createValues(s);
    const edits = P.flatEdits("E4-U1W").filter((e) => e.set === s && e.props);
    const count = (key) => edits.filter((e) => e.record === key.split(".")[0] && key.split(".")[1] in e.props).length;
    for (const [record, list, mirrors] of [["deal", CASE_PROPERTIES, MIRRORS.deal], ["bcba", BCBA_PROPERTIES, MIRRORS.bcba], ["bt1", BT_RBT_PROPERTIES, MIRRORS.bt("bt1")], ["bt2", BT_RBT_PROPERTIES, MIRRORS.bt("bt2")]]) {
      for (const prop of list.mapped) {
        if (NOT_IN_U1.has(prop) || NOT_IN_U1_BY_RECORD.has(`${record}.${prop}`)) continue;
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
  assert.deepEqual([co.bcba.ucaba_email_address, co.bt1.email, co.bt2.email], ["zeke+bcba_azure_test_11_1216_u1@optidge.com", "zeke+bt_azure_test_11_1216_u1@optidge.com", "zeke+bt2_azure_test_11_1216_u1@optidge.com"], "U1 writes the primary-email source");
  assert.ok(!("email" in co.bcba), "12/02 Q-058: no BCBA `email` U1 (not read for a BCBA)");
  assert.equal(ny.guardianContact.email, "zeke+swanson_azure_test_13_1216_u1@optidge.com");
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
  assert.ok(!("case_status" in ny.deal), "FIX PASS M5: NY-W U1 writes no case_status (U-17 is the NJ-W record; NY-W Cold only at E7.1 d)");
  assert.deepEqual(co.deal.case_status, { $caseStatus: "Warm" });
  assert.deepEqual(ny.associations, { bt1: [240], bt2: [238, 242], bcba2: [229, 251, 249, 223], bcba: [247] }, "C11 (Zeke 12/19): BCBA 2 takes IA 223 over; BCBA 1 keeps 247");
  // 10.4 NYW additions.
  assert.deepEqual([ny.deal.hubspot_owner_id, ny.bcba.hubspot_owner_id], ["167266469", "167266469"]);
  assert.equal(ny.bcba.date_of_birth, "", "U2-4");
  assert.equal(ny.bt1.date_of_birth, "", "U2-5: the BT/RBT 1 date of birth blanked on the record (Zeke 12/04: editable)");
  assert.deepEqual([ny.guardianContact.location, ny.deal.service__stateregion_2, ny.deal.ongoing_auth_period_start_date], ["New Jersey", "", ""]);
  assert.equal(ny.deal.specific_home_location, "Other Location");
  // 10.3 credential lists.
  assert.deepEqual(P.CREDENTIAL_PLAN_U1("NYW").ny_insurance_labels, ["Cigna-NY"], "12/09 label rules (BL6-U3): Carelon-NY removed by hand at E4.4");
  // 12/09 label rules (BL6-U3, U-46): after U1 the NY-W BCBA holds Cigna 1107650 only; NY Medicaid and Carelon are gone.
  const nywBcbaU1 = rowsOf("NYW", "bcba", "u1");
  assert.deepEqual(want(nywBcbaU1, "BL6"), [EL.CIGNA], "BL6-U3: Carelon 1132654 removed, Cigna stays");
  assert.deepEqual(want(nywBcbaU1, "BL5"), [], "U-46: NY Medicaid 1107647 removed");
  assert.deepEqual(want(rowsOf("NYW", "bcba", "create", { roundFile: { credentialOptions: P.CREDENTIAL_PLAN("NYW") } }), "BL6"), [EL.CIGNA, EL.CARELON], "create: Cigna + Carelon held before the removal");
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

test("[E2E M5][12/04 C10 B11] every 138851 / 140495 row is a coordinator value (hashed), from the owner read-back", () => {
  const owners = { [P.OWNER_ID]: { status: "owner", testNames: true, emailHash: "abc" }, [P.OWNER_U1]: { status: "owner", testNames: false, emailHash: null } };
  const rows = rowsOf("NYW", "deal", "create", { roundFile: { owners } });
  assert.equal(rows.C10[0].kind, "coordinator");
  assert.equal(rows.C10[0].want, "Test\nCoordinator\nsha256:abc");
  assert.equal(rowsOf("NYW", "bcba", "create", { roundFile: { owners } }).B11[0].want, "Test\nCoordinator\nsha256:abc");
  assert.match(want(rowsOf("NYW", "deal", "create", { roundFile: {} }), "C10"), /^SKIP: owner 161391908 is not in the round file/);
  // Owner removed (NJ-16, B11-3): cleared. U1 owner not the test names: compared by hand.
  assert.equal(want(rowsOf("NJW", "deal", "E7-RULES-a", { roundFile: { owners } }), "C10"), "");
  assert.equal(want(rowsOf("NJW", "bcba", "E7-RULES-a", { roundFile: { owners } }), "B11"), "");
  assert.match(want(rowsOf("NYW", "bcba", "E4-U1W", { roundFile: { owners } }), "B11"), /^SKIP: owner 167266469 is not the test owner and its full-value hash is not saved/);
  // PHASE C (FZ-1 leg; ledger F-07d): a non-test owner with its saved full-value hash is a judged hash compare.
  const hashed = { ...owners, [P.OWNER_U1]: { status: "owner", testNames: false, emailHash: null, valueHash: "f".repeat(64) } };
  const b11 = rowsOf("NYW", "bcba", "E4-U1W", { roundFile: { owners: hashed } }).B11[0];
  assert.deepEqual([b11.kind, b11.want, b11.fieldId], ["coordinatorHash", `sha256:${"f".repeat(64)}`, 140495]);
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
  assert.match(text, /every employee create ends success with a blank last_sync_error/);
  assert.match(text, /Push E3-ENTER-W \(run sheet E3.1\), part 1 of 2, only set NYW/);
  assert.match(text, /MANUAL: Part 2 follows at once \(12\/16: no smoke stop\)/);
  assert.doesNotMatch(text, /NY-W smoke/, "12/16: no smoke step");
  assert.match(text, /row NYW-C NYW\/deal/);
  assert.doesNotMatch(text, /X02-5-G2/, "FIX PASS M1: X02-5 removed");
  assert.match(text, /SUMMARY e2e-sets offline/);
  assert.doesNotMatch(text, /centralreach_(creates|updates)_only=/, "no gate box in any plan line");
  assert.doesNotMatch(text.split("\n").filter((l) => !/^HM-DUPWD-/.test(l)).join("\n"), /workday_id=/, "no Workday ID at create in any create plan but the 12/04 rule 9 rows");
});

// ---- Second build (Revision 3 + rulings + independent check 2), 2026-11-25 ----

test("[12/04] employee creates expect success under the HubSpot record ID; Case creates success", () => {
  assert.deepEqual(P.CREATE_STATUS, { deal: ["success"], bcba: ["success"], bt: ["success"] });
  for (const id of ["E3-W", "E3-NYW"]) assert.ok(P.CHECKS[id].hubspot.some((h) => h.kind === "status" && h.byObject === P.CREATE_STATUS), `${id} judges the create status per object`);
  assert.deepEqual(P.CHECKS["E4-WD"].records.map((r) => `${r.set}.${r.record}`), ["NYW.bcba", "NYW.bt1", "COW.bcba", "COW.bt1"]);
  assert.deepEqual(P.CHECKS["E4-WD"].hubspot.find((h) => h.kind === "status").values, ["success"], "a Workday ID set by update is a success (148668)");
  // No check accepts "waiting" (12/11 pruning: LV-28, the one exception, is removed with its check E6-LV28).
  assert.ok(!P.CHECKS["E6-LV28"], "E6-LV28 check removed (12/11 pruning)");
  for (const [id, c] of Object.entries(P.CHECKS)) for (const h of c.hubspot.filter((x) => x.kind === "status" && x.values)) {
    assert.ok(!h.values.includes("waiting"), `${id} accepts waiting`);
  }
  assert.deepEqual(P.setById("NJB").workday, {});
  assert.ok(!P.SU9_WORKDAY_VALUES.includes("8146275"), "8146275 is set by no step");
  for (const s of P.SET_IDS) for (const r of ["bcba", "bcba2", "bt1", "bt2"]) assert.ok(!("workday_id" in P.createValues(s)[r]), `${s}/${r}`);
  for (const k of Object.keys(P.HANDMADE).filter((x) => !P.HANDMADE[x].workdayAtCreate)) assert.ok(!("workday_id" in P.handmadeProps(k)), k);
});

test("[12/04 rules 2, 5.4, 7] no replace step: External System ID = HubSpot ID at every step; 148668 rows; the checklist tick and off-format IDs are successes; mismatch rows held", () => {
  for (const id of ["E4-WD-ESID", "E4-WD-U24"]) assert.ok(!P.PUSHES[id] && !P.CHECKS[id], `${id} removed`);
  assert.equal(P.ESID_SWAP, undefined);
  for (const s of P.W_SETS) for (const r of ["bcba", "bt1"]) for (const step of ["create", "E4-WD", "E12-UNLINK", "E13-SIG"]) assert.equal(P.externalIdOf(s, r, "777", step), "777", `${s}.${r} at ${step}`);
  for (const e of P.flatEdits("E4-WD").filter((x) => x.props?.workday_id)) assert.equal(e.note, P.WD_UPDATE);
  // 148668 after E4-WD = the value; a later blank (U-37) keeps it.
  assert.equal(want(rowsOf("NYW", "bcba", "E4-WD"), "B2 (Workday ID 148668)"), P.setById("NYW").workday.bcba);
  assert.equal(want(rowsOf("NYW", "bt1", "E4-WD"), "T2 (Workday ID 148668)"), P.setById("NYW").workday.bt1);
  assert.equal(want(rowsOf("NYW", "bt1", "E12-LINKED"), "T2 (Workday ID 148668)"), P.setById("NYW").workday.bt1, "U-37: a blank is not sent, CR keeps it");
  // U-25 / U-31 (checklist tick) and U-34 (off-format Workday ID): no error flag any more.
  const errB = P.flatEdits("E11-ERR-B");
  // PHASE B: U-31 (the BT/RBT checklist tick) is removed (Zeke 12/11 no tick / untick tests; BT/RBT review).
  assert.ok(!errB.some((x) => x.row === "U-31") && !P.flatEdits("E11-RESTORE-B").some((x) => x.row === "restore U-31"));
  for (const row of ["U-25", "U-34"]) {
    const e = errB.find((x) => x.row === row);
    assert.ok(e && !e.error, `${row} is a success row`);
  }
  assert.match(errB.find((x) => x.row === "U-25").note, /148668 kept/);
  assert.match(errB.find((x) => x.row === "U-34").note, /workday_id_unexpected_format/);
  assert.doesNotMatch("651237", P.WORKDAY_ID_FORMAT, "U-34 is off-format on purpose");
  // The WORKDAY_ID_MISMATCH rows need a CR employee holding a Workday ID: held, with what unblocks them.
  const held = P.flatEdits("HELD-WORKDAY-ESID");
  assert.deepEqual(held.filter((e) => !e.manual).map((e) => e.row), ["U-24, K2", "U-30, WD-4", "LV-11"], "FINAL (SHOULD-FIX 8): LV-10 (b) DROPPED 12/14");
  for (const e of held.filter((x) => !x.manual)) assert.equal(e.hold, P.WORKDAY_ESID_HOLD);
  assert.match(P.WORKDAY_ESID_HOLD, /^TO BE TESTED \(Zeke 12\/04: "Mark this as a note for sandbox matrix testing and we will test this"\)/);
  assert.match(P.WORKDAY_ESID_HOLD, /MISMATCH_TEST_CR_EMPLOYEE_ID/);
  assert.equal(P.MISMATCH_TEST_CR_EMPLOYEE_ID, null, "the one fill-in, until Zeke names the employee");
  // They block no other row: only HELD-WORKDAY-ESID carries the hold.
  for (const id of P.RUN_ORDER.filter((x) => x !== "HELD-WORKDAY-ESID")) assert.ok(!P.pushHolds(id).some((h) => h.hold === P.WORKDAY_ESID_HOLD), id);
  assert.ok(!P.flatEdits("E11-ERR-A").some((e) => /U-30/.test(e.row ?? "")) && !P.flatEdits("E11-RESTORE-A").some((e) => /U-30/.test(e.row ?? "")));
  assert.ok(!P.flatEdits("E12-UNLINK").some((x) => ["LV-11", "LV-10 (b)"].includes(x.row)), "moved out of E12-UNLINK");
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id)) assert.doesNotMatch(`${e.note ?? ""} ${e.manual ?? ""}`, /REPLACE_TEMPORARY_ID|WAITING_FOR_WORKDAY_ID|temporary External System ID/, `${id} ${e.row}`);
});

test("[12/16 no smoke] E3-ENTER-W: NY-W Case, then at once NY-W BT/RBT 2, CO-W and NJ-W, with no double Entered", async () => {
  const parts = P.pushParts("E3-ENTER-W");
  assert.equal(parts.length, 2);
  assert.deepEqual(parts[0].filter((e) => !e.manual).map((e) => `${e.set}.${e.record}`), ["NYW.deal"], "one record per entity: BCBA and BT/RBT 1 at create, the Case here");
  assert.equal(P.createValues("NYW").bt1.send_to_onboarding, "true");
  assert.ok(!("send_to_onboarding" in P.createValues("NYW").bt2), "NY-W BT/RBT 2 waits for part 2");
  assert.match(parts[0].at(-1).manual, /^Part 2 follows at once \(12\/16: no smoke stop\).*E3-NYW.*does not hold part 2/);
  assert.deepEqual([...new Set(parts[1].map((e) => e.set))], ["NYW", "COW", "NJW"]);
  assert.deepEqual(P.CHECKS["E3-NYW"].records.map((r) => `${r.set}.${r.record}`), ["NYW.deal", "NYW.bcba", "NYW.bt1", "NYW.bt2"]);
  // --only NYW on part 1, then the push log holds those Entered edits: a re-run writes nothing again.
  const first = P.editsToWrite("E3-ENTER-W", 1, { only: "NYW" });
  assert.equal(first.edits.length, 1);
  const log = { entries: [{ push: "E3-ENTER-W", part: 1, edits: first.edits.map((e) => ({ idx: e.idx })) }] };
  assert.deepEqual(P.editsToWrite("E3-ENTER-W", 1, { log }).edits, [], "no Entered value written twice");
  assert.equal(P.editsToWrite("E3-ENTER-W", 1, { log }).alreadyEntered.length, 1);
  // Part 2: NY-W BT/RBT 2 and CO-W at once, NJ-W 3 minutes after CO-W; with --only NJW the spacing wait is dropped.
  const second = P.editsToWrite("E3-ENTER-W", 2, { log });
  assert.equal(second.edits[0].set, "NYW");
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
  // 12/16 W1b: the workflow-made employee Contact has blank firstname / lastname; it passes only through its S1-verified
  // owner's run-tagged email (found via the owner's association); still refused when stale, untagged or not the owner's.
  const wfEmail = `zeke+bt1_azure_test_1_${P.RUN_TAG}@optidge.com`;
  const wf = { firstname: "", lastname: "", email: wfEmail };
  const at = { created: "2026-11-25T15:05:00.000Z", started, recordGate: null };
  assert.deepEqual(targetRefusals("contact", wf, { ...at, ownerEmails: [wfEmail.toUpperCase()] }), []);
  assert.match(targetRefusals("contact", wf, at).join(), /no "Azure Test" marker in firstname \/ lastname and not the workflow-made Contact/);
  assert.match(targetRefusals("contact", wf, { ...at, ownerEmails: ["someone_else_1216@optidge.com"] }).join(), /no "Azure Test" marker/);
  assert.match(targetRefusals("contact", { ...wf, email: "zeke+bt1@optidge.com" }, { ...at, ownerEmails: ["zeke+bt1@optidge.com"] }).join(), /no "Azure Test" marker/);
  assert.match(targetRefusals("contact", wf, { ...at, created: "2026-11-24T10:00:00.000Z", ownerEmails: [wfEmail] }).join(), /before this run's start/);
  assert.match(targetRefusals("bt", { first_name: "Zeke", email: wfEmail, [P.RECORD_GATE]: "true" }, { ...at, recordGate: "true", ownerEmails: [wfEmail] }).join(), /no "Azure Test" marker/, "owner emails help a Contact only");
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
  // Chat 11 (ledger LB-06; QP 3.3 item 1): the gate has a third state, "onStageMove".
  assert.match(P.gateHold("caseStatusSetByWorkflow"), /^G0-15 not read: .*GATE\.caseStatusSetByWorkflow .*true .*, false .* or "onStageMove"/);
  assert.match(P.gateHold("stages", "paused"), /--e2e-preflight prints "G0-15 Case stage.*GATE\.stages\.paused/);
  assert.match(P.gateHold("g018", "caseGender"), /^G0-18 not read: .*phi_gender.*GATE\.g018\.caseGender/);
  assert.match(P.gateHold("open", "E5-BACKUP.d.phone"), /GATE\.open\["E5-BACKUP\.d\.phone"\]/);
  assert.match(P.gateHold("promoteSegments", "deal"), /^G0-6 not read: .*GATE\.promoteSegments\.deal/);
  const holds = P.pushHolds("E5-BACKUP", NULL_GATE).map((h) => h.hold).join("\n");
  assert.match(holds, /GATE\.open\["E5-BACKUP\.d\.phone"\]/);
  assert.match(holds, /GATE\.stages\.serviceReady/);
  assert.deepEqual(P.pushHolds("E11-FORCED-LV18", NULL_GATE), []); // 12/16: every G0-18 leg is false (dropped); BT-088 is a real change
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
  for (const id of ["E7-RELABEL", "E11-FORCED-LV19", "E11-FORCED-LV25", "HELD-RECORD-FIRST"]) assert.match(P.pushHolds(id).map((h) => h.hold).join(), /UNBLOCKED BY:/, id);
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
  assert.match(sets, /if \(hits \|\| refusedByHubSpot\.length \|\| refused\.length\) \{ console\.log\("STOP before the first create \(no Guardian either\)\. Nothing was written\."\); return summary/);
  assert.match(src, /const problems = writeDoorProblems\(method, path, body, opts\);/, "hs() applies the same door rules");
});

test("[Review 2a finding 3][12/04] E3-W / E3-NYW: Case success; employees success with a blank last_sync_error, exactly", async () => {
  assert.deepEqual(P.createOutcomeProblems("deal", { last_sync_status: "success" }), []);
  assert.equal(P.createOutcomeProblems("deal", { last_sync_status: "waiting" }).length, 1, "a waiting Case fails");
  for (const object of ["bcba", "bt"]) {
    assert.deepEqual(P.createOutcomeProblems(object, { last_sync_status: "success", last_sync_error: "" }), [], object);
    assert.match(P.createOutcomeProblems(object, { last_sync_status: "success", last_sync_error: "Waiting for the Workday ID" }).join(), /last_sync_error is not blank/, `${object}: a reason text fails`);
    assert.ok(P.createOutcomeProblems(object, { last_sync_status: "waiting", last_sync_error: "" }).length, `${object}: waiting fails (12/04)`);
    assert.ok(P.createOutcomeProblems(object, { last_sync_status: "waiting", last_sync_error: "Employee create is turned off" }).length, `${object}: create turned off fails`);
  }
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.match(src, /exp\.kind === "status" && exp\.byObject\) \{[\s\S]{0,200}P\.createOutcomeProblems\(object, p\)/);
});

test("[Review 2a finding 4][12/16] a read-only required-for-create property stops the run, named", async () => {
  const { requiredDropped } = await import("./create-test-records.mjs");
  assert.deepEqual(requiredDropped("deal", { readOnly: ["phi_last_name", "n2_what_type_of_insurance"] }), ["phi_last_name"]);
  assert.deepEqual(requiredDropped("bt", { readOnly: [P.RECORD_GATE] }), [P.RECORD_GATE]);
  assert.deepEqual(requiredDropped("bcba", { readOnly: ["dob"] }), []);
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.match(src, /is required for the create but HubSpot reports it read-only/);
});

test("[12/16 W1 stop 2] pre-flight: every create / decoy property against its definition; unique values searched; all before the Guardian", async () => {
  const { definitionProblem, duplicateUniqueValues } = await import("./create-test-records.mjs");
  const ro = { readOnlyValue: false };
  const def = (extra) => ({ type: "string", fieldType: "text", modificationMetadata: ro, ...extra });
  assert.match(definitionProblem("x", "1", null), /not a property/);
  assert.match(definitionProblem("total_hours_btrbt_12", "16", def({ type: "number", calculated: true })), /calculated/);
  assert.match(definitionProblem("y", "1", def({ modificationMetadata: { readOnlyValue: true } })), /read-only/);
  const opts = { type: "enumeration", options: [{ value: "Aetna" }, { value: "Cigna" }] };
  assert.equal(definitionProblem("e", "Aetna", def({ ...opts, fieldType: "select" })), null);
  assert.match(definitionProblem("e", "Aetna;Cigna", def({ ...opts, fieldType: "select" })), /not an option/, "a select takes one option");
  assert.equal(definitionProblem("e", "Aetna;Cigna", def({ ...opts, fieldType: "checkbox" })), null);
  assert.match(definitionProblem("e", "Aetna;Other", def({ ...opts, fieldType: "checkbox" })), /"Other" is not an option/);
  assert.equal(definitionProblem("n", "14", def({ type: "number" })), null);
  assert.match(definitionProblem("n", "14 hrs", def({ type: "number" })), /not a number/);
  assert.equal(definitionProblem("d", "2025-03-10", def({ type: "date" })), null);
  assert.match(definitionProblem("d", "Feb 16, 1991", def({ type: "date" })), /not a YYYY-MM-DD date/);
  assert.match(definitionProblem("d", "2025-02-30", def({ type: "date" })), /not a YYYY-MM-DD date/);
  assert.match(definitionProblem("b", "Yes", def({ type: "bool" })), /not true or false/);
  assert.equal(definitionProblem("phone_number", "+12125551304", def({ fieldType: "phonenumber" })), null);
  assert.equal(definitionProblem("phone_number", "+13035551104 ext 7", def({ fieldType: "phonenumber" })), null);
  assert.match(definitionProblem("phone_number", "(212) 555-1304", def({ fieldType: "phonenumber" })), /HubSpot phone format/, "W1 stop 1");
  assert.equal(definitionProblem("phone", "(973) 555-0604", def({ fieldType: "phonenumber", hubspotDefined: true })), null, "Contact phone takes free text");
  const c = (name, value) => ({ unique: [name], set: { [name]: value } });
  assert.deepEqual(duplicateUniqueValues([{ label: "A", typeId: "2-1", checked: c("bcba_name", "N 1216") }, { label: "B", typeId: "2-1", checked: c("bcba_name", "M 1216") }]), []);
  assert.match(duplicateUniqueValues([{ label: "A", typeId: "2-1", checked: c("bcba_name", "N 1216") }, { label: "B", typeId: "2-1", checked: c("bcba_name", "n 1216 ") }]).join(), /B bcba_name: same unique value as A/);
  // W1 stop 2: bcba_name / bt_name are unique in HubSpot: the run's names carry RUN_TAG, never the 11-25 names.
  for (const id of P.SET_IDS) {
    const v = P.createValues(id);
    for (const n of [v.bcba.bcba_name, v.bcba2.bcba_name, v.bt1.bt_name, v.bt2.bt_name]) assert.ok(n.endsWith(` ${P.RUN_TAG}`), `${id}: ${n}`);
    assert.equal("total_hours_btrbt_12" in v.deal, false, `${id}: the calculated Case total is not sent`);
  }
  assert.ok(P.handmadeProps("CR-400-B").bcba_name.endsWith(` ${P.RUN_TAG}`) && P.handmadeProps("CR-400-T").bt_name.endsWith(` ${P.RUN_TAG}`));
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  const sets = src.slice(src.indexOf("async function e2eSets"), src.indexOf("// Creates one set"));
  const uniq = sets.indexOf("await uniqueProblems(typeId");
  assert.ok(uniq > 0 && uniq < sets.indexOf("await createSet("), "the unique-value search runs before the first create");
  assert.ok(sets.indexOf("const refused = setIds.flatMap") > sets.indexOf("if (hits) console.log"), "a fresh-record hit no longer skips the definition pre-flight");
  const hm = src.slice(src.indexOf("async function e2eHandmade"), src.indexOf("// ============================ --assoc-limit"));
  assert.ok(hm.indexOf("await uniqueProblems(TYPES.contact") > 0 && hm.indexOf("await uniqueProblems(TYPES.contact") < hm.indexOf("createTracked("), "hand-made Guardian bodies are checked before any create");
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

test("[Fix pass 12/09, must-fix 6][12/11 pruning][12/15 R8-2] E12-UNLINK: no hold; 1 part (LV-10 a); no LV-12 or LV-09 edit", async () => {
  const { pushPartPlan } = await import("./create-test-records.mjs");
  assert.deepEqual(P.pushHolds("E12-UNLINK"), [], "no hold on any edit of E12-UNLINK");
  const parts = P.pushParts("E12-UNLINK");
  assert.equal(parts.length, 1, "12/04: LV-11 and LV-10 (b) moved to HELD-WORKDAY-ESID; 12/11: LV-12 removed; 12/15 (Zeke Q12-2): the LV-09 part dropped");
  const edits = P.flatEdits("E12-UNLINK");
  assert.ok(!edits.some((e) => e.row === "LV-12"), "LV-12 removed (Zeke 12/11 Q2)");
  assert.ok(!edits.some((e) => /LV-09/.test(e.row ?? "") || (e.manual && /LV-09/.test(e.manual))), "LV-09 removed (Zeke 12/15 Q12-2)");
  assert.ok(!edits.some((e) => e.set === "COW"), "no CO-W edit left");
  assert.ok(!edits.some((e) => e.manual && /unticks|ticks the creates box/.test(e.manual)), "no hand tick or untick of the creates box");
  assert.ok(!edits.some((e) => e.props && e.props.workday_id === "5284617"), "5284617 is no longer written");
  assert.deepEqual(parts[0].filter((e) => !e.manual).map((e) => [e.set, e.record, e.row]), [["NJW", "bcba", "LV-10 (a)"], ["NJW", "bt1", "LV-10 (a)"]]);
  assert.ok(!P.CHECKS["E12-UNLINK"].records.some((r) => r.set === "COW" && r.record === "deal"), "the check reads no CO-W Case");
  for (const only of [null, "NJW"]) {
    const plan = pushPartPlan("E12-UNLINK", 1, { allowed: new Set(), only, log: { entries: [] } });
    assert.ok(!plan.problems.some((p) => /^HOLD /.test(p)), `only ${only}: no HOLD refuses --write`);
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
  // LV-31 is produced through the source (no edit writes active_cases_count). U2-3b (the BT/RBT email blank) is
  // removed 12/16: email is required in HubSpot (REQUIRED_BLANK_DROPPED).
  const src = P.flatEdits("E13-BLANK-SRC");
  for (const e of src.filter((x) => x.props)) assert.ok(!("active_cases_count" in e.props), e.row);
  // 12/02 Zeke (Q-058): U2-3 (BCBA) blanks and restores `ucaba_email_address`; U2-3b (BT/RBT) `email`.
  // FIX PASS M2 (matrix: U2-3-B NOT made): U2-3 runs on the NY-W BCBA (E13-U23B), with the `email` leg; U2-3b stays here.
  const srcProp = () => "email";
  assert.deepEqual(src.filter((e) => e.props && srcProp(e) in e.props).map((e) => `${e.handmade}:${typeof e.props[srcProp(e)] === "string" ? JSON.stringify(e.props[srcProp(e)]) : "before"}`),
    []);
  assert.equal(P.HANDMADE["U2-3-B"], undefined);
  assert.deepEqual(P.flatEdits("E13-U23B").filter((e) => !e.manual).map((e) => [`${e.set}.${e.record}`, Object.keys(e.props).join("+"), e.row]),
    [["NYW.bcba", "ucaba_email_address+medicaid_id__nj", "U2-3"], ["NYW.bcba", "email", "U2-3 (email leg)"], ["NYW.bcba", "ucaba_email_address+email", "restore U2-3"]]);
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
  // Q8-4 b (Zeke 12/09, 12/11): the malformed-email legs are no longer held; each skips the bad email, is paired with a good edit, and is restored.
  assert.equal(P.MALFORMED_EMAIL_HOLD, undefined);
  assert.deepEqual(P.pushHolds("E11-FORCED-LV18-MAL", NULL_GATE), [], "the malformed-email legs need no GATE value or ruling");
  const mal = P.flatEdits("E11-FORCED-LV18-MAL");
  // Zeke 12/16 (B3): BCBA-102 (malformed ucaba_email_address) is UNIT-ONLY: no edit, the part-1 line and the check say so.
  assert.ok(!mal.some((e) => /BCBA-102/.test(e.row ?? "")), "BCBA-102, its paired edit and its restore are removed");
  assert.ok(!mal.some((e) => e.set === "NYW" && e.record === "bcba"), "no NY-W BCBA edit");
  assert.ok(P.pushParts("E11-FORCED-LV18-MAL")[0][0].manual.includes(`BCBA-102 ${P.B3_UNIT_ONLY_REASON}`), "part 1 prints the UNIT-ONLY line");
  assert.deepEqual(P.CHECKS["E11-FORCED-MAL"].notRun.map((n) => n.row), ["BCBA-102"]);
  assert.match(P.CHECKS["E11-FORCED-MAL"].notRun[0].text, /^UNIT-ONLY \(Zeke 12\/16 B3: sandbox EMAIL validation rule\): NOT RUN/);
  for (const [row, props] of [["BT-078", { email: "azure-test-not-an-email" }]]) {
    assert.ok(mal.some((e) => e.row === row && e.skip && JSON.stringify(e.props) === JSON.stringify(props)), `${row} writes the malformed email as a skip leg`);
    assert.ok(mal.some((e) => e.row === `${row} paired good edit`), `${row} has a paired good edit`);
    assert.ok(mal.some((e) => e.row === `restore ${row}` && e.props.email?.$before || e.row === `restore ${row}` && e.props.ucaba_email_address?.$before), `${row} is restored in the same push`);
  }
  assert.ok(mal.findIndex((e) => e.row === "BT-078 paired good edit") < mal.findIndex((e) => e.row === "restore BT-078"), "the paired good edit is written while the bad email is still there");
  assert.deepEqual(P.CHECKS["E11-FORCED-MAL"].hubspot.filter((h) => h.kind === "skipNote").map((h) => `${h.set}.${h.only[0]}`).sort(), ["NYW.bt2"]);
  assert.deepEqual(P.CHECKS["E11-FORCED-MAL"].records.map((r) => `${r.set}.${r.record}`), ["NYW.bt2"]);
  assert.equal(P.pushParts("E11-FORCED-LV18-MAL").length, 4, "part numbers unchanged (run plan W23: parts 2 to 4)");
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
  assert.deepEqual(ok.match, { key: "NYW.bt1", hsId: "900004", esids: ["900004"] }, "12/04: CentralReach holds the record ID only (no swap)");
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

test("[S1][12/15] a run FAIL after an Entered write stops the next Entered write; no creates-box wait", async () => {
  const { runPushEdits } = await import("./create-test-records.mjs");
  const edits = P.editsToWrite("E3-ENTER-W", 2, { log: { entries: [] } }).edits;
  assert.equal(edits.length, 3);
  const runWith = async (outcome) => {
    const applied = [];
    const r = await runPushEdits(edits, { apply: async (e) => { applied.push(e.idx); return { wrote: true, object: "bt", id: "1" }; },
      afterEntered: async () => P.enteredStopReason(outcome) });
    return { applied, r };
  };
  // 12/15 (Zeke Messages 6, 7): centralreach_creates_only is no longer the create gate: a missing tick stops nothing.
  const noTick = await runWith({ tick: { ok: false, detail: "not ticked" }, run: { ok: true } });
  assert.equal(noTick.r.stopped, null, "the creates-box tick is not read");
  const noRun = await runWith({ run: { ok: false, detail: "no last_sync_at" } });
  assert.deepEqual(noRun.applied, [edits[0].idx], "only the first Entered was written");
  assert.match(noRun.r.stopped, /no integration run seen/);
  assert.equal(noRun.r.notWritten.length, 2);
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(src, /waitForCreatesTick/, "no wait for the creates-box tick after an Entered write");
  const fine = await runWith({ run: { ok: true } });
  assert.equal(fine.applied.length, 3);
  assert.equal(fine.r.stopped, null);
});

test("[run rule 1][12/15] a push pauses after every written stage update, before the next edit, also when the part stops there", async () => {
  const { runPushEdits } = await import("./create-test-records.mjs");
  assert.ok(P.isStageUpdateEdit({ props: { dealstage: "x" } }));
  assert.ok(P.isStageUpdateEdit({ props: { send_to_onboarding: "true", send_to_credentialing: "Yes" } }), "the create trigger pair: one stage update");
  assert.ok(P.isStageUpdateEdit({ props: { inactive: "Inactive" } }));
  assert.ok(P.isStageUpdateEdit({ props: { case_status: "Cold" } }));
  assert.ok(P.isStageUpdateEdit({ props: { case_fail: "Success BT/RBT1" }, movesTo: "firstThreeDays" }), "a trigger a workflow turns into a move");
  assert.ok(P.isStageUpdateEdit({ entry: true, props: {} }));
  assert.ok(P.isStageUpdateEdit({ batch: [{ props: { home_apt: "x" } }, { props: { hs_pipeline_stage: "y" } }] }));
  assert.ok(!P.isStageUpdateEdit({ props: { home_apt: "x" } }));
  assert.ok(!P.isStageUpdateEdit({ manual: "click" }));
  // Every push of the plan that moves a stage is paused by the runner (none is a batch of stage moves).
  const stageEdits = P.RUN_ORDER.flatMap((id) => P.PUSHES[id].edits.filter((e) => P.isStageUpdateEdit(e)));
  assert.ok(stageEdits.length > 50);
  assert.equal(stageEdits.filter((e) => e.batch).length, 0);
  const order = [];
  const edits = [{ idx: "0", props: { dealstage: "a" } }, { idx: "1", props: { home_apt: "b" } }, { idx: "2", entry: true, props: {} }, { idx: "3", props: { dealstage: "c" } }];
  const r = await runPushEdits(edits, { apply: async (e) => { order.push(`write ${e.idx}`); return { wrote: true, time: "t" }; },
    afterEntered: async (e) => { order.push(`run-seen ${e.idx}`); return "stop"; }, settle: async (e) => { order.push(`pause ${e.idx}`); } });
  assert.deepEqual(order, ["write 0", "pause 0", "write 1", "write 2", "run-seen 2", "pause 2"], "the stop comes after the pause; edit 3 is not written");
  assert.equal(r.stopped, "stop");
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.match(src, /runPushEdits\(edits, \{ apply, afterEntered, wait, settle \}\)/);
});

test("[S3] no workday_id write without today's SU-9 PASS; a held test Workday ID stops for a new value", async () => {
  const now = Date.parse("2026-11-25T18:00:00Z");
  const pass = { at: "2026-11-25T15:00:00Z", pass: true, values: [...P.SU9_WORKDAY_VALUES], held: {} };
  assert.deepEqual(P.workdayWriteProblems({ home_apt: "x" }, null, now), []);
  const wd = P.setById("NYW").workday.bcba;
  assert.match(P.workdayWriteProblems({ workday_id: wd }, null, now).join(), /no SU-9 PASS recorded today/);
  assert.match(P.workdayWriteProblems({ workday_id: wd }, { ...pass, at: "2026-11-24T15:00:00Z" }, now).join(), /no SU-9 PASS recorded today/);
  assert.match(P.workdayWriteProblems({ workday_id: wd }, { ...pass, pass: false, held: { [wd]: "1" } }, now).join(), /Just start a new test/);
  assert.match(P.workdayWriteProblems({ workday_id: "1234567" }, pass, now).join(), /not in today's SU-9 check/);
  assert.deepEqual(P.workdayWriteProblems({ workday_id: wd }, pass, now), []);
  assert.deepEqual(P.workdayWriteProblems({ workday_id: "" }, pass, now), []);
  const { pushPartPlan } = await import("./create-test-records.mjs");
  assert.ok(pushPartPlan("E4-WD", 1, { allowed: new Set(), log: { entries: [] }, su9: null }).problems.some((p) => /SU-9/.test(p)), "E4-WD refused without SU-9");
  assert.ok(!pushPartPlan("E4-WD", 1, { allowed: new Set(), log: { entries: [] }, su9: { ...pass, at: new Date().toISOString() } }).problems.some((p) => /SU-9/.test(p)));
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id)) {
    const v = e.props?.workday_id;
    if (typeof v === "string" && /^\d{7}$/.test(v)) assert.ok(P.SU9_WORKDAY_VALUES.includes(v), `${id} ${e.row}: ${v} is checked by SU-9`);
  }
});

test("[12/15 Zeke Q12-3] E5-BACKUP: no WH-503 window; the NJ-B Case, BCBA, BT/RBT 1 and PH-NJ-B are webhook creates at E5.3 a", async () => {
  const edits = P.flatEdits("E5-BACKUP");
  assert.ok(!edits.some((e) => e.window || e.pendingZeke), "no window or PENDING ZEKE edit");
  assert.ok(!edits.some((e) => e.manual && /HUBSPOT_WEBHOOK_CLIENT_SECRET|WH-503 window|E5-BACKUP-EARLY|E5-BACKUP-CLOCK|E5\.4/.test(e.manual)), "no window, wait or restore step");
  const writes = edits.filter((e) => !e.manual);
  // (a) the four webhook creates, with S1's run check (no expectsMissing: a create run within the 3 minutes is expected).
  for (const record of ["deal", "bcba", "bt1"]) {
    const e = writes.find((x) => x.set === "NJB" && x.record === record && x.entry);
    assert.ok(e, `NJB ${record} Entered`);
    assert.equal(e.expectsMissing, undefined, `NJB ${record}: S1 judges the webhook create`);
  }
  assert.deepEqual(writes.filter((e) => e.set === "NJB" && e.entry).map((e) => e.row), ["NJB-C", "NJB-B", "NJB-T"]);
  const ph = writes.find((e) => e.handmade === "PH-NJ-B");
  assert.ok(ph && ph.entry && !ph.expectsMissing, "PH-NJ-B Entered here (INA-B1, webhook create)");
  // (c) the missed edits are removed; (d) GS-1 and (g) X07b-3b are kept.
  assert.ok(!writes.some((e) => /-BK$/.test(e.row)), "NYW-BK / COW-BK / NJW-BK removed (UNIT-ONLY)");
  assert.deepEqual(writes.filter((e) => e.row === "GS-1").map((e) => `${e.set}.${e.record}`), ["COW.guardianContact"]);
  assert.deepEqual(writes.filter((e) => e.row === "X07b-3b").map((e) => e.set), P.W_SETS);
  // The NJ-B set is made at E2.1 without the trigger (createdBy is not "webhook", so createValues adds no trigger).
  assert.notEqual(P.setById("NJB").createdBy, "webhook");
  assert.match(P.setById("NJB").createdBy, /^webhook, Entered at E5\.3 a/);
  for (const r of ["bcba", "bt1"]) assert.ok(!("send_to_onboarding" in P.createValues("NJB")[r]), `NJB/${r}: no trigger at create`);
  // The check reads the four creates (created by the workflow, success, the employees' create within the wait after the tick).
  const c = P.CHECKS["E5-BACKUP"];
  for (const record of ["deal", "bcba", "bt1"]) assert.ok(c.records.some((r) => r.set === "NJB" && r.record === record), `E5-BACKUP reads NJB ${record}`);
  assert.ok(c.records.some((r) => r.handmade === "PH-NJ-B" && r.expect?.core?.isActive === "false"), "PH-NJ-B INA-B1: GET isActive false");
  assert.ok(c.hubspot.some((h) => h.kind === "status" && h.values.join() === "success"));
  // 12/15 (Zeke Messages 6, 7): no creates-box judge (createsByWorkflow, createAfterTick) on any check.
  assert.ok(!c.hubspot.some((h) => ["backupCreateAfterWait", "nothingWritten", "clockRead", "createsTickedNoCrId", "createsByWorkflow", "createAfterTick"].includes(h.kind)));
  for (const id of ["E5-BACKUP-EARLY", "E5-BACKUP-CLOCK", "E5-RETRY"]) assert.ok(!P.CHECKS[id], `${id} removed`);
  for (const name of ["BACKUP_WINDOW_MINUTES", "E5_BACKUP_WAIT_TEXT", "WINDOW_FLAGS", "PENDING_ZEKE_FLAGS", "nothingWrittenProblems"]) assert.equal(P[name], undefined, `${name} removed`);
  // The flags are gone: parseArgs keeps no window / pending list; a member that still carries one is refused.
  const { pushPartPlan, parseArgs, handmadePendingRefusals } = await import("./create-test-records.mjs");
  const a = parseArgs(["--e2e-push", "E5-BACKUP", "--wh503-window-open", "--wh503-zeke-answered"]);
  assert.equal(a.windowsOpen, undefined);
  assert.equal(a.pendingAnswered, undefined);
  assert.ok(!pushPartPlan("E5-BACKUP", 1, { allowed: new Set(), log: { entries: [] }, su9: null }).problems.some((p) => /window|pendingZeke/.test(p)));
  assert.deepEqual(handmadePendingRefusals(Object.keys(P.HANDMADE)), [], "no hand-made record is PENDING ZEKE");
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(src, /--wh503-/, "no --wh503-* flag left");
  assert.match(src, /carries \$\{m\.window \? `window/, "a member with a window or pendingZeke is refused");
});

test("[12/15] the wait constants stay as setting read-backs and the re-enrolment judge; the NJ-B steps come after E5-BACKUP", () => {
  assert.equal(P.CASE_BACKUP_CREATE_WAIT_MINUTES, 10);
  assert.equal(P.EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES, 10);
  assert.deepEqual(P.APP_SETTING_READS.map((x) => x.name), ["EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES", "CASE_BACKUP_CREATE_WAIT_MINUTES", "INTAKE_POLLER_SCHEDULE"]);
  assert.equal(P.CHECKS["E5-BACKUP"].kql.since, "2h");
  // U2-6, NJ-20 (phase B: E10.2 replaces E10.1) and the E7-RULES / E10 checks need the NJ-B Case created by E5-BACKUP first.
  const at = (id) => P.RUN_ORDER.indexOf(id);
  assert.ok(at("E5-B7C") >= 0 && at("E5-B7C") < at("E5-BACKUP"), "B7-C fills the NJ-B BCBA Contact before the trigger");
  assert.ok(at("E5-BACKUP") >= 0 && at("E5-BACKUP") < at("E7-RULES-c") && at("E5-BACKUP") < at("E10-NJ20"));
  assert.ok(P.flatEdits("E7-RULES-c").some((e) => e.set === "NJB" && e.record === "deal" && e.row === "U2-6"));
  assert.ok(P.flatEdits("E10-NJ20").some((e) => e.set === "NJB" && e.record === "guardianContact" && /NJ-20/.test(e.row)));
});

test("[Ruling a] U-28 runs after E11-RESTORE-A in its own push; the X01-1 BCBA Resigned move comes from an active stage", () => {
  assert.ok(!P.flatEdits("E11-ERR-A").some((e) => e.row === "U-28"));
  assert.ok(!P.flatEdits("E11-RESTORE-A").some((e) => (e.set === "COW" && e.record === "bcba" || e.handmade === "PH-NY-B") && P.STAGE_PROPERTY.bcba in (e.props ?? {})));
  assert.equal(P.RUN_ORDER.indexOf("E11-TERM"), P.RUN_ORDER.indexOf("E11-RESTORE-A") + 1);
  const parts = P.pushParts("E11-TERM").map((p) => p.filter((e) => !e.manual).map((e) => e.row)).filter((x) => x.length);
  // PHASE B: INS-B2 after U-28 / X01-1; INS-X1 (1), (2) and INS-X2 on PH-CO-B, each read in its own part.
  assert.deepEqual(parts, [["U-28"], ["restore U-28"], ["X01-1, X07b-2"], ["INS-B2"], ["INS-X1 (1)"], ["INS-X1 (2)"], ["INS-X2"]]);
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
  assert.deepEqual([...P.STAGE_PROPERTIES_SCRIPT_WRITES], ["dealstage", "hs_pipeline_stage", "hs_pipeline"]);
});

// ---- Record first and NJ labels (Zeke 2026-11-25, build chat 4) ----

test("[Zeke 2026-11-25] record first: no planned write sets a Contact-synced employee field; the Contact legs are held in their own push", () => {
  for (const w of PLANNED.filter((x) => ["bcba", "bt"].includes(x.object))) {
    const synced = Object.keys(w.props).filter((p) => P.CONTACT_FED[w.object].includes(p));
    assert.deepEqual(synced, [], `${w.where} writes the read-only property sync ${synced.join(", ")}`);
  }
  const held = P.flatEdits("HELD-RECORD-FIRST");
  assert.deepEqual(held.map((e) => `${e.set}.${e.record} ${e.row}`), [
    "NYW.bcba NYW-U1 (BCBA Contact fields)", "NYW.bt1 NYW-U1 (BT/RBT 1 Contact fields)", "NYW.bt2 NYW-T2-U1 (BT/RBT 2 Contact fields)",
    "COW.bcba COW-U1 (BCBA Contact fields)", "COW.bt1 COW-U1 (BT/RBT 1 Contact fields)", "COW.bt2 COW-T2-U1 (BT/RBT 2 Contact fields)",
    "NJW.bcba NJW-U1 (BCBA Contact fields)", "NJW.bt1 NJW-U1 (BT/RBT 1 Contact fields)", "NJW.bt2 NJW-T2-U1 (BT/RBT 2 Contact fields)",
    "NJB.bcba NJ-19", "NJB.bt1 NJ-9"], // PHASE C: U-39 and BT-088 are live MC-T legs 3 and 4; FIX PASS M2: U2-7b is E13-MANB7
    "switch false (BT/RBT date editable): U2-5, U-33 and BT-084 are record edits");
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
  // The plan's own label table knows both NJ spellings (as src does since 2026-11-25); Zeke 12/09 (C4): they send nothing.
  assert.deepEqual([P.CREDENTIAL_LABELS.nj_insurance_labels["Aetna-NJ"], P.CREDENTIAL_LABELS.nj_insurance_labels["Cigna-NJ"]], [null, null]);
});

test("[12/09 C4] the plan's BCBA credential table equals src: Aetna / Cigna / Carelon from the NY options only; a forgotten mirror fails here", async () => {
  const { BCBA_CREDENTIAL_LABELS_BY_PROPERTY } = await import("../../src/mappings/employees/buildEmployeePayload.mjs");
  assert.deepEqual(P.CREDENTIAL_LABELS, JSON.parse(JSON.stringify(BCBA_CREDENTIAL_LABELS_BY_PROPERTY)));
  const payors = [EL.AETNA, EL.CIGNA, EL.CARELON];
  for (const [property, options] of Object.entries(P.CREDENTIAL_LABELS)) {
    const sent = Object.values(options).filter((id) => payors.includes(id));
    assert.deepEqual(sent.sort(), property === "ny_insurance_labels" ? [...payors].sort() : [], property);
  }
  // CO Medicaid and NY Medicaid unchanged.
  assert.deepEqual([P.CREDENTIAL_LABELS.co_insurance_labels["MCD-CO"], P.CREDENTIAL_LABELS.ny_insurance_labels["MCD FFS-NY"]], [EL.CO_MEDICAID, EL.NY_MEDICAID]);
});

test("[Zeke 2026-11-25] fresh re-run: new rounds for the sets made Contact-first tonight; old round files are never a target", async () => {
  assert.deepEqual(P.SETS.map((s) => `${s.id}:${s.round}`), ["NYW:13", "COW:11", "NJW:6", "NJB:3"]);
  for (const s of P.SETS) assert.equal(P.STATES[P.slotOfRound(s.round)].name, s.state, `${s.id}: same state slot`);
  assert.ok(!P.E2E_ROUNDS.includes(10) && !P.E2E_ROUNDS.includes(8), "rounds 10 and 8 (Contact-first, never entered) are not this run's");
  assert.equal(P.createValues("NYW").deal.dealname, "CR Azure Test R13");
  assert.equal(P.createValues("COW").bcba.bcba_name, `Zeke Swanson Bcba Azure Test Round Eleven ${P.RUN_TAG}`);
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
  // Zeke 12/16 (required fields): the BCBA negatives that blanked `email` (NJ-5, Q8-4b) are removed: email is required in HubSpot.
  for (const k of ["NJ-5", "Q8-4b"]) assert.equal(P.HANDMADE[k], undefined, k);
  // The fallback scope: only a row marked bcbaEmailFallback may leave ucaba_email_address blank or malformed with a valid email.
  const fb = { ...P.createValues("NYW").bcba, ucaba_email_address: "" };
  assert.match(P.createRequirementProblems("bcba", fb).join(), /ucaba_email_address missing/, "W-set rule unchanged");
  assert.deepEqual(P.createRequirementProblems("bcba", fb, { bcbaEmailFallback: true }), []);
  assert.deepEqual(P.createRequirementProblems("bcba", { ...fb, ucaba_email_address: "not-an-email" }, { bcbaEmailFallback: true }), []);
  assert.match(P.createRequirementProblems("bcba", { ...fb, email: "" }, { bcbaEmailFallback: true }).join(), /ucaba_email_address missing.*email missing|email missing.*ucaba_email_address missing/, "both blank: refused");
  const read = { [P.RECORD_GATE]: "true", first_name: "a", last_name: "b", email: "a@b.co", ucaba_email_address: "", date_of_birth: "1980-01-01" };
  assert.deepEqual(P.entryRequirementProblems("bcba", read, { bcbaEmailFallback: true }), []);
  // PHASE B (B-064 INA-B1 / INA-B1m / EM-BAD-B): the fallback records, all marked; the W sets keep UCA = email.
  assert.deepEqual(Object.keys(P.HANDMADE).filter((k) => P.HANDMADE[k].bcbaEmailFallback).sort(), ["EM-BAD-B", "PH-CO-B", "PH-NJ-B", "PH-NY-B"]);
  assert.equal(P.handmadeProps("PH-NY-B").ucaba_email_address, "");
  assert.ok(P.isValidEmail(P.handmadeProps("PH-NY-B").email) && P.isValidEmail(P.handmadeProps("PH-CO-B").email));
  // Zeke 12/16 (B3): INA-B1m (malformed UCA at create) is UNIT-ONLY; PH-CO-B is the INS-X1 placeholder with the UCA blank.
  assert.equal(P.handmadeProps("PH-CO-B").ucaba_email_address, "");
  assert.deepEqual(P.createRequirementProblems("bcba", P.handmadeProps("PH-CO-B"), { bcbaEmailFallback: true }), []);
  assert.deepEqual(P.createRequirementProblems("bcba", P.handmadeProps("PH-NY-B"), { bcbaEmailFallback: true }), []);
  assert.match(P.createRequirementProblems("bcba", P.handmadeProps("PH-NY-B")).join(), /ucaba_email_address missing/, "the fallback only where marked");
  const u2 = P.flatEdits("E13-BLANK-b").find((e) => e.row === "U2-7a");
  assert.equal(u2.props.personal_email, "");
  assert.equal(want(rowsOf("NYW", "bcba", "E13-BLANK-b"), "B9"), P.U1("NYW").bcba.personal_email, "U2-7a: 138069 kept (the U1 value), not cleared");
});

// ---- 12/04 rules (Zeke; NOTES HANDOFF-CURRENT-STATE-2026-12-04 "Rules decided 12/04" and the later 12/04 updates) ----

const section9 = async () => {
  const { readRequirements } = await import("../check-requirements.mjs");
  return new Set(readRequirements(readFileSync(new URL("../../docs/workstreams/architecture-update/BUILD-PLAN.md", import.meta.url), "utf8")).map((r) => r.id));
};

test("[12/15] census match: send_to_onboarding is true in any case, trimmed; the Case option matches exactly", async () => {
  const { entryValueIsSet } = await import("./create-test-records.mjs");
  for (const v of ["true", "True", " TRUE ", "NA;true"]) assert.equal(entryValueIsSet(v, "true"), true, v);
  for (const v of ["false", "NA", "", null, undefined, "Yes"]) assert.equal(entryValueIsSet(v, "true"), false, String(v));
  assert.equal(entryValueIsSet("Yes;Other", "Yes"), true);
  assert.equal(entryValueIsSet("yes", "Yes"), false);
});

test("[12/15 review] run-rule pauses x same-day trigger rule: an employee trigger write is checked again at the write (QF / N-01)", async () => {
  const { sameDayAtWrite } = await import("./create-test-records.mjs");
  const now = new Date().toISOString();
  const twoDaysAgo = new Date(Date.now() - 2 * 86400000).toISOString();
  const bcba = { object: "bcba", label: "NYW/bcba", id: "1" };
  assert.doesNotThrow(() => sameDayAtWrite("R", bcba, { ...P.EMPLOYEE_ENTRY_PROPS }, { hs_createdate: now }));
  assert.throws(() => sameDayAtWrite("R", bcba, { ...P.EMPLOYEE_ENTRY_PROPS }, { hs_createdate: twoDaysAgo }), /same day.*checked again at the write/);
  assert.throws(() => sameDayAtWrite("R", { ...bcba, object: "bt" }, { send_to_onboarding: "true" }, {}), /not readable/);
  assert.doesNotThrow(() => sameDayAtWrite("R", bcba, { home_apt: "x" }, { hs_createdate: twoDaysAgo }), "no trigger written");
  assert.doesNotThrow(() => sameDayAtWrite("R", { object: "deal", label: "NYW/deal", id: "2" }, { enter_in_central_reach: "Yes" }, { hs_createdate: twoDaysAgo }), "the Case has no same-day rule");
});

test("[12/04 rule 1][12/11][12/15] the plan (run of 12/16) still creates on send_to_onboarding = true and Entered = Yes; src no longer reads them (12/22), so the plan needs the new triggers before its next run", async () => {
  // 12/11 (Danny; Zeke "a"): send_to_onboarding replaces send_to_credentialing; stored value "true" (label Yes).
  assert.deepEqual([P.ENTRY.bcba, P.ENTRY.bt, P.EMPLOYEE_ENTRY_YES], ["send_to_onboarding", "send_to_onboarding", "true"]);
  assert.equal(P.REPLACED_EMPLOYEE_ENTRY, "send_to_credentialing");
  assert.equal(P.ENTRY.deal, "enter_in_central_reach", "the Case is unchanged");
  assert.deepEqual([P.entryYesOf("deal"), P.entryYesOf("bcba"), P.entryYesOf("bt")], ["Yes", "true", "true"]);
  // 12/22: src creates on Intake Complete, the United Care email, and Cleared + a start date. The plan was written for
  // the older triggers and is not updated yet; the old constants are gone from src.
  const constants = await import("../../src/constants/hubspot.mjs");
  assert.equal("EMPLOYEE_ENTRY_PROPERTY" in constants, false);
  assert.equal("EMPLOYEE_ENTRY_YES_VALUE" in constants, false);
  assert.equal("EMPLOYEE_CREATE_SIGNAL_PROPERTY" in constants, false);
  assert.equal("CASE_ENTRY_PROPERTY" in constants, false);
  // QF closed (ledger SH-01 / R01): every employee trigger edit writes both boxes.
  for (const e of P.flatEdits("E3-ENTER-W").filter((x) => x.entry && x.record !== "deal")) assert.deepEqual(e.props, { send_to_onboarding: "true", send_to_credentialing: "Yes" }, `${e.set}.${e.record}`);
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id).filter((x) => x.entry && (x.set ? x.record !== "deal" : P.HANDMADE[x.handmade]?.object !== "deal"))) {
    assert.deepEqual(e.props, { ...P.EMPLOYEE_ENTRY_PROPS }, `${id} ${e.row}: both boxes`);
  }
  // Only true / NA / blank are written to send_to_onboarding (its options: BCBA true; BT/RBT true and NA).
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id)) {
    if (e.props && "send_to_onboarding" in e.props) assert.ok(["true", "NA", ""].includes(e.props.send_to_onboarding), `${id} ${e.row}`);
  }
  // 12/11 pruning (Zeke BB4 item 4: "We don't need to test any unticking or ticking"): the X04-2 legs (old triggers alone)
  // and their hand-made records are removed; U-23, U-38 and BR12 no longer write Send to Onboarding.
  assert.ok(!P.PUSHES["E6-X042"], "E6-X042 removed");
  for (const k of ["X04-2", "X04-2-B", "G-3", "G-8", "HM-LV28"]) assert.ok(!P.HANDMADE[k], `${k} removed`);
  assert.ok(!P.CHECKS["E6-NEG"].records.some((r) => ["X04-2", "X04-2-B", "G-3", "G-8", "X02-3"].includes(r.handmade)), "E6-NEG reads no removed record");
  // 12/11 pruning review: X02-3 left with E6.3 / X07a-9 (a hand tick of the creates box).
  assert.ok(!P.HANDMADE["X02-3"], "X02-3 removed (12/11 pruning review)");
  // 12/11 pruning review: E12-UNLINK edits only the NJ-W BCBA / BT/RBT 1 and the CO-W Case; the check reads no NJ-W Case or CO-W BCBA.
  assert.ok(!P.CHECKS["E12-UNLINK"].records.some((r) => (r.set === "NJW" && r.record === "deal") || (r.set === "COW" && r.record === "bcba")), "E12-UNLINK check reads no untouched record");
  const br12 = P.flatEdits("E7-RULES-c").filter((e) => e.row === "BR12");
  assert.deepEqual(br12.map((e) => e.props[P.OLD_EMPLOYEE_ENTRY]), ["Yes - Generic", "No- Made Inactive", ""]);
  for (const id of ["E7-RULES-a", "E7-RULES-c"]) for (const e of P.flatEdits(id).filter((x) => ["U-23", "U-38", "BR12"].includes(x.row))) {
    assert.ok(!("send_to_onboarding" in e.props), `${id} ${e.row} writes no Send to Onboarding (12/11 pruning)`);
  }
});

test("[12/04 Zeke] one test record per state (NY, CO, NJ) for each entity; update rows reuse the create-round records", () => {
  const cover = P.stateCoverage();
  assert.deepEqual(Object.keys(cover), ["NY", "CO", "NJ"]);
  for (const [code, c] of Object.entries(cover)) {
    assert.ok(c && c.deal && c.bcba && c.bt, code);
    const [setId] = c.deal.split(".");
    const v = P.createValues(setId);
    assert.equal(P.stateCodeOf(v.deal.service__stateregion_2), code, `${code} Case`);
    assert.ok(String(v.bcba.location).split(";").map(P.stateCodeOf).includes(code), `${code} BCBA`);
    assert.equal(P.stateCodeOf(v.bt1.location), code, `${code} BT/RBT`);
    for (const r of ["deal", "bcba", "bt1"]) assert.ok(P.pushedRecords(setId).includes(r), `${code} ${r} is created and pushed`);
  }
  // A hand-made record exists only when a set record cannot carry its row: a create-time difference, or a stated reason.
  const ownReason = (h) => h.extra || h.stage || h.expectsMissing || h.copiesFrom || h.guardian || h.exception || h.workdayAtCreate || h.entryAtCreate || h.ownRecord;
  for (const [k, h] of Object.entries(P.HANDMADE)) assert.ok(ownReason(h), `${k}: why can no set record carry ${h.row}?`);
  // Every update push edit on a set targets a set record (no new record for an update row).
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id).filter((x) => x.set)) assert.ok(P.SET_IDS.includes(e.set), `${id} ${e.row}`);
});

test("[12/04] every test record names the requirement it proves (BUILD-PLAN section 9 IDs, as requirement-tests.json)", async () => {
  const ids = await section9();
  assert.ok(ids.size > 50, "section 9 read");
  for (const s of P.SETS) for (const id of s.proves) assert.ok(ids.has(id), `${s.id} proves ${id}`);
  for (const [k, h] of Object.entries(P.HANDMADE)) {
    assert.ok(Array.isArray(h.proves) && h.proves.length, `${k} names what it proves`);
    for (const id of h.proves) assert.ok(ids.has(id), `${k} proves ${id}: not a section 9 ID`);
  }
  // The set records' expectation rows are keyed by requirement ID (the leading token).
  for (const s of P.SETS) for (const r of P.pushedRecords(s.id)) {
    for (const key of Object.keys(rowsOf(s.id, r, "create", { roundFile: { owners: {} } }))) {
      const lead = key.match(/^[A-Z]+\d+/)?.[0];
      assert.ok(ids.has(lead), `${s.id}/${r} row ${key}: ${lead} is not a section 9 ID`);
    }
  }
});

test("[12/04 rule 4, Zeke 12/04] date of birth in the create body of every test record (BT/RBT editable); blank only on DOB-B / DOB-T / CO-30", async () => {
  const plan = readFileSync(new URL("./e2e-plan.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(plan, /2000-01-01/, "no placeholder date in the plan");
  // src reads: the Case phi_date_of_birth (buildClientPayload.mjs:11-14), the BCBA and BT/RBT date_of_birth (buildEmployeePayload.mjs:60-61).
  const clientSrc = readFileSync(new URL("../../src/mappings/client/buildClientPayload.mjs", import.meta.url), "utf8");
  assert.match(clientSrc, /properties\.phi_date_of_birth/);
  const { BT_RBT_DATE_OF_BIRTH_PROPERTY, BCBA_DATE_OF_BIRTH_PROPERTY } = await import("../../src/mappings/employees/buildEmployeePayload.mjs");
  assert.deepEqual([BT_RBT_DATE_OF_BIRTH_PROPERTY, BCBA_DATE_OF_BIRTH_PROPERTY], ["date_of_birth", "date_of_birth"]);
  assert.equal(P.BTRBT_DOB_VIA_CONTACT, false, "Zeke 12/04: the BT/RBT date_of_birth is editable (no longer a property sync)");
  assert.ok(!P.CONTACT_FED.bt.includes("date_of_birth"));
  for (const s of P.SET_IDS) {
    const v = P.createValues(s);
    assert.ok(P.textDateToIso(v.deal.phi_date_of_birth), `${s} Case`);
    for (const r of ["bcba", "bcba2", "bt1", "bt2"]) assert.ok(P.textDateToIso(v[r].date_of_birth), `${s} ${r} in the create body`);
  }
  const blank = Object.keys(P.HANDMADE).filter((k) => !P.HANDMADE[k].exception && !P.HANDMADE[k].copiesFrom)
    .filter((k) => !P.textDateToIso(P.HANDMADE[k].object === "deal" ? P.handmadeProps(k).phi_date_of_birth : P.handmadeProps(k).date_of_birth));
  // PHASE B: DOB-U-B (BCBA "02/30/1990") and R20-T (BT/RBT) hold an unreadable date on purpose (error before any call).
  assert.deepEqual(blank.sort(), ["CO-30", "DOB-B", "DOB-T", "DOB-U-B", "R20-T"]);
  assert.equal(P.HANDMADE["X04-3a"], undefined, "12/16: email required in HubSpot (REQUIRED_BLANK_DROPPED)");
  for (const o of ["bcba", "bt"]) assert.ok(P.REQUIRED_CREATE_PROPERTIES[o].includes("date_of_birth"), `${o}: a read-only date_of_birth stops the create run`);
  assert.match(P.createRequirementProblems("bt", { ...P.createValues("NYW").bt1, date_of_birth: "" }).join(), /date_of_birth missing or wrong \(T2/);
  const read = { [P.RECORD_GATE]: "true", first_name: "a", last_name: "b", email: "a@b.co", ucaba_email_address: "a@b.co" };
  assert.match(P.entryRequirementProblems("bt", read).join(), /date_of_birth missing or wrong \(T2: the date of birth written at create/);
  for (const k of ["DOB-B", "DOB-T"]) {
    assert.ok(P.flatEdits("E3-ENTER-HM").some((e) => e.handmade === k && e.entry && e.error), `${k} Entered as an error row`);
    assert.ok(P.CHECKS["E3-HM"].records.some((r) => r.handmade === k && r.cr === "absent"), `${k} checked, no CR record`);
  }
  // The Contact workflow is only observed for the date: --e2e-contact-dob writes no date; no BT/RBT push waits for it.
  // Zeke 12/16 (T2): it writes the Round 1 gender_employee on each pushed set BT/RBT's Contact (the BT/RBT gender source).
  const script = await import("./create-test-records.mjs");
  const cTargets = script.contactDobTargets();
  assert.deepEqual(cTargets.map((x) => x.label), ["NYW/bt1", "NYW/bt2", "COW/bt1", "COW/bt2", "NJW/bt1", "NJW/bt2", "NJB/bt1"]);
  for (const x of cTargets) {
    assert.deepEqual(Object.keys(x.values), ["gender_employee"], x.label);
    assert.ok(P.BT_GENDER_OPTIONS.includes(x.values.gender_employee), x.label);
  }
  assert.equal(script.contactFedHolds("gender_employee", "male", "Male"), true);
  assert.equal(script.contactFedHolds("gender_employee", "male", ""), false);
  assert.deepEqual(script.writeDoorProblems("PATCH", `/crm/v3/objects/${P.TYPES.bt}/1`, { properties: { date_of_birth: "2/20/1992" } }), []);
  assert.ok(P.flatEdits("E11-FORCED-LV18").some((e) => e.row === "BT-084" && e.props?.date_of_birth === "01/05/90" && e.skip));
});

test("[switch] BTRBT_DOB_VIA_CONTACT=true (a portal where the BT/RBT date is still a property sync) keeps the Contact path, with 0 calls", () => {
  const probe = `
    const P = await import(${JSON.stringify(new URL("./e2e-plan.mjs", import.meta.url).href)});
    const S = await import(${JSON.stringify(new URL("./create-test-records.mjs", import.meta.url).href)});
    const v = P.createValues("NYW");
    const read = { sandbox_test_field: "true", first_name: "a", last_name: "b", email: "a@b.co" };
    let calls = 0; globalThis.fetch = () => { calls += 1; throw new Error("refused"); };
    const log = console.log; console.log = () => {};
    await S.main(["--e2e-contact-dob", "--offline"]);
    console.log = log;
    console.log(JSON.stringify({
      sw: P.BTRBT_DOB_VIA_CONTACT, fed: P.CONTACT_FED.bt.includes("date_of_birth"), btDob: "date_of_birth" in v.bt1, btYes: "send_to_onboarding" in v.bt1,
      bcbaYes: v.bcba.send_to_onboarding, contactDob: v.employeeContactDob.bt1,
      enterW: P.flatEdits("E3-ENTER-W").filter((e) => !e.manual).map((e) => e.set + "." + e.record),
      hmEntered: ["LV-32a"].every((k) => P.flatEdits("E3-ENTER-HM").some((e) => e.handmade === k && e.entry)),
      u23b: P.flatEdits("E13-BLANK-SRC").some((e) => e.handmade === "U2-3b-T" && e.entry),
      x043: P.HANDMADE["X04-3a"] ?? null, dobt: P.handmadeContactDob("DOB-T"), targets: S.contactDobTargets().length,
      stop: P.entryRequirementProblems("bt", read).join(), heldBt084: P.flatEdits("HELD-RECORD-FIRST").some((e) => /BT-084/.test(e.row)), calls
    }));`;
  const out = spawnSync(process.execPath, ["--input-type=module", "-e", probe], { env: { ...process.env, E2E_BTRBT_DOB_VIA_CONTACT: "true", E2E_ROUNDS_DIR: ROUNDS }, encoding: "utf8" });
  assert.equal(out.status, 0, out.stderr);
  const r = JSON.parse(out.stdout.trim().split("\n").at(-1));
  assert.equal(r.sw, true);
  assert.deepEqual([r.fed, r.btDob, r.btYes, r.bcbaYes], [true, false, false, "true"], "BT/RBT: no date and no Yes in the create body; BCBA unchanged");
  assert.ok(P.textDateToIso(r.contactDob));
  assert.deepEqual(r.enterW, ["NYW.bt1", "NYW.deal", "NYW.bt2", "COW.bt1", "COW.bt2", "COW.deal", "NJW.bt1", "NJW.bt2", "NJW.deal"]);
  assert.ok(r.hmEntered && r.u23b, "the BT/RBT Entered pushes come back");
  assert.equal(r.x043, null, "X04-3a removed 12/16 (required fields)");
  assert.equal(r.dobt, "");
  assert.ok(r.targets > 0);
  assert.match(r.stop, /the Contact workflow 1925735491 did not make the Contact, or --e2e-contact-dob/);
  assert.ok(r.heldBt084);
  assert.equal(r.calls, 0);
});

test("[12/04 rule 5] Medicaid ID state: C32 sends '<ID> <ST>' (format confirmed), the ID alone with a blank state; same rule as src", async () => {
  const { medicaidIdWithState } = await import("../../src/mappings/client/buildClientMetadata.mjs");
  for (const [id, st] of [["AB12345C", "NY"], ["AB12345C", ""], ["", "NY"], ["AB12 NY", "NY"], ["ab12 ny", "NY"], ["AB NJ", "NY"]]) {
    assert.equal(P.medicaidIdWithState(id, st), medicaidIdWithState(id, st) ?? "", `${id} / ${st}`);
  }
  assert.equal(want(rowsOf("NYW", "deal", "create"), "C32"), "AZTMCD0013 NY");
  assert.equal(want(rowsOf("COW", "deal", "create"), "C32"), "AZTMCD0011 CO");
  assert.equal(want(rowsOf("NJW", "deal", "create"), "C32"), "AZTMCD006 NJ", "C-full fills the NJ-W state");
  assert.equal(want(rowsOf("NJB", "deal", "create"), "C32"), "AZTMCD003", "NJ-B: blank state, the ID alone");
  assert.equal(P.U1("NYW").deal.referring_provider_medicaid_id_state, "CO", "U1 moves the state");
  assert.deepEqual(rowsOf("NYW", "deal", "create").C32[0].src, ["deal.referring_provider_medicaid_id", "deal.referring_provider_medicaid_id_state"]);
});

test("[12/04 rule 6] Case stage labels: the 15 IDs are one group equal to src; every test Case has a dealstage; held unchanged while case_status is blank", async () => {
  const { CASE_STAGE_LABELS, CASE_STAGE_LABEL_GROUP_IDS, CASE_STATUS_BLANK_STAGE_LABELS_SKIPPED } = await import("../../src/mappings/client/caseStageLabels.mjs");
  assert.equal(P.CASE_STATUS_BLANK_WARNING, CASE_STATUS_BLANK_STAGE_LABELS_SKIPPED, "the warning name equals src (working tree)");
  assert.deepEqual(Object.fromEntries(Object.entries(P.CASE_STAGE_LABELS).map(([k, v]) => [k, [...v]])),
    Object.fromEntries(Object.entries(CASE_STAGE_LABELS).map(([k, v]) => [k, v.labelIds])));
  assert.deepEqual([...P.CASE_STAGE_LABEL_GROUP].sort(), [...CASE_STAGE_LABEL_GROUP_IDS].sort());
  assert.equal(P.CASE_STAGE_LABEL_GROUP.length, 15);
  const key = "BR19 (Case stage labels, Docs CL-06 to CL-24)";
  for (const s of P.SETS) {
    const v = P.createValues(s.id);
    assert.equal(v.deal.dealstage, P.STAGES[s.stage], `${s.id} carries its planned stage`);
    // G0-15 "onStageMove": the label verdicts are judged on the case_status read back (here: the create value read).
    const row = rowsOf(s.id, "deal", "create", { hubspotState: { deal: { case_status: v.deal.case_status } } })[key][0];
    assert.deepEqual(row.want, [...P.CASE_STAGE_LABELS[v.deal.dealstage]], s.id);
    assert.deepEqual([...row.group].sort(), [...CASE_STAGE_LABEL_GROUP_IDS].sort(), `${s.id}: the whole group is judged`);
  }
  for (const k of Object.keys(P.HANDMADE).filter((x) => P.HANDMADE[x].object === "deal")) assert.ok(P.handmadeProps(k).dealstage, `${k} has a stage`);
  assert.equal(P.handmadeProps("X01-4").dealstage, P.STAGES.cleanup1, "a row's own stage wins over the set's");
  // COW: Cold in a Warm IA stage: main label In-Active (case_status), stage labels still sent.
  const cowCold = { hubspotState: { deal: { case_status: "Cold" } } };
  assert.deepEqual(want(rowsOf("COW", "deal", "create", cowCold), "CL3"), [P.LABELS.client.inactive]);
  assert.deepEqual(want(rowsOf("COW", "deal", "create", cowCold), key), [1142656, 1052657]);
  // Without the read the rows are SKIP (NOT PROVEN), naming the read (LB-06).
  assert.match(want(rowsOf("COW", "deal", "create"), "CL3"), /^SKIP: case_status is written by workflows .*--e2e-status/);
  // Zeke, later 12/04 (as built in src): a blank case_status manages neither the main label nor the stage group:
  // the labels held stay, with a warning (NJ-W LV-34 blanks it).
  assert.equal(P.expectedStageLabels("1278121498", ""), null);
  assert.equal(P.CASE_STATUS_BLANK_WARNING, "case_status_blank_stage_labels_skipped");
  assert.deepEqual(P.expectedStageLabels("1278121498", "Warm"), [1052646, 1132637]);
  assert.deepEqual(P.expectedStageLabels("999", "Warm"), [], "a stage not in the table: the whole group removed");
  const lv34 = P.flatEdits("E13-BLANK-d").find((e) => e.row === "LV-34");
  assert.match(lv34.note, /held unchanged.*case_status_blank_stage_labels_skipped/);
  // Resolve every case_status write of the NJ-W Case up to LV-34 (E4-U1W Warm->Cold, NJ-8, LV-40), so the held labels are known.
  const resolved = {};
  for (const id of P.RUN_ORDER.slice(0, P.RUN_ORDER.indexOf("E13-BLANK-d") + 1)) for (const e of P.flatEdits(id)) {
    if (e.set === "NJW" && e.record === "deal" && e.props?.case_status) resolved[`${id}#${e.idx}.case_status`] = e.props.case_status.$caseStatus;
  }
  // G0-15 "onStageMove": the target step is judged on the case_status read back (blank after LV-34).
  const blankRead = { hubspotState: { deal: { case_status: "" } } };
  const at = rowsOf("NJW", "deal", "E13-BLANK-d", { resolved, ...blankRead });
  assert.ok(at[key][0].keepFromBefore && at[key][0].type === "labels", "the stage group is judged as held, not emptied");
  // Review S6: the held value is what the stage group held before LV-34 (with every NJ-W stage move resolved).
  const stageResolved = { ...resolved };
  let current = P.createValues("NJW").deal.dealstage;
  const firstBefore = {};
  for (const id of P.RUN_ORDER.slice(0, P.RUN_ORDER.indexOf("E13-BLANK-d") + 1)) for (const e of P.flatEdits(id)) {
    // PHASE B (ruling 10): E7-STAGE reaches First Three Days through the workflow (movesTo), not a dealstage write.
    if (e.set === "NJW" && e.record === "deal" && e.movesTo) { current = P.STAGES[e.movesTo]; continue; }
    const raw = e.set === "NJW" && e.record === "deal" ? e.props?.dealstage : undefined;
    if (!raw || typeof raw !== "object") continue;
    firstBefore[id] ??= current;
    current = "$stage" in raw ? (P.STAGES[raw.$stage] ?? "999999") : firstBefore[raw.$before];
    stageResolved[`${id}#${e.idx}.dealstage`] = current;
  }
  // The main label (CL3 follows the stage too since src Change 4): held from before LV-34.
  const atAll = rowsOf("NJW", "deal", "E13-BLANK-d", { resolved: stageResolved, ...blankRead });
  // The step before LV-34 (E13-U23B since E13-BLANK-c left, 12/16) is judged on its own read: the modelled value there (the earlier steps use the model).
  const readC = { hubspotState: { deal: { case_status: P.stateAt("NJW", "E13-U23B", { resolved: stageResolved }).state.deal.case_status } } };
  assert.deepEqual(want(atAll, "CL3"), want(rowsOf("NJW", "deal", "E13-U23B", { resolved: stageResolved, ...readC }), "CL3"), "the main label held before LV-34 stays");
  assert.ok(want(atAll, "CL3").length === 1, "a main label was held (Cold after LV-40)");
  const held = rowsOf("NJW", "deal", "E13-BLANK-d", { resolved: stageResolved, ...blankRead })[key][0];
  const lastManaged = rowsOf("NJW", "deal", "E13-U23B", { resolved: stageResolved, ...readC })[key][0];
  assert.equal(lastManaged.type, "labels");
  assert.deepEqual(held.want, lastManaged.want, "the held stage labels equal the labels managed before LV-34");
  assert.deepEqual(held.want, [...P.CASE_STAGE_LABELS[current]], `NJ-W was in ${current} before LV-34`);
  assert.deepEqual(at[key][0].src, ["deal.case_status"], "the stage is not a source while case_status is blank");
});

test("[12/04 rule 3, Zeke later 12/04] Care Coordinator follows hubspot_owner_id: removed -> cleared; a deactivated owner is still sent", async () => {
  assert.match(P.DEACTIVATED_OWNER_NOTE, /NOT cleared/);
  const owner = P.flatEdits("E7-OWNER");
  assert.deepEqual(owner.filter((e) => /deactivated/.test(e.row)).filter((e) => e.precondition).map((e) => e.note), [P.DEACTIVATED_OWNER_NOTE, P.DEACTIVATED_OWNER_NOTE]);
  // FZ-1 (Zeke 12/11, ledger F-07d): 53599323 is already deactivated: no hand step deactivates or reactivates it; the
  // script writes it, reads it back, and puts the test owner back (part 4); a refusal makes the leg UNIT-ONLY.
  assert.ok(!owner.some((e) => e.manual && /Zeke (deactivates|reactivates)/.test(e.manual)), "no hand deactivation");
  const parts = P.pushParts("E7-OWNER");
  assert.equal(parts.length, 4);
  assert.deepEqual(parts[3].map((e) => [`${e.set}.${e.record}`, e.props.hubspot_owner_id]).sort(), [["NYW.bcba", { $before: "E7-OWNER" }], ["NYW.deal", P.OWNER_CHANGE]], "the owners back (FIX PASS M1: B11-2 removed, the BCBA gets the owner it held before E7-OWNER)");
  for (const e of parts[1].filter((x) => !x.manual)) assert.match(e.note, /refuses the write -> UNIT-ONLY/);
  // Filled 12/04 from the sandbox read (NOTES matrix-inputs table 4): an owner ID only; the leg first assigns it.
  assert.equal(P.GATE.open["E7-OWNER.deactivateOwner"], "53599323");
  assert.deepEqual(P.pushHolds("E7-OWNER"), [], "no longer held");
  assert.ok(P.pushHolds("E7-OWNER", NULL_GATE).some((h) => /GATE\.open\["E7-OWNER\.deactivateOwner"\]/.test(h.hold)), "held while the fill-in is empty");
  const assign = P.pushParts("E7-OWNER")[1].filter((e) => !e.manual);
  assert.deepEqual(assign.map((e) => `${e.set}.${e.record}`).sort(), ["NYW.bcba", "NYW.deal"], "it is put on the test Case and BCBA before Zeke deactivates it");
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id)) {
    const text = `${e.note ?? ""} ${e.manual ?? ""}`;
    if (/deactivat/i.test(text) && /cleared/i.test(text)) assert.match(text, /NOT cleared/, `${id} ${e.row}: no clear for a deactivated owner`);
  }
  for (const [row, rec] of [["NJ-16", "deal"], ["B11-3", "bcba"]]) assert.match(P.flatEdits("E7-RULES-a").find((e) => e.row === row && e.record === rec).note, /owner removed, (138851|140495) cleared/);
  // The read-back keeps no name or address: the archived (deactivated) owner is still an owner.
  const { ownerReadBack } = await import("./create-test-records.mjs");
  const rb = ownerReadBack({ firstName: "Test", lastName: "Coordinator", email: "x@y.z", archived: true });
  assert.deepEqual(Object.keys(rb).sort(), ["archived", "emailHash", "status", "testNames", "valueHash"]);
  // F-07d: a SHA-256 of the full three-line value src sends (careCoordinatorValue), for every owner; never the lines.
  const { careCoordinatorValue } = await import("../../src/mappings/shared/careCoordinator.mjs");
  const { createHash } = await import("node:crypto");
  assert.equal(rb.valueHash, createHash("sha256").update(careCoordinatorValue({ firstName: "Test", lastName: "Coordinator", email: "x@y.z" }).value).digest("hex"));
  assert.match(ownerReadBack({ firstName: "A", lastName: "B", email: "a@b.c" }).valueHash, /^[0-9a-f]{64}$/, "a hash for a non-test owner too");
  assert.equal(rb.status, "owner");
  assert.ok(!JSON.stringify(rb).includes("x@y.z"));
  assert.equal(ownerReadBack(null).status, "not_found");
  assert.equal(ownerReadBack({ firstName: "A", lastName: "B", email: "a@b.c" }).emailHash, null, "no hash for a non-test owner");
  assert.deepEqual(want(rowsOf("NYW", "bt1", "create"), "B11-5 (no 140495 on a BT/RBT)"), "", "nothing for a BT/RBT");
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(src, /coordinator_export_status|care_coordinator_first_name|COORDINATOR_WORKFLOWS|Team Member records/);
});

test("[12/04 rule 9] a second record with a linked record's Workday ID: E4-DUPWD after E4-WD, error ANOTHER_HUBSPOT_RECORD_LINKED (text equals src)", async () => {
  const { ANOTHER_HUBSPOT_RECORD_LINKED } = await import("../../src/constants/syncReasons.mjs");
  assert.equal(P.ANOTHER_HUBSPOT_RECORD_LINKED_TEXT, ANOTHER_HUBSPOT_RECORD_LINKED);
  assert.ok(P.RUN_ORDER.indexOf("E4-DUPWD") > P.RUN_ORDER.indexOf("E4-WD"));
  assert.equal(P.handmadeProps("HM-DUPWD-B").workday_id, P.setById("NYW").workday.bcba);
  assert.equal(P.handmadeProps("HM-DUPWD-T").workday_id, P.setById("NYW").workday.bt1);
  const entries = P.flatEdits("E4-DUPWD").filter((e) => e.entry);
  assert.deepEqual(entries.map((e) => [e.handmade, Boolean(e.error)]), [["HM-DUPWD-B", true], ["HM-DUPWD-T", true]]);
  assert.deepEqual(P.CHECKS["E4-DUPWD"].hubspot, [{ kind: "statusReason", value: "error", reason: ANOTHER_HUBSPOT_RECORD_LINKED }]);
  assert.ok(P.CHECKS["E4-DUPWD"].records.every((r) => r.cr === "absent"), "no CentralReach employee");
});

test("[12/15 Zeke Messages 6, 7] no check expects centralreach_creates_only as the create gate (LV-41, REENROL, G0-7b removed)", async () => {
  assert.deepEqual(P.CREATE_WEBHOOK_WORKFLOWS, { bcba: "1928012921", bt: "1927972219" });
  assert.equal(P.HANDMADE["HM-REENROL-B"], undefined, "no extra BCBA");
  assert.equal(P.PUSHES["E3-REENROL"], undefined);
  for (const s of P.W_SETS) assert.equal(P.createValues(s).bcba.send_to_onboarding, "true", `${s} BCBA: the trigger is in its create body`);
  const kinds = Object.values(P.CHECKS).flatMap((c) => c.hubspot.map((h) => h.kind));
  for (const k of ["createsByWorkflow", "createAfterTick", "createsBlank", "backupCreateAfterWait"]) assert.ok(!kinds.includes(k), `${k}: no check uses it`);
  for (const name of ["createTimingProblems", "REENROL_READ_TEXT", "reenrolmentExercised"]) assert.equal(P[name], undefined, `${name} removed`);
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  for (const re of [/kind === "createsByWorkflow"/, /kind === "createAfterTick"/, /NOT PROVEN REENROL/, /G0-7b \$\{h\.id\}/, /waitForCreatesTick/]) assert.doesNotMatch(src, re);
  // The scripts still never write the box (decision 2), and the update gate is unchanged.
  assert.deepEqual(P.GATE_BOXES, ["centralreach_creates_only", "centralreach_updates_only"]);
  assert.match(P.writeViolations({ centralreach_creates_only: "true" }).join(), /gate box/);
  assert.ok(Object.values(P.CHECKS).some((c) => c.hubspot.some((h) => h.kind === "promoteTiming")), "BR4-P (the updates-box tick timing) stays");
});

test("[12/04 Zeke, employee pollers are backups only] not due: nothing written; due: one create after the wait; webhook create unaffected", () => {
  // 12/15 (Zeke Q12-3): the not-due read (E5-BACKUP-EARLY, nothingWritten) is removed; the backup create is UNIT-ONLY.
  assert.equal(P.BACKUP_CREATE_NOT_DUE, "backup_create_not_due");
  assert.equal(P.BACKUP_CREATE_CLOCK_UNREADABLE, "backup_create_clock_unreadable");
  // Webhook unaffected: the S1 run check after an Entered write (3 minutes) is shorter than the employee wait, and
  // 12/15: the create-after-tick judge is removed (no create gate box); App Insights `source` names the webhook.
  assert.ok(3 < P.EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES, "a webhook create is seen inside S1's 3 minutes, well before any backup create");
  // No row expects a poller employee create without the wait.
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id)) {
    assert.doesNotMatch(`${e.note ?? ""} ${e.manual ?? ""} ${e.expectsMissing?.outcome ?? ""}`, /poller within one or two poll cycles|by the poller\.|poller creates (it|this employee)/, `${id} ${e.row}`);
  }
  assert.doesNotMatch(P.setById("NJB").createdBy, /^poller/);
});

test("[review 12/04 S2, S4, M1] the Paused stage, a stage outside the label table, the deactivated owner read back first", () => {
  const { CASE_STAGE_LABELS } = P;
  assert.equal(P.STAGES.paused, "1344955718", "the Paused stage");
  assert.deepEqual([...CASE_STAGE_LABELS[P.STAGES.paused]], [1052650]);
  assert.deepEqual([...CASE_STAGE_LABELS[P.STAGES.restaffingPausedNoBt]], [1052664], "Restaffing- Paused-No BT kept under its own key");
  // PHASE B (BCBA review): U-16 is removed from E7-RULES-c (no W-set Case at an Inactive stage before Active-expecting
  // legs); the Paused labels are judged on the SDI-PAU Case (SDI-C1) and the walk Case (B7).
  assert.ok(!P.flatEdits("E7-RULES-c").some((e) => /U-16|CO-13/.test(e.row ?? "")), "U-16 and CO-13 removed");
  assert.match(P.SDI_CASE_NOTE.paused, /In-Active Client \+ Paused 1052650, no staffing label/);
  assert.ok(P.flatEdits("E7-SDI").some((e) => e.handmade === "SDI-PAU" && e.props?.dealstage?.$stage === "paused" && e.row === "SDI-C1"));
  assert.deepEqual(P.expectedStageLabels(P.STAGES.paused, "Cold"), [1052650]);
  // A stage outside the table: no stage label at all; held until GATE.stages.noLabelStage is read.
  assert.deepEqual(P.expectedStageLabels("999999", "Warm"), []);
  assert.equal(P.STAGES.noLabelStage, "1136629064", "filled from the 12/04 sandbox read");
  assert.equal(P.CASE_STAGE_LABELS[P.STAGES.noLabelStage], undefined, "outside the label table");
  assert.deepEqual(P.pushHolds("E7-STAGE-NOLABEL"), []);
  assert.ok(P.pushHolds("E7-STAGE-NOLABEL", NULL_GATE).some((h) => /GATE\.stages\.noLabelStage/.test(h.hold)));
  assert.deepEqual(P.pushHolds("E7-STAGE-NOLABEL", FILLED_GATE), [], "not held once read");
  // The preflight matches the stages by ID (sandbox labels carry an emoji prefix; 1341412154's ends "BTBT)"), IA stages included.
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.match(src, /for \(const key of \["firstThreeDays", "serviceReady", "cold", "paused", "restaffingPausedNoBt", "discharged", "initialAssessment", "pendingIaAuth", "noLabelStage"\]\)/);
  assert.match(src, /String\(st\.id\) === String\(id\)/);
  // The deactivated-owner leg reads back that HubSpot kept the owner before its writes (S2).
  const part3 = P.pushParts("E7-OWNER")[2].filter((e) => !e.manual);
  assert.equal(part3.length, 2);
  for (const e of part3) assert.deepEqual(e.precondition, { property: "hubspot_owner_id", want: "equals", open: "E7-OWNER.deactivateOwner" });
  const gate = { open: { "E7-OWNER.deactivateOwner": "555" } };
  assert.deepEqual(P.preconditionProblems(part3[0].precondition, "555", [], null, gate), []);
  assert.match(P.preconditionProblems(part3[0].precondition, "", [], null, gate).join(), /did not keep it/);
  assert.match(P.preconditionProblems(part3[0].precondition, "555", [], null, { open: {} }).join(), /not filled/);
});

test("[review 12/04 S6, S7] the judges as pure functions; HM-DUPWD creates are under the SU-9 gate", async () => {
  const { ANOTHER_HUBSPOT_RECORD_LINKED } = await import("../../src/constants/syncReasons.mjs");
  const exp = { value: "error", reason: ANOTHER_HUBSPOT_RECORD_LINKED };
  assert.deepEqual(P.statusReasonProblems({ last_sync_status: "error", last_sync_error: ANOTHER_HUBSPOT_RECORD_LINKED }, exp, "employee_id"), []);
  assert.match(P.statusReasonProblems({ last_sync_status: "success" }, exp, "employee_id").join(), /last_sync_status success, expected error/);
  assert.match(P.statusReasonProblems({ last_sync_status: "error", last_sync_error: "other" }, exp, "employee_id").join(), /differs/);
  assert.match(P.statusReasonProblems({ last_sync_status: "error", last_sync_error: ANOTHER_HUBSPOT_RECORD_LINKED, employee_id: "9" }, exp, "employee_id").join(), /CR ID is present/);
  const { handmadePlan } = await import("./create-test-records.mjs");
  const now = Date.parse("2026-12-05T18:00:00Z");
  for (const k of ["HM-DUPWD-B", "HM-DUPWD-T"]) {
    assert.ok(handmadePlan(k, { su9: null, now }).holds.some((h) => /^SU-9 \(S3\): workday_id write refused/.test(h)), `${k} held without SU-9`);
    const pass = { at: "2026-12-05T15:00:00Z", pass: true, values: [...P.SU9_WORKDAY_VALUES], held: {} };
    assert.deepEqual(handmadePlan(k, { su9: pass, now }).holds, [], `${k} not held with today's SU-9 PASS`);
  }
  assert.deepEqual(handmadePlan("G-4", { su9: null, now }).holds, [], "no Workday ID: no SU-9 hold");
});

test("[12/04 rule 7] Workday ID format equals src; every planned in-format value matches; off-format values are sent (no error row)", async () => {
  const { workdayIdIsValid } = await import("../../src/lib/syncDecisions.mjs");
  for (const v of ["1234567", "2999999", "3916582", "651237", " 1774195 ", "12345678"]) assert.equal(P.WORKDAY_ID_FORMAT.test(v.trim()), workdayIdIsValid(v), v);
  for (const s of P.SETS) for (const v of Object.values(s.workday)) assert.match(v, P.WORKDAY_ID_FORMAT, `${s.id} ${v}`);
  for (const id of P.RUN_ORDER.filter((x) => !x.startsWith("HELD-"))) for (const e of P.flatEdits(id).filter((x) => typeof x.props?.workday_id === "string" && x.props.workday_id && !x.hold)) {
    assert.ok(!e.error, `${id} ${e.row}: a Workday ID write is never an error row by its format`);
  }
});

test("[review 12/04 M3] check-cr-record: no Workday ID as External System ID; SU-9 reads both places CentralReach holds a Workday ID; GET only", async () => {
  const cr = await import("./check-cr-record.mjs");
  await assert.rejects(cr.main(["--round", "13", "--record", "bt1", "--workday-id", "1234567"]), /--workday-id is removed \(12\/04 rule 2\)/);
  const src = readFileSync(new URL("./check-cr-record.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(src, /workdayLookup|startsWith\("workday:"\)|workdayIdOverride|roundFile\.workdayIds/, "the Workday-ID lookups are gone");
  const su9 = src.slice(src.indexOf("async function workdayCheck"), src.indexOf("// M3: a --cr-id bound"));
  assert.match(su9, /byExternalSystemId\?ExternalSystemId=/, "(a) older employees: the External System ID lookup");
  assert.match(su9, /\/contacts\/\$\{crId\}\/metadata/, "(b) field 148668 of this run's CR employees");
  assert.match(su9, /WORKDAY_FIELD/);
  assert.match(su9, /scope:/, "the SU-9 file records what was searched");
  assert.doesNotMatch(su9, /7-digit/);
  assert.match(src, /function guardedFetch[\s\S]{0,400}GET/, "the GET-only door is kept");
  for (const [k, v] of Object.entries(P.SETS.flatMap((s) => Object.entries(s.workday)))) assert.ok(P.SU9_WORKDAY_VALUES.includes(v[1]), `${k}`);
});

// ---- Final pass (Zeke 12/04 Message D; re-review should-fixes; sandbox read 12/04) ----

test("[Zeke 12/04][12/11] Send to Onboarding = true in the create body of every employee that proves a create; blank only where a row needs it", async () => {
  // Zeke 12/04 (BT/RBT date editable): BCBA and BT/RBTs carry Yes at create, except NY-W's BT/RBT 2 (part 2 of E3-ENTER-W).
  for (const s of P.W_SETS) for (const r of ["bcba", "bt1", "bt2"]) {
    if (s === "NYW" && r === "bt2") assert.ok(!("send_to_onboarding" in P.createValues(s)[r]), "NYW/bt2 entered later");
    else assert.equal(P.createValues(s)[r].send_to_onboarding, "true", `${s}/${r}`);
  }
  for (const r of ["bcba", "bt1", "bt2", "bcba2"]) assert.ok(!("send_to_onboarding" in P.createValues("NJB")[r]), `NJB/${r}: set inside WH-503 (backup create) or never pushed`);
  for (const s of P.SET_IDS) assert.ok(!("send_to_onboarding" in P.createValues(s).bcba2), `${s}/bcba2 never pushed`);
  // QF closed (ledger SH-01 / R01): send_to_credentialing = Yes goes with send_to_onboarding = true in every create body, never alone.
  for (const s of P.SET_IDS) for (const r of ["bcba", "bt1", "bt2", "bcba2"]) {
    const v = P.createValues(s)[r] ?? {};
    assert.equal(v.send_to_credentialing, v.send_to_onboarding === "true" ? "Yes" : undefined, `${s}/${r}`);
  }
  for (const k of Object.keys(P.HANDMADE).filter((x) => ["bcba", "bt"].includes(P.HANDMADE[x].object))) {
    const v = P.handmadeProps(k);
    assert.equal(v.send_to_credentialing, v.send_to_onboarding === "true" ? "Yes" : undefined, `${k}: both boxes or neither`);
  }
  const atCreate = Object.keys(P.HANDMADE).filter((k) => P.HANDMADE[k].entryAtCreate).sort();
  // QP 3.3 item 3: the walk Case WALK-C is Entered at create too (one webhook create, QO).
  // PHASE B: the six E7.S Cases too (Entered at create; their employees are Entered at E7.S part 1).
  // PHASE B: LV-32b dropped (BT/RBT review).
  assert.deepEqual(atCreate, ["LV-32a", "SDI-2C-A", "SDI-2C-B", "SDI-CL", "SDI-DIS", "SDI-DISQ", "SDI-PAU", "U2-3b-T", "WALK-C"]);
  assert.equal(P.HANDMADE["HM-REENROL-B"], undefined, "coverage fix 12/11: REENROL is read on the set BCBAs, no extra record");
  for (const k of atCreate) {
    assert.equal(P.handmadeProps(k)[P.ENTRY[P.HANDMADE[k].object]], P.entryYesOf(P.HANDMADE[k].object), k);
    for (const id of P.RUN_ORDER) assert.ok(!P.flatEdits(id).some((e) => e.handmade === k && e.entry), `${k} is never Entered again by ${id}`);
  }
  // Every other hand-made employee keeps it blank at create, and its row says why (a setting, a read, a later step, or a negative).
  for (const [k, h] of Object.entries(P.HANDMADE).filter(([, x]) => ["bcba", "bt"].includes(x.object) && !x.entryAtCreate)) {
    assert.ok(!("send_to_onboarding" in P.handmadeProps(k)), k);
  }
  // No set employee is Entered by a push except NJ-B's (inside WH-503) and NY-W's BT/RBT 2 (second step).
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id).filter((x) => x.entry && x.set && x.record !== "deal")) {
    assert.ok(e.set === "NJB" || `${e.set}.${e.record}` === "NYW.bt2", `${id} ${e.row}`);
  }
  // Run order (12/16, Zeke: "No smoke test from here on out"): the sets are named; no NY-W-first gate.
  assert.match(P.setRunOrderProblem(undefined), /no --only/);
  assert.equal(P.setRunOrderProblem("NYW,COW,NJW,NJB"), null);
  assert.equal(P.setRunOrderProblem("COW"), null);
  assert.equal(P.setRunOrderProblem("NYW"), null);
  // Last-fix review (a): "judged" = both reads recorded PASS today (not the 60 s read-back).
  const now = Date.parse("2026-12-05T18:00:00Z");
  const both = { "E3-NYW": { hubspot: { pass: true, at: "2026-12-05T17:00:00Z" }, centralReach: { pass: true, at: "2026-12-05T17:01:00Z" } } };
  assert.equal(P.e3NywPassed(both, now), true);
  assert.equal(P.e3NywPassed({ "E3-NYW": { hubspot: both["E3-NYW"].hubspot } }, now), false, "the CentralReach read is needed too");
  assert.equal(P.e3NywPassed({ "E3-NYW": { ...both["E3-NYW"], centralReach: { pass: false, at: "2026-12-05T17:01:00Z" } } }, now), false);
  assert.equal(P.e3NywPassed(both, Date.parse("2026-12-06T18:00:00Z")), false, "today only");
  const { recordCheckResult } = await import("./create-test-records.mjs");
  assert.deepEqual(recordCheckResult({}, "E3-NYW", "hubspot", true, "t"), { "E3-NYW": { hubspot: { pass: true, at: "t" } } });
  assert.match(readFileSync(new URL("./check-cr-record.mjs", import.meta.url), "utf8"), /recordCheck\(checkId, counts\.FAIL === failsBefore\)/);
  const srcSets = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.match(srcSets, /if \(orderProblem\) \{ line\("FAIL", `STOP \(run order\)/);
  assert.match(srcSets, /STOP \(run order\): give --only <keys>/);
  assert.doesNotMatch(srcSets, /E3-NYW is not recorded PASS today/, "12/16: no smoke gate on the hand-made records");
  // The S1 stop runs after the create for those records (createSignalChecks).
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  // 12/15 (Zeke Messages 6, 7): the S1 run check only; no creates-box tick wait.
  assert.match(src, /async function createSignalChecks\(object, id, row, sinceIso\) \{\n  await waitForRunSeen\(object, id, row, sinceIso\);/);
  assert.match(src, /if \(h\.entryAtCreate\) await createSignalChecks\(/);
  assert.match(src, /v\[x\]\[P\.ENTRY\.bcba\] === P\.EMPLOYEE_ENTRY_YES\)\) \{\n    await createSignalChecks\(/);
});

test("[12/04 sandbox read] the planned text dates are ones src reads (src/lib/dates.mjs readTextDate)", async () => {
  const { readTextDate } = await import("../../src/lib/dates.mjs");
  const dates = new Set();
  for (const s of P.SET_IDS) { const v = P.createValues(s); for (const r of ["bcba", "bcba2"]) dates.add(v[r].date_of_birth); for (const r of ["bt1", "bt2"]) dates.add(v.employeeContactDob[r]); }
  for (const k of Object.keys(P.HANDMADE)) if (P.HANDMADE[k].object === "bcba" && !P.HANDMADE[k].exception && !P.HANDMADE[k].expectsMissing?.fields.includes("date_of_birth")) dates.add(P.handmadeProps(k).date_of_birth);
  dates.delete("");
  dates.delete(undefined);
  for (const d of dates) {
    assert.equal(readTextDate(d, { now: new Date("2026-12-04T00:00:00Z") }), P.textDateToIso(d), d);
    assert.match(P.textDateToIso(d), /^\d{4}-\d{2}-\d{2}$/, d);
  }
  assert.equal(readTextDate("01/05/90"), "unreadable", "BT-084's value is unreadable on purpose");
});

test("[12/04 sandbox read] update-trigger gaps: one switch per property; an edit of only those reaches Azure by the poller", () => {
  assert.deepEqual(Object.fromEntries(Object.entries(P.UPDATE_TRIGGER).map(([o, m]) => [o, Object.keys(m).sort()])), {
    deal: ["bt_rbt_2_work_schedule", "enter_in_central_reach", "referral_other", "service__stateregion_2"],
    bcba: ["bcba_in_cr_checklist", "date_of_birth", "personal_email", "send_to_credentialing", "send_to_onboarding"],
    bt: ["btrbt_in_cr_checklist", "date_of_birth", "home_apt", "send_to_credentialing", "send_to_onboarding"] });
  // QF closed (ledger SH-01 / R01): both boxes are create-flow properties; the create is the pair, send_to_onboarding = true.
  assert.equal(P.updatePath("bt", P.EMPLOYEE_ENTRY_PROPS, { linked: false }), "createFlow");
  assert.equal(P.updatePath("bcba", P.EMPLOYEE_ENTRY_PROPS, { linked: false }), "createFlow");
  assert.equal(P.updatePath("bt", { send_to_credentialing: "Yes" }, { linked: false }), "none", "the credentialing box alone asks for no create");
  // Last-fix review (b): an entry property set to a non-Yes value sends no webhook: "none" unlinked, "poller" linked;
  // "createFlow" only when it is set WITH Yes; a checklist-only edit is "poller".
  assert.equal(P.updatePath("bt", { send_to_onboarding: "" }, { linked: false }), "none");
  assert.equal(P.updatePath("bt", { send_to_onboarding: "" }), "poller");
  // 12/11: the employee trigger value is "true"; "NA" and "Yes" are not a create.
  assert.equal(P.updatePath("bt", { send_to_onboarding: "true" }, { linked: false }), "createFlow");
  assert.equal(P.updatePath("bcba", { send_to_onboarding: "true" }, { linked: false }), "createFlow");
  assert.equal(P.updatePath("bt", { send_to_onboarding: "NA" }, { linked: false }), "none");
  assert.equal(P.updatePath("bt", { send_to_onboarding: "Yes" }, { linked: false }), "none");
  assert.equal(P.updatePath("deal", { enter_in_central_reach: "Insurance Card(s)" }), "poller");
  assert.equal(P.updatePath("deal", { enter_in_central_reach: "Yes;Insurance Card(s)" }), "createFlow");
  assert.equal(P.updatePath("bcba", { bcba_in_cr_checklist: "External System ID" }), "poller");
  const labelled = (path) => P.RUN_ORDER.flatMap((id) => P.flatEdits(id).filter((e) => e.props && !e.entry && (e.set || e.handmade)
    && P.updatePath(e.set ? P.objectOfRecord(e.record) : P.HANDMADE[e.handmade]?.object, e.props, { linked: Boolean(e.set) }) === path).map((e) => e.row));
  assert.equal(labelled("none").length, 15); // 15 (12/16): the Entered clears of X02-1, X04-3a, X04-3b, NJ-5, Q8-4b, X03-1a and X03-1b left with their records (required fields); 22: phase B adds the Entered clears of EM-BAD-B, DOB-U-B and R20-T; 19: 12/11 pruning review removed E6-ENY (the two X02-3 edits); 22: Q8-4b (the malformed-email create leg) added; 23: Q8-OPT-B's gender_new before Entered (coverage fix 12/11); 21: 12/11 pruning removed E6-G3 (G-3, G-8, X02-3 edits) and E6-X042
  // Zeke 12/16 (R-HIRE): the only non-Entered trigger pair was Send to Onboarding on CR-400-B; Zeke 12/19 (B7) superseded it
  // with a by-hand stage move, so no edit uses the create-flow trigger pair any more.
  assert.deepEqual(labelled("createFlow"), []);
  for (const row of ["U-20", "U-18", "U-38"]) assert.ok(labelled("poller").includes(row), row);
  assert.match(readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8"), /its webhook comes from the CREATE flow/);
  assert.equal(P.updatePath("bt", { home_apt: "x" }), "poller");
  assert.equal(P.updatePath("bt", { home_apt: "x", apartment__work: "y" }), "webhook");
  assert.equal(P.updatePath("bcba", { personal_email: "" }), "poller");
  assert.equal(P.updatePath("contact", { phone: "1" }), null);
  // The plan line names the poller path for such an edit.
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.match(src, /P\.updatePath\(t\.object, m\.props, \{ linked: Boolean\(m\.set\) \}\)/);
  const poller = P.RUN_ORDER.flatMap((id) => P.flatEdits(id).filter((e) => e.set && e.props && !e.entry && P.updatePath(P.objectOfRecord(e.record), e.props) === "poller").map((e) => `${id} ${e.row}`));
  assert.ok(["E11-FORCED-LV18 BCBA-110", "E11-FORCED-LV18 BT-084", "E13-BLANK-b U2-7a"].every((x) => poller.includes(x)), poller.join(" | "));
});

test("[re-review c, d][12/15] webhook source name; app settings read back; no employee clock read (WH-503 removed); re-enrolment judge removed", async () => {
  // Final-pass review 2: webhook runs are logged with source hubspotWorkflow (src hubspotWebhook.mjs, serviceBusClient.mjs).
  assert.equal(P.WEBHOOK_SOURCE, "hubspotWorkflow");
  const sbc = readFileSync(new URL("../../src/lib/serviceBusClient.mjs", import.meta.url), "utf8");
  assert.match(sbc, /source = "hubspotWorkflow"/);
  // 12/15 (Zeke Messages 6, 7): reenrolmentExercised / REENROL_READ_TEXT removed (no create-gate skip to re-enrol after).
  assert.equal(P.reenrolmentExercised, undefined);
  for (const f of ["./e2e-plan.mjs", "./create-test-records.mjs"]) assert.doesNotMatch(readFileSync(new URL(f, import.meta.url), "utf8"), /source webhook|source === "webhook"/);
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.doesNotMatch(src, /NOT PROVEN REENROL/);
  assert.deepEqual(P.APP_SETTING_READS.map((x) => [x.name, x.expected]), [["EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES", "10"], ["CASE_BACKUP_CREATE_WAIT_MINUTES", "10"], ["INTAKE_POLLER_SCHEDULE", "0 */5 * * * *"]]);
  assert.equal(String(P.EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES), P.APP_SETTING_READS[0].expected);
  assert.equal(String(P.CASE_BACKUP_CREATE_WAIT_MINUTES), P.APP_SETTING_READS[1].expected);
  assert.match(src, /AZ-READ \$\{s\.name\}: expected/);
  // 12/15 (Zeke Q12-3): E5-BACKUP-CLOCK and its clockRead judge are removed with the WH-503 window.
  assert.equal(P.CHECKS["E5-BACKUP-CLOCK"], undefined);
  assert.doesNotMatch(src, /kind === "clockRead"/);
  assert.deepEqual(P.EMPLOYEE_BACKUP_SOURCES, ["employeePoller", "dailySweep"]);
  const poller = readFileSync(new URL("../../src/workflows/intakePollerWorkflow.mjs", import.meta.url), "utf8");
  assert.match(poller, /pollSource: "employeePoller"/);
  for (const f of ["./e2e-plan.mjs", "./create-test-records.mjs"]) assert.doesNotMatch(readFileSync(new URL(f, import.meta.url), "utf8"), /App Insights must show source intakePoller or dailySweep/);
});

test("[src Change 4, Zeke 12/04] Paused and Discharged always get In-Active Client + the stage label, whatever case_status; CO-13 is the Warm row", async () => {
  const { CASE_STAGE_LABELS } = await import("../../src/mappings/client/caseStageLabels.mjs");
  const forced = Object.fromEntries(Object.entries(CASE_STAGE_LABELS).filter(([, v]) => v.forcesMainLabel).map(([k, v]) => [k, v.caseStatus]));
  assert.deepEqual(forced, { ...P.STAGE_FORCED_MAIN }, "written out equal to src");
  // Rule 8 (12/11): Disqualified and Closed Lost, written out equal to src, flag included.
  const { INACTIVE_ONLY_STAGE_IDS, INACTIVE_ONLY_STAGES_FORCE_MAIN_LABEL } = await import("../../src/mappings/client/caseStageLabels.mjs");
  assert.deepEqual([...P.INACTIVE_ONLY_STAGES], [...INACTIVE_ONLY_STAGE_IDS]);
  assert.equal(P.INACTIVE_ONLY_FORCES_MAIN, INACTIVE_ONLY_STAGES_FORCE_MAIN_LABEL);
  assert.deepEqual([P.mainLabelStatus(P.STAGES.paused, "Warm"), P.mainLabelStatus(P.STAGES.discharged, "Warm"), P.mainLabelStatus(P.STAGES.paused, "")], ["Cold", "Cold", ""]);
  assert.equal(P.mainLabelStatus(P.STAGES.serviceReady, "Warm"), "Warm", "other stages follow case_status");
  // PHASE B: CO-13 removed from E7-RULES-c (BCBA review). The forced main label is judged through the plan's label
  // functions (expected() uses them) and live on the SDI Cases (SDI-C1 Paused, SDI-C3 Discharged).
  for (const [to, label] of [["paused", 1052650], ["discharged", 1052647]]) {
    assert.deepEqual(P.expectedStageLabels(P.STAGES[to], "Warm"), [label]);
    assert.equal(P.mainLabelStatus(P.STAGES[to], "Warm"), "Cold", "In-Active Client");
    assert.match(P.SDI_CASE_NOTE[to], new RegExp(`In-Active Client \\+ ${to === "paused" ? "Paused" : "Discharged"} ${label}`));
  }
  // The CL3 row itself: In-Active Client, Active Client in the judged group (so holding it FAILs).
  const row = P.expected("COW", "deal", "create", { ids: { deal: "1" }, hubspotState: { deal: { case_status: "Warm" } } }).CL3[0];
  assert.deepEqual(row.group, [P.LABELS.client.active, P.LABELS.client.inactive]);
  assert.deepEqual(row.src, ["deal.case_status", "deal.dealstage"]);
});

test("[c121de9 Case label table] the plan's main label and stage labels equal src (buildClientMetadata) for every stage x case_status: plan-only drift fails here", async () => {
  const { CASE_STAGE_LABELS, CASE_STAGE_LABEL_GROUP_IDS } = await import("../../src/mappings/client/caseStageLabels.mjs");
  const { buildClientMetadata } = await import("../../src/mappings/client/buildClientMetadata.mjs");
  const sorted = (ids) => [...ids].sort((a, b) => a - b);
  const staffingIds = Object.values(P.LABELS.staffing);
  const srcLabels = (stageId, caseStatus, staffingStatus) => {
    const { requiredLabelIds } = buildClientMetadata({ deal: { properties: { dealstage: stageId, case_status: caseStatus, staffing_status: staffingStatus } } });
    return {
      main: sorted(requiredLabelIds.filter((id) => id === CL.ACTIVE_CLIENT || id === CL.IN_ACTIVE_CLIENT)),
      stage: sorted(requiredLabelIds.filter((id) => CASE_STAGE_LABEL_GROUP_IDS.includes(id))),
      staffing: requiredLabelIds.filter((id) => staffingIds.includes(id))
    };
  };
  const planLabels = (stageId, caseStatus, staffingStatus) => {
    const main = P.mainLabelStatus(stageId, caseStatus);
    return {
      main: main === "Warm" ? [CL.ACTIVE_CLIENT] : main === "Cold" ? [CL.IN_ACTIVE_CLIENT] : [],
      stage: sorted(P.expectedStageLabels(stageId, caseStatus) ?? []),
      staffing: P.expectedStaffingLabels(stageId, caseStatus, staffingStatus)
    };
  };
  // 12/11: the ten stages with no workbook label (eight by rule 4, Disqualified and Closed Lost by rule 8).
  const tenStages = ["1213733979", "1342613895", "1341581913", "1350979585", "1410598808", "1438735105", "1438735107", "1438735106",
    ...P.INACTIVE_ONLY_STAGES];
  const stages = [...Object.keys(CASE_STAGE_LABELS), P.STAGES.noLabelStage, "999", ...tenStages];
  let cells = 0;
  for (const stageId of stages) {
    for (const caseStatus of ["Warm", "Cold", "", " Warm ", "Other"]) {
      for (const staffingStatus of ["Staffed 97153", "Pending 97151 Services", "Starting 97153 Services", ""]) {
        assert.deepEqual(planLabels(stageId, caseStatus, staffingStatus), srcLabels(stageId, caseStatus, staffingStatus),
          `${stageId} / ${JSON.stringify(caseStatus)} / ${JSON.stringify(staffingStatus)}`);
        cells += 1;
      }
    }
  }
  assert.equal(cells, 26 * 5 * 4, "14 table stages + the no-label stage + an unknown stage + the ten 12/11 stages, x 5 case_status forms x 4 staffing values");
});

test("[Fix pass 12/09, must-fix 1 and 2] E4-U1W is no longer held: NYW / COW u1 is {} (hand removal at E4.4), stages.cold is \"none\"", async () => {
  const { pushPartPlan } = await import("./create-test-records.mjs");
  // Must-fix 1: no status write for U1 (the workflow only adds options); the removal is the tester's hand step at E4.4.
  assert.deepEqual(P.GATE.payorStatusPlan.NYW.u1, {});
  assert.deepEqual(P.GATE.payorStatusPlan.COW.u1, {});
  assert.equal(P.GATE.payorStatusPlan.NJW.u1, null, "NJW: no U1 payor step");
  assert.equal(P.GATE.payorStatusPlan.NJB.u1, null, "NJB: no U1 payor step");
  // The script still expects the U1 lists (the option removed by hand).
  assert.ok(!P.CREDENTIAL_PLAN_U1("NYW").ny_insurance_labels.includes("MCD FFS-NY"));
  assert.ok(!P.CREDENTIAL_PLAN_U1("COW").co_insurance_labels.includes("Carelon-CO"));
  // Must-fix 2: the pipeline has no Cold stage; the optional U-19 move is skipped with a NOTE at write time.
  assert.equal(P.GATE.stages.cold, "none");
  const nywDeal = P.flatEdits("E4-U1W").find((e) => e.set === "NYW" && e.record === "deal" && e.props?.dealstage);
  assert.deepEqual(nywDeal.props.dealstage, { $stage: "cold", optional: true });
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.match(src, /if \(id === "none" && raw\.optional\) \{ notes\.push\(/, "an optional \"none\" stage is skipped with a NOTE");
  // Together: no hold on the push, for every part and set.
  assert.deepEqual(P.pushHolds("E4-U1W"), []);
  for (const only of [null, "NYW", "COW", "NJW"]) {
    for (let part = 1; part <= P.pushParts("E4-U1W").length; part += 1) {
      const plan = pushPartPlan("E4-U1W", part, { allowed: new Set(), only, log: { entries: [] } });
      assert.ok(!plan.problems.some((p) => /^HOLD /.test(p)), `part ${part} only ${only}: no HOLD`);
    }
  }
});

test("[Fix pass 12/09, must-fix 4] the two NJ-WD values are named, distinct, 7 digits starting 1 or 2, checked by SU-9 and planned for their records", () => {
  assert.deepEqual({ ...P.MANUAL_WORKDAY_VALUES }, { "NJW.bcba": "1938204", "NJW.bt1": "2847316" });
  const manual = Object.values(P.MANUAL_WORKDAY_VALUES);
  for (const v of manual) {
    assert.match(v, /^[12]\d{6}$/);
    assert.ok(P.SU9_WORKDAY_VALUES.includes(v), `${v} is checked by SU-9`);
  }
  assert.equal(new Set(manual).size, 2, "the two values differ");
  const others = [...P.SETS.flatMap((s) => Object.values(s.workday)), "7354186", "6512374", "5284617"];
  for (const v of manual) assert.ok(!others.includes(v), `${v} is not one of the other test Workday IDs`);
  assert.equal(P.SU9_WORKDAY_VALUES.length, others.length + 2);
  // E12.4: the NJ-W set plan does not carry them (E4-WD would write them). PHASE C (12/14, ledger R37): push E12-NJWD
  // writes the BT/RBT 1 value; FIX PASS M4: the BCBA value too (no hand step), and E12-WDF-RESTORE puts it back after WDF-B.
  assert.deepEqual(P.SETS.find((s) => s.id === "NJW").workday, {});
  const writes = Object.keys(P.PUSHES).flatMap((id) => P.flatEdits(id).flatMap((e) => (e.batch ?? [e]).filter((m) => manual.includes(m.props?.workday_id)).map((m) => `${id} ${m.set}.${m.record} ${m.props.workday_id}`)));
  assert.deepEqual(writes, ["E12-NJWD NJW.bcba 1938204", "E12-NJWD NJW.bt1 2847316", "E12-WDF-RESTORE NJW.bcba 1938204"]);
  assert.deepEqual(P.flatEdits("E12-WDF").map((e) => [`${e.set}.${e.record}`, e.props.workday_id]), [["NJW.bcba", P.WDF_VALUE]]);
  assert.doesNotMatch(P.WDF_VALUE, P.WORKDAY_ID_FORMAT, "WDF-B is off-format on purpose");
  // SU-9 part (b): a run record holding its own manual value is "planned", not a conflict.
  const src = readFileSync(new URL("./check-cr-record.mjs", import.meta.url), "utf8");
  assert.match(src, /const planned = \{ \.\.\.Object\.fromEntries\(P\.SETS\.flatMap[\s\S]*?\.\.\.P\.MANUAL_WORKDAY_VALUES \};/);
});

test("[QE / QS; ledger R87, QT][FIX PASS M1] no typed-ID leg; E15-P2 and the LV-15 record are removed", () => {
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id)) {
    assert.ok(!(e.props && "employee_id" in e.props && typeof e.props.employee_id === "object" && "$readFrom" in e.props.employee_id), `${id} ${e.row}: no typed employee_id`);
    assert.ok(!["LV-10 (c)", "LV-45R"].includes(e.row), `${id}: ${e.row} removed`);
  }
  assert.equal(P.HANDMADE["LV-45R"], undefined, "the LV-45R record is removed");
  assert.ok(P.HANDMADE["U-44"], "U-44 stays: the U-13 / U-14 label legs use it");
  assert.ok(!P.PUSHES["E15-P2"] && !P.CHECKS["E15-P2"] && !P.HANDMADE["LV-15"], "E15-P2 (E15.1) and LV-15 removed (R7-C20, R7-C22)");
});


// Q8 should-fix (12/11): the skip outcome is checked automatically and each skip row has a paired good edit in a later part.
test("[Q8] skip rows: automatic skip-note check, no error accepted, paired good edit in a later part", async () => {
  const { unreadableValuesSkipped } = await import("../../src/constants/syncReasons.mjs");
  assert.equal(P.SKIP_NOTE_PREFIX, unreadableValuesSkipped(["x"]).replace(/x$/, ""), "the plan's sentence equals the src sentence");
  assert.deepEqual(P.skipNoteProblems({ last_sync_status: "success", last_sync_error: `${P.SKIP_NOTE_PREFIX}phone` }), []);
  assert.equal(P.skipNoteProblems({ last_sync_status: "error", last_sync_error: "" }).length, 2);
  assert.equal(P.skipNoteProblems({ last_sync_status: "success", last_sync_error: "" }).length, 1);
  for (const id of ["E11-ERR-A", "E11-FORCED-LV18"]) {
    const statuses = P.CHECKS[id].hubspot.filter((h) => h.kind === "status").flatMap((h) => h.values);
    assert.ok(!statuses.includes("error"), `${id} accepts no error where the skip rule applies`);
    assert.ok(P.CHECKS[id].hubspot.some((h) => h.kind === "skipNote"), `${id} checks the skip sentence`);
    assert.deepEqual(P.validatePush(id), [], id);
    const parts = P.pushParts(id);
    assert.ok(parts.length >= 2, `${id}: the paired good edits are in a later part`);
    // A Guardian Contact edit syncs through its Case, so its paired edit is on the Case.
    // PHASE C: a workflow-made BT/RBT Contact (MC-T legs 3, 4) syncs through its BT/RBT, so its paired edit is on the BT/RBT.
    const first = parts.findIndex((part) => part.some((e) => e.skip)); // FINAL M9: E11-ERR-A opens with the W-CHAIN-T pre-read line
    const skipKeys = new Set(parts[first].filter((e) => e.skip).map((e) => P.targetKey(e).replace(/\.guardianContact$/, ".deal").replace(/\.(bt[12])Contact$/, ".$1")));
    const pairedKeys = new Set(parts.slice(first + 1).flat().filter((e) => /paired good edit/.test(e.row ?? "")).map(P.targetKey));
    assert.ok(skipKeys.size > 0);
    for (const key of skipKeys) assert.ok(pairedKeys.has(key), `${id}: ${key} has a paired good edit`);
  }
});

test("[coverage fix 12/11] Cleanup 1332962645 update leg, TL3 U1d, Q8 create legs (BT/RBT email, optional value), B13 three fields", () => {
  // Must-fix 3 (Start-here Requirement 2): E12-LINKED moves a linked Case into each of the four Cleanup stages.
  const moved = P.flatEdits("E12-LINKED").filter((e) => e.props?.dealstage?.$stage).map((e) => P.STAGES[e.props.dealstage.$stage]);
  assert.deepEqual([...moved].sort(), [...P.EXCLUDED_CASE_STAGES].sort());
  // Must-fix 5: "BT to RBT", then the restore, on the NJ-W BT/RBT 1; the check reads that record. The blank (U1c) is
  // removed 12/16: bt_rbt_type is required in HubSpot (REQUIRED_BLANK_DROPPED), printed NOT RUN by the check.
  const tl3 = P.flatEdits("E12-LINKED").filter((e) => e.props && "bt_rbt_type" in e.props);
  assert.deepEqual(tl3.map((e) => [e.set, e.record, e.props.bt_rbt_type]), [["NJW", "bt1", "BT to RBT"], ["NJW", "bt1", { $before: "E12-LINKED" }]]);
  assert.deepEqual(P.CHECKS["E12-LINKED"].notRun.map((n) => n.row), ["X06-2", "TL3 (U1c)"]);
  assert.ok(P.CHECKS["E12-LINKED"].records.some((r) => r.set === "NJW" && r.record === "bt1"));
  // Must-fix 6 a: the BT/RBT create with a malformed email fails before any CentralReach call.
  assert.equal(P.handmadeProps("Q8-4b-T").email, "azure-test-not-an-email");
  assert.ok(P.flatEdits("E3-ENTER-HM").some((e) => e.handmade === "Q8-4b-T" && e.entry && e.error), "Q8-4b-T Entered as an error row");
  assert.ok(P.CHECKS["E3-HM"].records.some((r) => r.handmade === "Q8-4b-T" && r.cr === "absent"), "Q8-4b-T: no CR record");
  // Must-fix 6 b: the bad optional value is written before the trigger; held until G0-18 gives the value.
  const opt = P.flatEdits("E3-Q8OPT").filter((e) => !e.manual);
  assert.deepEqual(opt[0].props, { gender_new: { $g018: "bcbaGender" } });
  assert.ok(opt[1].entry, "then Send to Onboarding = true");
  // G0-18 (sandbox read 12/16): gender_new holds Male|Female only, so Q8-OPT is NOT RUN: held, never created, named in the check.
  assert.equal(P.GATE.g018.bcbaGender, false);
  assert.ok(P.pushHolds("E3-Q8OPT").some((h) => h.row === "Q8-OPT" && /NOT RUN/.test(h.hold)), "held as NOT RUN");
  assert.deepEqual(P.CHECKS["E3-Q8OPT"].records, []);
  assert.deepEqual(P.CHECKS["E3-Q8OPT"].notRun.map((n) => n.row), ["Q8-OPT"]);
  assert.ok(!("send_to_onboarding" in P.handmadeProps("Q8-OPT-B")), "no trigger at create");
  // Must-fix 11: B13 checks the four "Credentialed with" fields blank.
  const src = readFileSync(new URL("./e2e-plan.mjs", import.meta.url), "utf8");
  assert.match(src, /B13: \[meta\(134444, "", \[\]\), meta\(134445, "", \[\]\), meta\(134446, "", \[\]\), meta\(134466, "", \[\]\)\]/);
});

test("[Zeke QQ; ledger QQ-1, R85] one archive call on the write allow-list: only --e2e-archive, only a negative test record without a CentralReach ID", async () => {
  const { writeDoorProblems, archiveRefusals, parseArgs } = await import("./create-test-records.mjs");
  // PHASE B: + EM-BAD-B, DOB-U-B, R20-T (errors). 12/15: U-45a-T removed with the U-45a records (Sandbox Test = True on every record).
  assert.deepEqual([...P.NEGATIVE_TEST_RECORDS].sort(), ["CO-30", "CR-400-B", "CR-400-B2", "CR-400-T", "CR-400-T2", "DOB-B", "DOB-T", "DOB-U-B", "EM-BAD-B", "HM-DUPWD-B", "HM-DUPWD-T",
    "Q8-4b-T", "R20-T"].sort()); // 12/16: NJ-5, Q8-4b, X02-1, X03-1a, X03-1b, X04-3a, X04-3b removed (required fields)
  assert.match(writeDoorProblems("DELETE", "/crm/v3/objects/0-3/123", undefined).join(), /archive refused/, "no archive without the mode");
  assert.match(writeDoorProblems("DELETE", "/crm/v3/objects/2-1/123", undefined, { archiveNegative: "U2-3-B" }).join(), /archive refused/, "a positive record is never archived");
  assert.deepEqual(writeDoorProblems("DELETE", "/crm/v3/objects/2-1/123", undefined, { archiveNegative: "DOB-B" }), []);
  assert.deepEqual(writeDoorProblems("DELETE", "/crm/v4/objects/0-3/1/associations/2-1/2"), [], "the association DELETE is unchanged");
  assert.match(writeDoorProblems("DELETE", "/crm/v3/objects/0-3/123/extra", undefined, { archiveNegative: "DOB-B" }).join(), /not on the write allow-list/);
  assert.deepEqual(archiveRefusals("DOB-T", "77", ""), []);
  assert.match(archiveRefusals("DOB-T", "77", "6100001").join(), /holds a CentralReach ID/, "created in CentralReach: kept");
  assert.match(archiveRefusals("DOB-T", null, "").join(), /not created in this run/);
  assert.match(archiveRefusals("LV-32a", "77", "").join(), /not a negative test record/);
  assert.equal(parseArgs(["--e2e-archive", "--only", "DOB-B", "--write"]).mode, "e2e-archive");
});

test("[ledger F-31] C36 compares the blank Guardian referral: blank on the create; later on the Case value read back, else SKIP", () => {
  const blankSet = P.SETS.find((s) => !String(P.createValues(s.id).guardianContact.how_did_you_hear_about_us_ ?? "").trim());
  assert.ok(blankSet, "a set creates with a blank Guardian referral");
  assert.deepEqual(want(rowsOf(blankSet.id, "deal", "create"), "C36"), "");
  const step = P.RUN_ORDER.find((id) => P.flatEdits(id).some((e) => e.set === blankSet.id) && P.stateAt(blankSet.id, id).step === id
    && !String(P.stateAt(blankSet.id, id).state.guardianContact.how_did_you_hear_about_us_ ?? "").trim());
  if (step) {
    assert.match(want(rowsOf(blankSet.id, "deal", step), "C36"), /^SKIP: .*--e2e-status/);
    assert.equal(want(rowsOf(blankSet.id, "deal", step, { hubspotState: { deal: { referral_source: "Other", referral_other: "Flyer" } } }), "C36"), "Flyer");
    assert.equal(want(rowsOf(blankSet.id, "deal", step, { hubspotState: { deal: { referral_source: "", referral_other: "" } } }), "C36"), "");
  }
});

test("[FZ-5 a; ledger F-10, BC-R14] the Supervising 247 limit: raised on Zeke's yes before CO-4 / LV-05, restored to 1 after; the mid read is restricted", async () => {
  const { writeDoorProblems, assocLimitProblems, parseArgs } = await import("./create-test-records.mjs");
  const L = P.SUPERVISING_LIMIT;
  const body = (n, typeId = 247) => ({ inputs: [{ category: "USER_DEFINED", typeId, maxToObjectIds: n }] });
  assert.deepEqual(writeDoorProblems("POST", `${L.path}/batch/update`, body(L.raised), { assocLimit: true, zekeYes: true }), []);
  assert.match(writeDoorProblems("POST", `${L.path}/batch/update`, body(L.raised), { assocLimit: true }).join(), /needs Zeke's yes/);
  assert.deepEqual(writeDoorProblems("POST", `${L.path}/batch/update`, body(1), { assocLimit: true }), [], "the restore needs no yes");
  assert.match(writeDoorProblems("POST", `${L.path}/batch/update`, body(1)).join(), /only --assoc-limit/);
  assert.match(assocLimitProblems(body(1, 223), { assocLimit: true }).join(), /only USER_DEFINED 247/);
  assert.match(assocLimitProblems(body(9), { assocLimit: true, zekeYes: true }).join(), /neither/);
  assert.match(writeDoorProblems("POST", "/crm/associations/2026-09/definitions/configurations/0-3/2-72890325/batch/update", body(1), { assocLimit: true }).join(), /not on the write allow-list/);
  assert.deepEqual([parseArgs(["--assoc-limit", "raise", P.FZ5_YES_FLAG, "--write"]).limitAction, parseArgs(["--assoc-limit", "raise", P.FZ5_YES_FLAG]).zekeYes], ["raise", true]);
  const parts = P.pushParts("E7-RULES-b");
  const manuals = P.flatEdits("E7-RULES-b").filter((e) => e.manual).map((e) => e.manual);
  assert.match(parts[0].at(-1).manual, /FZ-5: ask Zeke for his yes now.*--assoc-limit raise --fz5-zeke-yes --write/);
  assert.ok(parts[1].some((e) => e.row === "CO-4"), "CO-4 comes after the raise");
  assert.match(manuals.at(-1), /--assoc-limit restore --write/);
  assert.ok(manuals.some((m) => /judge only the CO-W Case 136052 \/ 131308.*BC-R14/.test(m)), "BC-R14: the mid read is restricted");
  // Ledger R24: Personal Email 138069 is asserted blank on every BT/RBT (never sent).
  for (const step of ["create", "E7-RULES-a"]) assert.deepEqual(rowsOf("NYW", "bt1", step).T9, [{ type: "meta", fieldId: 138069, want: "", kind: "text", src: [] }], step);
  // Ledger R57: the "No- Made Inactive" edit changes a label source; the last BR12 edit restores it with the entry blank.
  // Correction Zeke 12/18 (TK-10): that edit is skipped made_inactive (nothing sent, no NJ label added); the clear sends
  // home_apt E7c4.
  const br12 = P.flatEdits("E7-RULES-c").filter((e) => e.row === "BR12");
  assert.equal(br12[1].props.location, "Colorado;New Jersey");
  assert.equal(br12[1].crUnchanged, true);
  assert.match(br12[1].expectsMissing.outcome, /^skipped made_inactive/);
  assert.match(br12[1].note, /no NJ Employee 1107686, no RBT NJ 1132651/);
  assert.deepEqual([br12[2].props[P.OLD_EMPLOYEE_ENTRY], br12[2].props.location], ["", { $before: "E7-RULES-c" }]);
  assert.equal(br12[2].crUnchanged, undefined);
  assert.deepEqual(br12[2].props.home_apt, { $tag: "E7c4" });
});

// ---- PHASE B (chat 11, 2026-12-14): the reviewed change sets' records, steps and guards ----
const activeRow = (setId, record, step) => Object.entries(rowsOf(setId, record, step)).find(([k]) => / isActive \(/.test(k))?.[1][0];
const catNoneRow = (setId, record, step) => Object.entries(rowsOf(setId, record, step)).find(([k]) => / CAT-NONE$/.test(k))?.[1][0];

test("[PHASE B] every Active / Inactive verdict is a CentralReach GET of isActive (INA-B0, INA-T0 / T1, M05, INA-T3, INS-T1, INS-B, W-CHAIN-B)", () => {
  for (const s of P.SET_IDS) for (const r of P.pushedRecords(s).filter((x) => x !== "deal")) {
    const row = activeRow(s, r, "create");
    assert.ok(row, `${s}/${r} has an isActive row`);
    if (row.type !== "skip") assert.deepEqual([row.type, row.field, row.kind], ["core", "isActive", "ci"], `${s}/${r}`);
  }
  assert.equal(activeRow("NYW", "bcba", "create").want, "true", "INA-B0: a BCBA with a valid UCA is created Active");
  assert.equal(activeRow("NYW", "bt1", "create").want, "false", "INA-T1 / M05: a BT/RBT with both dates blank is Inactive");
  assert.equal(activeRow("NYW", "bt2", "create").want, "true", "INA-T0: date 1 at create");
  assert.equal(activeRow("COW", "bt2", "create").want, "true", "INA-T0: date 2 at create");
  assert.equal(P.createValues("NYW").bt2.final_confirmed_start_date_1, P.START_DATE_VALUE);
  assert.equal(P.createValues("COW").bt2.final_confirmed_start_date_2, P.START_DATE_VALUE);
  assert.ok(!("final_confirmed_start_date_1" in P.createValues("NYW").bt1) && !("final_confirmed_start_date_2" in P.createValues("NYW").bt1));
  assert.equal(activeRow("NYW", "bt1", "E4-ACT").want, "true", "INA-T3a");
  // REBIND (rulings 1 to 3, run sheet R7-C28): INA-T3b chain on U2-3b-T, INA-T3c on LV-32a, U-28 / INS-B2 on PH-NY-B.
  const hmWant = (check, key) => P.CHECKS[check].records.find((r) => r.handmade === key && r.expect)?.expect.core.isActive;
  assert.equal(hmWant("E4-ACT", "U2-3b-T"), "true", "INA-T3b / INA-X1");
  assert.equal(hmWant("E4-ACT", "LV-32a"), "true", "INA-T3c");
  assert.equal(hmWant("E11-R89", "U2-3b-T"), "true", "R89-H / R89-P");
  // Zeke 12/18 ("For now never deactivate the bt's/rbt's"): U2-3b-T is never set Inactive for the signal.
  assert.equal(hmWant("E11-ERR-A", "U2-3b-T"), "true", "U-35 = INS-T1: Terminated, the signal on, still Active");
  assert.equal(hmWant("E11-RESTORE-A", "U2-3b-T"), "true", "X01-1 (a): an edit while Terminated, still Active");
  assert.equal(hmWant("E11-TERM", "PH-NY-B"), "false", "U-28 / X01-1");
  // INS-T2 and INS-B2 are read by their own checks. Zeke 12/18: the BT/RBT reads true (never deactivated); the BCBA
  // stays Inactive (no re-activation; re-hire pending Sara).
  assert.equal(hmWant("E11-INST2", "U2-3b-T"), "true", "INS-T2: never deactivated (Zeke 12/18)");
  assert.equal(hmWant("E11-INSB2", "PH-NY-B"), "false", "INS-B2: stays Inactive (Zeke 12/18)");
  for (const step of ["E4-ACT", "E11-R89", "E11-ERR-A", "E11-RESTORE-A", "E13-T6BLANK"]) {
    assert.equal(activeRow("COW", "bt1", step).want, "false", `COW-T an Inactive placeholder all run (${step}; R2-3, MC-T, U-34)`);
    assert.equal(activeRow("NJW", "bt2", step).want, "false", `NJW-T2 an Inactive placeholder all run (${step}; T6-BLANK)`);
  }
  assert.equal(activeRow("COW", "bcba", "E11-TERM").type, "skip", "the CO-W BCBA keeps its W-CHAIN-B point; U-28 is on PH-NY-B");
  assert.equal(activeRow("NYW", "bcba", "E7-RULES-c").want, "true", "N-03: Paused is not a Make Inactive stage");
  assert.equal(activeRow("NYW", "bcba", "E7-RULES-d").type, "skip", "W-CHAIN-B: recorded, not judged");
  assert.match(activeRow("COW", "bcba", "E4-U1W").reason, /^W-CHAIN-B/);
  // The order the verdicts need: activation before the Terminated move; R89 before U-35.
  const at = (id) => P.RUN_ORDER.indexOf(id);
  assert.ok(at("E3-ENTER-W") < at("E4-ACT") && at("E4-ACT") < at("E4-PH") && at("E11-R89") === at("E11-ERR-A") - 1);
  assert.deepEqual(P.pushParts("E4-ACT").map((p) => p.filter((e) => !e.manual).map((e) => e.row)).filter((x) => x.length),
    [["INA-T3a", "INA-T3b", "INA-T3c"], ["INA-T3a (second edit: still true, no second PUT)", "INA-X1 HARD GATE (BT/RBT: a cleared date never deactivates)"]]);
  assert.match(P.PUSHES["E4-ACT"].edits[0].manual, /^M05 HARD GATE/);
  const r89 = P.flatEdits("E11-R89").filter((e) => !e.manual);
  assert.deepEqual(r89.map((e) => e.props[P.STAGE_PROPERTY.bt]?.$stage ?? Object.keys(e.props)[0]), ["btHiringInProcess", "everified_submission_date", "home_apt", "btPaused"]);
  assert.deepEqual(P.flatEdits("E11-RESTORE-A").filter((e) => e.handmade === "U2-3b-T").map((e) => e.row), ["X01-1 (a)", "INS-T2", "X01-1 (b), X07b-2"]);
  assert.ok(!["E4-ACT", "E11-R89", "E11-ERR-A", "E11-RESTORE-A"].some((id) => P.flatEdits(id).some((e) => e.set === "COW" && e.record === "bt1" && !e.manual && /INA-|R89|U-35|INS-T|X01-1/.test(e.row))));
});

test("[INA-B4] Zeke 12/19: after U1 the set BCBA and BT/RBT compares expect CentralReach's create email, not the '_u1' address", () => {
  for (const setId of P.W_SETS) {
    const v = P.createValues(setId);
    const u1 = P.U1(setId);
    assert.notEqual(u1.bcba.ucaba_email_address, v.bcba.ucaba_email_address, `${setId}: U1 changes the UCA`);
    const b4 = rowsOf(setId, "bcba", "E4-U1W").B4[0];
    assert.deepEqual([b4.want, b4.src], [v.bcba.ucaba_email_address, []], `${setId} B4 after U1`);
    const t2 = rowsOf(setId, "bt1", "E4-U1W").T2.find((row) => row.field === "primaryEmail");
    assert.deepEqual([t2.want, t2.src], [v.bt1.email, []], `${setId} T2 after U1`);
  }
});

test("[INA-B4] Zeke 12/19: CentralReach keeps the create email on every PH leg; the email-differs legs are judged in App Insights", async () => {
  const { PRIMARY_EMAIL_DIFFERS_WARNING } = await import("../../src/lib/centralReachClient.mjs");
  assert.equal(P.PRIMARY_EMAIL_DIFFERS_MESSAGE, PRIMARY_EMAIL_DIFFERS_WARNING.message, "written out here, the same as src/");
  assert.equal(P.PRIMARY_EMAIL_DIFFERS_CODE, PRIMARY_EMAIL_DIFFERS_WARNING.code);
  assert.ok(P.PRIMARY_EMAIL_DIFFERS_KQL.includes(`contains "${P.PRIMARY_EMAIL_DIFFERS_CODE}"`));
  assert.equal(P.HANDMADE["PH-NY-B"].extra.email, P.PH_NY_CREATE_EMAIL);
  assert.equal(P.HANDMADE["PH-CO-B"].extra.email, P.PH_CO_CREATE_EMAIL);
  for (const leg of P.PH_LEGS.filter((x) => !x.b3)) {
    assert.equal(P.CHECKS[`E4-PH-${leg.leg}`].records[0].expect.core.primaryEmail, P.PH_NY_CREATE_EMAIL, `leg ${leg.leg}: the email is unchanged`);
    assert.deepEqual(P.CHECKS[`E4-PH-${leg.leg}`].hubspot.map((h) => h.values?.[0] ?? h.kind).slice(0, 1), [leg.skip ? "skipNote" : "success"]);
  }
  assert.deepEqual(P.PH_LEGS.filter((x) => x.emailDiffers).map((x) => [x.leg, x.row]), [[3, "INA-B4"], [5, "INA-B3"], [10, "INA-X1b (UCA put back)"]]);
  const inaB4 = P.PH_LEGS.find((x) => x.row === "INA-B4");
  assert.equal(P.CHECKS["E4-PH-3"].records[0].expect.core.isActive, "false");
  assert.match(inaB4.note, /status success; CentralReach primaryEmail unchanged/);
  assert.equal(P.CHECKS["E4-PH-5"].records[0].expect.core.isActive, "true", "the UCA still activates (BK-20)");
  const ph = P.pushParts("E4-PH");
  for (const [part, leg] of [[3, 3], [5, 5], [10, 10]]) {
    const read = ph[part].at(-1).manual;
    assert.ok(read.includes(`E4-PH-${leg}`) && read.includes(P.PRIMARY_EMAIL_DIFFERS_KQL), `part ${part + 1}: the KQL hint`);
  }
  assert.ok(!ph[1].at(-1).manual.includes(P.PRIMARY_EMAIL_DIFFERS_CODE), "leg 1: no email hint");
  const insX12 = P.flatEdits("E11-TERM").find((e) => e.row === "INS-X1 (2)");
  assert.match(insX12.note, /primaryEmail unchanged/);
  assert.equal(P.CHECKS["E11-PH"].records[0].expect.core.primaryEmail, P.PH_CO_CREATE_EMAIL);
});

test("[PHASE B] BCBA fallback legs on PH-NY-B (E4.9, R7-B8) and PH-CO-B (INS-X1 / INS-X2): each leg read by CHECKS E4-PH-<n>", () => {
  assert.deepEqual(P.PH_LEGS.map((l) => l.row), ["INA-B2", "INA-B3b", "INA-B4", "INA-B3c", "INA-B3", "EMAIL-CASE", "INA-B5", "INA-X1 HARD GATE", "INA-X1b", "INA-X1b (UCA put back)"]);
  assert.match(P.PH_UCA_LEG5, /^\s+\S*[A-Z]\S*\s+$/, "upper case plus leading and trailing spaces");
  assert.equal(P.PH_UCA_STORED, P.PH_UCA_LEG5.trim().toLowerCase());
  assert.equal(P.PH_UCA_LEG6.trim().toLowerCase(), P.PH_UCA_STORED, "EMAIL-CASE: the same address");
  assert.notEqual(P.PH_UCA_LEG6.trim(), P.PH_UCA_LEG5.trim(), "one letter's case changed");
  for (const leg of P.PH_LEGS) {
    const c = P.CHECKS[`E4-PH-${leg.leg}`];
    if (leg.b3) {
      // Zeke 12/16 (B3): INA-B3c is UNIT-ONLY: its check reads nothing and prints the row NOT RUN.
      assert.deepEqual([c.records, c.hubspot, c.notRun.map((n) => n.row)], [[], [], [leg.row]], leg.row);
      continue;
    }
    assert.equal(c.records[0].handmade, "PH-NY-B");
    assert.equal(c.records[0].expect.core.isActive, leg.active ? "true" : "false", leg.row);
    if (leg.primaryEmail) assert.equal(c.records[0].expect.core.primaryEmail, leg.primaryEmail, leg.row);
  }
  assert.equal(P.CHECKS["E4-PH-5"].records[0].expect.core.isActive, "true", "INA-B3: one PUT isActive true");
  assert.equal(P.CHECKS["E4-PH-8"].records[0].expect.core.isActive, "true", "INA-X1 HARD GATE: a blank UCA never deactivates");
  // Zeke 12/16 (B3): INA-B3c is UNIT-ONLY: no edit, its part (5) only prints the line, so later part numbers are unchanged.
  assert.deepEqual(P.PH_LEGS.filter((l) => l.b3).map((l) => l.row), ["INA-B3c"]);
  assert.ok(!P.flatEdits("E4-PH").some((e) => e.row === "INA-B3c"), "INA-B3c: nothing written");
  const ph = P.pushParts("E4-PH");
  assert.equal(ph.length, 11, "run plan H4: parts 1 to 11");
  assert.ok(ph[4].length === 1 && ph[4][0].manual.includes(`INA-B3c ${P.B3_UNIT_ONLY_REASON}`), "part 5 prints the UNIT-ONLY line only");
  assert.equal(ph[5][0].row, "INA-B3", "part 6 is still leg 5");
  assert.deepEqual(P.CHECKS["E3-PH"].notRun.map((n) => n.row), ["INA-B1m"]);
  assert.ok(!P.CHECKS["E3-PH"].hubspot.some((h) => h.kind === "skipNote"), "PH-CO-B: blank UCA, no skip sentence");
  assert.deepEqual(P.B3_UNIT_ONLY.map((d) => [d.leg, d.check]), [["INA-B1m", "E3-PH"], ["INA-B3c", "E4-PH-4"], ["BCBA-102", "E11-FORCED-MAL"]]);
  assert.deepEqual(P.CHECKS["E3-PH"].records.slice(0, 2).map((r) => [r.handmade, r.expect.core.isActive]), [["PH-NY-B", "false"], ["PH-CO-B", "false"]]);
  assert.deepEqual(P.flatEdits("E11-TERM").filter((e) => e.handmade === "PH-CO-B").map((e) => e.row), ["INS-X1 (1)", "INS-X1 (2)", "INS-X2"]);
  assert.ok(P.isValidEmail(P.PH_CO_VALID_UCA));
  assert.equal(P.CHECKS["E11-PH"].records[0].expect.core.isActive, "false");
  assert.ok(P.flatEdits("E3-ENTER-HM").some((e) => e.handmade === "PH-NY-B" && e.entry) && P.flatEdits("E3-ENTER-HM").some((e) => e.handmade === "PH-CO-B" && e.entry));
  assert.ok(!P.flatEdits("E3-ENTER-HM").some((e) => e.handmade === "PH-NJ-B"), "PH-NJ-B is Entered at E5.3 a (12/15), not at E3.3");
  assert.ok(P.flatEdits("E5-BACKUP").some((e) => e.handmade === "PH-NJ-B" && e.entry), "PH-NJ-B Entered at E5.3 a (12/15, webhook create)");
  for (const k of P.PHASE_B_NEGATIVES) {
    assert.ok(P.flatEdits("E3-ENTER-HM").some((e) => e.handmade === k && e.entry && e.error), `${k} entered as an error`);
    assert.ok(P.flatEdits("E3-ENTER-HM").some((e) => e.handmade === k && !e.entry && e.crUnchanged), `${k} cleared (stop rule 2)`);
    assert.ok(P.isNegativeTestRecord(k), `${k} archived (QQ)`);
  }
  assert.ok(!P.isNegativeTestRecord("U-45a-T"), "12/15: U-45a-T removed (Sandbox Test = True on every record)");
  assert.equal(P.textDateToIso("02/30/1990"), null, "DOB-U-B: a day that does not exist is unreadable");
  assert.equal(P.textDateToIso("02/28/1990"), "1990-02-28");
});

test("[PHASE B] E7.S stage-driven Inactive: SDI sets, INS-C1 / INS-C2-T, the moves, the chain read and SDI-C6", () => {
  const cases = P.SDI_SETS.flatMap((x) => x.cases);
  assert.deepEqual(cases, ["SDI-PAU", "SDI-DISQ", "SDI-DIS", "SDI-CL", "SDI-2C-A", "SDI-2C-B"]);
  for (const c of cases) {
    const h = P.HANDMADE[c];
    assert.equal(h.object, "deal");
    assert.equal(P.handmadeProps(c).dealstage, P.STAGES.firstThreeDays, `${c} on First Three Days`);
    assert.equal(P.handmadeProps(c)[P.ENTRY.deal], P.entryYesOf("deal"), `${c} Entered at create`);
  }
  for (const x of P.SDI_SETS) {
    assert.equal(P.HANDMADE[`${x.set}-BCBA`].object, "bcba");
    assert.ok(P.isValidEmail(P.handmadeProps(`${x.set}-BCBA`).ucaba_email_address), "valid UCA: Active (INA-B0)");
    assert.equal(P.handmadeProps(`${x.set}-BT`).final_confirmed_start_date_1, P.START_DATE_VALUE, "date 1: Active");
    for (const c of x.cases) for (const [to, label] of [[`${x.set}-BCBA`, P.ASSOC.supervising], [`${x.set}-BT`, P.ASSOC.primaryBt1]]) {
      assert.ok(P.flatEdits("E7-SDI").some((e) => e.handmade === c && e.addLabels?.to.handmade === to && e.addLabels.labels[0] === label), `${c} -> ${to}`);
    }
  }
  for (const f of P.WORK_ADDRESS_PROPERTIES) assert.equal(P.handmadeProps("SDI-PAU-BT")[f], "", `R51: ${f} blank on SDI-PAU-BT`);
  const moves = P.flatEdits("E7-SDI").filter((e) => e.props?.dealstage).map((e) => [e.handmade, e.props.dealstage.$stage, e.row]);
  assert.deepEqual(moves, [["SDI-PAU", "paused", "SDI-C1"], ["SDI-DISQ", "disqualified", "SDI-C2"], ["SDI-DIS", "discharged", "SDI-C3"], ["SDI-CL", "closedLost", "SDI-C4"],
    ["SDI-2C-A", "paused", "SDI-C5 (a)"], ["SDI-2C-B", "discharged", "SDI-C5 (b)"], ["SDI-PAU", "ongoing", "SDI-C6"]]);
  // INS-C2-T: the Make Inactive stage is set before the first run (Entered after the `inactive` read). INS-C1 (SIG-C-B)
  // is not a real path (Zeke 12/16): nothing is written on SIG-C-B anywhere (test "[Zeke 12/16] INS-C1 ...").
  const e = P.flatEdits("E7-SDI");
  const idx = (pred) => e.findIndex(pred);
  assert.equal(P.HANDMADE["INS-C1"], undefined, "INS-C1 is the row; its record is SIG-C-B");
  assert.equal(P.HANDMADE["SIG-C-B"].row, "INS-C1");
  assert.ok(!e.some((x) => x.handmade === "SIG-C-B"), "nothing on SIG-C-B at E7.S");
  assert.ok(idx((x) => x.handmade === "INS-C2-T" && x.props?.[P.STAGE_PROPERTY.bt]?.$stage === "btTerminated") < idx((x) => x.handmade === "INS-C2-T" && x.entry));
  assert.equal(P.STAGES.bcbaDisqualified, "1275697163");
  assert.equal(P.STAGES.btDisqualified, "1263175081");
  assert.ok(P.CHECKS["E7-SDI-1"].records.every((r) => r.expect.core.isActive === "true"));
  // Zeke 12/18 ("For now never deactivate the bt's/rbt's"): INS-C2-T and every SDI BT/RBT stay Active; the BCBAs go Inactive.
  assert.ok(P.CHECKS["E7-SDI-INS"].records.every((r) => r.expect.core.isActive === "true"), "INS-C2: the signal at create sends no isActive false");
  assert.ok(P.CHECKS["E7-SDI-5a"].records.every((r) => r.expect.core.isActive === "true"), "SDI-B5 / SDI-T5 (a): one Case still active");
  const wantBy = (check) => P.CHECKS[check].records.filter((r) => r.expect).map((r) => [P.HANDMADE[r.handmade].object, r.expect.core.isActive]);
  for (const check of ["E7-SDI-2", "E7-SDI-6"]) {
    const wants = wantBy(check);
    assert.ok(wants.some(([o]) => o === "bcba") && wants.some(([o]) => o === "bt"), check);
    for (const [object, want] of wants) assert.equal(want, object === "bt" ? "true" : "false", `${check} ${object}: SDI-C0 chain / SDI-C6`);
  }
  assert.equal(P.RUN_ORDER.indexOf("E7-SDI"), P.RUN_ORDER.indexOf("E7-2D-RESTORE") + 1, "after E7.2b and E7.2d (FIX PASS M3)");
});

test("[PHASE B] U-16 / CO-13 removed; no W-set Case is moved to an Inactive stage before E11; E7-STAGE goes through the workflow (ruling 10)", () => {
  const inactiveStages = ["paused", "discharged", "disqualified", "closedLost"];
  for (const id of P.RUN_ORDER.slice(0, P.RUN_ORDER.indexOf("E12-LINKED"))) for (const e of P.flatEdits(id)) {
    const raw = e.set && e.record === "deal" ? e.props?.dealstage : undefined;
    assert.ok(!(raw && inactiveStages.includes(raw.$stage)), `${id} ${e.row}: a W-set / NJ-B Case at an Inactive stage`);
  }
  const route = P.flatEdits("E7-STAGE").filter((e) => !e.manual);
  assert.deepEqual([...new Set(route.map((e) => Object.keys(e.props)[0]))], ["dealstage", "case_fail"]);
  assert.ok(route.filter((e) => e.props.dealstage).every((e) => e.props.dealstage.$stage === "srWithStartDate"));
  assert.ok(route.filter((e) => e.movesTo).every((e) => e.props.case_fail === P.FIRST_THREE_DAYS_TRIGGER && e.movesTo === "firstThreeDays"));
  assert.equal(route.filter((e) => e.props.case_fail === "").length, P.W_SETS.length, "case_fail cleared after (H8)");
  for (const s of P.W_SETS) assert.equal(P.stateAt(s, "E7-STAGE").state.deal.dealstage, P.STAGES.firstThreeDays, `${s} modelled on First Three Days`);
});

test("[PHASE B] CAT-NONE: the 56 non-sendable catalog IDs, exceptions Admin (BCBA) and the FZ-2 set-up writes", async () => {
  const { CENTRAL_REACH_SENDABLE_LABEL_IDS } = await import("../../src/constants/centralReach.mjs");
  const catalog = JSON.parse(readFileSync(new URL("../../docs/workstreams/architecture-update/cr-catalog-snapshot.json", import.meta.url), "utf8")).labels.map((l) => l.labelId);
  const nonSendable = catalog.filter((id) => !CENTRAL_REACH_SENDABLE_LABEL_IDS.includes(id)).sort((a, b) => a - b);
  assert.equal(P.CAT_NONE_IDS.length, 56);
  assert.deepEqual([...P.CAT_NONE_IDS].sort((a, b) => a - b), nonSendable, "workbook review W-034: exactly the non-sendable catalog labels");
  for (const s of P.SET_IDS) for (const r of P.pushedRecords(s)) assert.ok(catNoneRow(s, r, "create"), `${s}/${r}`);
  assert.ok(!catNoneRow("NYW", "bcba", "create").group.includes(P.CAT_NONE_ADMIN), "Admin 1052549 allowed on a BCBA");
  assert.ok(catNoneRow("NYW", "bt1", "create").group.includes(P.CAT_NONE_ADMIN), "never on a BT/RBT");
  assert.ok(catNoneRow("NYW", "deal", "create").group.includes(1052655), "Clinic judged before E4.1");
  for (const id of [1052688, 1052655, 1082497]) assert.ok(!catNoneRow("NYW", "deal", "E4-FZ2").group.includes(id), `NY-W client after E4.1: ${id} allowed`);
  assert.ok(!catNoneRow("NYW", "bt1", "E4-FZ2").group.includes(1052655), "HAND-T");
  assert.ok(catNoneRow("COW", "bt1", "E4-FZ2").group.includes(1052655), "only the NY-W BT/RBT 1");
  // PHASE C (FZ-2 a, Zeke 12/11): BL-ALL chosen; the NY-W BCBA row after E4.1 is judged, Admin and BL-ALL named exceptions.
  assert.equal(P.GATE.open["BL-ALL"], 1052640);
  const blAll = catNoneRow("NYW", "bcba", "E4-FZ2");
  assert.equal(blAll.type, "labels", "BL-ALL chosen: a judged row, not a skip");
  assert.ok(!blAll.group.includes(1052640) && !blAll.group.includes(P.CAT_NONE_ADMIN), "BL-ALL and Admin left out of the group");
  assert.equal(blAll.group.length, P.CAT_NONE_IDS.length - 2);
  assert.match(blAll.note, /named exceptions: 1052549 \(Admin \(the BCBA contact form\)\); 1052640 \(BL-ALL \(SH-09\), FZ-2 E4\.1\)/);
  assert.ok(catNoneRow("NYW", "bcba", "E4-META").group.length === P.CAT_NONE_IDS.length - 2, "judged on every later step");
  assert.ok(catNoneRow("COW", "bcba", "E4-FZ2").group.includes(1052640), "only the NY-W BCBA holds BL-ALL");
  assert.equal(P.catNoneRow("NYW", "bcba", "E4-FZ2", { open: { "BL-ALL": null } }).type, "skip", "an empty gate is still compared by hand");
  // The chosen ID: in the catalogue snapshot, not a parent, not sendable, not on the never list.
  const labels = JSON.parse(readFileSync(new URL("../../docs/workstreams/architecture-update/cr-catalog-snapshot.json", import.meta.url), "utf8")).labels;
  const chosen = labels.find((l) => l.labelId === P.GATE.open["BL-ALL"]);
  assert.ok(chosen, "in the catalogue");
  assert.ok(!labels.some((l) => l.parentLabelId === chosen.labelId), "not a parent");
  assert.ok(!CENTRAL_REACH_SENDABLE_LABEL_IDS.includes(chosen.labelId) && !P.BL_ALL_NEVER.includes(chosen.labelId));
  assert.deepEqual(catNoneRow("NJW", "deal", "E4-FZ2").want, []);
});

test("[PHASE B] FZ-2 door (ruling 3): only label POST / contact PUT on confirmed run records, counted, behind --write and the step flag", async () => {
  const C = await import("./create-test-records.mjs");
  const allowed = new Set(["7001"]);
  assert.deepEqual(C.fz2CrDoorProblems("GET", "/contacts/client/7001"), []);
  assert.deepEqual(C.fz2CrDoorProblems("POST", "/contacts/7001/labels", allowed), []);
  assert.deepEqual(C.fz2CrDoorProblems("PUT", "/contacts/employee/7001", allowed), []);
  assert.match(C.fz2CrDoorProblems("POST", "/contacts/7002/labels", allowed).join(), /not a confirmed record/);
  assert.match(C.fz2CrDoorProblems("PUT", "/contacts/client/7002", allowed).join(), /not a confirmed record/);
  assert.match(C.fz2CrDoorProblems("DELETE", "/contacts/7001/labels", allowed).join(), /not on the --fz2 write allow-list/);
  assert.match(C.fz2CrDoorProblems("POST", "/contacts/client", allowed).join(), /not on the --fz2 write allow-list/, "no create, ever");
  assert.match(C.fz2CrDoorProblems("GET", "/billing/1").join(), /outside \/contacts/);
  const ok = { crId: "7001", lookedUpId: "7001", lastName: "Swanson Azure Test R13", hubspotCrId: "7001" };
  assert.deepEqual(C.fz2TargetProblems(ok), []);
  assert.match(C.fz2TargetProblems({ ...ok, crId: "5338681", lookedUpId: "5338681", hubspotCrId: "5338681" }).join(), /never touched/);
  assert.match(C.fz2TargetProblems({ ...ok, lastName: "Someone" }).join(), /marker/);
  assert.match(C.fz2TargetProblems({ ...ok, lookedUpId: "7009" }).join(), /lookup/);
  assert.match(C.fz2TargetProblems({ ...ok, hubspotCrId: "7009" }).join(), /CR ID property differs/);
  assert.deepEqual(C.fz2LabelList([1, 2], { add: [3, 2] }).labels, [1, 2, 3]);
  assert.deepEqual(C.fz2LabelList([1, 1132647], { remove: [1132647] }).labels, [1]);
  assert.match(C.fz2LabelList(null, { add: [3] }).problems.join(), /not a list/);
  assert.match(C.fz2LabelList([1], { add: "$BL-ALL" }, { open: { "BL-ALL": null } }).problems.join(), /not chosen/);
  assert.deepEqual(C.fz2LabelList([1], { add: "$BL-ALL" }).labels, [1, 1052640], "PHASE C: the default gate holds the chosen BL-ALL");
  assert.match(C.fz2LabelList([1], { add: "$BL-ALL" }, { open: { "BL-ALL": 1052612 } }).problems.join(), /never list/);
  assert.match(C.fz2LabelList([1], { add: "$BL-ALL" }, { open: { "BL-ALL": 1125427 } }).problems.join(), /managed \(sendable\)/);
  assert.deepEqual(C.fz2LabelList([1], { add: "$BL-ALL" }, { open: { "BL-ALL": 1052640 } }).labels, [1, 1052640]);
  const held = { firstName: "A", lastName: "B Azure Test", chosenName: "", middleInitial: null, contactForm: "X", dateOfBirth: "2011-03-04T00:00:00", ssn: "" };
  const { body } = C.fz2OverlayBody(held, { chosenName: "AzT Chosen", middleInitial: "Z" }, "client");
  assert.deepEqual(body, { FirstName: "A", LastName: "B Azure Test", ChosenName: "AzT Chosen", MiddleInitial: "Z", DateOfBirth: "2011-03-04T00:00:00.000Z", Ssn: "" }, "whole read, PascalCase PUT keys, no contact form");
  assert.match(C.fz2OverlayBody({ firstName: "A" }, { jobTitle: "x" }, "employee").problems.join(), /^NOT RUN/);
  assert.deepEqual(C.FZ2_OPS["E4.1"].map((o) => o.key), ["E4.1 BL-CLIENT", "E4.1 UW-2", "E4.1 HAND-T", "E4.1 BL-ALL", "E4.1 UW-B"]);
  assert.deepEqual(C.FZ2_OPS["E8.2"].map((o) => o.key), ["E8.2 LV-03"]);
  assert.ok(!C.FZ2_OPS["E10.1"], "E10.1 removed (ruling 3)");
  const a = C.parseArgs(["--fz2", "E4.1", "--write", "--fz2-e41-yes"]);
  assert.deepEqual([a.mode, a.fz2, a.write, a.fz2Yes], ["fz2", "E4.1", true, ["E4.1"]]);
  assert.deepEqual(C.parseArgs(["--fz2", "E8.2", "--write"]).fz2Yes, [], "no flag: no write");
});

test("[12/15 Zeke Q12-3] PH-NJ-B and INS-X1 / INS-X2 are no longer PENDING ZEKE: PH-NJ-B a webhook create, INS-X1 / INS-X2 on NJW-T with a CentralReach pre-read", async () => {
  const C = await import("./create-test-records.mjs");
  const ph = P.HANDMADE["PH-NJ-B"];
  assert.equal(ph.pendingZeke, undefined);
  assert.equal(ph.onlyOnRequest, undefined, "made by a default --e2e-handmade like PH-NY-B");
  assert.equal(ph.row, "INA-B1");
  assert.ok(ph.bcbaEmailFallback && ph.extra.ucaba_email_address === "" && P.isValidEmail(ph.extra.email));
  assert.doesNotMatch(ph.expected, /backup|WH-503|PENDING/);
  assert.equal(P.handmadeProps("PH-NJ-B").send_to_onboarding, undefined, "no trigger at create: Entered at E5.3 a");
  assert.deepEqual(C.handmadePendingRefusals(["PH-NJ-B", "PH-NY-B"]), []);
  // A record or edit that still carried pendingZeke is refused without any flag.
  // INS-X2 (BT/RBT) is its own push E13-INSX2 right after E13-SIG, read by its own check (isActive true: Zeke 12/18, the
  // start date at INS-X1 activated the placeholder and the signal never sets a BT/RBT Inactive).
  const sig = [...P.flatEdits("E13-SIG"), ...P.flatEdits("E13-INSX2")].filter((e) => !e.manual);
  assert.ok(sig.every((e) => e.set === "NJW" && e.record === "bt1" && !e.pendingZeke), "INS-X1 / INS-X2 on the NJ-W BT/RBT 1");
  assert.deepEqual(sig.map((e) => e.row), ["INS-X1 (BT/RBT, set-up)", "INS-X1 (BT/RBT)", "INS-X2 (BT/RBT)"]);
  assert.equal(P.RUN_ORDER.indexOf("E13-INSX2"), P.RUN_ORDER.indexOf("E13-SIG") + 1);
  for (const id of ["E13-SIG", "E13-SIG-INA", "E13-PRE-SIG", "E13-INSX2"]) assert.deepEqual(P.CHECKS[id].records.map((r) => `${r.set}.${r.record}`), ["NJW.bt1"], id);
  // The pre-read (applier log OPEN 2; run sheet R7-T6 "part 0"): run before part 1, named on its plan line; the set-up leg
  // refuses without a fresh pre-read (M8). Part 1 ends with the E13-SIG-INA read (run sheet numbering).
  const parts = P.pushParts("E13-SIG");
  assert.equal(parts.length, 2);
  assert.match(parts[0].at(-1).manual, /--e2e-status E13-SIG-INA.*then part 2/);
  assert.match(parts[1].at(-1).manual, /e2e-check\.sh E13-SIG` \(INS-X1: isActive true\); then push E13-INSX2/);
  assert.match(P.pushParts("E13-INSX2")[0].at(-1).manual, /e2e-check\.sh E13-INSX2` \(INS-X2: isActive true\)/);
  assert.doesNotMatch(JSON.stringify([...P.pushParts("E13-SIG"), ...P.pushParts("E13-INSX2")]), /B6:|B6 code change|re-activat/, "no B6 wording left");
  assert.deepEqual(sig[0].activePreRead, { pre: "INS-X1 (NJW-T)", check: "E13-PRE-SIG", legChecks: ["E13-SIG", "E13-INSX2"], recordOnly: true, crOnly: true });
  const { pushPartPlan: plan13 } = await import("./create-test-records.mjs");
  assert.match(plan13("E13-SIG", 1, { allowed: new Set(), log: { entries: [] }, su9: null }).lines.join("\n"), /run `e2e-check\.sh E13-PRE-SIG` first/);
  const pre = P.CHECKS["E13-PRE-SIG"].records[0].pre;
  assert.deepEqual(pre, { row: "INS-X1 (NJW-T)", want: "chain", legChecks: ["E13-SIG", "E13-INSX2"], chainWant: "false" });
  assert.deepEqual(P.CHECKS["E13-PRE-SIG"].hubspot, [], "only the CentralReach read decides");
  assert.equal(P.CHECKS["E13-PRE-SIG"].kql, null);
  // Not false: the isActive rows of E13-SIG are NOT PROVEN (set-up changed), not FAIL; the legs still run (recordOnly).
  const entry = P.preReadEntry({ push: "E13-PRE-SIG", row: pre.row, source: "CentralReach isActive", legChecks: pre.legChecks, found: "isActive \"true\", not false" });
  const d = P.activeDowngrade({ entry, checkId: "E13-SIG" });
  assert.ok(d.always);
  assert.match(d.reason, /NOT PROVEN \(set-up changed\).*showed isActive "true", not false/);
  assert.equal(P.activeVerdict(false, "false", d), "NOT PROVEN");
  assert.equal(P.activeVerdict(true, "false", d), "NOT PROVEN");
  assert.equal(P.activeVerdict(true, "false", null), "PASS");
  assert.equal(P.activeVerdict(false, "false", null), "FAIL");
  // Zeke 12/18: the INS-X1 start date activates NJW-T although the signal is on; it stays Active at INS-X2.
  assert.equal(P.activeAt("NJW", "bt1", "E13-T6RESTORE"), false, "NJW-T an Inactive placeholder before E13-SIG");
  assert.equal(P.activeAt("NJW", "bt1", "E13-SIG"), true, "INS-X1: the start date activates NJW-T (the signal never holds a BT/RBT)");
  assert.equal(P.activeAt("NJW", "bt1", "E13-INSX2"), true, "INS-X2: stays Active");
  assert.ok(P.activeDowngrade({ entry, checkId: "E13-INSX2" }).always, "a set-up change also makes the INS-X2 read NOT PROVEN");
  const gate = P.preReadGate({ at: "2026-12-16T10:00:00Z", verdict: "RECORDED" }, "2026-12-16T09:00:00Z", pre.row);
  assert.deepEqual(gate, {}, "a fresh RECORDED pre-read lets the leg run");
  assert.ok(P.preReadGate(undefined, null, pre.row).refuse, "no pre-read: refused");
  const cr = readFileSync(new URL("./check-cr-record.mjs", import.meta.url), "utf8");
  assert.match(cr, /const chainWant = String\(row\.preRead\.chainWant \?\? "true"\);/);
  assert.match(cr, /if \(got !== chainWant\) \{/);
});

test("[PHASE C] check-cr-record: full-value Care Coordinator hash (FZ-1), decoys never reach CentralReach, CAT-NONE on hand-made records, GET only", async () => {
  const C = await import("./check-cr-record.mjs");
  const { createHash } = await import("node:crypto");
  const value = "Pat\nOwner\nowner@example.test";
  const hash = createHash("sha256").update(value).digest("hex");
  assert.equal(C.fullValueHash(value), `sha256:${hash}`);
  assert.equal(C.fullValueHash(value.replace(/\n/g, "\r\n")), `sha256:${hash}`, "CRLF read as LF");
  const lines = [];
  const log = console.log;
  console.log = (x) => lines.push(String(x));
  try {
    C.checkValue("B11", "Meta 140495", { kind: "coordinatorHash", want: `sha256:${hash}`, fieldId: 140495 }, value, "t");
    C.checkValue("B11", "Meta 140495", { kind: "coordinatorHash", want: `sha256:${hash}`, fieldId: 140495 }, "Pat\nOwner\nother@example.test", "t");
  } finally { console.log = log; }
  assert.match(lines[0], /^PASS B11/);
  assert.match(lines[1], /^FAIL B11/);
  assert.ok(!lines.join("\n").includes("example.test") && !lines.join("\n").includes("Pat"), "only hashes printed");
  // Decoys (12/14 decoy rule): the values a set's decoy properties hold never reach CentralReach.
  const decoys = C.decoyNeedles(13, { deal: { done: ["care_coordinator_name", "n2_what_type_of_insurance"] }, bcba: { done: ["dob", "credentialed_insurances__ny"] }, bt1: { done: ["bt_to_rbt_path"] } });
  assert.deepEqual(decoys.deal.map((d) => d.label), ["care_coordinator_name", "decoy text"]);
  assert.deepEqual(decoys.bcba.map((d) => d.label), ["dob", "decoy text"]);
  assert.deepEqual(decoys.bt1.map((d) => d.label), ["decoy text"]);
  assert.deepEqual(C.decoyHits({ contact: { firstName: "A", note: "Azt Decoy Coordinator 13" } }, new Map([[138851, "x"]]), decoys.deal), ["care_coordinator_name"]);
  assert.deepEqual(C.decoyHits({ contact: { dateOfBirth: "1975-03-09T00:00:00" } }, null, decoys.bcba), ["dob"]);
  assert.deepEqual(C.decoyHits({ contact: { addressLine2: "AzT decoy 13" } }, null, decoys.bt1), ["decoy text"]);
  assert.deepEqual(C.decoyHits({ contact: { addressLine2: "AzT E4 13" } }, new Map([[1, "AzT decoy 6"]]), decoys.bt1), [], "another round's decoy text is not this set's");
  assert.deepEqual(C.decoyNeedles(13, null), {}, "no saved decoys: nothing to judge");
  // CAT-NONE on hand-made records: the 56 IDs, Admin left out on a BCBA, judged by a fresh label read.
  assert.deepEqual(C.handmadeCatNoneRow("bcba").group.length, P.CAT_NONE_IDS.length - 1);
  assert.deepEqual(C.handmadeCatNoneRow("bt").group.length, P.CAT_NONE_IDS.length);
  assert.deepEqual(C.handmadeCatNoneRow("deal").want, []);
  // GET only: guardedFetch refuses every other method and never reaches the network.
  for (const method of ["POST", "PUT", "PATCH", "DELETE"]) assert.throws(() => C.guardedFetch("https://example.invalid/contacts/1", { method }), /read-only/);
  await assert.rejects(C.crGet("/contacts/employee/5338681", "/contacts/employee/{id}"), /never touched/);
  await assert.rejects(C.crGet("/contacts/5384589/labels?_t=1", "/contacts/{id}/labels"), /never touched/);
  const src = readFileSync(new URL("./check-cr-record.mjs", import.meta.url), "utf8");
  assert.match(src, /5338681/, "employee 5338681 stays refused");
});

test("[PHASE C] scripted BT/RBT rows: MC-T legs 1-4 edit the workflow-made Contact; LOOP-T, NJ-WD (BT/RBT 1), T6-BLANK are pushes", async () => {
  // MC-T leg 1 (E4.5c): the T3 / T4 values of the matrix rows, per state (NJ ZIP keeps its zero: NJ-14).
  const leg1 = Object.fromEntries(P.flatEdits("E4-MCT1").map((e) => [e.set, e]));
  assert.deepEqual(Object.keys(leg1), ["NYW", "COW", "NJW"]);
  for (const e of Object.values(leg1)) assert.equal(e.record, "bt1Contact");
  assert.deepEqual(Object.keys(leg1.NYW.props), [...P.MCT_LEG1_PROPERTIES]);
  assert.deepEqual([leg1.NYW.props.city, leg1.NYW.props.zip, leg1.NYW.props.gender_employee], ["New York", "10004", "female"]);
  assert.match(leg1.NYW.props.phone, /^212-555-\d{4} x12$/);
  assert.deepEqual([leg1.COW.props.city, leg1.COW.props.zip, leg1.COW.props.gender_employee], ["Denver", "80204", "male"]);
  assert.match(leg1.COW.props.phone, /^\(303\) 555-\d{4}$/);
  assert.deepEqual([leg1.NJW.props.city, leg1.NJW.props.state_dropdown, leg1.NJW.props.zip, leg1.NJW.props.gender_employee], ["Newark", "New Jersey", "07104", "female"]);
  assert.match(leg1.NJW.props.phone, /^001 973 555 \d{4}$/);
  assert.equal(P.objectOfRecord("bt1Contact"), "contact");
  // T3 / T4 SKIP before leg 1, judged after it (no CONTACT_SYNCED_SKIP).
  assert.equal(rowsOf("NJW", "bt1", "E4-WD").T4.type, "skip");
  assert.deepEqual(rowsOf("NJW", "bt1", "E4-MCT1").T4.map((r) => r.want), ["603 Azure BT St", "Newark", "NJ", "07104", "9735550603"]);
  assert.equal(rowsOf("COW", "bt1", "E4-MCT1").T3[0].want, "Male");
  assert.ok(!Array.isArray(rowsOf("NJW", "bt1", "E4-MCT1").T2) || rowsOf("NJW", "bt1", "E4-MCT1").T2.find((r) => r.field === "dateOfBirth").src[0] === "bt1.date_of_birth", "the record keeps the date of birth");
  // Leg 2 (E7.1e): K5, U-33, MIR-1.
  assert.equal(rowsOf("NYW", "bt1", "E7-MCT2").T4[0].want, "1303 Azure BT St U1");
  assert.deepEqual(rowsOf("COW", "bt1", "E7-MCT2").T4.slice(3).map((r) => r.want), ["80205", "3035551123"]);
  assert.equal(rowsOf("NJW", "bt1", "E7-MCT2").T4[3].want, "07108");
  // Leg 3 (E11.1, U-39): skipped, CentralReach keeps the leg 1 phone at its check; paired good edit on the BT/RBT; restored.
  const u39 = P.flatEdits("E11-ERR-A").find((e) => e.row === "U-39 (MC-T leg 3)");
  assert.deepEqual([u39.set, u39.record, u39.props.phone, u39.skip], ["NJW", "bt1Contact", "12345", true]);
  assert.equal(rowsOf("NJW", "bt1", "E11-ERR-A").T4[4].want, "9735550603");
  assert.ok(P.flatEdits("E11-RESTORE-A").some((e) => e.record === "bt1Contact" && e.row === "restore U-39 (MC-T leg 3)"));
  // Leg 4 (E11.3, BT-088), Zeke 12/16 (T2, "test the real sync"): the BT/RBT gender syncs from Contact gender_employee
  // (male|female), so BT-088 is a real change of gender_employee in part 2 (after the W-CHAIN-T pre-read), no paired edit;
  // its unreadable-value half is NOT RUN with Zeke's reason. Restored at E12.1 (gender_employee). The four G0-18 false
  // legs are dropped (no edit, no paired edit, no check record) and printed NOT RUN.
  assert.equal(P.GATE.g018.contactGender, false);
  const bt088 = P.flatEdits("E11-FORCED-LV18").find((e) => e.row === "BT-088 (MC-T leg 4, real sync)");
  assert.deepEqual([bt088.set, bt088.record, bt088.skip, Object.keys(bt088.props)], ["COW", "bt2Contact", undefined, ["gender_employee"]]);
  assert.equal(bt088.props.gender_employee, P.otherBtGender(P.createValues("COW").employeeContactGender.bt2));
  assert.ok(P.BT_GENDER_OPTIONS.includes(bt088.props.gender_employee));
  assert.ok(P.pushParts("E11-FORCED-LV18")[1].some((e) => e.row === bt088.row), "BT-088 is in part 2, after the pre-read line");
  const lv18 = P.flatEdits("E11-FORCED-LV18").filter((e) => !e.manual).map((e) => e.row);
  assert.ok(!lv18.some((x) => /BT-088 paired/.test(x)));
  for (const r of ["CASE-045", "BCBA-098", "CASE-050", "CASE-112"]) assert.ok(!lv18.some((x) => x.startsWith(r)), `${r} dropped`);
  assert.deepEqual(P.CHECKS["E11-FORCED-LV18"].notRun.map((n) => n.row).sort(), ["BCBA-098", "BT-088 (unreadable-value half)", "CASE-045", "CASE-050", "CASE-112"]);
  assert.match(P.CHECKS["E11-FORCED-LV18"].notRun.find((n) => n.row.startsWith("BT-088")).text, /gender_employee is a male\/female select; no unreadable value can be stored \(Zeke 12\/16: test the real sync\)/);
  assert.equal(rowsOf("COW", "bt2", "E11-FORCED-LV18").T3[0].want, bt088.props.gender_employee === "male" ? "Male" : "Female");
  assert.ok(!P.CHECKS["E11-FORCED-LV18"].hubspot.some((h) => h.set === "COW" && h.record === "bt2" && h.kind === "skipNote"));
  assert.ok(P.CHECKS["E11-FORCED-LV18"].notRun.every((n) => /NOT RUN/.test(n.text)));
  assert.ok(!P.CHECKS["E11-FORCED-LV18"].records.some((r) => r.set === "NYW" && r.record === "deal"));
  const r088 = P.flatEdits("E12-RESTORE").find((e) => e.set === "COW" && e.record === "bt2Contact" && e.row === "restore BT-088 (MC-T leg 4)");
  assert.deepEqual([Object.keys(r088.props), r088.props.gender_employee, r088.optionalBefore], [["gender_employee"], { $before: "E11-FORCED-LV18" }, true]);
  // Round 1 (Zeke 12/16, T2): every pushed BT/RBT's Contact gender_employee is in the create model, so W3 judges T3.
  for (const s of ["NYW", "COW", "NJW"]) for (const r of ["bt1", "bt2"]) {
    const g = P.createValues(s).employeeContactGender[r];
    assert.ok(P.BT_GENDER_OPTIONS.includes(g), `${s}.${r}`);
    assert.equal(rowsOf(s, r, "create").T3[0].want, g === "male" ? "Male" : "Female", `${s}.${r} W3 T3`);
  }
  for (const s of ["NYW", "COW", "NJW"]) assert.notEqual(P.createValues(s).employeeContactGender.bt1, leg1[s].props.gender_employee, `${s} MC-T leg 1 is a real change`);
  // LOOP-T (E5.6), NJ-WD (E12.4), T6-BLANK (E13.2): pushes in the run order, each with its own check.
  const order = (id) => P.RUN_ORDER.indexOf(id);
  assert.ok(order("E4-WD") < order("E4-MCT1") && order("E4-MCT1") < order("E4-ACT"));
  assert.ok(order("E5-BACKUP") < order("E5-LOOP") && order("E5-LOOP") < order("E5-LOOP-RESTORE") && order("E5-LOOP-RESTORE") < order("E6-G4"));
  assert.ok(order("E7-RULES-d") < order("E7-MCT2") && order("E7-MCT2") < order("E7-STAGE"));
  assert.ok(order("E12-UNLINK") < order("E12-NJWD") && order("E12-NJWD") < order("E13-BLANK-a"));
  assert.ok(order("E13-BLANK-SRC") < order("E13-T6BLANK") && order("E13-T6RESTORE") < order("E13-SIG"));
  for (const id of ["E4-MCT1", "E5-LOOP", "E5-LOOP-RESTORE", "E7-MCT2", "E12-NJWD", "E13-T6BLANK", "E13-T6RESTORE"]) {
    assert.ok(P.CHECKS[id], `check ${id}`);
    assert.deepEqual(P.validatePush(id), [], id);
  }
  assert.match(want(rowsOf("NYW", "bt2", "E5-LOOP"), "T6"), new RegExp(`Suite ${P.setById("NYW").round} LOOP`));
  assert.equal(want(rowsOf("NJW", "bt1", "E12-UNLINK"), "T2 (Workday ID 148668)"), "");
  assert.equal(want(rowsOf("NJW", "bt1", "E12-NJWD"), "T2 (Workday ID 148668)"), "2847316");
  assert.equal(want(rowsOf("NJW", "bt2", "E13-T6BLANK"), "T6"), "");
  // create-test-records: a Contact target is judged by its BT/RBT at plan time and found through the association at write time.
  const C = await import("./create-test-records.mjs");
  const t = C.resolveTarget({ set: "NJW", record: "bt1Contact" });
  assert.deepEqual([t.object, t.id, t.owner], ["contact", null, { set: "NJW", record: "bt1" }]);
  const owners = new Set(P.W_SETS.map((s) => C.resolveTarget({ set: s, record: "bt1" }).id).filter(Boolean));
  if (owners.size === 3) assert.deepEqual(C.pushPartPlan("E4-MCT1", 1, { allowed: owners, log: { entries: [] } }).problems, []);
  assert.ok(C.pushPartPlan("E4-MCT1", 1, { allowed: new Set(), log: { entries: [] } }).problems.every((p) => /\(its BT\/RBT\)/.test(p)));
  assert.deepEqual(C.fedTargetOf({ set: "COW", record: "bt2Contact" }), { set: "COW", record: "bt2" });
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  const push = src.slice(src.indexOf("async function e2ePush"));
  assert.ok(push.indexOf("await resolveEmployeeContacts(edits)") > 0 && push.indexOf("await resolveEmployeeContacts(edits)") < push.indexOf("createReadCache(verifyTarget)"), "found before any read or write");
  const resolver = src.slice(src.indexOf("async function resolveEmployeeContacts"), src.indexOf("// ============================ --e2e-push"));
  assert.ok(!/hs\("(POST|PATCH|PUT|DELETE)"/.test(resolver), "the lookup is GET only");
  assert.match(resolver, /verifyTarget\(ownerObject/, "FIX PASS M2: the owner object (BT/RBT or BCBA) from the plan");
});

// ---- FIX PASS (independent script review 2026-12-14: MUST-FIX 1 to 7) ----
test("[FIX PASS M1] no dropped / REMOVED row, push or record is left in the run order, the checks or the records", () => {
  const removedPushes = ["E3-LV30", "E4-LV07", "E7-RACE", "E11-FORCED-LV08", "E11-FORCED-LV16", "E11-FORCED-LV35", "E15-P2"];
  for (const id of removedPushes) assert.ok(!P.PUSHES[id] && !P.RUN_ORDER.includes(id) && !P.CHECKS[id], `${id} removed`);
  for (const k of ["HM-LV30", "LV-15", "U2-3-B"]) assert.equal(P.HANDMADE[k], undefined, `${k} not made`);
  assert.equal(P.PUSH_CREATED["X02-5-G2"], undefined, "X02-5 second Guardian removed");
  const removedRows = /^(U-23|X02-5|B11-2|LV-30|LV-07|LV-08|LV-16|LV-35|LV-15|E7-RACE)\b/;
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id)) {
    if (e.manual) { assert.doesNotMatch(e.manual, /X02-5|E15-P2|LV-15 box|B11-2/, `${id}: a manual step names a removed leg`); continue; }
    for (const row of String(e.row ?? "").split(/,\s*/)) assert.doesNotMatch(row, removedRows, `${id}: edit row ${e.row}`);
    assert.notEqual(e.created, "X02-5-G2");
  }
  for (const [id, c] of Object.entries(P.CHECKS)) {
    assert.ok(c.step === "create" || P.RUN_ORDER.includes(c.step), `${id}: step ${c.step} is in the run order`);
    for (const r of c.records) assert.ok(!["HM-LV30", "LV-15", "U2-3-B", "INS-C1"].includes(r.handmade), `${id} reads a removed record`);
  }
  for (const v of Object.values(P.APPROVED_SCRIPT_WRITES ?? {})) for (const x of [v].flat()) assert.ok(!(x?.pushes ?? []).includes("E15-P2"));
  // E7-OWNER: B11-2 removed; the NY-W BCBA gets back the owner it held before the push.
  assert.ok(!P.pushParts("E7-OWNER")[0].some((e) => e.set === "NYW" && e.record === "bcba"));
});

test("[FIX PASS M2 / M3 / M4 / M6] the 12/14 scripted legs are pushes with their checks, in run-sheet order", () => {
  const order = (id) => P.RUN_ORDER.indexOf(id);
  const chain = ["E4-META", "E4-LB13", "E4-U1W", "E4-BL6U2", "E4-BL6U2-RESTORE", "E4-CREDRM", "E4-CREDADD", "E4-WD", "E4-MCT1", "E4-MANB7", "E4-MANB7P", "E4-ACT",
    "E4-PH", "E5-B7C", "E5-BACKUP", "E5-LOOP-RESTORE", "E5-LOOPB", "E5-LOOPB-RESTORE", "E5-LOOPC", "E5-LOOPC-RESTORE", "E7-RULES-d", "E7-MCT2", "E7-UNFB",
    "E7-UNFB-RESTORE", "E7-UNFC", "E7-UNFC-RESTORE", "E7-STAGE-NOLABEL", "E7-2D", "E7-2D-RESTORE", "E7-SDI", "E11-ERR-A", "E12-NJWD", "E12-WDF", "E12-WDF-RESTORE",
    "E13-BLANK-b", "E13-U23B", "E13-BLANK-SRC", "E13-MANB7"];
  for (let i = 1; i < chain.length; i += 1) assert.ok(order(chain[i - 1]) >= 0 && order(chain[i - 1]) < order(chain[i]), `${chain[i - 1]} before ${chain[i]}`);
  for (const id of chain.filter((x) => !["E4-META", "E4-U1W", "E4-WD", "E4-MCT1", "E4-ACT", "E4-PH", "E5-B7C", "E5-BACKUP", "E5-LOOP-RESTORE", "E7-RULES-d", "E7-MCT2",
    "E7-STAGE-NOLABEL", "E7-SDI", "E11-ERR-A", "E13-BLANK-b", "E13-BLANK-SRC"].includes(x))) assert.ok(P.CHECKS[id], `${id} has a check`);
  for (const id of ["E4-B4DIFF", "E3-SIGCB", "E3-SIGCB-PRE"]) assert.ok(P.CHECKS[id], `${id} check`);
  // M2: MAN-B7 on the workflow-made BCBA Contact; B7 judged once the six fields are written.
  assert.equal(P.objectOfRecord("bcbaContact"), "contact");
  assert.equal(P.EMPLOYEE_CONTACT_OWNER.bcbaContact, "bcba");
  assert.deepEqual(P.bcbaContactB7("NJB").zip, "07103");
  assert.deepEqual(rowsOf("NYW", "bcba", "E4-MCT1").B7.map((r) => r.want), ["2125551304"], "B3: before MAN-B7 only the create phone is compared");
  assert.equal(want(rowsOf("NJW", "bcba", "E4-MANB7"), "B7", 4), "07103");
  assert.equal(want(rowsOf("NYW", "bcba", "E4-MANB7"), "B7", 5), "2125550144", "leg 3 phone");
  assert.equal(want(rowsOf("NJB", "bcba", "E5-B7C"), "B7", 4), "07103", "B7-C on the backup create");
  // M2: credentials follow the script writes (CRED-RM, BL6-U4).
  assert.deepEqual(P.stateAt("NYW", "E4-CREDRM").state.credentials.ny_insurance_labels, []);
  assert.deepEqual(P.stateAt("NYW", "E4-CREDADD").state.credentials.ny_insurance_labels, ["Aetna-NY"]);
  assert.deepEqual(P.stateAt("COW", "E4-CREDRM").state.credentials, { ny_insurance_labels: [], co_insurance_labels: ["Aetna-CO", "Cigna-CO", "Carelon-CO"], nj_insurance_labels: ["MCD-NJ"] });
  assert.deepEqual(P.stateAt("NJW", "E4-BL6U2-RESTORE").state.credentials.nj_insurance_labels, ["MCD-NJ", "Horizon-NJ"]);
  // M2: NAME-B removed 12/16 (first_name is required in HubSpot): no leg clears it; the check prints it NOT RUN.
  assert.ok(!P.flatEdits("E11-ERR-A").some((e) => /NAME-B/.test(e.row ?? "")));
  assert.deepEqual(P.CHECKS["E11-ERR-A"].notRun.map((n) => n.row), ["NAME-B"]);
  assert.equal(P.statusReasonProblems({ last_sync_status: "error", last_sync_error: "Missing required field: first_name", employee_id: "9" }, { value: "error", reason: "Missing required field: first_name", linked: true }, "employee_id").length, 0);
  // M2 / M3: the loop reads.
  const at = (min) => new Date(Date.UTC(2026, 11, 14, 15, 0) + min * 60000).toISOString();
  assert.equal(P.loopReadsVerdict([{ at: at(0), value: "1" }, { at: at(15), value: "2" }]), null);
  assert.equal(P.loopReadsVerdict([{ at: at(0), value: "1" }, { at: at(15), value: "2" }, { at: at(30), value: "2" }]), true);
  assert.equal(P.loopReadsVerdict([{ at: at(0), value: "1" }, { at: at(15), value: "2" }, { at: at(31), value: "3" }]), false);
  // M4: the NJ-W BCBA Workday ID is a script write.
  assert.ok(P.flatEdits("E12-NJWD").some((e) => e.set === "NJW" && e.record === "bcba" && e.props.workday_id === P.MANUAL_WORKDAY_VALUES["NJW.bcba"]));
  // M6: SIG-C-B was made and entered at E3.3; Zeke 12/16: INS-C1 is not a real path, so nothing is written on it now.
  assert.ok(!P.flatEdits("E3-ENTER-HM").some((e) => e.handmade === "SIG-C-B"));
});

test("[Zeke 12/16] INS-C1 is not a real path: E3.3 parts 4 and 5 and both reads print NOT RUN; SIG-C-B is withdrawn and archivable", async () => {
  assert.equal(P.NOT_REAL_PATH_REASON, "not a real path (Zeke 12/16)");
  // No edit on SIG-C-B in any push; E3.3 keeps five parts, parts 4 and 5 are one NOT RUN line each.
  for (const id of P.RUN_ORDER) assert.ok(!P.flatEdits(id).some((e) => e.handmade === "SIG-C-B"), `${id}: no SIG-C-B edit`);
  const parts = P.pushParts("E3-ENTER-HM");
  assert.equal(parts.length, 5);
  for (const [i, leg] of [[3, "INS-C1 (set-up)"], [4, "INS-C1"]]) {
    assert.equal(parts[i].length, 1);
    assert.ok(parts[i][0].manual.startsWith(`${leg} ${P.NOT_REAL_PATH_REASON}: NOT RUN`), `part ${i + 1}`);
  }
  // The edit indexes logged for parts 1 to 3 are unchanged (the push log keys them).
  assert.equal(P.flatEdits("E3-ENTER-HM")[25].handmade, "R20-T");
  assert.ok(P.flatEdits("E3-ENTER-HM")[26].manual);
  for (const id of ["E3-SIGCB-PRE", "E3-SIGCB"]) {
    const c = P.CHECKS[id];
    assert.deepEqual([c.records, c.hubspot, c.kql], [[], [], null], `${id} reads nothing`);
    assert.equal(c.notRun.length, 1);
    assert.match(c.notRun[0].text, /^not a real path \(Zeke 12\/16\): NOT RUN \(SIG-C-B .*BK-04 \(INS-C1\)\)$/);
  }
  // Withdrawn: never re-created, never written (a hold), archivable although it holds a CentralReach ID.
  assert.deepEqual(P.WITHDRAWN_RECORDS, ["SIG-C-B"]);
  assert.ok(P.editHolds({ handmade: "SIG-C-B", props: {} }).some((h) => h.includes("withdrawn")));
  assert.equal(P.isNegativeTestRecord("SIG-C-B"), false);
  assert.deepEqual(P.createTriggerProblems(), [], "SIG-C-B leaves the employee trigger guard");
  const { writeDoorProblems, archiveRefusals } = await import("./create-test-records.mjs");
  assert.deepEqual(archiveRefusals("SIG-C-B", "69154462786", "5429389"), [], "withdrawn: archived, its CentralReach employee left as is");
  assert.match(archiveRefusals("SIG-C-B", null, "5429389").join(), /not created in this run/);
  assert.deepEqual(writeDoorProblems("DELETE", "/crm/v3/objects/2-72890322/69154462786", undefined, { archiveNegative: "SIG-C-B" }), []);
  assert.match(archiveRefusals("CR-400-B", "69136877098", "5429404").join(), /holds a CentralReach ID/, "a linked negative record is still kept");
  assert.match(archiveRefusals("PH-CO-B", "77", "").join(), /not a negative test record/);
});

test("[Zeke 12/16] R-HIRE on CR-400-B: Disqualified, then Send to Onboarding; Inactive, and (Zeke 12/18) still Inactive with the same employee_id", () => {
  const parts = P.pushParts("E3-RHIRE");
  assert.equal(P.PUSHES["E3-RHIRE"].step, "R-HIRE");
  assert.equal(parts.length, 3, "part 2 (old Send to Onboarding) is a manual-only superseded part");
  assert.ok(P.RUN_ORDER.indexOf("E3-CR400") < P.RUN_ORDER.indexOf("E3-RHIRE"), "after the CR-400 push that linked CR-400-B");
  const [p1, p2x, p2] = parts.map((x) => x.filter((e) => !e.manual));
  assert.deepEqual(p2x, [], "part 2 writes nothing: superseded, not run");
  assert.deepEqual(p1.map((e) => [e.handmade, e.row, e.props]), [["CR-400-B", "R-HIRE (1)", { [P.STAGE_PROPERTY.bcba]: { $stage: "bcbaDisqualified" } }]]);
  assert.deepEqual(p2.map((e) => [e.handmade, e.row, e.props]), [["CR-400-B", "R-HIRE (3)", { [P.STAGE_PROPERTY.bcba]: { $stage: "bcbaHiringInProcess" } }]]);
  for (const e of [...p1, ...p2]) {
    assert.ok(!e.entry && !e.error && !e.crUnchanged && !e.expectsMissing, `${e.row}: an update on a linked record, judged at settle`);
    assert.ok(P.isStageUpdateEdit(e), `${e.row}: a stage update (5-minute settle)`);
  }
  assert.ok(parts[0].at(-1).manual.includes("E3-RHIRE-1") && /SUPERSEDED, NOT RUN/.test(parts[1].at(-1).manual) && parts[2].at(-1).manual.includes("E3-RHIRE-3"));
  assert.deepEqual(P.validatePush("E3-RHIRE"), []);
  assert.deepEqual(P.pushHolds("E3-RHIRE"), []);
  assert.equal(P.STAGES.bcbaHiringInProcess, "1275697158");
  // No later push writes CR-400-B (it is free for R-HIRE); only E3-CR400 and R-HIRE read it.
  for (const id of P.RUN_ORDER.slice(P.RUN_ORDER.indexOf("E3-RHIRE") + 1)) assert.ok(!P.flatEdits(id).some((e) => e.handmade === "CR-400-B"), id);
  assert.deepEqual(Object.entries(P.CHECKS).filter(([, c]) => c.records.some((r) => r.handmade === "CR-400-B")).map(([id]) => id), ["E3-CR400", "E3-RHIRE-1", "E3-RHIRE-3"]);
  const c1 = P.CHECKS["E3-RHIRE-1"];
  const c2 = P.CHECKS["E3-RHIRE-3"];
  assert.deepEqual(c1.records, [{ handmade: "CR-400-B", cr: "exists", expect: { core: { isActive: "false" } } }]);
  // Zeke 12/18 (re-hire re-activation: "For bcba's leave until Sara confirms"): part 2 stays Inactive.
  assert.deepEqual(c2.records, [{ handmade: "CR-400-B", cr: "exists", expect: { core: { isActive: "false" } } }]);
  assert.match(parts[2].at(-1).manual, /Wait 5 minutes/);
  assert.match(parts[2].at(-1).manual, /no second create/);
  assert.match(parts[2].at(-1).manual, /CentralReach isActive false \(stays Inactive: no re-activation, re-hire pending Sara, Zeke 12\/18\)/);
  const kinds = (c) => c.hubspot.map((h) => [h.kind, h.want ?? h.values ?? h.workflow ?? null]);
  assert.deepEqual(kinds(c1), [["inactive", "Inactive"], ["status", ["success"]], ["crIdOnce", null], ["historyRecord", "1925691739"]]);
  assert.deepEqual(kinds(c2), [["fields", { hs_pipeline_stage: "1275697158" }], ["inactive", ""], ["status", ["success", "noop"]], ["crIdOnce", null], ["historyRecord", "1925730618"]]);
  for (const c of [c1, c2]) assert.equal(c.step, "E3-RHIRE");
});

test("[Zeke 12/16] crIdOnceProblems: one CR ID in the history, still held (no second POST)", () => {
  const h = (...values) => values.map((value, i) => ({ value, timestamp: `2026-12-17T0${i}:00:00Z` }));
  assert.deepEqual(P.crIdOnceProblems(h("5429404"), "5429404"), []);
  assert.deepEqual(P.crIdOnceProblems(h("5429404", "5429404"), "5429404"), [], "the same value written again is one value");
  assert.match(P.crIdOnceProblems(h("5429404", "5430001"), "5430001").join(), /changed: 2 values/);
  assert.match(P.crIdOnceProblems(h("5429404"), "").join(), /blank/);
  assert.match(P.crIdOnceProblems(h("5429404"), "5430001").join(), /not the one in its history/);
  assert.deepEqual(P.crIdOnceProblems(h("", "5429404"), "5429404"), [], "a blank before the create is not a value");
});

test("[FIX PASS M5] Active-expecting legs: pre-reads, NOT PROVEN instead of FAIL, chain points", () => {
  // The pre-read flags and checks.
  const flagged = P.RUN_ORDER.flatMap((id) => P.flatEdits(id).filter((e) => e.activePreRead && !e.activePreRead.recordOnly).map((e) => `${id} ${P.targetKey(e)} ${e.row}`));
  assert.deepEqual(flagged, ["E4-ACT NYW.bt1 INA-T3a", "E4-ACT HM.U2-3b-T INA-T3b", "E4-ACT HM.LV-32a INA-T3c", "E7-RULES-c NYW.bcba OBJ-021, BCBA-003, N-03", "E11-TERM HM.PH-NY-B U-28"]);
  assert.deepEqual(P.CHECKS["E7-PRE-N03"].records.map((r) => [r.set, r.record, r.pre.want]), [["NYW", "bcba", true]]);
  assert.deepEqual(P.CHECKS["E11-PRE-TERM"].records.map((r) => [r.handmade, r.pre.want]), [["PH-NY-B", true]]);
  assert.ok(P.CHECKS["E4-PRE-ACT"].records.every((r) => r.pre.want === "record"), "BT/RBTs are created Inactive: CentralReach recorded, HubSpot `inactive` decides");
  for (const id of ["E4-PRE-ACT", "E7-PRE-N03", "E11-PRE-TERM"]) assert.ok(P.CHECKS[id].hubspot.some((h) => h.kind === "inactive" && h.pre));
  // The downgrade (pure).
  assert.equal(P.activeDowngrade({ entry: null, hubspotInactive: "", checkId: "E4-ACT" }), null);
  const entry = P.preReadEntry({ push: "E4-ACT", row: "INA-T3c", source: "HubSpot `inactive`", legChecks: ["E4-ACT"] });
  assert.equal(P.activeDowngrade({ entry, checkId: "E4-ACT" }).always, true);
  assert.equal(P.activeDowngrade({ entry, checkId: "E7-RULES" }).always, false);
  assert.match(P.activeDowngrade({ hubspotInactive: "Inactive", checkId: "E3-W" }).reason, /NOT PROVEN \(set-up changed\)/);
  assert.equal(P.activeVerdict(false, "true", null), "FAIL");
  assert.equal(P.activeVerdict(false, "true", { always: false }), "NOT PROVEN", "Inactive after a set-up change: not a FAIL");
  assert.equal(P.activeVerdict(true, "false", { always: true }), "NOT PROVEN", "the leg's own check proves nothing");
  assert.equal(P.activeVerdict(true, "true", { always: false }), "PASS");
  assert.equal(P.activeVerdict(false, "false", { always: false }), "FAIL");
  assert.ok(P.isInactiveValue(" inactive ") && !P.isInactiveValue("") && !P.isInactiveValue("Active"));
  // Chain points (matrix W-CHAIN-B): CO-W at LB13-COLD, NJ-W at U-17 (E4-U1W), NY-W at E7.1 d; NY-W U1 writes no Cold.
  assert.equal(P.activeAt("COW", "bcba", "E4-META"), true);
  assert.equal(P.activeAt("COW", "bcba", "E4-LB13"), "chain");
  assert.equal(P.activeAt("NJW", "bcba", "E4-U1W"), "chain");
  assert.equal(P.activeAt("NYW", "bcba", "E7-RULES-c"), true, "N-03 is judged: the NY-W Case is not Cold before E7.1 d");
  assert.equal(P.activeAt("NYW", "bcba", "E7-RULES-d"), "chain");
  assert.ok(!P.flatEdits("E4-U1W").some((e) => e.set === "NYW" && e.record === "deal" && e.props && "case_status" in e.props));
});

test("[FIX PASS M5] check-cr-record and create-test-records apply the pre-read (source)", () => {
  const cr = readFileSync(new URL("./check-cr-record.mjs", import.meta.url), "utf8");
  assert.match(cr, /else if \(row\.preRead\) preReadRow\(/);
  assert.match(cr, /P\.activeVerdict\(/);
  assert.match(cr, /P\.activeDowngrade\(\{ entry: preReads\[/);
  const ct = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  const apply = ct.slice(ct.indexOf("const apply = async (e) =>"), ct.indexOf("const wait = async (e) =>"));
  const at = apply.indexOf("e.activePreRead && !e.activePreRead.crOnly && P.isInactiveValue(read.inactive)");
  assert.ok(at > 0 && at < apply.indexOf('hs("PATCH"'), "pre-read before the write (12/15: a crOnly pre-read skips the HubSpot `inactive` downgrade)");
  assert.match(ct, /\.\.\.\(member\.activePreRead \? \["inactive"\] : \[\]\)/);
});

test("[FIX PASS M7] FZ-2 label writes: every ID checked against the read; no empty list; no drop of a label the step does not name; a failed read sends nothing", async () => {
  const C = await import("./create-test-records.mjs");
  assert.deepEqual(C.fz2LabelList([1107649, 1052640], { add: [1052641] }).labels, [1107649, 1052640, 1052641]);
  assert.deepEqual(C.fz2LabelList([1107649, 1052640], { remove: [1052640] }).labels, [1107649]);
  assert.match(C.fz2LabelList(null, { add: [1] }).problems.join(), /not a list: nothing sent/);
  assert.match(C.fz2LabelList([1052640], { remove: [1052640] }).problems.join(), /empty or invalid label list: nothing sent/);
  assert.match(C.fz2LabelList([1107649], { remove: [1052640] }).problems.join(), /does not hold: nothing sent/);
  assert.match(C.fz2LabelList([1107649, 0], { add: [1] }).problems.join(), /not a positive integer: nothing sent/);
  assert.match(C.fz2LabelList([1107649], { add: [-3] }).problems.join(), /not a positive integer/);
  assert.match(C.fz2LabelList([], { add: [] }).problems.join(), /empty/);
  assert.equal(C.readLabels([{ labelId: 1 }, { other: 2 }]), null, "an unreadable item: no read");
  assert.equal(C.readLabels({ nothing: true }), null);
  assert.deepEqual(C.readLabels({ labels: [{ labelId: 7 }, 8] }), [7, 8]);
  for (const id of P.NEVER_TOUCH_CR_IDS) assert.match(C.fz2CrDoorProblems("GET", `/contacts/employee/${id}`).join(), /never touched/, `GET on ${id} refused`);
  assert.match(C.fz2OverlayBody({ ssn: 12345, lastName: "x" }, { lastName: "y" }, "employee").problems.join(), /SSN value src would not send/);
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  const fz = src.slice(src.indexOf("async function fz2({"));
  assert.ok(fz.indexOf("if (!before) {") > 0 && fz.indexOf("if (!before) {") < fz.indexOf('crCall("POST"'), "a failed label read sends nothing");
  assert.match(fz, /cr\.writes > ops\.length \? "FAIL"/);
});

test("[REBIND M8] each pre-read leg has a visible pre-read line, a refusal without a fresh pre-read, and no wildcard reaches the pre-read checks", () => {
  const pre = { "INA-T3a": "E4-PRE-ACT", "INA-T3b": "E4-PRE-ACT", "INA-T3c": "E4-PRE-ACT", "N-03": "E7-PRE-N03", "U-28": "E11-PRE-TERM" };
  for (const id of ["E4-ACT", "E7-RULES-c", "E11-TERM"]) {
    const parts = P.pushParts(id);
    const legPart = parts.findIndex((part) => part.some((e) => e.activePreRead));
    assert.ok(legPart > 0, `${id}: the pre-read leg is not in part 1`);
    const manualBefore = parts[legPart - 1].filter((e) => e.manual).map((e) => e.manual).join(" ");
    for (const e of parts[legPart].filter((x) => x.activePreRead)) {
      assert.ok(pre[e.activePreRead.pre], `${id} ${e.row}: names its pre-read row`);
      assert.match(manualBefore, new RegExp(`e2e-check\\.sh ${pre[e.activePreRead.pre]}`), `${id}: the manual line before the leg names ${pre[e.activePreRead.pre]}`);
    }
  }
  for (const old of ["E4-ACT-PRE", "E7-N03-PRE", "E11-TERM-PRE"]) assert.ok(!P.CHECKS[old], `${old} renamed`);
  for (const w of ["E4-ACT*", "E4-*", "E7-RULES*", "E7-*", "E11-TERM*", "E11-*"]) assert.ok(!P.checkIds(w).some((id) => P.isPreReadCheck(id)), `${w} runs no pre-read check`);
  assert.deepEqual(P.checkIds("E11-PRE-TERM"), ["E11-PRE-TERM"], "a pre-read check runs by its own name");
  // The gate (pure): no entry = refused; an entry older than the last push write = refused; NOT PROVEN = not written.
  const log = { entries: [{ at: "2026-12-14T15:00:00.000Z" }, { at: "2026-12-14T15:10:00.000Z" }] };
  assert.equal(P.lastPushWriteAt(log), "2026-12-14T15:10:00.000Z");
  assert.equal(P.lastPushWriteAt({ entries: [] }), null);
  assert.match(P.preReadGate(undefined, "2026-12-14T15:10:00.000Z", "U-28").refuse, /no CentralReach pre-read logged/);
  assert.match(P.preReadGate({ at: "2026-12-14T15:05:00.000Z", verdict: "PASS" }, "2026-12-14T15:10:00.000Z", "U-28").refuse, /older than the last push write/);
  assert.deepEqual(P.preReadGate({ at: "2026-12-14T15:11:00.000Z", verdict: "PASS" }, "2026-12-14T15:10:00.000Z", "U-28"), {});
  assert.deepEqual(P.preReadGate({ at: "2026-12-14T15:11:00.000Z", verdict: "RECORDED" }, null, "INA-T3b"), {});
  assert.match(P.preReadGate({ at: "2026-12-14T15:11:00.000Z", verdict: "NOT PROVEN" }, "2026-12-14T15:10:00.000Z", "U-28").notProven, /Inactive/);
  // The scripts wire it: create-test-records refuses the part; check-cr-record logs every pre-read.
  const C = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  const K = readFileSync(new URL("./check-cr-record.mjs", import.meta.url), "utf8");
  assert.match(C, /P\.preReadGate\(\(readJson\(P\.PREREAD_LOG_FILE\)/);
  assert.match(C, /line\("FAIL", `M8 /);
  assert.match(K, /logPreRead\(row\.preRead\.row, "PASS"/);
  assert.match(K, /logPreRead\(row\.preRead\.row, "NOT PROVEN"/);
});

test("[REBIND N1] LB13-COLD and the CO-W U1 are judged only on the case_status read back; otherwise NOT RUN", () => {
  const lb = P.CHECKS["E4-LB13"].hubspot.find((h) => h.kind === "caseStatusRead");
  assert.deepEqual([lb.want, lb.row, lb.set], ["Cold", "LB13-COLD", "COW"]);
  const u1 = P.CHECKS["E4-U1W"].hubspot.find((h) => h.kind === "caseStatusRead");
  assert.deepEqual([u1.want, u1.row, u1.set], ["Warm", "R2-11", "COW"]);
  const cow = { set: "COW", record: "deal" };
  assert.equal(P.caseStatusGate(P.CHECKS["E4-LB13"], cow, { case_status: "Cold" }), null);
  const warm = P.caseStatusGate(P.CHECKS["E4-LB13"], cow, { case_status: "Warm" });
  assert.equal(warm.row, "LB13-COLD");
  assert.match(warm.text, /"Warm", not Cold: NOT RUN \(recorded\)/);
  assert.match(P.caseStatusGate(P.CHECKS["E4-LB13"], cow, undefined).text, /not saved/);
  assert.equal(P.caseStatusGate(P.CHECKS["E4-U1W"], { set: "NJW", record: "deal" }, { case_status: "Cold" }), null, "only the CO-W Case is gated");
  assert.equal(P.caseStatusGate(P.CHECKS["E4-U1W"], { set: "COW", record: "bcba" }, {}), null, "employees are never gated");
  assert.match(P.caseStatusGate(P.CHECKS["E4-U1W"], cow, { case_status: "Cold" }).text, /not Warm/);
  // Ruling 4: the CO-W Case is created Warm and its U1 writes Warm explicitly.
  assert.equal(P.createValues("COW").deal.case_status, "Warm");
  const cowU1 = P.flatEdits("E4-U1W").find((e) => e.set === "COW" && e.record === "deal" && e.props?.case_status);
  assert.deepEqual(cowU1.props.case_status, { $caseStatus: "Warm" });
  const K = readFileSync(new URL("./check-cr-record.mjs", import.meta.url), "utf8");
  assert.match(K, /const csGate = P\.caseStatusGate\(check, r, held/);
  assert.match(K, /report\("NOT RUN", csGate\.row/);
});

test("[REBIND SHOULD-FIX 7 / 10, N2] scripted inactive reads, the same-day trigger rule, timed loop reads", () => {
  const inactiveOf = (id) => P.CHECKS[id].hubspot.find((h) => h.kind === "inactive" && !h.pre);
  assert.equal(inactiveOf("E7-SDI-INSPRE").want, "Inactive");
  assert.equal(inactiveOf("E13-SIG-INA").want, "Inactive");
  assert.equal(inactiveOf("E11-R89").want, "");
  assert.equal(inactiveOf("E7-SDI-2").want, "Inactive");
  assert.ok(inactiveOf("E7-SDI-2").only.every((k) => /-(BCBA|BT)$/.test(k)), "SDI-C0 link 3: employees only");
  for (const id of ["E7-SDI-INSPRE", "E13-SIG-INA", "E7-SDI-2"]) assert.ok(P.CHECKS[id].hubspot.some((h) => h.kind === "historyRecord" && h.properties.includes("inactive")), `${id} history`);
  assert.match(P.flatEdits("E7-SDI").filter((e) => e.manual).map((e) => e.manual).join(" "), /--e2e-status E7-SDI-INSPRE/);
  assert.match(P.flatEdits("E13-SIG").filter((e) => e.manual).map((e) => e.manual).join(" "), /--e2e-status E13-SIG-INA/);
  const C = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.match(C, /\[\.\.\.HISTORY_PROPERTIES, "inactive"\]/, "the employee `inactive` history is printed");
  // SHOULD-FIX 10: the trigger writes on the record's own creation day (US/Eastern).
  const created = "2026-12-14T14:00:00.000Z";
  assert.equal(P.triggerSameDayProblem({ home_apt: "x" }, created, Date.parse("2026-12-16T14:00:00Z")), null);
  assert.equal(P.triggerSameDayProblem({ send_to_onboarding: "true" }, created, Date.parse("2026-12-15T04:00:00Z")), null, "still 12/14 in New York");
  assert.match(P.triggerSameDayProblem({ send_to_onboarding: "true" }, created, Date.parse("2026-12-15T06:00:00Z")), /created on 2026-12-14 .* not today 2026-12-15/);
  assert.match(P.triggerSameDayProblem({ send_to_credentialing: "Yes" }, "", Date.now()), /not readable/);
  assert.match(C, /P\.triggerSameDayProblem\(member\.props/);
  // N2: early reads are kept, never judged.
  const at = (min) => new Date(Date.UTC(2026, 11, 14, 15, 0) + min * 60000).toISOString();
  assert.equal(P.loopReadsVerdict([{ at: at(0), value: "1" }, { at: at(1), value: "2" }, { at: at(2), value: "2" }]), null, "three quick reads: no verdict");
  assert.equal(P.loopReadsDue([{ at: at(0), value: "1" }, { at: at(1), value: "2" }]), at(15));
  assert.equal(P.loopReadsDue([{ at: at(0), value: "1" }, { at: at(16), value: "2" }]), at(30));
  assert.equal(P.loopReadsVerdict([{ at: at(0), value: "1" }, { at: at(2), value: "9" }, { at: at(16), value: "2" }, { at: at(31), value: "2" }]), true);
});

test("[FINAL M9] W-CHAIN-T: set BT/RBTs linked to a Case written Cold are recorded, with a visible, enforced pre-read before each leg on them", () => {
  // Chain points: NY-W BT/RBT 1 and 2 at E7-RULES-d (LV-40), COW-T2 at E4-LB13 (LB13-COLD).
  assert.equal(P.activeAt("NYW", "bt1", "E7-RULES-d"), "chain");
  assert.equal(P.activeAt("NYW", "bt2", "E7-RULES-d"), "chain");
  assert.equal(P.activeAt("COW", "bt2", "E4-LB13"), "chain");
  assert.equal(P.activeAt("NYW", "bt1", "E4-ACT"), true, "INA-T3a is judged before the Cold write");
  assert.equal(P.activeAt("COW", "bt2", "E4-META"), true, "INA-T0 is judged before LB13-COLD");
  const row = (s, r, step) => Object.entries(P.expected(s, r, step, { ids: {} })).find(([k]) => / isActive \(/.test(k))?.[1][0];
  for (const [s, r, step] of [["COW", "bt2", "E4-U1W"], ["COW", "bt2", "E11-ERR-A"], ["COW", "bt2", "E11-RESTORE-A"], ["NYW", "bt1", "E11-ERR-A"],
    ["NYW", "bt1", "E11-RESTORE-A"], ["NYW", "bt2", "E11-ERR-A"], ["NYW", "bt1", "E12-LINKED"], ["NYW", "bt2", "E12-LINKED"]]) {
    assert.equal(row(s, r, step).type, "skip", `${s}/${r} at ${step}: recorded, not judged`);
    assert.match(row(s, r, step).reason, /^W-CHAIN-T/);
  }
  assert.match(row("NYW", "bcba", "E11-ERR-A").reason, /^W-CHAIN-B/, "the BCBA text is unchanged");
  // Each leg on them: one recordOnly pre-read flag, a visible manual line naming its check in the part before, the check exists.
  for (const [pushId, x] of Object.entries(P.W_CHAIN_T_PRE)) {
    const parts = P.pushParts(pushId);
    const legPart = parts.findIndex((part) => part.some((e) => e.activePreRead?.recordOnly));
    assert.ok(legPart > 0, `${pushId}: the flagged leg is not in part 1`);
    const flagged = parts[legPart].filter((e) => e.activePreRead?.recordOnly);
    assert.equal(flagged.length, 1, pushId);
    // 12/16 (T2): E11-FORCED-LV18's flagged leg is BT-088 on the chain BT/RBT's own workflow-made Contact (CentralReach read decides).
    assert.ok([`${x.set}.${x.record}`, `${x.set}.${x.record}Contact`].includes(P.targetKey(flagged[0])), pushId);
    assert.equal(flagged[0].activePreRead.pre, P.wChainTRow(pushId));
    assert.match(parts[legPart - 1].filter((e) => e.manual).map((e) => e.manual).join(" "), new RegExp(`e2e-check\\.sh ${x.check}`), pushId);
    const c = P.CHECKS[x.check];
    assert.deepEqual(c.records.map((r) => [r.set, r.record, r.pre.want, r.pre.row]), [[x.set, x.record, "chain", P.wChainTRow(pushId)]]);
    assert.ok(c.hubspot.some((h) => h.kind === "inactive" && h.pre && h.recordOnly));
    for (const legCheck of x.legChecks) assert.ok(P.CHECKS[legCheck], `${legCheck} exists`);
    assert.ok(P.isPreReadCheck(x.check));
    assert.deepEqual(P.validatePush(pushId), [], pushId);
  }
  for (const w of ["E4-*", "E11-*", "E12-*", "E4-U1W*", "E11-ERR*", "E12-LINKED*"]) assert.ok(!P.checkIds(w).some((id) => P.isPreReadCheck(id)), w);
  // Inactive found: NOT PROVEN for the leg's isActive rows, never a FAIL, and the leg still runs (recordOnly).
  const entry = P.preReadEntry({ push: "E11-PRE-ERRA", row: P.wChainTRow("E11-ERR-A"), source: "CentralReach isActive", legChecks: ["E11-ERR-A"] });
  assert.equal(P.activeVerdict(false, "true", P.activeDowngrade({ entry, checkId: "E11-ERR-A" })), "NOT PROVEN");
  const C = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  const K = readFileSync(new URL("./check-cr-record.mjs", import.meta.url), "utf8");
  assert.match(C, /if \(gate\.notProven && !e\.activePreRead\.recordOnly\)/);
  assert.match(C, /if \(!e\.activePreRead\.recordOnly\) return \{ wrote: false \}/);
  assert.match(K, /row\.preRead\.want === "chain"/);
});

test("[RR-1] BCBA checklist tick / untick legs removed; U-25 is only the blank-workday_id leg", () => {
  const all = P.RUN_ORDER.flatMap((id) => P.flatEdits(id).filter((e) => !e.manual).map((e) => ({ id, e })));
  assert.deepEqual(all.filter(({ e }) => Object.keys(e.props ?? {}).some((k) => Object.values(P.CHECKLIST).includes(k))).map(({ id, e }) => `${id} ${e.row}`), [], "no checklist write anywhere");
  assert.ok(!P.PUSHES["E5-UNTICK"] && !P.CHECKS["E5-UNTICK"]);
  assert.ok(!all.some(({ e }) => e.row === "WD-1"));
  const u25 = P.flatEdits("E11-ERR-B").find((e) => e.row === "U-25");
  assert.deepEqual(u25.props, { workday_id: "" });
  assert.deepEqual(Object.keys(P.flatEdits("E11-RESTORE-B").find((e) => e.row === "restore U-25").props), ["workday_id"]);
  assert.ok(P.flatEdits("E4-WD").some((e) => e.row === "NY-WD" && e.props.workday_id), "the NY-WD workday_id leg (no tick) stays");
});

test("[Zeke 2026-12-16] run cutoff 18:32Z: older records are outside the run; every run email carries the 1216 tag", () => {
  assert.equal(P.beforeRunCutoff("2026-11-25T23:32:14.184Z"), true);
  assert.equal(P.beforeRunCutoff("2026-12-16T18:32:00Z"), false);
  assert.equal(P.beforeRunCutoff(undefined), false, "an unreadable create time is not ignored");
  for (const s of P.SET_IDS) {
    const v = P.createValues(s);
    for (const e of [v.guardianContact.email, v.bcba.email, v.bcba.ucaba_email_address, v.bt1.email, v.bt2.email].filter(Boolean)) {
      assert.match(e, /_1216@optidge\.com$/, `${s}: ${e}`);
    }
  }
  for (const k of Object.keys(P.HANDMADE)) {
    const e = P.handmadeProps(k).email;
    if (e && /@/.test(e)) assert.match(e, /_1216@optidge\.com$/, `${k}: ${e}`);
  }
});

// ---- 12/16 field-format fixes (format only) ----

test("[12/16 format] PH-NY-B UCA legs 5 and 6 carry the run tag, still mixed case with spaces", () => {
  for (const v of [P.PH_UCA_LEG5, P.PH_UCA_LEG6]) assert.match(v.trim().toLowerCase(), /_1216@optidge\.com$/);
  assert.notEqual(P.PH_UCA_LEG5, P.PH_UCA_LEG5.trim(), "spaces kept");
});

test("[12/16 format] every BCBA / BT/RBT stage edit is sent with the object's only pipeline; a Case stage edit is not", () => {
  assert.deepEqual({ ...P.OBJECT_PIPELINE }, { deal: "default", bcba: "855656544", bt: "822050166" });
  assert.deepEqual(P.withPipeline("bcba", { hs_pipeline_stage: "1275697162", x: "1" }), { hs_pipeline_stage: "1275697162", x: "1", hs_pipeline: "855656544" });
  assert.deepEqual(P.withPipeline("bt", { hs_pipeline_stage: { $stage: "btPaused" } }).hs_pipeline, "822050166");
  assert.deepEqual(P.withPipeline("bt", { hs_pipeline_stage: "" }), { hs_pipeline_stage: "" }, "a cleared stage sends no pipeline");
  assert.deepEqual(P.withPipeline("deal", { dealstage: "1342613895" }), { dealstage: "1342613895" });
  assert.deepEqual(P.withPipeline("bcba", { medicaid_id__ny: "x" }), { medicaid_id__ny: "x" });
  let stageEdits = 0;
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id)) {
    const object = P.objectOfEdit(e);
    if (!["bcba", "bt"].includes(object) || !(P.STAGE_PROPERTY[object] in (e.props ?? {}))) continue;
    stageEdits += 1;
    assert.equal(P.withPipeline(object, e.props).hs_pipeline, P.OBJECT_PIPELINE[object], `${id} ${e.row}`);
  }
  assert.ok(stageEdits >= 10, `employee stage edits found: ${stageEdits}`);
});

test("[12/16 format] required-property guard: a blank schema-required name STOPs the create, with no exception", async () => {
  const { requiredPropertyProblems, stageProblem } = await import("./create-test-records.mjs");
  const required = ["last_name", "first_name"];
  const body = (props) => ({ set: Object.fromEntries(Object.entries(props).filter(([, v]) => String(v ?? "").trim())) });
  assert.deepEqual(requiredPropertyProblems(required, body({ first_name: "Zeke", last_name: "S" })), []);
  assert.match(requiredPropertyProblems(required, body({ first_name: "Zeke" }))[0], /^last_name: required by the schema/);
  assert.match(requiredPropertyProblems(required, body({ last_name: "S" }), { label: "DOB-B" })[0], /^first_name: required by the schema .* in DOB-B/);
  // Every BCBA / BT/RBT create body (sets and hand-made) carries both names.
  for (const key of Object.keys(P.HANDMADE).filter((k) => ["bcba", "bt"].includes(P.HANDMADE[k].object) && !P.HANDMADE[k].copiesFrom)) {
    assert.deepEqual(requiredPropertyProblems(required, body(P.handmadeProps(key))), [], key);
  }
  for (const s of P.SET_IDS) for (const r of ["bcba", "bcba2", "bt1", "bt2"]) assert.deepEqual(requiredPropertyProblems(required, body(P.createValues(s)[r])), [], `${s} ${r}`);
  const pipes = [{ id: "855656544", stages: [{ id: "1275697162" }] }];
  assert.equal(stageProblem("bcba", { hs_pipeline_stage: "1275697162", hs_pipeline: "855656544" }, pipes), null);
  assert.match(stageProblem("bcba", { hs_pipeline_stage: "999" }, pipes), /not a stage of pipeline 855656544/);
  assert.match(stageProblem("bcba", { hs_pipeline_stage: "1275697162" }, [...pipes, { id: "2", stages: [] }]), /not only 855656544/);
});

test("[Zeke 12/16 required fields] no leg creates a record with a required field blank or clears one; each dropped leg is printed NOT RUN", () => {
  const REQ = P.HUBSPOT_FORM_REQUIRED;
  assert.deepEqual(REQ.bcba, ["first_name", "last_name", "email", "home_state", "location", "phone_number", "referral_source"]);
  assert.deepEqual(REQ.bt, ["first_name", "last_name", "email", "phone_number_entry_form", "bt_rbt_type", "referral_source", "location"]);
  // No push writes a blank to a required field (sets, hand-made records, every push and restore).
  const cleared = [];
  for (const id of P.RUN_ORDER) for (const e of P.flatEdits(id)) {
    if (!e.props) continue;
    const object = e.set ? P.objectOfRecord(e.record) : P.HANDMADE[e.handmade]?.object;
    for (const [k, v] of Object.entries(e.props)) if ((REQ[object] ?? []).includes(k) && v === "") cleared.push(`${id} ${e.row} ${k}`);
  }
  assert.deepEqual(cleared, []);
  // No hand-made create plans a blank name, email, Case first / last name, Case name or stage.
  for (const [k, h] of Object.entries(P.HANDMADE)) {
    if (h.copiesFrom) continue;
    const props = P.handmadeProps(k);
    const named = h.object === "deal" ? ["dealname", "phi_first_name__cloned_", "phi_last_name"] : ["first_name", "last_name", "email"];
    for (const n of named) assert.ok(String(props[n] ?? "").trim(), `${k} ${n}`);
    assert.equal(h.clearByUpdate, undefined, k);
  }
  for (const s of P.SET_IDS) {
    const v = P.createValues(s);
    for (const n of ["dealname", "phi_first_name__cloned_", "phi_last_name"]) assert.ok(String(v.deal[n] ?? "").trim(), `${s} deal ${n}`);
  }
  for (const k of ["X02-1", "X04-3a", "X04-3b", "NJ-5", "Q8-4b", "X03-1a", "X03-1b"]) assert.equal(P.HANDMADE[k], undefined, k);
  // Zeke 12/16 ("Yes, fill them"): every form-required field is filled at create (sets, BCBA 2, hand-made), each
  // hand-made Case has a Guardian, and the referral value is a real option with no "Other" text.
  const filled = (v) => String(v ?? "").trim() !== "";
  for (const s of P.SET_IDS) {
    const v = P.createValues(s);
    for (const [rec, object] of [["bcba", "bcba"], ["bcba2", "bcba"], ["bt1", "bt"], ["bt2", "bt"]]) {
      for (const n of REQ[object]) assert.ok(filled(v[rec][n]), `${s} ${rec} ${n}`);
      assert.equal(v[rec].referral_source, "LinkedIn", `${s} ${rec}`);
    }
    assert.equal(v.bcba.home_state, P.setById(s).state);
    assert.match(v.bcba2.phone_number, P.HUBSPOT_PHONE_FORMAT);
    assert.match(v.bcba2.email, /_1216@optidge\.com$/);
  }
  for (const [k, h] of Object.entries(P.HANDMADE)) {
    if (h.object === "deal") assert.ok(h.guardian?.firstname && h.guardian?.lastname, `${k}: a Guardian first`);
    else for (const n of REQ[h.object]) assert.ok(filled(P.handmadeProps(k)[n]), `${k} ${n}`);
    if (h.guardian) assert.ok(!("other___hear_about_us_" in h.guardian) && !("how_did_you_hear_about_us_" in h.guardian), `${k}: workflow 1954352225 copies nothing`);
  }
  // Each dropped leg is NOT RUN with Zeke's note, on the check that read it.
  assert.equal(P.REQUIRED_NOT_RUN_REASON, "Required in HubSpot; CentralReach never receives a blank (Zeke 12/16)");
  const printed = Object.values(P.CHECKS).flatMap((c) => (c.notRun ?? []).filter((n) => n.text.startsWith(P.REQUIRED_NOT_RUN_REASON)).map((n) => n.row));
  assert.deepEqual(printed.sort(), P.REQUIRED_BLANK_DROPPED.map((d) => d.leg).sort());
  for (const d of P.REQUIRED_BLANK_DROPPED) assert.ok(P.CHECKS[d.check], `${d.leg}: check ${d.check}`);
  // The other legs of each touched push stay.
  assert.ok(P.flatEdits("E11-ERR-A").some((e) => e.row === "B9 paired good edit"));
  assert.ok(P.flatEdits("E11-ERR-B").some((e) => e.row === "U-25") && P.flatEdits("E11-RESTORE-B").some((e) => e.row === "restore U-25"));
  assert.ok(P.flatEdits("E12-LINKED").some((e) => e.row === "X06-1") && P.flatEdits("E12-LINKED").some((e) => e.row === "TL3 (U1d)"));
  assert.ok(P.flatEdits("E13-BLANK-SRC").some((e) => e.row === "restore LV-31"));
  assert.ok(P.flatEdits("E8-SETUP").some((e) => e.row === "U-15"));
  assert.ok(!P.CHECKS["E13-SRC-BLANK"].records.some((r) => r.handmade === "U2-3b-T"));
});

test("[12/16 FZ-1 = a] E7-OWNER: an HTTP 400 on a deactivated-owner leg is logged refused (not pending, no value to restore); other errors still throw", async () => {
  const { createIntentLog, writeWithIntent, isHttp400 } = await import("./create-test-records.mjs");
  const legs = P.flatEdits("E7-OWNER").filter((e) => e.refusalUnitOnly);
  assert.deepEqual(legs.map((e) => `${e.record} ${e.refusalUnitOnly}`), ["bcba BF-21 R2 NY (FZ-1 = a)", "deal CF-12 R2 NY (FZ-1 = a)"]);
  assert.equal(P.flatEdits("E7-OWNER").find((e) => e.row === "B11 deactivated owner (test owner back)").optionalBefore, true);
  const entry = { push: "E7-OWNER", part: 2, edits: [] };
  const saved = [];
  const log = createIntentLog(entry, (x) => saved.push(JSON.parse(JSON.stringify(x))));
  const r = await writeWithIntent(log, { idx: "0", row: "B11", target: "NYW.bcba", before: { hubspot_owner_id: "167266469" } },
    async () => { throw new Error("PATCH /crm/v3/objects/2-72890322/1 -> HTTP 400: owner"); }, { refusalUnitOnly: "BF-21 R2 NY" });
  assert.ok(r.refused);
  assert.equal(entry.edits[0].status, "refused");
  const onDisk = { entries: [saved.at(-1)] };
  assert.deepEqual(P.pendingIntents("E7-OWNER", onDisk), []);
  assert.equal(P.pushLogContext(onDisk).before["E7-OWNER|NYW.bcba.hubspot_owner_id"], undefined);
  await assert.rejects(writeWithIntent(log, { idx: "1" }, async () => { throw new Error("PATCH x -> HTTP 500: down"); }, { refusalUnitOnly: "CF-12" }));
  await assert.rejects(writeWithIntent(log, { idx: "2" }, async () => { throw new Error("PATCH x -> HTTP 400: bad"); }));
  assert.equal(isHttp400(new Error("GET y -> HTTP 4000")), false);
});

test("[12/16 H0 stop] HubSpot property validation rules: each rule type, and the hand-made BCBA names pass CAPITALIZATION", async () => {
  const { validationRuleProblems } = await import("./create-test-records.mjs");
  const cap = [{ ruleType: "FORMAT", ruleArguments: ["CAPITALIZATION"] }];
  assert.deepEqual(validationRuleProblems("bcba_name", "Zeke Swanson Bcba Azure Test Round One 1216", cap), []);
  assert.match(validationRuleProblems("bcba_name", "Zeke Swanson Bcba Azure Test Round One Hand Made PHNY 1216", cap).join(), /FORMAT CAPITALIZATION/);
  assert.match(validationRuleProblems("bcba_name", "zeke Swanson", cap).join(), /CAPITALIZATION/);
  const email = [{ ruleType: "EMAIL", ruleArguments: [] }];
  assert.deepEqual(validationRuleProblems("ucaba_email_address", "zeke+x_1216@optidge.com", email), []);
  assert.match(validationRuleProblems("ucaba_email_address", "azure-test-not-an-email", email).join(), /rule EMAIL/);
  assert.deepEqual(validationRuleProblems("ucaba_email_address", "", email), [], "a clear is not checked");
  assert.deepEqual(validationRuleProblems("ucaba_email_address", undefined, email), [], "a held value is not checked");
  const phone = [{ ruleType: "PHONE_NUMBER_WITH_EXPLICIT_COUNTRY_CODE", ruleArguments: ["us"] }];
  assert.deepEqual(validationRuleProblems("phone_number", "+12125550101 ext 12", phone), []);
  assert.match(validationRuleProblems("phone_number", "(212) 555-0101", phone).join(), /PHONE_NUMBER/);
  const range = [{ ruleType: "MIN_NUMBER", ruleArguments: ["999"] }, { ruleType: "MAX_NUMBER", ruleArguments: ["2300"] }];
  assert.deepEqual(validationRuleProblems("year_of_certification", "2015", range), []);
  assert.equal(validationRuleProblems("year_of_certification", "99", range).length, 1);
  assert.match(validationRuleProblems("link_sam", "not a url", [{ ruleType: "URL", ruleArguments: [] }]).join(), /rule URL/);
  assert.match(validationRuleProblems("x", "abc", [{ ruleType: "MAX_LENGTH", ruleArguments: ["2"] }]).join(), /at most 2/);
  assert.match(validationRuleProblems("x", "abc", [{ ruleType: "SOMETHING_NEW", ruleArguments: [] }]).join(), /not known to this script/);
  // Every hand-made BCBA display name passes the rule, and they stay unique (case-insensitive).
  const names = Object.keys(P.HANDMADE).filter((k) => P.HANDMADE[k].object === "bcba").map((k) => P.handmadeProps(k).bcba_name);
  for (const n of names) assert.deepEqual(validationRuleProblems("bcba_name", n, cap), [], n);
  assert.equal(new Set(names.map((n) => n.toLowerCase())).size, names.length);
});

test("[12/16 W1 BL6 diagnosis] a WORKFLOW_OWNED property is judged by timing, not by the shared private app source", async () => {
  const { bl6WriteProblem } = await import("./create-test-records.mjs");
  const app = { sourceType: "INTEGRATION", sourceId: "61797839" };
  const created = "2026-12-16T20:56:15.730Z";
  const wf = [{ value: "Carelon-NY;Cigna-NY;MCD FFS-NY", timestamp: "2026-12-16T20:56:20.288Z", ...app }];
  const body = { property: "ny_insurance_labels", createdAt: created, createBody: ["first_name", "credentialed_insurances__ny"], scriptEdits: [] };
  // W1: the payor workflow write 4.6 s after the create, same app as the script: PASS (was a false FAIL).
  assert.equal(bl6WriteProblem(wf, body, true), null);
  assert.match(bl6WriteProblem(wf, body, false), /differs from the plan/);
  assert.match(bl6WriteProblem([{ ...wf[0], timestamp: created }], body, true), /not after the record's create/);
  assert.match(bl6WriteProblem(wf, { ...body, createBody: ["ny_insurance_labels"] }, true), /create \/ decoy body/);
  assert.match(P.workflowWriteProblem("ny_insurance_labels", [{ ...wf[0], sourceType: "CRM_UI" }], body), /hand edit/);
  // W7 E4-U1W: COW labels unchanged since W1, the script never wrote them: PASS; NYW re-set after the U1 push: PASS.
  const u1 = [{ push: "E4-U1W", time: "2026-12-16T23:00:00.000Z", props: ["enrollment_status__ny_cigna"] }];
  assert.equal(P.workflowWriteProblem("ny_insurance_labels", wf, { ...body, scriptEdits: u1 }), null);
  // W8 E4-CREDADD: the script wrote the labels (E4-CREDRM); the payor flow must write after the CREDADD push.
  const w8 = [{ push: "E4-CREDRM", time: "2026-12-17T00:00:00.000Z", props: ["ny_insurance_labels"] },
    { push: "E4-CREDADD", time: "2026-12-17T00:10:00.000Z", props: ["enrollment_status__ny_aetna"] }];
  const after = [{ value: "Aetna-NY", timestamp: "2026-12-17T00:10:04.000Z", ...app }];
  const scriptOnly = [{ value: "", timestamp: "2026-12-17T00:00:01.000Z", ...app }];
  assert.equal(P.workflowWriteProblem("ny_insurance_labels", after, { ...body, scriptEdits: w8 }), null);
  assert.match(P.workflowWriteProblem("ny_insurance_labels", scriptOnly, { ...body, scriptEdits: w8 }), /before the script's last push/);
  assert.match(P.workflowWriteProblem("ny_insurance_labels", after, { ...body, scriptEdits: [{ ...w8[1], props: ["ny_insurance_labels"] }] }), /in the script's last push/);
  // preconditionProblems: with `writes` the own-source test is replaced (LV-31-T active_cases_count by a same-app workflow).
  const pre = { property: "active_cases_count", want: "set" };
  const hist = [{ value: "1", timestamp: "2026-12-16T21:00:00.000Z", ...app }];
  assert.match(P.preconditionProblems(pre, "1", hist, "INTEGRATION 61797839").join(), /this script's own source/);
  assert.deepEqual(P.preconditionProblems(pre, "1", hist, "INTEGRATION 61797839", P.GATE, { createdAt: created, createBody: [], scriptEdits: [] }), []);
  assert.match(P.preconditionProblems(pre, "1", hist, "INTEGRATION 61797839", P.GATE, { createdAt: "2026-12-16T22:00:00.000Z" }).join(), /not after the record's create/);
});

test("[12/16 W1 BL6 diagnosis] scriptWritesOf: create time, create / decoy body and this record's push-log edits", async () => {
  const { scriptWritesOf } = await import("./create-test-records.mjs");
  const history = { first_name: [{ timestamp: "2026-12-16T20:56:15.730Z" }], ny_insurance_labels: [{ timestamp: "2026-12-16T20:56:20.288Z" }] };
  const w = scriptWritesOf({ set: "NYW", record: "bcba", id: "no-such-id" }, history, "ny_insurance_labels");
  assert.equal(w.createdAt, "2026-12-16T20:56:15.730Z");
  assert.ok(w.createBody.includes("first_name") && w.createBody.includes("credentialed_insurances__ny"));
  assert.ok(!w.createBody.includes("ny_insurance_labels"));
  assert.deepEqual(w.scriptEdits, []);
  assert.equal(P.workflowWriteProblem("ny_insurance_labels", history.ny_insurance_labels, w), null);
});

// 12/16 (resume a cut-off part): E3-ENTER-HM part 1 was stopped after the Q8-4b-T write (edits 0 to 5 done in the push log).
const CUT_OFF_LOG = { entries: [{ push: "E3-ENTER-HM", part: 1, at: "2026-12-16T22:08:12.514Z", edits: ["0", "1", "2", "3", "4", "5"].map((idx, i) => ({
  idx, row: "r", target: "t", entry: true, status: "done", time: `2026-12-16T22:${String(8 + 5 * i).padStart(2, "0")}:12.515Z`, doneAt: `2026-12-16T22:${String(8 + 5 * i).padStart(2, "0")}:13.000Z` })) }] };

test("[resume][12/16] --only-steps / --settle-only pick steps of one part by key; the done writes are never written again", () => {
  const keys = (r) => r.edits.map((e) => `${P.stepKey(e)}${e.settleOnly ? " (settle only)" : ""}`);
  const plain = P.editsToWrite("E3-ENTER-HM", 1, { log: CUT_OFF_LOG });
  assert.deepEqual(keys(plain), ["DOB-B", "DOB-T"], "a plain re-run writes only the two steps not in the log");
  assert.deepEqual(plain.problems, []);
  const resume = P.editsToWrite("E3-ENTER-HM", 1, { log: CUT_OFF_LOG, settleOnly: "Q8-4b-T", onlySteps: "DOB-B,DOB-T" });
  assert.deepEqual(resume.problems, []);
  assert.deepEqual(keys(resume), ["Q8-4b-T (settle only)", "DOB-B", "DOB-T"], "part order: the settle read before the next write");
  assert.deepEqual(resume.edits[0].settleOnly, { time: "2026-12-16T22:33:12.515Z", doneAt: "2026-12-16T22:33:13.000Z", part: 1 });
  assert.ok(P.isStageUpdateEdit(resume.edits[0]));
  const one = P.editsToWrite("E3-ENTER-HM", 1, { log: CUT_OFF_LOG, onlySteps: "DOB-T" });
  assert.deepEqual(keys(one), ["DOB-T"]);
  assert.deepEqual(one.skipped.map(P.stepKey), ["DOB-B"]);
  const refused = (opts) => P.editsToWrite("E3-ENTER-HM", 1, { log: CUT_OFF_LOG, ...opts }).problems.join(" | ");
  assert.match(refused({ onlySteps: "DOB-B,NOPE" }), /step NOPE is not in E3-ENTER-HM part 1/);
  assert.match(refused({ onlySteps: "PH-NY-B" }), /not in E3-ENTER-HM part 1/, "a step of another part");
  assert.match(refused({ onlySteps: "Q8-4b-T" }), /already in the push log .*use --settle-only Q8-4b-T/);
  assert.match(refused({ settleOnly: "DOB-B" }), /no "done" write of E3-ENTER-HM edit 6/);
  assert.match(refused({ settleOnly: "DOB-B", onlySteps: "DOB-B" }), /in both --only-steps and --settle-only/);
  const pending = { entries: [{ ...CUT_OFF_LOG.entries[0], edits: CUT_OFF_LOG.entries[0].edits.map((e) => (e.idx === "5" ? { ...e, status: "intent" } : e)) }] };
  assert.match(P.editsToWrite("E3-ENTER-HM", 1, { log: pending, settleOnly: "Q8-4b-T" }).problems.join(), /\(intent\): settle-only needs an applied write/);
  assert.deepEqual(P.parseStepList(" DOB-B, DOB-T ,DOB-B"), ["DOB-B", "DOB-T"]);
  assert.equal(P.parseStepList(undefined), null);
});

// 12/17: E3-ENTER-HM part 2 as logged before the 00:22Z resume: the 8 CLEAR edits (9 to 16, not Entered) and the
// 5 Send-to-Onboarding Entered edits (17 to 21) all "done".
const PART2_TARGETS = ["CO-30", "X01-4", "X01-4b", "X01-4c", "X01-4d", "Q8-4b-T", "DOB-B", "DOB-T", "PH-NY-B", "PH-CO-B", "EM-BAD-B", "DOB-U-B", "R20-T"];
const part2Log = (n) => ({ entries: [{ push: "E3-ENTER-HM", part: 2, at: "2026-12-16T23:16:32.753Z", edits: PART2_TARGETS.slice(0, n).map((k, i) => ({
  idx: String(9 + i), row: "r", target: `HM.${k}`, entry: i >= 8, status: "done", time: `2026-12-17T00:${String(i).padStart(2, "0")}:00.000Z`, doneAt: `2026-12-17T00:${String(i).padStart(2, "0")}:01.000Z` })) }] });

test("[resume][12/17] a done CLEAR (not Entered) is never written again; --settle-only alone runs only the settle-only steps", async () => {
  const keys = (r) => r.edits.map((e) => `${P.stepKey(e)}${e.settleOnly ? " (settle only)" : ""}`);
  // (b) a plain re-run of part 2 after the whole part is done writes nothing (before: the 8 clears were written again).
  const full = P.editsToWrite("E3-ENTER-HM", 2, { log: part2Log(13) });
  assert.deepEqual(full.edits, []);
  assert.deepEqual(full.alreadyEntered.map(P.stepKey), PART2_TARGETS);
  // (b) only the clears done: a plain re-run writes the five Entered steps only.
  const clears = P.editsToWrite("E3-ENTER-HM", 2, { log: part2Log(8) });
  assert.deepEqual(keys(clears), ["PH-NY-B", "PH-CO-B", "EM-BAD-B", "DOB-U-B", "R20-T"]);
  // (b) the done entry must name the same edit AND the same target: a log for another target does not skip the edit.
  const other = { entries: [{ ...part2Log(1).entries[0], edits: [{ ...part2Log(1).entries[0].edits[0], target: "HM.X01-4" }] }] };
  assert.equal(P.editsToWrite("E3-ENTER-HM", 2, { log: other }).edits[0].idx, "9");
  // (b) an intent (not done) clear is not skipped by this rule (pushPartPlan refuses the part on a PENDING INTENT instead).
  const intent = { entries: [{ ...part2Log(1).entries[0], edits: [{ ...part2Log(1).entries[0].edits[0], status: "intent" }] }] };
  assert.equal(P.editsToWrite("E3-ENTER-HM", 2, { log: intent }).edits[0].idx, "9");
  // (b) --only-steps on a done clear is refused, pointing at --settle-only.
  assert.match(P.editsToWrite("E3-ENTER-HM", 2, { log: part2Log(8), onlySteps: "CO-30" }).problems.join(), /--only-steps CO-30: its write is already in the push log .*use --settle-only CO-30/);
  // (a) --settle-only without --only-steps: only the settle-only step, every other not-done step is skipped (not written).
  const settleR20 = P.editsToWrite("E3-ENTER-HM", 2, { log: part2Log(13), settleOnly: "R20-T" });
  assert.deepEqual(settleR20.problems, []);
  assert.deepEqual(keys(settleR20), ["R20-T (settle only)"]);
  const settleDobT = P.editsToWrite("E3-ENTER-HM", 2, { log: part2Log(8), settleOnly: "DOB-T" });
  assert.deepEqual(keys(settleDobT), ["DOB-T (settle only)"]);
  assert.deepEqual(settleDobT.skipped.map(P.stepKey), ["PH-NY-B", "PH-CO-B", "EM-BAD-B", "DOB-U-B", "R20-T"]);
  // With --only-steps the named steps are still written next to the settle-only one (unchanged).
  assert.deepEqual(keys(P.editsToWrite("E3-ENTER-HM", 2, { log: part2Log(8), settleOnly: "DOB-T", onlySteps: "PH-NY-B" })), ["DOB-T (settle only)", "PH-NY-B"]);
  // The part plan: 13 ALREADY DONE lines, then only [1] SETTLE ONLY R20-T and [2] MANUAL.
  const { pushPartPlan } = await import("./create-test-records.mjs");
  const plan = pushPartPlan("E3-ENTER-HM", 2, { allowed: new Set(), log: part2Log(13), su9: null, settleOnly: "R20-T" });
  assert.equal(plan.lines.filter((l) => /ALREADY DONE/.test(l)).length, 13);
  assert.ok(plan.lines.some((l) => /ALREADY DONE row .* HM CO-30: written \(done\) by an earlier run/.test(l)));
  const numbered = plan.lines.filter((l) => /^ {2}\[\d+\] /.test(l));
  assert.equal(numbered.length, 2);
  assert.match(numbered[0], /\[1\] SETTLE ONLY row R20-T R20-T .*NOT written again/);
  assert.match(numbered[1], /\[2\] MANUAL: /);
  const planDobT = pushPartPlan("E3-ENTER-HM", 2, { allowed: new Set(), log: part2Log(8), su9: null, settleOnly: "DOB-T" });
  assert.equal(planDobT.lines.filter((l) => /NOT IN --settle-only \(no --only-steps: only the settle-only steps run\) row/.test(l)).length, 5);
  assert.equal(planDobT.lines.filter((l) => /^ {2}\[\d+\] /.test(l)).length, 2, "the settle-only step and the MANUAL line only");
});

test("[resume][12/16] the applied time of a settle-only step comes from the HubSpot property history", () => {
  const props = { send_to_onboarding: "true", send_to_credentialing: "Yes" };
  const current = { send_to_onboarding: "true", send_to_credentialing: "Yes" };
  const history = { send_to_onboarding: [
    { value: "true", timestamp: "2026-12-16T22:33:17.512Z", sourceType: "INTEGRATION", sourceId: "app" },
    { value: "true", timestamp: "2026-12-16T20:00:00.000Z", sourceType: "INTEGRATION", sourceId: "old" }] };
  const loggedAt = "2026-12-16T22:33:17.284Z";
  const doneAt = "2026-12-16T22:33:17.816Z";
  const ok = P.appliedWriteTime({ props, history, current, loggedAt, doneAt });
  assert.deepEqual(ok, { property: "send_to_onboarding", time: "2026-12-16T22:33:17.512Z", sourceType: "INTEGRATION", sourceId: "app", problems: [] });
  assert.match(P.appliedWriteTime({ props, history, current: { ...current, send_to_credentialing: "" }, loggedAt, doneAt }).problems.join(), /send_to_credentialing is "" now.*changed since/);
  const none = P.appliedWriteTime({ props, history: { send_to_onboarding: [history.send_to_onboarding[1]] }, current, loggedAt, doneAt });
  assert.equal(none.time, null);
  assert.match(none.problems.join(), /no send_to_onboarding="true" change in the HubSpot history within a minute/);
});

test("[resume][12/16] a settle-only step gets the run-seen check and the pause/read, but is never written", async () => {
  const { runPushEdits } = await import("./create-test-records.mjs");
  // 12/17: --settle-only alone writes nothing else; --only-steps names the steps written after it.
  const edits = P.editsToWrite("E3-ENTER-HM", 1, { log: CUT_OFF_LOG, settleOnly: "Q8-4b-T", onlySteps: "DOB-B,DOB-T" }).edits;
  const order = [];
  const r = await runPushEdits(edits, {
    apply: async (e) => { order.push(`${e.settleOnly ? "settle-only" : "write"} ${P.stepKey(e)}`); return e.settleOnly ? { wrote: false, settleOnly: true, time: "t" } : { wrote: true, time: "t" }; },
    settle: async (e) => { order.push(`pause ${P.stepKey(e)}`); } });
  assert.deepEqual(order, ["settle-only Q8-4b-T", "pause Q8-4b-T", "write DOB-B", "pause DOB-B", "write DOB-T", "pause DOB-T"]);
  assert.deepEqual(r.written.map(P.stepKey), ["DOB-B", "DOB-T"], "the settle-only step is not counted as written");
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  const apply = src.slice(src.indexOf("    if (e.settleOnly) {"), src.indexOf("    if (e.create) {"));
  assert.doesNotMatch(apply, /hs\(|writeWithIntent|log\.begin|appendPushLogOnce/, "settle-only: no HubSpot write and no push-log write");
  const helper = src.slice(src.indexOf("async function settleOnlyAppliedAt(e)"), src.indexOf("// FIX PASS M5: a pre-read that shows Inactive"));
  assert.match(helper, /hs\("GET", .*propertiesWithHistory=/);
  assert.doesNotMatch(helper, /hs\("(PATCH|POST|PUT|DELETE)"/);
});

test("[resume][12/16] the part plan lists done steps once, marks settle-only and skipped steps, and refuses bad names", async () => {
  const { pushPartPlan, parseArgs, main } = await import("./create-test-records.mjs");
  const opts = { allowed: new Set(), log: CUT_OFF_LOG, su9: null };
  const plain = pushPartPlan("E3-ENTER-HM", 1, opts);
  assert.equal(plain.lines.filter((l) => /ALREADY DONE/.test(l)).length, 6);
  const numbered = plain.lines.filter((l) => /^ {2}\[\d+\] /.test(l));
  assert.equal(numbered.length, 3, "DOB-B, DOB-T and the MANUAL line (the six done steps are not listed again)");
  assert.match(numbered.at(-1), /MANUAL: Read `e2e-check.sh E3-HM`/);
  const resume = pushPartPlan("E3-ENTER-HM", 1, { ...opts, settleOnly: "Q8-4b-T", onlySteps: "DOB-T" });
  assert.ok(resume.lines.some((l) => /\[1\] SETTLE ONLY row Q8-4b Q8-4b-T .*NOT written again/.test(l)));
  assert.ok(resume.lines.some((l) => /NOT IN --only-steps row .* DOB-B: not written by this run/.test(l)));
  assert.ok(resume.lines.some((l) => /\[2\] row DOB-T/.test(l)));
  assert.ok(!resume.problems.some((p) => /step|settle/.test(p)));
  assert.ok(pushPartPlan("E3-ENTER-HM", 1, { ...opts, onlySteps: "NOPE" }).problems.some((p) => /step NOPE is not in E3-ENTER-HM part 1/.test(p)));
  const a = parseArgs(["--e2e-push", "E3-ENTER-HM", "--part", "1", "--settle-only", "Q8-4b-T", "--only-steps", "DOB-B,DOB-T"]);
  assert.equal(a.settleOnly, "Q8-4b-T");
  assert.equal(a.onlySteps, "DOB-B,DOB-T");
  await assert.rejects(main(["--e2e-push", "E3-ENTER-HM", "--settle-only", "Q8-4b-T", "--offline"]), /give --part N/);
  await assert.rejects(main(["--e2e-push", "E3-ENTER-HM", "--part", "1", "--only-steps", "--offline"]), /takes step keys/);
});

test("12/16 CU-5: a stop-rule-2 clear on a Case created in its planned excluded stage is checked against that stage", async () => {
  const { requirementProblems } = await import("./create-test-records.mjs");
  const clears = P.pushParts("E3-ENTER-HM")[1].filter((e) => e.handmade && !e.entry);
  assert.deepEqual(clears.map((e) => e.handmade), ["CO-30", "X01-4", "X01-4b", "X01-4c", "X01-4d", "Q8-4b-T", "DOB-B", "DOB-T"]);
  const sends = P.pushParts("E3-ENTER-HM")[1].filter((e) => e.handmade && e.entry).map((e) => e.handmade);
  assert.deepEqual(sends, ["PH-NY-B", "PH-CO-B", "EM-BAD-B", "DOB-U-B", "R20-T"], "part 2 then sends Send to Onboarding");
  // Each X01-4 record sits in its own Cleanup stage (the 12/16 HubSpot history read).
  const own = { "X01-4": "1383894301", "X01-4b": "1383894303", "X01-4c": "1383894302", "X01-4d": "1332962645" };
  const caseRead = (dealstage) => ({ [P.RECORD_GATE]: "true", [P.UPDATES_BOX]: "", client_id_number: "", phi_first_name__cloned_: "Z", phi_last_name: "S", dealstage });
  for (const [k, stageId] of Object.entries(own)) {
    assert.equal(P.handmadePlannedStage(k), stageId, `${k} planned stage`);
    const e = clears.find((x) => x.handmade === k);
    assert.deepEqual(requirementProblems(e, "deal", caseRead(stageId)), [], `${k} in its own stage passes CU-5`);
    const other = P.EXCLUDED_CASE_STAGES.find((s) => s !== stageId);
    assert.match(requirementProblems(e, "deal", caseRead(other)).join(), /dealstage missing or wrong \(CU-5\)/, `${k} in another excluded stage is refused`);
  }
  // A Case with no planned stage (CO-30) in an excluded stage is still refused; in an open stage it passes.
  const co30 = clears.find((x) => x.handmade === "CO-30");
  assert.equal(P.handmadePlannedStage("CO-30"), null);
  assert.match(requirementProblems(co30, "deal", caseRead(P.EXCLUDED_CASE_STAGES[0])).join(), /CU-5/);
  assert.deepEqual(requirementProblems(co30, "deal", caseRead("1")), []);
  assert.equal(P.handmadePlannedStage("DOB-B"), null, "an employee has no planned Case stage");
  // The set-record rule is unchanged: no plannedStage, an excluded stage is refused.
  assert.match(P.updateRequirementProblems("deal", { ...caseRead(own["X01-4"]), [P.UPDATES_BOX]: "true", client_id_number: "1" }).join(), /CU-5/);
});

test("12/16 E3-HM: last_sync_status judged by record (error, blank for the excluded stages, LV-32a success)", () => {
  const c = P.CHECKS["E3-HM"];
  const statuses = c.hubspot.filter((h) => h.kind === "status");
  assert.ok(statuses.every((h) => Array.isArray(h.only)), "no shared status list");
  assert.ok(!statuses.some((h) => h.values.includes("skipped")), "skipped is a log outcome, not a HubSpot status");
  const want = { "CO-30": ["error"], "Q8-4b-T": ["error"], "DOB-B": ["error"], "DOB-T": ["error"],
    "X01-4": ["blank"], "X01-4b": ["blank"], "X01-4c": ["blank"], "X01-4d": ["blank"], "LV-32a": ["success"] };
  assert.deepEqual(c.records.map((r) => r.handmade).sort(), Object.keys(want).sort());
  for (const [k, values] of Object.entries(want)) {
    const judged = statuses.filter((h) => h.only.includes(k));
    assert.equal(judged.length, 1, `${k} judged once`);
    assert.deepEqual(judged[0].values, values, k);
  }
  const note = P.flatEdits("E3-ENTER-HM").find((e) => e.manual && /e2e-check\.sh E3-HM/.test(e.manual)).manual;
  assert.match(note, /last_sync_status stays blank/);
  assert.match(note, /LV-32a one create, success/);
  assert.doesNotMatch(note, /LV-32a \/ b/);
  // E3-CR400: every CR-400 record is a refused create (error); no record sits in an excluded stage.
  assert.deepEqual(P.CHECKS["E3-CR400"].hubspot.map((h) => h.values), [["error"]]);
  for (const r of P.CHECKS["E3-CR400"].records) assert.equal(P.handmadePlannedStage(r.handmade), null);
});

test("[Zeke 12/17 CK-22, TK-02] record-gate negatives: one narrow create-guard allowance, by key and object, field blank; push E6-RGNEG and its checks", async () => {
  assert.deepEqual(P.RECORD_GATE_NEGATIVE, { "RG-NEG-C": "deal", "RG-NEG-T": "bt" });
  for (const [key, object] of Object.entries(P.RECORD_GATE_NEGATIVE)) {
    const h = P.HANDMADE[key];
    assert.equal(h.object, object, key);
    assert.ok(h.noRecordGate && !h.extra?.workday_id && !h.entryAtCreate && !h.withdrawn, `${key}: no gate, no Workday ID, no trigger at create`);
    assert.deepEqual(h.expectsMissing.fields, [P.RECORD_GATE]);
    assert.ok(!P.isNegativeTestRecord(key), `${key}: not archived by --e2e-archive (no error expected)`);
    const props = P.handmadeProps(key);
    assert.ok(!(P.RECORD_GATE in props), `${key}: sandbox_test_field left out`);
    for (const f of P.HUBSPOT_FORM_REQUIRED[object].filter((f) => !/^the associated|^pipeline$/.test(f))) {
      if (object === "deal" && f === "dealstage") continue; // the pipeline's first stage or the set's, as every hand-made Case
      assert.ok(String(props[f] ?? "").trim(), `${key}: required ${f} filled`);
    }
    // The allowance: only with the key, only for its object, only with the field blank.
    assert.deepEqual(P.createRecordGateProblems(object, props, { recordGateNegative: key }), []);
    assert.deepEqual(P.writeViolations(props, { atCreate: true, object, recordGateNegative: key }), []);
    assert.match(P.writeViolations(props, { atCreate: true, object }).join(), /Sandbox Test = True/, `${key} without its key: refused`);
    assert.match(P.createRecordGateProblems(object, { [P.RECORD_GATE]: "true" }, { recordGateNegative: key }).join(), /created with it blank/);
    assert.match(P.createRecordGateProblems(object, { [P.RECORD_GATE]: "false" }, { recordGateNegative: key }).join(), /created with it blank/);
    assert.match(P.createRecordGateProblems(object === "deal" ? "bt" : "deal", {}, { recordGateNegative: key }).join(), /only RG-NEG-C \(deal\), RG-NEG-T \(bt\)/);
  }
  for (const other of ["G-4", "PH-NY-B", "U2-3b-T", "rg-neg-c", "RG-NEG-B"]) {
    assert.equal(P.isRecordGateNegative(other), false, other);
    assert.equal(P.createRecordGateProblems("bt", {}, { recordGateNegative: other }).length, 1, other);
  }
  assert.equal(P.createRecordGateProblems("bcba", {}, { recordGateNegative: "RG-NEG-T" }).length, 1, "never a BCBA");
  const { writeDoorProblems, handmadePlan } = await import("./create-test-records.mjs");
  for (const [key, object] of Object.entries(P.RECORD_GATE_NEGATIVE)) {
    const path = `/crm/v3/objects/${P.TYPES[object]}`;
    assert.match(writeDoorProblems("POST", path, { properties: P.handmadeProps(key) }).join(), /Sandbox Test = True/, `${key}: the door refuses without the key`);
    assert.doesNotMatch(writeDoorProblems("POST", path, { properties: P.handmadeProps(key) }, { recordGateNegative: key }).join(), /Sandbox Test|record-gate/, `${key}: the door lets the key through`);
    assert.match(writeDoorProblems("POST", path, { properties: { ...P.handmadeProps(key), [P.RECORD_GATE]: "true" } }, { recordGateNegative: key }).join(), /created with it blank/);
    // An update never carries the allowance (re-tick stays refused).
    assert.match(writeDoorProblems("PATCH", `${path}/1`, { properties: { [P.RECORD_GATE]: "true" } }, { recordGateNegative: key }).join(), /never re-ticked/);
    const plan = handmadePlan(key, { su9: null });
    assert.deepEqual(plan.problems, [], `${key}: the hand-made plan passes its guards`);
    assert.deepEqual(plan.holds, [], `${key}: not held`);
  }
  // The push: part 1 Entered = Yes on the Case, part 2 the BT/RBT trigger pair; each a trigger edit (the 5-minute pause of
  // run rule 1, one poller cycle), then its read. expectsMissing: no S1 run-seen stop after the write.
  const parts = P.pushParts("E6-RGNEG").map((p) => p.filter((e) => !e.manual));
  assert.deepEqual(parts.map((p) => p.map((e) => [e.handmade, e.row, e.entry, P.isStageUpdateEdit(e), e.expectsMissing.fields])),
    [[["RG-NEG-C", "CK-22 (negative)", true, true, [P.RECORD_GATE]]], [["RG-NEG-T", "TK-02 (negative)", true, true, [P.RECORD_GATE]]]]);
  assert.ok(P.caseEntryIsYes(parts[0][0].props[P.ENTRY.deal]), "Case Entered = Yes");
  assert.deepEqual(parts[1][0].props, P.EMPLOYEE_ENTRY_PROPS, "BT/RBT Send to Onboarding with send_to_credentialing Yes");
  assert.equal(P.RUN_ORDER.indexOf("E6-RGNEG"), P.RUN_ORDER.indexOf("E6-G5") + 1);
  const manuals = P.flatEdits("E6-RGNEG").filter((e) => e.manual).map((e) => e.manual);
  assert.match(manuals[0], /e2e-check\.sh E6-RGNEG-C.*record_gate.*Then part 2\.$/s);
  assert.match(manuals[1], /e2e-check\.sh E6-RGNEG-T.*SYNC_RECORD_GATE_PROPERTY = sandbox_test_field/s);
  for (const m of manuals) assert.ok(m.includes(P.RECORD_GATE_SKIP_KQL), "the KQL is in the MANUAL line");
  assert.match(P.RECORD_GATE_SKIP_KQL, /^let id = "<HubSpot ID>"; traces .*reasonCode: 'record_gate'/);
  // The checks: CentralReach absent (lookup by HubSpot ID none), HubSpot write-back blank, a KQL window.
  for (const [id, key, crId] of [["E6-RGNEG-C", "RG-NEG-C", "client_id_number"], ["E6-RGNEG-T", "RG-NEG-T", "employee_id"]]) {
    const c = P.CHECKS[id];
    assert.deepEqual(c.records, [{ handmade: key, cr: "absent" }], id);
    assert.equal(c.step, "E6-RGNEG");
    assert.deepEqual(c.hubspot[0], { kind: "status", values: ["blank"] });
    assert.deepEqual(c.hubspot[1].want, { last_sync_at: "", last_sync_error: "", [crId]: "" });
    assert.ok(c.kql, `${id}: a KQL window`);
  }
});

test("[Zeke 12/18] the re-hire and Inactive-signal reads: BCBA stays Inactive (no re-activation, B6 never built); BT/RBT never set Inactive; every read judged PASS / FAIL", () => {
  // B6 is gone: no pending allowance and no NOT PROVEN for a re-hire read.
  assert.equal(P.B6_PENDING_CHECKS, undefined);
  assert.equal(P.B6_PENDING_REASON, undefined);
  const want = (id) => P.CHECKS[id].records.map((r) => (r.expect ? r.expect.core.isActive : String(P.activeAt(r.set, r.record, P.CHECKS[id].step))));
  // BCBA (signal ON by default, BCBA_INACTIVE_SIGNAL_DEACTIVATE not set): INS-B2, INS-X2, R-HIRE part 2 stay false.
  for (const id of ["E11-INSB2", "E11-INSX2", "E3-RHIRE-3", "E11-PH", "E11-TERM"]) assert.deepEqual([...new Set(want(id))], ["false"], id);
  // BT/RBT: INS-T2, INS-X1 / INS-X2 (BT/RBT) and the U2-3b-T reads while Terminated are true.
  for (const id of ["E11-INST2", "E13-SIG", "E13-INSX2"]) assert.deepEqual(want(id), ["true"], id);
  const u23 = (id) => P.CHECKS[id].records.find((r) => r.handmade === "U2-3b-T").expect.core.isActive;
  for (const id of ["E11-ERR-A", "E11-RESTORE-A", "E11-INST2"]) assert.equal(u23(id), "true", `${id}: U2-3b-T never deactivated`);
  // Judged: with no pre-read, no downgrade; a BT/RBT holding HubSpot `inactive` = Inactive is judged too.
  for (const id of ["E11-INSB2", "E11-INSX2", "E11-INST2", "E13-INSX2", "E3-RHIRE-3"]) {
    assert.equal(P.activeDowngrade({ checkId: id }), null, id);
    assert.equal(P.activeVerdict(false, "true", P.activeDowngrade({ checkId: id })), "FAIL", id);
  }
  assert.equal(P.activeDowngrade({ checkId: "E11-INST2", hubspotInactive: "Inactive", object: "bt" }), null, "BT/RBT: the signal is no set-up change");
  assert.match(P.activeDowngrade({ checkId: "E11-INSB2", hubspotInactive: "Inactive", object: "bcba" }).reason, /set-up changed/, "BCBA: still a set-up change");
  assert.match(P.activeDowngrade({ checkId: "E3-W", hubspotInactive: "Inactive" }).reason, /set-up changed/, "no object given: as before");
  // A pre-read set-up change still wins on the BT/RBT.
  const entry = P.preReadEntry({ push: "E13-PRE-SIG", row: "INS-X1 (NJW-T)", source: "CentralReach isActive", legChecks: ["E13-SIG", "E13-INSX2"], found: "isActive \"true\", not false" });
  assert.ok(P.activeDowngrade({ entry, checkId: "E13-INSX2", object: "bt" }).always);
  // Each leg's MANUAL line names its own check and the new expectation; no B6 wording is left in any push.
  const manualOf = (push, row) => { const e = P.flatEdits(push); const i = e.findIndex((x) => x.row === row); return e.slice(i).find((x) => x.manual).manual; };
  assert.match(manualOf("E11-TERM", "INS-B2"), /e2e-check\.sh E11-INSB2` \(INS-B2: isActive false, stays Inactive; re-hire pending Sara\)/);
  assert.match(manualOf("E11-TERM", "INS-X2"), /e2e-check\.sh E11-INSX2` \(INS-X2: isActive false, stays Inactive; re-hire pending Sara\)/);
  assert.match(manualOf("E11-RESTORE-A", "INS-T2"), /e2e-check\.sh E11-INST2` \(INS-T2: isActive true, never deactivated\)/);
  assert.match(manualOf("E13-INSX2", "INS-X2 (BT/RBT)"), /e2e-check\.sh E13-INSX2` \(INS-X2: isActive true\)/);
  for (const id of P.RUN_ORDER) assert.doesNotMatch(JSON.stringify(P.pushParts(id)), /B6:|B6 code change|re-activated\)/, id);
  // The U-28 pre-read covers INS-B2 too (a set-up change there makes the INS-B2 read NOT PROVEN).
  assert.deepEqual(P.CHECKS["E11-PRE-TERM"].records[0].pre.legChecks, ["E11-TERM", "E11-INSB2"]);
  // INS-C2-T and the SDI BT/RBTs: created Active and never set Inactive (HANDMADE expectations say so).
  assert.match(P.HANDMADE["INS-C2-T"].expected, /no isActive PUT.*GET isActive = true/);
  for (const x of P.SDI_SETS) assert.match(P.HANDMADE[`${x.set}-BT`].expected, /stays Active through the Case chain \(Zeke 12\/18\)/);
});

// Correction Zeke 12/18 (TK-10, TK-22, TK-23, BK-20): entered_in_centralreach. The plan's values equal the code's
// stored option values; the E3 creates, the E4-ACT activations and the PH-NY-B activation (leg 5) are read back.
test("[Zeke 12/18] entered_in_centralreach: the plan values match the code; Yes - Generic / Yes read back after the creates and activations; the No- Made Inactive leg is its own part", async () => {
  const { ENTERED_IN_CENTRALREACH } = await import("../../src/constants/hubspot.mjs");
  assert.deepEqual([P.OLD_EMPLOYEE_ENTRY, P.ENTERED_ACTIVE, P.ENTERED_GENERIC, P.ENTERED_MADE_INACTIVE],
    [ENTERED_IN_CENTRALREACH.property, ENTERED_IN_CENTRALREACH.ACTIVE, ENTERED_IN_CENTRALREACH.GENERIC, ENTERED_IN_CENTRALREACH.MADE_INACTIVE]);
  const entered = (id) => P.CHECKS[id].hubspot.filter((h) => h.kind === "fields" && P.OLD_EMPLOYEE_ENTRY in h.want)
    .map((h) => [h.want[P.OLD_EMPLOYEE_ENTRY], h.set ?? null, h.only ?? null]);
  for (const id of ["E3-W", "E3-NYW"]) {
    assert.deepEqual(entered(id), [["Yes - Generic", "NYW", ["bt1"]], ["Yes", "NYW", ["bt2"]]], id);
  }
  assert.deepEqual(entered("E4-ACT"), [["Yes", null, null]]);
  assert.deepEqual(entered("E4-PH-5"), [["Yes", null, null]]);
  for (const leg of P.PH_LEGS.filter((x) => x.leg !== 5 && !x.b3)) assert.deepEqual(entered(`E4-PH-${leg.leg}`), [], `leg ${leg.leg}`);
  // Stop rule 8: the skipped leg shares its part with no other row on the NY-W BT/RBT 1.
  const part = P.pushParts("E7-RULES-c").find((p) => p.some((e) => e.props?.[P.OLD_EMPLOYEE_ENTRY] === P.ENTERED_MADE_INACTIVE));
  assert.deepEqual([...new Set(part.filter((e) => e.set === "NYW" && e.record === "bt1").map((e) => e.row))], ["BR12"]);
});

test("12/19 E4-U1W part 2: an association-target read is not reused as the required-fields read of a later update leg", async () => {
  const { createReadCache, requirementProblems } = await import("./create-test-records.mjs");
  // The sandbox record (hs 69162020141 at 20:20Z): both values are set; a read returns only the properties it asked for.
  const record = { [P.RECORD_GATE]: "true", [P.UPDATES_BOX]: "true", employee_id: "5428697", test_record: "", first_name: "Jane", last_name: "S" };
  const calls = [];
  const { reads, read } = createReadCache(async (object, id, { extra, recordGate }) => {
    calls.push({ id, extra: [...extra], recordGate });
    return Object.fromEntries([P.RECORD_GATE, "first_name", "last_name", ...extra].map((k) => [k, record[k]]));
  });
  await read("bt", "69162020141", { recordGate: null }); // [1] U-06 setLabels -> NYW/bt1 (association target)
  const props = await read("bt", "69162020141", { extra: ["test_record", "employee_id", P.UPDATES_BOX], recordGate: "true" }); // [5] U-21b
  assert.equal(calls.length, 2, "the update leg reads the record again");
  assert.deepEqual(calls[1], { id: "69162020141", extra: ["test_record", "employee_id", P.UPDATES_BOX], recordGate: "true" });
  assert.deepEqual(requirementProblems({ row: "NYW-U1, U-21b" }, "bt", props), []);
  assert.equal(reads.get("69162020141"), props);
  // A read that already covers the need is reused (one GET per record); an association read after it reads nothing.
  await read("bt", "69162020141", { extra: [P.UPDATES_BOX], recordGate: "true" });
  await read("bt", "69162020141", { recordGate: null });
  assert.equal(calls.length, 2);
});

test("12/19 E4-U1W part 2 (HTTP 400 at 20:19Z): a Case label swap first releases a per-Case-limited label from its holder", async () => {
  const { planLabelChange } = await import("./create-test-records.mjs");
  const limits = new Map([[238, 1], [240, 1], [244, 1]]); // sandbox configurations GET 12/19: Primary BT 1/2, Outgoing BT 1
  const bt1 = "69162020141", bt2 = "69150092123";
  // U-06 [1] bt1 -> [240] Primary BT 2, [2] bt2 -> [238, 242] (Primary BT 1, Potential BT 1): a cycle, no order avoids it.
  const one = planLabelChange("setLabels", new Map([[bt1, [187, 238]], [bt2, [240, 242, 187]]]), bt1, [240], limits);
  assert.deepEqual(one.releases, [{ toId: bt2, before: [240, 242, 187], after: [242, 187] }], "Primary BT 2 leaves bt2 before bt1 takes it");
  assert.deepEqual(one.after, [240]);
  const two = planLabelChange("setLabels", one.next, bt2, [238, 242], limits);
  assert.deepEqual(two.releases, [], "bt1 already gave up Primary BT 1 when it was set");
  assert.deepEqual(Object.fromEntries(two.next), { [bt1]: [240], [bt2]: [238, 242] });
  // The re-run from the state the stop left (bt1 not associated, bt2 [240, 242, 187]) needs no repair first.
  const rerun = planLabelChange("setLabels", new Map([[bt2, [240, 242, 187]]]), bt1, [240], limits);
  assert.deepEqual(rerun.releases, [{ toId: bt2, before: [240, 242, 187], after: [242, 187] }]);
  assert.deepEqual(rerun.before, []);
  // A label without a limit (Potential BT 1 242) or one the record already holds is never taken from another record.
  assert.deepEqual(planLabelChange("setLabels", new Map([[bt1, [187]], [bt2, [242]]]), bt1, [242], limits).releases, []);
  assert.deepEqual(planLabelChange("addLabels", new Map([[bt1, [240]], [bt2, [240]]]), bt1, [240], limits).releases, []);
  // The releases are written before the pair's own DELETE and PUT.
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  const body = src.slice(src.indexOf("async function changeLabels"), src.indexOf("// The record's create time"));
  assert.ok(body.indexOf("plan.releases") < body.indexOf("associations/${toType}/${toId}`"), "release first");
  // The pre-flight refuses a release whose holder no later edit of the part re-labels, unless the edit declares the takeover (C11).
  assert.match(src, /no later edit of this part re-labels hs:\$\{r\.toId\}: HubSpot allows one record per Case/);
});

test("Zeke 12/19 C11: BCBA 2 takes over the IA BCBA link at E4-U1W; 131314 = BCBA 2's name alone (the two-name join is UNIT-ONLY)", async () => {
  // HubSpot allows one IA BCBA per Case (223, userEnforcedMaxToObjectIds 1): the bcba2 edit declares the takeover and
  // the existing per-Case release (planLabelChange) moves 223 off BCBA 1, whose other labels stay.
  assert.deepEqual(P.IA_TAKEOVER, { from: "bcba", labels: [223] });
  for (const s of ["NYW", "COW", "NJW"]) {
    const c11 = P.flatEdits("E4-U1W").filter((e) => e.set === s && e.row === "C11");
    assert.equal(c11.length, 1, `${s}: one C11 label edit (no second hand-rolled removal on BCBA 1)`);
    assert.equal(c11[0].setLabels.to, "bcba2");
    assert.ok(c11[0].setLabels.labels.includes(223));
    assert.deepEqual(c11[0].takesOver, P.IA_TAKEOVER);
    assert.ok(!P.flatEdits("E4-U1W").some((e) => e.set === s && (e.setLabels ?? e.addLabels ?? e.removeLabels)?.to === "bcba"), `${s}: BCBA 1 has no label edit of its own at U1`);
    const before = P.stateAt(s, "create").state.associations;
    const after = P.stateAt(s, "E4-U1W").state.associations;
    assert.deepEqual(before.bcba, [247, 223]);
    assert.deepEqual(after.bcba, [247], `${s}: BCBA 1 loses 223 only`);
    assert.ok(after.bcba2.includes(223));
    const v = P.createValues(s);
    assert.equal(want(rowsOf(s, "deal", "create"), "C11"), `${v.bcba.first_name} ${v.bcba.last_name}`);
    assert.equal(want(rowsOf(s, "deal", "u1"), "C11"), `${v.bcba2.first_name} ${v.bcba2.last_name}`, `${s}: 131314 = BCBA 2 alone after U1`);
    assert.ok(!want(rowsOf(s, "deal", "u1"), "C11").includes(", "), `${s}: no two-name join end-to-end`);
  }
  // Later legs: the CO-W LV-05 cleanup keeps BCBA 2 on IA (its only IA BCBA since U1), so 131314 stays BCBA 2's name.
  const co = P.createValues("COW");
  assert.deepEqual(P.stateAt("COW", "E7-RULES-b").state.associations.bcba2, [223]);
  assert.equal(want(rowsOf("COW", "deal", "E7-RULES-b"), "C11"), `${co.bcba2.first_name} ${co.bcba2.last_name}`);
  // The push pre-flight accepts the declared release (PLAN, not FAIL) only for the declared holder and labels.
  const src = readFileSync(new URL("./create-test-records.mjs", import.meta.url), "utf8");
  assert.match(src, /const declaredTakeover = \(r\) =>/);
  assert.match(src, /resolveTarget\(\{ set: member\.set, record: tk\.from \}\)\.id === r\.toId && released\.every\(\(l\) => tk\.labels\.includes\(l\)\)/);
  // The planned writes: release 223 from BCBA 1 (it keeps 247), then set BCBA 2.
  const { planLabelChange } = await import("./create-test-records.mjs");
  const bcba1 = "70000000001", bcba2 = "70000000002";
  const plan = planLabelChange("setLabels", new Map([[bcba1, [247, 223]], [bcba2, [229, 251, 249]]]), bcba2, [229, 251, 249, 223], new Map([[223, 1], [229, 1], [247, 1]]));
  assert.deepEqual(plan.releases, [{ toId: bcba1, before: [247, 223], after: [247] }]);
  assert.deepEqual(Object.fromEntries(plan.next), { [bcba1]: [247], [bcba2]: [229, 251, 249, 223] });
});

test("12/19 follow-up a: the E4-BASE unmapped-key baseline is a step of the round's order, after FZ-2 (E4.1) and before E4-META (W5)", () => {
  const at = (id) => P.RUN_ORDER.indexOf(id);
  assert.ok(at("E4-FZ2") >= 0 && at("E4-BASE") === at("E4-FZ2") + 1 && at("E4-META") === at("E4-BASE") + 1);
  assert.equal(P.PUSHES["E4-BASE"].step, "E4.2");
  assert.ok(P.PUSHES["E4-BASE"].edits.every((e) => e.manual), "a read only: nothing written");
  assert.match(P.PUSHES["E4-BASE"].edits[0].manual, /e2e-check\.sh E4-BASE/);
  assert.match(P.PUSHES["E4-FZ2"].edits.at(-1).manual, /then E4\.2 \(E4-BASE\)/);
  assert.equal(P.CHECKS["E4-BASE"].unmapped, "save");
  assert.equal(P.CHECKS["E4-META"].unmapped, "compare");
  // E4-META's edits keep their indexes (the push log keys them).
  assert.deepEqual(P.flatEdits("E4-META").map((e) => [e.idx, e.row]), [["0", "UW-1"], ["1", "UW-2"], ["2", "HAND-L"]]);
});
