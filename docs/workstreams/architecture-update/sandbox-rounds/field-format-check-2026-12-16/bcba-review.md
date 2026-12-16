# BCBA field-format check: independent review, 2026-12-16

Reviewer, read-only. Nothing was written to HubSpot, CentralReach or Azure; the only file written is this one.

## Sources

- **HubSpot sandbox 52311591, GET only** (portal confirmed by `/account-info/v3/details`, `accountType` SANDBOX):
  - `/crm/v3/schemas/2-72890322` and `/crm/v3/schemas/2-72890325`;
  - `/crm/v3/properties/2-72890322` and `/crm/v3/properties/0-1`;
  - `/crm/v3/pipelines/2-72890322`;
  - `/crm/v3/owners/{id}` for 53599323, 161391908, 167266469 and 28317035, plus `?archived=true` for 53599323;
  - paged object lists with `propertiesWithHistory`: all BCBAs (19), BT/RBTs (18) and Cases (1,563);
  - Contact by `idProperty=email`, for the untagged PH-NY-B address;
  - `/automation/v4/flows/1925711000`.
- **Scripts, working tree.**
  - `scripts/sandbox/e2e-plan.mjs` and `scripts/sandbox/create-test-records.mjs`.
  - An independent walker imported both modules. It built every set BCBA create body (`createValues`) and every hand-made BCBA body (`handmadeProps`). It also walked every `PUSHES` edit whose record is `bcba`, `bcba2` or `bcbaContact`, or a hand-made BCBA (batch and members included).
  - That gave 678 property writes: 214 push writes and the rest create bodies. Every literal value was checked against the live definitions. Enumeration, checkbox, owner and stage values were also compared by hand with the live option lists and the pipeline.
- **Matrix and plan.** The matrix `D/matrix-v2/bcba.json` (BF-06, BF-21, BK-07) and the plan `D/ONE-DAY-RUN-PLAN-2026-12-16.md` (sections 6 to 8, 11 and 12, and the H0 command line).

## Verdicts on the checker's claims

| # | Checker claim | Verdict | Evidence |
|---|---|---|---|
| 1 | X03-1a (blank `first_name`) WILL FAIL | **CONFIRMED** | The schema's `requiredProperties` are `["last_name","first_name"]` (GET, now). `handmadeProps("X03-1a")` sets `first_name: ""`. `settable()` (`create-test-records.mjs:378`) drops every `""` value, so the POST has no `first_name`. HubSpot's Schemas API docs define `requiredProperties` as "required when creating a new custom object record". The 400 has not been seen in this sandbox: 0 of 19 BCBAs ever held a blank name in their history. |
| 2 | X03-1b (blank `last_name`) WILL FAIL | **CONFIRMED** | The same evidence as row 1. |
| 3 | Why the H0 dry run PASSed 49 records | **CONFIRMED, with a reason the checker did not give** | `settable()` skips blank values before the definition check. `definitionProblem()` looks only at single values. Nothing reads the schema's `requiredProperties`. `REQUIRED_CREATE_PROPERTIES.bcba` lists `first_name` and `last_name`, but it is used only by `requiredDropped()`, which looks for *read-only* properties. These records also carry `expectsMissing`: the plan means them to be blank, so no guard treats a blank as a problem. The dry run never POSTs, so HubSpot's own check never runs. 49 = the 50 keys on the H0 line minus the held Q8-OPT-B. |
| 4 | Row 55: E7-OWNER, owner 53599323 is archived (UNSURE) | **CONFIRMED (archived); UNSURE (refusal)** | `GET /owners/53599323` returns 404. With `?archived=true` it returns 200, `archived: true`, last updated 2026-12-11. No read can settle whether HubSpot refuses the write. No BCBA (19), BT/RBT (18) or Case (1,563) has ever held 53599323 in its `hubspot_owner_id` history, so there is no precedent either way. |
| 5 | Row 55: a refusal stops part 2 before the C10 Case leg | **CONFIRMED** | Part 2 of E7-OWNER is the B11 BCBA edit, then the C10 Case edit (`e2e-plan.mjs:2097-2100`). `apply()` PATCHes through `hs()`, which throws on any non-2xx (`create-test-records.mjs:210`). `runPushEdits` has no catch. So a 400 on the BCBA edit ends the process, and C10 is not written. The comment "HubSpot refuses the write -> UNIT-ONLY (exception), no retry" is a note only; no code acts on it. |
| 6 | Row 51: `PH_UCA_LEG5` / `PH_UCA_LEG6` lack `_1216` (UNSURE) | **CONFIRMED (untagged)**. The workflow risk is **REFUTED**. | `e2e-plan.mjs:1421-1422` resolve to `…_Azure_Test_13@Optidge.com` / `@OPtidge.com`, with no RUN_TAG. Flow 1925711000 ("BCBA - Work Email Becomes Primary", enabled) acts only on an `@unitedcareaba.com` address. For any other address it returns `status: error` and copies nothing. Its code also reads object type `2-48354212`, not the sandbox `2-72890322`. So it cannot copy the test UCA to `email` or to a Contact. No Contact holds the lower-cased address (GET by email: 404), and no BCBA holds it either. The tag is still missing under plan section 2. |
| 7 | Row 58: NAME-B, clearing the schema-required `first_name` by PATCH (UNSURE) | **UNSURE, still** | The docs speak only of creates ("required when creating"). No BCBA or BT/RBT history in the sandbox has ever had a blank `first_name` or `last_name`, so no record shows a cleared required property. No earlier round log ran NAME-B or LV-42. Nothing read-only settles it; only the write will. |
| 8 | Rows 1 to 23 and 33 to 69 OK, row 63 no write | **CONFIRMED** (spot-check below; no OK row is wrong) | 0 of 678 walked writes fail the live definitions. |

## Spot-check of the checker's OK rows (live definitions, GET now)

| Checker row | Property and value | Live definition | Result |
|---|---|---|---|
| 4 | `phone_number` `+12125551304`, `+13035551104 ext 7`, `+19735550604`, `+19735550304` | string/phonenumber, custom | All match `^\+\d{8,15}( ext \d+)?$`. OK, though never yet proven by a stored value (as the checker says). |
| 9, 39 | `gender_new` Male / Female; `$firstOptionNot` Male gives Female | select `Male`, `Female` | OK |
| 11, 41 | `location` "New York", "Colorado;New York", "New Jersey" | checkbox: New York, New Jersey, Colorado, New Mexico, Virginia | OK |
| 12, 41 | `assign_states` "Assign NY;Assign NJ", "Assign CO", "Assign CO;Assign NJ" | checkbox: Assign NY, Assign NJ, Assign CO | OK |
| 13, 40 | `lba_licensure__ny` Yes / Grad Permit / No | select: Yes, In Process, No, Grad Permit | OK |
| 14, 40 | `work_status` Salaried / Hourly; `$firstOptionNot` Salaried gives Hourly | select: Salaried, Hourly | OK |
| 15 | `cr_billing_hold_label` Yes / No | select: Yes, No | OK |
| 16, 43 | `hubspot_owner_id` 161391908, 167266469 | Owner GET: both `archived: false` | OK |
| 17 | `sandbox_test_field` "true" | bool | OK |
| 18 | `send_to_onboarding` "true" | radio, one option `true` | OK |
| 19 | `send_to_credentialing` "Yes" | select: Yes, No | OK |
| 20 | Payor statuses (NYW 5, COW 5, from `GATE.payorStatusPlan`) | every value (`Credentialing` / `Credentialed`) is an option of its select | OK |
| 22 | Decoy `credentialed_insurances__ny` "Aetna" | checkbox: Aetna, Cigna, Medicaid | OK |
| 34 | `hs_pipeline_stage` 1275697163, 1275697162, 1363901493, 1344955697, 1344955696 | All five are in pipeline 855656544 (Disqualified, Paused, Hired, Terminated, Resigned) | OK. See new item N4. |
| 44 | `nj_insurance_labels` "MCD-NJ;Horizon-NJ;Aetna-NJ;Cigna-NJ", "MCD-NJ;Horizon-NJ" | checkbox: MCD-NJ, Horizon-NJ, Aetna-NJ, Cigna-NJ | OK |
| 44, 45 | `co_insurance_labels` "Aetna-CO;Cigna-CO;Carelon-CO", "" | checkbox: MCD-CO, Aetna-CO, Carelon-CO, Cigna-CO | OK |
| 45 | `ny_insurance_labels` "" | checkbox | OK (a clear) |
| 46 | `enrollment_status__ny_aetna` "Credentialed" | select: Ready For Enrollment, Application in Process, Closed Network, Denied, Credentialed | OK |
| 49 | `bcba_informed_start_date` "2027-01-04" | date | OK (YYYY-MM-DD) |
| 57 | `test_record` "true" / "" | bool | OK |
| 61, 47 | `workday_id`, `employee_id`, `central_reach_record_link` | text, writable, not unique | OK |
| 67 | Contact `state_dropdown` New York / Colorado / New Jersey | select (full state names) | OK |
| 68 | Contact `zip` "07103" | string/text | OK (zero kept) |
| 69 | Contact `phone` free forms | phonenumber, `hubspotDefined: true` | OK |
| 64 | Contact `address` | string/text, value writable | OK. Contact `email` is unique, but no BCBA-Contact push writes it. |

## New problems found

| ID | Problem | Smallest fix | Label |
|---|---|---|---|
| N1 | **H0 stops at X04-3b, before it reaches X03-1a.** H0 creates in command-line order, and X04-3b is the 4th key. The BT/RBT schema 2-72890325 also requires `first_name` and `last_name`, and X04-3b blanks `last_name`. So CO-30, X02-1 and X04-3a are created, then HTTP 400. A re-run of the same command then STOPs on "already exists" for those three (`create-test-records.mjs:985`), so it would need a narrowed `--only`. | Take X04-3b, X03-1a and X03-1b off the H0 line before H0 runs. What they prove is Zeke's choice (checker question 1). | CHANGES WHAT A TEST PROVES (needs Zeke) |
| N2 | **No pre-flight reads the schema's `requiredProperties`.** So the next blank required property would again surface only as a live 400. | `handmadePlan` / `--e2e-sets` pre-flight: GET `/crm/v3/schemas/<type>` once. FAIL any create body that lacks a `requiredProperties` name or has it blank. A row that is about the blank fails the pre-flight with its reason rather than a 400. | Pre-flight guard only; no value or test meaning changes. Builder may apply. |
| N3 | **A refused E7-OWNER write crashes the push instead of recording the planned UNIT-ONLY.** See claim 5. The C10 Case leg in the same part is lost too. The matrix BF-21 R2 NY cell says only "still sent"; it does not record the refusal outcome that the plan comment names. | Either (a) mark both deactivated-owner legs (B11 and C10) UNIT-ONLY now and drop parts 2 and 3, or (b) add a per-edit `refusalIsUnitOnly` flag that catches HTTP 400 on those two edits only, logs UNIT-ONLY and goes on to the next edit. Option (b) changes script behaviour, not values. | (a) CHANGES WHAT A TEST PROVES (needs Zeke). (b) is a script change that carries out the plan's written FZ-1 outcome. Send it to Zeke as well, because it goes beyond a format fix. |
| N4 | **No BCBA stage has ever been set by the API in this sandbox.** All 17 BCBAs that have a stage got 1275899417 from a workflow (`AUTOMATION_PLATFORM`), and 2 of the 19 have no pipeline at all. The stage edits (E3-ENTER-HM p4, E7-RULES-c, E11-TERM) send `hs_pipeline_stage` alone. If a target has no `hs_pipeline` at write time, HubSpot may refuse it. This is NOT PROVEN, not a known failure. | Send `hs_pipeline: "855656544"` with every BCBA `hs_pipeline_stage` edit. It is the only BCBA pipeline, so the meaning does not change. | FORMAT-ONLY (builder may apply) |
| N5 | **The checker's list missed one write: E11-TERM edit 11 (PH-CO-B, INS-X1 (2)), `ucaba_email_address`.** The value is `PH_CO_VALID_UCA`, which is tagged `_1216`, on a text property. | None needed: the value is OK. Add the row to the report for completeness. | — |
| N6 | **Not a format issue; for awareness.** Flow 1925711000 enrolls every BCBA when `ucaba_email_address` or `email` is set. With a non-UCA address, or the wrong object type ID in its code, it ends `status: error` and runs action 0-8, a notification to sandbox user 82795994. Every W1 and H0 BCBA create, and every email edit in the run, will send that notification. | None for the run. Zeke may want to pause the flow or warn the recipient. | Zeke's call (not a script change) |

## Fix already approved (row 51)

- **What to change.** Tag `PH_UCA_LEG5` and `PH_UCA_LEG6` with `_1216`, for example `` `  Zeke+BCBA_HM_PHuca_Azure_Test_${round}_${RUN_TAG}@Optidge.com  ` `` and the same for the `@OPtidge.com` leg-6 form.
- **Tests.** `e2e-plan.test.mjs:2243-2246` still pass: there is still upper case, the leading and trailing spaces are kept, and the one letter's case still differs.
- **Label.** FORMAT-ONLY (builder may apply).

## Notes on the claims

- **X03-1 and BK-07.** BF-06's rule says a create with a blank `first_name` "ends error … with no CentralReach call". HubSpot itself makes that create impossible for any BCBA, now and in production. So the integration's blank-name create branch can be reached only from unit tests. The blank-name update branch can be reached only by NAME-B.
- **An option not in the checker's question 1.** Create the record with a single space as the name. HubSpot might accept it, and the integration trims it to blank. Whether HubSpot accepts a whitespace-only required value is UNSURE, and it changes what the test proves (needs Zeke).
- **NAME-B.** If HubSpot refuses the clear, E11-ERR-A part 4 throws. The restore edit after it (`$before`) is then not needed, because nothing changed. A re-run of the part is needed only for the other edits in part 4, if there are any.
