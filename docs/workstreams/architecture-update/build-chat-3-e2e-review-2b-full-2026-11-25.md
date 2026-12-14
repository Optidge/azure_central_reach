# E2E scripts, review 2b (full scope except the NYW first create)

Reviewed `snap/pE2` (15:30). The live `e2e-plan.mjs` and `check-cr-record.mjs` changed after it (ESID_SWAP, E4-WD-ESID, NEVER_TOUCH_CR_IDS, E5-BACKUP-WD, E11-ERR-A-U32). Those changes are not reviewed here. Offline test in `rev-E2b`: 17/17 pass. Before running it, I checked the code: `--offline` returns before `confirmSandbox`/`loadToken`, and the test stubs `fetch` and asserts 0 calls. There was no settings file in the copy.

## Verdicts
1. **Read-only and dry-run modes are safe.** This covers preflight, status, census, every `check-cr-record` mode, the KQL, `su1-hash` (`az rest --method get`), `e2e-check.sh` (`az ... query`) and the burst script. The burst sends up to 400 sandbox `account-info` GETs after a portal check and writes nothing.
2. **`--write` for COW, NJW, NJB and the hand-made records is safe once the GATE values are filled.** They are held today by G0-12 / G0-15. No round-3/6/8/10, `e2e-run.json` or `handmade-e2e.json` file exists now; keep it that way (see F2).
3. **`--write` for pushes: no non-test HubSpot record can be written** (one door, allow-list, GET before PATCH). **Do not run E12-UNLINK part 7** (F1). Fix F3 and F5 before E4-WD, E11 and E12. **Do not run `test-cr-label-read-lag.mjs`: label testing is paused.** Nothing runs it automatically, and it needs `--run`.

## Safety answers (confirmed)
- **a. Writes.** Every write goes through `hs()` (`create-test-records.mjs:88-117`). It needs `--write` and an allow-list path: create, PATCH, batch update, association PUT/DELETE. Each ID must be created by this run or pass `verifyTarget` (`:195-213`): "Azure Test" marker, created after the run start, record gate as expected. Rule 5 targets come from the E2E set files and the hand-made file only (`:182-190`, `:659`).
  - Exceptions to the GET-before-PATCH rule: IDs just created; decoy PATCHes on new records (`:322-339`; not in the spec); the association target X02-5-G2 (`:815-818`).
  - The only DELETE is on Case associations (`:271`). Nothing is archived.
- **b. Record gate and boxes.** `sandbox_test_field` is set to true only at create. The one untick is E6-U45U on LV-32a (`e2e-plan.mjs:920`). The door refuses any re-tick (`:496-500`). Gate boxes are never written (`:491`). No `/automation` write is possible. Workflow-owned writes are only the spec-listed ones; the test pins the list (`e2e-plan.test.mjs:121-125`).
- **c. `workday_id`.** It is in no create (`e2e-plan.mjs:544`). E4-WD writes 7741953, 6029417, 3916582, 5729364. All values are 7 digits and in SU-9, except 651237, which is deliberately bad. Nothing ties a push to the SU-9 result (F3).
- **d. CentralReach.** `check-cr-record` sends GET only, plus a POST for the token.
  - Label-lag `--cr-id` POSTs only after a GET shows a matching contactId, "Azure Test" in the last name and type employee (`test-cr-label-read-lag.mjs:276-283`, `:376-386`). It restores the first-read list and refuses an empty list or one holding a test label.
- **e. Privacy.** 138851 / 140495 are hashed (`check-cr-record.mjs:288-332`), and emails are masked. The SSN refusal is intact, with `hubspot_owner_id` exempt by name only. One gap: an SSN digest is saved (F9).
- **g. Holds.** Holds apply to the whole push. `--only` and `--part` cannot bypass them (`create-test-records.mjs:655`, `:748`).
  - Held now: E4-U1W, E5-BACKUP, E7-RULES-c, E7-STAGE, E7-RELABEL, E11-ERR-A (also refused by validation), E11-RESTORE-A, E11-FORCED-LV18/19/25.

## Findings
| ID | Sev | Evidence | Fix |
|---|---|---|---|
| F1 | must-fix | E12-UNLINK part 3 leaves the COW BCBA unlinked (Entered Yes, creates box ticked) until E15-P2. Part 7 then sets 5284617 after Zeke clears the ESID. Both lookups come back empty, so the run **creates a new CentralReach production employee** (`e2e-plan.mjs:1175`, `:1184`; matrix LV-12 b expects a linked record) | Hold part 7, or re-link (type `employee_id`) first |
| F2 | should | `runStart` reuses any old `e2e-run.json` (`:143-150`). A stale `handmade-e2e.json` would also feed the allow-list. "Fresh" means after startedAt, not today | Refuse when either file exists at `--e2e-sets --write`; require the New York create date to be today |
| F3 | should | `--e2e-workday-check` only prints (`check-cr-record.mjs:522-529`). No push refuses a value found in use. Typed CR IDs are not restricted; mutations M3a (literal `client_id_number`) and M8 (Workday value outside SU-9) survived the test. Linked updates with a blank Workday ID are sent to whatever record `employee_id` names (`src/lib/syncDecisions.mjs:55`) | Save the SU-9 result and gate `workday_id` writes on it. Test: Workday values must be in SU-9; CR-ID writes only `""`, `$before` or `$readFrom` |
| F4 | should | E11-ERR-A is always refused (COW BCBA U-29 + U-28, `:1065`, `:1068`). The test asserts the refusal (`test:149`). E11-RESTORE-A is held | Spec ruling; move U-28 |
| F5 | should | Expectations still assume Workday ESIDs that pE2 never creates. U-24 and U-30 will be waiting with the update sent, not error. LV-11, LV-10 b and U-37 are affected. E6-LV26 still says "ESID 8146275" and "success" (`:936`, `:1343`, `:105`) | Live ESID_SWAP is a partial fix; re-review |
| F6 | should | E3-ENTER-HM part 2 (the stop-rule-2 clears) is refused for X01-4 to X01-4d, X02-1, X04-3b, X03-1a and X03-1b. `hmClear` lacks each record's own gap (`:798`) | Merge HANDMADE `expectsMissing` into `hmClear` |
| F7 | should | LV-45R copies the NJW BT/RBT 2 after E3, but U1 and E11 change it later. E15-P2 then writes the pre-U1 values onto that CentralReach test employee (`:623`, `:1225`) | Create LV-45R just before E15-P2 |
| F8 | note | `workflowValue` passes the whole edit, not named properties (`create-test-records.mjs:100`). The U1 deal edit always carries it (`:825`) | Allow-list property names |
| F9 | should | `--unmapped save` stores and compares a 16-hex unsalted SHA-256 of `contact.ssn` (`check-cr-record.mjs:151-157`) | Exclude the `ssn` key |
| F10 | note | The BT/RBT email now comes from the Contact. Entered is refused when it is blank, but no preflight checks for that workflow | Add a G0 line |
| F11 | note | No run-order guard; LV-35 (`SYNC_UPDATE_GATE_PROPERTY` none) also opens older sandbox test records | Order check; Zeke's window |

The other mutations were caught: gate box, Workday ID at create, foreign hand-made target, forced re-tick, second untick, missing required field, Contact-fed field, `staffing_status`, legacy round.

## First review
M1 fixed. M2 fixed. M3 fixed (F2 caveat). M4 fixed. M5 fixed. S1 fixed (exceptions above). S2 fixed. S3 fixed; G0-13 is still found by name.

## Assumptions (not verified in code)
- Create-path `found_by_workday` ends waiting with no write (matrix / REQUIRED-FIELDS).
- HubSpot refuses a stage from another pipeline.
- The builder's choices are supported by the spec or Zeke:
  - `hs_pipeline_stage`: checked before any write.
  - Pre-filled stages: src constants, 10.8, matrix X01-1.
  - E4-WD additions: Zeke's ruling.
  - E7 / E13 split: spec 10.5 / 10.6.
  - NJ-12 and U-05 left out: 10.5 is a closed list.
  - Check order: spec 5.2.
