# Tracker review 3: "Phase one cutover" items, first half (A-10 to O-65)

Read-only review, 2026-11-24 (after the ~22:30 UTC hand-off state). Scope: the 38 tracker items whose `blocks` is "Phase one cutover", sorted by id, items 1 to 38 of 75 (`open-items.json`).

No HubSpot, CentralReach, Azure or Google call was made. No git write. No existing file was edited. Code was read at HEAD `fcb300e` (`src/` has no uncommitted change; `git diff --stat HEAD -- src` is empty). `git status -sb` shows `architecture-update...origin/architecture-update` with nothing ahead, so the branch is pushed.

Abbreviations: W = `docs/workstreams/architecture-update/`; N = the side-session notes folder; BCOI = `N/build-chat-2-open-items-2026-11-24.md`; PKG = `W/BUILD-PACKAGE-DRAFT-2026-11-23.md`; GID = `W/GUIDE-INSERT-DRAFT-PRODUCTION-GATING-2026-11-23.md`; spec = the CentralReach API spec `cr-api-list-100826.json` (local copy in `/private/tmp/claude-501/crspec/`). "Phase one" = creates of new records plus later updates of those records; records already in CentralReach are phase two.

---

## 1. Summary

| Verdict | Count | Items |
|---|---|---|
| CONFIRMED-OPEN | 19 | A-5, CRU-RATE, GT-138702, GUIDE-B1, GUIDE-B2, GUIDE-B3, NL-d, NL-e, NL-f, NL-g, O-17, O-20, O-28, O-29, O-46, O-61, O-62, O-63, O-65 |
| ALREADY-DONE | 4 | A-10, NO-MERGE, O-25, O-43 |
| STALE-OR-WRONG | 4 | GT-BASE, O-14, O-18, O-19 |
| DUPLICATE | 4 | GT-C38 (of GUIDE-B1), GT-REMOVALS (of GUIDE-B1/B2), L4 (of run-sheet UW legs, ledger N1-EMP / N1-CLI), O-34 (of GUIDE-B1 to B3) |
| NOT-NEEDED-FOR-PHASE-ONE | 7 | BP-B2, GD-LEFT, NL-b, O-23, O-24, O-48, O-51 |
| **Total** | **38** | |

**Real cutover blockers: 5 items, 4 pieces of work.**
1. NL-f: filled employee pay types / pay codes are sent back untested (O-63 stays open only because of this and the run sheet).
2. L4 / O-63: the run sheet's UW-1 to UW-5 `--unmapped compare` legs must pass (they are the L4 smoke).
3. O-62: the daily CentralReach call count and alarm (item 19). Zeke already decided it is built before cutover ("Yes to all please").
4. O-65: two BCBAs need `lba_licensure__ny` = Grad Permit in HubSpot production (new Cases for them would send a wrong name to 131308).

Two more become blockers only if Zeke answers "stop sending": GT-138702 and O-20 (each is then a small code change).

Questions for Zeke: **9** (section 4). Items that can be closed now: **19** (section 5).

---

## 2. Table

| id | verdict | blocks cutover? | owner | next action |
|---|---|---|---|---|
| A-10 | ALREADY-DONE | no | none | Close: the six production option values were read 2026-11-20 and equal the code's lists |
| A-5 | CONFIRMED-OPEN (low) | no | Zeke | Move to the phase two 9.4 check; accept for phase one |
| BP-B2 | NOT-NEEDED-FOR-PHASE-ONE | no | builder chat | Move to "after cutover" tidy-up; unreachable in production |
| CRU-RATE | CONFIRMED-OPEN (low) | no | Zeke, United Care | Add one line to the United Care question list |
| GD-LEFT | NOT-NEEDED-FOR-PHASE-ONE | no | Zeke | Zeke answers "no extra inserts" (Q4) |
| GT-138702 | CONFIRMED-OPEN | only if Zeke says stop | Zeke | Zeke answers Q2 (recommend keep, add guide note) |
| GT-BASE | STALE-OR-WRONG | no | testing chat | Close as decided (decision 14); text already drafted as GID N-19 in Batch 2 |
| GT-C38 | DUPLICATE of GUIDE-B1 | no | testing chat | Close; GID X-32+42 / X-32b already name `bt_rbt_2_work_schedule` |
| GT-REMOVALS | DUPLICATE of GUIDE-B1/B2 | no | testing chat | Close into GUIDE-B2 (N-19) and B1 (X-43b); optional one-line note for the retired labels |
| GUIDE-B1 | CONFIRMED-OPEN | no (recommended before) | Zeke, testing chat | Zeke approves the text (Q5); re-read the Doc revision; write |
| GUIDE-B2 | CONFIRMED-OPEN | no | Zeke, testing chat | Write after B1 from a fresh read |
| GUIDE-B3 | CONFIRMED-OPEN | no | Zeke, testing chat | Needs O-21 answered first (Q5) |
| L4 | DUPLICATE of run sheet UW-1 to UW-5 | yes (through the retest) | testing chat | Close into ledger N1-EMP / N1-CLI; they run in S1, S1u, S2 and the poller legs |
| NL-b | NOT-NEEDED-FOR-PHASE-ONE | no | Zeke (phase two) | Move to phase two; a phase one create always sends a date |
| NL-d | CONFIRMED-OPEN | no (guard is fail-safe) | Zeke, Danny, CentralReach support | Ask Danny Q8; if SSNs are kept in CentralReach, send O-75 question 3 |
| NL-e | CONFIRMED-OPEN (narrowed) | no | testing chat | Optional: add the plain keys to the P-17 run; spec shows read and PUT names are identical |
| NL-f | CONFIRMED-OPEN | **yes** (employee updates) | Zeke, then testing or builder chat | Zeke answers Q6 (option A names, or option B guard) |
| NL-g | CONFIRMED-OPEN | no | Zeke | Zeke answers Q7 (accept as resting test data) |
| NO-MERGE | ALREADY-DONE | no | none | Close; decided ("We will do your recommendation please"); branch is pushed |
| O-14 | STALE-OR-WRONG | no | none | Close: Zeke 11/23 "No code"; both Location #2 properties empty on 2,882 Cases |
| O-17 | CONFIRMED-OPEN (decision) | no | Zeke | Zeke answers Q3 (recommend: not sent until United Care creates a field) |
| O-18 | STALE-OR-WRONG | no | none | Close: closed 11/23 by Zeke's "if these are marked required…" rule |
| O-19 | STALE-OR-WRONG | no | none | Close: same 11/23 rule; `Unsure` sends no pair (as built) |
| O-20 | CONFIRMED-OPEN (decision) | only if Zeke says stop | Zeke | Zeke answers Q1 (recommend keep, add guide note) |
| O-23 | NOT-NEEDED-FOR-PHASE-ONE | no | United Care | Move to phase two; the four records are existing records |
| O-24 | NOT-NEEDED-FOR-PHASE-ONE | no | Zeke, Danny | Move to HubSpot hygiene; the integration does not read that workflow's output |
| O-25 | ALREADY-DONE (code) | no | Zeke (optional look) | Close; code calls only `/crm/v3` and `/crm/v4`; optional app-overview look after deploy |
| O-28 | CONFIRMED-OPEN | no | Zeke (screen check), Sara | Zeke looks at test client 5384589 in CentralReach after retest S2 |
| O-29 | CONFIRMED-OPEN | no (send the notice before go-live) | Zeke, Danny | Zeke answers Q9; Danny sends the staff rule |
| O-34 | DUPLICATE of GUIDE-B1 to B3 | no | testing chat | Close into the three GUIDE items |
| O-43 | ALREADY-DONE | no | none | Close: Zeke answered 11/23 (PKG section C); code gives the same result |
| O-46 | CONFIRMED-OPEN (low) | no | United Care | One line on the United Care question list |
| O-48 | NOT-NEEDED-FOR-PHASE-ONE | no | United Care | Move to phase two; existing records only |
| O-51 | NOT-NEEDED-FOR-PHASE-ONE | no | Zeke, Danny | Move to phase two / follow-up; not a guide requirement, held by Zeke 11/23 |
| O-61 | CONFIRMED-OPEN (decision) | no | Zeke | Zeke answers Q9b (recommend: after phase one) |
| O-62 | CONFIRMED-OPEN | **yes** (decided by Zeke) | testing chat, Zeke (Azure word), Danny | Save the call-count query in the repo, create the alert on Zeke's word, run H-Q4 read-only, send H-Q1 to H-Q3 |
| O-63 | CONFIRMED-OPEN (state stale) | **yes** | testing chat, Zeke | Close when NL-f is settled and the run sheet UW legs pass |
| O-65 | CONFIRMED-OPEN | **yes** (the two BCBAs) | United Care / Zeke (HubSpot production) | Set `lba_licensure__ny` = Grad Permit on BCBAs 45994302542 and 61130820723; add the 10 links when possible |

---

## 3. Per item detail

### A-10 Check production insurance-type option values
- **Verdict: ALREADY-DONE.** BUILD-PLAN "Read from HubSpot production on 2026-11-20 (read-only, decision 33)", `BUILD-PLAN.md:298`: "Every value the mappers match exists with the same spelling: … `n1_what_type_of_insurance` (the same six values as the sandbox) … Step 9.6 no longer needs to re-check them." The code matches those six (`src/mappings/client/buildClientMetadata.mjs:84-88`): Medicaid FFS, Medicaid FFS - NJ, Medicaid FFS - CO use the Medicaid pair; Commercial Enrolled, Commercial OON the commercial pair; anything else sends blank. Production counts: `DECISIONS-EVIDENCE-CASES-2026-11-23.md:222-224`.
- **Requirement accurate?** Yes: decision 32 (`BUILD-PLAN.md:171`), guide C31 "by insurance type" (`guide-extract-2026-11-24.md:530`).
- **Fix:** none. The stale rows are `BUILD-PLAN.md:1176` (A-10 "Open assumption") and BCOI row A-10; they should say closed.
- **Before cutover:** no. **Who/next:** close.

### A-5 HubSpot record ID never equals an External System ID
- **Verdict: CONFIRMED-OPEN (low).** Fact: a new employee with a blank `workday_id` is created with the HubSpot record ID as External System ID (`src/mappings/employees/buildEmployeePayload.mjs:23-31`), and the worker looks up by External System ID (`src/lib/centralReachClient.mjs:183-226`). A wrong link needs an existing CentralReach employee whose External System ID equals that 11-digit number; Workday IDs are 7 digits (decision 58). No count has been made.
- **Requirement accurate?** Yes, BR3; BUILD-PLAN 9.4 (`BUILD-PLAN.md:995`) lists the count under "Existing employees".
- **Fix:** the count is right but belongs to the 9.4 phase two review. Assumption: no CentralReach employee holds an 11-digit External System ID that another HubSpot record owns.
- **Before cutover:** no; the probability is very low and the 9.4 step is phase two. **Who/next:** Zeke accepts for phase one; the count runs with 9.4.

### BP-B2 Employee worker keeps the old omitted-field behaviour
- **Verdict: NOT-NEEDED-FOR-PHASE-ONE** (the code gap is real but cannot be reached in production).
- Facts: the employee call passes no fourth argument (`src/workflows/employeeSyncWorkflow.mjs:1005-1009`), unlike the client (`src/workflows/clientSyncWorkflow.mjs:631-636`). But the employee omit list holds only the two HubSpot-link fields, and only when the mapper warns `missing_hubspot_portal_id` (`employeeSyncWorkflow.mjs:781-789`), which happens when the record link cannot be built (`buildEmployeePayload.mjs:66-77`). `HUBSPOT_PORTAL_ID` is a required setting (`src/lib/config.mjs:40, 55`; the app refuses to run without it, `config.mjs:166`). So in production the employee omit list is empty and the missing argument changes nothing.
- **Requirement accurate?** Decision 66 (b) and its own note "The employee worker still uses the old behaviour (follow-up)" (`BUILD-PLAN.md:205`). Correct as a code note, wrong as a cutover blocker.
- **Fix:** keep the recommended one-line change (pass `unfinishedFieldHashes`) with a test, in a later tidy-up pass.
- **Before cutover:** no. **Who/next:** builder chat, after cutover.

### CRU-RATE Provider hourly rate key names differ between read and update
- **Verdict: CONFIRMED-OPEN (low).** Spec check (this review): the employee GET model `ImportEmployeeReturn` has `providerHourlyRate`; the PUT model `EmployeePutRequest` has `providerDriveTimeHourlyRate`; every other employee key has the same name in both except `languages`/`language` and `type`. The build echoes read keys by their read names, so a filled `providerHourlyRate` would go out under a name the PUT does not take. Whether the two names are the same CentralReach field is not known (assumption either way). L3 read 15 production employees: neither key appears in any of them (`cr-live-checks-L1-L3-2026-11-24.md:55-79`, union of keys).
- **Requirement accurate?** BR16 / decision 67, yes.
- **Fix:** the recommendation is right. Simplest: ask United Care; only if they use it, test one filled value on test employee 5338681.
- **Before cutover:** no (0 of 15 sampled; a new hire is unlikely to have it before the first update). **Who/next:** add to the United Care list: "Do staff fill the employee 'Provider hourly rate' or 'Drive time hourly rate' in CentralReach?"

### GD-LEFT Guide lines left without an insert
- **Verdict: NOT-NEEDED-FOR-PHASE-ONE.** The lines are history and instruction lines whose live rows are already covered (`apply-recency-guide-draft-log-2026-11-24.md:60-68`: L1268/L1598/L1608 covered by the L790/L860 notes; L832/L1298/L1432 covered by L384/L609/L735; L672-679 has no anchor; W2-W6 do not concern Guardian triggers).
- **Requirement accurate?** "Latest requirement wins" is a reading rule, not a requirement the code fails.
- **Fix:** answer "no extra inserts". The X-36a "must hold" sentence is a trigger-list requirement for Zeke's own workflow work (PD6), not a guide gap.
- **Before cutover:** no. **Who/next:** Zeke, Q4.

### GT-138702 Case link field 138702 sent but not in the guide
- **Verdict: CONFIRMED-OPEN (a decision).** Facts: `HUBSPOT_LINK_TO_CASE_RECORD: 138702` (`src/constants/centralReach.mjs:165`), written from the Case record URL (`guide-to-code-trace-2026-11-24.md:313`). BUILD-PLAN C37 says "mirrors the employee rule", status "built (old)" (`BUILD-PLAN.md:661`); the older field map already lists it (`docs/hubspot-centralreach-field-mappings-current-state.md:317`), so the deployed code sends it today. No Zeke quote found (confirmed: grep of BUILD-PLAN, PKG, OPEN-ITEMS, WAVE-2-LOG).
- **Requirement accurate?** Yes: Zeke 11/24 "The only fields we should be sending over that are updating in CentralReach are the fields that are listed on the Google Doc as requirements." (`SANDBOX-TESTING-HANDOFF.md`, rulings). Note: that sentence was said about the send-back fix; applying it to this field is the trace's reading.
- **Fix:** recommended "keep and add a guide note". The CentralReach field exists only to hold this link, it is the Case twin of 138703 which the guide lists (L406, L433), and it is already live. Stopping it is a code change plus a test.
- **Before cutover:** only if Zeke says stop. **Who/next:** Zeke, Q2; then the testing chat drafts one guide note.

### GT-BASE Base labels sent but not listed in the guide
- **Verdict: STALE-OR-WRONG** (decided). Decision 14, 11/20: "The base labels All Clients, All Employees and Clinical are kept and always sent." (`BUILD-PLAN.md:153`). The guide text is already drafted: GID N-19, "11/24 — Decided (Zeke approved the recommendation): … The base labels All Clients, All Employees and Clinical are always sent. Already in place." (`GID:1090`), in Batch 2.
- **Requirement accurate?** No: the 11/24 sentence about "fields … listed on the Google Doc" does not override his own 11/20 label decision; the gap is only that the Doc is not written.
- **Fix:** none in code. Write GUIDE-B2.
- **Before cutover:** no. **Who/next:** close; tracked by GUIDE-B2.

### GT-C38 Guide names a different BT 2 hours property
- **Verdict: DUPLICATE of GUIDE-B1.** The open point in the item ("Whether they are different properties was not verified") is settled: "The older `hours_bt_work_schedule_2` holds 0 on 1,876 of 1,878 filled Cases. It never equals `bt_rbt_2_work_schedule` where both are filled (0 of 11). It is a stale default" (`DECISIONS-EVIDENCE-CASES-2026-11-23.md:119`). The guide note already names the property the code reads: GID X-32+42 "11/21 — Zeke: Total Assigned Hours is the sum of hours_bt_work_schedule_1 and bt_rbt_2_work_schedule" (`GID:282`), Batch 1.
- **Requirement accurate?** Decision 41 (`BUILD-PLAN.md:180`), yes.
- **Before cutover:** no. **Who/next:** close into GUIDE-B1.

### GT-REMOVALS Label removals and the Salaried ID need guide notes
- **Verdict: DUPLICATE of GUIDE-B2 (N-19) and GUIDE-B1 (X-43b).** Label removal: decisions 13 and 14 (`BUILD-PLAN.md:152-153`) and GID N-19 (`GID:1090`). Salaried ID: "work_status = Salaried sends the employee label Salaried (1132653)" (`GID:378`, X-43b). Residual: the removal of retired labels 1156742 / 1156744 / 1156745 has no drafted note. The guide itself says "Labels Zeke is removing, per Sara: … Do not create them, do not send them, and do not require them." (`guide-extract-2026-11-24.md:222`); removing them from a client matches that intent; 1156744 and 1156745 are no longer in the CentralReach catalog (`guide-to-code-trace-2026-11-24.md:316`).
- **Fix:** close; optional one-sentence note for the retired labels in Batch 2.
- **Before cutover:** no. **Who/next:** testing chat.

### GUIDE-B1 Approve and write guide Batch 1 (46 inserts)
- **Verdict: CONFIRMED-OPEN.** Not written (`SANDBOX-TESTING-HANDOFF.md` "Guide text": "NOT shown to Zeke yet, NOT written"). Seven inserts approved 11/24 ("Yes, all 7"); A, C, C2 changed since (`GID:58-77`).
- **Requirement accurate?** Partly. BUILD-PLAN 9.9 "Record the final state in the guide. Claude, on Zeke's request" (`BUILD-PLAN.md:1000`) is listed after go-live 9.8, so it is not a technical gate. It matters because United Care reads the guide as the requirement document and A bullets 4, 6, 7 describe the production gating.
- **Fix:** right as written (re-read the revision; the saved index read may be lost, PT-38).
- **Before cutover:** recommended, not required. **Who/next:** Zeke, Q5.

### GUIDE-B2 Approve and write guide Batch 2 (34 inserts)
- **Verdict: CONFIRMED-OPEN.** Indexes are recomputed after Batch 1 (`GID` "Batch 2 request list … indexes to be recomputed").
- **Before cutover:** no. **Who/next:** testing chat after B1, on Zeke's word.

### GUIDE-B3 Approve and write guide Batch 3 (51 inserts)
- **Verdict: CONFIRMED-OPEN.** B3-01 to B3-06 and B3-46 depend on O-21 (`GID` open question 5). O-21 is on the tracker under "Sandbox retest".
- **Before cutover:** no. **Who/next:** Zeke answers O-21 (Q5), then write.

### L4 End-to-end smoke after the live checks
- **Verdict: DUPLICATE** of the run sheet's UW-1 to UW-5 legs (ledger lines N1-EMP and N1-CLI, `sandbox-coverage-ledger-2026-11-24.md:1406-1407`). They do exactly L4: an employee and a client update with real core edits (S2), a metadata-only run (S1u), `--unmapped compare` of every unmapped key, plus the poller legs; the run sheet stops the whole run on any BLANKED, CHANGED or ABSENT key (`sandbox-rounds/retest-run-sheet-2026-11-24.md:66`, row 6 at `:24`).
- **Requirement accurate?** BR16, yes.
- **Fix:** none beyond the run sheet. The one thing L4 wanted that the run sheet cannot give is a record holding NL-e / NL-f keys; see those items.
- **Before cutover:** yes, through the retest. **Who/next:** close into N1-EMP / N1-CLI.

### NL-b Employee date of birth missing from most CentralReach reads
- **Verdict: NOT-NEEDED-FOR-PHASE-ONE.** Facts: an employee create sends the HubSpot date or the placeholder when blank (`src/lib/centralReachClient.mjs:708-710`), so every integration-created employee holds a date. The test employee's read carries `dateOfBirth` and a rebuilt date was accepted (`cr-live-checks-L1-L3-2026-11-24.md:160`; decision 65, `BUILD-PLAN.md:204`). The absent-key stop applies only when HubSpot's date is blank (`src/lib/mappedState.mjs:341-354`). Assumption: CentralReach does not later drop a date the integration set (no evidence either way).
- **Requirement accurate?** Decision 65 and O-64, yes; the item itself already says "existing staff (phase two)".
- **Fix:** keep the error (safe). The "one read of an integration-created employee" is already satisfied by 5338681.
- **Before cutover:** no. **Who/next:** move to phase two (count blank-date in-scope employees then).

### NL-d Find out how CentralReach returns a filled SSN
- **Verdict: CONFIRMED-OPEN.** L2: 15 production employees, `ssn` present on 12, filled on 0, absent on 3 (`cr-live-checks-L1-L3-2026-11-24.md:60, 129-144`). The guard sends back only blank, 9 digits or ddd-dd-dddd and otherwise stops the record with a permanent error (decision 68, `BUILD-PLAN.md:207`). So a masked SSN fails visibly; it cannot overwrite the real one.
- **Requirement accurate?** Decision 68, R-49, yes.
- **Fix:** right, and it is the same action as tracker item O-75 question 3 (second half of the tracker); track it once. Add one sub-question (see section 6, point 2): can the GET return an empty `ssn` for an employee who has one on file?
- **Before cutover:** no for data safety (fail-safe). Recommended before, because a phase one employee with an SSN entered by HR could stop updating. **Who/next:** Zeke asks Danny Q8; if United Care keeps SSNs in CentralReach, send O-75 question 3 to CentralReach support.

### NL-e Prove the 12 newly seen CentralReach keys survive
- **Verdict: CONFIRMED-OPEN, narrowed.** Already proven live: employee `hireDate` (echo passed, decision 67 `BUILD-PLAN.md:206`), client `latitude` / `longitude` as numbers (`cr-live-checks-remaining-2026-11-24.md:25, 74-79`). Spec check (this review): every remaining key (`phoneHome`, `latitude`, `longitude`, `medicaidId`, `g2Number`, `department`, `payrollCompany`, `payrollEmployeeNumber`, client `phoneHome`) has the same name in the GET and PUT models, so the echo sends each under the name the PUT takes. That removes the name-mismatch risk (the CRU-RATE kind); the remaining keys are plain strings like `jobTitle` and `chosenName`, which passed (28 of 28 keys, `cr-live-checks-L1-L3-2026-11-24.md:259`). Employee latitude/longitude are numbers like the client ones that passed. Assumption: the employee PUT treats them as the client PUT does.
- **Fix:** simpler than "one round trip per key": accept on the spec evidence; optionally set `phoneHome`, `medicaidId`, `g2Number`, `latitude`, `longitude` on 5338681 in the same run as NL-f (about 4 calls). Leave `department` / `payroll*` untouched by test writes (they may tie into payroll set-up, the same caution as pay types).
- **Before cutover:** no. **Who/next:** testing chat, optional, with the P-17 run.

### NL-f Prove filled pay types and pay codes survive the update
- **Verdict: CONFIRMED-OPEN.** `payTypes` / `payCodes` are PUT-model fields and the build sends them back as read (`cr-live-checks-remaining-2026-11-24.md:24, 99-103`); no guard exists in `src/` (grep: no `payTypes` / `payCodes` handling). Filled on 1 of 15 sampled production employees. The run stopped before any write because no valid name was known (`cr-live-checks-remaining-2026-11-24.md:67-72`). Run sheet P-17 holds the same choice (`retest-run-sheet-2026-11-24.md:56`).
- **Why phase one:** a new hire's pay set-up is entered in CentralReach after the create; the next HubSpot change then sends the lists back. Assumption: United Care enters pay types/codes on new hires in CentralReach (1 of 15 sampled older records has them).
- **Requirement accurate?** BR16, decision 67, R-48, yes.
- **Fix:** both options are right. Option A proves the real behaviour (about 16 calls on a test record). Option B is the safe fallback, modelled on the SSN guard (`checkHeldSsnSendable`). Better than B, if A proves "left out = kept": leave the two lists out of the echo body instead of failing the record.
- **Before cutover:** yes, before the first phase one employee update. **Who/next:** Zeke, Q6.

### NL-g Latitude/longitude test values left on test client 5384589
- **Verdict: CONFIRMED-OPEN** (a choice). The API cannot clear them (`cr-live-checks-remaining-2026-11-24.md:13, 79`).
- **Fix:** accept as resting test data. The record is a test client, the values are obviously fake, and the run sheet's UW-2 baselines already include them (`retest-run-sheet-2026-11-24.md:108`). Clearing by hand would change that baseline.
- **Before cutover:** no. **Who/next:** Zeke, Q7.

### NO-MERGE Do not merge main until the PR after retest
- **Verdict: ALREADY-DONE** (decided, nothing to do before cutover). Zeke: "We will do your recommendation please" (`SANDBOX-TESTING-HANDOFF.md`, "Live state and git"). The branch is pushed now (`git status -sb`: `architecture-update...origin/architecture-update`, not ahead). The deploy is "from the local checkout at the pushed head" (same section), so cutover does not need main.
- **Before cutover:** no. **Who/next:** close; resolve the two add/add conflicts at the PR to main.

### O-14 Location #2 work schedules have no CentralReach field
- **Verdict: STALE-OR-WRONG** (closed). PKG section C: "O-14, C18 | No code. | Both Location #2 schedule properties are filled on 0 of 2,882 Cases" (`PKG:725`). Drafted guide note X-44: "11/23 — Zeke: no code for the Location #2 schedules for now." (`GID:268`). `BUILD-PLAN.md:1038` still lists it open (stale).
- **Before cutover:** no. **Who/next:** close.

### O-17 Care Coordinator target for the Case email and the BCBA
- **Verdict: CONFIRMED-OPEN** (needs one confirmation). Facts: the Case name is built (decision 64, `BUILD-PLAN.md:203`). "CentralReach has no employee Care Coordinator field (138851 is client-only)" (`GID:338`, finding 11/23). GID X-43+16 says "11/24 — Proposed, for Zeke to confirm: the BCBA Care Coordinator is not sent until Danny or United Care create one." Zeke's 11/23 rule for unmapped rows: "if these are marked required on the doc then they need to be created and mapped" (`PKG:726`); the guide's only required list is the create fields (guide L321).
- **Requirement accurate?** Partly: B30 (guide L412, L582) asks for the BCBA owner via the owners API, but there is no CentralReach target; C10 email has no target either.
- **Fix:** confirm the "Proposed" line; close for phase one; reopen only if United Care creates a field (then map as decision 64, not the owners API).
- **Before cutover:** no. **Who/next:** Zeke, Q3. The 4 BLOCKED ledger lines become DEFERRED.

### O-18 Per-BT hours field in CentralReach
- **Verdict: STALE-OR-WRONG** (closed). PKG section C row "O-18, O-19, C21, C31 (Unsure), C38 | 'if these are marked required on the doc then they need to be created and mapped' | They are not marked required … No CR target exists." (`PKG:726`). Evidence: "the only hours fields are 134331 and 132431" (`DECISIONS-EVIDENCE-CASES-2026-11-23.md:221`). Guide note drafted (X-42, `GID:317-321`, still "Proposed" wording).
- **Before cutover:** no. **Who/next:** close; the guide note goes with GUIDE-B1.

### O-19 Insurance ID 3 and 4; 'Unsure' insurance type
- **Verdict: STALE-OR-WRONG** (closed by the same 11/23 rule, `PKG:726`). CentralReach has only Primary (131316) and Secondary (144601) insurance ID fields (`DECISIONS-EVIDENCE-CASES-2026-11-23.md:228`). `Unsure` sends a blank physician pair, as built (`buildClientMetadata.mjs:84-86, 102-113`); production: Unsure on 4 Cases, 2 with Entered = Yes (`DECISIONS-EVIDENCE-CASES-2026-11-23.md:223-224`).
- **Before cutover:** no. **Who/next:** close.

### O-20 BT/RBT apartment (home_apt) sent as address line 2
- **Verdict: CONFIRMED-OPEN** (the only code write with no decision). Code: `addressLine2: trimOrNull(properties.home_apt)` with the comment "T5: home_apt stays as line 2 until O-20 is decided." (`src/mappings/employees/buildEmployeePayload.mjs:226-227`). The BT/RBT mailing address rows list no apartment (guide L436, L597); the BCBA row lists `apartment__home` (trace 4.2). `BUILD-PLAN.md:1042` says it is set by [G20].
- **Fix:** recommend keep and add a guide note: an address without the apartment number is incomplete for staff, the BCBA side already sends one, and it is live today. Stopping it is a code change; with the send-back fix, CentralReach would then keep its own line 2.
- **Before cutover:** only if Zeke says stop. **Who/next:** Zeke, Q1.

### O-23 Two Workday IDs on one person; duplicate checks in CentralReach
- **Verdict: NOT-NEEDED-FOR-PHASE-ONE.** The two pairs are existing records (`BUILD-PLAN.md:1044`). The production creates workflow only ticks records "created after the cutover date" with Entered = Yes and no CR ID (decision 52 / PKG D18 c, `PKG` section D), so they cannot enter phase one. The general "BT becomes BCBA" case is R-1 (not in this half).
- **Before cutover:** no. **Who/next:** United Care, before phase two.

### O-24 Alternate service-address copy workflow
- **Verdict: NOT-NEEDED-FOR-PHASE-ONE.** The guide's workflow copies an unnamed field into `if_services_will_be_in_more_than_one_location__list_the_other_address` (guide L898). The integration does not read that property; it reads `service_address__other` directly (`src/mappings/client/buildClientMetadata.mjs:255-262`, `clientProperties.mjs:64`; decision 62). So the workflow cannot change what reaches CentralReach.
- **Requirement accurate?** "None stated" is correct.
- **Before cutover:** no. **Who/next:** HubSpot hygiene for Zeke/Danny, any time.

### O-25 Confirm no old HubSpot API versions are called
- **Verdict: ALREADY-DONE (code).** `src/lib/hubspotClient.mjs` calls only `/crm/v3/...` and `/crm/v4/...` (lines 176, 204, 284, 308, 336, 374, 418, 459); `BUILD-PLAN.md:1046` says the same. HubSpot's cut-off is September 2027 (guide L1472).
- **Before cutover:** no. **Who/next:** optional look at the app overview a week after the deploy; then close.

### O-28 Text formats CentralReach staff expect
- **Verdict: CONFIRMED-OPEN.** Still assumed: Auth Period "start - end" MM/DD/YYYY (row 4.8, `BUILD-PLAN.md:881`), Diagnosis "Yes-F84.0" then `diagnosis_other` (row 4.11, `:884`), several staff names joined by ", " (row 4.14, `:887`). Settled from real values: availability, physician, address, allergies (`BUILD-PLAN.md:1048`).
- **Fix:** simplest is Zeke's own screen check of test client 5384589 after retest S2, rather than waiting for Sara. A wrong format is cosmetic and is corrected by the next update after a mapping change.
- **Before cutover:** no. **Who/next:** Zeke looks at fields 134672, 144793, 131313 in CentralReach after S2; Sara only if he is unsure.

### O-29 Do staff edit mapped fields in CentralReach?
- **Verdict: CONFIRMED-OPEN.** By design a HubSpot change overwrites the mapped CentralReach field (BR16 keeps only unmapped fields).
- **Fix:** a one-line staff rule, not a code change.
- **Before cutover:** no code impact; send the rule before go-live so staff are not surprised. **Who/next:** Zeke approves (Q9), Danny sends: "For records the integration creates, change mapped fields in HubSpot, not in CentralReach; a CentralReach edit to a mapped field is replaced at the next HubSpot change."

### O-34 Guide is behind the code
- **Verdict: DUPLICATE** of GUIDE-B1, GUIDE-B2, GUIDE-B3 (the item itself says "Inserts are drafted in three batches (items GUIDE-B1 to GUIDE-B3)").
- **Before cutover:** no (see GUIDE-B1). **Who/next:** close into those three.

### O-43 Confirm the total-hours source with United Care
- **Verdict: ALREADY-DONE.** Zeke answered: "I think we review each field if total hours is there use that field, if there's a value for hours 1 and hours 2 add them if there's only hours for 1 or 2 then use the value that's there." PKG section C closes it with no code change: the only usable total equals the code's sum on 20 of 20 Cases (`PKG:721`; recency audit P28, `requirements-recency-audit-2026-11-24.md:459`). `BUILD-PLAN.md:1053` still lists it open (stale).
- **Before cutover:** no. **Who/next:** close.

### O-46 US territories missing from the state list
- **Verdict: CONFIRMED-OPEN (low).** A territory address ends as a visible `error`; a Case `stateregion` falls back to `location` (`BUILD-PLAN.md:1054`). United Care works in NY, NJ, CO.
- **Before cutover:** no. **Who/next:** one line on the United Care list: "Does any client or employee live in Puerto Rico, Guam, the US Virgin Islands or another US territory?"

### O-48 26 bad employee emails and about 24 short phones
- **Verdict: NOT-NEEDED-FOR-PHASE-ONE.** These are existing production records (WAVE-2-LOG section 9, `BUILD-PLAN.md:1056`); the creates workflow excludes records created before cutover. A new hire with a bad email ends as a visible error, which is the decided behaviour (decisions 43, 46).
- **Before cutover:** no. **Who/next:** United Care, before phase two.

### O-51 BT/RBT personal email property (T9)
- **Verdict: NOT-NEEDED-FOR-PHASE-ONE.** The guide has no BT/RBT personal email row (`requirements-review-2026-11-24/04-bt-rbt.md:174`: "BT-146 | none in the guide (decision 50)"); Zeke 11/23: "For personal email for BT/RBT leave this out for now - make a note to confimr the field with Danny and the client." T9 requests and sends nothing, so no run fails (`BUILD-PLAN.md:1057`). The BCBA half exists in production (110 of 374 filled).
- **Fix:** ledger BT-146 should move from BLOCKED to DEFERRED.
- **Before cutover:** no. **Who/next:** Zeke/Danny follow-up after cutover.

### O-61 One JSON line per log call (item 13)
- **Verdict: CONFIRMED-OPEN** (a decision). Still "recommended, awaiting Zeke's word" (`PKG:43`, open question 17); not covered by "apply your recommendation" (`PKG:1084`). Not built.
- **Fix:** build after phase one. The KQL files stitch lines today; the change touches every log call just before cutover; the call-count alarm (O-62) works without it ("With item 13 the query becomes a simple `parse_json` sum", `PKG:1216`).
- **Before cutover:** no. **Who/next:** Zeke, Q9b. Ledger GC-059 moves from BLOCKED to DEFERRED.

### O-62 CentralReach call budget: alarm and missing facts
- **Verdict: CONFIRMED-OPEN.** The tracker marks it "needs Zeke's decision", but it is decided: "Yes to all please" (items 19 to 23, `PKG:74`, `PKG:1290`), with 19 and 20 before cutover (`PKG:1044`). Item 19 is a saved KQL plus an Azure alert at 3,000 calls a day (`PKG:1216`); no `src/` change. Not built. The query text exists only in a scratchpad: `/private/tmp/claude-501/-Users-zeke-Desktop-projects-client-projects-Optidge-azure-central-reach/0cfa2d79-33b0-4e21-bad0-7661476c4f5e/scratchpad/budget/cr-calls-today.kql` (and `prod-change-rates.mjs` beside it), which a reboot can clear.
- **Requirement accurate?** BR14 / BR19, Core tier 150,000 a month, yes. Exposure in phase one is small (0 calls while gates are closed; about 16,800 one-time after deploy, `BUILD-PLAN.md:1059`).
- **Fix:** right, with order: (1) copy the two scratchpad files into `scripts/sandbox/kql/` and `scripts/` now; (2) run H-Q4 `prod-change-rates.mjs` read-only (production HubSpot reads need no ask since 11/20); (3) create the alert on Zeke's Azure word; (4) H-Q1 to H-Q3 to Danny / CentralReach (facts, not gates).
- **Before cutover:** yes (Zeke's timing). **Who/next:** testing chat (1, 2), Zeke (Azure word for 3), Danny (4).

### O-63 Field-wipe fix: close only after the live checks pass
- **Verdict: CONFIRMED-OPEN; its state is out of date.** Now true: built and committed in `3a02f26` (not "uncommitted"); client diagnosis code, additional contact, secondary payor and latitude/longitude all PASS (`cr-live-checks-remaining-2026-11-24.md:21-25, 28-31`); NL-a and NL-c are done. Still open: NL-f (pay lists) and the run-sheet UW legs (L4). NL-d is fail-safe; NL-e is narrowed (above).
- **Fix:** right. Close when NL-f is settled and UW-1 to UW-5 pass.
- **Before cutover:** yes. **Who/next:** testing chat; Zeke for Q6.

### O-65 Grad Permit data fixes before go-live
- **Verdict: CONFIRMED-OPEN.** BCBAs `45994302542` and `61130820723` have `lba_licensure__ny` blank; their Cases are treated as non-holder Cases and would send the holder's own name plus " BCBA LBA" to 131308 (`BUILD-PLAN.md:1062`). A new Case for either BCBA after cutover would do the same, so it is phase one (PT-48). The other part: 10 holders lack a Grad Permit Supervisor link (151); a Case for one of them leaves 131308 out with a visible warning `grad_permit_supervisor_missing` (safe).
- **Requirement accurate?** C12, C13, D15; decision 55 (marker read only from `lba_licensure__ny`).
- **Fix:** right. Split by urgency: the two BCBAs before cutover (wrong data otherwise); the 10 links can follow (only a warning).
- **Before cutover:** yes (the two BCBAs). **Who/next:** United Care or Zeke sets `lba_licensure__ny` = Grad Permit on those two BCBA records in HubSpot production (Claude does not write production); then a read-only check.

---

## 4. Questions for Zeke

Grouped so related ones are answered together. Shortest first within each group.

**Group A: what CentralReach receives (answer "keep" or "stop")**
1. **O-20:** Keep sending the BT/RBT apartment (`home_apt`) as address line 2? **Recommended: Yes, keep, and add a guide note.** An address without the apartment is incomplete, the BCBA side already sends one, and it is live today.
2. **GT-138702:** Keep sending the HubSpot Case link to CentralReach field 138702? **Recommended: Yes, keep, add a guide note.** The field exists only for this link, it mirrors 138703 which the guide lists, and it is already live.
3. **O-17:** Leave the BCBA Care Coordinator (and a coordinator email) unsent until United Care creates a CentralReach field? **Recommended: Yes.** No CentralReach field exists; your 11/23 rule sends only required, targetable fields.
4. **GD-LEFT:** Any guide inserts wanted on the left-over history lines? **Recommended: No.** Their live rows are already covered.

**Group B: the CentralReach send-back**
5. **NL-g:** Accept the test latitude/longitude on test client 5384589 as resting test data? **Recommended: Yes.** It is a test record and the retest baselines already include them.
6. **NL-f:** Pay types/codes: can you name one existing pay type and one pay code from CentralReach (A), or should employee updates stop when those lists are filled (B)? **Recommended: A today if you can read the names on the CentralReach payroll screen; otherwise B before cutover.** These are real payroll fields the update sends back untested.
7. **NL-d (for Danny):** Does United Care keep employee SSNs in CentralReach? **Recommended: ask Danny.** If no, NL-d closes; if yes, send O-75 question 3 to CentralReach support before cutover.

**Group C: guide and process**
8. **GUIDE-B1 to B3 with O-21:** Write guide Batch 1 now, Batch 2 after it, and Batch 3 once you confirm the separate Contact workflow is retired for the Guardian fields? **Recommended: Yes, and yes to O-21 retired.** The Guardian fields are Case sync properties since 11/09 (recency audit); the guide is what United Care reads.
9. **O-29 and O-61:** (a) OK for Danny to tell staff "edit mapped fields in HubSpot, not CentralReach, for records the integration creates"? **Recommended: Yes** (a HubSpot change replaces them anyway). (b) Build one-JSON-line logging (item 13) after phase one? **Recommended: After phase one** (today's queries work; it touches every log line just before cutover).

Already decided in the record (no question needed): O-62 ("Yes to all please", items 19 and 20 before cutover); NO-MERGE ("We will do your recommendation please"); O-43 (his 11/23 total-hours rule); O-14, O-18, O-19 ("if these are marked required on the doc then they need to be created and mapped"); GT-BASE (decision 14).

---

## 5. Items that can be closed now

| id | Close as | Evidence |
|---|---|---|
| A-10 | done | `BUILD-PLAN.md:298` (production read 2026-11-20, same six values); `buildClientMetadata.mjs:84-88` |
| NO-MERGE | decided | handoff "Live state and git" (Zeke's quote); `git status -sb` in sync with origin |
| O-25 | done in code | `hubspotClient.mjs` v3/v4 only; optional post-deploy look |
| O-43 | decided | `PKG:721`; `requirements-recency-audit-2026-11-24.md:459` |
| O-14 | decided, no code | `PKG:725`; GID X-44 (`GID:268`) |
| O-18 | decided, no code | `PKG:726`; `DECISIONS-EVIDENCE-CASES-2026-11-23.md:221` |
| O-19 | decided, no code | `PKG:726`; `DECISIONS-EVIDENCE-CASES-2026-11-23.md:228` |
| GT-BASE | decided | decision 14 `BUILD-PLAN.md:153`; GID N-19 `GID:1090` |
| GT-C38 | into GUIDE-B1 | `DECISIONS-EVIDENCE-CASES-2026-11-23.md:119`; `GID:282` |
| GT-REMOVALS | into GUIDE-B1/B2 | `GID:378`, `GID:1090`; guide L222 |
| O-34 | into GUIDE-B1 to B3 | the item's own state text |
| L4 | into run sheet UW-1 to UW-5 | ledger `:1406-1407`; run sheet `:24, :66` |
| BP-B2 | move to after cutover | `employeeSyncWorkflow.mjs:781-789`; `config.mjs:40, 55, 166` |
| NL-b | move to phase two | `centralReachClient.mjs:708-710`; `cr-live-checks-L1-L3-2026-11-24.md:160` |
| O-23 | move to phase two | existing records; creates filter (PKG D18 c) |
| O-24 | move to HubSpot hygiene | `buildClientMetadata.mjs:255-262`; guide L898 |
| O-48 | move to phase two | `BUILD-PLAN.md:1056` (existing records) |
| O-51 | move to follow-up | `04-bt-rbt.md:174` (not in the guide; Zeke 11/23 hold) |
| GD-LEFT | close on Zeke's "no" (Q4) | `apply-recency-guide-draft-log-2026-11-24.md:60-68` |

Ledger follow-ups if Zeke agrees: BT-146 (O-51), GC-059 (O-61) and the 4 O-17 lines move from BLOCKED to DEFERRED, which shortens the BLOCKED list in the 0-gap report.

---

## 6. Launch risks not on this half of the tracker

1. **The call-budget query and change-rate script live only in a scratchpad** (`.../0cfa2d79-.../scratchpad/budget/`). Item 19 (a cutover item by Zeke's decision) depends on `cr-calls-today.kql`. Tracker PT-58 ("Move reusable check scripts out of the scratchpad") is marked "After cutover"; for these two files it should be before. Fact.
2. **An empty `ssn` on the read is assumed to mean "no SSN".** CentralReach returns `""` for many empty text keys (`chosenName`, `company`, `title` on the same 12 records, `cr-live-checks-L1-L3-2026-11-24.md:58-60`), so that reading is likely right. But if CentralReach ever returns `""` for an SSN that is on file, the guard treats it as blank and the echo sends `SSN: ""` back, which could clear it. Inference only, not observed. Add it to O-75 question 3: "Can the GET return `ssn` empty for an employee who has an SSN on file?"
3. **BUILD-PLAN section 15 still lists A-10, O-14, O-18, O-19 and O-43 as open** (`BUILD-PLAN.md:1038, 1040, 1041, 1053, 1176`) although each is answered. The tracker inherited them. One doc pass by the builder chat fixes it.
4. **The two O-65 BCBA corrections are HubSpot production writes.** Claude never writes production, so United Care or Zeke must make them by hand, and a read-only check should confirm them before the first phase one Case. Not a new item, but the owner must be a person.
5. **`providerHourlyRate` / `providerDriveTimeHourlyRate`** (CRU-RATE) is the only GET/PUT name mismatch in the employee model besides `languages`/`language` and `type` (spec check in this review). No other unmapped key carries that risk.
