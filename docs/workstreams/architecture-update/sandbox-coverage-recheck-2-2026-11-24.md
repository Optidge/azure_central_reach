# Sandbox coverage re-check 2 (2026-11-24, independent, read-only)

This is the second independent re-check of the sandbox end-to-end test plan, run after the apply-recheck pass (`apply-recheck-log-2026-11-24.md`). The plan was checked against the client's gate: "our end to end test must test EVERY requirement, for all entities, in each state, the the webhook and the poller on in azure". Phase one means new records created by the integration, plus later updates of those records.

How it was done:
- No live calls, no git writes, and no existing file edited. `.env` and `local.settings.json` were not opened. This file is the only file written.
- Every ledger line, cited row and run-sheet row list was checked by script (Python, in the session temp folder). Ranges were then read for judgement.
- Expected values were checked against the working-tree `src/`, the SSN-guard build note (side-session notes) and `cr-live-checks-L1-L3-2026-11-24.md`.

## Verdict: GATE NOT MET as written. True gap count: 2 (the ledger says 0)

**The 2 gap lines.** Both are re-check finding G2's poller leg, which was logged as fixed but was not:

| Line | Poller cell | Why it fails |
|---|---|---|
| **BCBA-034** | `BR10 (R-WD step 4)` | BR10 / R-WD ran on the old build `655b385`. The cell cites no pending-build row. |
| **BCBA-027** | `R1c-WD (S5a)` | S5a changes only `medicaid_id__ny`. The requirement is a re-check *when `workday_id` or the checklist changes*. On the pending build, neither change ever runs with the webhooks off: S4 is the webhook leg, and S7 runs with all workflows on. |

**One fix closes both, for +1 push and about 10 CR calls (see check 3).** After that fix, the gate is met with these named conditions:
- the exception classes (354 lines);
- the 39 BLOCKED lines.

Both lists are in checks 5 and 6.

| Class | Ledger | True (this re-check) |
|---|---|---|
| COVERED | 889 | **887** |
| OFFLINE-ONLY | 155 | 155 |
| PRODUCTION-ONLY | 34 | 34 (TRG-084's stand-in check must be written; check 5) |
| PHASE-TWO | 20 | 20 |
| DEFERRED | 32 | 32 |
| RETIRED | 107 | 107 |
| DOCUMENTATION | 6 | 6 (BCBA-060 belongs here too, or BT-145 does not; check 6) |
| BLOCKED | 39 | 39 |
| GAP-OPEN | 0 | **2** (BCBA-027, BCBA-034) |
| **All** | 1,282 | 1,282 |

Findings of this re-check: 2 gap lines (1 cause), 5 expected-value mismatches, 7 run-sheet order or clarity defects, 3 exception or classification defects, 26 citation or format fixes (19 New York state cells, 4 old-build-only path cells, 3 format), and 4 strict observations on lines this pass did not change.

---

## Check 1. The 41 findings of the first re-check

**Tally:** 33 fixed in the files, 7 partly fixed, 1 needed no change (O9).

**Partly fixed (7):**

| Finding | Done | Not done | Exact fix |
|---|---|---|---|
| **G2** | R1c-WD row added (matrix L637). Run-sheet legs in S4 (L177), S5a (L186) and S7 (L204). Script value 7741953 (`create-test-records.mjs` L132). Four of the six lines are fine. | **BCBA-034 Poller cell** is still `BR10 (R-WD step 4)`, an old-build row (ledger L511). **BCBA-027 Poller cell** cites the S5a leg, which changes neither trigger property (ledger L504). The S7 expected value is also wrong (check 4, EV1). | See check 3, gap fix. |
| **E1** | Matrix UW-1 and run sheet S1u now read `lookup 200, labelRead 200, metadata 200`. | Side note `build-chat-2-field-wipe-fix-2026-11-24.md` L86 still reads `lookup, update 200, labelRead`. It was outside the worker's edit list. | Correct L86 when that note is next touched. |
| **E10** | UW-3 rewritten as the SSN guard. Reason sentence, codes and crCalls match `src/` (check 4). | UW-1 (matrix L679) says "anything but absent / blank / **sendable** → stop". UW-3 (L681) says "absent or blank (anything else: stop)". Stop rule 14 stops only on NOT SENDABLE. | Make UW-3 read "absent, blank or sendable; stop only on NOT SENDABLE (stop rule 14)". |
| **C-1** | Ledger N1-EMP and N1-CLI now say "build pending (SU-1)". | The matrix section header (L675) still says "**BLOCKED until that fix is committed and deployed (SU-1)**". | Change it to "Build pending (SU-1): N1 fix + SSN guard". |
| **C-6** | LBL-083 cites R1F-5 and G-2. | Its Webhook cell labels "G-2 (S3c-0b)". S3c-0b is a poller step (every webhook workflow off, run sheet L155). | Keep R1F-5 as the webhook proof. Move "G-2 (S3c-0b)" to the Poller cell. |
| **X-3** | TRG-085 is COVERED by BR4-P. TRG-084 is moved to PRODUCTION-ONLY. | The stand-in "master 4.10 creates-workflow enrolment check" does not exist. Master 4.10 (`00-MASTER.md:456`) lists no creates-workflow check. Only run sheet S11 (L225) names it. | Write the check into master 4.10, or into the cutover checklist the ledger cites: "creates workflow per object: Entered = Yes AND created after the cutover date AND no CR ID; existing records not enrolled". |
| **Slice 08** | GC-059 and GC-102 added. Crosswalk in the ledger header. | (a) GC-102's Status cell reads "(slice 08)"; the slice says `PLANNED`. (b) The run sheet still says "SU-5 also proves GC-059" (S0 item 1, L90; Rows L97), although GC-059 is BLOCKED and S0 runs before the deploy. | (a) Set the Status cell to `PLANNED`. (b) Delete the L90 clause and GC-059 from the L97 Rows; add "GC-059 only once item 13 is built: SU-5 re-run after S0-D". |

**Fixed and verified in the files (33).** Each was checked at its location.

- **G1.**
  - `WORKDAY_ROUNDS[10].bt1 = "6029417"` (`create-test-records.mjs` L132) is applied to BT/RBT 1 at create (L596).
  - Matrix R1c (L636) expects "lookups by record ID and 6029417 both 404".
  - The code does both lookups when `workday_id` is filled (`employeeSyncWorkflow.mjs:883`).
  - SU-9 includes 6029417 (L671).
- **G3.** See the special handlings below.
- **G4.**
  - Promote is OFF at S3a; S3a-2 skip legs (L142); S3c-0b hand tick, census, promote ON (L154-160); S3e promote OFF (L172).
  - The six lines carry notes and cite G-2 and G-9.
- **G5.** The S2 core leg (L129-131): BT/RBT and BCBA Contact `city`, and R1 Case `location_city`, which is core City (`buildClientPayload.mjs:55`).
- **E2-E9.**
  - E2: matrix UW-1 and UW-2; run sheet L119.
  - E3: U2-4 (matrix L562).
  - E4: R1b-2 (L628) and R1c-2.
  - E5 and E6: G-2 (L426), run sheet L156 and L169. Statuses match `syncDecisions.mjs:32-56`.
  - E7: X07a-10 (L653).
  - E8: BR18 (L162), X07b-3b (L655), run sheet L219.
  - E9: GS-1 (L689).
- **O1-O8.**
  - O1: switches and census `L` marker (`create-test-records.mjs` L881-892).
  - O2: G-1 (L424), stop rules 6 and 15, BR4-P (L660).
  - O3: P-3 and P-7 at S1 item 0 (L111).
  - O4: SU-9 order (L114).
  - O5: P-1, P-1b and SU-1 (L37-38; matrix L397).
  - O6: P-13 removed (L53).
  - O7: stop rule 4 (L60).
  - O8: approval column definition (L9), S3c-0b and S3e.
- **X-1, X-2, X-4.** See the special handlings below.
- **C-2 to C-5, C-7 to C-12.**
  - Present in the ledger.
  - 33 quoted test titles cited in changed or OFFLINE-ONLY notes were found verbatim in `src/tests`.
  - Three older paraphrased titles (BT-041, TRG-273, TRG-301; not changed in this pass) match no title verbatim. Near tests exist: `duplicateSafety.test.mjs:410`, `hubspotWebhook.test.mjs:161`, `stage1CreateIdentity.test.mjs:374` and `:393`.

**The four findings the worker handled differently:**

| Item | Judgement | Evidence |
|---|---|---|
| **GC-059 BLOCKED** (item 13 not built) | **Valid.** | `src/lib/safeLog.mjs` ends with `console[logLevel](redactPotentialPhi(message), redactedMeta)`: two arguments, not one JSON line. Item 13 is "awaiting Zeke's word" (`BUILD-PACKAGE-DRAFT-2026-11-23.md:43`, `:933`; `BUILD-PLAN.md:1058` O-61). Defect: the run sheet S0 claim (fix above). |
| **CASE-162 kept OFFLINE-ONLY** on the exact-list tests | **Valid.** | `stage4and5PropertyLists.test.mjs:97` pins `CASE_PROPERTIES.mapped` by deep equality, and `:194` pins mustTrigger and system. `src/mappings/client/clientProperties.mjs` holds no "prior" property. The request list also holds `signalOnly` (`clientProperties.mjs:123-129`), which is pinned in `stageP1PropertyLists.test.mjs:85`; cite it too. |
| **BT-113: the test now exists** | **Valid.** | `centralReachEmployeeContactForm.test.mjs:101` puts a linked CO BT/RBT and a linked BCBA through two updates each and asserts that no PUT body has ContactForm and that no POST was sent. Logs carry no bodies, so an offline test is the right proof. |
| **TRG-070 / TRG-305 OFFLINE-ONLY** | **Valid as an exception, with a wrong reason.** | Slice 07 already classes both OFFLINE-ONLY (`07-triggers-azure.md:89`, `:342`). The test `stage1CreateIdentity.test.mjs:878` asserts `waiting`, the reason sentence, 0 upserts, 0 CR GETs, no `employee_id` writeback, and one holder search. X07a-10 could not give the outcome: the holder search is by `employee_id` and finds R1 BT/RBT 1, so the run ends `ANOTHER_HUBSPOT_RECORD_LINKED` (`employeeSyncWorkflow.mjs:897-904`). **Wrong reason:** decision 10 (apply log L203; run sheet L256) says option (a) "needs the External System ID value of a record that is not a test record". But 5338681 *is* a test employee (allow-listed in `check-cr-l1-l3.mjs:50` and `check-cr-sendback-risks.mjs:61`; "test employee" throughout the package). **Fix:** reword decision 10 as "option (a) works only if test employee 5338681's External System ID is 7 digits (one shape-only GET tells); otherwise the offline test stands". |

## Check 2. Mechanical integrity

All checks were run by script over the 1,282 lines:

| Check | Result |
|---|---|
| Slice IDs in the ledger | All **1,277** slice 01-07 IDs (01: 181, 02: 209, 03: 177, 04: 156, 05: 118, 06: 85, 07: 351) appear **exactly once**. |
| IDs not in a slice | 5: N1-EMP, N1-CLI, N1-SSN, GC-059, GC-102. All are declared as added. GC-059 and GC-102 are real slice 08 rows. No invented IDs. |
| Status vs slice | Equal on all 1,277 lines (qualifiers stripped). GC-059 equals its slice 08 status. GC-102 does not (format fix above). |
| Totals | Class counts recomputed from the lines: 889 / 155 / 34 / 20 / 32 / 107 / 6 / 0 / 39 / 0. They equal the Totals table, every per-slice row (01 123/32/6/0/7/9/3/1, ..., 07b 133/9/7/1/2/12/0/12) and the gap statement. |
| Exceptions and BLOCKED lists | The "Named exceptions by class" lists equal the class column for every class. The BLOCKED-by-cause table lists 39 distinct IDs, equal to the 39 BLOCKED lines. Each cause count equals its list. |
| Cited rows exist | 304 distinct row tokens are cited in the NY / CO / NJ / Webhook / Poller cells. **All exist** in `sandbox-test-matrix.md` (ranges expanded; R1c-WD, BR4-P, C24-F, GC-059 included). |
| Run-sheet rows exist | The run sheet names 5 tokens that are not matrix rows: K6 (stop rule 12 text), and X03-1a/b and X04-3a/b (sub-records of X03-1 and X04-3). Acceptable. |
| Cited rows run by a run-sheet step | Every cited row is in a run-sheet Rows list or expected line, except three groups (below). |

The three groups of cited rows that no run-sheet step names:
- **Field rows** (C / B / T / CL / BL / TL / K): run by `check-cr-record.mjs` at every create and U1 step. Accepted (first re-check assumption 5).
- **BR rows:** run through round-1-log line numbers in S4 and S5. Accepted, except where a BR result is old-build only (below).
- **Old-build rows** R1-1, R1-2, R1-3, R4-1, R4-2 (cited in 317 cells). These are not accepted as proof. A line fails only where an old-build row is the only proof in a cell:
  - **BCBA-034 Poller:** gap (verdict).
  - **19 New York cells on state-dependent lines** cite only R1-1, R1-2 or R1-3, or BR1 with them: API-015, API-017, CASE-021, BCBA-004, BCBA-166, BCBA-168, BT-001, BT-003, CLB-052, CLB-119, TRG-002, TRG-008, TRG-097, TRG-098, TRG-099, TRG-100, TRG-173, TRG-181, TRG-250. The pending-build New York creates exist and run (R1c-1 to R1c-3 in S3a by webhook; R1b-1 to R1b-3 in S3c by poller), so these are **citation fixes, not gaps**. Fix: add the matching R1c-n and R1b-n to each NY cell. BT-003 also lacks R1c-3 in its Webhook cell.
  - **4 Webhook cells** rest only on a BR result from 2026-11-23:
    - CASE-194, BT-024 and BT-066 cite only `BR3`. Add G-1 (S3a): the second webhook of every create ends `SYNC_IN_PROGRESS`, as LBL-076 already cites.
    - TRG-048 cites only `BR10` (R-WD). Add R1c-WD (S4) and R2-14a / R2-14 (S4): CR's External System ID is kept (`centralReachClient.mjs:596-604`).
  - These four are citation fixes.

## Check 3. Former gap lines and lines changed in this pass: traces

79 lines carry "[apply-recheck]". The 20 former gap lines were traced one by one; the other 59 by cell and row.

| Lines | Trace (requirement → row → step → build, path window, state) | Result |
|---|---|---|
| BT-009, BT-023 | R1c-3: S3a, webhook, poller off, promote OFF, NY. Workday 6029417 set by the script; lookups by record ID and Workday ID (`employeeSyncWorkflow.mjs:883`); create with that External System ID; `success` | Pass |
| BCBA-033, BCBA-082, TRG-018, TRG-033 | R1c-WD. S4 (webhook): `workday_id` changes the compared External System ID hash (`mappedState.mjs:298-299`), and CR's temporary ID is kept (`centralReachClient.mjs:602-604`): `waiting` `REPLACE_TEMPORARY_ID` (`syncDecisions.mjs:40-45`). S5a (poller, webhooks off): metadata edit, still `waiting`, not written again | Pass. Citation fixes: add R1c-WD (S5a) to the TRG-018 and TRG-033 Poller cells. Today they cite R2-14, which runs only in S4 and S7, where the webhooks are on |
| **BCBA-027, BCBA-034** | Poller cells (verdict) | **GAP** |
| CASE-184, BCBA-011, BT-034, TRG-076, TRG-145 | G-2. S3a-2: webhook skip, `gate: update`, promote OFF, poller off. S3c-0: not queued. S3c-0b: webhooks off, hand tick, then an `intakePoller` / `employeePoller` update. CO, NJ and NY records | Pass. Clarity fix: S3c-0 is the day's first poll after 08:00 UTC, so the daily sweep (`intakePollerWorkflow.mjs:7`, `:393`) queues every linked record, the 9 S3a-2 records included. Expect `dailySweep` runs `skipped gate: update`; "not queued" applies to `intakePoller` / `employeePoller` only |
| LBL-085 | G-9 | Pass only if a label POST is unconfirmed. If none is, it rests on `stage7TwoGates.test.mjs:435`, `:464` and `stage7RecordGateEveryPath.test.mjs`. Fix: name that fallback in the line ("else OFFLINE-ONLY: …") |
| TRG-085 | BR4-P: S3c, the 9 poller creates; promote ON from S3c-0b to S3e | Pass. Its Webhook cell is "path n/a" (list enrolment does not depend on the path). Acceptable |
| N1-EMP, N1-CLI | UW-1 / UW-2: S1 (refresh), S1u (no core PUT), S2 (core PUT; webhook, poller off) | Pass for the webhook path. The Poller cell is a reason, not a row (strict observation O-c) |
| TRG-070, TRG-305, CASE-162, BT-113, GC-102 | Offline tests exist (check 1) | Valid exceptions |
| TRG-125, TRG-127 | Webhook and Poller cells: U-29 / U-29b in S6a, with all workflows on | Webhook passes by arrival. The Poller cell needs the first run's `source` to be a poller (observation O-a) |
| 23 "Process line" lines; CLB-032, CLB-152, CLB-063; BT-140, TRG-093; BCBA-022, BCBA-030, BCBA-032, TRG-041, TRG-046, TRG-302 (R1c-2 and R3b-2 added); LBL-076 | — | Pass |

**Gap fix (BCBA-027, BCBA-034):**
1. In S7, run the R1c-WD checklist leg twice.
2. **(a) Poller leg.** Zeke turns the BCBA entry and refresh workflows off. Tick `bcba_in_cr_checklist` "External System ID" **and** set `medicaid_id__ny` → "AZTNY010C". Expect an `employeePoller` run: metadata 200, HubSpot `error` `CHECKLIST_STILL_TEMPORARY`, External System ID unchanged. Then untick with one more edit: `waiting` "Replace the temporary…". Workflows back on.
3. **(b) Webhook leg.** The existing step, with an edit added (see EV1).
4. Cite "R1c-WD (S7, poller leg)" in the Poller cells of BCBA-027 and BCBA-034.
5. Cost: +1 push, about 10 CR calls. One failure cause per push still holds.

### Entity × state × path × create / update (pending build; the run-sheet step in brackets)

| Entity | State | Create, webhook | Create, poller | Update, webhook | Update, poller |
|---|---|---|---|---|---|
| Case | NY | R1c-1 (S3a) | R1b-1 (S3c) | R1F-1 (S1), UW-2 core (S2), U-01 (S4) | U-05 (S5a), R1b first edit (S3d) |
| Case | CO | R2-1 (S3a) | R2b-1 (S3c) | R2-23a, R2-10 (S4, poller hourly) | R2-23b (S3c-0b), R2-5 (S5a) |
| Case | NJ | R3b-1 (S3a) | R3-1 (S3c) | R3-13a (S4) | R3-13b, U2-6 (S3d, webhooks off), R3-16 (S5a), R3-8 (S5c) |
| BCBA | NY | R1c-2 (S3a) | R1b-2 (S3c) | R1F-1 (S1), U2-4 (S2), R1c-WD (S4) | U-23, R1c-WD (S5a) |
| BCBA | CO | R2-2 (S3a; Workday 3581246) | R2b-2 (S3c) | R2-23c, MIR-1 (S4) | R2-23d (S3c-0b), R2-22 (S5a), R2-21 (S5b) |
| BCBA | NJ | R3b-2 (S3a) | R3-3 (S3c) | R3-13c (S4) | R3-13d, R3-19 (S3d, webhooks off) |
| BT/RBT | NY | R1c-3 (S3a; Workday 6029417) | R1b-3 (S3c) | R1F-1 (S1), U2-5 (S2) | U-38 (S5c) |
| BT/RBT | CO | R2-3 (S3a) | R2b-3 (S3c) | R2-23e, R2-14a, R2-14 (S4) | R2-23f (S3c-0b), R2-20 (S5a) |
| BT/RBT | NJ | R3b-3 (S3a) | R3-6 (S3c; Workday 8146275) | R3-13e, MIR-1 (S4) | R3-13f, R3-9 (S3d), R3-7, R3-12 (S5a) |

**No cell is empty.** The thinnest cells hold one row: NY BT/RBT poller update (U-38 only) and NJ BCBA webhook update (R3-13c only).

Sub-paths:

| Sub-path | Webhook | Poller |
|---|---|---|
| BCBA, temporary ID → Workday ID | R1c-WD (S4), NY | R1c-WD (S5a), NY; the checklist leg needs the gap fix |
| BT/RBT, temporary ID → Workday ID | R2-14 (S4), CO | R2-20 (S5a), CO |
| Workday-filled create | BCBA R2-2; BT/RBT R1c-3 | BT/RBT R3-6 |

There is no Workday-filled BCBA create by the poller. The identity decision is made in the worker for any source.

**Timing risk in S4.** With the hourly schedule, an S4 edit made in roughly the 15 minutes before hh:00 is written by the hh:00 poll, not by its webhook. That is U-43's purpose, but it would turn other CO / NJ webhook-update cells back into "arrival only". **Fix:** add to S4: "make the edits between hh:00 and hh:45; only U-43 near hh:00".

## Check 4. Expected values against `src/` and the L1-L3 checks

**Matches `src/` (checked):**
- **UW-1:** S1u employee crCalls in order: `lookup 200, labelRead 200, metadata 200`. Labels are read before metadata (`centralReachClient.mjs:1160-1187` comment, "the label step runs before the metadata fields").
- **UW-1 / UW-2:** "`update 200` only if a mapped core value differs" (`centralReachClient.mjs:424-426`, `:650-652`).
- **UW-3:**
  - Guard rule: `SENDABLE_SSN = /^(?:[0-9]{9}|[0-9]{3}-[0-9]{2}-[0-9]{4})$/`; absent, null and "" pass (`mappedState.mjs:481-493`).
  - Run only before a core PUT (`centralReachClient.mjs:650-653`, client `:431`; employee workflow `:1148-1150`).
  - Codes `CR_EMPLOYEE_READ_FAILED` / `CR_CLIENT_READ_FAILED`.
  - Reason sentence `syncReasons.mjs:86`, the same as the build note L86.
  - Employee crCalls: the GET only. Client: byExternalSystemId plus the client GET (build note L100-107).
  - The script's `ssnShapeLine` (`check-cr-record.mjs:537-548`) uses the same `unsendableSsnKey` and prints no value.
- **UW-4:** `hireDate` PASS on 5338681. L3: one 28-character midnight date form.
- **UW-5:** the employee PUT ignores `languages` (L1: a subset PUT kept it). The client lists are empty on 5384589 and filled on every production client, so the P-6 hand set-up is required (L1-L3 section 1).
- **N1-SSN:** matches L2 (15 employees: 12 blank, 3 absent).
- **BR4-P and G-1:** both retry outcomes are allowed. The 15-minute stop matches list enrolment.
- **S3a / S3c / S3d statuses** (`syncDecisions.mjs:32-56`):
  - `success`: the 6 Cases, R2 BCBA, R1c BT/RBT 1, R3 BT/RBT 1.
  - `waiting`: the other 9 employees.
  - Run sheet L156 and L169 list exactly these.
- **R1c-2 / R1b-2:** one lookup (`employeeSyncWorkflow.mjs:883`, the Workday lookup is skipped when blank).
- **R1c-WD S4:** `waiting` `REPLACE_TEMPORARY_ID`, External System ID kept. A "HubSpot workday_id differs" warning is logged (`employeeSyncWorkflow.mjs:1106-1114`); add it to the expected line.
- **X07a-10:** not run, consistent with the code.
- **The 5-minute → hourly default:** `INTAKE_POLLER_SCHEDULE` unset gives `0 0 * * * *` (README L100; `stage3PollerSchedule.test.mjs:31`).

**Mismatches (5):**

| # | Row | As written | What `src/` does | Fix |
|---|---|---|---|---|
| EV1 | R1c-WD S7 (matrix L637; run sheet L204); also the R2-14 tick legs and BT-019's "update still sent" | "tick → update sent, HS `error`" | The checklist is not in the compared state (no `checklist` in `mappedState.mjs` or the employee mappings). A tick alone leaves `unchanged`, so the run returns at `finishUnchanged` (`employeeSyncWorkflow.mjs:1126`): outcome `noop`, the CR GET only, HubSpot `error` written. "The update is still sent" (BCBA-034 text) shows only when a field also changes | Pair each tick (and untick) with one metadata edit. Expect metadata 200 and `error` `CHECKLIST_STILL_TEMPORARY` (untick: `waiting`) |
| EV2 | S8-4 (matrix L574), cited by TRG-050, TRG-292, TRG-329, BCBA-028 | "poller runs only at hh:00" | A timing check only. It does not show the hourly poll finding a change | Add: "U-43's edit is written by the hh:00 `intakePoller` run; the R1c BCBA edited in S4 is re-checked at hh:00 (`employeePoller`, `waiting`, not written again)". This also gives BCBA-028 a pending-build row; its Poller cell today is BR10 (old) plus S8-4 |
| EV3 | UW-1 vs UW-3 | Different SSN stop wording | Stop rule 14 / script: stop only on NOT SENDABLE | See check 1, E10 |
| EV4 | Matrix L675 | "BLOCKED until … deployed" | — | See check 1, C-1 |
| EV5 | Run sheet S0 (L90, L97) | SU-5 proves GC-059 | Not built; S0 runs before the deploy | See check 1, slice 08 |

## Check 5. Exceptions

| Class | Count | Judgement |
|---|---|---|
| **DOCUMENTATION (new)** | 6 | RD-002, RD-003, RD-004 (guide shading conventions), TRG-001 (repo plan vs guide) and BT-145 (a question with no behaviour) are valid: guide writes with no behaviour to test. LBL-009 is acceptable: it is an absence rule, the code creates no property, and the conflict is guide text only. It could also cite R2-22 (R2 BCBA `location` + New Mexico, live in S5a). **Inconsistency:** BCBA-060 asks the same question as BT-145 ("does anything read the temporary External System ID?") but is BLOCKED on United Care. O-1 is closed by Zeke ("nothing reads it", `BUILD-PLAN.md:1107`, decision 22). Classify both the same: DOCUMENTATION citing O-1, or both BLOCKED |
| OFFLINE-ONLY added or kept this pass | TRG-070, TRG-305, GC-102, CASE-162, BT-113 | All five tests exist and assert the behaviour (check 1; GC-102: `checkTriggers.test.mjs:115`) |
| PRODUCTION-ONLY added | TRG-084, N1-SSN | **N1-SSN is valid:** a read-only cutover check plus the CentralReach support question; the guard fails safe. **TRG-084's stand-in is not written** in master 4.10 (check 1, X-3). TRG-084 is a production-only rule ("created after cutover; never a bulk tick", slice 07 L103), so the class is right once the check exists |
| PHASE-TWO / DEFERRED / RETIRED | 20 / 32 / 107 | Unchanged this pass. Not re-judged |

## Check 6. BLOCKED (39) by cause

| Cause | Count | Who unblocks | Re-check |
|---|---|---|---|
| United Care / Sara / Danny answers | 10 | Danny, United Care | Genuine, **except BCBA-060**: same question as BT-145, answered by O-1 (check 5) |
| O-17 / D8 Care Coordinator target in CR | 4 | Zeke with United Care | Genuine (O-17 is still open, `BUILD-PLAN.md:1039`) |
| N6 failures reports and waiting views (P-12) | 6 | Zeke (HubSpot sandbox), before S7 | Genuine set-up dependency |
| S8-3 method and email receiver | 6 | Zeke (P-11) | Genuine. **Stale note** on API-033, CASE-198, BT-138, TRG-171, TRG-295 and TRG-296: "email receiver S9". The receiver moved to S0-D (run sheet L104). Fix the six notes |
| Item 20 not built (P-1b) | 2 | Build chat, on Zeke's word | Genuine. A build gap, tracked by the P-1b prerequisite |
| Item 13 not built (GC-059) | 1 | Zeke's word, then the build chat | Genuine (O-61) |
| 1 PM flip (P-10) | 4 | Zeke | Genuine |
| BT-151 Active Cases Sync (P-7) | 1 | Zeke | Genuine |
| Open decisions TRG-285, TRG-322, TRG-323 | 3 | Zeke | Genuine |
| U-46 payor workflow (LBL-082, P-8) | 1 | Zeke (S0) | Genuine |
| O-51 / T9 personal email (BT-146) | 1 | Danny, United Care | Genuine |

Every BLOCKED line names what it waits on and who unblocks it. None is really a gap. One (BCBA-060) is really answered.

## Check 7. Run-sheet safety and order

**Scripts.** `node --check` passes on all 8 `scripts/sandbox/*.mjs` (check-cr-l1-l3, check-cr-record, check-cr-sendback-risks, check-cr-unmapped-fields, create-test-records, prod-review-reads, purge-dead-letters, read-case-associations) and on `scripts/check-triggers.mjs`.

**Safety holds:**
- **Nothing writes sandbox records before S0-D.** P-3 and P-7 are now at S1 item 0 (L111). P-2 (Team Member) and P-12 (views) touch no Case, BCBA or BT/RBT. The CR screen writes in S0 are on test records, and the poller and daily sweep are off (`SANDBOX-TESTING-HANDOFF.md` L9, L68), so `655b385` cannot act on them.
- **No unplanned CentralReach create.**
  - The 18 creates are S3a (9) and S3c (9).
  - Hand-made records fail before any CR call.
  - X01-4 is in an excluded stage.
  - X04-2 values are not "Yes".
  - The S3b records stay gate-blocked and are cleared before S3e removes the settings.
  - U-45 unticks `sandbox_test_field` before Entered = Yes.
- **No write to a non-test record.** X07a-10 and decision 10 are not run. Production is read only (SU-9 counts).
- **Promote switches are consistent everywhere.**
  - OFF from S0 to S3c-0b; ON from S3c-0b to S3e; OFF at S13.
  - Places checked: L18, L23, P-5b, S0 item 2, S3-0, S3a, S3c-0b step 4, S3c, S3e, S13, stop rule 15 and matrix BR4-P.
  - While promote is ON, the only linked records with the creates box ticked are the 9 S3a records, already hand-ticked (census 0). X04-2 and the hand-made records are unlinked. R1 and R4 have the creates box blank (`create-test-records.mjs` L225).
- **One failure cause per record per push** holds, including the R1c BCBA legs in S4, S5a and S7.
- **Every Azure write is "Zeke at step":** S0-D (deploy, receiver), S3-0, S3c-0, S3e, S4 (schedule, twice), S13.
- **Totals re-added:**
  - Pushes: 2+1+1+7+4+6+2+3+2+1+2+1 = **32**.
  - CR calls: **1,890**. S3 is 230+165+240+165 = 800.
  - Hours: **12**.
  - New CR records: **18**.
  - With the gap fix: 33 pushes, about 1,900 CR calls.
- **Prerequisites:** each has an owner and the step it blocks (P-1, P-1b, P-2 to P-12, P-14; P-5 is done).

**Order and clarity defects (7):**

| # | Defect | Fix |
|---|---|---|
| R1 | S0 claims GC-059 is proved (L90, L97) | See check 1, slice 08 (b) |
| R2 | P-5b "Blocks" reads "S3a-2, S3c-0b". The promote workflows must be OFF at the **S3a creates**, or those records are promoted before S3a-2 | Blocks: "S3a, S3a-2, S3c-0b" |
| R3 | S4 hourly timing window | See check 3 |
| R4 | S3c-0 "not queued" vs the daily sweep | See check 3 |
| R5 | UW-5 (matrix L683) and decision 7 call `check-cr-l1-l3.mjs --write --entity client` / `--entity employee`. That is a CR PUT on 5384589 / 5338681, and no run-sheet step places it | Put it in S0 item 6, after Zeke's list set-up and **before** the `--unmapped save` baselines |
| R6 | Workflow switches in S5 (L185), S6a (X07a-1, L197), S8a (L209) and S10 (L219) are not marked "Zeke at step" in their Approval lines, contrary to the sheet's own definition (L9) | Add "Zeke at step (workflow switches)" to those four Approval lines |
| R7 | Decision 12 (latitude / longitude echo; on every production client, never echoed) has no step. 5384589 lacks the keys (L3), so UW-2 cannot prove them | No extra push. After S3a run `check-cr-record.mjs --round 2 --record case --keys`. If `latitude` / `longitude` are present, run `--unmapped save` then, and `--unmapped compare` after S4 (R2-23g Guardian phone is a core PhoneCell PUT). This gives N1-CLI a geocoded client |

## Strict observations (lines this pass did not change; not counted as gaps)

- **O-a. Poller cells proven in webhooks-on windows.** About 99 COVERED lines (script count; approximate step mapping) have a Poller cell that rests only on rows run while the webhooks are on.
  - Examples: S6 U-24, U-25, U-29, U-30, U-31, U-34, U-39; S7 R2-14, R2-12, U-18, U-42; S4 U-33, U-48, X02-5.
  - This departs from path rule L76 ("Poller path = `source`, with the webhooks off"). Earlier reviews accepted it ("decision source-independent", AB-12).
  - Fix (wording, no push): amend L76 to "in a webhooks-on window, a run whose `source` is `intakePoller` / `employeePoller` is a poller proof; record each such row's first-run `source`; if the webhook ran first, repeat that row's edit with the webhooks off".
- **O-b. TRG-279.** Its Poller cell is R1F-1, which runs in S1 with the poller off. Cite R2-23b / R2-23d / R2-23f (S3c-0b: update, then `noop`).
- **O-c. N1-EMP / N1-CLI.** The Poller cells give a reason ("the body is built in the worker"), not a row. This is true in code, but cheap to prove:
  - `--unmapped compare` on R1 BT/RBT 1 after S5c (U-38 `home_apt`, a core PUT by `employeePoller`);
  - on the R1 BCBA after S8b (U2-7b);
  - for the client, the R2 Case compare after S5a (GS-1 b, core PhoneCell by `intakePoller`), if R7 is adopted.
- **O-d. N1-CLI.** The client-list and lat/long legs depend on Zeke's hand set-up (P-6) and R7. Until both run, N1-CLI's COVERED rests on text keys only. Treat it as a stop-before-launch condition (as the ledger note says).

## Assumptions

1. The working-tree `src/` (MAPPING_VERSION `stage7-2026-11-23`, with the N1 fix and the SSN guard) is what P-1 commits, plus item 20.
2. The promote workflows behave as reported in `PROMOTE-WORKFLOW-PROMPT-2026-11-24.md`. Nobody has opened them in this re-check.
3. Field rows (C / B / T / CL / BL / TL / K) and BR rows count as run when `check-cr-record.mjs` or a round-1-log line in a run-sheet push runs them, as in the first re-check. Old-build results (2026-11-23, `655b385`) are not accepted as proof.
4. The row-to-step mapping behind O-a was parsed from the run sheet's Rows lines. It is approximate, so the 99 is an order of magnitude, not an exact count. It did not change the gap count.
5. 5338681's External System ID format is unknown. The judgement on TRG-070 / TRG-305 does not depend on it.
6. The daily sweep goes through the record gate. Verified: the gate is chosen by path (create or update), not by source (`src/lib/syncEligibility.mjs` `gateProperties` and the eligibility check, `gate: path`). So a sweep run of an S3a-2 record is `skipped gate: update`.
