# Field-format check: Case and Guardian writes (2026-12-16)

Checker: CASE (read-only). Scope: every property the 12/16 one-day run writes on the Case (HubSpot deal `0-3`) and on Guardian Contacts (`0-1`): W1 set creates (NYW, COW, NJW, NJB), the W1 decoy PATCHes, H0 hand-made Cases and their Guardians, every Round 2 push in the plan (W2 to W30, H1 to H6), the stage walks K1, K2 and R1, and S1.

## How this was checked

- **Writes:** taken from the plan module itself, not by hand. `createValues()`, `handmadeProps()`, `HANDMADE[*].guardian`, `pushParts()` of every push the run plan runs (sections 6 to 8), `WALK_PLANS` in `stage-walk.mjs`, and `DECOYS` in `create-test-records.mjs`. The result was 203 Case and Contact push edits, plus the creates, decoys and walk steps.
- **HubSpot definitions:** GET only, from sandbox 52311591 (the portal ID was confirmed first): `/crm/v3/properties/0-3` (1298 properties), `/crm/v3/properties/0-1` (569), the default deal pipeline, and the owners (active and archived). Each value was checked for these things:
  - the property exists
  - `calculated` and `readOnlyValue`
  - the option is in the list, case-sensitive, with checkbox values split on `;`
  - number, date and bool shapes
  - phone format
  - `hasUniqueValue`
- **Prior evidence (GET and search only):** the 11-25 set Cases and Guardians (all made before the cutoff) and the Guardian left by the stopped W1 attempt.
- **Code state:** first read at about 20:10 UTC, then **re-checked after the builder finished** (NAME_TAG, `total_hours_btrbt_12` out of the create, `total_hours_bt_12_work_schedule` out of the decoys, and the definition-based pre-flight).
  - The re-run of the enumeration shows **no change to any Case or Guardian push edit**: 185 edits, the same as before.
  - The definitions were read again and every result below still holds. Line numbers may be off by a few lines.
- **What the new pre-flight covers:** set creates, decoys and hand-made creates, Guardians included. It would now stop W1 cleanly on G2 (a unique value already held). It does **not** cover push PATCH legs. Those are the R and K rows below, and every one of them was checked here.

`D` = `docs/workstreams/architecture-update`. `EP` = `scripts/sandbox/e2e-plan.mjs`. `CTR` = `scripts/sandbox/create-test-records.mjs`. `SW` = `scripts/sandbox/stage-walk.mjs`.

## Counts

| Verdict | Rows |
|---|---|
| OK | 86 |
| WILL FAIL | 1 |
| WRONG FORMAT FOR CR | 1 |
| INTENDED BAD | 7 |
| UNSURE | 2 |
| **Total** | **97** |

## Rows that need action

| # | property | object | written in | value / shape | HubSpot definition | matrix row / CR rule | verdict | fix |
|---|---|---|---|---|---|---|---|---|
| G2 | `email` | Guardian (0-1) | W1 create, NYW Guardian (`EP:643`; fresh-record check and the new unique-value pre-flight `CTR:~392-397`) | `zeke+swanson_azure_test_13_1216@…` (RUN_TAG email) | string/text, **hasUniqueValue true**, writable | CF-07 R1 NY | **WILL FAIL** | Contact **270731649111** already holds this exact email. It was created at 19:36:38Z by the second stopped W1 attempt (archived file `D/sandbox-rounds/archive-2026-12-16-w1-stopped/round-13-second-stop.json`), so it is after the cutoff and is not ignored. The `--e2e-sets` fresh-record check always STOPs on an email match, and the four sets run as one command. **The whole W1 stops before its first write.** Without the check, HubSpot would refuse the duplicate email. The first stopped Guardian (270840800258) is already gone (GET 404). Re-checked after the builder's edits: 270731649111 still exists (GET 200), and the new pre-flight STOPs W1 on it before any write. Fix: with Zeke's yes, archive 270731649111 (a sandbox record this run made). Or give the NYW Guardian a new email tag. COW and NJW Guardian emails are free (search: 0 hits). |
| G5 | `how_did_you_hear_about_us_` + `other___hear_about_us_` | Guardian (0-1) | W1 create, COW (`EP:647`) and NJW (C-full `EP:571`) | `Other` + `AzT 11 referral other` / `AzT 6 referral other` | select (has `Other`) / string text. HubSpot accepts both. | CF-43 R1 CO `AzT 11 referral other`, NJ `AzT 6 referral other` (src `optionOrOtherText(referral_source, referral_other)`) | **WRONG FORMAT FOR CR** | The Guardian write is fine. The Case side is not. Case `referral_source` is a native sync (calculated; filled on the 11-25 COW and NJW Cases). Case `referral_other` is **not calculated**: a plain writable text property whose description says "Property sync from the Parent/Guardian Contact". On the 11-25 COW and NJW Cases the Guardians hold `Other` plus the text, yet `referral_other` is blank with no history. A search shows **0 sandbox deals with `referral_other` filled**. So CentralReach will get `Other`, not the text, and CF-43 CO and NJ R1 FAIL. This was open item G0-9 on the 11-25 run sheet. Fix (Zeke): set up a real property sync for `referral_other` (Guardian `other___hear_about_us_` to Case), or decide what CF-43 does. The script should not write the Case property itself: its description says "do not edit on the Case". |
| R24 | `other___hear_about_us_` | NYW Guardian (0-1) | E7-UNFC p1 #0 and E7-UNFC-RESTORE (`EP:2022-2024`), W15 | `AzT 13 referral other UNF`, then the saved value (blank) | string/text, writable | CF-43 NY R2 (W15 fills `case|2|NY-W|CF-43`): the check expects Meta 126222 = the new text | **UNSURE** | Same root cause as G5. A Guardian edit can only reach Meta 126222 if something fills Case `referral_other`. Nothing ever has (0 deals). It works only if a workflow copies the text when the Guardian changes, and nothing in the sandbox shows one does. Settled by Zeke's answer on G0-9. A workflow read would also settle it, but workflow reads are off by Zeke's rule. |
| R30 | `hubspot_owner_id` | NYW Case | E7-OWNER p2 #3 (`EP:2096`; `GATE.open["E7-OWNER.deactivateOwner"]` `EP:226`), W19 | `53599323` | enumeration/select, externalOptions (OWNER). 53599323 is an **archived** owner (userId null); active owners are 28317035, 161391908, 167266469 and 6 others | CF-12 R2 NY "deactivated 53599323 still sent" | **UNSURE** | HubSpot may refuse an archived owner ID; it is likely to. The plan already treats that as UNIT-ONLY. The run cost: push writes have no catch, so an HTTP 400 aborts part 2. Part 2 writes the **BCBA** owner leg first (`EP:2094`), so a refusal there stops the part before the Case leg. It also leaves a PENDING INTENT that blocks parts 3 and 4 until the runner clears it by hand in `e2e-pushes.json`. Part 4 puts the test owner back on both records, so it must still run. Settled only by the write itself. Suggest the runner be told this in advance. |

## Full table

Values are shapes. Test names and emails are not repeated here. Set values come from `buildValues` (`EP:630-819`), the deal at `EP:728-790`, the Guardian at `EP:640-649`, C-full fills at `EP:566-582` and `createValues` at `EP:865`. Unless a row says otherwise, every value matches the matrix `round1` and `round2` text for NY-W, CO-W and NJ-W, value by value.

### W1: set Case creates (NYW, COW, NJW, NJB)

Each create body goes through `settable()` (`CTR:372`). It drops blank, calculated and read-only values and STOPs on a bad option or a missing property, but it does not check numbers, dates or phones.

| # | property | value / shape | HubSpot definition | matrix / CR | verdict |
|---|---|---|---|---|---|
| C1 | `dealname` | `CR Azure Test R<N>` | string/text | not read (CF-04) | OK |
| C2 | `pipeline` | `default` | enum, external | — | OK |
| C3 | `hubspot_owner_id` | `161391908` | enum, external OWNER; active owner | CF-12 R1 | OK |
| C4 | `dealstage` | NYW 1213681739, COW 1348616086, NJW 1278121498, NJB 1136629068 | enum radio, external; all in the default pipeline | CL-07 to CL-16 R1 | OK |
| C5 | `sandbox_test_field` | `true` | bool/booleancheckbox | record gate | OK |
| C6 | `phi_first_name__cloned_`, `phi_last_name` | test name, last name ending R13 / R11 / R6 | string/text | CF-04 R1 | OK |
| C7 | `phi_date_of_birth` | `2016-01-15`, `2017-02-16`, `2018-03-17` (ISO) | **date** | CF-05 (midnight UTC) | OK |
| C8 | `phi_gender` | `male`, `female`, `male` (NJW C-full), NJB blank | select [`male`,`female`] | CF-06 Male / Female / Male | OK |
| C9 | `street_address`, `home_apt`, `location_city` | `<N>01 Azure Test St`, `Apt <N>A`, city | string/text | CF-09 | OK |
| C10 | `stateregion` | `NY`, `CO`, `NJ` (C-full), NJB blank | **string/text** (not an enum) | CF-10 | OK |
| C11 | `postal_code` | `10001`, `80201`, `07101` | string/text (leading zero kept) | CF-09 | OK |
| C12 | `specific_home_location` | `Child's House` / `Other Location` / `More Than One Location` | select (exact) | CF-25, CF-26, CL-22 | OK |
| C13 | `service__street_address`, `service__apt`, `service__city`, `service__postal_code` | `200 Service Rd`, `Suite <N>`, city, `<zip>2` | string/text | CF-25 | OK |
| C14 | `service__stateregion_2` | `New York` / `Colorado` / `New Jersey` | select (full state names) | CF-25 | OK |
| C15 | `service_address__other` | `300 Second Site Ave, <City> <ST> <zip>6` | string/textarea | CF-26 (NJ R1) | OK |
| C16 | `case_status` | `Warm` on all four. It is sent because `caseStatusSetByWorkflow` is `"onStageMove"`, not `true` (`CTR:574-586`). | select [`Warm`,`Cold`] | CL-05 R1 | OK |
| C17 | `allergies` + `allergies__yes__explain` | `Confirmed` / `Denial` / `Confirmed` + `AzT <N> peanuts` | radio [`Confirmed`,`Denial`] / text | CF-27 | OK |
| C18 | `maladaptive_behaviors__parentguardian` | one option each, incl. `Mouthing Non Food Itemsth` | checkbox (exact spelling exists) | CF-29 | OK |
| C19 | `does_your_child_have_any_other_comorbid_diagnoses_` | `AzT <N> comorbid` | string/text | CF-28 | OK |
| C20 | `severity_level_clinical` | `Level 2` / `Level 1` / `Level 3` | select | CF-30 (`2`/`1`/`3`) | OK |
| C21 | `important_information` | `AzT <N> parent note` | string/text | CF-31 | OK |
| C22 | `ongoing_central_reach_provider_supplier` | `Azure Test Supervising <N>` | string/text | CF-15 fallback | OK |
| C23 | `work_schedule_details`, `btrbt_work_schedule_2_details` | text | string/text | CF-19, CF-20 | OK |
| C24 | `finalized_client_service_hours_post_assessment` | text | string/textarea | CF-21 | OK |
| C25 | `initial_auth_tracks`, `n97153_approved_assessment_hours_auth_req`, `ia_hours_from_the_ia` | track / `8` / `6` | select / **string/text** / number | CF-23 (8, 6, 8) | OK |
| C26 | `ongoing_auth_period_start_date`, `ongoing_autrh_period_end_date` | ISO dates | **date** | CF-24 | OK |
| C27 | `n1_what_type_of_insurance`, `physician_name`, `npi_number`, `physician_name__commercial`, `npi_number__commercial` | `Medicaid FFS`, `Medicaid FFS - CO`, `Medicaid FFS - NJ`; text; `10000000<NN>` | select / text | CF-36 | OK |
| C28 | `referring_provider_medicaid_id`, `referring_provider_medicaid_id_state` | `AZTMCD00<N>`, `NY`/`CO`/`NJ` | text / select of 2-letter codes | CF-37 | OK |
| C29 | `phi_diagnosis`, `diagnosis_other` | `Yes` / `Other` / `Yes- Down's Syndrome` | radio. `Yes- Down's Syndrome` is a **hidden** option, which the API accepts: the 11-25 NJW and NJB Cases hold it (INTEGRATION source; the property was last changed 11-13). | CF-38 | OK |
| C30 | `most_recent_asd_diagnosis_date_1`, `most_recent_asd_diagnosis_date_medicaid` | ISO dates | **date** | CF-39, CF-40 | OK |
| C31 | `policy_holder_name`, `phi__policy_holder_dob` | test name, `1985-06-20` | text / **date** | CF-41, CF-42 | OK |
| C32 | `insurance_primary`, `insurance_1__other__summary`, `insurance_id_1` | `Medicaid FFS` / `Other` / `Aetna` + text | select / text | CF-32, CF-33 | OK |
| C33 | `insurance_2`, `insurance_2__other__summary`, `insurance_id_2` | `Cigna` / `Other` / `Cigna` (C-full) + text | select / text | CF-34, CF-35 | OK |
| C34 | `hours_bt_work_schedule_1`, `bt_rbt_2_work_schedule` | `10`+`6`, `7`+`4`, `14`+`6` | number | CF-22 (16 / 11 / 20) | OK |
| C35 | `hours_bt_work_schedule_2` | `8` / `5` / `10` | number | not a matrix field | OK |

`total_hours_btrbt_12` (calculated, read-only) was taken out of the create body today (`EP:788`). Even if it were sent, `settable()` would drop it before the write.

### W1: set Guardian creates (Contact 0-1)

| # | property | value / shape | HubSpot definition | matrix / CR | verdict |
|---|---|---|---|---|---|
| G1 | `firstname`, `lastname` | test Guardian name R<N> | string/text | CF-08 (Case `guardian_*` are native syncs, filled on the 11-25 Cases) | OK |
| G2 | `email` | RUN_TAG email | text, **unique** | CF-07 | **WILL FAIL (NYW only)**: see above |
| G3 | `phone` | `(212) 555-1301`, `+1 303.555.1101`, `(973) 555-0601`, NJB blank | string/**phonenumber**, HubSpot-defined. This one accepts free text: the 19:36Z Guardian stored `(212) 555-1301`, the 11-25 Guardians stored `+1 303.555.1101` and `(973) 555-0601`, and sandbox Contacts hold `212-555-0103 x12`. It is **not** the E.164 check that refused BCBA `phone_number`. | CF-11 (10 digits; Case `phone` is a native sync) | OK |
| G4 | `location`, `state_dropdown` | `New York` / `Colorado` / `New Jersey` | select | CL-02 to CL-04 (Case `location` native sync) | OK |
| G5 | `how_did_you_hear_about_us_`, `other___hear_about_us_` | NYW blank; COW and NJW `Other` + text | select / text | CF-43 | **WRONG FORMAT FOR CR**: see above |

### W1: decoy PATCHes on the set Cases (`--decoys`, `CTR` `DECOYS`)

`total_hours_bt_12_work_schedule` (calculated) is no longer a decoy (builder, 12/16).

| # | property | value | HubSpot definition | matrix / CR | verdict |
|---|---|---|---|---|---|
| D1 | `n2_what_type_of_insurance` | first option `Medicaid FFS` | select | CK-06 (never sent) | OK |
| D3 | `ongoing_auth_period_start_date_f`, `ongoing_auth_period_end_date_f` | `2030-01-01` | **date** | CK-06 | OK |
| D4 | `care_coordinator_name` | `Azt Decoy Coordinator <N>` | string/text | CK-06 | OK |

### H0: hand-made Cases and their Guardians (`EP:1238-1366`, `handmadeProps` `EP:1380`)

Each hand-made Case carries its set's Case values (C1 to C35, without `case_status` except WALK-C), so those verdicts carry over. The same `settable()` check runs before the write. No hand-made Case name already exists in the sandbox (15 searches, 0 hits).

| # | record | property / value | HubSpot definition | matrix / CR | verdict |
|---|---|---|---|---|---|
| H1 | CO-30 | `phi_date_of_birth` blank (not sent) | date | R2-30 / CF-05: missing DOB, create error | INTENDED BAD (HubSpot fine; still deliberately missing) |
| H2 | X02-1 | `phi_last_name` blank (not sent) | text | X02-1 / CF-04: missing last name, create error | INTENDED BAD (still deliberately missing) |
| H3 | X01-4, -4b, -4c, -4d | `dealstage` 1383894301, 1383894303, 1383894302, 1332962645 | all four in the pipeline | X01-4: `skipped excluded_stage` | OK |
| H4 | G-5 + Guardian | Guardian `firstname`/`lastname` only (no email, so no uniqueness issue) | text | CK-24 | OK |
| H5 | LV-31-C | set values | — | LV-31 | OK |
| H6 | WALK-C + Guardian | stage 1213733979, `case_status` `Warm`, `enter_in_central_reach` `Yes`, `initial_auth_tracks` `Prior Authorization Required`. Ten hijack-guard fields blank, incl. `ia_bcba_name`. | `ia_bcba_name` is calculated and read-only, but blank values are never sent by `settable()`. The other fields are valid options. | WALK-C create, CL-05, SS-01 | OK |
| H7 | SDI-PAU, -DISQ, -DIS, -CL, -2C-A, -2C-B + Guardians | stage 1278121498, `enter_in_central_reach` `Yes` | valid | SDI-C1 to C5, CK-11 | OK |

### Round 2 pushes (push writes do **not** go through `settable()`: any refusal is an HTTP 400 that aborts the part)

| # | push / leg | property and value | HubSpot definition | matrix / CR | verdict |
|---|---|---|---|---|---|
| R1 | E3-ENTER-W (W2) | `enter_in_central_reach` `Yes` / `CDE;Yes` / `Yes;Insurance Card(s)` | checkbox [`IEP's & Evals`,`CDE`,`Insurance Card(s)`,`Payment Plan`,`Yes`] | CK-01, CL / CF R1 | OK |
| R2a | E3-ENTER-HM CO-30, X02-1 (H1) | `CDE;Yes` | valid | R2-30, X02-1: CentralReach create error | INTENDED BAD (HubSpot stores it; the error comes from the Case's missing field) |
| R2b | E3-ENTER-HM X01-4 to -4d, and the stop-rule-2 clears | `CDE;Yes`, then blank | valid | X01-4, CK-03 | OK |
| R3 | E4-META (W5) | `important_information` + ` E4` | text | CK-12 | OK |
| R4 | E4-LB13 (W6) | `case_status` `Cold` (`$caseStatus` is written; not skipped) | select | CL-03, CL-05, CL-06 | OK |
| R5 | E4-U1W Case text (W7) | 23 text fields + ` U1` | text / textarea | CF-04, 09, 15, 19 to 21, 25, 26, 28, 31 to 37, 41 | OK |
| R6 | E4-U1W Case numbers | `n97153…` `9` (text), `ia_hours…` `7`, `hours_bt_work_schedule_1` `11`/`8`/`15`, `bt_rbt_2_work_schedule` `7`/`5`/`7` | text / number | CF-22 (18/13/22), CF-23 | OK |
| R7 | E4-U1W Case dates | DOB + 1 day; NYW auth start blank, end `2027-05-01`; COW and NJW start and end + 1; ASD dates; policy DOB `1985-06-21` | **date**, ISO | CF-05, 24, 39, 40, 42 | OK |
| R8 | E4-U1W place values | `stateregion` `New York`/`Colorado`/`New Jersey` (full names in a text field); `postal_code` `10002`/`80202`/`07102`; `service__postal_code`; NYW `service__stateregion_2` blank | text / select | CF-09, CF-10 (full name sent as code), CF-25 | OK |
| R9 | E4-U1W Case options | `phi_gender` (NYW `female`; COW and NJW `$firstOptionNot`, which resolves to `male` / `female`); `specific_home_location`; `allergies` `Confirmed` + `unknown`/`Not sure`/`NKA`; maladaptive; severity; `initial_auth_tracks` (NYW `No Prior…`; COW and NJW resolve to the other track); `phi_diagnosis` `Other` / `Yes- Down's Syndrome` (hidden, accepted) / `Yes`; `insurance_primary` `Other`/`Aetna`/`Medicaid FFS`; `insurance_2` (NYW `Other`; COW and NJW resolve to `Medicaid FFS`); `n1_what_type_of_insurance`; Medicaid ID state `CO`/`NJ`/`NY` | all valid options | CF-06, 23, 25, 27, 29, 30, 32, 34, 36, 37, 38, CL-22 | OK |
| R10 | E4-U1W NYW owner | `167266469` | active owner | CF-12 R2 (U-49) | OK |
| R11 | E4-U1W NYW `dealstage` `{ $stage: "cold", optional }` | `STAGES.cold` = `none`, so it is skipped with a note and nothing is written | — | — | OK |
| R12 | E4-U1W COW `case_status` `Warm`, NJW `Cold` | select | CL-05, CL-06 R2 | OK |
| R13 | E4-U1W Guardian K1: `firstname`/`lastname` + ` U1`; `email` `…_1216_u1@…` (search: 0 holders, valid); `phone` `+1 212.555.1321`, `303-555-1121 x12`, `(973) 555-0621` | text / unique email / free-text phone | CF-07, CF-08, CF-11 R2 | OK |
| R14 | E4-U1W Guardian K1 `how_did_you_hear_about_us_`: NYW `Other`; COW and NJW `$firstOptionNot("Other")`. Also `other___hear_about_us_` + ` U1` on COW and NJW. | `resolveProps` (`CTR:1328`) takes the first option in the full list, **hidden included**, so it resolves to `Americare` (hidden). HubSpot accepts hidden options (C29 evidence), and the Case `referral_source` sync has the same hidden option. | CF-43 R2: NY `Other` (other text blank); CO/NJ "the new option as stored". The CO/NJ R2 value is the option itself, so the `referral_other` gap does not matter here. | OK (note: CentralReach will show `Americare`, a retired source. Skipping hidden options in `$firstOptionNot` would give a live value such as `Denver Health-Co`. That **changes the test value**, so it is not a format-only fix: Zeke decides. No change is needed for the run.) |
| R15 | E4-U1W U-48 NYW Guardian | `location` / `state_dropdown` `New Jersey` | select | CL-02, CL-04 R2 | OK |
| R16 | E5-BACKUP (W12) | NJB Case `enter_in_central_reach` `Yes;Insurance Card(s)`; COW Guardian `phone` `303-555-0231` (GS-1); 3 W Cases `dealstage` 1136629068 | valid | CK-15, CK-18, CL-05 to CL-16, SS-02, SS-03 | OK |
| R17 | E5-LOOPC + restore (W13) | `important_information` `AzT 13 LOOP`, then the saved value | text | CK-16 | OK |
| R18 | E6-G5 (H5) | G-5 Guardian `firstname` + ` E6` | text | CK-24 | OK |
| R19 | E7-RULES-a (W14) | U-20 `enter_in_central_reach` `Insurance Card(s)`; CO-29 `service__street_address` text; NJ-16 `hubspot_owner_id` blank (clears); tags | valid | CK-02, CF-12 NJ | OK |
| R20 | E7-RULES-b | `important_information` tags | text | LV-05, CF-15, CF-16 | OK |
| R21 | E7-RULES-c CO-31 | COW `stateregion` `Brooklyn`, then `Colorado` | text, so HubSpot stores `Brooklyn` | CF-10: unreadable, falls back to location with a warning (a non-matrix leg) | INTENDED BAD (still unreadable as planned; no 400) |
| R22 | E7-RULES-c, other legs | U2-6 NJB `location_city`; NJ-8 `case_status` `Warm` then `Cold`; tags | valid | CK-15, CL-05/06 | OK |
| R23 | E7-RULES-d | LV-06 `description` tag (textarea); U-48 NYW Guardian back to `New York`; LV-40 `case_status` and COW Guardian location `New York` then `Colorado`; tags | valid | CL-02, CL-04, CK-21 | OK |
| R24 | E7-UNFC + restore (W15) | NYW Guardian `other___hear_about_us_` | text | CF-43 NY R2 | **UNSURE**: see above |
| R25 | E7-STAGE (W16) | `dealstage` 1342613895; `case_fail` `Success BT/RBT1`, then blank | select [`Success BT/RBT1`,`Yes`,`Fail Other for BT/RBT1`] | CL-13, CL-15, CL-16, SS-03, SS-05 | OK |
| R26 | E7-STAGE-NOLABEL (W17) | NJW `dealstage` 1136629064 (Contact Client) + tag, then the saved stage | valid | SS-06 | OK |
| R27 | E7-2D + restore (W18) | `referring_provider_medicaid_id` `AZTMCD006NY`; both hours blank; maladaptive `Aggression;Elopement`; then the saved values | text / number / checkbox (`;`, both options exist) | CF-22, CF-29, CF-37 | OK |
| R28 | E7-SDI (S1) | SDI Case `dealstage` 1344955718, 1136629070, 1315313037, `closedlost`, then 1310034488 | all in the pipeline | CK-11 | OK |
| R29 | E7-OWNER p1, p4 (W19) | `hubspot_owner_id` `28317035` | active owner | CF-12 | OK |
| R30 | E7-OWNER p2 | `hubspot_owner_id` `53599323` | archived owner | CF-12 | **UNSURE**: see above |
| R31 | E11-ERR-A U-14b (W21) | supplier `Azure Test Supervising 13 BCBA` | text | CF-15 (typed with BCBA, sent as typed) | OK |
| R32 | E11-ERR-A C8 | NJW Guardian `phone` `555-01` | free-text phonenumber, so HubSpot stores it | CF-11: unreadable, skipped with a warning; CK-05 | INTENDED BAD (stays unreadable: 5 digits; no 400) |
| R33 | E11-ERR-A U-29b, paired good edit | COW `test_record` `true`; tags | bool / text | CK-21 | OK |
| R34 | E11-RESTORE-A | supplier, Guardian phone and `test_record` put back (blank) | — | — | OK |
| R35 | E11-ERR-B / RESTORE-B (W22) | U-14c supplier blank, then `Azure Test Supervising 13 U1` | text | CF-15 | OK |
| R36 | E11-FORCED-LV18 Case legs (W23): CASE-045 NJW `phi_gender`, CASE-050 COW Guardian `email`, CASE-112 NYW `hours_bt_work_schedule_1` | dropped by `GATE.g018` (`EP:222`): `caseGender`, `guardianEmail` and `caseHoursText` are false | select [`male`,`female`] / unique email (format-checked) / number. HubSpot would refuse all three. | CK-14 | INTENDED BAD, NOT RUN. The drop is correct: written, each would have been an HTTP 400 that STOPs the push. Their E12-RESTORE legs (p1 #2, #5, #6) have `optionalBefore` and only print a note. |
| R37 | E12-RESTORE X01-2 (W24) | `important_information` + ` E12` | text | CF-15 | OK |
| R38 | E12-LINKED (W25) | `dealstage` to the four Cleanup stages, then back; U-18 `enter_in_central_reach` blank, then `Insurance Card(s)`; `specific_home_location` `More Than One Location`; `severity_level_clinical` `Level 3` | valid | CK-02, CK-04 | OK |
| R39 | E13-BLANK-b (W28) | NYW Case clears (gender, street, city, zip and 13 text fields); NYW Guardian `email`, `phone`, `lastname` blank | blanks are accepted | U2-1, U2-2 (not judged) | OK |
| R40 | E13-BLANK-c X02-2 | NJW `phi_first_name__cloned_` blank | text | CK-03: blank first name, update error | INTENDED BAD (HubSpot fine) |
| R41 | E13-BLANK-c restore | `Zeke U1` (test first name) | text | — | OK |
| R42 | E13-BLANK-d | X02-6 `stateregion` `New Jersey` + `postal_code` `07103`; LV-13 `phi_date_of_birth` blank; LV-34 `case_status` blank; LV-39 `Other Location` + `service__stateregion_2` `New Jersey` | valid | CK-09 | OK |

### Stage walks K1, K2, R1 (`SW:87-125`; `$any` from `anyValueOf` `SW:211`)

| # | step | property and value | HubSpot definition | verdict |
|---|---|---|---|---|
| K-1 | every API step | `dealstage`: 1213733979, 1213681739, 1348616086, 1348616087, 1342613895, 1341412767, 1350979584, 1341412154, 1350979585, 1438735107, 1344955718, 1315313037, 1136629070, `closedlost`, 1310034488, 1341581913, 1410598808, 1438735106, 1438735105, 1278121498 | all in the pipeline | OK |
| K-2 | A4, B3, R4 | `initial_assessment_bcba_assigned_date`, `confirmed_reassessment_start_date`, `confirmed_start_date` = today's UTC `YYYY-MM-DD` (R4 clears it after) | **date** | OK |
| K-3 | A6, A7, A9 | `ia_signed_by_parentguardian` `Yes`, `crentered_ongoing_auth` `Yes`, `case_fail` `Success BT/RBT1` | select, valid | OK |
| K-4 | A10 | four check-in properties = first visible option | checkbox (`anyValueOf` skips hidden options) | OK |

## (a) Matrix Case rows with a property no step writes

Every CF and CL row's HubSpot property is written by some step. There are no property gaps. The CL and SS label rows are driven by `dealstage`, `case_status`, Guardian `location` and `specific_home_location`, which are all written; `staffing_status` is never written, by design. What is left are branch gaps, short list:

- **CF-36 commercial pair:** `physician_name__commercial` and `npi_number__commercial` are written, but no W set has a Commercial `n1_what_type_of_insurance`, so the commercial branch is never sent.
- **CF-27 "Confirmed + blank, NA or none = Yes":** no leg covers it.
- **CF-32 and CF-34 "Other with a blank summary":** no leg covers it (the matrix's own open question).
- **CF-43 text branch:** depends on Case `referral_other`, which nothing fills (G5 and R24).

## (b) Date properties

- Every Case date the run writes is HubSpot type `date`; none is `datetime`. That covers `phi_date_of_birth`, both auth period dates, both ASD dates, `phi__policy_holder_dob`, `confirmed_start_date`, `confirmed_reassessment_start_date`, `initial_assessment_bcba_assigned_date` and the `_f` decoys.
- The scripts send ISO `YYYY-MM-DD` strings, not epoch ms. HubSpot takes that form for `date` properties and stores midnight UTC, which is what CF-05 assumes. The 11-25 creates stored these values with source INTEGRATION.
- The walk's `$any` date is today's UTC date. `$dayAhead` (an ISO datetime) is not used on any Case or Guardian edit.

## (c) Enumeration values written (exact internal values; checkbox values joined with `;`)

| property | values the run writes | options in the sandbox |
|---|---|---|
| `phi_gender` | `male`, `female` | `male`, `female` |
| `case_status` | `Warm`, `Cold`, blank | `Warm`, `Cold` |
| `specific_home_location` | all 3 | `Child's House`, `Other Location`, `More Than One Location` |
| `allergies` (radio) | `Confirmed`, `Denial` | same |
| `maladaptive_behaviors__parentguardian` (checkbox) | `Aggression`, `Elopement`, `Mouthing Non Food Itemsth`, `Aggression;Elopement` | 8 options, these spellings exist |
| `severity_level_clinical` | `Level 1`, `Level 2`, `Level 3` | same |
| `initial_auth_tracks` | `Prior Authorization Required`, `No Prior Authorization Required` | same |
| `phi_diagnosis` (radio) | `Yes`, `Other`, `Yes- Down's Syndrome` | `Yes`, `No`, `Unsure`, `Other`, `Yes- Down's Syndrome` (hidden) |
| `insurance_primary` | `Medicaid FFS`, `Other`, `Aetna` | 15 options |
| `insurance_2` | `Cigna`, `Other`, `Medicaid FFS` (resolved) | 13 options |
| `n1_what_type_of_insurance` | `Medicaid FFS`, `Medicaid FFS - CO`, `Medicaid FFS - NJ` | 6 options |
| `service__stateregion_2` | `New York`, `Colorado`, `New Jersey`, blank | 50 full state names |
| `referring_provider_medicaid_id_state` | `NY`, `CO`, `NJ` | 2-letter codes |
| `enter_in_central_reach` (checkbox) | `Yes`, `CDE;Yes`, `Yes;Insurance Card(s)`, `Insurance Card(s)`, blank | `IEP's & Evals`, `CDE`, `Insurance Card(s)`, `Payment Plan`, `Yes` |
| `case_fail` | `Success BT/RBT1`, blank | `Success BT/RBT1`, `Yes`, `Fail Other for BT/RBT1` |
| `ia_signed_by_parentguardian`, `crentered_ongoing_auth` | `Yes` | `Yes` / `Yes`, `No` |
| `dealstage`, `pipeline`, `hubspot_owner_id` | see the rows above | external: pipeline stages, active owners (53599323 is archived) |
| Guardian `location` | `New York`, `Colorado`, `New Jersey` | same 3 |
| Guardian `state_dropdown` | same 3 | 50 names |
| Guardian `how_did_you_hear_about_us_` | `Other`, `Americare` (hidden, resolved) | 14 options, 4 hidden |

`stateregion` and `n97153_approved_assessment_hours_auth_req` are **text**, not enumerations or numbers. The full state names and `Brooklyn` are therefore stored as typed.

## Questions only Zeke can answer

1. **G2: the NYW Guardian left by the stopped W1.** Contact 270731649111 holds the NYW RUN_TAG email, so W1 STOPs before any write. Archive it (a sandbox record made by this run), or change the NYW Guardian email?
2. **G5 / R24: Case `referral_other` (G0-9, still open).** It is a plain property, not a sync. No sandbox Case has it filled, though the 11-25 Guardians hold the text. Options:
   - a) set up a real property sync before W1;
   - b) record CF-43 CO and NJ R1 and NY R2 (UNF-C) as FAIL, with this cause;
   - c) mark those legs NOT PROVEN.
