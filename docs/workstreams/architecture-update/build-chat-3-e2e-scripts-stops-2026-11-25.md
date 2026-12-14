# E2E test scripts: build state and the points the builder stopped on (2026-11-25)

From build chat 3, for the testing chat. Spec: `E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md`. Plan: `E2E-RUN-SHEET-2026-11-25.md`. The builder was told to stop, not choose, wherever the spec and the run sheet disagree or the spec does not say what to write. Nothing was run against the network; nothing is committed.

## State

- Built in `scripts/sandbox/`: new `e2e-plan.mjs` (data and pure functions), `e2e-plan.test.mjs` (12 offline tests, picked up by `npm test`), `e2e-check.sh`, `kql/e2e-runs.kql`, `su1-hash.sh`, `hubspot-429-burst.mjs`; rewritten `create-test-records.mjs` and `check-cr-record.mjs`. The old `--round N --write` writer is now plan-only (old code at `fc61eb8`).
- Spec sections 1, 3.1, 3.3, 3.4, 3.6, 5, 6 fully built; 2, 3.2, 3.5 built except the held points; 7 done.
- `node --check` passes on every script, `bash -n` on both shell files. `npm test` 1539 pass at that point.
- **A push with any hold is refused in `--write`.** Today that blocks `--e2e-sets --write` (stop 1) and the U1 pushes.
- Independent review: running at the time of writing; result is added to the handover.
- Not yet applied: Zeke's three plan rulings relayed 2026-11-25 ("The only crate should come from the webhook. The Poller is there for a backup check." / "Not webhook workflows should not ever be off because they will not ever be off in production." / "fresh records only for today. Any records, any test records created before our test today, disregard."). They wait for the revised plan files.

## Stops (each needs a decision; the builder did not choose)

| # | Point | What conflicts or is missing | What it blocks | Where to settle it in code |
|---|---|---|---|---|
| 1 | Spec rule 3 (never write an SSN-shaped value) versus the HubSpot owner IDs | The owner IDs 161391908 (set at create) and 167266469 (B11-4) are nine digits, so the shape rule refuses them | `--e2e-sets --write`, push E4-U1W | `SSN_SHAPE_EXEMPT` in `e2e-plan.mjs` (one line, if the owner-ID property is exempted by name) |
| 2 | U1 text rule versus ZIP and state-code fields | "Text + U1" would give "10001 U1" and "NY U1" | Those U1 edits | `U1_RULES.zip`, `U1_RULES.stateCode` |
| 3 | CO-W U1 credentials | Spec section 4 says both "move to the next set's list" and "BL6-U1 removes Carelon-CO"; the two give different lists | CO-W U1 | plan data |
| 4 | NY-W "old R1-U1 lines … and so on" | The list is open-ended; U-21b and U-22 conflict with the next-pattern rule | NY-W U1 | plan data |
| 5 | E6-RULES (spec 4 versus run sheet E6.3) | U1 already flips the P sets' BT/RBT type and billing hold, which NJ-7 and WD-3 do again; the role association label sets are not spelled out | E6 | plan data |
| 6 | Pushes not spelled out | E7-SETUP (U-15), E9-RELABEL, E10-ERR-A (X01-1), E10-FORCED-LV18, E11-RESTORE (X01-2), E11-LINKED, E11-UNLINK (LV-10, LV-12), E12-BLANK (U2-1 / U2-2 field lists), E14-P2 (X07a-4, LV-15, LV-10c) | Those pushes | plan data |
| 7 | Expected results that conflict (the writes are clear) | U2-6 needs NJ-P fields blank on both sides but U1 in the same push fills them; LV-39 expects NY and CO state fallbacks but U1 moves the Guardian to the next state; U-14b runs on the NY-W Case, which has a 247 BCBA, so the typed supplier text is not used | The checks for those lines | plan data |

## Builder's assumptions (to confirm or correct)

- Case "Entered" follows the pattern: A `Yes`, B `CDE;Yes`, C `Yes;Insurance Card(s)`.
- In U1 a blank text, number or date stays blank; when the next option is blank or the same, the first other option is chosen at push time and saved in `e2e-pushes.json`.
- Dates of birth keep the form they were typed in.
- The NJ-P Guardian is filled with an `_u1` email and New Jersey.
- "One mapped edit" steps use test-tagged values. Re-ticks wait 900 s.
- Manual steps split a push into `--part N`.
- Pushes added that the run sheet needs but the spec's list leaves out: E4-429, E5-LV28, E5-LV26, E5-LV30, E7-LV04B. `hubspot-429-burst.mjs` is new for E4.6.
- The SU-9 Workday check uses employee lookups only (11 calls, not about 22).
- Placeholders the tester fills during the gate checks: `PAYOR_STATUS_PLAN_BY_SET` (G0-12), `BCBA_EMAIL_MODE` (G0-13), `STAGE_FIRST_THREE_DAYS` (G0-15), `PROMOTE_SEGMENTS` (G0-6).

## Commands per stage (repo root, `NODE_USE_ENV_PROXY=1`; dry run first, then `--write`)

| Stage | Command | Who |
|---|---|---|
| E0.1 SU-1 | `bash scripts/sandbox/su1-hash.sh <commit>` (read-only `az`) | tester; Zeke if `az` is refused |
| E1.1 | `node scripts/sandbox/create-test-records.mjs --e2e-preflight --cutover-date YYYY-MM-DD` (read-only) | tester |
| E1.2 | `node scripts/sandbox/check-cr-record.mjs --e2e-workday-check` (read-only) | tester; Zeke runs the production half |
| E2.1 | `node scripts/sandbox/create-test-records.mjs --e2e-sets`, then with `--write` | tester |
| E2.2 | `--e2e-handmade`, then `--write`; after E3: `--e2e-handmade --only LV-45R --write` | tester |
| E3 to E14, do | `node scripts/sandbox/create-test-records.mjs --e2e-push <PUSH> [--part N]`, then `--write` | tester |
| E3 to E14, check | `bash scripts/sandbox/e2e-check.sh <CHECK>` (exit 2 means `az` was refused; hand the printed command to Zeke) | tester |
| E4.6 | `node scripts/sandbox/hubspot-429-burst.mjs --run`, then `--e2e-push E4-429 --part 2 --write` | tester |
| E6.3a CO-5 | `--grad-permit-link --set COP`, then `--write` | tester |
| E7.3 | `--e2e-push E7-LV04B --write --at 07:59:30Z` | tester |
| E1.3 | unchanged | tester; Zeke on the CentralReach screen |

These commands are the builder's report and are checked by the independent review; treat them as provisional until the review result is in the handover.

## Independent review 1 (2026-11-25, of the first build, which was written to Revision 1 of the plan)

**Do not run any `--write` mode of these scripts yet.** Verdicts: dry-run and read-only modes are safe to run (portal check before every call, CentralReach reads only), but their output follows the old plan; `--write` modes are **not safe**. Five must-fixes:

| ID | Problem | Fix |
|---|---|---|
| M1 | Built to Revision 1 (six sets, old push names) | Rebuild to the current spec (Revision 3: NYW, COW, NJW, NJB) |
| M2 | A push could re-tick `sandbox_test_field` on an existing record | Refuse it except where the spec lists the exact step |
| M3 | Records made before today's run were writable (one push had no hold) | Writes only to this run's own records |
| M4 | The scripts wrote workflow-owned values (`staffing_status`, `case_status`, credential labels, BCBA email) | Remove; the workflow checks become hard stops |
| M5 | The coordinator email could print in clear on a not-ready row | Hash every 138851 / 140495 value |

Should-fixes: a write-path allow-list and a read of the target before any PATCH; save set files after each set; record links, history checks and a few preflight checks that were missing.

The command table above is superseded. A second builder is rebuilding to Revision 3 with these fixes; a second independent review follows. The result and the final command table go into `build-chat-3-handover-2026-11-25.md`.

## E2E scripts: second build (Revision 3 + rulings), 2026-11-25

Builder: second build chat, finishing the stopped rebuild. Offline only: no HubSpot, CentralReach or Azure call, no `--write`, no credentialed run, no `az`; `.env` and `local.settings.json` not opened; nothing under `src/` changed (deployed build `ab9fddf` untouched); nothing committed. Includes the orchestrator's fold-in of `E2E-PLAN-INDEPENDENT-CHECK-2-2026-11-25.md` items N2, N3, N5, N7, N8, N10 and SF4. **Still: no `--write` until the second safety review (G0-2) passes and the holds below are cleared.**

Found on disk: the previous builder had already moved `e2e-plan.mjs` and `e2e-plan.test.mjs` to the four sets, no Workday at create, Contact first, the required-fields guard and the gate holds (17 offline tests passing; the test file was not stale). This build finishes the rest.

### What changed, per file (all under `scripts/sandbox/`)

| File | Change |
|---|---|
| `e2e-plan.mjs` | Header: run sheet Revision 3 + rulings. `GATE_READS` + `gateHold()` (:99-127): every null GATE entry holds with the read needed, where to read it, and the one GATE path to fill. G0-6 added as a hold on Entered pushes of set records whose promote segment is null. NJB `workday` emptied (8146275 set by no step; SU-9 list now 8 values). `CREATE_STATUS` (Case `success`, employees `waiting`). `ESID_SWAP` + `E4-WD-ESID` push: a **held draft** of the "replace the temporary External System ID" step (N2 under the orchestrator's verification); `externalIdOf(set, record, id, step)` keeps the HubSpot record ID while it is held. `E3-ENTER-W` split in two parts with a STOP for Zeke's word after NY-W (N3). `editsToWrite()` (:1407): an Entered edit already in `e2e-pushes.json` for the push is never written again; the spacing wait of the first remaining edit is dropped when earlier edits were left out. LV-29a/b and U-26 moved from `E5-BACKUP` to a new held push `E5-BACKUP-WD`; U-32 moved from `E11-ERR-A` / `E11-RESTORE-A` to a new held push `E11-ERR-A-U32`. LV-40 and LV-34 `case_status` now go through `$caseStatus` (N10: held while G0-15 is unread, not written when a workflow owns it). LV-26 text and check expect `waiting` under the HubSpot ID (N8). U-24, U-30, LV-11, LV-10 (b) carry the note "expectation pending the orchestrator's ruling on N2". E7-RELABEL, LV-19, LV-25 holds now end with "UNBLOCKED BY: ..." (N7). Entry check names the workflow for a blank Contact-fed email (BCBA mirror G0-13; BT/RBT Contact-to-record workflow). New checks `E3-NYW`, `E4-WD-ESID`, `E5-BACKUP-WD`, `E11-ERR-A-U32`; `E3-W` judges the create status per object; `E4-WD` covers all four Workday updates; `E6-LV26` expects `waiting`. `NEVER_TOUCH_CR_IDS` (5338681, 5384589). |
| `create-test-records.mjs` | Header Revision 3. New read-only `--e2e-readback [--only <SETS>]` (re-runs the 60 s Contact-fed / credential / coordinator read-back). `--e2e-sets` stops if `e2e-run.json` is from an earlier New York day (fresh records only for today) and tells the tester to use `--only COW,NJW,NJB` after the smoke. `--e2e-push` uses `editsToWrite` (no double Entered) and passes the edit's expected External System ID to the update read. Pure, exported `targetRefusals()` (marker, created before run start, record gate) and `targetProblem()` (rule 5). Holds print `gateHold` text. `--e2e-status` FAILs a null promote segment (G0-6) and judges per-object create status. Census section (5) (SF4): records outside this run holding `sandbox_test_field` and a gate box → FAIL "STOP before E5.1", IDs only. |
| `check-cr-record.mjs` | Header. `externalIdOf` with the check's step. `--fresh-label-read` needs `--cr-id` (no default 5338681); `--cr-id` 5338681 / 5384589 refused in every mode. |
| `test-cr-label-read-lag.mjs` | `--run` needs `--cr-id` (fresh test employee); 5338681 / 5384589 refused as `--cr-id`. `--restore --run` still works without it (to put back a restore file an earlier run left). Verified offline: `--part 2 --run` exits 1 with the refusal before any settings load or call. |
| `e2e-plan.test.mjs` | Header; 2 tests updated (E3-ENTER-W is now 2 parts and held only by G0-6; G0-12 hold text); 9 tests added (below). |
| `e2e-check.sh`, `kql/e2e-runs.kql`, `su1-hash.sh`, `hubspot-429-burst.mjs` | Audited, no change needed (`bash -n` / `node --check` pass). |

### M1-M5 (first review's must-fixes)

| ID | Status | Where |
|---|---|---|
| M1 Revision 1 sets | **Done.** Sets NYW, COW, NJW, NJB; `CREATE_ORDER` NYW, COW, NJW; P sets throw | `e2e-plan.mjs:142-157`, `:178`; test "[E2E spec 10] SETS ..." |
| M2 re-tick of `sandbox_test_field` | **Done.** `true` on an existing record refused always; the one untick only with `forcedRecordGateUntick` (E6-U45U on LV-32a) | `e2e-plan.mjs:552-556`, `:1009`, `:1386`; enforced in the single door `create-test-records.mjs:91-107` (`:103`) |
| M3 records from before today writable | **Done.** Targets only from this run's set files (`set` must match) and `handmade-e2e.json`; GET before every write refuses a record created before the run start, without the "Azure Test" marker or with the wrong record gate; `--e2e-sets` stops on a run file from an earlier day; CR 5338681 / 5384589 refused | `create-test-records.mjs:185-194`, `:201-222`, `:457`, `:682`; `e2e-plan.mjs:160`; `check-cr-record.mjs:364`, `:544`; `test-cr-label-read-lag.mjs:141` |
| M4 scripts writing workflow-owned values | **Done.** `WORKFLOW_OWNED` / `CONTACT_FED` refused in the door unless the edit names its spec line; `staffing_status`, credential labels, gate boxes never written; `case_status` only through G0-15 (`$caseStatus`, N10); blank Contact-fed email stops Entered, naming the workflow | `e2e-plan.mjs:171`, `:295`, `:561`, `:604`; `create-test-records.mjs:103`, `:540` |
| M5 coordinator email in clear | **Done.** SHA-256 only on read-back; `--e2e-status` history masks every `*email*`; CR side hashes 138851 / 140495 lines | `create-test-records.mjs:354-358`, `:941`; `check-cr-record.mjs:289`, `:328` |

### Offline tests

- `node --test scripts/sandbox/e2e-plan.test.mjs` → **26 tests, 26 pass, 0 fail.** New: employee creates `waiting` / Case `success` and no `workday_id` in any create; N2 (no expectation assumes the integration replaces the ID); N3 NY-W smoke (parts, `--only`, no double Entered, waits); rule 5 / M3 refusals (not in run files, created before run start, no marker, wrong gate); required fields per entity for create, update and Entered; N10 / M4 (`case_status` only via G0-15, never `staffing_status` or a gate box); task 5 (each null gate names the read and the one constant); N7 / N6 (held rows say what unblocks them, Workday-at-create rows in their own pushes); old CR test records never touched, SF4 and same-day run file.
- `npm test` (package.json: `node --test`, offline) → **1553 tests, 1553 pass, 0 fail** (1527 `src` + 26).
- `node --check` passes on all eight `.mjs` scripts; `bash -n` on `e2e-check.sh` and `su1-hash.sh`.

### Remaining holds (each refuses `--write` of its push; the HOLD line names exactly what unblocks it)

| Hold | Unblocked by | Blocks |
|---|---|---|
| G0-6 `GATE.promoteSegments.deal`, `.bt` | the promote workflows' segment IDs from `--e2e-preflight` | every Entered push on a Case or BT/RBT set record (E3-ENTER-W both parts, E5-BACKUP NJB-C, E6-LV26) |
| G0-12 `GATE.payorStatusPlan.<set>.create` / `.u1` | the payor workflow's status property and value per credential option | `--e2e-sets` (per set), E4-U1W |
| G0-15 `GATE.caseStatusSetByWorkflow` | does a workflow set `case_status` (true / false) | `--e2e-sets`, E4-U1W, E7-RULES-c (NJ-8), E7-RULES-d (LV-40), E13-BLANK-d (LV-34) |
| G0-15 `GATE.stages.*` null: firstThreeDays, serviceReady, cold, paused, discharged, bcbaPaused, bcbaHired, bcbaTerminated, btTerminated | stage IDs printed by `--e2e-preflight` (`"none"` if the pipeline has none) | E4-U1W (cold), E5-BACKUP, E7-RULES-c, E7-STAGE, E11-ERR-A, E12-LINKED |
| G0-18 `GATE.g018.*` (six keys) | the property definitions | E11-FORCED-LV18 |
| `GATE.open["E5-BACKUP.d.phone"]` (GS-1 b) | one test phone value chosen by the orchestrator (spec gap) | E5-BACKUP |
| N2 (E4-WD-ESID, draft) | the orchestrator's ruling on the replace step (records, place, checklist) | E4-WD-ESID; until then every External System ID expectation stays the HubSpot ID, and U-24, U-30, LV-11, LV-10 (b) are "expectation pending ruling" |
| Workday at create (N6): LV-29a/b, U-26, U-32 | Zeke: accept as exceptions, or allow these negative records to hold a Workday ID. Not re-expressible as updates: the rows prove the create-path lookup (`src/lib/syncDecisions.mjs:60-73`); the update path never looks for another holder | E5-BACKUP-WD, E11-ERR-A-U32 (nothing else); `--e2e-handmade` skips the four records |
| N7 E7-RELABEL | the closed list of the five edits and expectations (spec 10.6) | E7-RELABEL |
| N7 LV-19 | the five properties, the record and edit per window, Zeke's go-ahead | E11-FORCED-LV19 |
| N7 LV-25 | which records and when `test_record` is true for the window | E11-FORCED-LV25 |
| **E11-ERR-A one-cause conflict (STOP)** | spec 10.6 puts U-29 (`test_record` true) and U-28 (Terminated) on the CO-W BCBA in one push; with `test_record` true the U-28 run is skipped, so U-28 proves nothing (stop rule 8; contradicts 10.7). Suggested: run U-28 after E11-RESTORE-A restores `test_record` | E11-ERR-A |

**N5 (BT/RBT poller-backup create), left for the orchestrator's ruling, not built.** The script would need: (1) `entered("NJB", "bt1")` added to E5-BACKUP part 2 (inside WH-503) and removed from E6-LV26; (2) a fresh hand-made BT/RBT key for LV-26 in `HANDMADE` (NJ values, its Contact first, no Workday ID, `waiting` expected) and E6-LV26 re-pointed to `hmEntered(<key>)`; (3) `CHECKS["E5-BACKUP"]` gains `NJB/bt1`, `CHECKS["E6-LV26"]` the hand-made key; (4) run sheet E5.3 a / E6.9 and the matrix poller cells re-pointed. Today NJB BT/RBT 1 is still created by webhook in E6-LV26.

**N8 E4.5 list.** E4-WD sets four Workday IDs (NY-W BCBA 7741953, NY-W BT/RBT 1 6029417, CO-W BCBA 3916582, CO-W BT/RBT 1 5729364), the run sheet two. Kept because the ruling makes every Workday ID an update and the later rows (U-30, U-37, LV-10 b, LV-11, E11-RESTORE-B) need the two former create-time IDs in HubSpot. All four expect `waiting` REPLACE_TEMPORARY_ID. Orchestrator to confirm or cut to two.

### Assumptions

1. The whole of E2 (the smoke's NY-W set and the later CO-W, NJ-W, NJ-B sets and hand-made records) is created on the same New York day; `--e2e-sets` stops on a run file from an earlier day.
2. Contact-fed forced values the spec lists by line (BCBA-102, U2-3, U2-3b, BT-078) stay allowed through `workflowValue`; SF3 asks Zeke to confirm them.
3. A Case create ends `success`; an employee create `waiting` WAITING_FOR_WORKDAY_ID (`src/workflows/employeeSyncWorkflow.mjs:1221-1226`).
4. The integration never rewrites an External System ID (`src/lib/centralReachClient.mjs:625-633`); replacement is a CentralReach screen step (N2).
5. Filling a GATE entry is a one-line data edit in `e2e-plan.mjs` `GATE`; the reviewer re-runs the offline tests after it.

### Final command table (repo root, `NODE_USE_ENV_PROXY=1`; dry run first, then the same with `--write`)

`C=node scripts/sandbox/create-test-records.mjs`; `K=bash scripts/sandbox/e2e-check.sh` (exit 2 = `az` refused: hand the printed command to Zeke).

**NY-W smoke (first):**

| # | Step | Command | Writes |
|---|---|---|---|
| 0 | Gate reads | `NODE_USE_ENV_PROXY=1 $C --e2e-preflight --cutover-date 2026-11-25` (read-only; includes census SF4); fill `GATE.promoteSegments.deal/.bt`, `GATE.payorStatusPlan.NYW.create`, `GATE.caseStatusSetByWorkflow` from it; re-run `node --test scripts/sandbox/e2e-plan.test.mjs` | none |
| 1 | Create NY-W (Contacts first) | `NODE_USE_ENV_PROXY=1 $C --e2e-sets --only NYW`, then `... --e2e-sets --only NYW --write` (links printed; 60 s read-back) | HubSpot sandbox |
| 2 | Verify Contact-fed fields | `NODE_USE_ENV_PROXY=1 $C --e2e-readback --only NYW` (read-only), then `NODE_USE_ENV_PROXY=1 $C --e2e-push E3-ENTER-W --part 1` (dry run: verifies each target and reads the required fields; a blank Contact-fed email FAILs naming its workflow) | none |
| 3 | Entered NY-W | `NODE_USE_ENV_PROXY=1 $C --e2e-push E3-ENTER-W --part 1 --write` | HubSpot sandbox |
| 4 | Log / CR read-back | `NODE_USE_ENV_PROXY=1 $K E3-NYW` (HubSpot status + creates/promote history, CentralReach read, App Insights) | none |
| 5 | **STOP** | Zeke's word before CO-W / NJ-W (N3); poller-on (E5.1) also only on his word after the smoke | — |

**Then, per stage:**

| Stage | Do (dry run, then `--write`) | Check |
|---|---|---|
| E0.1 SU-1 | `bash scripts/sandbox/su1-hash.sh ab9fddf` (read-only `az`; Zeke if refused) | — |
| E1.2 SU-9 | `NODE_USE_ENV_PROXY=1 node scripts/sandbox/check-cr-record.mjs --e2e-workday-check` | — |
| E2.1 rest | `$C --e2e-sets --only COW,NJW,NJB` | read-back printed; `$C --e2e-readback --only COW,NJW,NJB` |
| E2.2 | `$C --e2e-handmade` (skips the held keys); after E3: `--e2e-handmade --only LV-45R` | — |
| E3.1 rest | `$C --e2e-push E3-ENTER-W --part 2` | `$K E3-W` |
| E3.3 | `$C --e2e-push E3-ENTER-HM --part 1`, then `--part 2` | `$K E3-HM` |
| E3.4 | `$C --e2e-push E3-CR400 --part 1` (parts 2, 3 per the MANUAL lines) | `$K E3-CR400` |
| E3.5 | `node scripts/sandbox/test-cr-label-read-lag.mjs --part 2 --run --cr-id <NY-W BT/RBT 1 CR ID>`; `node scripts/sandbox/check-cr-record.mjs --fresh-label-read --run --cr-id <same>` | verdict lines |
| E3.6 | `$C --e2e-push E3-LV30 --part 1..3` | `$K E3-LV30` |
| E4.2 | `node scripts/sandbox/check-cr-record.mjs --e2e E4-BASE` | — |
| E4.3 | `$C --e2e-push E4-META` | `$K E4-META` |
| E4.4 | `$C --e2e-push E4-U1W` | `$K E4-U1W` |
| E4.5 | `$C --e2e-push E4-WD --part 1`, `--part 2`; (E4-WD-ESID held, N2) | `$K E4-WD` |
| E4.6 | `node scripts/sandbox/hubspot-429-burst.mjs --run`, then `$C --e2e-push E4-LV07 --part 2` | `$K E4-LV07` |
| E5.1 | (Azure, Zeke's word) | `$K E5-POLLON` |
| E5.3 | `$C --e2e-push E5-BACKUP --part 1`, `--part 2`; E5-BACKUP-WD only after Zeke's Workday ruling | `$K E5-BACKUP` (`$K E5-BACKUP-WD`) |
| E5.4 / E5.5 | (Zeke) / `$C --e2e-push E5-UNTICK` | `$K E5-RETRY`, `$K E5-UNTICK` |
| E6.1-E6.9 | `$C --e2e-push E6-G4`, `E6-G3`, `E6-ENY`, `E6-G5`, `E6-X042`, `E6-U45`, `E6-U45U`, `E6-G7`, `E6-LV28`, `E6-LV26` (each with its `--part N`) | `$K E6-NEG`, `$K E6-LV28`, `$K E6-LV26` |
| E7.1 | `$C --e2e-push E7-RULES-a` … `E7-RULES-d` (parts as printed); `$C --grad-permit-link --set COW` / `--set NJW` | `$K E7-RULES` |
| E7.2-E7.5 | `$C --e2e-push E7-STAGE`, `E7-RELABEL` (held), `E7-RACE`, `E7-B11` | `$K E7-STAGE`, `E7-RELABEL`, `E7-RACE`, `E7-B11` |
| E8 / E9 | `$C --e2e-push E8-SETUP`; `$C --e2e-push E8-AT --write --at 07:59:30Z`; `$C --e2e-push E9-RESTORE --part 2` | `$K E9-SWEEP`, `$K E9-0500`, `$K E9-RESTORE` |
| E10 | `$C --e2e-push E10-FAIL --part 2` | `$K E10-FAIL` |
| E11 | `E11-ERR-A` (STOP above), `E11-RESTORE-A`, `E11-ERR-A-U32` (held), `E11-ERR-B`, `E11-RESTORE-B`, `E11-FORCED-LV08/LV16/LV18/LV19/LV25/LV35` | `$K E11-ERR-A`, `E11-RESTORE-A`, `E11-ERR-B`, `E11-RESTORE-B`, `E11-FORCED` |
| E12 | `E12-RESTORE`, `E12-LINKED`, `E12-UNLINK` (parts) | `$K E12-RESTORE`, `E12-LINKED`, `E12-UNLINK` |
| E13 | `E13-BLANK-a` … `E13-BLANK-e` | `$K E13-BLANK` |
| E14 | `$C --e2e-status E14-HISTORYLOG`; `$C --census` | — |
| E15 | `$C --e2e-push E15-P2 --part 2`, `--part 3` | `$K E15-P2` |

Every `$C` / `$K` line is run with `NODE_USE_ENV_PROXY=1` in front. These commands are the builder's; the second independent review checks them.

## E2E scripts: third build (safety review 2 fixes), 2026-11-25

Builder: third build, in an isolated git worktree (`.claude/worktrees/agent-aa18026ff69ada288`), offline only. No HubSpot, CentralReach or Azure call; no `--write`; no credentialed run; no `az`; `.env` and `local.settings.json` not opened; nothing under `src/` changed; nothing committed. The main checkout was not written. The work follows `e2e-scripts-safety-review-2-2026-11-25.md` (M1 to M5, S1 to S10), run sheet Revision 4, and the orchestrator's rulings a to h. **No `--write` of the changed files until an independent re-review passes.**

### Per finding (file:line in the worktree)

All paths are under `scripts/sandbox/`.

| Finding | What changed | Where |
|---|---|---|
| **M1** test identity | Settled by the record. **No test data changed.** A comment at the data block cites guide [G20] (lines 188-200), `SANDBOX-TEST-PLAN.md:3` and `:41`, and `BUILD-PACKAGE-DRAFT-2026-11-23.md:1719` | `e2e-plan.mjs:323` |
| **M2** label-lag writes to 5338681 | No allow-listed contact. `--cr-id` is required in every mode, including the dry run and `--restore --run`. 5338681 and 5384589 are refused outright. `--contact` is retired. With no arguments the script prints its usage and exits 0 (`node --test` matches `test-*.mjs`). The label POST needs the run binding and the confirmed test record | `test-cr-label-read-lag.mjs:20`, `:62`, `:132`, `:139`, `:295` |
| **M3** `--cr-id` bound to this run | `P.crIdBinding`: the ID must be recorded in `e2e-hubspot-state.json` as the CR ID of one of this run's employee records. That entry must be read after today's run start, and the run file must be from today. The check uses local files only, before any setting is loaded or any call made. The GET then checks the employee's External System ID against that record's HubSpot ID, or its Workday ID once swapped. A last-name match alone fails. `--e2e-status` now saves `hsId` and `crId` per record. `check-cr-record.mjs --fresh-label-read` uses the same binding | `e2e-plan.mjs:2136`; `create-test-records.mjs:1204-1205`; `test-cr-label-read-lag.mjs:165`, `:398`, `:779`; `check-cr-record.mjs:366`, `:577` |
| **M4** same-day rule in every writing mode | One shared guard: `P.runDayProblem`, through `writeDayProblem()`. It runs (1) inside `hs()` before every write, and (2) at the start of `--e2e-sets` (where a missing run file is allowed), `--e2e-handmade`, `--e2e-push` and `--grad-permit-link`, before any call. A later-day continuation passes only when e2e-run.json records `continuedOn: ["YYYY-MM-DD"]` with a non-blank `continuationRuling` | `e2e-plan.mjs:2073`; `create-test-records.mjs:121`, `:174`, `:506`, `:716`, `:972`, `:1438` |
| **M5** `workflowValue` | Now a map `{ <property>: <spec line> }`. It allows only the properties it names. It refuses a gate property, a name that is not workflow-owned, a name the write does not hold, and a blank reason. The door passes only the entries the PATCH still holds. Remaining users: `case_status` (U1, NJ-8, LV-40, LV-34) and the held malformed legs | `e2e-plan.mjs:595`; `create-test-records.mjs:107`, e2ePush apply |
| M5 blanks (U2-3, U2-3b, LV-31) | New push `E13-BLANK-SRC` on dedicated fresh hand-made records `U2-3-B`, `U2-3b-T`, `LV-31-T` (Entered there) and `LV-31-C` (a Case, never Entered). The blank comes from the source: the Contact's email is blanked, and the LV-31-T ↔ LV-31-C association (238) is removed. A `precondition` read-back runs before the push: the value is blank (or set, before Entered) and was last set by a workflow, not this script. A count of `0` stops the step. Part 5 restores the sources. No script writes `email` or `active_cases_count`. Checks `E13-SRC` and `E13-SRC-BLANK` (CentralReach keeps primaryEmail; Meta 147882 cleared). U2-3, U2-3b and LV-31 were removed from E13-BLANK-b and E13-BLANK-e | `e2e-plan.mjs:762`, `:1419`, `:1610`; `create-test-records.mjs:1110`; `check-cr-record.mjs:535` |
| M5 malformed (BCBA-102, BT-078) | **HELD** in their own push `E11-FORCED-LV18-MAL`, with their restores. `MALFORMED_EMAIL_HOLD` names the ruling that unblocks them | `e2e-plan.mjs:722`, `:1319` |
| **S1** creates-box FAIL | `runPushEdits` is the write loop. After each written Entered edit it waits for the creates tick and then for an integration run (`last_sync_at` at or after the write). On a FAIL in either, the rest of the part is not written: STOP line, `P.enteredStopReason` | `create-test-records.mjs:948`, `:1104`, `:1118`, `:1136`; `e2e-plan.mjs:2126` |
| **S2** intent before PATCH | `createIntentLog` / `writeWithIntent`: every write (PATCH, batch, association, push create) is saved to e2e-pushes.json as `status: "intent"` before it is sent, and marked `done` after. An Entered intent is never written again. Any other pending intent refuses the part (`PENDING INTENT`) until resolved by hand | `create-test-records.mjs:807`, `:924`, `:939`; `e2e-plan.mjs:2121` |
| **S3** SU-9 before `workday_id` | `--e2e-workday-check` saves `e2e-su9.json` (`at`, `pass`, `values`, `held`). Any `workday_id` write is refused unless that file shows today's PASS covering the value. The check runs at plan time and again at write time. A held value prints the STOP of ruling d | `e2e-plan.mjs:2089`; `create-test-records.mjs:817`; `check-cr-record.mjs:566` |
| S4 check-cr-record | The lookup hit is decided before the contact GET: a `--cr-id` the lookup does not return is never read. Legacy rounds 1, 2 and 4 are refused | `check-cr-record.mjs:417`, `:598` |
| S5 SSN shape | Now matches `-`, `.`, a space or nothing between the groups, alone or embedded, bounded by non-digits. Every planned value still passes | `e2e-plan.mjs:565` |
| S6 Contact edit | A Contact edit reads the update-required fields of the record it feeds (set Contact → its record; hand-made `<key>-contact` → that record) before any write | `create-test-records.mjs:916`, e2ePush pre-read |
| S7 approved writes | `INTEGRATION_WRITTEN` / `APPROVED_SCRIPT_WRITES` cite the source of each approval: `integration_last_write` from matrix `:764` and run sheet E5.3 (e); `employee_id`, `client_id_number` and the link properties from spec `:463` and `:469`. A test refuses any other push. The preflight FAILs if a read flow's actions name `dealstage` or `hs_pipeline_stage` | `e2e-plan.mjs:2165`; `create-test-records.mjs:1346` |
| S8 owed plan items | R4-9 (ruling a). G0-8b: the preflight checks for a `workday_id` trigger on both employee refresh workflows. That is a hard gate for E4.5, not a smoke blocker | `create-test-records.mjs:1339` |
| S9 behavioural tests | The source-text tests for the same-day rule, the label-lag script and the check-cr lookup were replaced by tests that exercise behaviour; 12 new tests (below) | `e2e-plan.test.mjs:716-915` |
| S10 freeze | Baseline and final hashes below | — |
| **a** U-28 | U-28 left `E11-ERR-A` for the new `E11-TERM` (E11.1b), right after `E11-RESTORE-A`. The order: Terminated, read; back to the earlier stage (`$before`), read; then the X01-1 BCBA Resigned move from that active stage, so each move starts active. The BCBA leg of X01-1 left `E11-RESTORE-A`. `validatePush` is now clean on every push | `e2e-plan.mjs:1251`, `:1277` |
| **b** E4-WD-ESID | Un-held. The manual text names, per record, the CentralReach employee, the External System ID value, and the checklist to tick. `pushPartPlan` prints each record's HubSpot link and saved CR ID. Each edit has `requiresChecklist`: the write is refused unless "External System ID" is ticked. The check expects `success`. Records: NY-W BT/RBT 1 and CO-W BCBA, because every later row that needs `success` or a Workday ID held in CentralReach sits on them (U-30, LV-10 b, LV-11, BCBA-031, U-24, the E11-RESTORE-B and E15-P2 restores). The NY-W BCBA and the CO-W BT/RBT 1 stay temporary on purpose (R4-4) | `e2e-plan.mjs:1053` |
| **c** Workday chain | `WD_STEP1`, `WD_STEP2` and `WD_STEP3` give the three expected states. E4-WD notes now expect `waiting` REPLACE_TEMPORARY_ID. "Expectation pending ruling" is gone from U-30, LV-11 and LV-10 (b); each now states its expectation. U-24 is its own push `E4-WD-U24` on the CO-W BCBA, right after E4-WD-ESID (error WORKDAY_ID_MISMATCH, then restore) | `e2e-plan.mjs:987`, `:1064`, `:1251`, `:1372` |
| **d** duplicate Workday rows | LV-29a/b, U-26 and U-32 are EXCEPTIONS (`exception`, not `hold`). They are never created (`--only` of one is refused) and never pushed. `E5-BACKUP-WD` and `E11-ERR-A-U32` and their checks were removed. `EXCEPTIONS` lists them with X07a-2. SU-9 drops 5163947, leaving 7 values | `e2e-plan.mjs:716`; `create-test-records.mjs:706` |
| **e** poller-backup BT/RBT | The NJ-B BT/RBT 1 is Entered inside WH-503 (E5-BACKUP part 2). LV-26 moved to the new hand-made `HM-LV26`. Every part-2 edit carries `window: "WH-503"`. `--write` is refused unless `--wh503-window-open` is passed. The script makes no Azure call | `e2e-plan.mjs:758`, `:992`, `:1074`, `:1126`; `create-test-records.mjs:814`, `:1480` |
| **f** E12-UNLINK part 7 | Still HELD (F1). Unblocked by re-linking the CO-W BCBA (typing its `employee_id` back) as a step before part 7, or by a spec ruling on LV-12 (b) | `e2e-plan.mjs:1372` (hold constant above it) |
| **g** label testing resumed | No pause hold remained in the scripts. The `check-cr-record` text was updated ("resumed"). R6-2 at E3.5 and the hand label removals at E8.2 and E10.1 run, with the M2 and M3 guards | `check-cr-record.mjs:373` |
| **h** smoke text | The E3-ENTER-W part-1 manual is now a CHECK: when E3-NYW passes, report with the links (no wait) and run part 2. The only client stop is before poller-on at E5.1 | `e2e-plan.mjs:1004` |
| GATE (orchestrator's live read) | `promoteSegments` deal "1495", bt "1497". `stages` firstThreeDays, serviceReady, paused, discharged, bcbaPaused, bcbaHired, bcbaTerminated, btTerminated as sent. `cold` is still null. `payorStatusPlan` and `caseStatusSetByWorkflow` are still null, as instructed | `e2e-plan.mjs:76-82` |
| Merge from the main checkout | The live run's G0-5 rolling "create date is today" fix (`isRollingTodayFilter` / `createDateFilter`) and its test were ported, so a copy-back does not regress it | `create-test-records.mjs:338`; `e2e-plan.test.mjs` "G0-5" |

**NY-W smoke path: changes, all named by a fix.**
- **(h)** The text of the E3-ENTER-W part-1 manual.
- **(M4)** `--e2e-push` now runs the same-day guard before any call, and `hs()` runs it before every write. `--e2e-sets` uses the shared guard, moved before `confirmSandbox`.
- **(S1)** After each NY-W Entered write, the script waits for the creates tick and then for `last_sync_at`, up to 3 minutes each. A FAIL in either stops the rest of part 1.
- **(S2)** Each write is logged as an intent before it is sent.
- **(M3)** `--e2e-status` (inside `e2e-check.sh E3-NYW`) also saves `hsId` and `crId` to e2e-hubspot-state.json. This is a local file only.
- **(SF8)** `--e2e-preflight` adds G0-8b lines and S7 lines. They are read-only and can FAIL. G0-8b is not a smoke blocker.

`--e2e-readback` is unchanged. `check-cr-record --e2e` makes the same calls in the same order, because the lookup returns the CR ID it uses.

### Tests

- `node --check` passes on every `.mjs` under `scripts/sandbox/`. `bash -n` passes on `e2e-check.sh` and `su1-hash.sh`.
- The worktree has no `node_modules`. Its `src/` also lacks files the test imports, because the worktree branch is behind the main checkout's `src`. The tests were therefore run in a scratch mirror: a copy of the main checkout's `src`, other scripts, docs (sandbox-rounds removed), `host.json` and `local.settings.example.json`, plus this worktree's `scripts/sandbox`.
  - `node --test scripts/sandbox/e2e-plan.test.mjs` gives **45 tests, 45 pass, 0 fail**: 33 before, plus the ported G0-5 test, plus 11 new.
  - The same file, with the main checkout's filled G0-12 and G0-15 GATE block simulated, also gives 45/45.
  - `node --test` (the `npm test` script) on the mirror gives **1,572 tests, 1,572 pass, 0 fail** with the main checkout's GATE simulated, and 1,571 with the worktree's.
- The tests write only to a fresh temporary `E2E_ROUNDS_DIR`. They never read or touch the real sandbox-rounds files.
- New failure-case tests:
  - [M4] Every writing mode refuses an earlier-day run file with 0 calls: `--e2e-sets` (dry and `--write`), `--e2e-handmade`, `--e2e-push`, `--grad-permit-link`. Also tested: the continuation rule and the New York day.
  - [M5] `workflowValue` per property: a second owned property, a blanket `true`, a gate property, a non-owned name, a stale allowance and a blank reason are each refused. Also tested: the blank cases come from the source, and the read-back problems.
  - [M2] The label-lag script refuses 5338681 and 5384589 in five modes; `--restore --run`, `--run` and the dry run without `--cr-id`; and `--contact`.
  - [M3] Binding: the match, another run's employee, a read before the run start, a different HubSpot record, an earlier day, and a never-touch ID. The real script stops with 0 CentralReach calls, and check-cr-record rejects an unbound ID.
  - [S2] The intent is on disk when the PATCH is sent. A lost answer leaves it pending. The Entered edit is never rewritten, and a pending non-Entered intent refuses the part.
  - [S1] A creates-box FAIL, or no run seen, stops the next three Entered writes. When both pass, all four are written.
  - [S3] SU-9 is missing, from another day, or holds a value; a value outside the list. `E4-WD` is refused without SU-9.
  - [Ruling e] The WH-503 window flag. [Ruling a] The E11-TERM order. [S5] [S7].
- Rewritten tests:
  - [Task 5]: the hold mechanism is now proven on GATE fixtures (all null, and all filled), not on the live constants. Filling G0-12 or G0-15 cannot break it.
  - [N2] became [Rulings b, c]; [N7][N6] became [N7][Ruling d].
  - E3-ENTER-W holds and `setPlan` holds are checked on fixtures.

### Remaining holds and gates (each refuses `--write` of its push and names what unblocks it)

| Hold / gate | Unblocked by | Blocks |
|---|---|---|
| G0-12 `GATE.payorStatusPlan` (null here; filled in the main checkout, see STOP 1) | the payor workflow read | `--e2e-sets`, E4-U1W |
| G0-15 `GATE.caseStatusSetByWorkflow` (null here; `false` in the main checkout) | the workflow read | `--e2e-sets`, E4-U1W, E7-RULES-c / -d, E13-BLANK-d |
| G0-15 `GATE.stages.cold` | the stage ID, or `"none"` | E4-U1W (NY-W `dealstage` leg; optional) |
| G0-18 `GATE.g018.*` | the property definitions | E11-FORCED-LV18, E11-FORCED-LV18-MAL (BT-078) |
| `GATE.open["E5-BACKUP.d.phone"]` | one test phone value from the orchestrator | E5-BACKUP |
| `--wh503-window-open` (ruling e) | the client's Azure go-ahead at E5.2, and the window read back | E5-BACKUP part 2 |
| SU-9 `e2e-su9.json` today PASS (S3) | `check-cr-record.mjs --e2e-workday-check` passing today (a held value: choose a new one) | every `workday_id` write: E4-WD, E4-WD-U24, E11-ERR-A (U-30), E11-RESTORE-A, E11-ERR-B, E11-RESTORE-B, E12-LINKED, E12-UNLINK |
| `requiresChecklist` (ruling b) | the client replaces the External System ID and ticks the checklist | E4-WD-ESID part 2 |
| `MALFORMED_EMAIL_HOLD` (M5) | the client's ruling: a forced malformed `email` on the record, restored afterwards; or BCBA-102 and BT-078 as exceptions | E11-FORCED-LV18-MAL |
| E7-RELABEL, LV-19, LV-25 | unchanged (their UNBLOCKED BY text) | those pushes |
| E12-UNLINK part 7 (F1, ruling f) | re-link the CO-W BCBA before part 7, or a spec ruling on LV-12 (b) | E12-UNLINK (all parts, by design) |
| G0-8b (preflight) | the `workday_id` trigger on both employee refresh workflows | E4.5 (operational stop) |
| Approved EXCEPTIONS (ruling d) | none: not run | LV-29a/b, U-26, U-32, X07a-2 |
| `precondition` read-backs (M5) | the workflows produce the value; a `0` count means LV-31 cannot be produced through the source (report it) | E13-BLANK-SRC parts 2 and 4 |

### Updated per-stage command table (repo root, `NODE_USE_ENV_PROXY=1`; dry run first, then `--write`)

`C=node scripts/sandbox/create-test-records.mjs`; `K=bash scripts/sandbox/e2e-check.sh`.

| Stage | Do | Check |
|---|---|---|
| Smoke 0-4 | as before: `--e2e-preflight`; `$C --e2e-sets --only NYW`; `$C --e2e-readback --only NYW`; `$C --e2e-push E3-ENTER-W --part 1` | `$K E3-NYW` |
| Smoke 5 (h) | report to Zeke with the links (no wait); continue | — |
| E1.2 SU-9 | `node scripts/sandbox/check-cr-record.mjs --e2e-workday-check` (writes `e2e-su9.json`; must PASS today) | — |
| E2.1 rest / E2.2 | `$C --e2e-sets --only COW,NJW,NJB`; `$C --e2e-handmade` (skips exceptions; now also HM-LV26, U2-3-B, U2-3b-T, LV-31-T, LV-31-C) | `$C --e2e-readback --only COW,NJW,NJB` |
| E3.1 rest | `$C --e2e-push E3-ENTER-W --part 2` | `$K E3-W` |
| E3.3 to E3.6 | as before (E3-ENTER-HM, E3-CR400, E3-LV30) | as before |
| E3.5 | after `$K E3-NYW` has saved the CR ID: `node scripts/sandbox/test-cr-label-read-lag.mjs --part 2 --run --cr-id <NY-W BT/RBT 1 CR ID>`; `node scripts/sandbox/check-cr-record.mjs --fresh-label-read --run --cr-id <same>` | verdict lines |
| E4.2 to E4.4 | E4-BASE, E4-META, E4-U1W | as before |
| E4.5 | `$C --e2e-push E4-WD --part 1`, `--part 2` | `$K E4-WD` |
| E4.7 (b) | `$C --e2e-push E4-WD-ESID --part 1` (prints per record the CR ID and value); the client replaces the ID and ticks the box; `--part 2` | `$K E4-WD-ESID` |
| E4.7b (c) | `$C --e2e-push E4-WD-U24 --part 1`, then `--part 2` | `$K E4-WD-U24` |
| E4.6 | burst, then `$C --e2e-push E4-LV07 --part 2` | `$K E4-LV07` |
| E5.1 | **client stop**: poller on (Azure, Zeke's word) | `$K E5-POLLON` |
| E5.3 (e) | `$C --e2e-push E5-BACKUP --part 1`; then, the window open on the client's go-ahead: `$C --e2e-push E5-BACKUP --part 2 --wh503-window-open` | `$K E5-BACKUP` |
| E5.4 / E5.5 | as before | `$K E5-RETRY`, `$K E5-UNTICK` |
| E6 | as before; E6-LV26 now Enters HM-LV26 | `$K E6-NEG`, `$K E6-LV28`, `$K E6-LV26` |
| E7 to E10 | as before | as before |
| E11.1 | `E11-ERR-A`, `E11-RESTORE-A`, then `E11-TERM --part 1..3` (a) | `$K E11-ERR-A`, `E11-RESTORE-A`, `E11-TERM` |
| E11.2 | `E11-ERR-B`, `E11-RESTORE-B` | as before |
| E11.3 | `E11-FORCED-LV08/LV16/LV18/LV19/LV25/LV35`; `E11-FORCED-LV18-MAL` (held, M5) | `$K E11-FORCED`, `$K E11-FORCED-MAL` |
| E12 | `E12-RESTORE`, `E12-LINKED`, `E12-UNLINK` | as before |
| E13 | `E13-BLANK-a` to `-e`; `E13-BLANK-SRC --part 1..5` (M5) | `$K E13-BLANK`, `$K E13-SRC`, `$K E13-SRC-BLANK` |
| E14 / E15 | as before | as before |

### SHA-256 (baseline = copied from the main checkout at the start; final = worktree now)

| File | Baseline | Final |
|---|---|---|
| `e2e-plan.mjs` | `b44980d08a45adf16eb14ca994eeda3e0b23ff46d3f40aa92ad92ea5b30eefa5` | `59551d60d6b55e59d1fb420c859897cd6f1964afa7123f01bb79c04bf643157d` |
| `e2e-plan.test.mjs` | `03a12a5b00dc7cdf7db08fe7405995b296b16fe57519b6d417eb38c82e352609` | `d22659f6900ad0c0d6edf993db5d71375c0aac8fa71021498fdc6ae37a07f553` |
| `create-test-records.mjs` | `f08ec23aee3b17253329a266404135f0442ec1526ae6c91a0c8024a4ecb38c61` | `095f815583668d83791f1de74631e5a828209f35af215c4fdc6f583b00b04034` |
| `check-cr-record.mjs` | `d7cd21aebab2c56d33bc1eeac26e0d64e71da2f78179b1baa9682b63ca16ba00` | `ed6fec6652036efc803aff2b52e7072c749fbf8c1e4596901556588fcca9e102` |
| `test-cr-label-read-lag.mjs` | `f02f095d2c9aa818cf50f4b68ce6476a226797499052b5b6ec63922a44e40ffb` | `b29ef9e8cbf41e967bee26eac98120ed599df93eae039d627d00b547b7794341` |
| `e2e-check.sh`, `su1-hash.sh`, `hubspot-429-burst.mjs`, `kql/*`, all other scripts | unchanged | unchanged |

### Files changed (copy back after the independent re-review)

- `scripts/sandbox/e2e-plan.mjs`
- `scripts/sandbox/e2e-plan.test.mjs`
- `scripts/sandbox/create-test-records.mjs`
- `scripts/sandbox/check-cr-record.mjs`
- `scripts/sandbox/test-cr-label-read-lag.mjs`
- `docs/workstreams/architecture-update/build-chat-3-e2e-scripts-stops-2026-11-25.md` (this section)

`package.json` was copied from the main checkout and is identical to it.

### STOP for the orchestrator

1. **The main checkout changed during this build.** Since the baseline copy, someone else changed `e2e-plan.mjs` (16:06), `create-test-records.mjs` (16:11) and `e2e-plan.test.mjs` (16:11) there.
   - Its GATE block has **G0-12 `payorStatusPlan` (NYW, COW create; NJW/NJB null) and G0-15 `caseStatusSetByWorkflow: false` filled**. The orchestrator's message said both are still pending, so the worktree leaves them null.
   - Its G0-5 rolling-date fix was ported here.
   - A plain copy-back would drop the main checkout's GATE block. Decide which GATE block wins, then copy the files back and re-run the tests. They pass with either block.
2. NJW and NJB `payorStatusPlan` are null in the main checkout, so `--e2e-sets --only COW,NJW,NJB` stays held on G0-12 for NJW and NJB.
