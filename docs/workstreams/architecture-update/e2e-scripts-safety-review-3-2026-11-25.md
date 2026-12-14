# E2E scripts safety review 3 (2026-11-25)

Independent read-only review of the code the next four commands run, after the "third build" and the "record first"
change. I judged from the code, not from the builder reports. No network call, no HubSpot / CentralReach / Azure call,
no git write. The pre-change copies in the scratchpad were diffed against the current files.

## Verdicts

| # | Command | Verdict |
|---|---|---|
| 1 | `--e2e-sets --only NYW --write`, then `--only COW,NJW,NJB --write` | **SAFE WITH CONDITION**: run before midnight New York time |
| 2 | `--e2e-readback --only <sets>` | **SAFE TO RUN** |
| 3 | `--e2e-push E3-ENTER-W --part 1 / --part 2 --write` | **SAFE WITH CONDITION**: the operator must enforce C10 and BL6 (see finding F1) |
| 4 | `bash scripts/sandbox/e2e-check.sh E3-NYW` / `E3-W` | **SAFE TO RUN** (read-only) |

## Findings

**F1 (should fix, or enforce by hand): C10 and BL6 do not block Entered in code.** `readBackSet` prints `STOP before E3`
for a Case whose `coordinator_export_status` is not ready, or a credential list that does not match
(`create-test-records.mjs:662-689`). Nothing in `e2ePush` reads that status or the saved `report`:
`REQUIRED_READ.deal` (`:913`) does not include `coordinator_export_status`, and `entryRequirementProblems` for a Case
checks only the gate, `test_record`, the names, the date of birth and the stage (`e2e-plan.mjs:696-702`). So a Case
with a blank coordinator would get Entered = Yes if the operator runs part 1 or part 2 anyway. The older version did
the same, so this is not new.
- Condition: run each E3-ENTER-W part only after the read-back for that set shows C10 PASS and every BL6 PASS.
- Smallest fix: in the `e2ePush` pre-write loop, for an `entry` edit on a set record, `line("FAIL")` unless
  `readJson(round file).report.deal.coordinator.status === "ready"` and `credentialOptions` equals `P.CREDENTIAL_PLAN(set)`.
  Then `run.fail` refuses the part at `:1032`.

**F2 (condition): the time-of-day limit.** `e2e-run.json` started at 2026-11-25T22:13:34Z. Writes are refused after
midnight New York time by `sameDayStop` (`:503`, `:979`) and by `hs()` itself (`:122`). The G0-5 check
(`:510`, `:338-353`) assumes that the workflow's rolling "today" is New York's day. It does not read the zone of the
filter, so I could not confirm that. `e2ePush` does not re-check G0-5 before it writes. Its only protection is the
stop after the first Entered write if the creates box is not ticked (`:1103-1108`, `:1125-1141`). In that case, one
record holds Entered = Yes with no CentralReach create.

## Answers

- **Production 50317927:** cannot be written or read. Every call is refused until `confirmSandbox` has checked portal
  52311591 and `SANDBOX` (`create-test-records.mjs:110`, `:139-147`).
- **Records from older rounds:** NYW = 13 and COW = 11 (`e2e-plan.mjs:165-166`). Only `round-1/2/4/8/10.json` exist on disk,
  so there is no `round-6.json` or `round-3.json`. NJW 6 and NJB 3 are fresh. If one of those files existed, the run
  would stop before any write (`:517-518`). A record found by name or by email also stops the run (`:519-531`).
  Push targets come only from `round-<current>.json` files with a matching `set` (`:202-224`, `:799-802`). The fresh,
  marker and gate checks run on every target (`:231-252`). Round 10 and round 8 can never be a target (tested,
  test 48).
- **Fields the create can never set:**
  - Gate boxes and SSN-shaped values are refused by the write door, by the pre-flight and inside `hs()`
    (`e2e-plan.mjs:606-621`; `create-test-records.mjs:119`, `:575-578`).
  - `workday_id` stops the plan (`e2e-plan.mjs:692`, `create-test-records.mjs:472-474`, `:504`).
  - Entered is not in any create value (`e2e-plan.mjs:368-505`, `:305-320`). There is no explicit guard and no test
    for it.
- **E3-ENTER-W:**
  - Part 1 enters NYW BT/RBT 1, BT/RBT 2, BCBA and the Case, and nothing else.
  - Part 2 enters the same four records for COW, then for NJW.
  - BCBA 2 and NJB are never entered (`e2e-plan.mjs:1031-1038`).
  - A creates box that is not ticked, or no integration run, stops the rest of the part (`:955-968`, `:1103-1112`).
- **Read-back:**
  - A missing workflow-made Contact does not block (it is a FAIL line only, `:628-640`).
  - A blank record email blocks Entered (`e2e-plan.mjs:706-708`, read at `:914-915`, refused at `:1010-1011`, `:1032`).
  - C10 and BL6 do not block: see F1.
- **CentralReach:** `create-test-records.mjs` calls only api.hubapi.com (`:128`). `check-cr-record.mjs` allows only GET,
  plus the POST for its token (`:73-84`). No path reads records 5338681 or 5384589. The script lookups use the External
  System ID, which is the fresh HubSpot IDs. The CentralReach creates are made by Azure after Entered, as designed.
- **Tests:** `node --test scripts/sandbox/e2e-plan.test.mjs`: 48 tests, 48 pass, 0 fail.
  - Behaviour that is tested: no employee Contact in the create values; an email on each record; a blank email refused
    before Entered; the old round files ignored, using temporary files; the E3-ENTER-W parts; the stop after Entered.
  - Not tested: `workflowContactCheck` and `readBackSet`, and the e2e-sets STOP when a round file already exists. Both
    need network calls. One check of `createSet` only matches source text.
