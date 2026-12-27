// OUT OF DATE (marked 2026-12-27): the create triggers here (`send_to_onboarding`, `enter_in_central_reach`) were
// replaced on 12/22 and src no longer reads them. A record made here is created in CentralReach only if it also meets
// the 12/22 rules (for example a Case at Intake Complete), and the census (2) below lists the wrong records. See the note at the top of e2e-plan.mjs.
//
// Sandbox test records for the E2E run (E2E-RUN-SHEET-2026-11-25.md Revision 3 block, then Revision 2;
// spec E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md Revision 3 and its "Required fields check"; Zeke's rulings
// of 2026-11-25 win). Every value, push, check and expectation comes from scripts/sandbox/e2e-plan.mjs.
//
// SANDBOX ONLY. Before any other HubSpot call it checks that the token belongs to portal 52311591 and that
// the account is a SANDBOX; production 50317927 is refused. It never calls Azure, and CentralReach only in the
// --fz2 mode (PHASE B, ruling 3: counted set-up writes on CentralReach records this run created; see fz2CrDoorProblems). Dry run
// by default: a write needs --write. Read-only modes (--census, --e2e-preflight, --e2e-status) ignore it.
// hs() is the single door to HubSpot. Before any write it refuses:
//   - any method and path outside the write allow-list (record create, record PATCH, batch update,
//     association PUT / DELETE, and the QQ archive of a negative test record, --e2e-archive only);
//   - a write to a record this run did not create or did not verify by a GET first (marker "Azure Test",
//     created on or after this run's start, sandbox_test_field as expected), finding S1;
//   - properties holding centralreach_creates_only / centralreach_updates_only (decision 2);
//   - a property name holding ssn / social, an SSN-shaped value (except hubspot_owner_id, spec 10.1);
//   - sandbox_test_field = true on an existing record (never re-ticked), and any untick (E6-U45U removed 12/11);
//   - a Case, BCBA or BT/RBT create body without sandbox_test_field = "true" (Zeke 12/15; P.createRecordGateProblems),
//     and a create of any object type but Case, BCBA, BT/RBT and Contact;
//   - a workflow-set or Contact-fed property unless the edit's workflowValue names THAT property with its spec
//     line (finding M4; review 2 M5: per property, never a blanket pass, never a gate property);
//   - any write when e2e-run.json is from an earlier New York day (review 2 M4: one shared guard, every mode).
// Cases: the Guardian Contact is created first, then the Case (with its planned dealstage), then the association.
// Employees (Zeke's correction of 2026-11-25, record first): the BCBA / BT/RBT is created with its email and every
// field a CentralReach create needs (Zeke 12/04 Message D: a date of birth on every test record; ucaba_email_address
// for a BCBA); the script creates and associates no employee Contact (a sandbox workflow creates it from the record).
// BCBA and BT/RBT (Zeke 12/04: the BT/RBT date_of_birth is editable; P.BTRBT_DOB_VIA_CONTACT false): date_of_birth and
// Send to Onboarding = true in the create body (when the row proves a create); S1 runs after the create
// (createSignalChecks); the "New BT/RBT to Contact" workflow is only observed. With E2E_BTRBT_DOB_VIA_CONTACT=true (a
// portal where the BT/RBT date is still a property sync): the BT/RBT is created with Send to Onboarding BLANK;
// --e2e-contact-dob writes the date on the workflow-made Contact and reads back that the BT/RBT holds it; only then the
// Entered push writes Yes (its required-field read refuses a BT/RBT without the date, with the reason). No employee is created with a Workday ID unless the row is about one (HM-DUPWD).
// Every created record prints a LINK line and is
// appended to sandbox-rounds/e2e-record-links.md (spec rule 7). Set files are saved after every create.
//
// Modes (repo root; NODE_USE_ENV_PROXY=1 when the sandbox needs the proxy). A HOLD line names the one GATE
// entry of e2e-plan.mjs to fill (e2e-plan.mjs GATE_READS says what to read); any HOLD refuses --write.
//   --e2e-preflight [--workflows-only] [--cutover-date YYYY-MM-DD]   READ-ONLY gate checks + census
//   --e2e-sets [--only NYW|COW|NJW|NJB[,...]] [--write] [--offline]    the four sets (spec 3.2); 12/16 no smoke: name any sets
//       [--decoys]: also the decoy PATCHes (off by default; spec Revision 3 does not list them)
//   --e2e-readback [--only <SETS>]                                     READ-ONLY re-run of the 60 s read-back (emails, workflow-made Contacts, owners)
//   --e2e-contact-dob [--only <SET|HM key>[,...]] [--write] [--offline] the BT/RBT Contact-fed values on its workflow-made Contact (Round 1
//       gender_employee on every pushed set BT/RBT, Zeke 12/16; the date of birth too when BTRBT_DOB_VIA_CONTACT), then read back
//   --e2e-handmade [--only <key>] [--write] [--offline]                the hand-made records (spec 3.3)
//   --e2e-archive --only <HM key>[,...] [--write] [--offline]         QQ: archive a negative test record right after its check
//   --assoc-limit raise|restore [--fz5-zeke-yes] [--write] [--offline] FZ-5: Case -> BCBA Supervising 247 limit (raise needs Zeke's yes)
//   --e2e-push <PUSH> [--only <SET>] [--part N] [--write] [--at HH:MM:SSZ] [--offline]   one push
//       (--only: one set's edits; an Entered edit already in e2e-pushes.json for this push, done or intent, is never written
//       again; every write is logged as an intent before it is sent; a run FAIL after an Entered stops the part (12/15: no creates-box wait);
//       a workday_id write needs today's SU-9 PASS; 12/15: no WH-503 window and no PENDING ZEKE leg, their flags are removed)
//       12/16, resume a cut-off part (needs --part N): --only-steps <KEY,...> writes only those steps (KEY = hand-made key,
//       SET.record or created key); --settle-only <KEY,...> writes nothing for a step already "done" in e2e-pushes.json and
//       runs only its settle read and step-ledger line, startUtc from the HubSpot property history. A key not in the part is refused.
//       12/17: --settle-only without --only-steps runs ONLY the settle-only steps (nothing is written). Any single edit already
//       "done" in e2e-pushes.json for the same edit and target (clears too, not only Entered) is never written again.
//   --e2e-status <CHECK>                                               READ-ONLY HubSpot state + KQL file
// Run rules 2026-12-15 (settle.mjs; run sheet "Run rules (2026-12-15)"): --e2e-push pauses SETTLE_FIRST_WAIT_MS after each
// stage update (P.isStageUpdateEdit) before its next edit, then reads the record and prints a STEP line with a paste-ready
// KQL file; --e2e-status writes its KQL with a fixed time window for Zeke (no az from the run). The judged read with the
// 5-minute rechecks up to 20 minutes is e2e-check.sh.
//   --census                                                           READ-ONLY
//   --grad-permit-link --set COW|NJW [--write]                         the 227 link (E7-RULES a, b)
//   --round N [--offline]                                              legacy plan print only
// --offline prints the plan from the plan module only: no credentials, no network.
// The token is HUBSPOT_PRIVATE_APP_TOKEN from local.settings.json, read on the first HubSpot call (never
// in --offline), never printed.
import { readFileSync, writeFileSync, mkdirSync, readdirSync, existsSync, appendFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { tmpdir } from "node:os";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";
import * as P from "./e2e-plan.mjs";
import { careCoordinatorValue } from "../../src/mappings/shared/careCoordinator.mjs";
import { updateBodyFromRead, clientPutKey, unsendableSsnKey } from "../../src/lib/mappedState.mjs";
import { CENTRAL_REACH_SENDABLE_LABEL_IDS } from "../../src/constants/centralReach.mjs";
import { SETTLE_FIRST_WAIT_MS, SETTLE_MAX_MS, FUNCTION_APP, pushSettleSchedule, settleLoop, pushSettleProblems, stepRecord, recordTimelineKql, saveStepOutput,
  windowKql, settleOutcome, noHubspotSignalText, readBackUntil, CR_LABEL_READ_LAG_MS, labelReadBackMaxReads } from "./settle.mjs";
import * as CR from "./check-cr-record.mjs";

const { TYPES, SANDBOX_PORTAL, PRODUCTION_PORTAL, GATE_BOXES, RECORD_GATE } = P;
// E2E_ROUNDS_DIR: the offline tests point it at a temporary folder (they never touch the real run files).
export const ROUNDS_DIR = process.env.E2E_ROUNDS_DIR || "docs/workstreams/architecture-update/sandbox-rounds";
const PUSH_LOG = "e2e-pushes.json";
const HANDMADE_FILE = "handmade-e2e.json";
const RUN_FILE = "e2e-run.json";
const LINKS_FILE = "e2e-record-links.md";
const HUBSPOT_STATE_FILE = "e2e-hubspot-state.json";
const LOOP_READS_FILE = "e2e-loop-reads.json"; // FIX PASS M2 / M3: the LOOP-B / LOOP-C hs_lastmodifieddate reads
const KQL_TEMPLATE = "scripts/sandbox/kql/e2e-runs.kql";
const APP_INSIGHTS_APP = "df1c0c8f-12fe-41b7-a022-e3e5f1989f2e";
const OBJECT_TYPE = { deal: TYPES.deal, bcba: TYPES.bcba, bt: TYPES.bt, contact: TYPES.contact };
// The Contact property the BT/RBT date_of_birth is filled from (calculated on the BT/RBT; sandbox read 12/04).
const CONTACT_DOB_PROPERTY = "date_of_birth";
const OBJECT_OF_TYPE = Object.fromEntries(Object.entries(OBJECT_TYPE).map(([o, t]) => [t, o]));
const NAME_PROPS = { deal: ["dealname"], bcba: ["bcba_name", "last_name", "first_name"], bt: ["bt_name", "last_name", "first_name"], contact: ["firstname", "lastname"] };

// ---- Run state ----
const run = { write: false, portalConfirmed: false, hubspotCalls: 0, crCalls: 0, pass: 0, fail: 0, skip: 0, notProven: 0, records: new Set(), verified: new Set() };
const line = (status, text) => {
  if (status === "PASS") run.pass += 1;
  if (status === "FAIL") run.fail += 1;
  if (status === "SKIP") run.skip += 1;
  if (status === "NOT PROVEN") run.notProven += 1; // 12/15: PROMOTE-TICK blocks (set-up changed) are counted, not FAIL
  console.log(`${status} ${text}`);
};
function summary(mode, id) {
  const code = run.fail ? 1 : 0;
  console.log(`\nSUMMARY ${mode} ${id ?? "-"}: PASS ${run.pass}, FAIL ${run.fail}, SKIP ${run.skip}${run.notProven ? `, NOT PROVEN ${run.notProven}` : ""}; records [${[...run.records].join(", ")}]; ` +
    `HubSpot calls ${run.hubspotCalls}; CentralReach calls ${run.crCalls}; exit ${code}`);
  process.exitCode = code;
}

// ---- HubSpot access: the single door ----
// A bearer token is RFC 6750 b64token characters only (a HubSpot private app token is
// "pat-<region>-<hex and hyphens>"). Anything else (CR, LF, NUL, a space, a tab, a trailing newline)
// is refused before fetch, whose invalid-header error would quote the whole "Bearer <token>" value.
// Same check as stage-walk.mjs (which imports this file, so it is not imported back from there).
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
let TOKEN = null;
function loadToken() {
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
// An HTTP error body, cut for the error line: the token (should HubSpot ever echo it) and emails removed.
const errorBodyText = (text) => text.split(TOKEN).join("<token>").replace(/Bearer\s+\S+/gi, "Bearer <token>")
  .slice(0, 200).replace(/[\w.+-]+@[\w.-]+/g, "<email>");
const isSearch = (method, path) => method === "POST" && /^\/crm\/v3\/objects\/[A-Za-z0-9_-]+\/search$/.test(path);
// The write allow-list (finding S1). Each entry returns the record IDs the call writes, or null.
const WRITE_PATHS = [
  { method: "POST", re: /^\/crm\/v3\/objects\/([0-9]-[0-9]+)$/, ids: () => [], create: true },
  { method: "PATCH", re: /^\/crm\/v3\/objects\/([0-9]-[0-9]+)\/(\d+)$/, ids: (m) => [m[2]] },
  { method: "POST", re: /^\/crm\/v3\/objects\/([0-9]-[0-9]+)\/batch\/update$/, ids: (m, body) => (body?.inputs ?? []).map((i) => String(i.id)) },
  { method: "PUT", re: /^\/crm\/v4\/objects\/([0-9]-[0-9]+)\/(\d+)\/associations\/(?:default\/)?([0-9]-[0-9]+)\/(\d+)$/, ids: (m) => [m[2], m[4]] },
  { method: "DELETE", re: /^\/crm\/v4\/objects\/([0-9]-[0-9]+)\/(\d+)\/associations\/([0-9]-[0-9]+)\/(\d+)$/, ids: (m) => [m[2], m[4]] },
  // Zeke QQ (ledger QQ-1, R85): the one archive call (HubSpot moves the record to the recycle bin; restorable for 90 days).
  // Only --e2e-archive passes it (opts.archiveNegative), and only for a negative test record (P.isNegativeTestRecord).
  { method: "DELETE", re: /^\/crm\/v3\/objects\/([0-9]-[0-9]+)\/(\d+)$/, ids: (m) => [m[2]], archive: true },
  // FZ-5 = a (Zeke 12/11): the Case -> BCBA Supervising 247 limit only, raised / restored by --assoc-limit with Zeke's yes.
  { method: "POST", re: new RegExp(`^${P.SUPERVISING_LIMIT.path.replace(/[/.-]/g, "\\$&")}/batch/update$`), ids: () => [], assocLimit: true }
];
const propertyMaps = (body) => [body?.properties, ...(Array.isArray(body?.inputs) ? body.inputs.map((i) => i?.properties) : [])].filter(Boolean);
// The write door's property and path rules (pure; [] = the door lets it through). hs() applies it to every
// write; e2eSets runs every planned write of the set through it before the first create (pre-flight).
// opts: { forcedRecordGateUntick, workflowValue } (from the plan edit); allowedWorkflowProps (a create only,
// and only case_status on a Case create: P.createAllowedWorkflowProps, G0-15).
export function writeDoorProblems(method, path, body, opts = {}) {
  const rule = WRITE_PATHS.find((w) => w.method === method && w.re.test(path));
  if (!rule) return ["not on the write allow-list"];
  // Zeke 12/16: a withdrawn record (P.isWithdrawnRecord, e.g. SIG-C-B: not a real path) may be archived the same way.
  if (rule.archive) return opts.archiveNegative && (P.isNegativeTestRecord(opts.archiveNegative) || P.isWithdrawnRecord(opts.archiveNegative)) ? []
    : [`archive refused: only --e2e-archive, for a negative test record (${P.NEGATIVE_TEST_RECORDS.join(", ")}) right after its check (QQ), or a withdrawn record (${P.WITHDRAWN_RECORDS.join(", ")})`];
  if (rule.assocLimit) return assocLimitProblems(body, opts);
  const object = OBJECT_OF_TYPE[path.match(rule.re)[1]];
  // 12/15: a create names a known object, so the Sandbox Test guard (P.createRecordGateProblems) always applies.
  if (rule.create && !object) return [`create of an unknown object type ${path.match(rule.re)[1]}: only ${Object.keys(OBJECT_TYPE).join(", ")}`];
  const except = rule.create && object === "deal" ? (opts.allowedWorkflowProps ?? []).filter((p) => p === "case_status") : [];
  return propertyMaps(body).flatMap((props) => [
    // Zeke 12/17 (CK-22, TK-02): opts.recordGateNegative names a RECORD_GATE_NEGATIVE key (--e2e-handmade passes it for
    // exactly those keys); the guard then wants sandbox_test_field blank on that key's object and nothing else.
    ...P.writeViolations(props, { atCreate: Boolean(rule.create), object, forcedRecordGateUntick: Boolean(opts.forcedRecordGateUntick),
      recordGateNegative: rule.create ? opts.recordGateNegative ?? null : null }),
    ...(rule.create && object === "deal" ? P.caseCreateEntryProblems(props) : []),
    ...(rule.create && (object === "bcba" || object === "bt") ? P.employeeCreateEntryProblems(props) : []),
    ...P.workflowOwnedViolations(object, props, { allowed: opts.workflowValue ?? {}, except })]);
}
export async function hs(method, path, body, opts = {}) {
  if (!run.portalConfirmed && path !== "/account-info/v3/details") throw new Error(`Refused ${method} ${path}: the sandbox portal is not confirmed yet.`);
  const reads = method === "GET" || isSearch(method, path);
  if (!reads) {
    if (!run.write) throw new Error(`Dry run / read-only mode: refused ${method} ${path}`);
    const rule = WRITE_PATHS.find((w) => w.method === method && w.re.test(path));
    if (!rule) throw new Error(`Refused ${method} ${path}: not on the write allow-list`);
    const m = path.match(rule.re);
    const unverified = rule.ids(m, body).filter((id) => !run.verified.has(String(id)));
    if (unverified.length) throw new Error(`Refused ${method} ${path}: record(s) ${unverified.join(", ")} not created by this run or not verified by a GET first (finding S1)`);
    const problems = writeDoorProblems(method, path, body, opts);
    if (problems.length) throw new Error(`Refused ${method} ${path}: ${problems.join("; ")}`);
    // M4: the same-day guard, in the door itself, before every write of every mode.
    const day = writeDayProblem();
    if (day) throw new Error(`Refused ${method} ${path}: ${day}`);
  }
  await new Promise((r) => setTimeout(r, 120));
  TOKEN ??= loadToken();
  run.hubspotCalls += 1;
  let res;
  let text;
  try {
    res = await fetch(`https://api.hubapi.com${path}`, {
      method,
      headers: { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined
    });
    text = await res.text();
  } catch {
    // Rebuilt with no cause: a fetch error (an invalid header value, a network or proxy error) can
    // quote the request headers, so neither its message nor its cause is passed on.
    throw new Error(`${method} ${path.split("?")[0]} got no answer (network, proxy or token format).`);
  }
  if (res.status === 404 && method === "GET") return null;
  // A token refusal is reported by its status only: its body could echo part of the token (residual R1).
  if (res.status === 401 || res.status === 403) throw new Error(`${method} ${path} -> HTTP ${res.status} (token refused; the body is not printed).`);
  if (!res.ok) throw new Error(`${method} ${path} -> HTTP ${res.status}: ${errorBodyText(text)}`);
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    // The parser's message quotes the body, so it is not passed on.
    throw new Error(`${method} ${path.split("?")[0]} -> HTTP ${res.status} answered with a body that is not JSON.`);
  }
}

async function confirmSandbox() {
  const acct = await hs("GET", "/account-info/v3/details");
  if (String(acct?.portalId) === PRODUCTION_PORTAL) throw new Error(`Portal ${PRODUCTION_PORTAL} is HubSpot PRODUCTION. Stopped: these scripts never touch it.`);
  if (String(acct?.portalId) !== SANDBOX_PORTAL || acct?.accountType !== "SANDBOX") {
    throw new Error(`Portal ${acct?.portalId} (${acct?.accountType}) is not sandbox ${SANDBOX_PORTAL}. Stopped.`);
  }
  run.portalConfirmed = true;
  console.log(`Sandbox ${SANDBOX_PORTAL} confirmed. Mode: ${run.write ? "WRITE" : "dry run / read-only"}.`);
}

// ---- Files ----
const readJson = (file) => {
  try {
    return JSON.parse(readFileSync(resolve(ROUNDS_DIR, file), "utf8"));
  } catch {
    return null;
  }
};
const writeJson = (file, data) => {
  mkdirSync(resolve(ROUNDS_DIR), { recursive: true });
  writeFileSync(resolve(ROUNDS_DIR, file), JSON.stringify(data, null, 2));
};
const pushLog = () => readJson(PUSH_LOG) ?? { entries: [] };
// The run window: records written must be created on or after this time (fresh records only).
function runStart({ create = false } = {}) {
  const saved = readJson(RUN_FILE);
  if (saved?.startedAt) return saved.startedAt;
  if (!create) return null;
  const startedAt = new Date().toISOString();
  writeJson(RUN_FILE, { startedAt, note: "E2E run start: scripts write only to records created at or after this time." });
  return startedAt;
}
// M4 (safety review 2): the ONE same-day guard. hs() calls it before every write; every writing mode
// (--e2e-sets, --e2e-handmade, --e2e-push, --grad-permit-link) also calls it before anything else (no network).
// allowMissing: only --e2e-sets, whose --write creates the run file.
export const writeDayProblem = ({ allowMissing = false } = {}) => P.runDayProblem(readJson(RUN_FILE), Date.now(), { allowMissing });
function sameDayStop(mode, opts) {
  const problem = writeDayProblem(opts);
  if (!problem) return false;
  line("FAIL", problem);
  summary(mode, "-");
  return true;
}

// Spec rule 7: every created record prints its link and is appended to e2e-record-links.md.
function announceLink(setLabel, record, object, id) {
  console.log(P.linkLine(`${setLabel}/${record}`, object, id));
  const file = resolve(ROUNDS_DIR, LINKS_FILE);
  mkdirSync(resolve(ROUNDS_DIR), { recursive: true });
  if (!existsSync(file)) writeFileSync(file, `# E2E record links (sandbox ${SANDBOX_PORTAL})\n\n${P.LINKS_HEADER}\n`);
  appendFileSync(file, `${P.linkRow(new Date().toISOString(), setLabel, record, object, id)}\n`);
}
// The only create call: a created record is verified for this run, recorded and linked.
// opts: the write-door opts (allowedWorkflowProps: P.createAllowedWorkflowProps for a set's Case, G0-15).
async function createTracked(object, props, setLabel, record, opts = {}) {
  const id = String((await hs("POST", `/crm/v3/objects/${OBJECT_TYPE[object]}`, { properties: props }, opts)).id);
  run.verified.add(id);
  run.records.add(id);
  announceLink(setLabel, record, object, id);
  return id;
}

// PHASE C (matrix MC-T): the workflow-made Contact of a BT/RBT (bt1Contact / bt2Contact), found at write time through the
// BT/RBT's Contact association (resolveEmployeeContacts). Never made by the script; only its owner's ID is in the set file.
const employeeContactIds = new Map();
// Contact ID -> the emails of the S1-verified BT/RBT / BCBA whose association led to it (verifyTarget's ownerEmails).
const employeeContactOwnerEmails = new Map();
// Spec rule 5: the record IDs a push may write (this run's set files and hand-made file only).
export function resolveTarget(target) {
  if (target.set && P.EMPLOYEE_CONTACT_OWNER[target.record]) {
    const id = employeeContactIds.get(`${target.set}.${target.record}`);
    return { id: id ?? null, object: "contact", label: `${target.set}/${target.record}`, owner: { set: target.set, record: P.EMPLOYEE_CONTACT_OWNER[target.record] } };
  }
  if (target.set) {
    const set = P.setById(target.set);
    const id = readJson(`round-${set.round}.json`)?.ids?.[target.record];
    return { id: id ? String(id) : null, object: P.objectOfRecord(target.record), label: `${target.set}/${target.record}` };
  }
  const key = target.handmade ?? target.created;
  if (key) {
    const id = readJson(HANDMADE_FILE)?.ids?.[key];
    return { id: id ? String(id) : null, object: P.objectOfEdit(target), label: `HM ${key}` };
  }
  return { id: null, object: null, label: "-" };
}
export function allowedPushIds() {
  const ids = new Set();
  for (const set of P.SETS) {
    const file = readJson(`round-${set.round}.json`);
    if (file?.set !== set.id) continue; // a legacy round file is never a target (fresh records only)
    for (const id of Object.values(file.ids ?? {})) ids.add(String(id));
  }
  for (const id of Object.values(readJson(HANDMADE_FILE)?.ids ?? {})) ids.add(String(id));
  return ids;
}

// The GET before any write (finding S1): the "Azure Test" marker in a name, created on or after the run
// start, and sandbox_test_field as expected. Returns the record's properties (names asked + extra).
// Why a read record may not be written (pure; [] = it may): no "Azure Test" marker, created before this
// run's start (fresh records only: anything older is never written, finding M3), or the record gate not
// as the edit expects.
// A workflow-made employee Contact (12/16 W1b: the "New BT/RBT -> Create a Contact Record" workflow leaves firstname and
// lastname blank) carries no name marker: it counts as marked only when the caller found it through the Contact association
// of a BT/RBT / BCBA that passed S1 itself (ownerEmails = that owner's read emails) and its email is the owner's, tagged
// with this run's RUN_TAG. Every other object, and a Contact reached any other way, still needs the name marker.
export function workflowContactOfOwner(email, ownerEmails = []) {
  const e = String(email ?? "").trim().toLowerCase();
  return Boolean(e) && e.includes(`_${P.RUN_TAG}@`) && ownerEmails.map((x) => String(x ?? "").trim().toLowerCase()).includes(e);
}
export function targetRefusals(object, properties, { created, started, recordGate = "true", ownerEmails = [] }) {
  const p = properties ?? {};
  const marker = NAME_PROPS[object].some((n) => String(p[n] ?? "").includes(P.TEST_MARKER)) ||
    (object === "contact" && workflowContactOfOwner(p.email, ownerEmails));
  const fresh = Boolean(created && started) && Date.parse(created) >= Date.parse(started) - 60000;
  const gate = String(p[RECORD_GATE] ?? "").trim();
  const gateOk = object === "contact" || recordGate === null || (recordGate === "true" ? gate === "true" : gate !== "true");
  return [!marker && `no "${P.TEST_MARKER}" marker in ${NAME_PROPS[object].join(" / ")}` +
    (object === "contact" ? " and not the workflow-made Contact of a run BT/RBT / BCBA (its run-tagged email)" : ""),
    !fresh && `created ${created ?? "?"}, before this run's start ${started ?? "(no run file)"}`,
    !gateOk && `${RECORD_GATE} is ${gate || "blank"}, expected ${recordGate === "true" ? "true" : "blank"}`].filter(Boolean);
}
async function verifyTarget(object, id, { extra = [], recordGate = "true", ownerEmails } = {}) {
  const started = runStart();
  if (!started) throw new Error(`No ${RUN_FILE}: --e2e-sets --write starts the run; nothing else is written before it.`);
  const owners = object === "contact" ? (ownerEmails ?? employeeContactOwnerEmails.get(String(id)) ?? []) : [];
  const names = [...new Set([...NAME_PROPS[object], RECORD_GATE, "createdate", "hs_createdate", ...(owners.length ? ["email"] : []), ...extra])];
  const rec = await hs("GET", `/crm/v3/objects/${OBJECT_TYPE[object]}/${id}?properties=${names.join(",")}`);
  if (!rec) throw new Error(`Record ${id} not found`);
  const p = rec.properties ?? {};
  const refusals = targetRefusals(object, p, { created: p.hs_createdate ?? p.createdate ?? rec.createdAt, started, recordGate, ownerEmails: owners });
  if (refusals.length) throw new Error(`Record ${id} refused (S1): ${refusals.join("; ")}`);
  run.verified.add(String(id));
  return p;
}

// ---- Property checks (GET only; cached) ----
// 12/16 (Zeke: no repeated dry runs, few HubSpot calls): ONE definitions read per object type (all its properties), ONE
// schema read per object type (requiredProperties), ONE pipelines read per object type, each cached for the process.
const definitionsCache = new Map();
async function definitionsOf(typeId) {
  if (!definitionsCache.has(typeId)) {
    const all = await hs("GET", `/crm/v3/properties/${typeId}`);
    definitionsCache.set(typeId, new Map((all?.results ?? []).map((d) => [d.name, d])));
  }
  return definitionsCache.get(typeId);
}
async function propertyDef(typeId, name) {
  return (await definitionsOf(typeId)).get(name) ?? null;
}
const schemaCache = new Map();
async function requiredPropertiesOf(typeId) {
  if (!schemaCache.has(typeId)) {
    const schema = await hs("GET", `/crm/v3/schemas/${typeId}`);
    if (!schema) throw new Error(`GET /crm/v3/schemas/${typeId} found nothing: the required properties cannot be checked. Nothing is written.`);
    schemaCache.set(typeId, [...(schema.requiredProperties ?? [])]);
  }
  return schemaCache.get(typeId);
}
// 12/16 (schema requiredProperties: BCBA and BT/RBT first_name + last_name; Case and Contact none): every required
// property must be in the body HubSpot gets (`checked.set`: blanks are never sent). Pure. Zeke 12/16 (required fields,
// P.REQUIRED_BLANK_DROPPED): no create plans a required field blank, so a missing one is a STOP, with no exception.
export function requiredPropertyProblems(required, checked, { label = "" } = {}) {
  return (required ?? []).filter((n) => !String(checked?.set?.[n] ?? "").trim())
    .map((n) => `${n}: required by the schema (requiredProperties) and missing or blank${label ? ` in ${label}` : ""}: HubSpot refuses the create (HTTP 400)`);
}
const pipelineCache = new Map();
async function pipelinesOf(object) {
  if (!pipelineCache.has(object)) {
    const res = await hs("GET", `/crm/v3/pipelines/${object === "deal" ? "deals" : OBJECT_TYPE[object]}`);
    pipelineCache.set(object, (res?.results ?? []).filter((x) => !x.archived));
  }
  return pipelineCache.get(object);
}
// Why a stage write would be refused (pure): the pipeline the write names (or the object's only one) must be the
// object's only pipeline (P.OBJECT_PIPELINE) and hold the stage ID.
export function stageProblem(object, props, pipelines) {
  const stage = String(props?.[P.STAGE_PROPERTY[object]] ?? "").trim();
  if (!stage) return null;
  const want = String(props[P.PIPELINE_PROPERTY[object]] ?? P.OBJECT_PIPELINE[object]);
  const ids = (pipelines ?? []).map((x) => String(x.id));
  if (ids.length !== 1 || ids[0] !== String(P.OBJECT_PIPELINE[object])) return `${P.PIPELINE_PROPERTY[object]}: the ${object} pipelines are [${ids.join(", ")}], not only ${P.OBJECT_PIPELINE[object]} (P.OBJECT_PIPELINE)`;
  const pipeline = pipelines.find((x) => String(x.id) === want);
  if (!pipeline) return `${P.PIPELINE_PROPERTY[object]} ${want} is not a pipeline of the ${object}`;
  return (pipeline.stages ?? []).some((st) => String(st.id) === stage) ? null : `${P.STAGE_PROPERTY[object]} ${stage} is not a stage of pipeline ${want}`;
}
// 12/16 (W1 stop 2, "no third surprise"): why HubSpot would refuse one non-blank value, read from the property
// definition alone (pure; null = it should take it). A phonenumber property HubSpot defines itself (Contact phone,
// mobilephone) takes free text: every Guardian create went through with "(973) 555-0604" style values; a custom one
// (BCBA phone_number) needs P.HUBSPOT_PHONE_FORMAT (W1 stop 1, INVALID_PHONE_NUMBER).
const ISO_DAY = /^(\d{4})-(\d{2})-(\d{2})$/;
const realIsoDay = (v) => ISO_DAY.test(v) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;
export function definitionProblem(name, value, d) {
  if (!d) return `${name}: not a property of this object`;
  if (d.calculated || d.modificationMetadata?.readOnlyValue) return `${name}: ${d.calculated ? "calculated" : "read-only"} in HubSpot (cannot be written)`;
  if (value === undefined) return null; // definition only (a clear, or a value HubSpot already held: $before, $readFrom)
  const v = String(value).trim();
  if (d.type === "enumeration" && Array.isArray(d.options) && d.options.length) {
    const allowed = new Set(d.options.map((o) => o.value));
    const bad = (d.fieldType === "checkbox" ? v.split(";") : [v]).filter((t) => !allowed.has(t));
    if (bad.length) return `${name}: ${bad.map((t) => JSON.stringify(t)).join(", ")} is not an option`;
  }
  if (d.type === "bool" && !["true", "false"].includes(v.toLowerCase())) return `${name}: ${JSON.stringify(v)} is not true or false`;
  if (d.type === "number" && (v === "" || !Number.isFinite(Number(v)))) return `${name}: ${JSON.stringify(v)} is not a number`;
  if (d.type === "date" && !realIsoDay(v) && !/^\d+$/.test(v)) return `${name}: ${JSON.stringify(v)} is not a YYYY-MM-DD date`;
  if (d.type === "datetime" && !/^\d+$/.test(v) && !(/^\d{4}-\d{2}-\d{2}/.test(v) && Number.isFinite(Date.parse(v)))) return `${name}: ${JSON.stringify(v)} is not a date-time`;
  if (d.fieldType === "phonenumber" && !d.hubspotDefined && !P.HUBSPOT_PHONE_FORMAT.test(v)) return `${name}: not in HubSpot phone format (+<country><digits>[ ext N])`;
  return null;
}
// 12/16 (H0 stop: HTTP 400 INVALID_FORMAT_CAPITALIZATION on a hand-made bcba_name): the property VALIDATION RULES are not
// in the definition. ONE read per object type (GET /crm/v3/property-validations/{objectTypeId}), cached for the process.
// Sandbox 12/16: BCBA bcba_name FORMAT CAPITALIZATION, ucaba_email_address EMAIL, phone_number PHONE_NUMBER_WITH_EXPLICIT_
// COUNTRY_CODE us, year_of_certification 999..2300, URLs; BT/RBT URLs; Case EMAIL / URL; Contact phone_number__second_ phone.
const validationsCache = new Map();
async function validationRulesOf(typeId, name) {
  if (!validationsCache.has(typeId)) {
    const res = await hs("GET", `/crm/v3/property-validations/${typeId}`);
    if (!res) throw new Error(`GET /crm/v3/property-validations/${typeId} found nothing: the validation rules cannot be checked. Nothing is written.`);
    validationsCache.set(typeId, new Map((res.results ?? []).map((r) => [r.propertyName, r.propertyValidationRules ?? []])));
  }
  return validationsCache.get(typeId).get(name) ?? [];
}
// HubSpot's "Each word in the text must be capitalized": every word with a letter is one upper-case letter, then lower case
// (sandbox 12/16: "Bcba" and "1216" pass, "PHNY" is refused).
const capitalizedWord = (w) => !/[A-Za-z]/.test(w) || w === w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
const isUrl = (v) => { try { return /^https?:$/.test(new URL(v).protocol); } catch { return false; } };
function validationRuleProblem(name, v, { ruleType, ruleArguments = [] }) {
  const arg = ruleArguments?.[0];
  const broken = (what) => `${name}: ${JSON.stringify(v)} breaks the HubSpot validation rule ${ruleType}${arg !== undefined ? ` ${arg}` : ""} (${what})`;
  switch (ruleType) {
    case "FORMAT":
      if (arg === "CAPITALIZATION") return v.split(/\s+/).every(capitalizedWord) ? null : broken("each word capitalized: one upper-case letter, then lower case");
      break;
    case "EMAIL": return P.isValidEmail(v) ? null : broken("an email address");
    case "URL": return isUrl(v) ? null : broken("an http(s) URL");
    case "MIN_NUMBER": return Number(v) >= Number(arg) ? null : broken(`a number of at least ${arg}`);
    case "MAX_NUMBER": return Number(v) <= Number(arg) ? null : broken(`a number of at most ${arg}`);
    case "MIN_LENGTH": return v.length >= Number(arg) ? null : broken(`at least ${arg} characters`);
    case "MAX_LENGTH": return v.length <= Number(arg) ? null : broken(`at most ${arg} characters`);
    case "REGEX": return new RegExp(arg).test(v) ? null : broken("the pattern");
    case "PHONE_NUMBER_WITH_EXPLICIT_COUNTRY_CODE":
      return (String(arg).toLowerCase() === "us" ? /^\+1\d{10}( ext \d+)?$/ : P.HUBSPOT_PHONE_FORMAT).test(v) ? null : broken("+<country code><number>[ ext N]");
    default: break;
  }
  return `${name}: HubSpot validation rule ${ruleType}${arg !== undefined ? ` ${arg}` : ""} is not known to this script, so ${JSON.stringify(v)} cannot be checked: STOP (add the rule first)`;
}
// Why HubSpot's validation rules would refuse one value (pure; [] = they let it through). A blank, a clear or a value
// HubSpot already held (undefined) is not checked.
export function validationRuleProblems(name, value, rules) {
  if (value === undefined || value === null) return [];
  const v = String(value).trim();
  return v ? (rules ?? []).map((r) => validationRuleProblem(name, v, r)).filter(Boolean) : [];
}
// definitionProblem plus the validation rules (one value; [] = HubSpot should take it).
async function valueProblems(typeId, name, value, d) {
  const problem = definitionProblem(name, value, d);
  if (problem) return [problem];
  return validationRuleProblems(name, value, await validationRulesOf(typeId, name));
}
// A body checked against the definitions. readOnly / missing / badOptions as before (pushes use them); `problems`
// is every refusal (definitionProblem), `unique` the hasUniqueValue properties it sends (the create pre-flight
// searches them: uniqueProblems).
async function settable(typeId, props) {
  const set = {};
  const readOnly = [];
  const missing = [];
  const badOptions = [];
  const problems = [];
  const unique = [];
  for (const [name, value] of Object.entries(props)) {
    if (value === "" || value === undefined) continue;
    const d = await propertyDef(typeId, name);
    const found = await valueProblems(typeId, name, value, d);
    const problem = found[0] ?? null;
    problems.push(...found);
    if (!d) { missing.push(name); continue; }
    if (d.calculated || d.modificationMetadata?.readOnlyValue) { readOnly.push(name); continue; }
    if (d.type === "enumeration" && problem) badOptions.push(name);
    if (d.hasUniqueValue) unique.push(name);
    set[name] = value;
  }
  return { set, readOnly, missing, badOptions, problems, unique };
}
// 12/16 (few calls): the records holding given values, found by ONE search per object type and property (an IN filter,
// up to 100 values a call; HubSpot matches IN without regard to case, sandbox read 12/16), cached for the process.
const heldCache = new Map();
const heldKey = (typeId, prop, value) => `${typeId}|${prop}|${String(value ?? "").trim().toLowerCase()}`;
// wanted: [{ typeId, prop, value }]; blank values are skipped.
async function prefetchHeld(wanted) {
  const groups = new Map();
  for (const { typeId, prop, value } of wanted) {
    if (!String(value ?? "").trim() || heldCache.has(heldKey(typeId, prop, value))) continue;
    const g = groups.get(`${typeId}|${prop}`) ?? { typeId, prop, values: new Map() };
    g.values.set(heldKey(typeId, prop, value), String(value).trim());
    groups.set(`${typeId}|${prop}`, g);
  }
  for (const { typeId, prop, values } of groups.values()) {
    for (const k of values.keys()) heldCache.set(k, []);
    const list = [...values.values()];
    for (let i = 0; i < list.length; i += 100) {
      for (const r of await searchAll(typeId, [{ filters: [{ propertyName: prop, operator: "IN", values: list.slice(i, i + 100) }] }], [prop])) {
        heldCache.get(heldKey(typeId, prop, r.properties?.[prop]))?.push(r);
      }
    }
  }
}
async function heldBy(typeId, prop, value) {
  if (!String(value ?? "").trim()) return [];
  if (!heldCache.has(heldKey(typeId, prop, value))) await prefetchHeld([{ typeId, prop, value }]);
  return heldCache.get(heldKey(typeId, prop, value));
}
const uniqueWanted = (typeId, checked) => checked.unique.map((prop) => ({ typeId, prop, value: checked.set[prop] }));
// 12/16 (W1 stop 2): a unique-value property (bcba_name, bt_name, Contact email) already held by ANY record, of any
// age: HubSpot refuses the create ("Cannot set PropertyValueCoordinates ..."), whatever the run cutoff says.
async function uniqueProblems(typeId, checked) {
  const out = [];
  for (const name of checked.unique) {
    for (const r of await heldBy(typeId, name, checked.set[name])) out.push(`${name}: unique in HubSpot and already held by ${r.id} (created ${createdAtOf(r) ?? "?"})`);
  }
  return out;
}
// The same unique value planned twice in one run (pure): [{ label, typeId, checked }] -> problems.
export function duplicateUniqueValues(entries) {
  const seen = new Map();
  const out = [];
  for (const { label, typeId, checked } of entries) {
    for (const name of checked.unique ?? []) {
      const key = `${typeId}|${name}|${String(checked.set[name]).trim().toLowerCase()}`;
      if (seen.has(key)) out.push(`${label} ${name}: same unique value as ${seen.get(key)} in this run`);
      else seen.set(key, label);
    }
  }
  return out;
}
// Review 2a finding 4: a read-only property is dropped (and printed) only when the create does not need it;
// a dropped required-for-create property stops the run, named.
// OUT OF DATE (marked 2026-12-27): no longer the same rule as the code (12/22, src/lib/syncEligibility.mjs).
// Census match for the create trigger. Same rule as the code: send_to_onboarding "true" is trimmed and any case
// (syncEligibility isTestRecord style); the Case enter_in_central_reach multi-select is matched on the exact option.
export const entryValueIsSet = (value, yes) => String(value ?? "").split(";").map((x) => x.trim()).some((x) => (yes === "true" ? x.toLowerCase() === "true" : x === yes));
export const requiredDropped = (object, p) => p.readOnly.filter((n) => (P.REQUIRED_CREATE_PROPERTIES[object] ?? []).includes(n));
const describe = (p) => `${Object.keys(p.set).length} to set` +
  (p.readOnly.length ? `; read-only, not sent: ${p.readOnly.join(", ")}` : "") +
  (p.missing.length ? `; NOT FOUND: ${p.missing.join(", ")}` : "") +
  (p.badOptions.length ? `; BAD OPTION: ${p.badOptions.join(", ")}` : "") +
  (p.problems?.length ? `; REFUSED: ${p.problems.join("; ")}` : "");

// ---- Associations ----
async function labelSpecs(fromType, toType, labels) {
  const res = await hs("GET", `/crm/v4/associations/${fromType}/${toType}/labels`);
  return labels.map((label) => {
    const hit = (res?.results || []).find((l) => (typeof label === "number" ? l.typeId === label : (l.label || "") === label));
    if (!hit) throw new Error(`No association label "${label}" from ${fromType} to ${toType}`);
    return { associationCategory: hit.category, associationTypeId: hit.typeId };
  });
}
// All labels of one record pair go in ONE call (a second labeled PUT replaced the first, 2026-11-23).
async function associate(fromType, fromId, toType, toId, labels = []) {
  const list = [labels].flat().filter((l) => l !== null && l !== undefined);
  if (!list.length) return hs("PUT", `/crm/v4/objects/${fromType}/${fromId}/associations/default/${toType}/${toId}`);
  return hs("PUT", `/crm/v4/objects/${fromType}/${fromId}/associations/${toType}/${toId}`, await labelSpecs(fromType, toType, list));
}
async function currentLabels(fromType, fromId, toType, toId) {
  const read = await hs("GET", `/crm/v4/objects/${fromType}/${fromId}/associations/${toType}`);
  return (read?.results || []).filter((r) => String(r.toObjectId) === String(toId))
    .flatMap((r) => (r.associationTypes || []).filter((t) => t.category === "USER_DEFINED" || t.label).map((t) => t.typeId));
}
// Every record of one type on a Case, with its labels (Map toId -> typeIds, unlabeled 187-style types included).
async function caseLabelPairs(caseId, toType) {
  const read = await hs("GET", `/crm/v4/objects/${TYPES.deal}/${caseId}/associations/${toType}`);
  return new Map((read?.results || []).map((r) => [String(r.toObjectId),
    (r.associationTypes || []).filter((t) => t.category === "USER_DEFINED" || t.label).map((t) => t.typeId)]));
}
// The per-Case label limits (userEnforcedMaxToObjectIds; sandbox 12/19: Primary BT 1 238, Primary BT 2 240 and Outgoing
// BT 1 244 allow ONE BT/RBT per Case). Map typeId -> max; read once per type pair.
const labelLimitCache = new Map();
async function labelLimits(fromType, toType) {
  const key = `${fromType}|${toType}`;
  if (!labelLimitCache.has(key)) {
    const res = await hs("GET", `/crm/v4/associations/definitions/configurations/${fromType}/${toType}`);
    labelLimitCache.set(key, new Map((res?.results || []).filter((c) => c.userEnforcedMaxToObjectIds).map((c) => [c.typeId, c.userEnforcedMaxToObjectIds])));
  }
  return labelLimitCache.get(key);
}
// 12/19 (E4-U1W part 2 stopped at 20:19Z: PUT Primary BT 2 on NY-W BT/RBT 1 while BT/RBT 2 still held it -> HTTP 400
// "associations are invalid"; the swap is a cycle, so no edit order avoids it). The writes of one Case label edit:
// first every limited label it adds is RELEASED from the other records holding it (each kept associated, unlabeled if
// nothing remains), then the pair is set. Pure: `pairs` is Map toId -> labels; returns the next pairs too, so the
// pre-flight can plan a whole part.
export function planLabelChange(kind, pairs, toId, labels, limits) {
  const id = String(toId);
  const before = pairs.get(id) ?? [];
  const after = kind === "setLabels" ? [...labels] : kind === "addLabels" ? [...new Set([...before, ...labels])] : before.filter((l) => !labels.includes(l));
  const next = new Map([...pairs].map(([k, v]) => [k, [...v]]));
  const releases = [];
  for (const label of after.filter((l) => limits.has(l) && !before.includes(l))) {
    const holders = [...next].filter(([k, v]) => k !== id && v.includes(label));
    for (const [k, v] of holders.slice(0, Math.max(0, holders.length + 1 - limits.get(label)))) {
      const rel = releases.find((r) => r.toId === k) ?? (releases.push({ toId: k, before: v, after: v }), releases.at(-1));
      rel.after = rel.after.filter((l) => l !== label);
      next.set(k, rel.after);
    }
  }
  next.set(id, after);
  return { before, after, releases, next };
}
// Case side: set exactly, add, or remove labels on one pair (DELETE the pair, then PUT what remains), after releasing
// any per-Case-limited label it takes from another record (planLabelChange).
async function changeLabels(kind, caseId, toType, toId, labels) {
  const plan = planLabelChange(kind, await caseLabelPairs(caseId, toType), toId, labels, await labelLimits(TYPES.deal, toType));
  for (const r of plan.releases) {
    await hs("DELETE", `/crm/v4/objects/${TYPES.deal}/${caseId}/associations/${toType}/${r.toId}`);
    await associate(TYPES.deal, caseId, toType, r.toId, r.after); // [] -> the default (unlabeled) association
  }
  if (kind === "addLabels") { await associate(TYPES.deal, caseId, toType, toId, labels); return plan; }
  await hs("DELETE", `/crm/v4/objects/${TYPES.deal}/${caseId}/associations/${toType}/${toId}`);
  if (plan.after.length) await associate(TYPES.deal, caseId, toType, toId, plan.after);
  return plan;
}

// The record's create time from a search result (createdAt, else the createdate properties).
const createdAtOf = (r) => r?.createdAt ?? r?.properties?.hs_createdate ?? r?.properties?.createdate;
async function searchEq(typeId, propertyName, value, properties = [propertyName]) {
  if (!value) return [];
  const res = await hs("POST", `/crm/v3/objects/${typeId}/search`, { filterGroups: [{ filters: [{ propertyName, operator: "EQ", value }] }], properties, limit: 10 });
  return res?.results ?? [];
}
async function searchAll(typeId, filterGroups, properties) {
  const out = [];
  let after;
  do {
    const res = await hs("POST", `/crm/v3/objects/${typeId}/search`, { filterGroups, properties, limit: 100, ...(after ? { after } : {}) });
    out.push(...(res?.results || []));
    after = res?.paging?.next?.after;
  } while (after && out.length < 2000);
  return out;
}

// ---- Creates-workflow date filter (G0-5; required-fields gap 7) ----
// The earliest create date each creates workflow accepts, read from its definition; null if not found.
// A rolling "create date is today" filter (IS_BETWEEN today inclusive and today + 1 day exclusive,
// as the sandbox creates workflows store it) accepts records created today: returns today's date.
function isRollingTodayFilter(node) {
  if (!node || typeof node !== "object") return false;
  const lower = node.lowerBoundTimePoint, upper = node.upperBoundTimePoint;
  if (node.operator === "IS_BETWEEN" && node.lowerBoundEndpointBehavior === "INCLUSIVE" &&
      lower?.indexReference?.referenceType === "TODAY" && !lower.offset &&
      upper?.indexReference?.referenceType === "TODAY" && upper.offset?.days === 1 &&
      Object.keys(upper.offset).length === 1) return true;
  return Object.values(node).some(isRollingTodayFilter);
}
export function createDateFilter(flow) {
  const text = JSON.stringify(flow ?? {});
  if (/"(?:createdate|hs_createdate)"/.test(text) && isRollingTodayFilter(flow)) return todayNewYork();
  const m = text.match(/"(?:createdate|hs_createdate)".*?"year":(\d+),"month":(\d+),"day":(\d+)/);
  if (!m) return null;
  return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]) + 1)).toISOString().slice(0, 10);
}
const { nyDate } = P;
const todayNewYork = () => nyDate(Date.now());
async function checkCreatesDateFilter(objects) {
  const today = todayNewYork();
  let ok = true;
  for (const object of objects) {
    const id = P.CREATES_WORKFLOWS[object];
    const flow = await hs("GET", `/automation/v4/flows/${id}`).catch(() => null);
    const from = createDateFilter(flow);
    const pass = flow?.isEnabled === true && from !== null && from <= today;
    ok &&= pass;
    line(pass ? "PASS" : "FAIL", `G0-5 creates workflow ${id} (${object}): ${flow ? `isEnabled ${flow.isEnabled}; accepts records created on or after ${from ?? "(date filter not readable: read it on the screen)"}` : "not readable"}; today ${today} (America/New_York)`);
  }
  return ok;
}

// ---- Decoys (guide exclusions): OPT-IN with --decoys (off by default) ----
// Revision 3 of the spec and the run sheet do not list these PATCHes (review 2a, confirmed 2); a default
// --e2e-sets --write writes only what the spec lists. With --decoys, the plan, the dry run and the
// pre-flight list every decoy PATCH before anything is written.
export const DECOYS = Object.freeze({
  // 12/16: total_hours_bt_12_work_schedule left out: calculated in HubSpot (sandbox GET), it cannot be PATCHed. Every
  // set Case holds its calculated value from the create body's hours anyway (CK-06 still compares total_hours_*).
  deal: ["n2_what_type_of_insurance", "ongoing_auth_period_start_date_f", "ongoing_auth_period_end_date_f", "care_coordinator_name"],
  bcba: ["credentialed_insurances__ny", "external_system_id", "dob"],
  bt: ["bt_to_rbt_path", "external_system_id"]
});
export const DECOY_RECORDS = Object.freeze({ deal: "deal", bcba: "bcba", bt1: "bt" }); // set record -> object
const decoyValues = (N) => ({ deal: { care_coordinator_name: `Azt Decoy Coordinator ${N}` }, bcba: { dob: "3/9/1975" }, bt: {} });
// The decoy values of one record, from the property definitions (GETs only): { planned: [{ name, value }], skipped,
// problems }. 12/16: a decoy HubSpot would refuse (missing, calculated, read-only, bad value) is a pre-flight STOP.
async function planDecoys(object, N) {
  const planned = [];
  const skipped = [];
  const problems = [];
  for (const name of DECOYS[object]) {
    const d = await propertyDef(OBJECT_TYPE[object], name);
    const value = !d ? null : decoyValues(N)[object][name] ?? (d.type === "enumeration" ? d.options?.[0]?.value : d.type === "date" || d.type === "datetime" ? "2030-01-01"
      : d.type === "number" ? "99" : d.type === "bool" ? "true" : `AzT decoy ${N}`);
    if (d && (value === undefined || value === null)) { skipped.push(`${name} (no option)`); continue; }
    const found = await valueProblems(OBJECT_TYPE[object], name, value ?? "", d);
    if (found.length) { problems.push(...found); continue; }
    planned.push({ name, value });
  }
  return { planned, skipped, problems };
}
async function setDecoys(object, id, { planned, skipped }) {
  const done = [];
  const refused = [...skipped];
  for (const { name, value } of planned) {
    try {
      await hs("PATCH", `/crm/v3/objects/${OBJECT_TYPE[object]}/${id}`, { properties: { [name]: value } });
      done.push(name);
    } catch (e) {
      refused.push(`${name} (HubSpot refused: ${e.message.slice(0, 80)})`);
    }
  }
  return { done, skipped: refused };
}

// A property history entry written by a workflow. HubSpot records sourceType AUTOMATION_PLATFORM with an
// enrolment id as sourceId ("enrollmentId:...;actionExecutionIndex:0"), never the workflow id (seen live
// 2026-11-26 on the creates and promote ticks), so the workflow id can only be matched when HubSpot gives it.
export const byWorkflow = (h, workflowId) =>
  String(h?.sourceId ?? "") === String(workflowId) || (h?.sourceType === "AUTOMATION_PLATFORM" && /^enrollmentId:/.test(String(h?.sourceId ?? "")));

// ---- Read-back ----
// 12/04 (rule 3, as Zeke changed it later on 12/04): the Care Coordinator mirrors hubspot_owner_id. What one owner
// read gives the C10 / B11 check: found (a deactivated owner too, read with ?archived=true: it is still sent), whether
// the names are the test names, and a SHA-256 of the email. Never a name or an address (pure).
// Ledger F-07d: also a SHA-256 of the full three-line value src sends (careCoordinatorValue), for every owner, so a
// non-test owner (the deactivated 53599323 included) is compared by hash, never by its lines.
export function ownerReadBack(owner) {
  if (!owner) return { status: "not_found", testNames: false, emailHash: null, valueHash: null };
  const testNames = owner.firstName === P.COORDINATOR_TEST_NAME.first && owner.lastName === P.COORDINATOR_TEST_NAME.last;
  const email = String(owner.email ?? "").trim();
  const value = careCoordinatorValue(owner).value;
  return { status: "owner", archived: Boolean(owner.archived), testNames, emailHash: testNames && email ? createHash("sha256").update(email).digest("hex") : null,
    valueHash: value ? createHash("sha256").update(value).digest("hex") : null };
}
// The owners the plan puts on test records (create, U1, E7-OWNER and the deactivation owner once filled), GET only.
async function readOwners() {
  const ids = [...new Set([P.OWNER_ID, P.OWNER_U1, P.OWNER_CHANGE, P.GATE.open["E7-OWNER.deactivateOwner"]].filter(Boolean).map(String))];
  const owners = {};
  for (const id of ids) {
    const owner = (await hs("GET", `/crm/v3/owners/${id}`)) ?? (await hs("GET", `/crm/v3/owners/${id}?archived=true`));
    owners[id] = ownerReadBack(owner);
    line(owners[id].status === "owner" ? "PASS" : "FAIL", `C10 / B11 owner ${id}: ${owners[id].status}${owners[id].archived ? " (deactivated: still sent, 12/04)" : ""}` +
      `${owners[id].testNames ? ", test names, email hash saved" : owners[id].status === "owner" ? ", not the test names (compared by hand)" : ""}`);
  }
  return owners;
}
const shown = (name, value) => (/email|phone/i.test(name) ? "<test value>" : JSON.stringify(value));
const showProps = (props) => Object.entries(props || {}).filter(([k]) => !k.startsWith("$")).map(([k, v]) => `${k}=${shown(k, v)}`).join(", ");
// A workflow-set value's history source: PASS when it was not written by this script's app (learned from
// a property the script itself wrote on the same record; spec 3.2 item 5).
// 12/16 (W1 BL6 diagnosis): a WORKFLOW_OWNED property (the payor labels) is written by a workflow through the SAME private
// app, so for it `writes` (P.workflowWriteProblem's context) replaces the source comparison: the value equals the plan,
// the write is later than the record's create and the property is not in the script's create / decoy body.
function sourceLine(row, label, history, ownSource, writes = null, valueOk = true) {
  const latest = [...(history ?? [])].sort((a, b) => String(b.timestamp).localeCompare(String(a.timestamp)))[0];
  if (!latest) return line("FAIL", `${row} ${label}: no value (the workflow did not set it)`);
  const src = `${latest.sourceType ?? "-"} ${latest.sourceId ?? ""}`.trim();
  if (writes) {
    const problem = bl6WriteProblem(history, writes, valueOk);
    return line(problem ? "FAIL" : "PASS", `${row} ${label}: ${problem ?? `set by a workflow at ${latest.timestamp} (${src}; after the create, not in the script's create body, value as planned)`}`);
  }
  const byScript = ownSource && src === ownSource;
  line(byScript ? "FAIL" : "PASS", `${row} ${label}: set by ${src}${byScript ? " = this script's own source (must be the workflow)" : ""}`);
}
// The timing judge for sourceLine (pure): the plan value first, then P.workflowWriteProblem on the property.
export function bl6WriteProblem(history, writes, valueOk = true) {
  if (!valueOk) return "the value differs from the plan (see the value line): not the planned workflow write";
  const problem = P.workflowWriteProblem(writes.property, history, writes);
  return problem ? `${problem} (same private app as the workflow: judged by timing)` : null;
}
// This record's own writes, for P.workflowWriteProblem (12/16): its create time (the earliest history entry of the
// properties read: the create-body writes), the create / decoy body names, and its push-log edits.
export function scriptWritesOf(t, history, property) {
  const times = Object.values(history ?? {}).flat().map((h) => h?.timestamp).filter((x) => Number.isFinite(Date.parse(x ?? ""))).sort();
  let body = [];
  try {
    body = t.record ? Object.keys(P.createValues(t.set)[t.record] ?? {}) : t.handmade ? Object.keys(P.handmadeProps(t.handmade) ?? {}) : [];
  } catch { body = []; }
  if (t.record && DECOY_RECORDS[t.record]) body.push(...(DECOYS[DECOY_RECORDS[t.record]] ?? []));
  const scriptEdits = (pushLog()?.entries ?? []).flatMap((x) => (x.edits ?? [])
    .filter((e) => String(e.hsId ?? "") === String(t.id) && e.status !== "refused")
    .map((e) => ({ push: x.push, time: e.time ?? x.at, props: e.props ?? [] })));
  return { property, createdAt: times[0] ?? null, createBody: body, scriptEdits };
}
const ownSourceOf = (history) => {
  const first = [...(history ?? [])].sort((a, b) => String(a.timestamp).localeCompare(String(b.timestamp)))[0];
  return first ? `${first.sourceType ?? "-"} ${first.sourceId ?? ""}`.trim() : null;
};

// ============================ --e2e-sets (spec 3.2) ============================
// Records in creation order: the Guardian Contact before the Case it feeds; the employees record first, each
// with its email, and no employee Contact (Zeke's correction of 2026-11-25: a sandbox workflow creates it).
export const SET_CREATE_ORDER = Object.freeze(["guardianContact", "bcba", "bcba2", "bt1", "bt2", "deal"]);
// The write-door opts of one set create (G0-15: case_status allowed on the Case create only when no workflow sets it).
const createOpts = (record, caseStatusSetByWorkflow = P.GATE.caseStatusSetByWorkflow) =>
  ({ allowedWorkflowProps: P.createAllowedWorkflowProps(P.objectOfRecord(record), caseStatusSetByWorkflow) });
// Pre-flight (review 2a must-fix 1): every planned write of a set through the same write-door rules hs()
// applies, with no network, before the first create. bodies: { record: create props }; decoys: { record:
// [{ name, value }] } (only with --decoys). Returns the refusals; [] = nothing the door would refuse.
export function setWritePreflight(setId, bodies, { caseStatusSetByWorkflow = P.GATE.caseStatusSetByWorkflow, decoys = {} } = {}) {
  const problems = [];
  for (const [record, props] of Object.entries(bodies)) {
    const type = OBJECT_TYPE[P.objectOfRecord(record)];
    for (const p of writeDoorProblems("POST", `/crm/v3/objects/${type}`, { properties: props }, createOpts(record, caseStatusSetByWorkflow))) problems.push(`${setId}/${record} create: ${p}`);
  }
  for (const [record, list] of Object.entries(decoys)) {
    const type = OBJECT_TYPE[DECOY_RECORDS[record]];
    for (const { name, value } of list) {
      for (const p of writeDoorProblems("PATCH", `/crm/v3/objects/${type}/0`, { properties: { [name]: value } })) problems.push(`${setId}/${record} decoy ${name}: ${p}`);
    }
  }
  return problems;
}
// The plan of one set: records, holds (GATE not read) and problems (guards, required fields).
// caseStatusSetByWorkflow: GATE G0-15 (a parameter for the offline tests only).
export function setPlan(setId, { gate = P.GATE, caseStatusSetByWorkflow = gate.caseStatusSetByWorkflow } = {}) {
  const v = P.createValues(setId);
  const holds = [];
  const payor = P.PAYOR_STATUS_PLAN(setId, gate)?.create ?? null;
  if (!payor) holds.push(`${P.gateHold("payorStatusPlan", setId, "create")} Target lists: ${JSON.stringify(P.CREDENTIAL_PLAN(setId))}.`);
  const deal = { ...v.deal };
  if (caseStatusSetByWorkflow === true) delete deal.case_status;
  else if (caseStatusSetByWorkflow === null) holds.push(P.gateHold("caseStatusSetByWorkflow"));
  const records = {
    guardianContact: v.guardianContact, bcba: { ...v.bcba, ...(payor ?? {}) }, bcba2: v.bcba2, bt1: v.bt1, bt2: v.bt2, deal
  };
  const problems = setWritePreflight(setId, records, { caseStatusSetByWorkflow });
  for (const record of P.pushedRecords(setId)) {
    for (const p of P.createRequirementProblems(P.objectOfRecord(record), records[record])) problems.push(`${setId}/${record}: required field: ${p}`);
  }
  // 12/15 (Zeke: create = Sandbox Test + the record's own trigger): the plan-wide Case and employee trigger guards.
  for (const p of P.createTriggerProblems()) problems.push(p);
  return { v, records, holds, problems };
}

function parseOnly(only) {
  if (!only) return [...P.SET_IDS];
  const ids = only.split(",").map((s) => s.trim());
  for (const id of ids) P.setById(id);
  return ids;
}

async function e2eSets({ offline, only, decoys = false }) {
  const setIds = parseOnly(only);
  const plans = Object.fromEntries(setIds.map((id) => [id, setPlan(id)]));
  console.log(`E2E sets ${setIds.join(", ")} (spec 3.2). Guardian Contact first, then the records; employees record first with their email, no employee Contact (a workflow makes it); ` +
    "date of birth in the create body of every Case and BCBA (BT/RBT: on its workflow-made Contact by --e2e-contact-dob); Send to Onboarding = true " +
    "in the create body of the webhook sets' BCBAs (NJ-B blank: Entered at E5.3 a, a webhook create, 12/15; BT/RBTs by E3-ENTER-W after their date); Case Entered blank " +
    "(E3-ENTER-W); no gate box, sandbox_test_field true, no Workday ID; every Case in its planned stage.");
  console.log(`Expected after E3: every employee create ends ${P.EMPLOYEE_CREATE_OUTCOME.status} with a blank last_sync_error (External System ID = ${P.EMPLOYEE_CREATE_OUTCOME.externalSystemId}; 148668 not sent while workday_id is blank).`);
  for (const [id, plan] of Object.entries(plans)) {
    const set = P.setById(id);
    console.log(`\n${id}: round ${set.round}, ${set.state}, created by ${set.createdBy}, pattern ${set.pattern}; stage ${set.stage} (${plan.v.deal.dealstage ?? "not read"}); proves ${set.proves.join(", ")}; records in order: ${SET_CREATE_ORDER.join(", ")}.`);
    console.log(`  Case ${plan.v.deal.dealname}; BCBA ${plan.v.bcba.bcba_name}; BT/RBT 1 ${plan.v.bt1.bt_name} (${plan.v.bt1.bt_rbt_type}); BT/RBT 2 ${plan.v.bt2.bt_name} (${plan.v.bt2.bt_rbt_type}${set.bt2Pushed ? ", pushed" : ", not pushed"}).`);
    console.log(`  Required fields (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md section 2): ${plan.problems.some((p) => /required field/.test(p)) ? "MISSING (below)" : "all present"}.`);
    for (const h of plan.holds) console.log(`  HOLD ${h}`);
    for (const p of plan.problems) line("FAIL", `guard ${p}`);
  }
  console.log(decoys
    ? `\nDecoys ON (--decoys; not in spec Revision 3): after each set's creates, one PATCH per property, value from its definition: ` +
      `${Object.entries(DECOY_RECORDS).map(([record, object]) => `${record} [${DECOYS[object].join(", ")}]`).join("; ")}.`
    : "\nDecoys off: no decoy PATCH is written (opt in with --decoys; E2.1 passes it: ledger F-33 / R55 / R83 / BC-R19).");
  // 12/16 (no smoke): the sets are named with --only; no NY-W-first gate.
  const orderProblem = P.setRunOrderProblem(only);
  if (offline) {
    if (orderProblem) console.log(`NOTE a live run of this selection is refused: ${orderProblem}`);
    return summary("e2e-sets", "offline");
  }
  if (orderProblem) { line("FAIL", `STOP (run order): ${orderProblem} Nothing is written.`); return summary("e2e-sets", "-"); }
  if (sameDayStop("e2e-sets", { allowMissing: true })) return undefined;
  if (Object.values(plans).some((p) => p.problems.length)) {
    line("FAIL", "a planned create is refused by the guards above: nothing is written (fix the plan module first).");
    return summary("e2e-sets", "-");
  }
  await confirmSandbox();
  // Required-fields gap 7: today must be inside the creates workflows' date filter.
  if (!(await checkCreatesDateFilter(["deal", "bcba", "bt"]))) {
    line("FAIL", "STOP (G0-5): a creates workflow would not enrol records created today. Nothing is written.");
    return summary("e2e-sets", "-");
  }
  // 12/16 (one read per object type): the stage pipeline, then every create body against its definitions and its
  // schema's required properties (no further call), before the fresh-record and unique-value searches.
  const pipeline = await hs("GET", "/crm/v3/pipelines/deals/default");
  const checked = {};
  const refusedByHubSpot = [];
  const uniqueEntries = [];
  for (const [id, plan] of Object.entries(plans)) {
    checked[id] = {};
    for (const [record, props] of Object.entries(plan.records)) {
      const typeId = OBJECT_TYPE[P.objectOfRecord(record)];
      checked[id][record] = await settable(typeId, props);
      checked[id][record].problems.push(...requiredPropertyProblems(await requiredPropertiesOf(typeId), checked[id][record], { label: `${id}/${record}` }));
    }
  }
  // Fresh records only: no saved set file and no existing record with a planned name or email. 12/16: these searches and
  // the unique-value ones below are batched, ONE search per object type and property for all sets.
  const freshChecks = Object.fromEntries(Object.entries(plans).map(([id, { v }]) => [id, [
      [TYPES.deal, "dealname", v.deal.dealname, "Case"], [TYPES.bcba, "bcba_name", v.bcba.bcba_name, "BCBA"],
      [TYPES.bcba, "bcba_name", v.bcba2.bcba_name, "BCBA 2"], [TYPES.bt, "bt_name", v.bt1.bt_name, "BT/RBT 1"],
      [TYPES.bt, "bt_name", v.bt2.bt_name, "BT/RBT 2"],
      // Record first: no record and no Contact may already hold a planned employee email (the workflow makes the Contact).
      [TYPES.bcba, "email", v.bcba.email, "BCBA email"], [TYPES.bt, "email", v.bt1.email, "BT/RBT 1 email"], [TYPES.bt, "email", v.bt2.email, "BT/RBT 2 email"],
      [TYPES.contact, "email", v.bcba.email, "Contact with the BCBA email"], [TYPES.contact, "email", v.bt1.email, "Contact with the BT/RBT 1 email"],
      [TYPES.contact, "email", v.bt2.email, "Contact with the BT/RBT 2 email"],
      [TYPES.contact, v.guardianKey, v.guardianContact[v.guardianKey], "Guardian Contact"]
    ]]));
  await prefetchHeld([...Object.values(freshChecks).flat().map(([typeId, prop, value]) => ({ typeId, prop, value })),
    ...Object.values(checked).flatMap((c) => Object.entries(c).map(([record, p]) => uniqueWanted(OBJECT_TYPE[P.objectOfRecord(record)], p)).flat())]);
  let hits = 0;
  let ignored = 0;
  for (const [id, checks] of Object.entries(freshChecks)) {
    const file = readJson(`round-${P.setById(id).round}.json`);
    if (file) { hits += 1; line("FAIL", `STOP: round-${P.setById(id).round}.json already exists (${file.set ?? "legacy"} ${file.createdAt ?? ""})`); }
    for (const [typeId, prop, value, label] of checks) {
      for (const r of await heldBy(typeId, prop, value)) {
        // Zeke 12/16: a record made before P.RUN_CUTOFF is outside this run (ignored, counted). An email match still
        // STOPs: the workflow would resolve the email to that old Contact (the run's emails carry P.RUN_TAG).
        if (prop !== "email" && P.beforeRunCutoff(createdAtOf(r))) { ignored += 1; continue; }
        hits += 1; line("FAIL", `STOP: ${id} ${label} already exists as ${r.id} (fresh records only)`);
      }
    }
  }
  if (ignored) console.log(`Fresh-record check: ${ignored} same-name record(s) made before the run cutoff ${P.RUN_CUTOFF} ignored (Zeke 12/16: not part of this run; ` +
    "a unique-value name is still checked below).");
  if (hits) console.log("A set already created today is left out with --only (for example --e2e-sets --only COW,NJW,NJB --decoys --write). The pre-flight below still runs; nothing is written.");
  // 12/04: every set Case is created in its planned stage (SETS[].stage), which must be in the default pipeline.
  const stageIds = new Set((pipeline?.stages || []).map((st) => String(st.id)));
  const badStage = Object.entries(plans).filter(([, plan]) => !stageIds.has(String(plan.records.deal.dealstage)) || P.EXCLUDED_CASE_STAGES.includes(plan.records.deal.dealstage));
  if (badStage.length) {
    line("FAIL", `C-5: planned stage not in the default pipeline or excluded: ${badStage.map(([id, plan]) => `${id} ${plan.records.deal.dealstage}`).join("; ")}. Nothing is written.`);
    return summary("e2e-sets", "-");
  }
  // 12/16 (W1 stop 2): every property of every create body against its definition and the schema's required
  // properties (above), and every unique value against the records that hold it, for ALL sets before the first create
  // of any (the Guardian included).
  for (const [id, plan] of Object.entries(plans)) {
    for (const record of Object.keys(plan.records)) {
      const typeId = OBJECT_TYPE[P.objectOfRecord(record)];
      for (const u of await uniqueProblems(typeId, checked[id][record])) checked[id][record].problems.push(u);
      uniqueEntries.push({ label: `${id}/${record}`, typeId, checked: checked[id][record] });
      console.log(`${id}/${record}: ${describe(checked[id][record])}`);
      for (const p of checked[id][record].problems) refusedByHubSpot.push(`${id}/${record} create ${p}`);
    }
  }
  refusedByHubSpot.push(...duplicateUniqueValues(uniqueEntries));
  // Review 2a finding 4: a required-for-create property HubSpot reports read-only is named.
  for (const [id, c] of Object.entries(checked)) {
    for (const [record, p] of Object.entries(c)) {
      for (const name of requiredDropped(P.objectOfRecord(record), p)) refusedByHubSpot.push(`${id}/${record} ${name} is required for the create but HubSpot reports it read-only`);
    }
  }
  // The decoy PATCHes (only with --decoys), planned now so that the pre-flight and the dry run list them.
  const decoyPlans = {};
  for (const id of decoys ? setIds : []) {
    decoyPlans[id] = {};
    for (const [record, object] of Object.entries(DECOY_RECORDS)) {
      decoyPlans[id][record] = await planDecoys(object, plans[id].v.N);
      console.log(`${id}/${record} decoy PATCHes: ${decoyPlans[id][record].planned.map((d) => `${d.name}=${shown(d.name, d.value)}`).join(", ") || "none"}` +
        `${decoyPlans[id][record].skipped.length ? `; not written: ${decoyPlans[id][record].skipped.join(", ")}` : ""}`);
      for (const p of decoyPlans[id][record].problems) refusedByHubSpot.push(`${id}/${record} decoy ${p}`);
    }
  }
  for (const p of refusedByHubSpot) line("FAIL", `pre-flight: HubSpot would refuse ${p}`);
  // Pre-flight (review 2a must-fix 1): every planned write through the write door before the first create.
  const refused = setIds.flatMap((id) => setWritePreflight(id, Object.fromEntries(Object.entries(checked[id]).map(([r, p]) => [r, p.set])),
    { decoys: Object.fromEntries(Object.entries(decoyPlans[id] ?? {}).map(([r, d]) => [r, d.planned])) }));
  for (const p of refused) line("FAIL", `pre-flight: the write door would refuse ${p}`);
  if (hits || refusedByHubSpot.length || refused.length) { console.log("STOP before the first create (no Guardian either). Nothing was written."); return summary("e2e-sets", "-"); }
  line("PASS", `pre-flight: every planned write of ${setIds.join(", ")} (${decoys ? "creates and decoys" : "creates; no decoys"}) passes its HubSpot property definitions ` +
    "(exists, writable, valid option / number / date / phone, schema-required present, unique value not held) and the write door.");
  const held = Object.entries(plans).filter(([, p]) => p.holds.length);
  if (held.length) {
    line(run.write ? "FAIL" : "SKIP", `HOLD: ${held.map(([id]) => id).join(", ")} cannot be written until the gate reads above are filled in the plan module GATE. ${run.write ? "Nothing was written." : ""}`);
    if (run.write) return summary("e2e-sets", "-");
  }
  if (!run.write) {
    console.log("\nDry run: nothing was written. Re-run with --write.");
    return summary("e2e-sets", "plan");
  }
  runStart({ create: true });
  for (const id of setIds) await createSet(id, plans[id], checked[id], decoyPlans[id] ?? null);
  console.log("\nWaiting 60 s for the employee-Contact workflow, the Guardian syncs and the payor workflow, then reading back...");
  await new Promise((r) => setTimeout(r, 60000));
  for (const id of setIds) await readBackSet(id);
  console.log(`\nLinks: ${ROUNDS_DIR}/${LINKS_FILE}. Entered is blank on every record; E3-ENTER-W enters them.`);
  return summary("e2e-sets", "write");
}

// Creates one set, saving its set file after every record (finding S2).
// decoyPlans: { record: planDecoys(...) } with --decoys, else null (no decoy PATCH).
async function createSet(setId, plan, checked, decoyPlans = null) {
  const set = P.setById(setId);
  const file = `round-${set.round}.json`;
  const out = { round: set.round, set: setId, state: set.state, createdBy: set.createdBy, pattern: set.pattern, btType: set.btType,
    bt2Pushed: set.bt2Pushed, createdAt: new Date().toISOString(), workdayLater: set.workday, ids: {} };
  const save = () => writeJson(file, out);
  for (const record of SET_CREATE_ORDER) {
    const object = P.objectOfRecord(record);
    out.ids[record] = await createTracked(object, checked[record].set, setId, record, createOpts(record));
    save();
  }
  await associate(TYPES.deal, out.ids.deal, TYPES.contact, out.ids.guardianContact, [P.ASSOC.parentGuardian]);
  for (const record of ["bcba", "bcba2", "bt1", "bt2"]) {
    await associate(TYPES.deal, out.ids.deal, OBJECT_TYPE[P.objectOfRecord(record)], out.ids[record], plan.v.associations[record]);
  }
  if (decoyPlans) {
    out.decoys = {};
    for (const [record, object] of Object.entries(DECOY_RECORDS)) out.decoys[record] = await setDecoys(object, out.ids[record], decoyPlans[record]);
    save();
  }
  appendPushLogOnce({ push: "E2-SETS", part: setId, at: out.createdAt,
    edits: Object.entries(out.ids).map(([record, hsId]) => ({ idx: record, row: "E2.1", target: `${setId}.${record}`, hsId, props: [], time: out.createdAt })) });
  console.log(`${setId}: created and saved to ${file}.`);
}

// Record first (Zeke 2026-11-25): the employee Contact is made by a sandbox workflow from the record, not by this
// script. PASS when a Contact associated to the record holds the planned email. A missing one is a NOTE and a FAIL
// line that does NOT stop E3-ENTER-W (the CentralReach create does not need the Contact). Reads only; no address printed.
async function workflowContactCheck(row, label, typeId, id, want) {
  const assoc = await hs("GET", `/crm/v4/objects/${typeId}/${id}/associations/${TYPES.contact}`);
  const contactIds = (assoc?.results ?? []).map((r) => String(r.toObjectId));
  for (const cid of contactIds) {
    const c = await hs("GET", `/crm/v3/objects/${TYPES.contact}/${cid}?properties=email`);
    if (String(c?.properties?.email ?? "").trim().toLowerCase() === want.toLowerCase()) {
      return line("PASS", `${row} ${label}: Contact ${cid} (made by the workflow, not this script) is associated and holds the same email`);
    }
  }
  console.log(`NOTE ${label}: ${contactIds.length} associated Contact(s), none with the planned email after 60 s.`);
  line("FAIL", `${row} ${label}: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; ` +
    "the CentralReach create does not depend on the Contact; read again with --e2e-readback)");
}

// After 60 s: the employee emails the script wrote and the workflow-made employee Contacts (record first),
// credentials (G0-12), coordinator, active cases, each with its history source. A blank required field stops
// E3-ENTER-W for that record.
async function readBackSet(setId) {
  const set = P.setById(setId);
  const file = `round-${set.round}.json`;
  const out = readJson(file);
  const v = P.createValues(setId);
  const report = {};
  const read = async (object, id, names, history) => hs("GET", `/crm/v3/objects/${OBJECT_TYPE[object]}/${id}?properties=${names.join(",")}&propertiesWithHistory=${history.join(",")}`);
  // 12/02 Zeke (Q-058): ucaba_email_address (the CentralReach primary email) and personal_email are read back too: the sandbox
  // workflow "BCBA - Work Email Becomes Primary" may move `email` / `personal_email` when ucaba_email_address is set.
  const bcba = await read("bcba", out.ids.bcba, ["email", "ucaba_email_address", "personal_email", "date_of_birth", "hubspot_owner_id", ...P.CONTACT_FED.bcba, ...P.CREDENTIAL_PROPERTIES],
    ["first_name", "email", "ucaba_email_address", "personal_email", ...P.CREDENTIAL_PROPERTIES]);
  const own = ownSourceOf(bcba?.propertiesWithHistory?.first_name);
  const bp = bcba?.properties ?? {};
  const emailOk = String(bp.email ?? "").trim().toLowerCase() === v.bcba.email.toLowerCase();
  line(emailOk ? "PASS" : "FAIL", `B4 ${setId}/bcba hs:${out.ids.bcba} email ${emailOk ? "holds the planned value (written by the script at create)" : "is blank or differs from the planned value (it was in the create body; a webhook-set employee is already sent to CentralReach: report it)"}`);
  for (const [row, name] of [["B4", "ucaba_email_address"], ["B9", "personal_email"]]) { // 12/02 Zeke (Q-058)
    const ok = String(bp[name] ?? "").trim().toLowerCase() === v.bcba[name].toLowerCase();
    line(ok ? "PASS" : "FAIL", `${row} ${setId}/bcba hs:${out.ids.bcba} ${name} ${ok ? "holds the planned value (written by the script at create)" : "is blank or differs from the planned value (\"BCBA - Work Email Becomes Primary\" may have moved it; history below) (it was in the create body; a webhook-set employee is already sent to CentralReach: report it), ask Zeke"}`);
    if (!ok) console.log(`NOTE ${setId}/bcba ${name} last set by ${ownSourceOf([...(bcba?.propertiesWithHistory?.[name] ?? [])].sort((x, y) => String(y.timestamp).localeCompare(String(x.timestamp))).slice(0, 1)) ?? "-"}`);
  }
  // 12/04 (rule 4): the BCBA date of birth written at create (blank is an error before the create).
  const dobOk = P.textDateToIso(bp.date_of_birth) !== null && P.textDateToIso(bp.date_of_birth) === P.textDateToIso(v.bcba.date_of_birth);
  line(dobOk ? "PASS" : "FAIL", `B5 ${setId}/bcba hs:${out.ids.bcba} date_of_birth ${dobOk ? "holds the planned date" : "is blank or differs from the planned date (it was in the create body; a webhook-set employee is already sent to CentralReach: report it)"}`);
  await workflowContactCheck("B4", `${setId}/bcba hs:${out.ids.bcba}`, TYPES.bcba, out.ids.bcba, v.bcba.email);
  for (const f of P.CONTACT_FED.bcba) if (!bp[f]) console.log(`NOTE ${setId}/bcba ${f} blank after 60 s (a property sync from the workflow-made Contact, optional)`);
  const credentialOptions = Object.fromEntries(P.CREDENTIAL_PROPERTIES.map((p) => [p, String(bp[p] ?? "").split(";").map((o) => o.trim()).filter(Boolean)]));
  const plan = P.CREDENTIAL_PLAN(setId);
  const stops = []; // review 2a note 5: the BL6 failures, printed as one STOP line below (no extra call)
  for (const p of P.CREDENTIAL_PROPERTIES) {
    const same = [...credentialOptions[p]].sort().join(";") === [...plan[p]].sort().join(";");
    if (!same) stops.push(`BL6 ${p}`);
    line(same ? "PASS" : "FAIL", `BL6 ${setId}/bcba hs:${out.ids.bcba} ${p} ${same ? "holds the planned options (payor workflow)" : "differs from CREDENTIAL_PLAN (G0-12; the options read back are saved)"}`);
    // 12/16 (W1 BL6 diagnosis): judged by timing, not by source (the payor workflow writes with the script's app).
    const created = [...(bcba?.propertiesWithHistory?.first_name ?? [])].map((h) => h.timestamp).sort()[0] ?? null;
    if (plan[p].length) sourceLine("BL6", `${setId}/bcba ${p} history`, bcba.propertiesWithHistory?.[p], own,
      { property: p, createdAt: created, createBody: [...Object.keys(v.bcba), ...DECOYS.bcba], scriptEdits: [] }, same);
  }
  report.bcba = { ownerId: bp.hubspot_owner_id ?? "" };
  for (const record of ["bt1", "bt2"]) {
    const r = await read("bt", out.ids[record], ["email", "date_of_birth", ...P.CONTACT_FED.bt, "active_cases_count"], ["first_name", "email", "active_cases_count"]);
    const p = r?.properties ?? {};
    // Zeke 12/04 (Message D): the BT/RBT date of birth. Via its Contact (P.BTRBT_DOB_VIA_CONTACT): arrives after --e2e-contact-dob.
    const plannedDob = v[record].date_of_birth ?? v.employeeContactDob[record];
    const btDob = P.textDateToIso(p.date_of_birth) !== null && P.textDateToIso(p.date_of_birth) === P.textDateToIso(plannedDob);
    if (P.BTRBT_DOB_VIA_CONTACT && !btDob) console.log(`NOTE T2 ${setId}/${record} hs:${out.ids[record]} date_of_birth not there yet: run --e2e-contact-dob --only ${setId} --write before E3-ENTER-W`);
    else line(btDob ? "PASS" : "FAIL", `T2 ${setId}/${record} hs:${out.ids[record]} date_of_birth ${btDob ? "holds the planned date" : "is blank or differs from the planned date"}`);
    const ok = String(p.email ?? "").trim().toLowerCase() === v[record].email.toLowerCase();
    line(ok ? "PASS" : "FAIL", `T2 ${setId}/${record} hs:${out.ids[record]} email ${ok ? "holds the planned value (written by the script at create)" : "is blank or differs from the planned value (it was in the create body; a webhook-set employee is already sent to CentralReach: report it)"}`);
    await workflowContactCheck("T2", `${setId}/${record} hs:${out.ids[record]}`, TYPES.bt, out.ids[record], v[record].email);
    for (const f of P.CONTACT_FED.bt) if (!p[f]) console.log(`NOTE ${setId}/${record} ${f} blank after 60 s (a property sync from the workflow-made Contact, optional)`);
    const count = p.active_cases_count;
    report[record] = { activeCasesCount: count === undefined || count === null || count === "" ? null : String(count) };
  }
  const deal = await read("deal", out.ids.deal, [...P.CONTACT_FED.deal, "case_status", "staffing_status", "dealstage", "hubspot_owner_id"], ["dealname"]);
  report.deal = { ownerId: deal?.properties?.hubspot_owner_id ?? "" };
  // 12/04: a stage on every test Case (the planned one), so its stage labels are checked.
  const stageOk = String(deal?.properties?.dealstage ?? "") === String(v.deal.dealstage ?? "");
  line(stageOk ? "PASS" : "FAIL", `BR19 ${setId}/deal hs:${out.ids.deal} dealstage ${stageOk ? "holds the planned stage" : "differs from the planned stage (a workflow moved it?)"}`);
  // 12/04 (rule 3): the Care Coordinator comes from the owner (owners API), read here for every planned owner.
  const owners = await readOwners();
  if (stops.length) {
    // Zeke 12/04: the employees carried Send to Onboarding = true in their create body, so this read-back no longer runs
    // before their create signal: a BL6 FAIL here means CentralReach was created without those credential labels (they
    // follow on the next update). The Case is still entered only after it (E3-ENTER-W).
    console.log(`STOP before E3 for ${setId}: ${stops.join(", ")} failed above (G0-12). Do not run E3-ENTER-W for this set until --e2e-readback shows them PASS; ` +
      "the employees were already sent at create: report the BL6 labels CentralReach got.");
  }
  for (const f of P.CONTACT_FED.deal) if (!deal?.properties?.[f]) console.log(`NOTE ${setId}/deal ${f} blank after 60 s (Contact-fed, optional)`);
  writeJson(file, { ...out, credentialOptions, report, owners, readBackAt: new Date().toISOString() });
  // Zeke 12/04: the employees created with Send to Onboarding = true: the S1 stop, after the create.
  for (const record of ["bcba", "bt1", "bt2"].filter((x) => P.pushedRecords(setId).includes(x) && v[x][P.ENTRY.bcba] === P.EMPLOYEE_ENTRY_YES)) {
    await createSignalChecks(P.objectOfRecord(record), out.ids[record], `${setId}-${record}`, out.createdAt);
  }
}
// The S1 stop for a record created with its create signal in the body (Zeke 12/04): an integration run was seen. It
// replaces the after-Entered check for those records. A FAIL is printed; nothing more is written for that record by
// this script. 12/15 (Zeke Messages 6, 7): no wait for the creates-box tick (no longer the create gate).
async function createSignalChecks(object, id, row, sinceIso) {
  await waitForRunSeen(object, id, row, sinceIso);
}

// --e2e-readback [--only <SETS>] (read-only): the same read-back again, for sets already created (a workflow
// slower than 60 s). Nothing is written to HubSpot; the set file gets the new read-back.
async function e2eReadback({ only }) {
  await confirmSandbox();
  for (const id of parseOnly(only)) {
    if (readJson(`round-${P.setById(id).round}.json`)?.set !== id) { line("SKIP", `${id}: not created in this run`); continue; }
    await readBackSet(id);
  }
  return summary("e2e-readback", only ?? "all");
}

// ============================ --e2e-handmade (spec 3.3) ============================
// Review 12/04 (S7): a create body with workday_id (HM-DUPWD) is under the same SU-9 gate as a push (S3): HELD
// until today's SU-9 PASS lists the value (`su9`, `now`: parameters for the offline tests).
export function handmadePlan(key, { su9 = readJson(P.SU9_FILE), now = Date.now() } = {}) {
  const h = P.HANDMADE[key];
  const props = P.handmadeProps(key);
  // QP 3.3 item 4: WALK-C keeps its case_status (QO), passed through P.createAllowedWorkflowProps like a set Case.
  const except = h.keepCaseStatus ? P.createAllowedWorkflowProps(h.object) : [];
  // Zeke 12/17: a record-gate negative (CK-22, TK-02) is checked against the create guard's one allowance, by its key.
  const recordGateNegative = P.isRecordGateNegative(key) ? key : null;
  const problems = [...P.writeViolations(props, { atCreate: true, object: h.object, recordGateNegative }), ...P.workflowOwnedViolations(h.object, props, { except }),
    ...(h.object === "deal" ? P.caseCreateEntryProblems(props) : []), ...(h.object === "deal" ? [] : P.employeeCreateEntryProblems(props)),
    ...P.createTriggerProblems()];
  const expectsMissing = h.expectsMissing?.fields ?? [];
  if (!h.copiesFrom) {
    for (const p of P.createRequirementProblems(h.object, props, { expectsMissing, stageId: props.dealstage, workdayAtCreate: Boolean(h.workdayAtCreate), bcbaEmailFallback: Boolean(h.bcbaEmailFallback) })) problems.push(`required field: ${p}`);
  }
  const holds = [h.hold, h.stage && P.STAGES[h.stage] === null ? P.gateHold("stages", h.stage) : null,
    ...P.workdayWriteProblems(props, su9, now).map((x) => `SU-9 (S3): ${x}`)].filter(Boolean);
  return { key, h, props, problems, holds };
}

// 12/15 (Zeke Q12-3): no hand-made record is PENDING ZEKE; one that still carries `pendingZeke` is refused (no flag).
export function handmadePendingRefusals(keys) {
  return keys.filter((k) => P.HANDMADE[k]?.pendingZeke)
    .map((k) => `${k} carries pendingZeke ${P.HANDMADE[k].pendingZeke}: not created (12/15: no PENDING ZEKE record; the flag is removed).`);
}
async function e2eHandmade({ offline, only }) {
  // Ruling d: approved exceptions are never created (not held: dropped).
  // Zeke 12/16: a withdrawn record (SIG-C-B) is never re-created.
  const keys = only ? only.split(",") : Object.keys(P.HANDMADE).filter((k) => !P.HANDMADE[k].onlyOnRequest && !P.HANDMADE[k].exception && !P.HANDMADE[k].withdrawn);
  for (const key of keys) if (!P.HANDMADE[key]) throw new Error(`Unknown hand-made key ${key}. Known: ${Object.keys(P.HANDMADE).join(", ")}`);
  const pending = handmadePendingRefusals(keys);
  if (pending.length) throw new Error(pending.join(" "));
  for (const key of keys) if (P.HANDMADE[key].exception) throw new Error(`${key} is an approved EXCEPTION (${P.HANDMADE[key].exception}): never created.`);
  const plans = keys.map((k) => handmadePlan(k));
  for (const { key, h, props, problems, holds } of plans) {
    console.log(`${key} (${h.object}, set ${h.set}, row ${h.row}, proves ${(h.proves ?? []).join(", ") || "-"}): ${props[P.NAME_PROPERTY[h.object]]}; ${h.object === "deal" ? "" : "record first, its own email, no Contact; "}` +
      `differs: ${showProps(h.extra ?? {}) || (h.stage ? `stage ${h.stage}` : "none")}` +
      `${h.expectsMissing ? `; expectsMissing ${h.expectsMissing.fields.join(", ")} -> ${h.expectsMissing.outcome}` : ""}${h.copiesFrom ? "; values copied from the NJ-W BT/RBT 2 record by a HubSpot read" : ""}`);
    for (const x of holds) console.log(`  HOLD ${x}`);
    for (const p of problems) line("FAIL", `guard ${key}: ${p}`);
  }
  if (offline) return summary("e2e-handmade", "offline");
  // Final-pass review (should-fix 3): hand-made records are created by name, step by step (`--only <keys>`), never all at once.
  if (sameDayStop("e2e-handmade")) return undefined;
  if (!only) {
    line("FAIL", `STOP (run order): give --only <keys>: the hand-made records are created by the step that uses them (E3-ENTER-HM: ${["CO-30", "X01-4", "X01-4b", "X01-4c", "X01-4d", "Q8-4b-T", "DOB-B", "DOB-T", "LV-32a", "PH-NY-B", "PH-CO-B", "EM-BAD-B", "DOB-U-B", "R20-T"].join(",")}; ` +
      "the others before their push). Nothing is written.");
    return summary("e2e-handmade", "-");
  }
  // 12/16 (Zeke: "No smoke test from here on out"): a hand-made record with Send to Onboarding = true at create no longer
  // waits for E3-NYW.
  if (run.fail) return summary("e2e-handmade", "-");
  await confirmSandbox();
  const objects = [...new Set(plans.map((p) => p.h.object))];
  if (!(await checkCreatesDateFilter(objects))) { line("FAIL", "STOP (G0-5). Nothing is written."); return summary("e2e-handmade", "-"); }
  const pipeline = await hs("GET", "/crm/v3/pipelines/deals/default");
  const firstStage = [...(pipeline?.stages || [])].sort((a, b) => a.displayOrder - b.displayOrder)[0];
  const saved = readJson(HANDMADE_FILE) ?? { ids: {} };
  const ready = [];
  const uniqueEntries = [];
  // 12/16 (few calls): every name and unique value of the step searched up front, ONE search per object type and
  // property (prefetchHeld); the definitions and schemas are one read per object type.
  const runnable = plans.filter((p) => !p.holds.length);
  const nameWanted = runnable.map(({ h, props }) => ({ typeId: OBJECT_TYPE[h.object], prop: P.NAME_PROPERTY[h.object], value: props[P.NAME_PROPERTY[h.object]] }));
  const uniqueAhead = [];
  for (const { h, props } of runnable) {
    if (!h.copiesFrom) uniqueAhead.push(...uniqueWanted(OBJECT_TYPE[h.object], await settable(OBJECT_TYPE[h.object], props)));
    if (h.guardian) uniqueAhead.push(...uniqueWanted(TYPES.contact, await settable(TYPES.contact, h.guardian)));
  }
  await prefetchHeld([...nameWanted, ...uniqueAhead]);
  for (const plan of runnable) {
    const { key, h, props } = plan;
    if (saved.ids[key]) { line("FAIL", `STOP: ${key} already exists as ${saved.ids[key]} (${HANDMADE_FILE})`); continue; }
    for (const r of await heldBy(OBJECT_TYPE[h.object], P.NAME_PROPERTY[h.object], props[P.NAME_PROPERTY[h.object]])) line("FAIL", `STOP: ${key} name already held by ${r.id}`);
    // 12/04: the planned stage (the row's own, else the set's); the pipeline's first stage only if none is planned.
    let full = h.object === "deal" ? { ...props, dealstage: props.dealstage || firstStage.id } : { ...props };
    if (h.copiesFrom) {
      // Record first: the record's own values, email included (the Contact-synced fields are read-only: not copied).
      const src = readJson(`round-${P.setById(h.copiesFrom.set).round}.json`)?.ids ?? {};
      if (!src[h.copiesFrom.record]) { line("FAIL", `${key}: the ${h.copiesFrom.set} ${h.copiesFrom.record} is not created yet`); continue; }
      const recNames = ["first_name", "last_name", "email", "home_apt", "location", "bt_rbt_type", "street_address__work_", "apartment__work", "city__work_", "state__work_", "postal_code__work_"];
      const rec = (await verifyTarget("bt", src[h.copiesFrom.record], { extra: recNames })) ?? {};
      full = { ...full, ...Object.fromEntries(recNames.filter((n) => rec[n]).map((n) => [n, rec[n]])) };
    }
    // 12/16 (W1 stop 2): every property against its definition and every unique value against HubSpot, the
    // Guardian body too, before the first create of the step.
    const p = await settable(OBJECT_TYPE[h.object], full);
    p.problems.push(...requiredPropertyProblems(await requiredPropertiesOf(OBJECT_TYPE[h.object]), p, { label: key }));
    p.problems.push(...(await uniqueProblems(OBJECT_TYPE[h.object], p)));
    uniqueEntries.push({ label: key, typeId: OBJECT_TYPE[h.object], checked: p });
    console.log(`${key}: ${describe(p)}`);
    for (const x of p.problems) line("FAIL", `pre-flight: HubSpot would refuse ${key} create ${x}`);
    for (const name of requiredDropped(h.object, p)) line("FAIL", `STOP: ${key} ${name} is required for the create but HubSpot reports it read-only.`);
    if (h.guardian) {
      const g = await settable(TYPES.contact, h.guardian);
      g.problems.push(...requiredPropertyProblems(await requiredPropertiesOf(TYPES.contact), g, { label: `${key}-guardian` }));
      g.problems.push(...(await uniqueProblems(TYPES.contact, g)));
      uniqueEntries.push({ label: `${key}-guardian`, typeId: TYPES.contact, checked: g });
      for (const x of g.problems) line("FAIL", `pre-flight: HubSpot would refuse ${key}-guardian create ${x}`);
    }
    ready.push({ key, h, p });
  }
  for (const x of duplicateUniqueValues(uniqueEntries)) line("FAIL", `pre-flight: HubSpot would refuse ${x}`);
  if (!run.fail) line("PASS", `pre-flight: every create property of ${ready.map((r) => r.key).join(", ")} passes its HubSpot definition ` +
    "(exists, writable, valid option / number / date / phone, schema-required present, unique value not held).");
  else console.log("STOP before the first create of the step (no Guardian either). Nothing was written.");
  if (run.fail) return summary("e2e-handmade", "-");
  if (!run.write) { console.log("\nDry run: nothing was written. Entered stays blank on every hand-made record (Send to Onboarding = true only where the row creates with it)."); return summary("e2e-handmade", "plan"); }
  for (const { key, h, p } of ready) {
    if (h.guardian) {
      saved.ids[`${key}-guardian`] = await createTracked("contact", h.guardian, `HM ${key}`, "guardianContact");
      writeJson(HANDMADE_FILE, { ...saved, updatedAt: new Date().toISOString() });
    }
    const createdAt = new Date().toISOString();
    saved.ids[key] = await createTracked(h.object, p.set, `HM ${key}`, h.object, { ...(h.keepCaseStatus ? { allowedWorkflowProps: P.createAllowedWorkflowProps(h.object) } : {}),
      ...(P.isRecordGateNegative(key) ? { recordGateNegative: key } : {}) });
    writeJson(HANDMADE_FILE, { ...saved, updatedAt: new Date().toISOString() });
    if (h.guardian) await associate(TYPES.deal, saved.ids[key], TYPES.contact, saved.ids[`${key}-guardian`], [P.ASSOC.parentGuardian]);
    // Zeke 12/04: a hand-made record created with Send to Onboarding = true gets the S1 stop after its create.
    if (h.entryAtCreate) await createSignalChecks(h.object, saved.ids[key], h.row, createdAt);
  }
  console.log(`Hand-made records saved in ${HANDMADE_FILE} (Entered blank unless the row creates with it, no gate box). Links above and in ${LINKS_FILE}. ` +
    "Hand-made BT/RBTs get their date of birth by --e2e-contact-dob before their Entered push (Zeke 12/04).");
  return summary("e2e-handmade", only ?? "all");
}

// ============================ --assoc-limit raise|restore (FZ-5 = a; ledger F-10) ============================
// The one association-limit write: Case -> BCBA Supervising 247 only, to the raised or the restored value only. The
// raise needs Zeke's yes at the step (P.FZ5_YES_FLAG); the restore to 1 needs only --write. Refused by the door otherwise.
export function assocLimitProblems(body, opts = {}) {
  const L = P.SUPERVISING_LIMIT;
  const inputs = body?.inputs ?? [];
  const one = inputs.length === 1 ? inputs[0] : null;
  const value = one?.maxToObjectIds;
  return [!opts.assocLimit && "association limit refused: only --assoc-limit writes it",
    !one && "association limit refused: exactly one input",
    one && (Number(one.typeId) !== L.typeId || one.category !== L.category) && `association limit refused: only ${L.category} ${L.typeId} (Case -> BCBA Supervising)`,
    one && ![L.raised, L.restored].includes(value) && `association limit refused: maxToObjectIds ${value} is neither ${L.raised} (raise) nor ${L.restored} (restore)`,
    one && value === L.raised && !opts.zekeYes && `association limit refused: the raise needs Zeke's yes at the step (${P.FZ5_YES_FLAG})`].filter(Boolean);
}
async function assocLimit({ limitAction, zekeYes, offline }) {
  const L = P.SUPERVISING_LIMIT;
  if (!["raise", "restore"].includes(limitAction)) throw new Error("--assoc-limit takes raise or restore.");
  const want = limitAction === "raise" ? L.raised : L.restored;
  const body = { inputs: [{ category: L.category, typeId: L.typeId, maxToObjectIds: want }] };
  if (limitAction === "raise" && !zekeYes) {
    console.log(`FZ-5: this raises the Case -> BCBA Supervising ${L.typeId} association limit to ${want} in sandbox ${SANDBOX_PORTAL} ` +
      `(set back to ${L.restored} after E7-RULES-b). Ask Zeke for his yes at this step, then re-run with ${P.FZ5_YES_FLAG} --write.`);
    line("SKIP", "FZ-5 raise: no yes given (nothing written)");
    return summary("assoc-limit", limitAction);
  }
  for (const p of assocLimitProblems(body, { assocLimit: true, zekeYes })) line("FAIL", p);
  if (run.fail) return summary("assoc-limit", limitAction);
  if (offline) { console.log(`Would POST ${L.path}/batch/update maxToObjectIds ${want}, then GET ${L.path} to read it back.`); return summary("assoc-limit", "plan"); }
  if (sameDayStop("assoc-limit")) return undefined;
  await confirmSandbox();
  const limitOf = (cfg) => (cfg?.results ?? []).find((r) => Number(r.typeId) === L.typeId && r.category === L.category)?.maxToObjectIds;
  console.log(`FZ-5 before: Supervising ${L.typeId} limit ${limitOf(await hs("GET", L.path)) ?? "not set (unlimited) or not readable"}`);
  if (!run.write) { console.log(`Dry run: the limit would be set to ${want}.`); return summary("assoc-limit", limitAction); }
  try {
    await hs("POST", `${L.path}/batch/update`, body, { assocLimit: true, zekeYes });
  } catch (e) {
    line("FAIL", `FZ-5 ${limitAction}: ${e.message}${limitAction === "raise" ? " -> the two-Supervising legs (CO-4, LV-05) are UNIT-ONLY (FZ-5 b)" : " -> set it back to 1 by hand (Zeke)"}`);
    return summary("assoc-limit", limitAction);
  }
  const after = limitOf(await hs("GET", L.path));
  line(after === want ? "PASS" : "FAIL", `FZ-5 ${limitAction}: Supervising ${L.typeId} limit read back ${after ?? "not set"} (want ${want})`);
  return summary("assoc-limit", limitAction);
}

// ============================ --e2e-archive (Zeke QQ; ledger QQ-1, R85) ============================
// Archives a negative test record right after its check (inside the 10-minute backup wait for CR-400). Refused: a key
// that is not a negative test record, a record not in this run's hand-made file, a record the S1 read refuses (marker,
// created this run), and a record that holds a CentralReach ID (then it was created in CentralReach: not negative, kept).
// Zeke 12/16: a withdrawn record (P.isWithdrawnRecord: SIG-C-B, not a real path) is archived although it holds a
// CentralReach ID; only the HubSpot record goes to the recycle bin, its CentralReach employee is left as is.
export function archiveRefusals(key, savedId, crId) {
  const withdrawn = P.isWithdrawnRecord(key);
  return [!P.HANDMADE[key] && `${key}: not a hand-made record`,
    P.HANDMADE[key] && !withdrawn && !P.isNegativeTestRecord(key) && `${key}: not a negative test record (archive is for ${P.NEGATIVE_TEST_RECORDS.join(", ")}, ` +
      `and the withdrawn ${P.WITHDRAWN_RECORDS.join(", ")})`,
    !savedId && `${key}: not created in this run (${HANDMADE_FILE})`,
    !withdrawn && String(crId ?? "").trim() && `${key}: holds a CentralReach ID (${P.CR_ID_PROPERTY[P.HANDMADE[key]?.object]}): it was created in CentralReach, so it is kept`].filter(Boolean);
}
async function e2eArchive({ only, offline }) {
  if (!only) throw new Error("--e2e-archive needs --only <HM key>[,...] (one negative test record right after its check).");
  const keys = only.split(",").map((k) => k.trim()).filter(Boolean);
  const saved = readJson(HANDMADE_FILE)?.ids ?? {};
  for (const key of keys) for (const r of archiveRefusals(key, saved[key] ?? (offline ? "offline" : null), "")) line("FAIL", r);
  if (run.fail) return summary("e2e-archive", only);
  if (offline) {
    for (const key of keys) console.log(`${key}: would archive HubSpot ${P.HANDMADE[key].object} ${saved[key] ?? "<id from the hand-made file>"} (DELETE /crm/v3/objects/<type>/<id>: recycle bin).`);
    return summary("e2e-archive", "plan");
  }
  if (sameDayStop("e2e-archive")) return undefined;
  await confirmSandbox();
  for (const key of keys) {
    const object = P.HANDMADE[key].object;
    const crProp = P.CR_ID_PROPERTY[object];
    const rec = await verifyTarget(object, saved[key], { extra: [crProp], recordGate: null });
    const refusals = archiveRefusals(key, saved[key], rec[crProp]);
    if (refusals.length) { for (const r of refusals) line("FAIL", r); continue; }
    if (!run.write) { console.log(`Dry run: ${key} (${object} ${saved[key]}) would be archived.`); continue; }
    await hs("DELETE", `/crm/v3/objects/${OBJECT_TYPE[object]}/${saved[key]}`, undefined, { archiveNegative: key });
    const after = await hs("GET", `/crm/v3/objects/${OBJECT_TYPE[object]}/${saved[key]}`);
    line(after === null ? "PASS" : "FAIL", `${P.isWithdrawnRecord(key) ? `${P.HANDMADE[key].withdrawn}:` : "QQ"} ${key}: archived (GET answers ${after === null ? "404" : "the record"})` +
      `${String(rec[crProp] ?? "").trim() ? `; its CentralReach employee ${rec[crProp]} is left as is` : ""}`);
  }
  return summary("e2e-archive", only);
}

// ============================ --e2e-contact-dob (12/04 rule 4; P.BTRBT_DOB_VIA_CONTACT; 12/16 T2 gender) ============================
// Zeke 12/16 (T2): the BT/RBT `gender` is a property sync from Contact `gender_employee` (male|female). The same step
// writes the Round 1 gender_employee (createValues(set).employeeContactGender) on the workflow-made Contact of every
// pushed set BT/RBT, then reads back that the BT/RBT `gender` holds it. Run after --e2e-sets --write, once the workflow
// made the Contacts, and again (it writes nothing twice) until every BT/RBT shows it. Hand-made BT/RBTs get no gender.
// The BT/RBT date_of_birth is calculated / read-only on the record (sandbox read 12/04): HubSpot fills it from the Contact
// the "New BT/RBT to Contact" workflow makes. The script writes the planned date on that Contact (found through the
// record's association and holding the record's planned email; checked like every target: the "Azure Test" marker,
// created in this run), then reads back that the BT/RBT holds it. Nothing else is written; the BT/RBT never. Run after
// --e2e-sets / --e2e-handmade and again (it writes nothing twice) until every BT/RBT shows the date; only then
// E3-ENTER-W / the hand-made Entered push, whose required-field read refuses a BT/RBT without the date.
export function contactDobTargets(only = null) {
  const targets = [];
  for (const set of P.SETS) {
    const v = P.createValues(set.id);
    for (const record of ["bt1", "bt2"].filter((x) => P.pushedRecords(set.id).includes(x))) {
      targets.push({ key: set.id, label: `${set.id}/${record}`, target: { set: set.id, record }, email: v[record].email,
        values: { ...(P.BTRBT_DOB_VIA_CONTACT ? { [CONTACT_DOB_PROPERTY]: v.employeeContactDob[record] } : {}), [P.BT_GENDER_SOURCE]: v.employeeContactGender[record] } });
    }
  }
  for (const key of Object.keys(P.HANDMADE)) {
    const dob = P.handmadeContactDob(key);
    if (dob) targets.push({ key, label: `HM ${key}`, target: { handmade: key }, values: { [CONTACT_DOB_PROPERTY]: dob }, email: P.handmadeProps(key).email });
  }
  const keys = only ? only.split(",").map((x) => x.trim()) : null;
  return keys ? targets.filter((t) => keys.includes(t.key)) : targets;
}
async function e2eContactDob({ offline, only }) {
  const targets = contactDobTargets(only);
  console.log(`BT/RBT Contact-fed values on the workflow-made Contact (workflow ${P.BTRBT_CONTACT_WORKFLOW}; 12/04 rule 4 date of birth, 12/16 T2 ${P.BT_GENDER_SOURCE}): ${targets.length} record(s).`);
  for (const t of targets) console.log(`  ${t.label}: planned ${showProps(t.values)}`);
  if (offline) return summary("e2e-contact-dob", "offline");
  if (sameDayStop("e2e-contact-dob")) return undefined;
  await confirmSandbox();
  for (const t of targets) {
    // One refused target (marker, run start) is a FAIL line for that record; the loop goes on.
    try {
      await contactDobOne(t);
    } catch (e) {
      line("FAIL", `T2 ${t.label}: ${e.message}`);
    }
  }
  return summary("e2e-contact-dob", only ?? "all");
}
// The BT/RBT property each Contact value syncs to, and whether the BT/RBT already holds it (pure).
const CONTACT_TO_BT = Object.freeze({ [CONTACT_DOB_PROPERTY]: "date_of_birth", [P.BT_GENDER_SOURCE]: "gender" });
export function contactFedHolds(name, planned, held) {
  if (name === CONTACT_DOB_PROPERTY) return P.textDateToIso(held) !== null && P.textDateToIso(held) === P.textDateToIso(planned);
  return String(held ?? "").trim().toLowerCase() === String(planned).toLowerCase();
}
async function contactDobOne(t) {
  const target = resolveTarget(t.target);
  if (!target.id) { line("SKIP", `${t.label}: not created in this run`); return; }
  const names = Object.keys(t.values);
  const rec = await verifyTarget("bt", target.id, { extra: ["email", ...names.map((n) => CONTACT_TO_BT[n])], recordGate: null });
  const btMissing = names.filter((n) => !contactFedHolds(n, t.values[n], rec[CONTACT_TO_BT[n]]));
  if (!btMissing.length) { line("PASS", `T2/T3 ${t.label} hs:${target.id}: the BT/RBT holds ${names.map((n) => `${CONTACT_TO_BT[n]} ${t.values[n]}`).join(", ")} (from its Contact)`); return; }
  const assoc = await hs("GET", `/crm/v4/objects/${TYPES.bt}/${target.id}/associations/${TYPES.contact}`);
  let contactId = null;
  for (const a of assoc?.results ?? []) {
    const c = await hs("GET", `/crm/v3/objects/${TYPES.contact}/${a.toObjectId}?properties=email`);
    if (String(c?.properties?.email ?? "").trim().toLowerCase() === t.email.toLowerCase()) { contactId = String(a.toObjectId); break; }
  }
  if (!contactId) { line("FAIL", `T2/T3 ${t.label} hs:${target.id}: no associated Contact holds the record's email (workflow ${P.BTRBT_CONTACT_WORKFLOW} has not made it): nothing written; run again once it has`); return; }
  const contact = await verifyTarget("contact", contactId, { extra: btMissing, recordGate: null, ownerEmails: employeeContactEmails(rec, ["email"]) });
  const toWrite = Object.fromEntries(btMissing.filter((n) => !contactFedHolds(n, t.values[n], contact[n])).map((n) => [n, t.values[n]]));
  if (!Object.keys(toWrite).length) {
    line("FAIL", `T2/T3 ${t.label} hs:${target.id}: Contact ${contactId} holds ${btMissing.join(", ")}, the BT/RBT does not yet (property sync): run again`);
    return;
  }
  if (!run.write) { console.log(`DRY RUN ${t.label} hs:${target.id}: would set ${showProps(toWrite)} on Contact ${contactId}`); return; }
  await hs("PATCH", `/crm/v3/objects/${TYPES.contact}/${contactId}`, { properties: toWrite });
  run.records.add(contactId);
  line("PASS", `T2/T3 ${t.label} hs:${target.id}: Contact ${contactId} ${showProps(toWrite)} written; run again to read the BT/RBT after the property sync`);
}

// PHASE C (12/14, ledger R44 / R45 / R46 / R48; matrix MC-T pre-check): the BT/RBT's associated Contact holding the
// BT/RBT's own email is the one flow BTRBT_CONTACT_WORKFLOW made (the script never makes one). GET only; the Contact is
// then verified like every target (marker, created in this run). None: FAIL, nothing written, the MC-T rows NOT PROVEN.
// The lower-case emails a workflow-made employee Contact may hold (pure): the record's own, blanks left out.
export function employeeContactEmails(rec, emailProps) {
  return [...new Set(emailProps.map((p) => String(rec?.[p] ?? "").trim().toLowerCase()).filter(Boolean))];
}
async function resolveEmployeeContacts(edits) {
  for (const e of edits) {
    for (const m of members(e)) {
      const set = m.set ?? e.set;
      const ownerRecord = set && P.EMPLOYEE_CONTACT_OWNER[m.record];
      const key = `${set}.${m.record}`;
      if (!ownerRecord || employeeContactIds.has(key)) continue;
      const owner = resolveTarget({ set, record: ownerRecord });
      // FIX PASS M2 (MAN-B7, B7-C): the BCBA Contact too; the owner object from the plan, and a BCBA matches on `email`
      // or `ucaba_email_address` (the workflow copies the UCA email when it is set).
      const ownerObject = P.objectOfRecord(ownerRecord);
      const kind = ownerObject === "bcba" ? "BCBA" : "BT/RBT";
      if (!owner.id) { line("FAIL", `${m.row} ${key}: its ${kind} has no saved HubSpot ID`); continue; }
      const emailProps = ownerObject === "bcba" ? ["email", "ucaba_email_address"] : ["email"];
      const rec = await verifyTarget(ownerObject, owner.id, { extra: emailProps, recordGate: null });
      const emails = employeeContactEmails(rec, emailProps);
      const assoc = await hs("GET", `/crm/v4/objects/${TYPES[ownerObject]}/${owner.id}/associations/${TYPES.contact}`);
      let found = null;
      for (const a of assoc?.results ?? []) {
        const c = await hs("GET", `/crm/v3/objects/${TYPES.contact}/${a.toObjectId}?properties=email`);
        if (emails.includes(String(c?.properties?.email ?? "").trim().toLowerCase())) { found = String(a.toObjectId); break; }
      }
      if (!found) {
        line("FAIL", `${m.row} ${key}: no Contact associated with the ${kind} hs:${owner.id} holds its email (the Contact workflow has not made it): ` +
          "nothing written; every row of this Contact is NOT PROVEN");
        continue;
      }
      employeeContactIds.set(key, found);
      employeeContactOwnerEmails.set(found, emails);
      console.log(`${key}: workflow-made Contact hs:${found} (associated with the ${kind} hs:${owner.id}, same email)`);
    }
  }
}

// ============================ --e2e-push (spec 3.5) ============================
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function untilUtc(hhmmss) {
  const m = /^(\d{2}):(\d{2}):(\d{2})Z$/.exec(hhmmss ?? "");
  if (!m) throw new Error("--at takes HH:MM:SSZ (UTC).");
  const now = new Date();
  const at = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), Number(m[1]), Number(m[2]), Number(m[3])));
  if (at <= now) at.setUTCDate(at.getUTCDate() + 1);
  return at;
}
function untilBeforePollTick(seconds) {
  const now = Date.now();
  const tick = Math.ceil(now / 300000) * 300000;
  const at = tick - seconds * 1000;
  return new Date(at > now ? at : at + 300000);
}
const assocOf = (e) => (e.setLabels ? ["setLabels", e.setLabels] : e.addLabels ? ["addLabels", e.addLabels] : e.removeLabels ? ["removeLabels", e.removeLabels] : null);
const assocTarget = (e, a) => (typeof a.to === "string" ? { set: e.set, record: a.to } : a.to);
const members = (e) => e.batch ?? [e];

// The plan of one push part: lines to print and problems that refuse --write. Pure (files only).
// `only`: one set's edits of the part (for example the NY-W first create of E3-ENTER-W).
const onlySet = (only) => (e) => !only || e.manual || e.set === only;
// Rule 5 (pure): a target must be a record saved in this run's set or hand-made files.
export function targetProblem(t, allowed) {
  if (!t.id) return `${t.label}: no saved HubSpot ID yet`;
  return allowed.has(String(t.id)) ? null : `${t.label}: record ${t.id} is not in this run's set or hand-made files (rule 5: fresh records of this run only)`;
}
// opts: allowed (this run's IDs), only (one set), log (e2e-pushes.json), su9 (S3: today's SU-9 record), now,
// hubspotState (the CR IDs --e2e-status saved). 12/15 (Zeke Q12-3): windowsOpen / pendingAnswered and their flags removed.
// onlySteps / settleOnly (12/16, resume a cut-off part): P.editsToWrite; their problems refuse the part.
export function pushPartPlan(pushId, partIndex, { allowed = allowedPushIds(), only = null, log = pushLog(),
  su9 = readJson(P.SU9_FILE), now = Date.now(), hubspotState = readJson(HUBSPOT_STATE_FILE) ?? {}, onlySteps = null, settleOnly = null } = {}) {
  const parts = P.pushParts(pushId);
  if (partIndex < 1 || partIndex > parts.length) throw new Error(`${pushId} has parts 1 to ${parts.length}.`);
  const lines = [];
  const problems = [...P.validatePush(pushId), ...P.pushHolds(pushId).map((h) => `HOLD ${h.row}: ${h.hold}`),
    ...P.createTriggerProblems().map((x) => `${x} (12/15)`)];
  // S2: a write logged as an intent and never marked done. An Entered one is never written again (editsToWrite);
  // any other refuses the part until the tester resolves it by hand.
  for (const x of P.pendingIntents(pushId, log).filter((i) => !i.entry)) {
    problems.push(`PENDING INTENT ${pushId} part ${x.part} edit ${x.idx} (${x.row}) ${x.target} hs:${x.hsId ?? "-"}: logged at ${x.time}, never marked done: the write may or ` +
      `may not have landed. Read the record (--e2e-status), then in ${PUSH_LOG} set its status to "done" if the value is on the record, or delete that edit if it is not.`);
  }
  const { edits: planned, alreadyEntered, skipped, problems: stepProblems } = P.editsToWrite(pushId, partIndex, { only, log, onlySteps, settleOnly });
  problems.push(...stepProblems);
  const toWrite = planned.filter((e) => !e.settleOnly); // a settle-only step is never written: no write guard applies to it
  const toWriteMembers = toWrite.flatMap((e) => members(e).map((m) => ({ ...m, window: m.window ?? e.window, row: m.row ?? e.row })));
  // 12/15 (Zeke Q12-3): no Azure window and no PENDING ZEKE leg is planned; a member that still carries one is refused.
  for (const m of toWriteMembers.filter((x) => x.window || x.pendingZeke)) {
    problems.push(`${m.row}: carries ${m.window ? `window ${m.window}` : `pendingZeke ${m.pendingZeke}`}: refused (12/15: no WH-503 window, no PENDING ZEKE leg; their flags are removed)`);
  }
  // S3: SU-9 PASS recorded today before any workday_id write.
  for (const m of toWriteMembers) for (const pr of P.workdayWriteProblems(m.props, su9, now)) problems.push(`${m.row}: ${pr}`);
  const createdHere = new Set(P.PUSHES[pushId].edits.filter((e) => e.create).map((e) => e.create));
  const check = (t, target = {}) => {
    if (target.created && createdHere.has(target.created)) return; // created earlier in this push
    // PHASE C: a workflow-made employee Contact is judged by its BT/RBT (in this run's set file); the Contact itself is
    // found and verified (marker, created this run, the BT/RBT's email) at write time.
    if (t.owner) {
      const ownerProblem = targetProblem(resolveTarget(t.owner), allowed);
      if (ownerProblem) problems.push(`${t.label} (its BT/RBT): ${ownerProblem}`);
      return;
    }
    const problem = targetProblem(t, allowed);
    if (problem) problems.push(problem);
  };
  for (const e of alreadyEntered) lines.push(`  ALREADY DONE row ${e.row} ${e.set ? `${e.set}/${e.record}` : `HM ${e.handmade}`}: ${e.entry ? "Entered was written (or its intent logged)" : "written (done)"} by an earlier run of ${pushId} (e2e-pushes.json); not written again`);
  // 12/16: matched by edit index (editsToWrite builds its own edit objects, so the done ones were listed again before).
  const doneIdx = new Set(alreadyEntered.map((e) => e.idx));
  const settleIdx = new Map(planned.filter((e) => e.settleOnly).map((e) => [e.idx, e.settleOnly]));
  const skippedIdx = new Set(skipped.map((e) => e.idx));
  for (const e of skipped) lines.push(`  NOT IN ${onlySteps ? "--only-steps" : "--settle-only (no --only-steps: only the settle-only steps run)"} row ${e.row} ${P.stepKey(e)}: not written by this run`);
  parts[partIndex - 1].filter(onlySet(only)).filter((e) => e.manual || settleIdx.has(e.idx) || (!doneIdx.has(e.idx) && !skippedIdx.has(e.idx))).forEach((e, i) => {
    if (e.manual) {
      lines.push(`  [${i + 1}] MANUAL: ${e.manual}`);
      return;
    }
    if (settleIdx.has(e.idx)) {
      const so = settleIdx.get(e.idx);
      const t = resolveTarget(e);
      check(t, e);
      lines.push(`  [${i + 1}] SETTLE ONLY row ${e.row} ${P.stepKey(e)} hs:${t.id ?? "-"}: written by an earlier run (push log: intent ${so.time}, done ${so.doneAt ?? "-"}); ` +
        "NOT written again: the applied time from HubSpot history, then the settle read and the step-ledger line only");
      return;
    }
    if (e.create) { lines.push(`  [${i + 1}] row ${e.row}: CREATE ${P.PUSH_CREATED[e.create].object} ${e.create} (${showProps(P.PUSH_CREATED[e.create].props)}); link printed`); return; }
    if (e.hold) { lines.push(`  [${i + 1}] HOLD ${e.row}: ${e.hold}`); return; }
    for (const m of members(e)) {
      const t = resolveTarget({ ...m, set: m.set ?? e.set });
      const a = assocOf(m);
      check(t, m);
      let what = showProps(P.withPipeline(t.object, m.props));
      if (a) {
        const to = resolveTarget(assocTarget(m, a[1]));
        check(to, assocTarget(m, a[1]));
        what = `${a[0]} -> ${to.label} hs:${to.id ?? "-"} [${a[1].labels.join(", ")}]`;
      }
      const wv = m.workflowValue ? Object.entries(m.workflowValue).map(([k, v]) => `${k}: ${v}`).join("; ") : "";
      // 12/04 (matrix inputs table 3): an update whose every property has no update-workflow trigger reaches Azure by the poller only.
      const path = !a && !m.entry && m.props ? P.updatePath(t.object, m.props, { linked: Boolean(m.set) }) : null;
      lines.push(`  [${i + 1}] ${e.batch ? "(batch) " : ""}row ${m.row ?? e.row} ${t.label} hs:${t.id ?? "-"}: ${what}` +
        `${m.waitSeconds ? ` (after ${m.waitSeconds} s)` : ""}${m.at ? " (at --at)" : ""}${m.beforePollTickSeconds ? ` (${m.beforePollTickSeconds} s before a poll tick)` : ""}` +
        `${m.error ? " [error row]" : ""}${m.crUnchanged ? " [nothing sent]" : ""}${m.expectsMissing ? ` [expectsMissing ${m.expectsMissing.fields.join(", ")}: ${m.expectsMissing.outcome}]` : ""}` +
        `${wv ? ` [workflow-set value allowed: ${wv}]` : ""}${m.forcedRecordGateUntick ? " [the one forced record-gate untick]" : ""}` +
        `${(m.window ?? e.window) ? ` [inside ${m.window ?? e.window}]` : ""}${m.activePreRead?.check ? ` [run \`e2e-check.sh ${m.activePreRead.check}\` first (CentralReach pre-read, read only)]` : ""}${m.precondition ? ` [read back first: ${m.precondition.property} ${m.precondition.want}, by a workflow]` : ""}` +
        `${path === "poller" ? " [no workflow trigger on these properties: reaches Azure by the poller only (P.UPDATE_TRIGGER)]"
          : path === "createFlow" ? " [no update-workflow trigger: its webhook comes from the CREATE flow (P.CREATE_FLOW_TRIGGERS)]"
            : path === "none" ? " [unlinked, entry set to a non-Yes value: no webhook and nothing sent]" : ""}` +
        `${m.refusalUnitOnly ? ` [HTTP 400 = ${m.refusalUnitOnly}: UNIT-ONLY, logged refused, the part goes on]` : ""}` +
        `${m.note ? ` (expected: ${m.note})` : ""}${P.isStageUpdateEdit(m) ? ` [stage update: then a ${SETTLE_FIRST_WAIT_MS / 60000}-min pause (run rule 1, 12/15)]` : ""}`);
    }
  });
  return { lines, problems, parts: parts.length };
}

// Values resolved at push time, from the target's verified read and the push log.
// 12/16 precheck (the definition check before a part's first write): a $before or $readFrom value is a value HubSpot
// already held, so it is HELD_VALUE (definition-only check), never read or required yet.
const HELD_VALUE = Symbol("held by HubSpot");
async function resolveProps(e, read, typeId, logCtx, pushId, { precheck = false } = {}) {
  const props = {};
  const resolved = {};
  const notes = [];
  for (const [name, raw] of Object.entries(e.props || {})) {
    if (name === "$payorU1") { Object.assign(props, P.PAYOR_STATUS_PLAN(e.set).u1); continue; }
    if (!raw || typeof raw !== "object") { props[name] = raw; continue; }
    let value;
    if ("$tag" in raw) value = `${String(read[name] ?? "").trim()} ${raw.$tag}`.trim();
    else if ("$firstOptionNot" in raw) {
      const d = await propertyDef(typeId, name);
      value = (d?.options || []).map((o) => o.value).find((o) => o && o !== raw.$firstOptionNot && o !== read[name]);
      if (!value) throw new Error(`${name}: no option other than the current value`);
    } else if ("$stage" in raw) {
      const id = P.STAGES[raw.$stage];
      if (id === "none" && raw.optional) { notes.push(`${name}: the pipeline has no ${raw.$stage} stage (skipped; the row rides a later stage move)`); continue; }
      if (!id || id === "none") throw new Error(`${name}: STAGES.${raw.$stage} not read (G0-15)`);
      value = id;
    } else if (precheck && ("$before" in raw || "$readFrom" in raw)) value = HELD_VALUE;
    else if ("$before" in raw) {
      value = logCtx.before[`${raw.$before}|${P.targetKey(e)}.${name}`];
      if (value === undefined) {
        if (e.optionalBefore) { notes.push(`${name}: not changed by ${raw.$before} (conditional leg not run): nothing to restore`); continue; }
        throw new Error(`${name}: no value saved before ${raw.$before} in ${PUSH_LOG}`);
      }
    } else if ("$readFrom" in raw) {
      const src = resolveTarget(raw.$readFrom);
      const rec = await verifyTarget(src.object, src.id, { extra: [raw.property] });
      if (!String(rec[raw.property] ?? "").trim()) throw new Error(`${name}: ${src.label} ${raw.property} is blank`);
      value = `${rec[raw.property]}${raw.suffix ?? ""}`;
    } else if ("$open" in raw) value = P.GATE.open[raw.$open];
    else if ("$g018" in raw) {
      value = P.GATE.g018[raw.$g018];
      if (value === false) { notes.push(`${name}: G0-18 says HubSpot cannot hold it (leg dropped)`); continue; }
    } else if ("$caseStatus" in raw) {
      if (P.GATE.caseStatusSetByWorkflow === true) { notes.push(`${name}: a workflow sets case_status (G0-15): not written; the row rides the stage moves`); continue; }
      value = raw.$caseStatus;
    } else if ("$dayAhead" in raw) value = new Date(Date.now() + 86400000).toISOString();
    if (value === null || value === undefined) throw new Error(`${name}: not settled (held)`);
    props[name] = value;
    resolved[name] = value;
  }
  return { props, resolved, notes };
}

// 12/16 (push legs): why HubSpot would refuse one push write, from the definitions (one read per object type, cached)
// and the object's pipelines (one read per object type with a stage edit): exists, writable (not calculated or
// read-only), enum option, number / date / datetime / bool shape, custom phone format, stage in the only pipeline. A
// clear ("") or a value HubSpot already held is checked for exists and writable only. The owner property lists no
// options (externalOptions), so E7-OWNER's deactivated owner is not judged here (FZ-1: refusalUnitOnly). No push clears a
// required field (Zeke 12/16, P.REQUIRED_BLANK_DROPPED).
async function pushWriteProblems(object, props) {
  const typeId = OBJECT_TYPE[object];
  const out = [];
  for (const [name, value] of Object.entries(props)) {
    const asIs = value === HELD_VALUE || value === "" || value === null ? undefined : value;
    out.push(...await valueProblems(typeId, name, asIs, await propertyDef(typeId, name)));
  }
  const stage = props[P.STAGE_PROPERTY[object]];
  if (P.STAGE_PROPERTY[object] && typeof stage === "string" && stage.trim()) {
    const problem = stageProblem(object, props, await pipelinesOf(object));
    if (problem) out.push(problem);
  }
  return out;
}

// The required-field reads before a write (spec "Required fields check").
// 12/04: date_of_birth (rule 4: blank on a create is an error; the BT/RBT one synced from its Contact).
const REQUIRED_READ = { deal: ["phi_first_name__cloned_", "phi_last_name", "phi_date_of_birth", "dealstage", "test_record", "client_id_number", P.UPDATES_BOX],
  bcba: ["first_name", "last_name", "email", "ucaba_email_address", "date_of_birth", "test_record", "employee_id", "workday_id", P.UPDATES_BOX], // + ucaba: 12/02 Zeke (Q-058)
  bt: ["first_name", "last_name", "email", "date_of_birth", "test_record", "employee_id", "workday_id", P.UPDATES_BOX] };
export function requirementProblems(e, object, read) {
  if (object === "contact") return [];
  const expectsMissing = e.expectsMissing?.fields ?? [];
  // Zeke 12/14: a hand-made BCBA marked bcbaEmailFallback is created from `email` when ucaba_email_address is not valid.
  const bcbaEmailFallback = Boolean(e.handmade && P.HANDMADE[e.handmade]?.bcbaEmailFallback);
  // 12/16: a hand-made Case created in an excluded stage on purpose (X01-4 to X01-4d) is checked against its own stage (CU-5).
  const plannedStage = e.handmade ? P.handmadePlannedStage(e.handmade) : null;
  return e.entry ? P.entryRequirementProblems(object, read, { expectsMissing, bcbaEmailFallback })
    : P.updateRequirementProblems(object, read, { expectsMissing, plannedStage });
}
// 12/19 (E4-U1W part 2 refused 6 BT/RBTs at 20:15Z): the pre-flight read cache. A record first read as an association
// target (no required fields, no record gate) was reused for a later update leg on it, so CU-2 / EU-2 and EU-3 read
// blank. A cached read is reused only when it holds every property and the record gate the caller needs; else the
// record is read again with the union of properties.
export function createReadCache(verify) {
  const reads = new Map();
  const specs = new Map(); // id -> { extra, recordGate } of the read held in `reads`
  async function read(object, id, { extra = [], recordGate = null } = {}) {
    const prev = specs.get(id);
    const covered = prev && extra.every((k) => prev.extra.includes(k)) && (recordGate === null || prev.recordGate === recordGate);
    if (!covered) {
      const all = [...new Set([...(prev?.extra ?? []), ...extra])];
      const gate = recordGate ?? prev?.recordGate ?? null;
      reads.set(id, await verify(object, id, { extra: all, recordGate: gate }));
      specs.set(id, { extra: all, recordGate: gate });
    }
    return reads.get(id);
  }
  return { reads, read };
}
// SF6: the record a Contact edit feeds (its required fields are read before the Contact is written). Record first
// (Zeke 2026-11-25): the Guardian is the only Contact a push writes.
const FED_BY_CONTACT = Object.freeze({ guardianContact: "deal", bt1Contact: "bt1", bt2Contact: "bt2", bcbaContact: "bcba" }); // PHASE C: MC-T; FIX PASS M2: MAN-B7
export function fedTargetOf(m) {
  if (m.set && FED_BY_CONTACT[m.record]) return P.pushedRecords(m.set).includes(FED_BY_CONTACT[m.record]) ? { set: m.set, record: FED_BY_CONTACT[m.record] } : null;
  return null;
}

// S2: every write is logged as an intent in e2e-pushes.json BEFORE it is sent and marked done after it.
// `save` writes the whole entry (appendPushLogOnce); the edit objects are kept by reference in entry.edits.
export function createIntentLog(entry, save) {
  return {
    begin(details) {
      const rec = { ...details, status: "intent", time: new Date().toISOString() };
      entry.edits.push(rec);
      save(entry);
      return rec;
    },
    done(rec, extra = {}) {
      Object.assign(rec, extra, { status: "done", doneAt: new Date().toISOString() });
      save(entry);
    },
    // 12/16: HubSpot answered HTTP 400, so nothing landed (not pending; P.pushLogContext keeps no value of it).
    refused(rec, reason, extra = {}) {
      Object.assign(rec, extra, { status: "refused", reason, refusedAt: new Date().toISOString() });
      save(entry);
    }
  };
}
// The intent is on disk before `send` runs; if `send` throws (or its answer is lost), it stays "intent".
// refusalUnitOnly (12/16, FZ-1 = a): an HTTP 400 on that one edit is logged "refused" and returned ({ refused: message })
// instead of thrown; any other error still throws and leaves the intent.
export const isHttp400 = (err) => / -> HTTP 400\b/.test(String(err?.message ?? ""));
export async function writeWithIntent(log, details, send, { refusalUnitOnly = null } = {}) {
  const rec = log.begin(details);
  let answer;
  try {
    answer = await send();
  } catch (err) {
    if (!refusalUnitOnly || !isHttp400(err)) throw err;
    log.refused(rec, String(err.message).slice(0, 300), { unitOnly: refusalUnitOnly });
    return { rec, answer: null, refused: String(err.message) };
  }
  log.done(rec);
  return { rec, answer };
}
// 12/15 review (run rules x create gate): the run-rule pauses (5 to 20 minutes after each stage update) can carry one part
// past midnight New York, so the employee same-day trigger rule (QF / N-01: the creates flow ticks only on the record's
// create day, and the promote list needs that tick) is checked again at the write, not only before the part. Throws: the
// part stops there, as for a Workday problem.
export function sameDayAtWrite(row, target, props, read) {
  if (target.object !== "bcba" && target.object !== "bt") return;
  const day = P.triggerSameDayProblem(props, read?.hs_createdate ?? read?.createdate);
  if (day) throw new Error(`${row} ${target.label} hs:${target.id}: ${day} (checked again at the write)`);
}
// S1: the write loop. `apply(e)` writes one edit (through writeWithIntent) and returns { wrote, time };
// after a written Entered edit, `afterEntered` returns a stop reason (P.enteredStopReason) or null. A stop
// leaves every later edit of the part unwritten.
// Run rule 1 (12/15): after a written stage update (P.isStageUpdateEdit), `settle(e, result)` pauses before anything else
// is written (one stage update at a time), also when the part stops there.
export async function runPushEdits(edits, { apply, afterEntered = async () => null, wait = async () => {}, settle = async () => {} }) {
  const written = [];
  for (let i = 0; i < edits.length; i += 1) {
    const e = edits[i];
    await wait(e);
    const result = await apply(e);
    if (result?.wrote) written.push(e);
    // 12/16 (--settle-only): a write applied by an earlier, cut-off run gets the same run-seen check and pause/read.
    const landed = Boolean(result?.wrote || result?.settleOnly);
    const reason = e.entry && !e.expectsMissing && landed ? await afterEntered(e, result) : null;
    if (landed && P.isStageUpdateEdit(e)) await settle(e, result);
    if (reason) return { written, stopped: reason, notWritten: edits.slice(i + 1) };
  }
  return { written, stopped: null, notWritten: [] };
}

async function e2ePush(pushId, { part, offline, at, only, onlySteps = null, settleOnly = null }) {
  const partIndex = part ?? 1;
  if (only) P.setById(only);
  const plan = pushPartPlan(pushId, partIndex, { only, onlySteps, settleOnly });
  console.log(`Push ${pushId} (run sheet ${P.PUSHES[pushId].step}), part ${partIndex} of ${plan.parts}${only ? `, only set ${only}` : ""}` +
    `${settleOnly ? `, settle only ${settleOnly}` : ""}${onlySteps ? `, only steps ${onlySteps}` : ""}:`);
  for (const l of plan.lines) console.log(l);
  for (const p of plan.problems) line("FAIL", `guard: ${p}`);
  if (partIndex < plan.parts) console.log(`Next: --e2e-push ${pushId} --part ${partIndex + 1} (after the MANUAL step above).`);
  if (offline) return summary("e2e-push", pushId);
  if (sameDayStop("e2e-push")) return undefined;
  if (plan.problems.length) {
    console.log("Refused: fix the problems above (or fill the plan module GATE) first. Nothing was written.");
    return summary("e2e-push", pushId);
  }
  await confirmSandbox();
  const logCtx = P.pushLogContext(pushLog());
  // Entered edits already logged for this push (done or intent) are never written twice (e.g. after the NY-W smoke).
  const { edits } = P.editsToWrite(pushId, partIndex, { only, log: pushLog(), onlySteps, settleOnly });
  // PHASE C (MC-T): each workflow-made employee Contact an edit names, found through its BT/RBT's association first.
  await resolveEmployeeContacts(edits);
  // Before the first write: every target verified (S1) and every required field read (dry run included).
  const { reads, read: readTarget } = createReadCache(verifyTarget); // 12/19: a cached read must cover what the leg needs
  const labelState = new Map(); // 12/19: `${caseId}|${toType}` -> the Case's labels as the part's earlier label edits leave them
  const lastWriteAt = P.lastPushWriteAt(pushLog()); // REBIND M8: taken before this part writes anything
  const ticks = readJson(P.PROMOTE_TICK_FILE) ?? {}; // 12/15 (item 5): the saved PROMOTE-TICK verdicts
  const appliedAt = new Map(); // 12/16 (--settle-only): edit idx -> the applied time read from HubSpot history
  for (const e of edits) {
    if (e.settleOnly) { appliedAt.set(e.idx, await settleOnlyAppliedAt(e)); continue; } // never written: no write pre-flight
    for (const m of members(e)) {
      const member = { ...m, set: m.set ?? e.set };
      if (member.create || (member.created && edits.some((x) => x.create === member.created))) continue;
      // 12/15 (item 5): a leg on a record whose PROMOTE-TICK FAILed is not written (apply says NOT PROVEN): no pre-check.
      const promoteBlock = promoteLegBlock(member, ticks);
      if (promoteBlock) { console.log(`PLAN ${member.row ?? e.row} ${resolveTarget(member).label}: ${promoteBlock}; will not be written`); continue; }
      const a = assocOf(member);
      const t = resolveTarget(member);
      if (t.owner && !t.id) continue; // PHASE C: the workflow-made Contact was not found (FAIL above): nothing is written
      const object = t.object;
      // 12/15 (Zeke: Sandbox Test = True on every record): every Case, BCBA and BT/RBT target must read sandbox_test_field
      // true before a write. Zeke 12/17 (CK-22, TK-02): the two record-gate negatives must read it blank instead.
      const recordGate = object === "contact" ? null : P.isRecordGateNegative(member.handmade) ? "blank" : "true";
      const extra = [...(REQUIRED_READ[object] ?? []), ...Object.keys(P.withPipeline(object, member.props ?? {})).filter((k) => !k.startsWith("$")), ...(member.activePreRead ? ["inactive"] : [])];
      await readTarget(object, t.id, { extra, recordGate });
      if (a) {
        const to = resolveTarget(assocTarget(member, a[1]));
        const toCreated = a[1].to.created && edits.some((x) => x.create === a[1].to.created);
        if (to.id && !toCreated) await readTarget(to.object, to.id, { recordGate: null });
        // 12/19: the label writes this edit will make, on the Case's labels as the earlier edits of the part leave them.
        if (t.id && to.id && !toCreated) {
          const toType = OBJECT_TYPE[to.object];
          const key = `${t.id}|${toType}`;
          if (!labelState.has(key)) labelState.set(key, await caseLabelPairs(t.id, toType));
          const plan = planLabelChange(a[0], labelState.get(key), to.id, a[1].labels, await labelLimits(TYPES.deal, toType));
          labelState.set(key, plan.next);
          // A release is only the first half of a swap: the holder must be re-labelled by a later edit of this part (U-06),
          // or the edit must declare the takeover (`takesOver`, Zeke 12/19 C11: BCBA 2 takes IA 223 from BCBA 1, which keeps
          // its other labels); else the plan asks HubSpot for two holders of a one-per-Case label: FAIL.
          const declaredTakeover = (r) => {
            const tk = member.takesOver;
            if (!tk) return false;
            const released = r.before.filter((l) => !r.after.includes(l));
            return resolveTarget({ set: member.set, record: tk.from }).id === r.toId && released.every((l) => tk.labels.includes(l));
          };
          const relabelledLater = (holderId) => edits.slice(edits.indexOf(e) + 1).some((x) => members(x).some((m) => {
            const xa = assocOf(m);
            return xa && xa[0] !== "addLabels" && resolveTarget({ ...m, set: m.set ?? x.set }).id === t.id && resolveTarget(assocTarget({ ...m, set: m.set ?? x.set }, xa[1])).id === holderId;
          }));
          for (const r of plan.releases) {
            const msg = `${member.row ?? e.row} ${t.label} hs:${t.id}: ${a[0]} ${to.label} hs:${to.id} takes per-Case-limited label(s) [${r.before.filter((l) => !r.after.includes(l)).join(", ")}] from hs:${r.toId}`;
            if (declaredTakeover(r)) console.log(`PLAN ${msg}: released first ([${r.before.join(", ")}] -> [${r.after.join(", ")}]); a declared takeover (${member.row ?? e.row}): hs:${r.toId} keeps its other labels`);
            else if (relabelledLater(r.toId)) console.log(`PLAN ${msg}: released first ([${r.before.join(", ")}] -> [${r.after.join(", ")}]); a later edit of this part re-labels hs:${r.toId}`);
            else line("FAIL", `${msg}, and no later edit of this part re-labels hs:${r.toId}: HubSpot allows one record per Case for that label (the plan wants two). Nothing is written.`);
          }
          console.log(`PLAN ${member.row ?? e.row} ${t.label} hs:${t.id} ${a[0]} ${to.label} hs:${to.id}: [${plan.before.join(", ")}] -> [${plan.after.join(", ")}]`);
        }
        continue;
      }
      // 12/16 (field-format check): every value this leg writes, resolved as far as it can be before the part, against the
      // property definitions and the pipeline, so a value HubSpot would refuse STOPs the part before its first write.
      try {
        const pre = await resolveProps(member, reads.get(t.id) ?? {}, OBJECT_TYPE[object], { ...logCtx, before: { ...logCtx.before } }, pushId, { precheck: true });
        const preProps = P.withPipeline(object, pre.props);
        for (const x of await pushWriteProblems(object, preProps)) line("FAIL", `pre-flight: HubSpot would refuse ${member.row} ${t.label} hs:${t.id} ${x}`);
        // 12/16 (E3-ENTER-HM part 4 refused at 00:50Z, not at the dry run): the write door's value rules (rule 3 SSN shape,
        // gate boxes, create-only) on the same resolved values, so the dry run refuses what the --write door would.
        const known = Object.fromEntries(Object.entries(preProps).filter(([, v]) => v !== HELD_VALUE));
        for (const x of P.writeViolations(known, { object, forcedRecordGateUntick: Boolean(member.forcedRecordGateUntick) })) line("FAIL", `pre-flight: the write door would refuse ${member.row} ${t.label} hs:${t.id} ${x}`);
      } catch (err) {
        line("FAIL", `pre-flight: ${member.row} ${t.label} hs:${t.id}: ${err.message}`);
      }
      const req = requirementProblems(member, object, reads.get(t.id));
      if (req.length) line("FAIL", `required fields ${member.row} ${t.label} hs:${t.id}: ${req.join("; ")}`);
      // M5: the workflow must have produced the value (blank or set) before the push; read back with its source.
      if (member.precondition) await checkPrecondition(member, t);
      // REBIND SHOULD-FIX 10: a trigger write lands on the record's own creation day (US/Eastern), else NOT RUN.
      const sameDay = P.triggerSameDayProblem(member.props, reads.get(t.id)?.hs_createdate ?? reads.get(t.id)?.createdate);
      if (sameDay && object !== "deal" && object !== "contact") line("FAIL", `${member.row} ${t.label} hs:${t.id}: ${sameDay}. Nothing is written.`);
      // REBIND M8: a pre-read leg without its CentralReach pre-read (logged after the last push write) refuses the part.
      if (member.activePreRead) {
        const gate = P.preReadGate((readJson(P.PREREAD_LOG_FILE) ?? {})[member.activePreRead.pre], lastWriteAt, member.activePreRead.pre);
        if (gate.refuse) line("FAIL", `M8 ${member.row} ${t.label}: ${gate.refuse}. Nothing is written.`);
      }
      // SF6: a Contact edit reads the required fields of the record it feeds.
      const fed = object === "contact" ? fedTargetOf(member) : null;
      if (fed) {
        const f = resolveTarget(fed);
        if (!f.id) line("FAIL", `${member.row} ${t.label}: the record it feeds (${f.label}) has no saved HubSpot ID`);
        else {
          const fedRead = await readTarget(f.object, f.id, { extra: REQUIRED_READ[f.object] ?? [], recordGate: "true" });
          const fedProblems = P.updateRequirementProblems(f.object, fedRead, { expectsMissing: member.expectsMissing?.fields ?? [] });
          if (fedProblems.length) line("FAIL", `required fields of the fed record ${f.label} hs:${f.id} (SF6, before ${member.row} on ${t.label}): ${fedProblems.join("; ")}`);
        }
      }
    }
  }
  if (run.fail || !run.write) {
    console.log(run.fail ? "Refused: see FAIL above. Nothing was written." : "Dry run: every target verified and its required fields read. Nothing was written. Re-run with --write.");
    return summary("e2e-push", pushId);
  }
  const entry = { push: pushId, part: partIndex, at: new Date().toISOString(), edits: [] };
  const log = createIntentLog(entry, appendPushLogOnce);
  const su9 = readJson(P.SU9_FILE);
  const apply = async (e) => {
    if (e.settleOnly) {
      const t = resolveTarget(e);
      console.log(`SETTLE ONLY ${e.row} ${t.label} hs:${t.id}: not written again (applied at ${appliedAt.get(e.idx).time}); the settle read and step-ledger line follow`);
      return { wrote: false, settleOnly: true, time: appliedAt.get(e.idx).time, object: t.object, id: t.id };
    }
    if (e.create) {
      const c = P.PUSH_CREATED[e.create];
      const saved = readJson(HANDMADE_FILE) ?? { ids: {} };
      if (saved.ids[e.create]) throw new Error(`${e.create} already exists as ${saved.ids[e.create]}`);
      const { rec } = await writeWithIntent(log, { idx: e.idx, row: e.row, target: `HM.${e.create}`, props: ["created"] }, async () => {
        saved.ids[e.create] = await createTracked(c.object, c.props, `push ${pushId}`, e.create);
        writeJson(HANDMADE_FILE, { ...saved, updatedAt: new Date().toISOString() });
      });
      rec.hsId = saved.ids[e.create];
      appendPushLogOnce(entry);
      return { wrote: true, time: rec.time };
    }
    if (e.batch) {
      // 12/15 (item 5): the members on a record whose PROMOTE-TICK FAILed are left out (NOT PROVEN, set-up changed).
      const batch = e.batch.filter((m) => !promoteBlockedLine({ ...m, set: m.set ?? e.set }, e.row));
      if (!batch.length) return { wrote: false };
      const typeId = OBJECT_TYPE[resolveTarget(batch[0]).object];
      const inputs = [];
      for (const m of batch) {
        const t = resolveTarget(m);
        const properties = P.withPipeline(t.object, (await resolveProps(m, reads.get(t.id) ?? {}, typeId, logCtx, pushId)).props);
        if (t.object === "bcba" || t.object === "bt") sameDayAtWrite(e.row, t, properties, reads.get(t.id) ?? await verifyTarget(t.object, t.id, { recordGate: null }));
        inputs.push({ id: t.id, properties });
      }
      for (const i of inputs) for (const pr of P.workdayWriteProblems(i.properties, su9)) throw new Error(`${e.row}: ${pr}`);
      const recs = batch.map((m, j) => log.begin({ idx: `${e.idx}.${j}`, row: e.row, target: P.targetKey(m), hsId: inputs[j].id, props: Object.keys(inputs[j].properties), entry: Boolean(m.entry) }));
      await hs("POST", `/crm/v3/objects/${typeId}/batch/update`, { inputs });
      for (const rec of recs) log.done(rec);
      line("PASS", `${e.row} batch applied: ${inputs.map((i) => i.id).join(", ")}`);
      return { wrote: true, time: recs[0]?.time };
    }
    const t = resolveTarget(e);
    if (promoteBlockedLine(e, e.row)) return { wrote: false };
    const a = assocOf(e);
    if (a) {
      if (a[1].to.created) run.verified.add(String(resolveTarget(a[1].to).id));
      const to = resolveTarget(assocTarget(e, a[1]));
      const toType = OBJECT_TYPE[to.object];
      // 12/19: the planned label releases go into the intent too, so a part stopped between them and the set is visible.
      const planned = planLabelChange(a[0], await caseLabelPairs(t.id, toType), to.id, a[1].labels, await labelLimits(TYPES.deal, toType));
      const { rec, answer } = await writeWithIntent(log, { idx: e.idx, row: e.row, target: P.targetKey(e), hsId: t.id, props: [`assoc:${to.label}`],
        before: { labels: planned.before, ...(planned.releases.length ? { releases: planned.releases } : {}) } },
        () => changeLabels(a[0], t.id, toType, to.id, a[1].labels));
      rec.resolved = { labels: answer.after, ...(answer.releases.length ? { releases: answer.releases } : {}) };
      appendPushLogOnce(entry);
      for (const r of answer.releases) line("PASS", `${e.row} ${t.label} hs:${t.id} released per-Case-limited label(s) from hs:${r.toId}: [${r.before.join(", ")}] -> [${r.after.join(", ")}]`);
      line("PASS", `${e.row} ${t.label} hs:${t.id} ${a[0]} ${to.label} hs:${to.id}: [${answer.before.join(", ")}] -> [${answer.after.join(", ")}]`);
      run.records.add(t.id);
      return { wrote: true, time: rec.time };
    }
    const typeId = OBJECT_TYPE[t.object];
    const read = reads.get(t.id) ?? await verifyTarget(t.object, t.id, { recordGate: null });
    // FIX PASS M5: an Active-expecting leg on an employee HubSpot already holds Inactive is not written: NOT PROVEN.
    if (e.activePreRead) {
      // REBIND M8: the CentralReach pre-read of this leg, logged after the last push write, or the leg is refused.
      const gate = P.preReadGate((readJson(P.PREREAD_LOG_FILE) ?? {})[e.activePreRead.pre], lastWriteAt, e.activePreRead.pre);
      if (gate.refuse) throw new Error(`Refused (M8): ${gate.refuse}`);
      // FINAL M9: a W-CHAIN-T pre-read (recordOnly) is RECORDED: Inactive saves NOT PROVEN for the isActive rows, the leg runs.
      if (gate.notProven && !e.activePreRead.recordOnly) {
        notProvenPreRead(P.targetKey(e), { push: pushId, row: e.row, source: "CentralReach isActive", legChecks: e.activePreRead.legChecks }, `${t.label} hs:${t.id}`);
        return { wrote: false };
      }
    }
    // 12/15 (E13_SIG_PRE): a crOnly pre-read is decided by the CentralReach read alone (the leg expects Inactive).
    if (e.activePreRead && !e.activePreRead.crOnly && P.isInactiveValue(read.inactive)) {
      notProvenPreRead(P.targetKey(e), { push: pushId, row: e.row, source: "HubSpot `inactive`", legChecks: e.activePreRead.legChecks }, `${t.label} hs:${t.id}`, { recordOnly: e.activePreRead.recordOnly });
      if (!e.activePreRead.recordOnly) return { wrote: false };
    }
    if (e.activePreRead) console.log(`PRE-READ ${e.row} ${t.label} hs:${t.id}: HubSpot \`inactive\` ${read.inactive ? JSON.stringify(read.inactive) : "blank"} ` +
      `(${e.activePreRead.crOnly ? "recorded; the CentralReach pre-read decides" : "not Inactive"}: the leg runs)`);
    const r = await resolveProps(e, read, typeId, { ...logCtx, before: { ...logCtx.before } }, pushId);
    const { resolved, notes } = r;
    const props = P.withPipeline(t.object, r.props); // 12/16: a BCBA / BT/RBT stage edit carries its only pipeline
    for (const n of notes) console.log(`NOTE ${e.row} ${t.label}: ${n}`);
    if (!Object.keys(props).length) return { wrote: false };
    sameDayAtWrite(e.row, t, props, read);
    for (const pr of P.workdayWriteProblems(props, su9)) throw new Error(`${e.row}: ${pr}`);
    const before = Object.fromEntries(Object.keys(props).map((k) => [k, String(read[k] ?? "")]));
    // M5: only the allowance entries for properties this write still holds (a $caseStatus leg may be skipped).
    const workflowValue = e.workflowValue ? Object.fromEntries(Object.entries(e.workflowValue).filter(([k]) => k in props)) : undefined;
    const { rec, refused } = await writeWithIntent(log, { idx: e.idx, row: e.row, target: P.targetKey(e), hsId: t.id, props: Object.keys(props),
      ...(Object.keys(resolved).length ? { resolved } : {}), before, entry: Boolean(e.entry) },
    () => hs("PATCH", `/crm/v3/objects/${typeId}/${t.id}`, { properties: props }, { forcedRecordGateUntick: e.forcedRecordGateUntick, workflowValue }),
    { refusalUnitOnly: e.refusalUnitOnly });
    if (refused) {
      // 12/16 (FZ-1 = a, Case review R30): the refusal IS a planned outcome: UNIT-ONLY, no retry; the part goes on.
      line("UNIT-ONLY", `${e.row} ${t.label} hs:${t.id}: HubSpot refused ${showProps(props)} (${refused.slice(0, 160)}): ${e.refusalUnitOnly} is UNIT-ONLY (exception), ` +
        `no retry. Logged "refused" in ${PUSH_LOG} (not a pending intent; no value saved to restore). The part goes on.`);
      return { wrote: false };
    }
    for (const [k, v] of Object.entries(before)) logCtx.before[`${pushId}|${P.targetKey(e)}.${k}`] ??= v;
    for (const [k, v] of Object.entries(props)) read[k] = v;
    run.records.add(t.id);
    line("PASS", `${e.row} ${t.label} hs:${t.id} applied: ${showProps(props)}`);
    return { wrote: true, time: rec.time, object: t.object, id: t.id };
  };
  const wait = async (e) => {
    if (e.settleOnly) return; // nothing is written: no spacing before it
    if (e.at) { const when = untilUtc(at); console.log(`Waiting until ${when.toISOString()} (--at)...`); await sleep(when - Date.now()); }
    if (e.waitSeconds) { console.log(`Waiting ${e.waitSeconds} s...`); await sleep(e.waitSeconds * 1000); }
    if (e.beforePollTickSeconds) { const when = untilBeforePollTick(e.beforePollTickSeconds); console.log(`Waiting until ${when.toISOString()}...`); await sleep(when - Date.now()); }
  };
  const afterEntered = async (e, result) => {
    if (result.object === "contact") return null;
    // 12/15 (Zeke Messages 6, 7): no wait for the creates-box tick (no longer the create gate); S1 waits for the run only.
    return P.enteredStopReason({ run: await waitForRunSeen(result.object, result.id, e.row, result.time) });
  };
  // Run rules 1 and 2 (12/15, settle.mjs): after a stage update, the rest of the 5-minute pause, then a HubSpot AND
  // CentralReach read (check-cr-record.mjs: GET only) of each record it wrote; while one has not settled
  // (pushSettleProblems), read again every 5 minutes up to 20 minutes after the write, all before the part's next edit
  // (so never a second stage move on a record before its read). Not settled at 20 minutes = FAIL with the time. A STEP
  // line and a paste-ready KQL file (first record) per stage update. The row verdicts stay with e2e-check.sh after the part.
  const settle = async (e, result) => {
    const startUtc = result?.time ?? new Date().toISOString();
    const writeMs = Date.parse(startUtc) || Date.now();
    const schedule = pushSettleSchedule(writeMs, Date.now());
    console.log(`PAUSE ${e.row}: ${Math.round(schedule.firstWaitMs / 1000)} s (run rule 1, 12/15: ${SETTLE_FIRST_WAIT_MS / 60000} min after a stage update), ` +
      `then a HubSpot + CentralReach read, rechecked every 5 min up to ${SETTLE_MAX_MS / 60000} min, before the next edit...`);
    const ids = { hubspot: [], cr: [] };
    const readAll = async () => {
      const problems = [];
      ids.hubspot = [];
      ids.cr = [];
      for (const m of members(e)) {
        const t = resolveTarget({ ...m, set: m.set ?? e.set });
        if (!t.id) continue;
        const crProp = P.CR_ID_PROPERTY[t.object];
        const shown = [...new Set([P.STAGE_PROPERTY[t.object], ...Object.keys(m.props ?? {}).filter((k) => P.STAGE_UPDATE_PROPERTIES.includes(k)),
          ...(t.object === "deal" ? ["case_status", "staffing_status"] : t.object === "contact" ? [] : ["inactive"]), "last_sync_status", "last_sync_at"].filter(Boolean))];
        const rec = await hs("GET", `/crm/v3/objects/${OBJECT_TYPE[t.object]}/${t.id}?properties=${[...shown, ...(crProp ? [crProp] : [])].join(",")}`);
        const p = rec?.properties ?? {};
        ids.hubspot.push(t.id);
        // CentralReach (production, read only): the record found by External System ID = the HubSpot ID, then its
        // labels (a Case) or its isActive (an employee). A Contact has no CentralReach record of its own.
        let cr;
        if (t.object !== "contact") {
          await CR.openSession();
          const kind = t.object === "deal" ? "client" : "employee";
          const lookup = await CR.crGet(`/contacts/${kind}/byExternalSystemId?ExternalSystemId=${encodeURIComponent(t.id)}`, `/contacts/${kind}/byExternalSystemId`);
          const crId = /^\d+$/.test(String(lookup?.contact?.contactId ?? "")) ? String(lookup.contact.contactId) : null;
          if (!crId) cr = null;
          else if (t.object === "deal") cr = { crId, labels: CR.readLabelIds(await CR.freshLabels(crId)) };
          else {
            const contact = await CR.crGet(`/contacts/${kind}/${crId}`, `/contacts/${kind}/{id}`);
            cr = { crId, isActive: CR.findField(contact?.contact && typeof contact.contact === "object" ? contact : { contact }, "isActive")?.value };
          }
        }
        ids.cr.push(cr?.crId ?? p[crProp] ?? "");
        const path = m.props ? P.updatePath(t.object, m.props, { linked: Boolean(m.set) }) : null;
        const judge = t.object !== "contact" && !m.error && !m.crUnchanged && !m.expectsMissing && !m.forcedRecordGateUntick;
        const found = pushSettleProblems({ object: t.object, props: p, writeMs, expectRun: path === "webhook" || path === "createFlow" || Boolean(m.entry), judge, cr });
        problems.push(...found.map((x) => `${t.label} hs:${t.id}: ${x}`));
        console.log(`READ ${e.row} ${t.label} hs:${t.id} at ${Math.round((Date.now() - writeMs) / 60000)} min: ${shown.map((n) => `${n} ${p[n] || "blank"}`).join("; ")}; ` +
          `CentralReach ${cr === undefined ? "-" : cr === null ? "none" : `cr:${cr.crId} ${cr.labels !== undefined ? `labels [${cr.labels?.join(", ") ?? "not readable"}]` : `isActive ${cr.isActive ?? "-"}`}`}` +
          `${judge ? "" : " (read only: not judged)"}${found.length ? `; NOT SETTLED: ${found.join("; ")}` : ""}`);
      }
      return { settled: !problems.length, problems };
    };
    const r = await settleLoop({ read: readAll, sleep, settle: schedule });
    const endUtc = new Date().toISOString();
    const sinceWrite = Math.round((Date.parse(endUtc) - writeMs) / 60000);
    // 12/19 (R-HIRE part 3): only "no integration run" left = no HubSpot settle signal (a noop run writes no status), not FAIL.
    const outcome = settleOutcome(r.problems);
    if (outcome === "NOT_SETTLED") line("FAIL", `${e.row}: not settled at ${sinceWrite} min after the stage update (run rule 1 cap): ${r.problems.join("; ")}`);
    const stageUpdate = [...new Set(members(e).flatMap((m) => [...Object.keys(m.props ?? {}).filter((k) => P.STAGE_UPDATE_PROPERTIES.includes(k)),
      ...(m.movesTo ? [`workflow move to ${m.movesTo}`] : []), ...(m.entry ? ["Entered"] : [])]))].join(", ");
    const saved = saveStepOutput(ROUNDS_DIR, stepRecord({ script: "e2e-push", run: `${pushId} part ${partIndex}`, step: e.row, stageUpdate, hubspotIds: ids.hubspot, crIds: ids.cr,
      startUtc, endUtc, settled: r.settled, settleMinutes: r.settled ? sinceWrite : null, waitedMinutes: sinceWrite, reads: r.reads,
      verdict: r.settled ? "SETTLED (row verdicts: e2e-check.sh)" : outcome === "NO_HUBSPOT_SIGNAL" ? "NO HUBSPOT SETTLE SIGNAL (confirm noop in App Insights; row verdicts: e2e-check.sh)" : "FAIL",
      problems: r.problems,
      note: e.settleOnly ? `--settle-only resume: written by an earlier run of this part cut off before its pause (push log intent ${e.settleOnly.time}, ` +
        `done ${e.settleOnly.doneAt ?? "-"}); startUtc = HubSpot history of ${appliedAt.get(e.idx).property} (${appliedAt.get(e.idx).sourceType ?? "-"} ` +
        `${appliedAt.get(e.idx).sourceId ?? ""}); first read at ${sinceWrite} min; nothing written again` : null }),
    ids.hubspot.length ? recordTimelineKql({ recordId: ids.hubspot[0], startUtc, endUtc,
      title: `e2e-push ${pushId} part ${partIndex} ${e.row}: HubSpot ${ids.hubspot[0]}, CentralReach ${ids.cr[0] || "-"}` }) : null);
    console.log(`STEP ${JSON.stringify(saved)}`);
    if (saved.kqlFile) console.log(`  KQL for Application Insights (${FUNCTION_APP}): ${saved.kqlFile}`);
    if (outcome === "NO_HUBSPOT_SIGNAL") {
      run.notProven += 1; // not a FAIL: the part goes on, then its check (e2e-check.sh); App Insights decides the noop
      console.log(`${noHubspotSignalText(saved.kqlFile)}: ${e.row} at ${sinceWrite} min after the stage update; everything else read settled ` +
        `(${r.problems.join("; ")}). Not a FAIL: go on to the step's check.`);
    }
  };
  const outcome = await runPushEdits(edits, { apply, afterEntered, wait, settle });
  if (outcome.stopped) {
    line("FAIL", `STOP (S1): ${outcome.stopped}. The remaining ${outcome.notWritten.length} edit(s) of this part are NOT written: ` +
      `${outcome.notWritten.map((x) => x.row).join(" | ") || "none"}. Find the cause (the create webhook flow, G0-5b; the record's sandbox_test_field and its trigger; 12/15: the creates box is not read) before any further Entered write.`);
  }
  return summary("e2e-push", pushId);
}
// 12/15 (item 5, pure): the PROMOTE-TICK block of one push member: a saved FAIL on the record the leg updates (a Contact
// edit: the record it feeds). An Entered (create) leg is never blocked. null = not blocked.
export function promoteLegBlock(member, ticks) {
  if (member.entry || member.create) return null;
  const key = P.targetKey(fedTargetOf(member) ?? member);
  return key ? P.promoteSetUpBlock(ticks?.[key]) : null;
}
function promoteBlockedLine(member, row) {
  const block = promoteLegBlock(member, readJson(P.PROMOTE_TICK_FILE) ?? {});
  if (block) line("NOT PROVEN", `${row} ${resolveTarget(member).label}: ${block}; nothing written`);
  return Boolean(block);
}
// 12/16 (--settle-only, GET only): when HubSpot applied the earlier write of a settle-only step, from the property
// history of its first planned value (P.appliedWriteTime); a missing or changed value is a FAIL (the part is refused).
async function settleOnlyAppliedAt(e) {
  const t = resolveTarget(e);
  const names = Object.keys(e.props ?? {}).join(",");
  const rec = await hs("GET", `/crm/v3/objects/${OBJECT_TYPE[t.object]}/${t.id}?properties=${names}&propertiesWithHistory=${names}`);
  const found = P.appliedWriteTime({ props: e.props, history: rec?.propertiesWithHistory, current: rec?.properties, loggedAt: e.settleOnly.time, doneAt: e.settleOnly.doneAt });
  for (const x of found.problems) line("FAIL", `--settle-only ${e.row} ${t.label} hs:${t.id}: ${x}`);
  if (!found.problems.length) line("PASS", `--settle-only ${e.row} ${t.label} hs:${t.id}: ${found.property} applied at ${found.time} (HubSpot history, ${found.sourceType ?? "-"} ${found.sourceId ?? ""}; ` +
    `push log intent ${e.settleOnly.time}); every written value still on the record`);
  return found;
}
// FIX PASS M5: a pre-read that shows Inactive: NOT PROVEN (set-up changed), saved for the leg's checks (local file only).
function notProvenPreRead(key, entry, where, { recordOnly = false } = {}) {
  const saved = readJson(P.PREREAD_FILE) ?? {};
  saved[key] = P.preReadEntry(entry);
  writeJson(P.PREREAD_FILE, saved);
  console.log(`${recordOnly ? "RECORDED" : "NOT PROVEN"} ${entry.row} ${where}: set-up changed (${entry.source} = Inactive before the leg); ` +
    `${recordOnly ? "W-CHAIN-T: the leg still runs" : "nothing written"}; the isActive rows of ${(entry.legChecks ?? []).join(", ") || "its checks"} are NOT PROVEN`);
}
// M5: the read-back before a source-driven push: value as wanted, set by a workflow (not this script).
async function checkPrecondition(member, t) {
  const prop = member.precondition.property;
  const own = t.object === "deal" ? "dealname" : t.object === "contact" ? "lastname" : "first_name";
  const rec = await hs("GET", `/crm/v3/objects/${OBJECT_TYPE[t.object]}/${t.id}?properties=${prop}&propertiesWithHistory=${prop},${own}`);
  // 12/16 (W1 BL6 diagnosis): a WORKFLOW_OWNED property is judged by timing (a workflow may write with the script's app).
  const writes = (P.WORKFLOW_OWNED[t.object] ?? []).includes(prop) ? scriptWritesOf({ ...member, set: member.set, id: t.id }, rec?.propertiesWithHistory, prop) : null;
  const problems = P.preconditionProblems(member.precondition, rec?.properties?.[prop], rec?.propertiesWithHistory?.[prop], ownSourceOf(rec?.propertiesWithHistory?.[own]), P.GATE, writes);
  line(problems.length ? "FAIL" : "PASS", `read-back ${member.row} ${t.label} hs:${t.id}: ${problems.length ? problems.join("; ") : `${prop} ${member.precondition.want} by a workflow (not this script)`}`);
}
// S1: after the Entered write, an integration run on the record (last_sync_at at or after the Entered write), up to 3 minutes.
async function waitForRunSeen(object, id, row, sinceIso) {
  const since = Date.parse(sinceIso ?? "") || Date.now();
  for (let i = 0; i < 12; i += 1) {
    const rec = await hs("GET", `/crm/v3/objects/${OBJECT_TYPE[object]}/${id}?properties=last_sync_at,last_sync_status`);
    const raw = String(rec?.properties?.last_sync_at ?? "").trim();
    const at = /^\d+$/.test(raw) ? Number(raw) : Date.parse(raw);
    if (Number.isFinite(at) && at >= since - 5000) {
      line("PASS", `S1 ${row} hs:${id}: integration run seen (last_sync_at ${raw}, last_sync_status ${rec?.properties?.last_sync_status || "blank"})`);
      return { ok: true };
    }
    await sleep(15000);
  }
  const detail = "no last_sync_at at or after the Entered write within 3 minutes (no webhook run seen)";
  line("FAIL", `S1 ${row} hs:${id}: ${detail}`);
  return { ok: false, detail };
}
function appendPushLogOnce(entry) {
  const log = pushLog();
  const index = log.entries.findIndex((x) => x.push === entry.push && x.part === entry.part && x.at === entry.at);
  if (index >= 0) log.entries[index] = entry;
  else log.entries.push(entry);
  writeJson(PUSH_LOG, log);
}

// ============================ --e2e-status (spec 3.6) ============================
const HISTORY_PROPERTIES = [P.CREATES_BOX, P.UPDATES_BOX, "staffing_status", "case_status", "hubspot_owner_id", "active_cases_count", "email", ...P.CREDENTIAL_PROPERTIES];
function checkTargets(checkId) {
  return P.CHECKS[checkId].records.map((r) => ({ ...r, ...resolveTarget(r) }));
}
export function kqlFor(checkId, template, logCtx) {
  const check = P.CHECKS[checkId];
  const ids = checkTargets(checkId).map((t) => t.id).filter(Boolean);
  const step = check.step === "create" ? "E2-SETS" : check.step;
  const times = logCtx.editTimes[step] ?? {};
  const editTimes = Object.fromEntries(ids.filter((id) => times[id]).map((id) => [id, times[id]]));
  return template
    .replace(/^let recordIds = .*$/m, `let recordIds = dynamic(${JSON.stringify(ids.map(String))});`)
    .replace(/^let since = .*$/m, `let since = ${check.kql?.since ?? "6h"};`)
    .replace(/^let editTimes = .*$/m, `let editTimes = dynamic(${JSON.stringify(editTimes)});`);
}
// The start of a check's KQL window (run rule 2): its records' earliest edit time in the push log, else `since` back.
export function checkWindowStart(checkId, logCtx, endUtc) {
  const check = P.CHECKS[checkId];
  const step = check.step === "create" ? "E2-SETS" : check.step;
  const ids = new Set(checkTargets(checkId).map((t) => String(t.id)));
  const times = Object.entries(logCtx.editTimes[step] ?? {}).filter(([id]) => ids.has(String(id))).map(([, at]) => at).sort();
  if (times.length) return new Date(times[0]).toISOString();
  const hours = Number(/^(\d+)h$/.exec(check.kql?.since ?? "6h")?.[1] ?? 6);
  return new Date(Date.parse(endUtc) - hours * 3600000).toISOString();
}
export const azCommand = (file, since) =>
  `az monitor app-insights query --app ${APP_INSIGHTS_APP} --offset ${since} --analytics-query @${file} -o json --query "tables[0].rows"`;
const WORKFLOW_KIND = { dailyCounter: [P.DAILY_COUNTER_REFRESH] };

// Last-fix review (a): each check's HubSpot result is recorded (local file; 12/16: no run-order guard reads it).
export function recordCheckResult(checks, checkId, part, pass, at = new Date().toISOString()) {
  return { ...(checks ?? {}), [checkId]: { ...(checks?.[checkId] ?? {}), [part]: { pass, at } } };
}
async function e2eStatus(checkId) {
  const check = P.CHECKS[checkId];
  const failsBefore = run.fail;
  const startUtc = new Date().toISOString();
  const stepIds = { hubspot: [], cr: [] }; // run rule 2 (12/15): the step's record IDs for the ledger
  if (!run.portalConfirmed) await confirmSandbox();
  const state = readJson(HUBSPOT_STATE_FILE) ?? {};
  // A leg removed from the run (G0-18, B3, required fields, not a real path) prints its row NOT RUN here too.
  for (const n of check.notRun ?? []) console.log(`NOT RUN ${checkId} ${n.row}: ${n.text}`);
  for (const t of checkTargets(checkId)) {
    if (!t.id) { line("SKIP", `${checkId} ${t.label}: no saved HubSpot ID`); continue; }
    run.records.add(t.id);
    if (t.object === "contact") continue;
    const entryProp = P.ENTRY[t.object === "deal" ? "deal" : "bcba"];
    const crId = P.CR_ID_PROPERTY[t.object];
    const names = [entryProp, RECORD_GATE, ...GATE_BOXES, crId, P.LINK_PROPERTY[t.object], "last_sync_status", "last_sync_error", "last_sync_at", "test_record", "first_name", "dealname", "staffing_status", "case_status", "active_cases_count", P.EMPLOYEE_BACKUP_CLOCK_PROPERTY,
      ...(t.object === "deal" ? ["referral_source", "referral_other"] : [])]; // F-31: C36 on a blank Guardian referral
    // FIX PASS (M2 / M5, SHOULD-FIX 7): `inactive` and hs_lastmodifieddate are read too; a historyRecord check adds its properties.
    names.push("inactive", "hs_lastmodifieddate", ...check.hubspot.filter((h) => h.kind === "fields").flatMap((h) => Object.keys(h.want)),
      ...(t.object === "bcba" ? [P.BCBA_CREATE_PHONE, "employee_phone"] : []),
      ...(t.object === "bt" ? ["gender"] : [])); // 12/16 (T2): the BT/RBT gender, synced from its Contact gender_employee
    const forTarget = (h) => !Array.isArray(h.only) || h.only.includes(t.handmade) || h.only.includes(t.record);
    const extraHistory = check.hubspot.filter((h) => h.kind === "historyRecord" && forTarget(h)).flatMap((h) => h.properties);
    // REBIND SHOULD-FIX 7: an employee's `inactive` history is always read and printed (which flow set or cleared it).
    const historyNames = t.object === "deal" ? HISTORY_PROPERTIES : [...HISTORY_PROPERTIES, "inactive"];
    const rec = await hs("GET", `/crm/v3/objects/${OBJECT_TYPE[t.object]}/${t.id}?properties=${names.join(",")}&propertiesWithHistory=${[...new Set([...historyNames, ...extraHistory, crId, "first_name", "dealname"])].join(",")}`);
    const p = rec?.properties ?? {};
    stepIds.hubspot.push(t.id);
    stepIds.cr.push(p[crId] ?? "");
    const code = String(p.last_sync_error ?? "").match(/^[A-Z][A-Z0-9_]+/)?.[0] ?? (p.last_sync_error ? "(text)" : "");
    console.log(`\n${t.label} hs:${t.id} ${P.recordLink(OBJECT_TYPE[t.object], t.id)}: ${entryProp} ${JSON.stringify(p[entryProp] ?? "")}; ${RECORD_GATE} ${p[RECORD_GATE] || "blank"}; ` +
      `creates ${p[P.CREATES_BOX] || "blank"}; updates ${p[P.UPDATES_BOX] || "blank"}; CR ID ${p[crId] || "-"}; link ${p[P.LINK_PROPERTY[t.object]] ? "yes" : "no"}; ` +
      `last_sync_status ${p.last_sync_status || "blank"}; last_sync_error code ${code || "-"}; last_sync_at ${p.last_sync_at || "-"}`);
    const history = rec?.propertiesWithHistory ?? {};
    if (t.object !== "deal") console.log(`  inactive ${p.inactive ? JSON.stringify(p.inactive) : "blank"}`);
    // B3 (Zeke 12/16): the create's phone_number and the employee_phone the workflow-made Contact mirrors back (read only;
    // the reader compares them for BF-17; CentralReach PhoneCell is judged by B7).
    // R1 sweep (12/17, BF-17): HubSpot keeps the raw text (employee_phone reads back '+12125551304'); only CentralReach
    // PhoneCell holds the 10 digits, so both HubSpot values print as stored.
    if (t.object === "bcba") console.log(`  B3 phone_number ${p[P.BCBA_CREATE_PHONE] ? JSON.stringify(p[P.BCBA_CREATE_PHONE]) : "blank"}; employee_phone ${p.employee_phone ? JSON.stringify(p.employee_phone) : "blank"}`);
    if (t.object === "bt") console.log(`  T3 gender ${p.gender ? JSON.stringify(p.gender) : "blank"} (sync from the Contact ${P.BT_GENDER_SOURCE})`);
    for (const name of historyNames) {
      for (const h of history[name] ?? []) console.log(`  history ${name}: ${/email/i.test(name) ? "<test value>" : JSON.stringify(h.value ?? "")} at ${h.timestamp} source ${h.sourceType ?? "-"} ${h.sourceId ?? ""}`);
    }
    // Spec 5.2: the values HubSpot holds for the workflow-set fields, for check-cr-record.mjs.
    // M3 (review 2): hsId and crId are also saved, so test-cr-label-read-lag.mjs / check-cr-record.mjs accept a
    // --cr-id only when it is recorded here for one of this run's records (crIdBinding). A local file only.
    if (t.record) (state[`${t.set}.${t.record}`] = { case_status: p.case_status ?? "", staffing_status: p.staffing_status ?? "", ...(p.active_cases_count !== undefined ? { active_cases_count: p.active_cases_count ?? "" } : {}),
      ...(t.object === "deal" ? { referral_source: p.referral_source ?? "", referral_other: p.referral_other ?? "" } : {}),
      ...(t.object !== "deal" ? { inactive: p.inactive ?? "" } : {}),
      hsId: String(t.id), crId: String(p[crId] ?? ""), readAt: new Date().toISOString() });
    else if (t.handmade) state[`HM.${t.handmade}`] = { hsId: String(t.id), crId: String(p[crId] ?? ""), ...(t.object !== "deal" ? { inactive: p.inactive ?? "" } : {}), readAt: new Date().toISOString() };
    const memberships = await hs("GET", `/crm/v3/lists/records/${OBJECT_TYPE[t.object]}/${t.id}/memberships`).catch(() => null);
    const listIds = (memberships?.results ?? []).map((m) => String(m.listId));
    const promote = P.PROMOTE_SEGMENTS[t.object];
    console.log(`  lists: [${listIds.join(", ")}]; promote segment ${promote ?? "(not filled, G0-6)"} ${promote ? (listIds.includes(promote) ? "member" : "not a member") : ""}`);
    if (!promote) line("FAIL", `G0-6 ${t.label}: ${P.gateHold("promoteSegments", t.object)}`);
    const own = ownSourceOf(history[t.object === "deal" ? "dealname" : "first_name"]);
    // 12/15 (item 5): PROMOTE-TICK-<row>, from this same counted GET (it holds centralreach_updates_only and the CR ID
    // history). A FAIL saved at an earlier check makes this record's judgements NOT PROVEN (set-up changed), not FAIL.
    const key = P.targetKey(t);
    const ticks = readJson(P.PROMOTE_TICK_FILE) ?? {};
    const crIdAt = (history[crId] ?? []).filter((h) => String(h.value ?? "").trim()).sort((a, b) => a.timestamp.localeCompare(b.timestamp))[0]?.timestamp;
    const tick = P.promoteTickRead({ saved: ticks[key], row: rowOf(t), object: t.object, checkId, updatesBox: p[P.UPDATES_BOX], crId: p[crId], crIdAt });
    if (tick) {
      line(tick.status, tick.text);
      if (tick.entry) writeJson(P.PROMOTE_TICK_FILE, { ...ticks, [key]: tick.entry });
    }
    const block = P.promoteSetUpBlock(tick?.entry ?? ticks[key], checkId);
    if (block) { line("NOT PROVEN", `${checkId} ${rowOf(t)} hs:${t.id}: ${block}`); continue; }
    for (const exp of check.hubspot) judge(exp, t, p, history, checkId, own);
  }
  writeJson(HUBSPOT_STATE_FILE, state);
  if (check.hubspot.some((h) => h.kind === "historyLog")) await historyLogCheck();
  writeJson(P.E2E_CHECKS_FILE, recordCheckResult(readJson(P.E2E_CHECKS_FILE), checkId, "hubspot", run.fail === failsBefore));
  if (check.kql) {
    const template = readFileSync(resolve(KQL_TEMPLATE), "utf8");
    const file = join(tmpdir(), `e2e-${checkId}.kql`);
    const logCtx = P.pushLogContext(pushLog());
    const text = kqlFor(checkId, template, logCtx);
    writeFileSync(file, text);
    console.log(`\nKQL written: ${file}\nAZ: ${azCommand(file, check.kql.since)}`);
    // Run rule 2 (12/15): the same query with a fixed window (the check's first edit, else `since` back, to this read),
    // saved with the step record for Zeke to paste into Application Insights > Logs. No az from the run.
    const endUtc = new Date().toISOString();
    const windowStart = checkWindowStart(checkId, logCtx, endUtc);
    const saved = saveStepOutput(ROUNDS_DIR, stepRecord({ script: "e2e-status", run: checkId, step: check.step, stageUpdate: "none (read)",
      hubspotIds: stepIds.hubspot, crIds: stepIds.cr, startUtc, endUtc, reads: 1, verdict: run.fail === failsBefore ? "PASS" : "FAIL" }),
    `// e2e-status ${checkId} (step ${check.step}): HubSpot ${stepIds.hubspot.join(", ") || "-"}; CentralReach ${stepIds.cr.filter(Boolean).join(", ") || "-"}\n` +
      `// Paste into Application Insights > Logs of Function App ${FUNCTION_APP}. Window from ${windowStart} to ${endUtc} (UTC), padded.\n` +
      windowKql(text, { startUtc: windowStart, endUtc }));
    console.log(`STEP ${JSON.stringify(saved)}`);
    console.log(`KQL for Application Insights (${FUNCTION_APP}): ${saved.kqlFile}`);
  } else {
    // Run rule 2 for a check with no kql entry: the step record still goes to the ledger, with the record-timeline query
    // of its first record (the window from the check's first push edit, else `since` back, to this read; padded).
    const endUtc = new Date().toISOString();
    const windowStart = checkWindowStart(checkId, P.pushLogContext(pushLog()), endUtc);
    const saved = saveStepOutput(ROUNDS_DIR, stepRecord({ script: "e2e-status", run: checkId, step: check.step, stageUpdate: "none (read)",
      hubspotIds: stepIds.hubspot, crIds: stepIds.cr, startUtc, endUtc, reads: 1, verdict: run.fail === failsBefore ? "PASS" : "FAIL" }),
    stepIds.hubspot.length ? recordTimelineKql({ recordId: stepIds.hubspot[0], startUtc: windowStart, endUtc,
      title: `e2e-status ${checkId} (step ${check.step}): HubSpot ${stepIds.hubspot[0]}, CentralReach ${stepIds.cr[0] || "-"}` }) : null);
    console.log(`STEP ${JSON.stringify(saved)}`);
    if (saved.kqlFile) console.log(`KQL for Application Insights (${FUNCTION_APP}): ${saved.kqlFile}`);
  }
  return summary("e2e-status", checkId);
}
// E14-HISTORYLOG (spec 3.6): History Log records created or changed in the run window, with the source
// of every change. PASS when none came from this script's (the integration's) private app.
async function historyLogCheck() {
  const started = runStart();
  const nywFile = `round-${P.setById("NYW").round}.json`;
  const ownRecord = readJson(nywFile)?.ids?.deal;
  const ownRead = ownRecord ? await hs("GET", `/crm/v3/objects/${TYPES.deal}/${ownRecord}?propertiesWithHistory=dealname`) : null;
  const own = ownSourceOf(ownRead?.propertiesWithHistory?.dealname);
  if (!started || !own) return line("SKIP", `LV-38: ${!started ? `no ${RUN_FILE}` : `the app's own source is not known (${nywFile} Case)`}`);
  const found = await searchAll(P.HISTORY_LOG_TYPE, [{ filters: [{ propertyName: "hs_lastmodifieddate", operator: "GTE", value: String(Date.parse(started)) }] }], ["hs_object_id"]);
  const defs = await hs("GET", `/crm/v3/properties/${P.HISTORY_LOG_TYPE}`);
  const names = (defs?.results ?? []).map((d) => d.name).filter((n) => !n.startsWith("hs_")).slice(0, 50);
  let byApp = 0;
  for (const r of found) {
    const rec = await hs("GET", `/crm/v3/objects/${P.HISTORY_LOG_TYPE}/${r.id}?propertiesWithHistory=${names.join(",")}`);
    const sources = new Set(Object.values(rec?.propertiesWithHistory ?? {}).flat().filter((h) => Date.parse(h.timestamp) >= Date.parse(started)).map((h) => `${h.sourceType ?? "-"} ${h.sourceId ?? ""}`.trim()));
    if (sources.has(own)) byApp += 1;
    console.log(`  History Log ${r.id}: changed by [${[...sources].join("; ")}]`);
  }
  // 12/16 (W1 BL6 diagnosis): the script, and workflows' custom code, write with the same private app (INTEGRATION 61797839),
  // and neither the script (write door) nor src writes a History Log record. A change from that app therefore cannot be
  // told apart by source: NOT PROVEN (App Insights decides), never a FAIL on the source alone.
  line(byApp ? "NOT PROVEN" : "PASS", `LV-38 History Log ${P.HISTORY_LOG_TYPE}: ${found.length} record(s) changed since ${started}; ${byApp} by app ${own}` +
    (byApp ? " (the private app the script and workflow custom code share: not attributable by source; check the run's App Insights for an integration History Log write)" : ""));
}
// The record's row label in check lines (NYW-C, COW-B, NJW-T, NYW-T2, or the hand-made key).
const rowOf = (t) => (t.record ? `${t.set}-${{ deal: "C", bcba: "B", bcba2: "B2", bt1: "T", bt2: "T2" }[t.record]}` : t.handmade);
function judge(exp, t, p, history, checkId, own) {
  if (Array.isArray(exp.only) && !exp.only.includes(t.handmade) && !exp.only.includes(t.record)) return;
  if (exp.set && t.set !== exp.set) return;
  const object = t.object;
  const firstTrue = (name) => (history[name] ?? []).filter((h) => String(h.value) === "true").sort((a, b) => a.timestamp.localeCompare(b.timestamp))[0];
  const row = rowOf(t);
  // 12/15 (Zeke Messages 6, 7): the LV-41 creates-box judge (createsByWorkflow) and the REENROL create-after-tick judge
  // (createAfterTick) are removed: centralreach_creates_only is no longer the create gate.
  if (exp.kind === "promoteTiming") {
    const t1 = (history[P.CR_ID_PROPERTY[object]] ?? []).filter((h) => String(h.value ?? "").trim()).sort((a, b) => a.timestamp.localeCompare(b.timestamp))[0];
    const t3 = firstTrue(P.UPDATES_BOX);
    const gap = t1 && t3 ? Math.round((Date.parse(t3.timestamp) - Date.parse(t1.timestamp)) / 6000) / 10 : null;
    const ok = t3 && byWorkflow(t3, P.PROMOTE_WORKFLOWS[object]) && gap !== null && gap <= exp.minutes;
    line(ok ? "PASS" : "FAIL", `BR4-P ${row} hs:${t.id}: T1 CR ID ${t1?.timestamp ?? "none"}; T3 updates tick ${t3 ? `${t3.timestamp} by ${t3.sourceId ?? t3.sourceType}` : "none"}; T1 -> T3 ${gap ?? "-"} min (expected promote workflow ${P.PROMOTE_WORKFLOWS[object]} within ${exp.minutes} min; stop rule 5)`);
  } else if (exp.kind === "workflowSource") {
    if (!(exp.property in history) && !(history[exp.property]?.length)) return;
    const latest = [...(history[exp.property] ?? [])].sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0];
    if (!latest) return line("SKIP", `${checkId} ${row} hs:${t.id}: ${exp.property} has no history`);
    const src = `${latest.sourceType ?? "-"} ${latest.sourceId ?? ""}`.trim();
    const named = WORKFLOW_KIND[exp.workflow];
    // 12/16 (W1 BL6 diagnosis): a WORKFLOW_OWNED property is judged by timing against this record's script writes (push
    // log), not by `src !== own` (the payor workflow writes with the script's app). Other properties keep the source test.
    const timing = (P.WORKFLOW_OWNED[object] ?? []).includes(exp.property)
      ? P.workflowWriteProblem(exp.property, history[exp.property], scriptWritesOf(t, history, exp.property)) : undefined;
    const ok = (timing === undefined ? src !== own : timing === null) && (!named || named.includes(String(latest.sourceId ?? "")));
    line(ok ? "PASS" : "FAIL", `${checkId} ${row} hs:${t.id}: ${exp.property} last set by ${src} at ${latest.timestamp}` +
      `${timing ? `: ${timing}` : ""}${named ? ` (expected workflow ${named.join(" / ")})` : timing === undefined ? " (expected a workflow, not this script)" : " (expected a workflow write after the script's writes; judged by timing, same private app)"}`);
  } else if (exp.kind === "statusReason") {
    const problems = P.statusReasonProblems(p, exp, P.CR_ID_PROPERTY[object]);
    line(problems.length ? "FAIL" : "PASS", `${checkId} ${row} hs:${t.id}: last_sync_status ${p.last_sync_status || "blank"}` +
      `${problems.length ? `: ${problems.join("; ")}` : ""} (expected ${exp.value}, "${exp.reason}", no CR ID)`);
  } else if (exp.kind === "skipNote") {
    const problems = P.skipNoteProblems(p);
    line(problems.length ? "FAIL" : "PASS", `${checkId} ${row} hs:${t.id}: last_sync_status ${p.last_sync_status || "blank"}` +
      `${problems.length ? `: ${problems.join("; ")}` : ` (expected the skip sentence "${P.SKIP_NOTE_PREFIX}<property names>", CentralReach keeps its value)`}`);
  } else if (exp.kind === "status" && exp.byObject) {
    // createStatus, exact (review 2a finding 3): Case and employees success, employees with a blank last_sync_error (12/04).
    const problems = P.createOutcomeProblems(object, p);
    line(problems.length ? "FAIL" : "PASS", `${checkId} ${row} hs:${t.id}: last_sync_status ${p.last_sync_status || "blank"}` +
      `${problems.length ? `: ${problems.join("; ")}` : ` (expected ${exp.byObject[object].join("")}${P.CREATE_REASON[object] ? `, reason "${P.CREATE_REASON[object]}"` : ""})`}`);
  } else if (exp.kind === "inactive" && exp.pre) {
    // FIX PASS M5: the HubSpot `inactive` pre-read before an Active-expecting leg.
    if (P.isInactiveValue(p.inactive)) notProvenPreRead(t.record ? `${t.set}.${t.record}` : `HM.${t.handmade}`, { push: checkId, row, source: "HubSpot `inactive`", legChecks: exp.legChecks }, `hs:${t.id}`, { recordOnly: exp.recordOnly });
    else console.log(`PRE-READ ${checkId} ${row} hs:${t.id}: HubSpot \`inactive\` ${p.inactive ? JSON.stringify(p.inactive) : "blank"} (not Inactive)`);
  } else if (exp.kind === "inactive") {
    // FIX PASS (SHOULD-FIX 7): a judged `inactive` read.
    const got = String(p.inactive ?? "");
    line(got === exp.want ? "PASS" : "FAIL", `${checkId} ${row} hs:${t.id}: inactive ${got ? JSON.stringify(got) : "blank"} (expected ${exp.want ? JSON.stringify(exp.want) : "blank"})`);
  } else if (exp.kind === "caseStatusRead") {
    if (exp.set && exp.set !== t.set) return;
    // REBIND N1: the case_status read back; not `want` = NOT RUN (recorded), and check-cr-record judges no label of this Case.
    const got = String(p.case_status ?? "");
    if (got === exp.want) line("PASS", `${checkId} ${exp.row} ${row} hs:${t.id}: case_status read back ${JSON.stringify(got)}`);
    else console.log(`NOT RUN ${checkId} ${exp.row} ${row} hs:${t.id}: case_status read back ${got ? JSON.stringify(got) : "blank"}, not ${exp.want} (recorded; no label is judged)`);
  } else if (exp.kind === "historyRecord") {
    // FIX PASS M2 (B4-DIFF): RECORDED, not judged: whether the named workflow changed these properties since the run start.
    const since = Date.parse(runStart() ?? "") || 0;
    for (const name of exp.properties) {
      const changes = (history[name] ?? []).filter((h) => Date.parse(h.timestamp) >= since);
      const byFlow = changes.filter((h) => String(h.sourceId ?? "") === String(exp.workflow));
      console.log(`RECORDED ${exp.row} ${row} hs:${t.id}: ${name}: ${changes.length} change(s) since the run start; by workflow ${exp.workflow}: ${byFlow.length ? `yes (${byFlow.map((h) => h.timestamp).join(", ")})` : "no"} (values not printed)`);
    }
  } else if (exp.kind === "loopReads") {
    // FIX PASS M2 / M3 (LOOP-B, LOOP-C): one hs_lastmodifieddate read per call (saved); the 2nd and 3rd reads are compared.
    const saved = readJson(LOOP_READS_FILE) ?? {};
    const key = `${checkId}|${t.id}`;
    const reads = [...(saved[key] ?? []), { at: new Date().toISOString(), value: String(p[exp.property] ?? "") }];
    saved[key] = reads;
    writeJson(LOOP_READS_FILE, saved);
    const verdict = P.loopReadsVerdict(reads);
    // REBIND N2: judged only on reads at least 15 and 30 minutes after the first (saved times); an early read is kept, not judged.
    if (verdict === null) console.log(`RECORDED ${exp.row} ${row} hs:${t.id}: ${exp.property} read ${reads.length} saved; no verdict yet: read again at or after ${P.loopReadsDue(reads)}`);
    else line(verdict ? "PASS" : "FAIL", `${exp.row} ${row} hs:${t.id}: ${exp.property} at minute 15 ${verdict ? "equals" : "differs from"} minute 30 (timed reads; the run list in App Insights is the other half of the verdict)`);
  } else if (exp.kind === "fields") {
    // Zeke 12/16 (R-HIRE): exact HubSpot values.
    for (const [name, want] of Object.entries(exp.want)) {
      const got = String(p[name] ?? "");
      line(got === want ? "PASS" : "FAIL", `${checkId} ${exp.row} ${row} hs:${t.id}: ${name} ${got ? JSON.stringify(got) : "blank"} (expected ${JSON.stringify(want)})`);
    }
  } else if (exp.kind === "crIdOnce") {
    // Zeke 12/16 (R-HIRE): one CR ID since the create, unchanged (a second POST would write a new one).
    const crProp = P.CR_ID_PROPERTY[object];
    const problems = P.crIdOnceProblems(history[crProp], p[crProp]);
    line(problems.length ? "FAIL" : "PASS", `${checkId} ${exp.row} ${row} hs:${t.id}: ${crProp} ${p[crProp] || "blank"}` +
      `${problems.length ? `: ${problems.join("; ")}` : " (one value in its history: the same CentralReach employee, no second POST)"}`);
  } else if (exp.kind === "status") {
    const s = p.last_sync_status || "blank";
    line(exp.values.includes(s) ? "PASS" : "FAIL", `${checkId} ${row} hs:${t.id}: last_sync_status ${s} (expected one of ${exp.values.join(", ")})`);
  }
}

// ============================ --e2e-preflight (spec 3.4) ============================
async function e2ePreflight({ workflowsOnly, cutoverDate }) {
  await confirmSandbox();
  const listIdsOf = (text) => [...new Set([...text.matchAll(/"listIds?"\s*:\s*\[?"?(\d+)/g)].map((m) => m[1]))];
  const propsOf = (text) => [...new Set([...text.matchAll(/"property(?:Name)?"\s*:\s*"([^"]+)"/g)].map((m) => m[1]))];
  const flowLine = async (gate, id, expect = {}) => {
    const f = await hs("GET", `/automation/v4/flows/${id}`).catch(() => null);
    if (!f) return line("FAIL", `${gate} flow ${id}: not readable`);
    const text = JSON.stringify(f);
    const date = createDateFilter(f);
    line(f.isEnabled === true ? "PASS" : "FAIL", `${gate} flow ${id} "${f.name}": isEnabled ${f.isEnabled}; enrolment ${f.enrollmentCriteria?.type ?? "-"}` +
      `${listIdsOf(text).length ? `; segments [${listIdsOf(text).join(", ")}]` : ""}${date ? `; accepts records created on or after ${date}` : ""}`);
    if (expect.cutover) {
      const day = cutoverDate ?? todayNewYork();
      line(date && date <= day ? "PASS" : "FAIL", `G0-5 flow ${id}: date filter ${date ?? "not readable (read it on the screen)"}; must include ${day}`);
    }
    if (expect.segments) {
      for (const listId of listIdsOf(text)) {
        const list = await hs("GET", `/crm/v3/lists/${listId}`).catch(() => null);
        console.log(`  segment ${listId} "${list?.list?.name ?? "?"}": filter properties [${propsOf(JSON.stringify(list ?? {})).join(", ")}]`);
      }
    }
    return f;
  };
  // Ledger SH-01 / R01 (QF closed): every employee create body writes BOTH boxes (P.EMPLOYEE_ENTRY_PROPS), so a flow that
  // enrols on either one is accepted; the line names which ones the enrolment and the whole flow read.
  const entryNamesLine = (gate, id, f, object) => {
    const enrol = propsOf(JSON.stringify(f.enrollmentCriteria ?? {}));
    const all = propsOf(JSON.stringify(f));
    const names = object === "deal" ? [P.ENTRY.deal] : Object.keys(P.EMPLOYEE_ENTRY_PROPS);
    const ok = names.some((n) => enrol.includes(n));
    line(ok ? "PASS" : "FAIL", `${gate} flow ${id}: enrolment names ${names.filter((n) => enrol.includes(n)).join(" + ") || "NONE"} of [${names.join(", ")}]` +
      `${object === "deal" ? "" : `; flow reads ${names.filter((n) => all.includes(n)).join(" + ") || "none"} (the create body writes both)`}`);
    return ok;
  };
  for (const [object, id] of Object.entries(P.CREATES_WORKFLOWS)) {
    const f = await flowLine(`G0-5 (${object})`, id, { cutover: true });
    if (f) entryNamesLine(`G0-5 (${object})`, id, f, object);
  }
  for (const [object, id] of Object.entries(P.PROMOTE_WORKFLOWS)) await flowLine(`G0-6 (${object})`, id, { segments: true });
  // 12/04: the employee create webhook flows (12/15: send_to_onboarding = true + the record gate sandbox_test_field; the creates box is no longer read for a create); the
  // re-enrolment triggers are printed as a set-up read (12/15: no REENROL check; centralreach_creates_only is no longer the create gate).
  for (const [object, id] of Object.entries(P.CREATE_WEBHOOK_WORKFLOWS)) {
    const f = await flowLine(`G0-5b create webhook (${object})`, id);
    if (!f) continue;
    const props = propsOf(JSON.stringify(f.enrollmentCriteria ?? {}));
    const reTriggers = propsOf(JSON.stringify(f.enrollmentCriteria?.reEnrollmentTriggersFilterBranches ?? []));
    entryNamesLine("G0-5b", id, f, object);
    line(props.length ? "NOTE" : "FAIL", `G0-5b flow ${id}: enrolment properties [${props.join(", ")}]; ` +
      `test segment ${P.TEST_SEGMENTS[object]}: ${listIdsOf(JSON.stringify(f.enrollmentCriteria ?? {})).includes(P.TEST_SEGMENTS[object]) ? "yes" : "NO"}; re-enrolment triggers [${reTriggers.join(", ")}]`);
  }
  const counter = await flowLine("G0-15 Daily Counter Refresh", P.DAILY_COUNTER_REFRESH);
  if (counter) {
    const sets = propsOf(JSON.stringify(counter.actions ?? counter));
    line("NOTE", `G0-15 ${P.DAILY_COUNTER_REFRESH} properties named in its actions: [${sets.join(", ")}]; writes staffing_status: ${sets.includes("staffing_status") ? "YES (E9.2 runs)" : "no (E9.2 is an exception for Zeke)"}`);
  }
  const flows = [];
  let after;
  do {
    const page = await hs("GET", `/automation/v4/flows?limit=100${after ? `&after=${after}` : ""}`).catch(() => null);
    flows.push(...(page?.results ?? []));
    after = page?.paging?.next?.after;
  } while (after && flows.length < 2000);
  const matchers = [
    ["G0-7 webhook", (f) => /ongoing refresh|cr sync|^cr -|webhook/i.test(f.name ?? "")],
    ["G0-12 payor", (f) => /payor credentialed/i.test(f.name ?? "")],
    ["G0-13 BCBA email mirror", (f) => /email/i.test(f.name ?? "") && String(f.objectTypeId) !== TYPES.deal],
    ["G0-14 active cases", (f) => /active cases sync/i.test(f.name ?? "")],
    ["G0-15 stage detail", (f) => /stage detail/i.test(f.name ?? "")]
  ];
  for (const [gate, match] of matchers) {
    const hits = flows.filter(match);
    if (!hits.length) { line(gate.startsWith("G0-13") || gate.startsWith("G0-12") ? "FAIL" : "NOTE", `${gate}: no flow matches by name (read on the screen)`); continue; }
    for (const h of hits) {
      const full = await hs("GET", `/automation/v4/flows/${h.id}`).catch(() => null);
      const text = JSON.stringify(full ?? {});
      const props = propsOf(text);
      let detail = `; properties read: [${props.join(", ")}]`;
      if (gate.startsWith("G0-7")) {
        const triggers = propsOf(JSON.stringify(full?.enrollmentCriteria?.reEnrollmentTriggersFilterBranches ?? full?.enrollmentCriteria ?? {}));
        detail = `; enrolment filter holds ${RECORD_GATE}: ${props.includes(RECORD_GATE) ? "yes" : "NO"}; trigger properties [${triggers.join(", ")}]`;
        // 12/15 (Zeke Messages 6, 7): the G0-7b check (an entry webhook triggers on centralreach_creates_only) is removed: the
        // creates box is no longer the create gate, so the entry webhook's own trigger sends the create.
        if ([RECORD_GATE, ...GATE_BOXES].some((b) => triggers.includes(b)) && /refresh/i.test(h.name ?? "")) line("FAIL", `G0-8 ${h.id}: a gate property is a refresh trigger`);
        // SF8 / R4-5 (G0-8b): workday_id must trigger BOTH employee refresh workflows (hard gate for E4.5 only; not a smoke blocker).
        if (/refresh/i.test(h.name ?? "") && [TYPES.bcba, TYPES.bt].includes(String(h.objectTypeId))) {
          line(triggers.includes("workday_id") ? "PASS" : "FAIL", `G0-8b ${h.id} "${h.name}" (${String(h.objectTypeId) === TYPES.bcba ? "BCBA" : "BT/RBT"}): workday_id trigger ${triggers.includes("workday_id") ? "present" : "ABSENT: E4.5 stops until Zeke adds it (R4-5; not a smoke blocker)"}`);
        }
      }
      // S7: no read flow may set a stage property the scripts move (dealstage / hs_pipeline_stage).
      const setsStage = P.STAGE_PROPERTIES_SCRIPT_WRITES.filter((sp) => propsOf(JSON.stringify(full?.actions ?? [])).includes(sp));
      if (setsStage.length) line("FAIL", `S7 ${gate} flow ${h.id} "${h.name}": its actions name ${setsStage.join(", ")}: a workflow may own a stage the scripts move; rule before E7`);
      line(h.isEnabled ? "PASS" : "FAIL", `${gate} flow ${h.id} "${h.name}" object ${h.objectTypeId ?? "-"} isEnabled ${h.isEnabled}${detail}`);
      if (!full) line("NOTE", `${gate} flow ${h.id}: definition not readable: read on the screen`);
    }
  }
  if (workflowsOnly) return summary("e2e-preflight", "workflows-only");
  const pipeline = await hs("GET", "/crm/v3/pipelines/deals/default");
  // Review 12/04 (M1, S4) and the 12/04 sandbox read: matched by stage ID (sandbox labels carry an emoji prefix, and
  // 1341412154's label ends "BTBT)"); the label is printed for a by-eye check only.
  for (const key of ["firstThreeDays", "serviceReady", "cold", "paused", "restaffingPausedNoBt", "discharged", "initialAssessment", "pendingIaAuth", "noLabelStage"]) {
    const id = P.STAGES[key];
    const stage = id ? (pipeline?.stages ?? []).find((st) => String(st.id) === String(id)) : null;
    line(stage ? "PASS" : id ? "FAIL" : "NOTE", `G0-15 Case stage ${key}: plan module ${id ?? "null (fill it)"}${stage ? ` = "${stage.label}"` : id ? " NOT in the default pipeline" : ""}`);
  }
  // 12/04 (S4): the stages with no workbook label (outside the 15-ID stage-label table and not Cleanup): pick one for GATE.stages.noLabelStage.
  const noLabel = (pipeline?.stages ?? []).filter((st) => !P.CASE_STAGE_LABELS[st.id] && !P.EXCLUDED_CASE_STAGES.includes(st.id));
  line(P.STAGES.noLabelStage && noLabel.some((st) => st.id === P.STAGES.noLabelStage) ? "PASS" : "NOTE",
    `G0-15 Case stages outside the label table: ${noLabel.map((st) => `${st.id} "${st.label}"`).join("; ") || "none"}; plan module noLabelStage ${P.STAGES.noLabelStage ?? "null (fill it)"}`);
  for (const key of ["cleanup1", "cleanup2", "cleanup3", "cleanup4"]) {
    const stage = (pipeline?.stages ?? []).find((s) => s.id === P.STAGES[key]);
    line(stage ? "PASS" : "FAIL", `G0-15 Case stage ${key} ${P.STAGES[key]}: ${stage ? `"${stage.label}"` : "not in the default pipeline"}`);
  }
  for (const [object, type] of [["bcba", TYPES.bcba], ["bt", TYPES.bt]]) {
    const pipes = await hs("GET", `/crm/v3/pipelines/${type}`).catch(() => null);
    const stages = (pipes?.results ?? []).flatMap((pp) => pp.stages ?? []);
    console.log(`  G0-15 ${object} stages: ${stages.map((s) => `${s.id} "${s.label}"`).join("; ") || "none readable"}`);
  }
  const referral = await propertyDef(TYPES.deal, "referral_other");
  line(referral ? "NOTE" : "FAIL", `G0-9 Case referral_other: ${referral ? `type ${referral.type}/${referral.fieldType}; read-only ${Boolean(referral.modificationMetadata?.readOnlyValue)}` : "not found"}`);
  const nj = await propertyDef(TYPES.bcba, "nj_insurance_labels");
  const njOptions = (nj?.options ?? []).map((o) => o.value);
  // Zeke 2026-11-25: NJ Aetna / Cigna are not tested in the sandbox for now (no NJ Aetna / Cigna status properties): a NOTE.
  line("NOTE", `G0-16 nj_insurance_labels options (NJ Aetna / Cigna not tested in the sandbox, Zeke 2026-11-25): ${njOptions.join(", ") || "none read"}`);
  line("NOTE", "G0-18 (P-22): fill GATE.g018 from the property definitions (an unreadable value HubSpot can hold, or false).");
  // G0-11 (12/04 rule 3): the planned owners exist (the Care Coordinator source; no Team Member is read any more).
  await readOwners();
  // Re-review 12/04 (c): the app settings the timing judges assume. The script makes no Azure call: the runner reads each
  // with the printed az command (read-only, outside the Bash sandbox) and stops if it differs.
  for (const s of P.APP_SETTING_READS) {
    line("NOTE", `AZ-READ ${s.name}: expected "${s.expected}" (${s.why}). Read: az functionapp config appsettings list --name ${P.AZURE_APP.name} ` +
      `--resource-group ${P.AZURE_APP.resourceGroup} --query "[?name=='${s.name}'].value" -o tsv. A different value: STOP, the timing judges do not hold.`);
  }
  await census();
  return summary("e2e-preflight", "-");
}

// ============================ --census (read-only) ============================
async function census() {
  const planned = new Set(allowedPushIds());
  const tag = (id) => `${id} ${planned.has(String(id)) ? "planned" : "NOT PLANNED"}`;
  const OBJECTS = [
    { label: "Case", type: TYPES.deal, crId: "client_id_number", entry: P.ENTRY.deal, yes: P.entryYesOf("deal"), name: "dealname" },
    { label: "BCBA", type: TYPES.bcba, crId: "employee_id", entry: P.ENTRY.bcba, yes: P.entryYesOf("bcba"), name: "last_name" },
    { label: "BT/RBT", type: TYPES.bt, crId: "employee_id", entry: P.ENTRY.bt, yes: P.entryYesOf("bt"), name: "last_name" }
  ];
  let notPlanned = 0;
  // Zeke 12/16: records made before P.RUN_CUTOFF are outside this run: counted per section as "ignored (before cutoff)".
  const ignoredBefore = (hits) => {
    const kept = hits.filter((r) => !P.beforeRunCutoff(createdAtOf(r)));
    return { kept, note: hits.length - kept.length ? `; ignored (before cutoff): ${hits.length - kept.length}` : "" };
  };
  console.log(`\nCensus, read-only. Record IDs only. Run cutoff ${P.RUN_CUTOFF}: older records are ignored (counted only).\n\n(1) Gate boxes held:`);
  for (const o of OBJECTS) {
    const { kept: hits, note } = ignoredBefore(await searchAll(o.type, GATE_BOXES.map((b) => ({ filters: [{ propertyName: b, operator: "EQ", value: "true" }] })), [...GATE_BOXES, o.crId]));
    notPlanned += hits.filter((r) => !planned.has(String(r.id))).length;
    console.log(`  ${o.label}: ${hits.length}${hits.length ? ` -> ${hits.map((r) => tag(r.id)).join("; ")}` : ""}${note}`);
  }
  console.log("\n(2) Unlinked, sandbox_test_field = true, the create trigger is set (Case enter_in_central_reach contains Yes; BCBA / BT/RBT send_to_onboarding = true, 12/11):");
  for (const o of OBJECTS) {
    const { kept: hits, note } = ignoredBefore((await searchAll(o.type, [{ filters: [{ propertyName: o.entry, operator: "HAS_PROPERTY" }, { propertyName: RECORD_GATE, operator: "EQ", value: "true" },
      { propertyName: o.crId, operator: "NOT_HAS_PROPERTY" }] }], [o.entry])).filter((r) => entryValueIsSet(r.properties?.[o.entry], o.yes)));
    notPlanned += hits.length;
    console.log(`  ${o.label}: ${hits.length}${hits.length ? ` -> ${hits.map((r) => tag(r.id)).join("; ")}` : ""}${note}`);
  }
  console.log("\n(3) Sandbox holders of the Workday values used by the update steps:");
  for (const o of OBJECTS.slice(1)) {
    const hits = await searchAll(o.type, [{ filters: [{ propertyName: "workday_id", operator: "IN", values: [...P.SU9_WORKDAY_VALUES] }] }], ["workday_id"]);
    console.log(`  ${o.label}: ${hits.length ? hits.map((r) => `${r.properties?.workday_id} on ${tag(r.id)}`).join("; ") : "none"}`);
  }
  console.log(`\n(4) Records holding an E2E round name (Azure Test R${P.E2E_ROUNDS.join(", R")}):`);
  for (const o of OBJECTS) {
    for (const round of P.E2E_ROUNDS) {
      const { kept: hits, note } = ignoredBefore((await searchAll(o.type, [{ filters: [{ propertyName: o.name, operator: "CONTAINS_TOKEN", value: `R${round}` }] }], [o.name]))
        .filter((r) => String(r.properties?.[o.name] ?? "").includes(`Azure Test R${round}`)));
      notPlanned += hits.filter((r) => !planned.has(String(r.id))).length;
      if (hits.length || note) console.log(`  ${o.label} R${round}: ${hits.length ? hits.map((r) => tag(r.id)).join("; ") : "0"}${note}`);
    }
  }
  // SF4 (second plan check): an older record with the record gate AND a gate box ticked would be synced by
  // the poller once it is on (E5.1). IDs only; Zeke unticks them by hand (the scripts never write a box).
  console.log("\n(5) Records outside this run with sandbox_test_field = true and a gate box true (must be none before E5.1, poller on):");
  let gated = 0;
  for (const o of OBJECTS) {
    const { kept: hits, note } = ignoredBefore((await searchAll(o.type, GATE_BOXES.map((b) => ({ filters: [{ propertyName: RECORD_GATE, operator: "EQ", value: "true" }, { propertyName: b, operator: "EQ", value: "true" }] })), [RECORD_GATE]))
      .filter((r) => !planned.has(String(r.id))));
    gated += hits.length;
    console.log(`  ${o.label}: ${hits.length}${hits.length ? ` -> ${hits.map((r) => r.id).join("; ")}` : ""}${note}`);
  }
  line(gated ? "FAIL" : "PASS", `SF4 ${gated ? `${gated} older record(s) hold sandbox_test_field and a gate box: STOP before E5.1 (poller on) until Zeke unticks them` : "no older record holds sandbox_test_field and a gate box"}`);
  line(notPlanned ? "FAIL" : "PASS", `SU-11 census: ${notPlanned ? `${notPlanned} unplanned entr${notPlanned === 1 ? "y" : "ies"}: STOP (stop rule 2) and tell Zeke` : "nothing unplanned in (1), (2), (4)"}`);
}

// ============================ --grad-permit-link --set COW|NJW ============================
async function gradPermitLink(setId) {
  if (!["COW", "NJW"].includes(setId)) throw new Error("--grad-permit-link is for --set COW (CO-5) or --set NJW (LV-05).");
  if (sameDayStop("grad-permit-link")) return undefined;
  const ids = readJson(`round-${P.setById(setId).round}.json`)?.ids;
  if (!ids?.bcba || !ids?.bcba2) throw new Error(`The ${setId} set file has no bcba / bcba2 IDs.`);
  await confirmSandbox();
  await verifyTarget("bcba", ids.bcba, { extra: ["lba_licensure__ny"] });
  await verifyTarget("bcba", ids.bcba2);
  console.log(`Type ${P.ASSOC.gradPermit}. Holder ${ids.bcba} -> supervisor ${ids.bcba2}.`);
  if (!run.write) { console.log("Dry run: nothing was written."); return summary("grad-permit-link", setId); }
  await associate(TYPES.bcba, ids.bcba, TYPES.bcba, ids.bcba2, [P.ASSOC.gradPermit]);
  const types = await currentLabels(TYPES.bcba, ids.bcba, TYPES.bcba, ids.bcba2);
  line(types.includes(P.ASSOC.gradPermit) ? "PASS" : "FAIL", `CO-5 / LV-05 holder side lists types [${types.join(", ")}] (227 expected)`);
  return summary("grad-permit-link", setId);
}

// ============================ Legacy --round mode (plan print only) ============================
// The 11/24 writer is retired (spec 3.1 removes --refresh; legacy writes refused for rounds 1 to 10).
async function legacyRound(round, { offline }) {
  if (run.write) throw new Error("--round N --write is retired (spec 3.1): use --e2e-sets / --e2e-push. Nothing was written.");
  const v = P.legacyValues(round);
  console.log(`Legacy round ${round} (${v.state.name}), plan only: Case ${v.deal.dealname}; BCBA ${v.bcba.bcba_name}; BT/RBT 1 ${v.bt1.bt_name}.`);
  if (P.E2E_ROUNDS.includes(round)) console.log(`NOTE: round ${round} is the E2E set ${P.setByRound(round).id}; its values come from --e2e-sets.`);
  return summary("round", round);
}

// ============================ --fz2 E4.1 | E8.2 (PHASE B, ruling 3: FZ-2 CentralReach set-up writes) ============================
// The only CentralReach writes of the run: label POSTs and a whole-body contact PUT, each on a CentralReach record THIS
// run created (found by External System ID = the HubSpot ID of a run record, the "Azure Test" marker, equal to the
// HubSpot record's CR ID property, never a NEVER_TOUCH_CR_IDS record). Every call is counted; a write needs --write AND
// the step's own flag (P.FZ2_STEP_FLAGS). Settings are read by name at run time and never printed.
const FZ2_UW2_OVERLAY = Object.freeze({ chosenName: "AzT Chosen", middleInitial: "Z" });
const FZ2_UWB_OVERLAY = Object.freeze({ jobTitle: "AzT Job Title", chosenName: "AzT Chosen" });
export const FZ2_OPS = Object.freeze({
  "E4.1": Object.freeze([
    { key: "E4.1 BL-CLIENT", row: P.FZ2_LABELS["E4.1 BL-CLIENT"].row, target: { set: "NYW", record: "deal" }, add: P.FZ2_LABELS["E4.1 BL-CLIENT"].add },
    { key: "E4.1 UW-2", row: "UW-2 (R7-C6)", target: { set: "NYW", record: "deal" }, overlay: FZ2_UW2_OVERLAY },
    { key: "E4.1 HAND-T", row: P.FZ2_LABELS["E4.1 HAND-T"].row, target: { set: "NYW", record: "bt1" }, add: P.FZ2_LABELS["E4.1 HAND-T"].add },
    { key: "E4.1 BL-ALL", row: P.FZ2_LABELS["E4.1 BL-ALL"].row, target: { set: "NYW", record: "bcba" }, add: "$BL-ALL" },
    { key: "E4.1 UW-B", row: "UW-B (R7-B6)", target: { set: "NYW", record: "bcba" }, overlay: FZ2_UWB_OVERLAY }
  ]),
  "E8.2": Object.freeze([
    { key: "E8.2 LV-03", row: P.FZ2_LABELS["E8.2 LV-03"].row, target: { set: "NJW", record: "deal" }, remove: P.FZ2_LABELS["E8.2 LV-03"].remove }
  ])
});
const crKindOf = (record) => (record === "deal" ? "client" : "employee");
// The CentralReach door of --fz2 (pure; [] = allowed). GET only under /contacts; POST only /contacts/{id}/labels and PUT
// only /contacts/{client|employee}/{id}, for a CR ID in `allowed` (the confirmed run records). Nothing else, ever.
export function fz2CrDoorProblems(method, path, allowed = new Set()) {
  const m = String(method).toUpperCase();
  if (!/^\/contacts\//.test(path)) return [`${m} ${path.split("?")[0]}: outside /contacts`];
  // FIX PASS (review SHOULD-FIX 2): a record from before today is never read either.
  const never = P.NEVER_TOUCH_CR_IDS.find((id) => new RegExp(`/${id}(/|\\?|$)`).test(path));
  if (never) return [`${m} on CR ${never}: a record from before this run is never touched`];
  if (m === "GET") return [];
  const labels = path.match(/^\/contacts\/(\d+)\/labels$/);
  const put = path.match(/^\/contacts\/(client|employee)\/(\d+)$/);
  if (m === "POST" && labels) return allowed.has(labels[1]) ? [] : [`POST labels on CR ${labels[1]}: not a confirmed record of this run`];
  if (m === "PUT" && put) return allowed.has(put[2]) ? [] : [`PUT on CR ${put[2]}: not a confirmed record of this run`];
  return [`${m} ${path}: not on the --fz2 write allow-list`];
}
// Why a CentralReach record may not be written (pure; [] = it may).
export function fz2TargetProblems({ crId, lookedUpId, lastName, hubspotCrId }) {
  const id = String(crId ?? "");
  return [!/^\d+$/.test(id) && "no CentralReach ID",
    P.NEVER_TOUCH_CR_IDS.includes(id) && `CR ${id} is a record from before this run: never touched`,
    String(lookedUpId ?? "") !== id && "the External System ID lookup does not return this record",
    !String(lastName ?? "").includes(P.TEST_MARKER) && `no "${P.TEST_MARKER}" marker in the last name`,
    String(hubspotCrId ?? "").trim() !== id && "the HubSpot record's CR ID property differs"].filter(Boolean);
}
// The label list a POST sends (it replaces the whole set): held + add, or held - remove (pure).
// FIX PASS M7: every ID is a positive integer (read and result); the list is never empty; it keeps every held ID the
// step does not name for removal; a removal names only held IDs. Any breach: nothing sent.
const isLabelId = (x) => Number.isInteger(x) && x > 0;
export function fz2LabelList(held, op, gate = P.GATE) {
  if (!Array.isArray(held)) return { problems: ["the label read is not a list: nothing sent"] };
  if (!held.every(isLabelId)) return { problems: ["the label read holds an ID that is not a positive integer: nothing sent"] };
  let add = op.add ?? [];
  if (add === "$BL-ALL") {
    const id = Number(gate.open?.["BL-ALL"]);
    if (!Number.isInteger(id) || id <= 0) return { problems: ['GATE.open["BL-ALL"] not chosen (a catalogue label outside the managed IDs)'] };
    if (P.BL_ALL_NEVER.includes(id)) return { problems: [`BL-ALL ${id} is on the never list`] };
    if (CENTRAL_REACH_SENDABLE_LABEL_IDS.includes(id)) return { problems: [`BL-ALL ${id} is a managed (sendable) label`] };
    add = [id];
  }
  if (!(op.remove ?? add).every(isLabelId)) return { problems: ["the step names a label ID that is not a positive integer: nothing sent"] };
  const notHeld = (op.remove ?? []).filter((x) => !held.includes(x));
  if (notHeld.length) return { problems: [`the step removes ${notHeld.join(", ")}, which the read does not hold: nothing sent`] };
  const labels = op.remove ? held.filter((x) => !op.remove.includes(x)) : [...new Set([...held, ...add])];
  const dropped = held.filter((x) => !labels.includes(x) && !(op.remove ?? []).includes(x));
  if (dropped.length) return { problems: [`the POST would drop ${dropped.join(", ")}, not named in the step: nothing sent`] };
  if (!labels.length || !labels.every(isLabelId)) return { problems: ["the POST would send an empty or invalid label list: nothing sent"] };
  return { labels, problems: [] };
}
// The PUT body: the whole read (src updateBodyFromRead: no contact form, no blank External System ID; the date of birth
// rebuilt as src does) with the overlay keys laid over under the read's own spelling. A key the read lacks: NOT RUN.
export function fz2OverlayBody(held, overlay, kind) {
  if (!held || typeof held !== "object") return { problems: ["the contact read is empty: nothing sent"] };
  // FIX PASS (review SHOULD-FIX 1): the SSN guard src runs before every core PUT (BR16): an unsendable held SSN: nothing sent.
  const ssnKey = unsendableSsnKey(held);
  if (ssnKey) return { problems: [`NOT RUN: the read holds an SSN value src would not send (${ssnKey}; value not printed)`] };
  const readKeyOf = (key) => Object.keys(held).find((k) => k.toLowerCase() === key.toLowerCase());
  const missing = Object.keys(overlay).filter((k) => readKeyOf(k) === undefined);
  if (missing.length) return { problems: [`NOT RUN: the read holds no ${missing.join(", ")}`] };
  const putKey = kind === "client" ? clientPutKey : (k) => k;
  const mapped = Object.fromEntries(Object.entries(overlay).map(([k, v]) => [putKey(readKeyOf(k)), v]));
  const dobKey = readKeyOf("dateOfBirth");
  const dob = dobKey ? String(held[dobKey] ?? "").match(/^(\d{4}-\d{2}-\d{2})/)?.[1] : null;
  if (dob) mapped[putKey(dobKey)] = `${dob}T00:00:00.000Z`;
  return { body: updateBodyFromRead(mapped, held, putKey), problems: [] };
}
const CR_SETTING_NAMES = ["CR_CLIENT_ID", "CR_CLIENT_SECRET", "CR_API_KEY", "CR_BASE_URL", "CR_TOKEN_URL"];
const cr = { settings: null, token: null, allowed: new Set(), writes: 0 };
function loadCrSettings() {
  let values;
  try { values = JSON.parse(readFileSync(resolve("local.settings.json"), "utf8"))?.Values || {}; } catch { throw new Error("local.settings.json could not be read as JSON (run from the repo root)."); }
  const missing = CR_SETTING_NAMES.filter((n) => !String(values[n] ?? "").trim());
  if (missing.length) throw new Error(`Missing in local.settings.json Values: ${missing.join(", ")}`);
  return Object.fromEntries(CR_SETTING_NAMES.map((n) => [n, String(values[n]).trim()]));
}
async function crCall(method, path, body) {
  const problems = fz2CrDoorProblems(method, path, cr.allowed);
  if (problems.length) throw new Error(`Refused ${method} (CentralReach): ${problems.join("; ")}`);
  if (method !== "GET" && !run.write) throw new Error(`Dry run: refused ${method} ${path.replace(/\d+/g, "{id}")}`);
  if (method !== "GET") { const day = writeDayProblem(); if (day) throw new Error(`Refused ${method}: ${day}`); }
  if (!cr.token) {
    run.crCalls += 1;
    const res = await fetch(cr.settings.CR_TOKEN_URL, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
      body: new URLSearchParams({ grant_type: "client_credentials", client_id: cr.settings.CR_CLIENT_ID, client_secret: cr.settings.CR_CLIENT_SECRET, scope: "cr-api" }).toString() })
      .catch(() => { throw new Error("The token request got no answer (is NODE_USE_ENV_PROXY=1 set?)."); });
    cr.token = res.ok ? (await res.json().catch(() => null))?.access_token : null;
    if (!cr.token) throw new Error(`Token request failed (HTTP ${res.status}).`);
  }
  run.crCalls += 1;
  if (method !== "GET") cr.writes += 1;
  const res = await fetch(`${cr.settings.CR_BASE_URL.replace(/\/+$/, "")}${path}`, { method,
    headers: { Authorization: `Bearer ${cr.token}`, "x-api-key": cr.settings.CR_API_KEY, Accept: "application/json", ...(body ? { "Content-Type": "application/json" } : {}),
      ...(method === "GET" ? { "Cache-Control": "no-cache", Pragma: "no-cache" } : {}) }, body: body ? JSON.stringify(body) : undefined })
    .catch(() => { throw new Error(`A ${method} got no answer.`); });
  if (res.status === 404 && method === "GET") return null;
  if (!res.ok) throw new Error(`${method} ${path.replace(/\d+/g, "{id}")} -> HTTP ${res.status}`);
  const text = await res.text();
  try { return text ? JSON.parse(text) : null; } catch { return null; }
}
// FIX PASS M7: a read with any item that is not a positive integer label ID is no read (null): nothing is sent.
export const readLabels = (data) => {
  const list = Array.isArray(data) ? data : data?.labels ?? data?.labelIds ?? data?.results;
  if (!Array.isArray(list)) return null;
  const ids = list.map((x) => Number(x && typeof x === "object" ? x.labelId : x));
  return ids.every((x) => Number.isInteger(x) && x > 0) ? ids : null;
};
// Finds and confirms the CentralReach record of one run record; adds it to cr.allowed. Returns { crId, kind } or null.
async function fz2Confirm(target) {
  const t = resolveTarget(target);
  if (!t.id) { line("FAIL", `${t.label}: not created in this run (no HubSpot ID in the round file): refused`); return null; }
  const crProp = P.CR_ID_PROPERTY[t.object];
  const rec = await verifyTarget(t.object, t.id, { extra: [crProp], recordGate: null });
  const kind = crKindOf(target.record);
  const lookup = await crCall("GET", `/contacts/${kind}/byExternalSystemId?ExternalSystemId=${encodeURIComponent(t.id)}`);
  const lookedUpId = String(lookup?.contact?.contactId ?? "");
  // FIX PASS (SHOULD-FIX 2): the CR ID --e2e-status saved for this record (not the same HubSpot read twice).
  const savedCrId = String(readJson(HUBSPOT_STATE_FILE)?.[`${target.set}.${target.record}`]?.crId ?? "");
  if (P.NEVER_TOUCH_CR_IDS.includes(lookedUpId)) { line("FAIL", `${t.label}: the lookup returns a record from before this run: refused, not read`); return null; }
  const contactRead = /^\d+$/.test(lookedUpId) ? await crCall("GET", `/contacts/${kind}/${lookedUpId}`) : null;
  const contact = contactRead?.contact ?? contactRead;
  const lastName = contact ? Object.entries(contact).find(([k]) => k.toLowerCase() === "lastname")?.[1] : "";
  const problems = fz2TargetProblems({ crId: rec[crProp], lookedUpId, lastName, hubspotCrId: savedCrId });
  if (problems.length) { line("FAIL", `${t.label} cr:${rec[crProp] || "-"}: refused (${problems.join("; ")})`); return null; }
  cr.allowed.add(lookedUpId);
  return { crId: lookedUpId, kind, label: t.label, contact };
}
async function fz2({ fz2: step, fz2Yes = [], offline }) {
  const ops = FZ2_OPS[step];
  if (!ops) throw new Error(`--fz2 takes ${Object.keys(FZ2_OPS).join(" or ")}.`);
  for (const op of ops) console.log(`  ${op.key} (${op.row}) on ${op.target.set}/${op.target.record}: ${op.overlay ? `GET, PUT the whole read with ${Object.keys(op.overlay).join(", ")} laid over, GET`
    : `GET labels, POST held ${op.remove ? `minus ${op.remove.join(", ")}` : `plus ${op.add === "$BL-ALL" ? 'GATE.open["BL-ALL"]' : op.add.join(", ")}`}, ` +
      `GET labels (re-read until ${CR_LABEL_READ_LAG_MS / 1000} s after the POST, at most ${labelReadBackMaxReads()} reads: the ~2 min label read lag)`} (1 counted write)`);
  if (offline) return summary("fz2", step);
  if (!run.write || !fz2Yes.includes(step)) {
    line("FAIL", `STOP (ruling 3): the FZ-2 writes need --write and ${P.FZ2_STEP_FLAGS[step]}. Nothing is called.`);
    return summary("fz2", step);
  }
  if (sameDayStop("fz2")) return undefined;
  await confirmSandbox();
  cr.settings = loadCrSettings();
  for (const op of ops) {
    const rec = await fz2Confirm(op.target);
    if (!rec) continue;
    if (op.overlay) {
      const { body, problems } = fz2OverlayBody(rec.contact, op.overlay, rec.kind);
      if (problems.length) { line("SKIP", `${op.key} ${rec.label}: ${problems.join("; ")}`); continue; }
      await crCall("PUT", `/contacts/${rec.kind}/${rec.crId}`, body);
      const after = await crCall("GET", `/contacts/${rec.kind}/${rec.crId}`);
      const held = after?.contact ?? after ?? {};
      const ok = Object.entries(op.overlay).every(([k, v]) => String(Object.entries(held).find(([x]) => x.toLowerCase() === k.toLowerCase())?.[1] ?? "") === v);
      line(ok ? "PASS" : "FAIL", `${op.key} ${rec.label} cr:${rec.crId}: ${Object.keys(op.overlay).join(", ")} read back ${ok ? "as written" : "differently"} (values not printed)`);
      continue;
    }
    const before = readLabels(await crCall("GET", `/contacts/${rec.crId}/labels?_t=${Date.now()}`));
    if (!before) { line("FAIL", `${op.key} ${rec.label}: the label read failed or is not a list of label IDs: nothing sent (M7)`); continue; }
    const { labels, problems } = fz2LabelList(before, op);
    if (problems.length) { line("FAIL", `${op.key} ${rec.label}: ${problems.join("; ")}`); continue; }
    await crCall("POST", `/contacts/${rec.crId}/labels`, { labels: labels.map((labelId) => ({ labelId })) });
    // 12/19 (W4): a label read lags the POST by about 2 minutes: re-read until it holds the list or 150 s have passed.
    const postMs = Date.now();
    const holds = (after) => labels.every((x) => after.includes(x)) && (op.remove ?? []).every((x) => !after.includes(x));
    const back = await readBackUntil({ writeMs: postMs, sleep, ok: holds,
      read: async () => readLabels(await crCall("GET", `/contacts/${rec.crId}/labels?_t=${Date.now()}`)) ?? [] });
    line(back.ok ? "PASS" : "FAIL", `${op.key} ${rec.label} cr:${rec.crId}: labels before [${before.join(", ")}] after [${back.value.join(", ")}] ` +
      `(read ${back.reads}x, ${Math.round(back.waitedMs / 1000)} s after the POST)`);
  }
  // FIX PASS (SHOULD-FIX 3): more writes than planned is a FAIL.
  line(cr.writes > ops.length ? "FAIL" : "PASS", `FZ-2 ${step}: CentralReach writes ${cr.writes} (planned ${ops.length}).`);
  return summary("fz2", step);
}

// ============================ Main ============================
export function parseArgs(argv) {
  const value = (flag) => (argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined);
  const modes = ["--fz2", "--census", "--e2e-sets", "--e2e-readback", "--e2e-handmade", "--e2e-contact-dob", "--e2e-archive", "--assoc-limit", "--e2e-preflight", "--e2e-push", "--e2e-status", "--grad-permit-link", "--round"].filter((m) => argv.includes(m));
  if (modes.length !== 1) throw new Error("Give exactly one mode: --e2e-preflight, --e2e-sets, --e2e-readback, --e2e-handmade, --e2e-contact-dob, --e2e-archive, --assoc-limit raise|restore, --e2e-push <PUSH>, --e2e-status <CHECK>, --census, --grad-permit-link --set COW|NJW, or --round N.");
  if (argv.includes("--refresh")) throw new Error("--refresh is removed (spec 3.1).");
  const mode = modes[0].slice(2);
  const readOnly = ["census", "e2e-preflight", "e2e-status", "e2e-readback"].includes(mode);
  const part = value("--part") === undefined ? undefined : Number(value("--part"));
  return {
    mode, readOnly,
    write: argv.includes("--write") && !readOnly && !argv.includes("--offline"),
    offline: argv.includes("--offline"),
    decoys: argv.includes("--decoys"), // --e2e-sets only: the decoy PATCHes (off by default; not in spec Revision 3)
    limitAction: value("--assoc-limit"), zekeYes: argv.includes(P.FZ5_YES_FLAG), // --assoc-limit only (FZ-5)
    push: value("--e2e-push"), check: value("--e2e-status"), only: value("--only"), set: value("--set"), part, at: value("--at"),
    onlySteps: value("--only-steps"), settleOnly: value("--settle-only"), // --e2e-push only (12/16: resume a cut-off part)
    round: value("--round") === undefined ? undefined : Number(value("--round")),
    workflowsOnly: argv.includes("--workflows-only"), cutoverDate: value("--cutover-date"),
    // PHASE B: ruling 3 (FZ-2 step flags). 12/15 (Zeke Q12-3): the WH-503 window and PENDING ZEKE flags are removed.
    fz2: value("--fz2"), fz2Yes: Object.entries(P.FZ2_STEP_FLAGS).filter(([, flag]) => argv.includes(flag)).map(([st]) => st)
  };
}

export async function main(argv = process.argv.slice(2)) {
  const a = parseArgs(argv);
  run.write = a.write;
  if (a.mode === "e2e-push") {
    if (P.PUSH_GROUPS[a.push]) throw new Error(`${a.push} runs as sub-pushes, one at a time: ${P.PUSH_GROUPS[a.push].join(", ")}.`);
    if (!P.PUSHES[a.push]) throw new Error(`Unknown push ${a.push}. Known: ${P.RUN_ORDER.join(", ")}`);
    if (a.part !== undefined && !Number.isInteger(a.part)) throw new Error("--part takes a number.");
    if ((a.onlySteps !== undefined || a.settleOnly !== undefined) && a.part === undefined) throw new Error("--only-steps / --settle-only name steps of one part: give --part N.");
    for (const f of ["onlySteps", "settleOnly"]) if (a[f] !== undefined && (!a[f] || a[f].startsWith("--"))) throw new Error(`--${f === "onlySteps" ? "only-steps" : "settle-only"} takes step keys (for example Q8-4b-T,DOB-B).`);
    if (P.PUSHES[a.push].edits.some((e) => e.at) && !a.offline && !a.at) throw new Error(`${a.push} needs --at HH:MM:SSZ (LV-04 b: 07:59:30Z).`);
    return e2ePush(a.push, a);
  }
  if (a.mode === "fz2") return fz2(a);
  if (a.mode === "e2e-sets") return e2eSets(a);
  if (a.mode === "e2e-readback") return e2eReadback(a);
  if (a.mode === "e2e-handmade") return e2eHandmade(a);
  if (a.mode === "e2e-contact-dob") return e2eContactDob(a);
  if (a.mode === "e2e-archive") return e2eArchive(a);
  if (a.mode === "assoc-limit") return assocLimit(a);
  if (a.mode === "e2e-status") {
    for (const id of P.checkIds(a.check)) await e2eStatus(id);
    return undefined;
  }
  if (a.mode === "e2e-preflight") return e2ePreflight(a);
  if (a.mode === "census") { await confirmSandbox(); await census(); return summary("census", "-"); }
  if (a.mode === "grad-permit-link") return gradPermitLink(a.set);
  if (!Number.isInteger(a.round) || a.round < 1 || a.round > 20) throw new Error("Give --round N (1 to 20).");
  return legacyRound(a.round, a);
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((e) => {
    console.error(`Stopped: ${e.message}`);
    summary("stopped", "-");
    process.exitCode = 1;
  });
}
