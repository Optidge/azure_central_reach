# Review of the Case field-format check (2026-12-16)

Reviewer: independent, read-only. I made no HubSpot writes and ran no `--write`, and I did not read any workflow.

- **HubSpot:** sandbox 52311591 only (`/account-info` confirmed SANDBOX). GET requests and search only. The token was loaded from `local.settings.json`, the same way the scripts load it, and was never printed.
- **Code:** the current working tree (HEAD 03d313a plus uncommitted edits).

`D` = `docs/workstreams/architecture-update`. `EP` = `scripts/sandbox/e2e-plan.mjs`. `CTR` = `scripts/sandbox/create-test-records.mjs`. `SW` = `scripts/sandbox/stage-walk.mjs`.

## How I checked

- **My own enumeration (I did not reuse the checker's).** I imported `EP` and collected these 1,501 property writes (scratch script `/private/tmp/claude-501/s/518390316558/scratchpad/case-reviewer/enum.mjs`):
  - every Case (0-3) and Guardian Contact (0-1) value in `createValues()` for NYW, COW, NJW and NJB
  - `handmadeProps()` and `HANDMADE[*].guardian`
  - `PUSH_CREATED`
  - every push member in `flatEdits()` of every push in `RUN_ORDER`
- **Each literal value** was checked against a fresh download of:
  - `/crm/v3/properties/0-3` (1,298 properties) and `/crm/v3/properties/0-1` (569)
  - the default pipeline (32 stages)
  - the active owners (9)
  - the schemas `/crm/v3/schemas/0-3` and `/crm/v3/schemas/0-1`
- **Dynamic values** (`$firstOptionNot`, `$stage`, `$open`, `$before`, `$tag`, `$caseStatus`) were resolved by hand against the same definitions, `P.STAGES` and `P.GATE.open`.
- **Hidden options:** I checked whether HubSpot accepts them against stored values and their history.

## Verdict per checker claim

| Checker claim | Verdict | Evidence |
|---|---|---|
| **G2.** Contact 270731649111 holds the NYW Guardian RUN_TAG email, so W1 STOPs before any write | **CONFIRMED** | GET now returns **200**, not archived, created 2026-12-16T19:36:38Z. An email search finds 1 holder (this record). It is the only Contact created on 12/16, and no deal was created on 12/16. The other five planned Guardian emails (W1 COW and NJW, and the three U1 emails) have 0 holders. The first stopped Guardian 270840800258 returns 404. |
| G3. Guardian `phone` takes free text | CONFIRMED | `phone` is `phonenumber` with `hubspotDefined: true`. 270731649111 stores `(212) 555-1301` and the 11-25 COW Guardian stores `+1 303.555.1101`, both exactly as sent. I did not re-read the `x12` extension form. |
| **G5.** Case `referral_other` is a plain property, not a sync; CentralReach gets `Other` | **CONFIRMED** | Details in section G5 / R24 below. |
| R24. UNF-C (a Guardian `other___hear_about_us_` edit reaching Meta 126222) is UNSURE | CONFIRMED (UNSURE is the right label) | Same root cause as G5. Only a workflow copy could fill `referral_other`, and workflows are not read (Zeke's rule). The 11-25 evidence does not cover an edit after the Case exists: the Guardian text was set at 23:37:41Z, before the Case was created at 23:37:44Z. The run itself settles it. |
| **R30.** 53599323 is archived; a refusal aborts part 2 and leaves a PENDING INTENT that blocks parts 3 and 4 | **CONFIRMED**, with one correction to the risk | Details in section R30 below. |
| "The plan already treats a refusal as UNIT-ONLY" | CONFIRMED (in the plan module, not the run plan) | The rule is `EP:2088-2096` (FZ-1 = a, Zeke 12/11): "HubSpot refuses the write ... the leg is UNIT-ONLY ... never PASS". `ONE-DAY-RUN-PLAN` W19 (L192) does not repeat it. |
| R14. `$firstOptionNot("Other")` on the COW and NJW Guardian resolves to `Americare` (hidden), and HubSpot takes it | CONFIRMED | <ul><li>`resolveProps` (`CTR:1328-1331`) takes the first option in the full list, hidden options included, that is neither the excluded value nor the current one.</li><li>The Contact option list starts with `Americare` (hidden).</li><li>HubSpot takes hidden options through the API: deal 68741947917 has `phi_diagnosis` = `Yes- Down's Syndrome` (hidden), source INTEGRATION, written 2026-11-25T23:37:51Z. The definition was last changed 2026-11-13, before that write.</li><li>Changing the value to skip hidden options would change the test value, so it is Zeke's call. No change is needed.</li></ul> |
| R36. The G0-18 legs (CASE-045, CASE-050, CASE-112) are dropped by `GATE.g018`, and their E12-RESTORE legs only print a note | CONFIRMED | `EP:222` sets `caseGender`, `guardianEmail` and `caseHoursText` to false. The restore legs at `EP:2271-2275` carry `optionalBefore: true`. |
| H1 and H2. CO-30 (no DOB) and X02-1 (no `phi_last_name`) create fine in HubSpot | CONFIRMED | `/crm/v3/schemas/0-3` and `/crm/v3/schemas/0-1` both return `requiredProperties: []`, and no pipeline stage carries required properties. The Case and Contact have no equivalent of the custom-object requirement that broke BCBA X03-1a/1b. Every hand-made Case still sends `dealname`, `pipeline` and a valid `dealstage`. Name-only Guardians (G-5, WALK-C, SDI-*) are valid Contact creates. |
| "Push writes do **not** go through `settable()`" (R heading) and "the pre-flight does not cover push PATCH legs" | **PARTLY REFUTED** | Details in section "Push pre-flight" below. No verdict changes. |
| 86 OK rows | Spot-checked 30 or more; **no wrong OK** | See the next section. |

## Spot-check of OK rows (no wrong OK found)

My enumeration found **no literal Case or Guardian value with a bad option, bad stage, inactive owner, bad number, bad date, semicolon in a non-checkbox field, or write to a read-only or calculated property**. The one exception is WALK-C `ia_bcba_name` = blank. That property is calculated, but `settable()` drops blank values on a create, so it is never sent.

Rows re-verified against the definitions:

1. **C3, R10, R29: owners.** 161391908, 167266469 and 28317035 are all in the 9 active owners.
2. **C4, H3, R16, R25, R26, R28, R38 and K-1: stages.** Every literal stage ID and every `P.STAGES` value used resolves to a live stage in the default pipeline. That includes 1136629064, the four Cleanup stages, 1332962645, `closedlost` and all 20 walk stages.
3. **C7, C26, C30, C31, R7, D3 and K-2: dates.** All of them are type `date`, never `datetime`, and are sent as `YYYY-MM-DD`. Deal 68741947917 stores `phi_date_of_birth` `2018-03-17` (INTEGRATION).
4. **C8, R9: `phi_gender`.** Options are `male` and `female`. `$firstOptionNot("male")` resolves to `female`, and the reverse to `male`.
5. **C10, R8, R21: `stateregion`.** It is `string/text`, so `New York` and `Brooklyn` are stored as typed.
6. **C14, R42: `service__stateregion_2`.** A select of full state names; the run's values are present.
7. **C16, R4, R12, R22, R42: `case_status`.** `Warm` and `Cold` are valid, and the `$caseStatus` legs are written because `GATE.caseStatusSetByWorkflow` = `"onStageMove"`.
8. **C18, R27: `maladaptive_behaviors__parentguardian`.** It is a checkbox. `Aggression;Elopement` splits into two valid options, and the spelling `Mouthing Non Food Itemsth` exists.
9. **R1, R2, R19, R38: `enter_in_central_reach`.** It is a checkbox. `CDE;Yes`, `Yes;Insurance Card(s)` and `Insurance Card(s)` are valid.
10. **C25, R6: number versus text.** `n97153_approved_assessment_hours_auth_req` is text; `ia_hours_from_the_ia`, `hours_bt_work_schedule_1` and `bt_rbt_2_work_schedule` are numbers.
11. **C28, R9: `referring_provider_medicaid_id_state`.** `NY`, `CO` and `NJ` are options.
12. **C29, R9: `phi_diagnosis`.** The hidden option is accepted (see R14 above).
13. **R9: `insurance_2` and `initial_auth_tracks`.** `insurance_2` `$firstOptionNot` resolves to `Medicaid FFS`, which is the first option and not hidden. `initial_auth_tracks` has two options and resolves to the other one.
14. **R25, K-3: `case_fail`.** `Success BT/RBT1` is valid. `ia_signed_by_parentguardian` `Yes` and `crentered_ongoing_auth` `Yes` are valid.
15. **K-4: the A10 check-in properties.** All four are checkboxes, and `anyValueOf` (`SW:211-215`) takes the first visible option: `BT/RBT`, `⚠️ BT/RBT`, `Confirmed` and `1st Day✔️`.
16. **D1, D3, D4: decoys.** `n2_what_type_of_insurance` `Medicaid FFS`, the `_f` dates (`date`) and `care_coordinator_name` (text) are all writable. `total_hours_*` are `calculation_equation` and are correctly out of the decoy list (`CTR:517`).
17. **G4, R15, R23: Guardian `location` and `state_dropdown`.** All three state names are options of both.
18. **C5, R33: booleans.** `sandbox_test_field` and `test_record` are `bool`, and the value sent is `true`.

## G5 / R24: `referral_other` (CF-43)

### What HubSpot holds now

**Case `referral_other`** (read 12/16):

- `string/text`, `calculated: false`, `readOnlyValue: false`.
- Last changed 2026-11-23T20:23Z, so it has not been rebuilt since.
- Its description calls it a property sync of the Guardian's `other___hear_about_us_`, read by the integration (Meta 126222), and says not to edit it on the Case.

**Case `referral_source`:** `calculated: true`, `readOnlyValue: true`. This is the native sync.

**The 11-25 COW and NJW Cases** (68745315718 and 68741947917):

- `referral_source` = `Other`, source CALCULATED.
- `referral_other` has **no history at all**.
- Their Guardians (265597373203 and 265587645705) hold `Other` plus `AzT 11 referral other` / `AzT 6 referral other`, source INTEGRATION, 2026-11-25T23:37Z.

**Across the sandbox:** a search for deals with `referral_other` HAS_PROPERTY returns 0. Four test deals have `referral_source` = `Other`, and all four have a blank `referral_other`.

### What the integration sends

`src/mappings/client/buildClientMetadata.mjs:729-732` sends `optionOrOtherText(referral_source, referral_other)` to 126222. `optionOrOtherText` (`:75-84`) returns the text when it is filled, and the word `Other` when it is blank. So on these Cases CentralReach gets `Other`.

The matrix still expects the text:

- `D/matrix-v2/case.json:1316-1326` (CF-43, `unitOnly: false`): R1 CO `AzT 11 referral other`, R1 NJ `AzT 6 referral other`.
- `EP:2022-2023` (E7-UNFC): "Client Meta 126222 = the new text".

### This has been raised before. It is not a new question.

| Where | What it says |
|---|---|
| `D/E2E-RUN-SHEET-2026-11-25.md:723` | "G0-9 \| `referral_other` is a property sync of the Contact's "Referral - Other" \| Zeke \| open \| preflight" |
| `D/NEW-CHAT-PROMPT-E2E-TEST-2-2026-11-25.md:49` | **This is the handling rule:** test the property as it stands and report the result (G0-9; Zeke has a Breeze prompt to rebuild it). |
| `D/E2E-OPEN-QUESTIONS-ANSWERED-2026-11-25.md:99-121` | Q5 "NOT SETTLED". It quotes Zeke 11/23 (send `referral_other` when the source is Other) and the 11/24 decision to build it now and prove it in the sandbox. It also notes that if the Case property is not a real sync, CO-17 and NJ-18 cannot pass live. |
| `D/BUILD-PACKAGE-DRAFT-2026-11-23.md:207` | Zeke on recreating it as a sync: "In progress to update". |
| `D/BUILD-PLAN.md:1076` | O-70 (a): "a plain text property, not the planned property sync". |
| `D/OPEN-ITEMS.md:157` | Item 5: the sandbox `referral_other` is to be made a property sync, by Zeke in HubSpot. |
| `D/open-items-tracker/review-2-sandbox-retest.md:59, 264` | O-70-SETUP (a) still open. |
| `D/sandbox-rounds/archive-2026-11-25/e2e-run-cow-njw-output-2026-11-25.md:131, 163` | The 11-25 run already printed "NOTE COW/deal referral_other blank after 60 s". |
| `D/matrix-v2/case.json:2626` (CK-25) | The script never writes `referral_other` on the Case. |

**Conclusion.**

- G0-9 is Zeke's own open set-up item, not a new question.
- The standing instruction for this case already exists: test the property as it stands and report.
- The matrix does **not** mark CF-43 unit-only or NOT PROVEN.

So, unless Zeke builds the sync before W1 (his open to-do since 11/23), the run records these legs as **FAIL**, with the cause "G0-9: Case `referral_other` is a plain property (calculated false), not a property sync":

- CF-43 CO R1 and NJ R1
- CF-43 NY UNF-C

The checker's question 2 options are:

- **(b) FAIL:** this is what the 11/25 rule already gives.
- **(c) NOT PROVEN:** this would change what the test proves, so it is Zeke's call.
- **(a) build the sync:** this is the existing G0-9 to-do.

Present this to Zeke as a one-line reminder, not a new question.

### Fix

| Fix | Label |
|---|---|
| None in the scripts. The Guardian write is correct. Writing Case `referral_other` from the script would break CK-25 ("never written by a script") and would no longer prove the sync. | Any script write of the Case property **CHANGES WHAT A TEST PROVES** (needs Zeke). |
| Zeke builds the property sync by hand (`D/referral-other-sandbox-sync-2026-11-25.md` steps 1 to 4) before W1. | Zeke's existing to-do (G0-9 / P-3 / O-70 a) |
| Otherwise the runner records CF-43 CO/NJ R1 and NY UNF-C as FAIL with the G0-9 cause (11/25 rule). | Recording only, per the existing rule |

**Side note.** The NJB Guardian is created with `how_did_you_hear_about_us_` `Other` and a blank `other___hear_about_us_`, so the NJB Case sends `Other`. No CF-43 column covers NJB, so this is not a problem.

## R30: E7-OWNER deactivated owner 53599323

### Owner status

- `GET /crm/v3/owners/53599323` returns 404.
- `?archived=true` returns 200 with `archived: true`, `userId: null`, updated 2026-12-11.
- No Case, BCBA or Contact holds it now (searches return 0), so there is no evidence either way on whether HubSpot accepts it.
- The owner property has no option list (`externalOptions`), so neither `settable()` nor my check can test it in advance.
- Only the write settles it.

### What happens on an HTTP 400

- `writeWithIntent` (`CTR:1399-1404`) logs the intent and then calls `hs()`, which throws. The intent stays `"intent"` and part 2 aborts.
- `pushPartPlan` (`CTR:1256-1261`, using `P.pendingIntents` `EP:3650`) then refuses **every** later part of E7-OWNER until the tester either sets the edit to `done` or deletes it in `e2e-pushes.json`.
- Part 2 writes the **BCBA** leg first (`EP:2094`), then the Case leg (`EP:2096`).

### Correction to the risk

| Scenario | What has changed | What part 4 does |
|---|---|---|
| **Likely** (same owner check on both objects): the BCBA leg is refused | Nothing. The BCBA keeps 167266469 and the Case keeps 28317035 from part 1. | Nothing needs restoring. But if the tester deletes the refused intent as the guard tells them to, part 4's BCBA leg `{ hubspot_owner_id: before("E7-OWNER") }` (`EP:2104`, **no** `optionalBefore`) finds no saved value and throws: "no value saved before E7-OWNER" (`CTR:1337-1341`). Part 4 then stops before its Case leg. That is harmless, because the Case already holds 28317035, but the runner gets a confusing failure. |
| **Stranding case:** the BCBA accepts 53599323 and the Case leg is refused | The BCBA keeps the archived owner. | The pending Case intent blocks parts 3 and 4 until the tester edits the JSON. After that, part 3 FAILs on the Case precondition (`DEACTIVATED_OWNER_KEPT`), and part 4 can run (the BCBA `before` value is in the log). |

### Matrix and plan

- **CF-12 R2 NY** (`case.json`) and **BF-21 R2 NY** (`bcba.json`) expect: deactivated 53599323 still sent, then the test owner restored.
- **Prior decision:** FZ-1 = a (Zeke 12/11; `EP:2088-2093`). A refusal means UNIT-ONLY (an exception), no retry, never PASS. This is not a new question.
- The one-day plan W19 (L192) does not tell the runner this.

### Smallest fix (no change to what is proven: builder may apply)

1. **Runner note on W19.** If part 2 gets HTTP 400 on `hubspot_owner_id`:
   - record CF-12 and BF-21 "deactivated owner" as UNIT-ONLY (FZ-1, `EP:2088`)
   - delete the refused intent edit in `e2e-pushes.json`
   - run `--e2e-readback --only NYW` and skip part 3
   - run part 4 only if a part-2 owner write landed (the BCBA or Case reads `53599323`).
2. **Optional one-line code change.** Add `optionalBefore: true` to the BCBA test-owner-back leg at `EP:2104`. A refused part 2 then makes part 4 print "nothing to restore" instead of throwing, and part 4's Case leg still writes 28317035. This is a **FORMAT-ONLY**-class change (run mechanics only; no value or expectation changes).

## Push pre-flight (partial refutation)

The checker wrote that push writes "do not go through `settable()`" and that the pre-flight "does **not** cover push PATCH legs". That is not quite right.

**What is checked.** `e2ePush` reads every target before any write of the part (`CTR:1478-1481`). It runs `settable()` on each **literal, non-blank string** value, and FAILs and refuses the whole part, with nothing written, on:

- a missing property
- a calculated or read-only property
- a bad option, with checkbox values split on `;`

**What is not checked:**

- `s.problems` is ignored, so number, date, bool and custom-phone shapes are not refused before the write.
- Resolved values (`$open`, `$firstOptionNot`, `$before`, `$tag`, `$stage`) and non-string values are not checked.

The owner leg (R30) is therefore still unchecked, as the checker said.

| Fix | Label |
|---|---|
| Optional: at `CTR:1481`, also FAIL when `s.problems.length`. That catches a non-number, a non-ISO date or a custom-phone shape in a push before the part's first write. No current push value would trip it (my enumeration). | **FORMAT-ONLY** (builder may apply) |

## Anything missed

- **Pushes that write a Case or Guardian but are not in the report:** E10-NJ20 (NJB Guardian `location` and `state_dropdown` `New Jersey`), E13-BLANK-a (NYW `home_apt` and `service__postal_code` blank) and E13-BLANK-e (NYW and COW `stateregion` blank). All three are pushes the run plan drops (`ONE-DAY-RUN-PLAN` §11, L263-266). If they ever ran, their values would be valid anyway. **Nothing missed** among the pushes the plan runs.
- **Hand-made Case and Guardian creates and blank required properties:** none. There are no `requiredProperties` on 0-3 or 0-1, and no stage requirements. CO-30 and X02-1 omit `phi_date_of_birth` and `phi_last_name`, which HubSpot does not require. The CentralReach error they test is still produced by the integration.
- **Fresh-record collisions beyond G2:** none. No deal and no other Contact was created in the sandbox on 12/16.

## Problems and fixes

| # | Problem | Smallest fix | Label |
|---|---|---|---|
| 1 | **G2.** Contact 270731649111 (GET **200** now) holds the NYW Guardian RUN_TAG email, so W1's unique-value pre-flight STOPs every set before the first write. | Zeke deletes it, as he said he will. Re-GET: 404 means clear. Alternative: change the NYW Guardian email tag. | Delete: Zeke (sandbox record of this run). An email tag change would be FORMAT-ONLY. |
| 2 | **G5 / R24 / CF-43.** Case `referral_other` is not a sync, so 126222 gets `Other`, not the text. | Not a new question (G0-9; 11/25 rule "test as it stands and report"). Either Zeke builds the sync before W1, or the runner records CO/NJ R1 and NY UNF-C as FAIL with the G0-9 cause. Do not write the Case property from the script. | A script write, or relabelling as NOT PROVEN, **CHANGES WHAT A TEST PROVES** (Zeke). |
| 3 | **R30.** A refused archived owner aborts E7-OWNER part 2 and leaves a PENDING INTENT. Part 4's BCBA `before()` then throws if the intent is deleted. | Runner note on W19 (FZ-1 means UNIT-ONLY, delete the intent, read back, part 4 only if a leg landed). Optionally add `optionalBefore: true` at `EP:2104`. | FORMAT-ONLY (run mechanics; no proof change) |
| 4 | The push pre-flight ignores `s.problems` (numbers, dates, phones). There is no current impact. | At `CTR:1481`, also FAIL on `s.problems.length`. | FORMAT-ONLY (optional) |
