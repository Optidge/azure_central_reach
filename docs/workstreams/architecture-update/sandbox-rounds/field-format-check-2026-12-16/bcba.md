# BCBA field-format check, 2026-12-16

Read-only check of every property the run writes on the BCBA object (2-72890322) and on the BCBA's workflow-made Contact (0-1). Nothing was written anywhere.

## Sources and method

- **HubSpot sandbox 52311591 (GET only, about 20:00 UTC).** Portal confirmed with `/account-info/v3/details` before any read.
  - `GET /crm/v3/properties/2-72890322` (625 definitions) and `/crm/v3/properties/0-1` (569).
  - `GET /crm/v3/schemas/2-72890322`: primary display `bcba_name`; **required properties `first_name`, `last_name`**.
  - `GET /crm/v3/pipelines/2-72890322`: one pipeline, 855656544.
  - `GET /crm/v3/owners/{id}` for the owners the run writes.
  - `GET /crm/v4/associations/...` labels and limits.
  - A paged GET of all 19 sandbox BCBAs (no names kept).
  - One GET of the 11-25 NY-W BCBA 67394027576.
  - GETs of the 11-25 test Contacts' `phone`, to see which phone forms HubSpot stores.
- **Scripts read in the working tree as they are now.** This includes the builder's in-progress `NAME_TAG` and `definitionProblem` changes. The write list comes from importing `scripts/sandbox/e2e-plan.mjs` and walking every edit of every push in `PUSHES` that targets a BCBA, BCBA 2, hand-made BCBA or `bcbaContact`. That gave 121 edits. Every literal create and push value was then checked against the definitions.
- **CentralReach format.** The run's test values were passed through the deployed readers `src/lib/dates.mjs` `readTextDate` and `src/lib/fieldFormats.mjs` `readPhone`, `readEmail`, `readStateCode` and `readGender`.
- **Matrix.** `D/matrix-v2/bcba.json` (BF-01 to BF-23, BL-01 to BL-17, BK-01 to BK-16, notMapped, openQuestions). `D` = `docs/workstreams/architecture-update`.

## Counts

| Verdict | Rows |
|---|---|
| OK | 46 |
| WILL FAIL | 2 |
| WRONG FORMAT FOR CR | 0 |
| INTENDED BAD | 11 |
| UNSURE | 2 |

## Stop 2: `bcba_name`

- **Definition.** `string` / `text`. calculated false, readOnlyValue false, readOnlyDefinition false. **hasUniqueValue true.** It is the object's primary display property. `full_name` is unique too, but no step writes it.
- **What the HTTP 400 was.** The error was "Cannot set PropertyValueCoordinates ... propertyName=bcba_name". That is HubSpot's unique-value clash message, not a read-only refusal.
  - The 11-25 NY-W BCBA 67394027576 (made before the run cutoff) holds exactly the untagged round-13 value the script sent.
  - Before the fix, the fresh-record check ignored same-name records made before the cutoff (`create-test-records.mjs` fresh-record check, `prop !== "email" && beforeRunCutoff`). HubSpot's uniqueness ignores the cutoff, so the check let the clash through.
  - All 19 sandbox BCBAs (10 set BCBAs and 9 BCBA 2s, all from 11-25) hold untagged names. The BCBA 2 creates would have clashed next.
- **Now (working tree).** `e2e-plan.mjs:104-109` adds `NAME_TAG` = " 1216" to:
  - every set BCBA (`:680`);
  - every BCBA 2 (`:705`);
  - every hand-made BCBA (`:1395`).

  GET check: 0 of 19 sandbox BCBAs hold a name ending " 1216". No BCBA was created after the cutoff: both W1 attempts stopped before the BCBA create, and their set files hold only `guardianContact`. Within the run every tagged name is distinct (round word plus hand-made letter). The builder's `uniqueProblems` (`create-test-records.mjs:394`) and `duplicateUniqueValues` now search for both clashes. **Verdict: OK as tagged.**
- **Is dropping it an option?**
  - HubSpot allows it: `bcba_name` is not in the schema's required properties (`first_name`, `last_name`).
  - The matrix and CentralReach do not need it. BF-06 and BF-07 send FirstName and LastName from `first_name` and `last_name`. BUILD-PLAN row 5.3 removed `bcba_name` from the integration's property list. No matrix row reads `bcba_name`.
  - Dropping it would still leave the record's display name blank. It would also break the scripts' `NAME_PROPERTY` / `NAME_PROPS` lookups, the hand-made name check (`create-test-records.mjs:928`) and the printed plan lines.
  - So keep it, tagged. No workflow fills it from the first and last name: the 11-25 record's `full_name` and `bcba_name` are not first + last.

## Every written property

Abbreviations:

- **Sets:** NYW, COW, NJW, NJB.
- **HM:** hand-made records (H0).
- **Def:** the property definition.
- **calc / ro:** calculated / readOnlyValue.

Unless a row says otherwise, every definition is calc false, ro false, unique false and the property exists.

### Create (W1 `--e2e-sets`, H0 `--e2e-handmade`)

| # | Property | Object | Written in | Value(s) | HubSpot definition | Matrix row and CentralReach rule | Verdict | Fix |
|---|---|---|---|---|---|---|---|---|
| 1 | `bcba_name` | BCBA | W1 BCBA and BCBA 2 of every set; H0 every hand-made BCBA | "… Round <word> 1216"; "… Hand Made <letter> 1216" | string/text, **unique**, primary display | No row; not sent | OK (tagged). Was WILL FAIL untagged: unique clash with 11-25 records | Keep `NAME_TAG`; do not drop |
| 2 | `first_name` | BCBA | W1, H0 | "Zeke"; BCBA 2 "Zara" | string/text, **schema-required** | BF-06: FirstName | OK | — |
| 3 | `last_name` | BCBA | W1, H0 | "Swanson BCBA Azure Test R<N>" (+ " HM <key>" on hand-made records) | string/text, **schema-required** | BF-07: LastName | OK | — |
| 4 | `phone_number` | BCBA | W1 set BCBAs (B3); H0 hand-made BCBAs (from their set) | NYW `+12125551304`; COW `+13035551104 ext 7`; NJW `+19735550604`; NJB `+19735550304` | string/**phonenumber**, custom (not HubSpot-defined): `+<digits>[ ext N]` | BF-17 R1: `readPhone` gives 2125551304, 3035551104, 9735550604, 9735550304 | OK | — (see note d.1) |
| 5 | `email` | BCBA | W1, H0 | Tagged `…_1216@optidge.com` | string/text (not format-checked) | BF-10 fallback, BK-03 | OK | — |
| 6 | `ucaba_email_address` | BCBA | W1, H0 | Same as `email` | string/text | BF-10: PrimaryEmail, lower-cased | OK | — |
| 7 | `personal_email` | BCBA | W1, H0 | Tagged `…bcba_personal_<N>_1216@…` | string/text | BF-11: 138069 | OK | — |
| 8 | `date_of_birth` | BCBA | W1, H0 | NYW "1/15/1990"; COW "Feb 16, 1991"; NJW "3/5/1992"; NJB "1992-04-03"; BCBA 2 "6/1/1988", "1989-07-02", "Aug 3, 1987" | string/**text** (not a date property) | BF-09: `readTextDate` gives 1990-01-15, 1991-02-16, 1992-03-05 (matrix R1 values) and 1992-04-03 | OK | — |
| 9 | `gender_new` | BCBA | W1, H0 | NYW Male, COW Female, NJW Male, NJB Male | enumeration/select: `Male`, `Female` | BF-08: Gender | OK | — |
| 10 | `medicaid_id__ny`, `__nj`, `__co` | BCBA | W1, H0 | AZTNY0013 / AZTNJ0013 / AZTCO0013 (NYW); …0011 (COW); …006 (NJW); …003 (NJB) | string/text | BF-18, BF-19, BF-20: sent as is (matrix R1 values match) | OK | — |
| 11 | `location` | BCBA | W1, H0 | NYW "New York"; COW "Colorado;New York"; NJW and NJB "New Jersey" | enumeration/**checkbox**: New York, New Jersey, Colorado, New Mexico, Virginia | BL-04, BL-05, BL-06 R1 | OK | — |
| 12 | `assign_states` | BCBA | W1, H0 | NYW "Assign NY;Assign NJ"; COW "Assign CO"; NJW and NJB "Assign CO;Assign NJ" | enumeration/checkbox: Assign NY, Assign NJ, Assign CO | BL-07, BL-08 R1 | OK | — |
| 13 | `lba_licensure__ny` | BCBA | W1, H0 | NYW Yes; COW Grad Permit; NJW and NJB No | enumeration/select: Yes, In Process, No, Grad Permit | BL-09, BL-10 R1 | OK | — |
| 14 | `work_status` | BCBA | W1, H0 | NYW Salaried; COW Hourly; NJW Salaried | enumeration/select: Salaried, Hourly | BL-17 R1 | OK | — |
| 15 | `cr_billing_hold_label` | BCBA | W1, H0 | NYW Yes; COW No; NJW No (C-full); NJB blank (not sent) | enumeration/select: Yes, No | BL-16 R1 | OK | — |
| 16 | `hubspot_owner_id` | BCBA | W1, H0 | 161391908 | enumeration/select, external options (owners). Owner GET: 200, active | BF-21: 140495, the owner's three lines | OK | — |
| 17 | `sandbox_test_field` | BCBA | W1, H0 | "true" | bool/booleancheckbox | Record gate (BK-01) | OK | — |
| 18 | `send_to_onboarding` | BCBA | W1 NYW, COW, NJW BCBA create body | "true" | enumeration/**radio**, one option `true` | BK-01 | OK | — |
| 19 | `send_to_credentialing` | BCBA | W1, with row 18 | "Yes" | enumeration/select: Yes, No | BK-01 (sandbox flows still need it) | OK | — |
| 20 | Payor statuses: `ny_medicaid__status`, `ny_cigna__status`, `ny_carelon__status`, `nj_medicaid__status`, `nj_horizon__status`, `enrollment_status__ny_aetna`, `co_medicaid__status`, `co_cigna__status`, `co_carelon__status` | BCBA | W1 set BCBA create (`GATE.payorStatusPlan`, `e2e-plan.mjs:161`) | `ny_medicaid__status` "Credentialing"; all others "Credentialed" | enumeration/select. `ny_medicaid__status` options: Ready for Enrollment, New Enrollment, Affiliation, Application in Process, **Credentialing**. The others include **Credentialed** | BL-11 to BL-15 R1, through payor flow 1925724481 | OK | — |

### W1 decoy PATCHes (`--decoys`, set BCBAs)

| # | Property | Object | Written in | Value(s) | HubSpot definition | Matrix row and CentralReach rule | Verdict | Fix |
|---|---|---|---|---|---|---|---|---|
| 21 | `dob` | BCBA | W1 decoy PATCH (`create-test-records.mjs:514-522`) | "3/9/1975" | string/text | BK-09: never read; DateOfBirth never 1975-03-09 | OK | — |
| 22 | `credentialed_insurances__ny` | BCBA | W1 decoy | First option, "Aetna" | enumeration/checkbox: Aetna, Cigna, Medicaid | BK-09: 134444/5/6/66 stay blank | OK | — |
| 23 | `external_system_id` | BCBA | W1 decoy | "AzT decoy <N>" | string/text | BK-09: CentralReach ExternalSystemId stays the record ID | OK | — |

### Planned bad values at create (H0)

| # | Property | Object | Written in | Value(s) | HubSpot definition | Matrix row and CentralReach rule | Verdict | Fix |
|---|---|---|---|---|---|---|---|---|
| 24 | `first_name` blank | BCBA | H0 **X03-1a** (`e2e-plan.mjs:1270`). `settable` drops "", so the POST has no `first_name` | (absent) | **Schema-required** (`requiredProperties`: `last_name`, `first_name`). HubSpot requires these on every create | BK-07, X03-1 | **WILL FAIL**: HubSpot refuses a create without a required property (HTTP 400). H0 stops at X03-1a and later records are not made. No sandbox BCBA has ever had a blank `first_name` (0 of 19) | Choose before H0 (question 1) |
| 25 | `last_name` blank | BCBA | H0 **X03-1b** (`:1271`) | (absent) | Schema-required | BK-07, X03-1 | **WILL FAIL**: same reason (0 of 19 BCBAs have a blank `last_name`) | As row 24 |
| 26 | `email` | BCBA | H0 EM-BAD-B (`:1348`) | "azure-test-not-an-email" (UCA blank) | string/text: no email check on the BCBA, so it is stored | BK-07: error "Unreadable value: email", no POST | INTENDED BAD (stored) | — |
| 27 | `email` / `ucaba_email_address` | BCBA | H0 NJ-5 (both blank); Q8-4b (UCA "azure-test-not-an-email", email blank) (`:1253`, `:1258`) | Blank is not sent; the bad UCA is stored | string/text | NJ-5, Q8-4b: error, no create | INTENDED BAD (stored) | — |
| 28 | `date_of_birth` | BCBA | H0 DOB-B (blank); DOB-U-B "02/30/1990" (`:1275`, `:1350`) | Blank is not sent; "02/30/1990" is stored | string/text | BK-07: `readTextDate` "02/30/1990" gives unreadable, so the error is raised before the create | INTENDED BAD (stored) | — |
| 29 | `first_name` 101 characters | BCBA | H0 CR-400-B2 (`:1281`) | "Azure Test " × 10, cut to 101 | string/text (limit 65,536) | BK-07 CR-400 candidate 2: CentralReach is expected to refuse | INTENDED BAD (HubSpot stores it) | — |
| 30 | `last_name` with "#" | BCBA | H0 CR-400-B (`:1279`) | "… HM #400" | string/text | BK-07 CR-400 | INTENDED BAD (HubSpot stores it) | — |
| 31 | `ucaba_email_address` | BCBA | H0 PH-CO-B (`:1339`) | "azure-test-not-an-email" (email valid) | string/text | BK-03 INA-B1m: created from `email`, then Inactive | INTENDED BAD (stored) | — |
| 32 | `gender_new` unreadable | BCBA | E3-Q8OPT, record Q8-OPT-B (`:1267`) | Not written: G0-18 is false and the record is held | select Male/Female only, so no unreadable value can be stored | BK-08 Q8-OPT: NOT RUN (plan H3) | INTENDED BAD (correctly dropped) | — |

### Round 2 and check-lane pushes on the BCBA

| # | Property | Object | Written in | Value(s) | HubSpot definition | Matrix row and CentralReach rule | Verdict | Fix |
|---|---|---|---|---|---|---|---|---|
| 33 | `send_to_onboarding` / `send_to_credentialing` | BCBA | E3-ENTER-HM p1, p2, p5; E3-CR400 p1, p2; E5-BACKUP (NJ-B BCBA, PH-NJ-B); E7-SDI p1 (5 SDI BCBAs) | "true" / "Yes"; clears "" (stop rule 2) | As rows 18 and 19 | BK-01, BK-03, BK-04, BK-07 | OK | — |
| 34 | `hs_pipeline_stage` | BCBA | E3-ENTER-HM p4 (SIG-C-B), E7-RULES-c p2 (NY-W), E11-TERM p2-p8 (PH-NY-B, PH-CO-B), and their `$before` restores | 1275697163 Disqualified, 1275697162 Paused, 1363901493 Hired, 1344955697 Terminated, 1344955696 Resigned | enumeration (external, pipeline). All 5 IDs are in pipeline 855656544, the only BCBA pipeline | BK-04 | OK | — |
| 35 | `medicaid_id__*` (`$tag` edits) | BCBA | E4-META, E4-PH, E7-RULES-a/c, E7-SDI p5, E7-OWNER p3, E11-ERR-A p3, E11-TERM, E11-FORCED-LV18 p2, -MAL p3, E13-U23B p1 | Current value + " <tag>" | string/text | BF-18 to BF-20; paired good edits (BK-08) | OK | — |
| 36 | E4-U1W `first_name`, `last_name` | BCBA | W7 E4-U1W p2: NYW, COW, NJW | "Zeke U1"; "… R<N> U1" | text | BF-06, BF-07 R2: + " U1" | OK | — |
| 37 | E4-U1W `personal_email`, `ucaba_email_address` | BCBA | E4-U1W | Tagged `…_1216_u1@optidge.com` | text | BF-10, BF-11 R2 "'_u1' address"; `readEmail` accepts it | OK | — |
| 38 | E4-U1W `medicaid_id__*` | BCBA | E4-U1W | "AZTNY0013 U1" etc. | text | BF-18 to BF-20 R2 | OK | — |
| 39 | E4-U1W `gender_new` | BCBA | E4-U1W | NYW Female; COW Male; NJW `$firstOptionNot` Male, which resolves to "Female" | select | BF-08 R2 | OK | — |
| 40 | E4-U1W `lba_licensure__ny`, `work_status`, `cr_billing_hold_label` | BCBA | E4-U1W | NYW Grad Permit / Hourly / No; COW No / Salaried / Yes; NJW Yes / `$firstOptionNot` Salaried, which resolves to Hourly / Yes | select | BL-09, BL-10, BL-16, BL-17 R2 (all values match) | OK | — |
| 41 | E4-U1W `location`, `assign_states` | BCBA | E4-U1W | NYW "Colorado;New York" / "Assign CO"; COW "New Jersey" / "Assign CO;Assign NJ"; NJW "New York" / "Assign NY;Assign NJ" | checkbox (exact option values) | BL-04 to BL-08 R2 | OK | — |
| 42 | E4-U1W `date_of_birth` | BCBA | E4-U1W | NYW "" (U2-4); COW "Feb 17, 1991"; NJW "3/6/1992" | text | BF-09 R2: blank means CentralReach keeps its date; 1991-02-17; 1992-03-06 | OK | — |
| 43 | E4-U1W `hubspot_owner_id` | BCBA | E4-U1W NYW (B11-4) | 167266469 | Owner GET 200, active | BF-21 R2 | OK | — |
| 44 | `nj_insurance_labels`, `co_insurance_labels` | BCBA | E4-BL6U2 (`:1776`) and its restore (NJW) | "MCD-NJ;Horizon-NJ;Aetna-NJ;Cigna-NJ" and "Aetna-CO;Cigna-CO;Carelon-CO"; restore "MCD-NJ;Horizon-NJ" and "" | checkbox. NJ: MCD-NJ, Horizon-NJ, Aetna-NJ, Cigna-NJ. CO: MCD-CO, Aetna-CO, Carelon-CO, Cigna-CO | BL-11 to BL-13 NJ R2: still not held | OK | — |
| 45 | `ny_insurance_labels`, `co_insurance_labels` | BCBA | E4-CREDRM (`:1783`): NYW, COW | NYW ny ""; COW ny "", co "Aetna-CO;Cigna-CO;Carelon-CO" | checkbox. NY: MCD FFS-NY, Aetna-NY, Cigna-NY, Carelon-NY | BL-11 CO, BL-12 NY, BL-14 CO removed | OK | — |
| 46 | `enrollment_status__ny_aetna` | BCBA | E4-CREDADD (NYW) | "Credentialed" | select (includes Credentialed) | BL-11 NY R2, BL6-U4 | OK | — |
| 47 | `workday_id` | BCBA | E4-WD (NYW 1774195, COW 1391658); E11-ERR-B (COW "") and its restore 1391658; E12-NJWD and E12-WDF-RESTORE (NJW 1938204) | 7 digits starting with 1 | string/text | BF-02 R2 and BK-05 (values match) | OK | — |
| 48 | `workday_id` off format | BCBA | E12-WDF (`:2324`), NJW | "AZT-123" | text: stored | BF-02 NJ: WDF-B sent with warning `workday_id_unexpected_format` | INTENDED BAD (stored) | — |
| 49 | PH-NY-B legs: `email`, `bcba_informed_start_date` | BCBA | E4-PH legs 2, 3, 7, 9 (`:1424`) | Tagged emails; date "2027-01-04" | text; `bcba_informed_start_date` is a **date** property (YYYY-MM-DD) | BK-03 INA-B3b, INA-B4, INA-B5, INA-X1b | OK | — |
| 50 | PH-NY-B `ucaba_email_address` bad | BCBA | E4-PH leg 4 | "azure-test-not-an-email" | text | BK-03 INA-B3c: skip note | INTENDED BAD (stored) | — |
| 51 | PH-NY-B `ucaba_email_address` legs 5, 6 and 10; leg 8 "" | BCBA | E4-PH (`PH_UCA_LEG5` / `PH_UCA_LEG6`, `:1421-1422`) | Mixed case with spaces: "Zeke+BCBA_HM_PHuca_Azure_Test_13@Optidge.com"; **no RUN_TAG** | text (HubSpot stores it) | BK-03 INA-B3, EMAIL-CASE: `readEmail` trims and lower-cases correctly | **UNSURE** | See below the table |
| 52 | `medicaid_id__co` LOOP and restore | BCBA | E5-LOOPB, NYW | "AZTCO0013 LOOP"; `$before` | text | BF-20 NY, BK-13 | OK | — |
| 53 | `cr_billing_hold_label`, `lba_licensure__ny`, `hubspot_owner_id` "" | BCBA | E7-RULES-a (WD-3 Yes; CO-5 Grad Permit; B11-3 owner cleared on NJW); E7-RULES-b (CO-7 Yes; LV-05 Grad Permit then Yes); E12-LINKED X06-1 (Grad Permit then Yes) | Option values | select; owner clear allowed | BL-09, BL-10, BL-16 R2; BF-21 NJ | OK | — |
| 54 | `personal_email` UNF-B and restore | BCBA | E7-UNFB, COW | Tagged `…_unf_1216@…`; `$before` | text | BF-11 CO, BK-12 | OK | — |
| 55 | `hubspot_owner_id` archived owner | BCBA | **E7-OWNER part 2** (`:2084-2096`), NY-W BCBA; the first edit of the part | 53599323 (`GATE.open`, `:226`) | Owner GET: **404 active, 200 with `archived=true`**. The owner is already deactivated | BF-21 NY R2 (E7.5) | **UNSURE** | See below the table |
| 56 | `personal_email` bad | BCBA | E11-ERR-A p2 (B9), NJW | "azure-test-not-an-email" | text: stored | BF-11, BK-08 skip note | INTENDED BAD (stored) | — |
| 57 | `test_record` | BCBA | E11-ERR-A p2 (U-29), COW; restore "" | "true" / "" | bool | BK-02 / U-29 | OK | — |
| 58 | `first_name` blank (NAME-B) | BCBA | **E11-ERR-A p4** (`:2162`), NJW (linked) | "" by PATCH | **Schema-required** property. Whether a PATCH may clear it is not documented and no sandbox record shows it | BF-06 NJ: error "Missing required field: first_name", no CentralReach call | INTENDED BAD, **flag**: if HubSpot refuses to clear a required property, the PATCH gets an HTTP 400 and part 4 STOPs | Question 1 |
| 59 | `date_of_birth` unreadable | BCBA | E11-FORCED-LV18 p1 (BCBA-110, COW); E12-RESTORE `$before` | "02/30/1990" | text: stored | BF-09 CO: skipped, CentralReach keeps 1991-02-17 | INTENDED BAD (stored) | — |
| 60 | `ucaba_email_address` malformed | BCBA | E11-FORCED-LV18-MAL p2 (BCBA-102, NYW); p4 restore | "azure-test-not-an-email"; `$before` | text: stored | BF-10 NY: skipped | INTENDED BAD (stored) | — |
| 61 | `employee_id`, `central_reach_record_link` cleared | BCBA | E12-UNLINK (LV-10 a), NJW | "" | text | BF-03, BF-04 NJ, BK-06 | OK | — |
| 62 | `personal_email` "", `ucaba_email_address` "", `email`, restores | BCBA | E13-BLANK-b (U2-7a); E13-U23B p1 to p3 (U2-3), NYW | "", tagged email, `$before` | text | BF-10 NY, BF-11 NY | OK | — |
| 63 | `gender_new` restore | BCBA | E12-RESTORE (`optionalBefore`) | Nothing: BCBA-098 was dropped (G0-18) | select | BF-08 NJ note | OK (no write) | — |

### Writes on the BCBA's workflow-made Contact (0-1)

| # | Property | Object | Written in | Value(s) | HubSpot definition | Matrix row and CentralReach rule | Verdict | Fix |
|---|---|---|---|---|---|---|---|---|
| 64 | `address` | Contact | E4-MANB7 legs 1 and 2 (NYW, COW, NJW, `:1818`); E5-B7C (NJB, `:1859`) | "1304 Azure BCBA St" (+ " U1"), "1104 … St" (+ " U1"), "604 … St", "304 … St" | string/text (readOnlyDefinition only; the value is writable) | BF-12: AddressLine1 | OK | — |
| 65 | `apartment` | Contact | E4-MANB7 leg 1, E5-B7C, E13-MANB7 (`:2391`, "") | "Apt 13B", "Apt 11B", "Apt 6B", "Apt 3B", "" | text | BF-13: AddressLine2; a clear clears it | OK | — |
| 66 | `city` | Contact | E4-MANB7 leg 1, E5-B7C | New York, Denver, Newark | text | BF-14 | OK | — |
| 67 | `state_dropdown` | Contact | E4-MANB7 leg 1, E5-B7C | "New York", "Colorado", "New Jersey" | enumeration/select (exact options; the same list as BCBA `state_home`) | BF-15: `readStateCode` gives NY, CO, NJ | OK | — |
| 68 | `zip` | Contact | E4-MANB7 leg 1, E5-B7C | "10003", "80203", "07103" | **string**/text, so the leading zero is kept | BF-16 (NJ-14 zero kept) | OK | — |
| 69 | `phone` | Contact | E4-MANB7 leg 1 ("+1 212.555.1304", "303-555-1104 ext 7", "(973) 555-0604"); leg 3 X07b-2 "(212) 555-0144"; E5-B7C "(973) 555-0304" | Free forms | string/**phonenumber, HubSpot-defined**: stores any form. Proven: 11-25 Contacts hold "+1 212.555.1004", "303-555-0804 ext 7", "212-555-1003 x12" and "(303) 555-0803" as written | BF-17 R2: `readPhone` gives 2125551304, 3035551104, 9735550604, 2125550144, 9735550304 | OK | — |

Not written by any step that runs:

- E4-MANB7P (phone "555-01", MAN-B7 leg 5) is a dropped push (plan section 11).
- HELD-RECORD-FIRST and HELD-WORKDAY-ESID are held.
- E11-FORCED-LV25 is held.
- E4-DUPWD and HM-DUPWD-B are dropped.
- U-26 is an approved exception.
- `employee_phone` is calculated and ro: true, and no script writes it.

### Row 51: untagged PH-NY-B addresses

- **The issue.** HubSpot accepts the value, and CentralReach gets it trimmed and lower-cased as BK-03 expects. But it breaks the plan rule that every run email carries RUN_TAG (plan section 2). It could match a record made before the cutoff if a workflow copies `ucaba_email_address` to `email` (the "Work Email Becomes Primary" flow, `e2e-plan.mjs:668` comment), and from there to the Contact. It could also clash with a CentralReach employee holding that address.
- **What would settle it.** A Contact search on the address, which is a POST and was not run.
- **Fix.** Put `_1216` into `PH_UCA_LEG5` / `PH_UCA_LEG6`, for example `…_Azure_Test_13_1216@Optidge.com`. The test is about case and spaces, not the address.

### Row 55: archived owner 53599323

- **The issue.** HubSpot normally refuses an owner ID that is not active. No read can settle it, short of the write.
- **The plan already allows for it.** "HubSpot refuses the write -> UNIT-ONLY (exception), no retry" (`e2e-plan.mjs:2088-2093`).
- **But the push loop has no catch.** `create-test-records.mjs` around :1592 throws on the 400. The part stops at its first edit, so the Case C10 leg after it is not written either. That is another HTTP 400 stop.
- **Fix.** Either accept that stop as the planned UNIT-ONLY outcome, or mark both B11 and C10 deactivated-owner legs UNIT-ONLY now (question 2).

## (a) Matrix BCBA rows never written by a step (coverage only)

- **Written only by the integration or the system, by design:**
  - BF-01 and BF-05: `hs_object_id`.
  - BF-03 and BF-04: the integration fills them; the script only clears them at LV-10 a.
  - BF-22: the form is set by the integration.
  - BF-23: the write-back properties.
  - BL-01 to BL-03: always sent.
- **Never written, on purpose:** BF-17 `employee_phone`. It is calculated and read-only, so it is fed by `phone_number` at create (B3) and by the Contact `phone` (MAN-B7).
- **Written only through the payor flow from status properties, never directly at create:** BL-11 to BL-15. Direct label writes happen only in the E4-BL6U2 and E4-CREDRM removal legs.

No real gap: every matrix property a test can set is written by at least one step.

## (b) Date properties

| Property | Type | Sent as | Note |
|---|---|---|---|
| `date_of_birth` (BCBA) | string/text | The typed text ("1/15/1990", "Feb 16, 1991", "3/5/1992", "1992-04-03", "02/30/1990") | Not a HubSpot date, so no epoch or ISO conversion. The integration's `readTextDate` converts it (results above). |
| `dob` (decoy) | string/text | "3/9/1975" | Never read |
| `bcba_informed_start_date` | **date** | "2027-01-04" (YYYY-MM-DD; HubSpot stores midnight UTC) | Only PH-NY-B leg 2 |

There is no datetime property on the BCBA writes. `final_confirmed_start_date_1` does not exist on the BCBA and is written only on BT/RBTs.

## (c) Enumeration and multi-select values

All values are exact, case-sensitive and `;`-joined. Each matches an option in the sandbox:

- `ny_insurance_labels`: `MCD FFS-NY`, `Aetna-NY`, `Cigna-NY`, `Carelon-NY`.
- `co_insurance_labels`: `MCD-CO`, `Aetna-CO`, `Carelon-CO`, `Cigna-CO`.
- `nj_insurance_labels`: `MCD-NJ`, `Horizon-NJ`, `Aetna-NJ`, `Cigna-NJ`.
- `credentialed_insurances__ny` (decoy): `Aetna`, `Cigna`, `Medicaid`.
- `location`: `New York`, `New Jersey`, `Colorado`, `New Mexico`, `Virginia`.
- `assign_states`: `Assign NY`, `Assign NJ`, `Assign CO`.
- `lba_licensure__ny`: `Yes`, `In Process`, `No`, `Grad Permit`.
- `work_status`: `Salaried`, `Hourly`.
- `cr_billing_hold_label`: `Yes`, `No`.
- `gender_new`: `Male`, `Female`. The archived `gender` (calculated, lower-case options) is never written.
- `send_to_onboarding`: radio, `true`.
- `send_to_credentialing`: `Yes`, `No`.
- `inactive`: radio, `Inactive`. Never written by a script.
- `sandbox_test_field` and `test_record`: bool, `true` / `false`.
- Payor statuses:
  - `ny_medicaid__status` uses `Credentialing`; the others use `Credentialed`.
  - `ny_cigna__status` also has `⚠️Do Not Enroll`.
  - `ny_medicaid__status` is the only one spelled `Ready for Enrollment` (lower-case "for"). No script writes it.
- Contact `state_dropdown`: full state names; `New York`, `Colorado` and `New Jersey` are used.

## (d) Phone fields

1. **BCBA `phone_number`.** A custom phonenumber property; HubSpot checks the format (`+<country><digits>` or `… ext N`, W1 stop 1). Every value the run sends matches `HUBSPOT_PHONE_FORMAT` (`e2e-plan.mjs:860`). The builder's `definitionProblem` (`create-test-records.mjs:353`) applies the check to any non-HubSpot-defined phonenumber property. **Still unproven by a successful write:** 0 of the 19 sandbox BCBAs has ever held `phone_number`. The first W1 BCBA create is the first proof. The 555 numbers have a valid US layout (area code and exchange start 2-9).
2. **BCBA `employee_phone`.** A calculated, read-only phonenumber property that mirrors the Contact `phone`. It is never written. The integration reads it through `readPhone`, which drops `+1` and ` ext N`.
3. **Contact `phone`.** A HubSpot-defined phonenumber property that stores free text in any form. Every MAN-B7 and B7-C form is safe, as the 11-25 Contacts show.

## Cross-entity notes

These are outside the BCBA scope, but they decide whether W1 and H0 run:

- **BT/RBT required properties.** The BT/RBT schema (2-72890325) also requires `first_name` and `last_name`. H0 record **X04-3b** (BT/RBT, `last_name` blank) will fail in the same way as X03-1a and X03-1b.
- **Primary display names.** The BT/RBT primary display is `bt_name` (unique). It is already tagged.
- **NY-W Guardian Contact from W1 attempt 2.** Contact 270731649111 (created 19:36 UTC, after the cutoff, tagged email) still exists. Because an email match always STOPs the fresh-record check, a W1 re-run will STOP on it unless it is reused or archived first. The attempt-1 Guardian 270840800258 did not answer the GET as JSON.
- **Association limits on the Case.** The Case to BCBA labels 223 (IA), 229 (RE) and 247 (Supervising) have a limit of 1 per Case. The create associations respect that. Any U1 label swap must remove before it adds.

## Re-check after the builder finished (same day)

I re-read `e2e-plan.mjs` and `create-test-records.mjs` after the builder finished, then ran the edit walk and the value checks again.

- **Push edits.** The 121 BCBA and BCBA-Contact push edits are identical to the earlier walk.
- **Create values.** Every create value still passes the definitions.
- **What the new pre-flight still does not catch.**
  - It skips blank values, and it does not read the schema's required properties. So X03-1a and X03-1b (rows 24 and 25) still reach HubSpot with no `first_name` or `last_name`, and still WILL FAIL at H0.
  - It does not check push legs. So rows 55 (archived owner) and 58 (NAME-B) can still stop a push with an HTTP 400.
- **Format-only fix (Zeke has approved these).** Tag `PH_UCA_LEG5` and `PH_UCA_LEG6` with `_1216` (row 51); `e2e-plan.mjs:1421-1422` is unchanged. The legs test case and spaces, so the meaning does not change.
- **Changes that would change meaning.** Rows 24, 25, 55 and 58 are not format fixes; see the questions below.
- **Contact `phone`, confirmed from its definition.** fieldType `phonenumber` with `hubspotDefined: true`, unlike the BCBA's custom `phone_number`. The 11-25 Contacts store "+1 212.555.1004", "303-555-0804 ext 7", "212-555-1003 x12" and "(212) 555-1001" exactly as written.

## Questions only Zeke can answer

1. **X03-1a, X03-1b (and BT/RBT X04-3b), and NAME-B.** HubSpot makes `first_name` and `last_name` required on BCBA and BT/RBT records, so a record cannot be created with either name blank. Choose one:
   - a) Create each record with both names, then clear the name by a PATCH just before Send to Onboarding. This works only if HubSpot lets an update clear a required property, which is the same unknown NAME-B already depends on; if HubSpot refuses, that leg STOPs.
   - b) Mark X03-1a, X03-1b and X04-3b NOT RUN, with "HubSpot requires the name at create": BK-07 for blank names becomes unit only.
   - Either way they must leave the H0 command line, or H0 stops at X03-1a and the hand-made records after it are not made.

   Recommendation: b) for the creates. Keep NAME-B as planned and accept that it may stop.
2. **E7-OWNER.** Owner 53599323 is already archived. Should the run try the write, knowing a refusal stops E7-OWNER part 2 before the Case C10 leg (the planned UNIT-ONLY outcome)? Or should both deactivated-owner legs be marked UNIT-ONLY now and dropped from the push?
