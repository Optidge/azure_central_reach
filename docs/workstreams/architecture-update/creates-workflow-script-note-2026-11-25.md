# Creates workflow in the sandbox: script note (2026-11-25)

Written 2026-11-25 for question 20 (P-5 / TRG-084). Zeke, 2026-11-25: "Question 20 yes create this in the sandbox with a script please". The script has not been run against HubSpot. Only `node --check` and the offline dry run were run. No git change, no record write, nothing under `src/` changed.

Script: `scripts/sandbox/create-creates-workflow.mjs`.

## 1. Summary

- Three workflows, one per object (Case = Deal `0-3`, BCBA `2-72890322`, BT/RBT `2-72890325`). Each is created **OFF**.
- Each one ticks `centralreach_creates_only` = true on a record that meets all three conditions: it was created after the cutover date, Entered = Yes, and it has no CR ID. Re-enrolment is off.
- The script never turns a workflow on, and it refuses any portal other than 52311591.
- Three modes: a dry run (the default, offline), `--preflight` (read-only), and `--write`. Zeke runs `--preflight` first and pastes the output. Then he runs `--write` and pastes that output too.

## 2. Specification and sources

| Part | Value | Source |
|---|---|---|
| What it does | "creates" workflow ticks `centralreach_creates_only` only on records created after the cutover date with Entered = Yes and no CR ID | `BUILD-PACKAGE-DRAFT-2026-11-23.md:815`, `:820`, `:822`; decided 2026-11-24 ("Yes, all 7", `:819`); question 20 closed the same way (`:943`) |
| One per object | Case, BCBA, BT/RBT ("one per object"; "same shape three times") | `BUILD-PACKAGE-DRAFT-2026-11-23.md:807`, `:815`, `:822` |
| Not the Contact | "The Contact needs neither property" | `BUILD-PACKAGE-DRAFT-2026-11-23.md:825` |
| Trigger style | Fires when Entered becomes Yes; "created after the cutover date" is a filter, so a record whose Entered turns Yes later is still picked up. Built as filter (list-based) enrolment | `BUILD-PACKAGE-DRAFT-2026-11-23.md:115`, `:950` |
| Create date | The HubSpot create date of the Case, BCBA or BT/RBT; the date is set at cutover | `BUILD-PACKAGE-DRAFT-2026-11-23.md:1052` (assumption 47) |
| Entered = Yes | Case `enter_in_central_reach` multi-checkbox **contains** Yes; BCBA / BT/RBT `entered_in_centralreach` = Yes exactly (not "Yes - Generic", not "No- Made Inactive") | `src/constants/hubspot.mjs:34-38`; `src/lib/syncEligibility.mjs:18-27`; `guide-extract-2026-11-24.md:354`, `:402`, `:429`, `:814-818` |
| No CR ID | Case `client_id_number` unknown; BCBA / BT/RBT `employee_id` unknown | `BUILD-PACKAGE-DRAFT-2026-11-23.md:815`; `guide-extract-2026-11-24.md:354`, `:402`, `:429` |
| Gate property and value | `centralreach_creates_only`, single checkbox, set to `true` (the code reads `true` / `"true"`) | `src/lib/config.mjs:151-155`; `src/lib/syncEligibility.mjs:29-31`, `:59-62`; `BUILD-PACKAGE-DRAFT-2026-11-23.md:794` |
| Re-enrolment | Off (the spec names none; the promote workflow pattern is off) | `PROMOTE-WORKFLOW-PROMPT-2026-11-24.md` section 2 |
| Built OFF, Zeke switches | Sandbox workflow switches are "Zeke at step" | `sandbox-rounds/retest-run-sheet-2026-11-24.md:11` |
| Why now | P-5: build it in the sandbox (Ruling A: sandbox workflows go to production); let it tick the creates box for one S3c record; TRG-084 becomes COVERED | `open-items-tracker/review-2-sandbox-retest.md:302-309`, `:416`; `review-4-cutover-b.md:154`; `QUESTIONS-FOR-ZEKE-2026-11-25.md:60` |
| Names | `CR creates after cutover - Case`, `... - BCBA`, `... - BT/RBT` (follows "CR promote after create - ...") | `PROMOTE-WORKFLOW-PROMPT-2026-11-24.md` section 2 and point 7 |

What the script sends, per object (`--cutover-date D`):

```text
Object-based workflow (PLATFORM_FLOW), isEnabled false, LIST_BASED enrolment, shouldReEnroll false
  <create date> is after D 23:59:59.999 America/New_York      (Case: createdate; BCBA, BT/RBT: hs_createdate)
  AND Entered contains / is Yes                               (Case: CONTAINS_ALL [Yes]; BCBA, BT/RBT: IS_ANY_OF [Yes])
  AND CR ID is unknown                                        (client_id_number / employee_id)
Action 1 (0-5, edit record): centralreach_creates_only = "true" on the enrolled record
```

Payload shapes are taken from HubSpot's docs (fetched 2026-11-25 with the HubSpotDev tools):

- Workflows v4 guide: `POST /automation/v4/flows`, `type` `PLATFORM_FLOW` for deal and custom-object workflows, `isEnabled`. Listing uses `GET /automation/v4/flows` and `POST /automation/v4/flows/batch/read`.
- Action and enrolment reference: the "Set property" action is `0-5` with `property_name` and `value.staticValue`. List-based enrolment uses `listFilterBranch`, `shouldReEnroll`, `unEnrollObjectsNotMeetingCriteria` and `reEnrollmentTriggersFilterBranches`.
- List filters guide: the "Is After Date" example uses `TIME_POINT`, `IS_AFTER`, 23:59:59.999 and `EXCLUSIVE`. It is also the source for the enumeration operators `IS_ANY_OF` and `CONTAINS_ALL`, and for the known/unknown operators.

The API supports everything in the specification, including the date filter on a custom object. Nothing had to be approximated.

## 3. Commands (from the repo root, in Zeke's terminal)

```bash
# 1. Dry run: prints the three payloads. No credentials, no network.
node scripts/sandbox/create-creates-workflow.mjs --cutover-date 2026-11-25

# 2. Read-only preflight: portal, properties, names, promote workflow comparison. Paste the output.
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-creates-workflow.mjs --cutover-date 2026-11-25 --preflight

# 3. Create, OFF, then read back. Paste the output.
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-creates-workflow.mjs --cutover-date 2026-11-25 --write

# Optional: limit to some objects, e.g. after a partial run
node scripts/sandbox/create-creates-workflow.mjs --cutover-date 2026-11-25 --only bcba,bt [--preflight|--write]
```

The date is a placeholder (2026-11-25 is today). Pick it as described in section 5: the day before S1. If S1 may run today, use yesterday (2026-11-24) and run the widened census first, because today's date would exclude every S1 record and TRG-084 would fail silently (nothing enrolled). The date is fixed when the workflow is created. To change it later, edit the filter on the HubSpot screen.

## 4. What the script checks before it creates anything

1. `GET /account-info/v3/details`: the portal must be 52311591 and `accountType` must be `SANDBOX`. If the portal is 50317927, the script stops and says it is production. It also prints the portal time zone. If that zone is not America/New_York, it adds a note.
2. Every property the payload names is read with `GET /crm/v3/properties/{object}/{name}`:
   - the create date must be a datetime;
   - Entered must be an enumeration with an option whose value is `Yes`, and its field type must match the operator (Case: checkbox; BCBA / BT/RBT: select or radio);
   - the CR ID property must exist;
   - both gate properties must be single checkboxes.
3. `GET /automation/v4/flows` (paged): if a workflow with the same name exists, the script stops and creates nothing. If the list does not return a flow's name, the script fills it in with `batch/read`.
4. The three promote workflows (1935391552, 1935383679, 1935391616; `PROMOTE-WORKFLOW-PROMPT-2026-11-24.md:183-185`) are read. The script prints each one's enrolment and its supporting list's filters, then compares its "set `centralreach_updates_only`" action field shape with ours. If the shapes differ, the script stops and prints both. The promote workflows were built on the HubSpot screen, so their stored shape is the portal's own answer.

Guards: every request goes through an allow-list. Allowed are the GETs above, the read-only `batch/read` POST, and `POST /automation/v4/flows` (in `--write` only, and only with `isEnabled: false`). No PUT, PATCH or DELETE is ever sent. After creating, the script reads each workflow back and prints its id, name, objectTypeId, isEnabled, the enrolment filters, the action and the edit URL. If a workflow reads back as ON, the script prints a warning and exits 1 (it cannot switch it off, since it sends no PUT). The token, headers and settings are never printed.

## 5. One-time sandbox test (TRG-084)

**Creating the workflows OFF writes no record.** The rule is "No sandbox record write before the new build is deployed" (`NEW-CHAT-PROMPT-TESTING-2026-11-25.md:38`). The deployed code is still `655b385` and the webhooks are live. A workflow that is ON ticks records, and that is a record write. So `--write` can run now (Zeke said yes to question 20), but **turning the workflows on waits until after S0-D** (deploy and SU-1).

**Cutover date for the sandbox.** Use the day **before** S1 runs. Then:
- the records made in S1 (rounds 3, 5, 6, 7, 10 and the hand-made sets) are "created after";
- the older records (rounds 1, 2, 4 and anything before) are not.

If S1's date is not known when `--write` runs, use the day before S1. If S1 may run today, use yesterday, and run the widened census first. Do not use today's date: it excludes every S1 record, so nothing is enrolled and TRG-084 fails silently. Alternatively, wait to run `--write` until the date is known.

**Production.** When switching on after the end of the cutover date, choose "Yes, enrol existing records". The create-date filter is the bound: nothing created before the cutover can qualify. With "No", a record created in the gap that already has Entered = Yes is never enrolled, because it already meets the criteria and does not newly meet them. (The alternative is switching on before the end of the cutover date.) In the sandbox, "No" stays right (step 2 below).

**Steps (proposed; the run sheet is not edited by this note):**

1. **Before S3c (test-record approval). Required, not optional.** On one S3c record per object, untick `centralreach_creates_only` so the workflow has something to tick. The script ticked it at create. With the box already true, the workflow's set is a true-to-true no-op, property history may show no workflow source, and the TRG-084 proof below cannot be read. Proposed: the R3 Case, R3 BCBA and R3 BT/RBT 1. This is the "untick creates on R3" step that the run sheet dropped (`retest-run-sheet-2026-11-24.md:175`). P-5 asks for it back ("Let it tick the creates box for one S3c record instead of the script", `review-2-sandbox-retest.md:307`).
2. **S3c-0b item 4, Zeke at step (HubSpot sandbox).** With the promote workflows, also turn the three creates workflows **ON**, choosing **not** to enrol existing records. Note the time. Before switching on, the census must show no unplanned record that would qualify (see open question 4).
3. **S3c.** Entered = Yes is set on the R3 records. The creates workflow enrols each one and ticks creates. The poller creates each record in CentralReach, and the promote workflow then ticks updates. If the 5-minute poll reads a record after Entered = Yes but before the workflow tick, the run ends `skipped`, `record_gate`, `gate: create`. That is expected, not a stop; the next poll creates it.
4. **Negative leg, same window (test-record approval).** Repeat G-4 / G-8's "Entered = Yes" on R4 BT/RBT 2 and R2 BCBA 2 (`retest-run-sheet-2026-11-24.md:160`). Both are unlinked records created before the cutover date. Expected: neither is enrolled, creates stays blank, and the run ends `skipped`, `record_gate`, `gate: create`, with no CR call. Then clear Entered.
5. **S3e, Zeke at step.** Turn the three creates workflows **OFF** with the promote workflows.

**What proves it (read, no write):**
- On each R3 record, the property history of `centralreach_creates_only` shows the change to true with the creates workflow (its ID) as the source, after Entered = Yes and before the CR ID write.
- Each creates workflow's history shows exactly one enrolment per planned record and none for R4 BT/RBT 2 or R2 BCBA 2.
- The census after the window shows no NOT PLANNED creates holder.

There is no Case negative, because the S3b Case legs use the linked R1 Case. The date filter is the same on all three objects.

TRG-084 can be marked COVERED only after this has run and been read. Until then it stays BLOCKED in the ledger.

## 6. Assumptions

1. **Three workflows, not one.** A HubSpot workflow is based on one object type, and the spec says one per object.
2. **Filter (list-based) enrolment, no event trigger.** Package `:950` says "triggers on Entered = Yes, with created after the cutover date as a filter". List-based enrolment enrols a record when it first meets all three conditions, in any order.
3. **"After the cutover date" means after the end of that day**, America/New_York. This is HubSpot's "is after" meaning. United Care's states are NY, NJ and CO, but the portal's own zone is printed and not assumed. If the go-live day itself must count, pass the day before.
4. **Create date properties:** `createdate` on the Deal and `hs_createdate` on the custom objects. Preflight checks that both exist and are datetimes.
5. **Entered operators:** `CONTAINS_ALL ["Yes"]` on the Case multi-checkbox, meaning it contains Yes. `IS_ANY_OF ["Yes"]` on the employee single-select, meaning it is exactly Yes. Preflight stops if the field types differ.
6. **CR ID unknown:** `ALL_PROPERTY` / `IS_UNKNOWN` with `includeObjectsWithNoValueSet: true`. The current list filters guide gives `IS_UNKNOWN`; the older one gave `IS_NOT_KNOWN`. If HubSpot rejects it, the POST fails with HTTP 400 and the script stops (nothing created for that object or later ones). Then change the one constant and re-run with `--only`.
7. **Set property on the enrolled record:** `fields.property_name` and `fields.value.staticValue`, with no `association`. The docs' example includes an association, which is for associated records. The promote comparison in preflight confirms this shape or stops.
8. **No extra filters:** no `sandbox_test_field`, no excluded-stage filter, no `test_record` filter. The spec names none. The code still skips excluded stages and test records (`src/lib/syncEligibility.mjs:59-73`).
9. **The private app token has the `automation` scope.** If it does not, the first flows call fails with 403 and nothing is created. Zeke then adds the scope to the sandbox private app, or the workflows are built on the screen (section 7).
10. The promote workflow IDs are the builder's report (`PROMOTE-WORKFLOW-PROMPT-2026-11-24.md:183-185`), not read by the testing chat. Preflight reads them.

## 7. If the API refuses

If preflight or `--write` stops on something the API cannot express, nothing is approximated. Build the workflow on the HubSpot screen instead (sandbox 52311591, Automation > Workflows > From scratch > Deal-based / BCBA / BT/RBT):

1. Trigger: "When filter criteria is met", with three conditions joined by AND:
   - Create date is after D;
   - Entered contains Yes (Case) or is any of Yes (employees);
   - CR ID is unknown.
2. Re-enrolment off.
3. One action: "Edit record", setting `centralreach_creates_only` to Yes.
4. Name it as above, and leave it OFF.

## 8. Open questions (not settled by the record)

1. **Cutover date for the sandbox test.** Is it the day before S1, as recommended? Is the S1 date known before `--write`?
2. **Does the go-live day count** in production? "After the cutover date" could mean after its end (this script) or from its start. The production copy needs the production date anyway (Ruling A copies the sandbox workflow, and the date must then be edited).
3. **Bring back "untick creates on R3" before S3c?** That is step 1 in section 5, and it changes `create-test-records.mjs` output or adds a hand step. The testing chat decides the run sheet edit.
4. **Unplanned sandbox records.** While the workflow is ON, any sandbox record created after the date with Entered = Yes and no CR ID gets ticked, not only test records. Census section (2) checks only records with `sandbox_test_field` = true. Should the pre-switch-on census also list unflagged records created after the date with Entered = Yes and no CR ID? Recommended: yes.
5. **PW-FILTER (question 18)** is still open. The record wants the promote list date filter to use "the same date as the creates workflow" (`review-4-cutover-b.md:219`). That is not part of this script.
6. **Production sensitive-data scope.** In production, 8 Case properties are sensitive (PD3). This workflow names none of them, so no sensitive write scope should be needed. Confirm at the production build.

## 9. Dry run output (2026-11-25, `--cutover-date 2026-11-25`; network blocked by a stub to prove no call)

`node --check`: OK. Dry run: exit 0. Bad input: no date, `2026-02-30`, or `--only bcba,xx` each stop with exit 1. Summary lines (the full JSON follows each block in the real output):

```text
DRY RUN: no credentials loaded, no network call. Payloads for POST /automation/v4/flows:
Cutover: created after 2026-11-25 23:59:59.999 America/New_York.

--- CR creates after cutover - Case (objectTypeId 0-3) ---
Enrolment: LIST_BASED, shouldReEnroll false: createdate TIME_POINT IS_AFTER 2026-11-25 23:59 America/New_York EXCLUSIVE AND enter_in_central_reach ENUMERATION CONTAINS_ALL ["Yes"] AND client_id_number ALL_PROPERTY IS_UNKNOWN
Action: 1: 0-5 centralreach_creates_only = {"staticValue":"true"}
--- CR creates after cutover - BCBA (objectTypeId 2-72890322) ---
Enrolment: LIST_BASED, shouldReEnroll false: hs_createdate TIME_POINT IS_AFTER 2026-11-25 23:59 America/New_York EXCLUSIVE AND entered_in_centralreach ENUMERATION IS_ANY_OF ["Yes"] AND employee_id ALL_PROPERTY IS_UNKNOWN
Action: 1: 0-5 centralreach_creates_only = {"staticValue":"true"}
--- CR creates after cutover - BT/RBT (objectTypeId 2-72890325) ---
Enrolment: LIST_BASED, shouldReEnroll false: hs_createdate TIME_POINT IS_AFTER 2026-11-25 23:59 America/New_York EXCLUSIVE AND entered_in_centralreach ENUMERATION IS_ANY_OF ["Yes"] AND employee_id ALL_PROPERTY IS_UNKNOWN
Action: 1: 0-5 centralreach_creates_only = {"staticValue":"true"}

Nothing was sent. Run --preflight (read-only), then --write.
```
