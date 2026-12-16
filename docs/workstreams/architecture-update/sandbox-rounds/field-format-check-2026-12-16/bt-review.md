# BT/RBT field-format check: independent review, 2026-12-16

Reviewer, read-only. No HubSpot writes, no `--write` runs, no edits other than this file.

## Scope and method

- **Portal.** Sandbox confirmed first: `GET /account-info/v3/details` gave portal 52311591, type SANDBOX.
- **HubSpot reads (GET, plus search POSTs):**
  - `GET /crm/v3/schemas` (all 9 custom objects) and `/crm/v3/schemas/2-72890325`.
  - `GET /crm/v3/properties/2-72890325` and `/0-1` (the full lists).
  - `GET /crm/v3/pipelines/2-72890325`.
  - Record reads with `propertiesWithHistory` on BT/RBTs 67037268070 and 67383745458, their Contacts, Case 68741947917 and Guardian Contact 270731649111.
  - Searches for blank required properties, hidden option values, tagged `bt_name`s and phone forms.
- **Plan values.** Dumped from the working-tree module (`scripts/sandbox/e2e-plan.mjs`), not re-typed:
  - `createValues()` for the four sets;
  - `handmadeProps()` for all 19 BT/RBT hand-made keys;
  - every `PUSHES` edit whose target is `bt1`, `bt2`, `bt1Contact`, `bt2Contact` or a hand-made BT/RBT (103 edits).
- **Code read:**
  - `create-test-records.mjs`: `settable` :372-390, `e2eHandmade` :951-1030, `createTracked` :272, `hs` error path :207;
  - `src/mappings/employees/buildEmployeePayload.mjs:343`;
  - the matrix `D/matrix-v2/bt.json` (TF-08, TK-14);
  - the plan, sections 6, 7, 12 and 13.
- **HubSpot developer docs:** "Custom Object Records API" and "Schemas API" (`requiredProperties`), and "Pipeline Rules API".

## Verdicts on the checker's claims

| # | Claim | Verdict | Evidence |
|---|---|---|---|
| 1 | X04-3a / X04-3b bodies "still store in HubSpot" (rows B14, B15: INTENDED BAD, no failure) | **REFUTED for X04-3b; CONFIRMED for X04-3a.** The BCBA checker is right: X04-3b WILL FAIL | See finding R1 |
| 2 | BT-088: the BT/RBT `gender` mirror is fed by Contact `gender_employee`, not Contact `gender` | **CONFIRMED, with stronger proof than the checker had** | See finding R2. The checker said the data cannot settle this. It can: property history names the source |
| 3 | P22 `BT to RBT` UNSURE (hidden option) | Value string **CONFIRMED** exact: value `BT to RBT` = label, `hidden: true`, displayOrder 2. The UNSURE is **resolved to OK** | See finding R3 |
| 4 | 50 OK rows | 22 spot-checked: 21 CONFIRMED. P20 (stage writes) is **UNSURE**, not OK | See finding R4 and the table below |
| 5 | Coverage of push writes | **CONFIRMED complete.** All 103 BT/RBT and BT/RBT-Contact push edits map to rows P1-P31, C1-C10 or section E. None is missing | See "Coverage" |

## Findings

### R1. X04-3b will fail at create (HTTP 400), and the failure stops H0

**Facts:**

- **Required properties.** `GET /crm/v3/schemas/2-72890325` returns `requiredProperties: ["last_name", "first_name"]`. The HubSpot docs (Schemas API) define `requiredProperties` as the properties "required when creating a new custom object record".
- **The body.** `handmadeProps("X04-3b")` gives `last_name: ""`. `settable` (`create-test-records.mjs:380`) skips `""`, so the POST body has no `last_name`.
- **No pre-flight catch.** The pre-flight does not read the schema's `requiredProperties`. `requiredDropped` only catches read-only properties. So the dry run passes and the `--write` POST is refused.
- **No sandbox evidence of a bypass.** No record of any of the 9 custom objects lacks a required property: `NOT_HAS_PROPERTY` search, 0 hits each, `first_name` and `last_name` on BCBA and BT/RBT included.

**What happens in the run:**

- **Order.** In H0's `--only` list, X04-3b is the 4th key.
- **The create.** `createTracked` -> `hs()` throws on a non-2xx answer (`:207`), so `e2eHandmade` aborts.
- **The outcome.** CO-30, X02-1 and X04-3a are created and saved. The other 46 hand-made records are **not created**, X03-1a and X03-1b (also WILL FAIL) included.
- **The re-run.** Running H0 again with the same `--only` list STOPs on "already exists" for the first three keys, so the list must be edited.

X04-3a (`email: ""`) is fine: `email` is not required.

**Other BT/RBT creates with a blank required property:** none.

- Set bodies: all 8 carry `first_name` and `last_name`.
- Hand-made bodies: the other 18 carry both. CR-400-T2 has a 101-character `first_name`, which is fine (text limit 65,536).
- No BT/RBT hand-made uses `copiesFrom`.
- E5-BACKUP NJ-B BT/RBT 1 is a PATCH of the trigger only, on a W1-created record that has both names.

**Fix: CHANGES WHAT A TEST PROVES (needs Zeke).** Choose one:

- **a)** Create X04-3b with `last_name` filled, then PATCH `last_name` to `""` before E3-ENTER-HM sets the trigger.
  - This is safe from the review C B4 hazard: no trigger is set while the record is complete, and the create gate is `sandbox_test_field` + trigger.
  - The row then proves "blank last name at the create push" rather than "never had one". It relies on R5 (a PATCH may clear a required property), which is not proven.
- **b)** X04-3b NOT RUN, with the reason "HubSpot requires `last_name` at create". The blank-`last_name` part of BT-073 / TK-13 becomes unit-only.

Same choice as BCBA X03-1a / X03-1b. Whichever is chosen, the H0 `--only` list must change, or H0 stops at key 4.

### R2. BT-088 writes a property that feeds nothing

**What HubSpot holds:**

- **The source is in the property history.** On BT/RBTs 67037268070 and 67383745458, the `gender` value's source is:
  - `sourceType: CALCULATED`
  - `evaluationType=SYNC; sourceObjectTypeId=0-1; sourcePropertyName=gender_employee`

  This is a HubSpot property sync from Contact `gender_employee`.
- **Contact `gender`** is string/text, label "Gender Meta", `hubspotDefined` (the Facebook Lead Ads property). It is not the source.
- **Contact `gender_employee`** is an enumeration select with options `male` and `female`. It was created 2026-11-13T20:54:51Z, one second before the BT/RBT `gender` (20:54:52Z), which has the same label, type and options, `calculated`, `readOnlyValue`.
- **src** reads only the BT/RBT `gender` (`buildEmployeePayload.mjs:343`, `valueOf(readGender, "gender", GENDER_OPTIONS)`). It never reads a Contact property.
- **The matrix** (TF-08) says "read-only mirror of the Contact gender" and TK-14 says "Contact gender unreadable". Neither names the internal property. The plan (section 12, line 319; section 13, item 2) takes it to be Contact `gender`. That premise is wrong.

**Effect:**

- The W23 leg stores `unspecified-x` in Contact `gender` (no 400). The BT/RBT mirror does not change.
- Without the BT-088 change, the CO-W BT/RBT 2 run is the paired good `home_apt` edit alone. `last_sync_error` will not name `gender`, so the BT-088 expectation FAILs or is NOT PROVEN.
- No format-only fix exists. `gender_employee` is a male/female select, so `unspecified-x` would get a 400 (invalid option). A legal value is readable.

**Fix: CHANGES WHAT A TEST PROVES (needs Zeke).**

- **a)** Set `GATE.g018.contactGender = false` (`e2e-plan.mjs:222`). BT-088, TF-08 CO-W R2 and its part of TK-14 become NOT RUN (unit test only). Side effects the builder must handle:
  - **The chain pre-read.** The W-CHAIN-T pre-read for `E11-FORCED-LV18` (recorded-only, COW BT/RBT 2) rides on the BT-088 paired edit (`:2240`). It is dropped with it, but the part 1 MANUAL line (`:2237`) still tells the operator to run `E11-PRE-LV18`. Either move `chainPre("E11-FORCED-LV18")` to a kept edit or drop the line.
  - **The restore.** The E12-RESTORE leg `restore BT-088` (`:2273`) is not gated by `g018Legs`. It would only print a note (`optionalBefore`), but it should be gated for consistency.
  - **The plan text.** W23, section 12 and section 13 item 2 must be updated.
- **b)** Keep the leg and accept BT-088 as NOT PROVEN.
- **c)** Add a hidden option to Contact `gender_employee`. That is a sandbox configuration change, not a test value.

Recommendation: a.

### R3. `BT to RBT`: the option value is exact, and HubSpot accepts hidden options by API

- **The definition.** `bt_rbt_type` options: `RBT`, `BT`, and `{label: "BT to RBT", value: "BT to RBT", hidden: true}`. The plan writes `"BT to RBT"`, the value, exactly.
- **Proof that a hidden option is accepted by API in this portal.**
  - Case `phi_diagnosis` has the hidden option `Yes- Down's Syndrome`. The property was created 2026-11-13 and never changed (`updatedAt` = `createdAt`), so the option was hidden on the write date.
  - Case 68741947917 holds that value. Its history shows source `INTEGRATION`, sourceId 61797839 (the scripts' private app), on 2026-11-25. The same app also wrote the BT/RBT Contact genders.
- **Verdict:** P22 is OK, not UNSURE.

### R4. NEW: stage writes on a BT/RBT that has no pipeline. UNSURE

**Facts:**

- **No BT/RBT holds a pipeline or a stage.** All 18 sandbox BT/RBTs have `hs_pipeline` and `hs_pipeline_stage` blank.
- **No push sends a pipeline.** The script never sends `hs_pipeline`: the `$stage` resolution (`create-test-records.mjs:1332`) writes `hs_pipeline_stage` only.
- **No BT/RBT has ever held a stage**, so a stage-only PATCH on a BT/RBT is not proven.
- **Pipeline rules could not be read.** `GET /crm/pipelines-rules/2026-09/2-72890325/822050166` returned 403, missing scope `crm.pipelines.governance.read`. No-skip and creation-stage rules cannot be ruled out.
- **The docs (ticket guidance)** say `hs_pipeline` is needed "if you have multiple pipelines". The BT/RBT object has one pipeline (822050166, Hiring Process), so a stage alone will probably be accepted, but this is not proven.

**Legs affected** (all hand-made or W-set BT/RBTs):

- S1 E7-SDI INS-C2-T, to Terminated 1299798140;
- W20 E11-R89 U2-3b-T: Hiring In Process 1263122062, then Paused 1216507227;
- W21 E11-ERR-A: Terminated; E11-RESTORE-A: Hired 1275661880, then Resigned 1299798139;
- W30 E13-SIG NJ-W BT/RBT 1: Disqualified 1263175081, then Hiring In Process.

All 6 stage IDs exist in the pipeline (P20's IDs are right).

If HubSpot refuses, the part STOPs at its first stage PATCH.

**Fix: FORMAT-ONLY (builder may apply).**

- **The change.** Send `hs_pipeline: "822050166"` in the same PATCH as every BT/RBT `$stage` edit. It is the object's only pipeline, so it changes no meaning.
- **The door.** The builder must check that the write door allows `hs_pipeline`. `STAGE_PROPERTIES_SCRIPT_WRITES` (`e2e-plan.mjs:3701`) lists only `dealstage` and `hs_pipeline_stage`, and `hs_pipeline` is `hubspotDefined`, not read-only.
- **The BCBA.** The BCBA uses the same stage property (`STAGE_PROPERTY.bcba`). The BCBA reviewer should check the same thing.

### R5. NEW: a PATCH that clears a schema-required property. UNSURE, low risk

- **The leg.** W22 E11-ERR-B part 1, X04-3 update leg: `first_name: ""` on NJ-W BT/RBT 2.
- **The question.** `first_name` is schema-required. The docs tie `requiredProperties` to creation only, so a clear by PATCH is expected to be accepted.
- **No proof yet.** No custom-object record in the sandbox has ever held a blank required property (0 hits, all 9 objects).
- **Effect if refused.** The part gets an HTTP 400 and STOPs. The same applies to BCBA NAME-B (E11-ERR-A part 4).

**Fix:**

- No format-only fix: the blank is the test.
- If it is refused, the row goes to Zeke (CHANGES WHAT A TEST PROVES). Option R1 a depends on this too.

## Spot-check of OK rows (22 rows; riskiest first)

| Row | Value checked (from the module) | Definition (GET) | Verdict |
|---|---|---|---|
| B7 / LV-32a | `New Jersey;New York` | `location` checkbox; both values exact | CONFIRMED OK |
| P17 | `Colorado;New York`, `New Jersey;New York` | as above | CONFIRMED OK |
| P19 | `Colorado;New Jersey`, then `$before` | as above | CONFIRMED OK |
| P6 | U1 NYW to `Colorado`, COW to `New Jersey`, NJW to `New York` | as above | CONFIRMED OK |
| P20 | 6 stage IDs | all exist in 822050166 | IDs CONFIRMED; the write is **UNSURE** (R4) |
| P18 | `Yes - Generic`, `No- Made Inactive`, `""` | `entered_in_centralreach` radio: `Yes`, `Yes - Generic`, `No- Made Inactive` (exact, no space after `No`) | CONFIRMED OK |
| B13 / P15 | `2027-01-04` on `final_confirmed_start_date_1` / `_2` | type `date`, fieldType `date` (not datetime); ISO midnight form | CONFIRMED OK |
| P21 | `2027-01-04` on `everified_submission_date` | `date` / `date` | CONFIRMED OK |
| B10 | `sandbox_test_field` `true` | bool, options `true` / `false` | CONFIRMED OK |
| P25 | `test_record` `true`, then `""` | bool | CONFIRMED OK |
| B11 | `send_to_onboarding` `true` | radio: `true`, `NA` | CONFIRMED OK |
| B12 | `send_to_credentialing` `Yes` | select: `Yes`, `No` | CONFIRMED OK |
| B8 / P7 | `BT`, `RBT` | select, both visible | CONFIRMED OK |
| D1 | `bt_to_rbt_path` `Yes` | select [`Yes`] | CONFIRMED OK |
| B3 | 27 planned `bt_name`s with the `1216` tag | text, `hasUniqueValue`; all 27 are distinct; search `CONTAINS_TOKEN 1216` = 0; all 18 existing BT/RBTs date from Nov 20-25 | CONFIRMED OK |
| B5 / P10 | `2/20/1992`, `1993-03-21`, `Apr 6, 1994`, `5/13/1995`, `""` (NYW BT/RBT 1 U1) | `date_of_birth` is string/text on the BT/RBT, so any text is stored | CONFIRMED OK |
| B9 / P8 | zips `07105`, `07106`; `state__work_` `NY` / `CO` / `NJ` | all string/text, so the leading zero is kept | CONFIRMED OK |
| P11 | `workday_id` 7 digits | string/text | CONFIRMED OK |
| C3 | `state_dropdown` `New York`, `Colorado`, `New Jersey` | Contact select; exact option values | CONFIRMED OK |
| C5 | Contact `phone`: `212-555-1303 x12`, `(303) 555-1103`, `001 973 555 0603`, `001 303 555 1123` | phonenumber, `hubspotDefined`. Lenient: Contact 264372496241 holds `212-555-0103 x12` (INTEGRATION, 11/23); Guardian 270731649111 holds `(212) 555-1301` (INTEGRATION, 12/16) | CONFIRMED OK. The `001 ...` form and C6 `12345` are not individually proven (0 stored in the sandbox), as the checker said |
| C7 | `gender_employee` `male` / `female` | select; lower-case values match | CONFIRMED OK, and it is the real mirror source (R2) |
| P29 | `employee_id`, `central_reach_link_to_rt_rbt` `""` | text, writable | CONFIRMED OK |

Owner IDs: no BT/RBT body or push writes `hubspot_owner_id`. The BT/RBT create bodies carry none; owner writes are BCBA / Case only.

## Coverage (claim 5)

**BT/RBT edits.** Every `bt` / `btContact` / hand-made BT/RBT edit in `PUSHES` maps to a checker row:

| Pushes | Rows |
|---|---|
| E3-ENTER-W, E3-ENTER-HM, E3-CR400 | P1, P2 |
| E4-META, E5-LOOP, E5-LOOP-RESTORE | P3 |
| E4-U1W | P4-P10 |
| E4-WD | P11, P14 |
| E4-MCT1 | C1-C5, C7, C8 |
| E4-ACT | P14-P16 |
| E5-BACKUP | P1 |
| E7-RULES-a | P17 |
| E7-RULES-c | P14, P18, P19 |
| E7-MCT2 | C1, C4, C5 |
| E7-SDI | P1, P14, P20 |
| E11-R89 | P14, P20, P21 |
| E11-ERR-A, E11-RESTORE-A | C5, C6, P14, P20, P25 |
| E11-ERR-B, E11-RESTORE-B | P4, P11, P12, P26 |
| E11-FORCED-LV18 | C9, P14, P27 |
| E11-FORCED-LV18-MAL | P28 |
| E12-RESTORE | C10, P27 |
| E12-LINKED | P13, P22-P24 |
| E12-UNLINK | P29 |
| E12-NJWD | P11 |
| E13-BLANK-SRC | P1, P14, P30 |
| E13-T6BLANK, E13-T6RESTORE | P31 |
| E13-SIG | P15, P20 |

**Not-run pushes.** E4-DUPWD, E6-G4, E8-SETUP, E9-RESTORE and HELD-WORKDAY-ESID are not run (section E).

**Hand-made BT/RBT keys.** All 19 match section A: G-4, U-44 and HM-DUPWD-T are not in the H0 list, and CR-400-T2 is in it.

**Missed by the checker (not writes):**

- the X04-3b required-property failure (R1);
- the missing `hs_pipeline` (R4);
- the required-property clear on PATCH (R5).

## Problems and fixes

| ID | Problem | Effect | Fix | Label |
|---|---|---|---|---|
| R1 | X04-3b POST has no `last_name`, which is schema-required | HTTP 400 at H0 key 4. H0 aborts: 46 later hand-made records are not created | a) create filled, then PATCH blank before the trigger; or b) NOT RUN. Edit the H0 `--only` list either way | **CHANGES WHAT A TEST PROVES (Zeke)** |
| R2 | BT-088 writes Contact `gender`. The mirror source is `gender_employee` (proven by history `sourcePropertyName`) | No 400; BT-088 FAIL / NOT PROVEN | a) `g018.contactGender = false`, plus move the W-CHAIN-T pre-read, gate the restore and fix plan lines 196, 319 and 331; b) accept NOT PROVEN; c) sandbox option change | **CHANGES WHAT A TEST PROVES (Zeke)** |
| R3 | none: P22 resolved | - | - | - |
| R4 | `hs_pipeline_stage` PATCHed without `hs_pipeline` on BT/RBTs that have no pipeline; never proven; rules unreadable (403) | If refused: STOP at S1 E7-SDI, W20, W21 or W30 | Add `hs_pipeline: "822050166"` to each BT/RBT stage PATCH; allow it in the write door | **FORMAT-ONLY (builder may apply)** |
| R5 | PATCH `first_name: ""` (schema-required) at W22 | If refused: W22 part 1 STOPs | none until observed | UNSURE; if refused, **CHANGES WHAT A TEST PROVES (Zeke)** |
