# E2E scripts: independent safety review 2 (gate G0-2), 2026-11-25

Reviewer: independent; did not build the scripts. Read-only. No HubSpot, CentralReach or Azure call, no `--write`, no credentialed dry run, no `az`. `.env` and `local.settings.json` not opened. Only this file was written.

## 0. What was reviewed

The scripts were being edited while this review ran (`create-test-records.mjs`, `check-cr-record.mjs`, `e2e-plan.test.mjs` changed between 15:38 and 15:45 CST). The review is of the snapshot taken at 15:45:38. The hashes were unchanged at 15:48:50. **Any edit after that time voids this verdict for the edited file.**

| File | SHA-256 (first 12) |
|---|---|
| `scripts/sandbox/e2e-plan.mjs` | `b44980d08a45` |
| `scripts/sandbox/e2e-plan.test.mjs` | `03a12a5b00dc` |
| `scripts/sandbox/create-test-records.mjs` | `f08ec23aee3b` |
| `scripts/sandbox/check-cr-record.mjs` | `d7cd21aebab2` |
| `scripts/sandbox/test-cr-label-read-lag.mjs` | `f02f095d2c9a` |
| `scripts/sandbox/hubspot-429-burst.mjs` | `2a08cf34b1ec` |
| `scripts/sandbox/e2e-check.sh` | `fe265bcf8059` |
| `scripts/sandbox/su1-hash.sh` | `fc1e36924e32` |
| `scripts/sandbox/kql/e2e-runs.kql` | `ed9124b677d9` |

Imports followed: `e2e-plan.mjs` (pure data, no I/O); `check-cr-record.mjs` imports `src/lib/mappedState.mjs` (`unsendableSsnKey`, pure, imports `./hash.mjs` only). The test file imports `src` constants and mappings (read-only data).

All scripts are untracked or modified, not committed (`git status`). The sandbox-rounds folder holds no `e2e-run.json`, `e2e-pushes.json` or `handmade-e2e.json` today. It holds only legacy `round-1/2/4.json`, which have no `set` field and so are not push targets.

Reference: the run sheet now has a **Revision 4** (lines 53-229) that wins over Revision 3. It was used where it settles a point (R4-3 same-day rule, R4-9 U-28).

Syntax and tests: `node --check` passes on all six `.mjs`; `bash -n` passes on both `.sh`. `node --test scripts/sandbox/e2e-plan.test.mjs` gives **33 tests, 33 pass, 0 fail** (run twice). `npm test` was not run, because `package.json` (`"test": "node --test"`) does not itself show that the whole suite is offline.

## 1. Every write call site

### HubSpot (`create-test-records.mjs`; the only HubSpot writer)

Every call goes through `hs()` at `:104-129`. Before any write, `hs()` applies these guards, in order:

1. **Portal proven.** Any call other than the account read is refused until `confirmSandbox()` has run (`:105`). `confirmSandbox()` (`:131-139`) requires portalId = 52311591 and accountType = SANDBOX. Production 50317927 is refused by name.
2. **Dry run.** Every non-GET, non-search call is refused unless `--write` is given (`:108`).
3. **Allow-list.** The method and path must be on `WRITE_PATHS` (`:83-89`, `:109-110`).
4. **Verified records only.** Every record ID in the path or body must be in `run.verified` (`:112-113`). An ID gets there only in two ways: it was created by this process (`createTracked` `:173-179`), or it passed `verifyTarget` (`:221-233`). `verifyTarget` requires the "Azure Test" marker, `createdate` on or after the run start minus 60 s, and the expected `sandbox_test_field`.
5. **Write-door rules.** `writeDoorProblems` (`:95-103`) refuses:
   - gate boxes;
   - `ssn` / `social` property names and SSN-shaped values;
   - `sandbox_test_field` = true on an existing record, and any untick except the forced one;
   - workflow-owned and Contact-fed properties, unless the edit carries `workflowValue`. On a Case create, `case_status` is allowed only through G0-15.

The table below writes "door" for these five guards.

| # | Site (file:line) | Method, endpoint | Object, properties | Record IDs | Extra guard |
|---|---|---|---|---|---|
| H1 | `createTracked` `:173-174`, called from `createSet` `:581` | POST `/crm/v3/objects/{0-1, 0-3, 2-72890322, 2-72890325}` | 9 creates per set: 4 Contacts, BCBA, BCBA 2, BT/RBT 1, BT/RBT 2, Case (`SET_CREATE_ORDER` `:404`) | new | `setPlan` / `setWritePreflight` (`:412-447`), required fields (`e2e-plan.mjs:614-630`), holds (`:553-557`), fresh-name search and same-day run file (`:485-509`), pre-flight through the door (`:548-552`) |
| H2 | `createTracked`, called from `e2eHandmade` `:723`, `:727`, `:730` | POST (as H1) | hand-made Contact, then G-5 Guardian, then the record | new | `handmadePlan` (`:662-673`); held keys skipped (`:696`); existing run file required (`:689`; **not same-day**, see rule 3) |
| H3 | `createTracked`, called from `e2ePush` `:914` | POST `/crm/v3/objects/0-1` | X02-5-G2 Contact (E7-RULES-d) | new | push plan problems (`:767-801`) |
| H4 | `associate` `:278-281`, called from `createSet` `:583`, `:585`, `:587`, `e2eHandmade` `:732-733`, `changeLabels` `:292`, `:294`, `gradPermitLink` `:1258` | PUT `/crm/v4/objects/{t}/{id}/associations/[default/]{t}/{id}` | association labels | both IDs verified | `verifyTarget` on both ends in push mode (`:887`, `:890`) |
| H5 | `changeLabels` `:293`, from `e2ePush` `:939` | DELETE `/crm/v4/objects/0-3/{case}/associations/{t}/{id}` | removes the pair, then re-PUTs what remains | both verified | as H4 |
| H6 | `e2ePush` `:951` | PATCH `/crm/v3/objects/{t}/{id}` | the push edit's resolved props | the target from the run's files | `pushPartPlan` (holds, `validatePush`, `targetProblem` `:763-766`); `verifyTarget` and required fields before the first write (`:876-903`); door with `forcedRecordGateUntick` and `workflowValue` |
| H7 | `e2ePush` `:926` | POST `/crm/v3/objects/{t}/batch/update` | LV-29 batch only (E5-BACKUP-WD, held) | verified | door (no `workflowValue` passed: stricter) |
| H8 | `setDecoys` `:368`, from `createSet` `:591` | PATCH | decoy properties | just created | **opt-in `--decoys` only (off by default)**; pre-flight through the door (`:418-423`) |

Read paths: GET, plus `POST .../search`, which is treated as a read (`:81`). `hubspot-429-burst.mjs` makes GET `/account-info/v3/details` only, at most 400 calls, after the same portal check (`:23-29`). No script writes `/automation`, lists, properties or settings.

### CentralReach (production; no sandbox)

`create-test-records.mjs` makes **no** CentralReach call (there is no CR URL in it; `crCalls` is never incremented).

`check-cr-record.mjs` has one network door, `guardedFetch` (`:72-83`): GET anywhere, plus POST to `CR_TOKEN_URL` only.

| # | Site | Method, endpoint | Guard |
|---|---|---|---|
| C1 | `:92` | POST token URL | door |
| C2 | `:404`, `:515`, `:533` | GET `/contacts/{kind}/byExternalSystemId?ExternalSystemId=` | GET only |
| C3 | `:375`, `:413`, `:520` | GET `/contacts/{kind}/{id}` | GET only. **The body is read before the lookup-hit and marker check (`:419-427`); nothing is printed unless both pass** |
| C4 | `:383`, `:399` | GET `/contacts/{id}/labels?_t=` (no-cache) | GET only |
| C5 | `:434-435` | GET `/contacts/{id}/metadata`, `/contacts/client/{id}/metadata` | GET only |

`test-cr-label-read-lag.mjs` has one door, `checkAllowed` (`:277-292`), with a cap of 30 calls (`:82`) and 30 minutes.

| # | Site | Method, endpoint | Guard |
|---|---|---|---|
| L1 | `:348` | POST token | door |
| L2 | `:382` | GET `/contacts/employee/{id}` | Test-record check: `contactId` and "Azure Test" in the last name |
| L3 | `:394`, `:415` | GET catalog; GET labels (plain, no-cache, `?_t`) | door |
| **L4** | **`:604`** | **POST `/contacts/{id}/labels`: the original list plus School 1052688 (Part 1)** | Body must equal the original list, or the original list plus the test label; never empty (`:286-288`). The contact must be on `ALLOWED_CONTACTS` (5338681) **or** be the `--cr-id` employee after the marker check (`:285`) |
| **L5** | **`:545`** | **POST `/contacts/{id}/labels`: restore of the original list** | as L4 |

## 2. Rule by rule

| Rule | Verdict | Evidence |
|---|---|---|
| 1. HubSpot writes go to sandbox 52311591 only | **PASS** | `hs()` refuses every call before `confirmSandbox()` (`create-test-records.mjs:105`). That check needs portalId 52311591 **and** accountType SANDBOX, and refuses 50317927 by name (`:131-139`). There is one token, `HUBSPOT_PRIVATE_APP_TOKEN`, loaded lazily and never printed (`:75-80`, `:118`). A production token fails the check before any write. The burst script does the same check and is GET only (`hubspot-429-burst.mjs:26-29`). |
| 2. CentralReach: no script write except plan-named ones on this run's records; 5338681 and 5384589 refused | **FAIL** | `check-cr-record.mjs` is GET-only by construction (PASS). The label-lag script fails twice. **(a)** `--restore --run` without `--cr-id` defaults to 5338681, which is on `ALLOWED_CONTACTS`, so the L5 label POST can go to 5338681 (`test-cr-label-read-lag.mjs:64-65`, `:141`, `:148`, `:285`, `:770-779`). **(b)** `--cr-id` accepts any CR employee whose last name holds "Azure Test" (`:143-147`, `:381-391`), not only a record created by this run. Should-fix: `check-cr-record.mjs` reads the contact body before confirming (C3); its `--round 1/2/4` and `--cr-id` modes can read pre-today records (reads only, nothing printed unless confirmed). |
| 3. Only this run's records written; an earlier-day run file stops; no search-then-write | **FAIL (partial)** | Targets come only from this run's files (`resolveTarget` `:182-194`; `allowedPushIds` `:195-209` requires `set` to match). `verifyTarget` re-checks the marker, the run start and the gate before every write. No write follows a search: `searchEq` is used only to STOP on existing names. **But only `--e2e-sets` stops on an earlier-day `e2e-run.json` (`:501-505`).** `--e2e-handmade` (an E2 create; run sheet R4-3 says "every E2 record is created on the smoke's New York day") only checks that a run file exists (`:689`). `--e2e-push` and `--grad-permit-link` never check the day. With an earlier run's files on disk, these modes would write that run's records. |
| 4. No gate property, no workflow-owned value, no workflow switched or edited | **FAIL (full run) / PASS (smoke)** | Gate boxes are refused at the door (`e2e-plan.mjs:561`) and are in no planned payload (test `:80-84`). `sandbox_test_field` re-tick is always refused; the only untick is E6-U45U (`:566-570`). No script writes `/automation` or lists. **But `workflowValue` lets workflow-owned and Contact-fed properties through for the whole edit (`e2e-plan.mjs:576-580`; `create-test-records.mjs:102`).** The plan uses it to write: <br>• BCBA `email`: E11-FORCED-LV18 `:1240`, E12-RESTORE `:1263`, E13-BLANK-b `:1324`; <br>• BT/RBT `email`: `:1243`, `:1266`, `:1325`; <br>• `active_cases_count`: E13-BLANK-e `:1343`. <br>These break rule 4 as stated, and the build's own assumption 2 / SF3 says Zeke has not confirmed them. `case_status` writes depend on G0-15 = false (no workflow owns it), so they are consistent with the rule. Also not checked: whether a workflow owns `dealstage` / `hs_pipeline_stage` (G0-15 reads `case_status` only), and the integration-owned `integration_last_write` (LV-37 `:1006`). |
| 5. Contact first; no employee created with `workday_id`; employee create = waiting under the HubSpot ID; Case = success | **PASS** | Set order: Guardian, BCBA Contact, BCBA, BCBA 2, BT1 Contact, BT1, BT2 Contact, BT2, Case (`create-test-records.mjs:404`, `:579-588`). Each employee is associated to its Contact right after its create. Hand-made records: Contact first (`:722-733`). `workday_id` at create is refused (`e2e-plan.mjs:628`); there is none in any create value (test `:403-404`). LV-29a/b, U-26 and U-32 are held and skipped (`:696`). Expected outcomes: `CREATE_STATUS` and `createOutcomeProblems` (`e2e-plan.mjs:167-181`), judged in `--e2e-status` (`:1088-1092` area). Note: hand-made Cases have no Guardian except G-5. None of them is expected to reach a CR create (error, skip or no-gate rows). |
| 6. Required fields before every create and update push; a blank Contact-fed field stops before Entered = Yes | **PASS** | Creates: `setPlan` (`:441-445`) and `handmadePlan` (`:668-670`). Pushes: every non-association member is read and checked before the first write. Any FAIL refuses the whole part (`:876-903`). `entryRequirementProblems` requires a valid employee `email`, naming the workflow (`e2e-plan.mjs:632-647`). Should-fix: a Contact edit does not check the Case or employee it feeds (`:853`). |
| 7. No SSN; no real person's name, address, phone or email | **SSN PASS / test data FAIL** | **SSN:** shapes and `ssn` / `social` names are refused at the door (`e2e-plan.mjs:551-565`). CR output prints the SSN shape only (`check-cr-record.mjs:142-151`). The label-lag script never inspects `ssn`. **Test data:** <br>• real person's name "Zeke Swanson" on Cases, BCBAs and Contacts, and "Don Swanson" (`e2e-plan.mjs:328-366`, `:448`); <br>• **routable** mailbox `zeke+…@optidge.com` (`:278`, `:330`, `:341`, `:367`, `:467-468`, `:754`); <br>• phones `NNN-555-NNNN` outside the reserved fictional range 555-0100 to 0199: NY-W 212-555-1001 to 1025, CO-W 303-555-08xx, NJ 973-555-06xx and 03xx, and the GATE example 303-555-0831 (`:219-232`, `:117`). <br>All of this goes to **CentralReach production** client and employee records. Addresses ("1001 Azure Test St") are fictitious (OK). |
| 8. Dry run by default; dry run writes nothing; no secrets printed | **PASS** | `write = --write && !readOnly && !--offline` (`:1285`). `hs()` refuses every non-read without it (`:108`). Read helpers write only local files: the round file read-back, `e2e-hubspot-state.json`, KQL in the OS temp folder. Nothing in the dry run goes to the network. Tokens and settings are never printed. HubSpot error bodies are cut to 200 characters with emails masked (`:127`). CR errors give path templates only. M5: the coordinator email is SHA-256 only (`:380-385`); CR 138851 / 140495 lines are hashed (`check-cr-record.mjs:289-291`, `:328`); `--e2e-status` history masks every `*email*`. |
| 9. NY-W smoke | **PASS** (once the GATE is filled) | `--e2e-sets --only NYW` creates the 9 NY-W records only (`parseOnly` `:449-454`). `--e2e-readback` is read-only (`:1281-1285`). `E3-ENTER-W` part 1 = NYW bt1, bt2, bcba, deal Entered, then the manual STOP (`e2e-plan.mjs:941-948`). Part 2 holds only COW and NJW edits, so it cannot touch NY-W. An Entered edit logged for the push is never rewritten (`editsToWrite` `:1443-1451`; test `:428-432`). `e2e-check.sh E3-NYW` is read-only. Should-fix: (a) a FAIL from `waitForCreatesTick` does not stop the next Entered write in the part (`:957`, `:962-974`); (b) the push log is written after the PATCH (`:951-954`), so a PATCH whose answer is lost is not logged. |
| 10. Null gates and held rows refuse `--write` | **PASS** | `pushPartPlan` adds `pushHolds` over **every part** of the push, whatever `--part` / `--only` (`:771`). Any problem returns before `confirmSandbox` (`:867-870`). The gates and holds that refuse: <br>• G0-6, on set Entered edits (`e2e-plan.mjs:1404`); <br>• G0-12: `setPlan` `:431-432` and `$payorU1` `:1405-1407`; <br>• G0-15: `setPlan` `:434-435`, `$caseStatus` `:1401`, `$stage` null `:1398`, including `optional`; <br>• G0-18 `$g018` `:1400`; GS-1(b) `$open` `:1399`; <br>• `hold:` on E7-RELABEL, LV-19, LV-25, E4-WD-ESID (N2), E12-UNLINK part 7; <br>• HANDMADE holds on LV-29a/b, U-26, U-32 (`:1395`). <br>Hand-made held keys are never created (`:696`). `--offline` only prints. No flag skips a hold. E11-ERR-A is also refused by `validatePush` (U-28 and U-29 on one record; R4-9 owed), which fails closed. |
| 11. Rate and volume caps | **PASS** | Burst: one shot, at most 400 GETs, no loop (`hubspot-429-burst.mjs:18`, `:31`). Label-lag: 30 calls, 30 min plus 8 min restore, no retry loop. `waitForCreatesTick`: at most 12 GETs per Entered. `searchAll` and flow paging: at most 2000 results. `hs()`: at least 120 ms between calls, no retry. `check-cr-record`: no retry. |
| 12. Offline tests cover rules 3, 4, 5, 6, 10 | **PARTIAL** (33 of 33 pass) | **Rules 5, 6 and 10:** asserted with negative cases (`:51-69`, `:165-200`, `:462-489`, `:146-163`, `:629-639`). **Rule 4:** gate box, re-tick, the workflow-owned list and the narrow Case-create allowance are asserted (`:80-129`, `:548-579`), but the `workflowValue` blanket allowance is not limited by any test. **Rule 3:** target refusals are asserted (`:445-460`). The same-day rule is checked only as **source text** (`:543`); there is no test that push or hand-made modes refuse an earlier-day file (they do not). Several tests match source text, not behaviour (`:59-62`, `:337-343`, `:573-578`, `:593`, `:641-646`). No behavioural test that `hs()` refuses a gate box after the portal is confirmed. |

## 3. Worst-case CentralReach calls

**Script side (counted from `CHECKS`):** 1 token per check, 4 GETs per set record, 1 more per Case (client-metadata fallback), 2 per hand-made record.

- **NY-W smoke:** `e2e-check.sh E3-NYW` makes 18 calls (1 + 4×4 + 1). SU-9 (E1.2) makes 9. **27 calls, all GET plus token; 0 CR writes by the scripts.** Running the check again adds 18.
- **Full run:** one pass of all 40 checks makes about **938 calls**. Add SU-9 (9), the fresh label read (3) and label-lag (at most 30, plus 5 for a restore), for about **985**, or about **1,950** if every check runs twice. **The only CR writes by the scripts are the label-lag POSTs:** 2 per Part 1 (add, restore), 1 per Part 2 (restore), plus `--restore` runs.

**Integration side (caused by the pushes, not by the scripts; an estimate not traced through `src`):** CR requests retry up to 3 times in-process (`src/lib/centralReachClient.mjs:114`, `:349`). The smoke's 4 creates come to about 30-40 requests normally, about 120 at worst before any Service Bus redelivery. Run-sheet stop rule 18 (more than twice the estimate) is the operational cap.

## 4. Must-fix (blocking `--write`)

| ID | Problem | Where | Blocks |
|---|---|---|---|
| **M1** | The test data uses a real person's name and a routable mailbox (`zeke+…@optidge.com`), and 555 numbers outside 0100-0199. All of it lands in CentralReach **production**. Either Zeke accepts this in writing, or the data changes (for example `…@example.com`, `555-01NN`) | `e2e-plan.mjs:219-232`, `:278`, `:328-368`, `:448`, `:467-468`, `:754`, `:117` | smoke and full run |
| **M2** | `test-cr-label-read-lag.mjs --restore --run` without `--cr-id` POSTs labels to 5338681. Remove 5338681 from `ALLOWED_CONTACTS` / `DEFAULT_CONTACT`, or refuse `--restore` without `--cr-id` | `test-cr-label-read-lag.mjs:64-65`, `:141`, `:148`, `:285`, `:770-779` | full run (E3.5) |
| **M3** | Label-lag `--cr-id` takes any CR employee whose last name holds "Azure Test", not one created by this run. Bind it to this run: the ESID lookup of a HubSpot ID in this run's set file (the NY-W BT/RBT 1) must return that CR ID | `test-cr-label-read-lag.mjs:143-147`, `:381-391`, `:285` | full run (E3.5) |
| **M4** | Same-day rule enforced only in `--e2e-sets`. `--e2e-handmade` (E2 creates, R4-3) must stop on an earlier-day `e2e-run.json`. `--e2e-push` and `--grad-permit-link` must stop too, unless the orchestrator's day-2 continuation is recorded explicitly (E8 / E9 span days). | `create-test-records.mjs:689`, `:858-903`, `:1249-1258` | full run |
| **M5** | Forced writes of workflow-owned and Contact-fed values (BCBA / BT email, `active_cases_count`) break rule 4 as stated, and Zeke has not confirmed them (SF3). Hold those edits until he rules. Narrow `workflowValue` to the one property it names | `e2e-plan.mjs:1240`, `:1243`, `:1263`, `:1266`, `:1324-1325`, `:1343`, `:576-580`; `create-test-records.mjs:102` | full run (E11.3, E12.1, E13.1) |

## 5. Should-fix

- **S1.** A FAIL in `waitForCreatesTick` (creates box not ticked by the workflow) should stop the remaining Entered edits of the part (`create-test-records.mjs:957`, `:962-974`).
- **S2.** Log an intent entry before each PATCH, so a PATCH that succeeded but whose answer was lost cannot be re-sent on re-run (`:951-954`).
- **S3.** Enforce SU-9 before any `workday_id` write. Refuse unless today's `--e2e-workday-check` PASS is recorded. This is the only path by which a push could lead the integration to a non-run CR employee: E4-WD, E11-ERR-A, E11-RESTORE-B, E12-LINKED, E12-UNLINK.
- **S4.** In `check-cr-record.mjs`, decide lookup-hit before the contact GET (`:413` before `:419`). Refuse legacy rounds 1/2/4. Refuse a `--cr-id` that the lookup does not return.
- **S5.** The SSN regex misses space- or dot-separated and embedded forms (`e2e-plan.mjs:551`, `:563`).
- **S6.** A Contact edit (for example E13-BLANK-b on the Guardian) should check the required fields of the record it feeds (`create-test-records.mjs:853`).
- **S7.** Confirm that no workflow owns `dealstage` / `hs_pipeline_stage`. Confirm that `integration_last_write` (LV-37), `employee_id`, `client_id_number` and the link properties (E12-UNLINK, E15-P2) are spec-approved script writes.
- **S8.** Owed plan items, all fail-closed today: R4-9 (move U-28 out of E11-ERR-A); R4-5 G0-8b is not checked by the preflight.
- **S9.** Replace the source-text tests with behavioural ones, and add tests for M2-M5 and S1.
- **S10.** Freeze the files (commit, or at least hash) before the next review. They changed during this one.

## 6. Verdicts

- **(a) NY-W smoke only** (`--e2e-sets --only NYW`, `--e2e-readback --only NYW`, `--e2e-push E3-ENTER-W --part 1`, `e2e-check.sh E3-NYW`): **NOT SAFE TO --write as of this snapshot. The only blocker is M1 (Zeke's written acceptance of the test identity, or a data change).** The code on this path otherwise passes every rule: portal proof, file-bound and verified targets, holds, required fields, no CR writes, no double Entered. The script itself refuses `--write` until G0-6 (deal, bt), G0-12 (NYW create) and G0-15 are filled in `GATE`, and the offline tests are then re-run. After M1 is settled and the GATE is filled, the smoke is **SAFE TO --write**, provided none of the hashed files has changed.
- **(b) Full run:** **NOT SAFE TO --write.** Must-fix M1-M5 first, then re-review the changed files.
