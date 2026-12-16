# BT/RBT field-format check, 2026-12-16

Read-only check of every property the run writes on the BT/RBT object (2-72890325) and on the BT/RBT's workflow-made Contact (0-1), against the sandbox 52311591 property definitions and the matrix `D/matrix-v2/bt.json`.

## How it was checked

- **HubSpot definitions:** `GET /crm/v3/properties/2-72890325` and `/0-1` (sandbox confirmed as 52311591 first), and `GET /crm/v3/pipelines/2-72890325`. No writes.
- **Values:** pulled from the plan module, not re-typed:
  - `createValues()` / `handmadeProps()` for every set and H0 hand-made BT/RBT body;
  - every `PUSHES` edit whose target is `bt1`, `bt2`, `bt1Contact`, `bt2Contact` or a hand-made BT/RBT.
- **Re-run after the builder finished (orchestrator update):** the BT/RBT create bodies and push edits are byte-identical to the first pass. Only the BCBA/BT name tag changed, and it was already in place.
- **Write door:** each body and push prop map was run through `writeViolations`, `employeeCreateEntryProblems`, `workflowOwnedViolations` and `createRequirementProblems`. Nothing was refused.
- **Uniqueness and collisions (search, read-only):**
  - Every planned `bt_name` and BT/RBT `email` was searched on the BT/RBT object.
  - The same emails, and the U1 `_u1` emails, were searched on Contacts.
- **Mirror and format evidence (GET):**
  - legacy BT/RBT records 67037268070, 67048799131, 67197081363, 67196993621, 67208455469 and 67208375838, with their Contacts;
  - today's NY-W Guardian Contact 270731649111;
  - legacy Cases 68493177375 and 68722613564 (date property).
- **CentralReach side:**
  - `src/lib/dates.mjs` `readTextDate`;
  - `src/lib/fieldFormats.mjs` `readPhone`, `readStateCode` and `readGender`;
  - `src/mappings/employees/buildEmployeePayload.mjs:331-364`;
  - `src/lib/placeholderActivation.mjs:55`.

Key definitions (BT/RBT 2-72890325 unless stated):

| Property | Type / fieldType | Notes |
|---|---|---|
| first_name, last_name, email, home_apt, workday_id, external_system_id, employee_id, central_reach_link_to_rt_rbt, the five work-address parts | string/text | writable; email is not unique and has no format check |
| bt_name | string/text | **hasUniqueValue = true** |
| date_of_birth | string/text | writable (not a sync on the sandbox record) |
| location | enumeration/checkbox | New York, New Jersey, Colorado, New Mexico, Virginia |
| bt_rbt_type | enumeration/select | RBT, BT, `BT to RBT` (**hidden**) |
| send_to_onboarding | enumeration/radio | `true`, `NA` |
| send_to_credentialing | enumeration/select | Yes, No |
| entered_in_centralreach | enumeration/radio | Yes, `Yes - Generic`, `No- Made Inactive` |
| bt_to_rbt_path | enumeration/select | Yes |
| sandbox_test_field, test_record | bool | true / false |
| final_confirmed_start_date_1 / _2, everified_submission_date | date/date | |
| hs_pipeline_stage | select | one pipeline, 822050166 Hiring Process; all 6 stage IDs the plan uses exist |
| gender | enumeration/select, **calculated** | male, female; label "Gender - Employee" |
| employee_phone | phonenumber, calculated | mirror |
| street_home, location_city, state_home, postal_code_home | calculated | mirrors |
| Contact `phone` | phonenumber, **hubspotDefined** | no strict format check (see row C5) |
| Contact `gender_employee` | enumeration/select | male, female; label "Gender - Employee" |
| Contact `gender` | string/text | label "Gender Meta" (Facebook Ads) |
| Contact `state_dropdown` | enumeration/select | full state names |
| Contact address, city, zip | text | |

## Verdict counts

| Verdict | Rows |
|---|---|
| OK | 50 |
| INTENDED BAD | 14 |
| WRONG FORMAT FOR CR | 1 (C9, BT-088) |
| UNSURE | 1 (P22, `BT to RBT`) |
| WILL FAIL | 0, as the working tree stands now. Row B3 `bt_name` would have failed without the 12/16 NAME_TAG fix. |

## A. Create bodies

W1 `--e2e-sets` (NYW/COW/NJW/NJB bt1 and bt2) and H0 `--e2e-handmade`.

| # | Property | Object | Written in | Value(s) / shape | HubSpot definition | Matrix row / CR format | Verdict | Fix |
|---|---|---|---|---|---|---|---|---|
| B1 | first_name | BT/RBT | W1, H0 | Jane (bt1, hand-made), Jill (bt2) | text | TF-05 FirstName | OK | - |
| B2 | last_name | BT/RBT | W1, H0 | `<surname> Azure Test R<N>`; hand-made `... R<N> HM <key>` | text | TF-06 LastName | OK | - |
| B3 | bt_name | BT/RBT | W1, H0 | `<first> <surname> Azure Test Round <Word> 1216`; hand-made `... Hand Made <letter> 1216` | text, **unique** | not read by src (CR gets first + last name) | OK (with NAME_TAG) | Already fixed (e2e-plan.mjs:106-109, 715, 1399). Search: no record holds any tagged name. Each untagged set name is held by exactly 1 pre-cutoff record, so the old values would have got a 400 on every set BT/RBT create. All 24 planned names are distinct. |
| B4 | email | BT/RBT | W1, H0 | `bt_azure_test_<N>_1216@`, `bt2_...`, `bt_hm_<letter>_..._1216@` | text | TF-09 PrimaryEmail; readEmail lower-cases | OK | None of the 24 is held by a BT/RBT or a Contact (search). The matrix text says `bt_azure_test_<round>`: the `_1216` tag is only a shape change. |
| B5 | date_of_birth | BT/RBT | W1, H0 | `2/20/1992`, `5/12/1995`, `1993-03-21`, `1996-06-13`, `Apr 6, 1994`, `Jul 14, 1997` | text | TF-07 DateOfBirth YYYY-MM-DD; readTextDate gives 1992-02-20 ... 1997-07-14 | OK | - |
| B6 | home_apt | BT/RBT | W1, H0 | `Apt <N>C` | text | TF-12 AddressLine2 | OK | - |
| B7 | location | BT/RBT | W1, H0 | `New York`, `Colorado`, `New Jersey`; LV-32a `New Jersey;New York` | checkbox, options match exactly | TF-20 form, TLB-04 to TLB-12 | OK | - |
| B8 | bt_rbt_type | BT/RBT | W1, H0 | `BT` (bt1, NJB bt2), `RBT` (W bt2) | select | TLB-07 to TLB-12 (upper-cased, BT/RBT) | OK | - |
| B9 | street_address__work_, apartment__work, city__work_, state__work_, postal_code__work_ | BT/RBT | W1, H0 | `<N>05 Work Plaza`, `Suite <N>`, city, `NY`/`CO`/`NJ`, `10005` / `80205` / `07105` | text | TF-17: 133819 = `1305 Work Plaza, Suite 13, New York, NY 10005` etc.; leading zero kept (text) | OK | - |
| B10 | sandbox_test_field | BT/RBT | W1, H0 | `true` | bool | TK-02 | OK | - |
| B11 | send_to_onboarding | BT/RBT | W1 (W-set bt1; COW/NJW bt2), H0 (U2-3b-T, LV-32a) | `true` | radio true/NA | TK-01 | OK | - |
| B12 | send_to_credentialing | BT/RBT | same as B11 | `Yes` | select Yes/No | TK-01 (the flow 1927972219 branch) | OK | - |
| B13 | final_confirmed_start_date_1 / _2 | BT/RBT | W1 NYW bt2 (_1), COW bt2 (_2); H0 SDI-*-BT, INS-C2-T (_1) | `2027-01-04` | date | TF-21; src: "filled is enough" (placeholderActivation.mjs:55), so a future date is fine | OK | ISO YYYY-MM-DD is accepted on a date property (legacy Case `ongoing_auth_period_start_date` 2026-11-01 stored by INTEGRATION). |
| B14 | email blank | BT/RBT | H0 X04-3a | `""` (not sent: `settable` skips blanks) | text | TK-13 | INTENDED BAD | - |
| B15 | last_name blank | BT/RBT | H0 X04-3b | `""` | text | TK-13 | INTENDED BAD | - |
| B16 | email malformed | BT/RBT | H0 Q8-4b-T | `azure-test-not-an-email` | text (stored, no check) | TK-13 Q8-4b: readEmail unreadable, error before create | INTENDED BAD | Note: the Contact workflow cannot make a Contact from it (workflow error, not a script 400). |
| B17 | date_of_birth blank | BT/RBT | H0 DOB-T | `""` | text | TK-13 | INTENDED BAD | - |
| B18 | date_of_birth unreadable | BT/RBT | H0 R20-T | `azure-test-not-a-date` | text (stored) | TK-13: readTextDate unreadable | INTENDED BAD | - |
| B19 | last_name `#400` | BT/RBT | H0 CR-400-T | `... R13 HM #400` | text | CR-400 (BK-07 leg): CentralReach is expected to refuse | INTENDED BAD | HubSpot stores it. Whether CentralReach really answers 400 is a CentralReach question, not a format one. |
| B20 | first_name 101 chars | BT/RBT | H0 CR-400-T2 | `Azure Test ` x 10, cut to 101 | text (limit 65,536) | CR-400 candidate 2 | INTENDED BAD | - |
| B21 | work address blank at create | BT/RBT | H0 SDI-PAU-BT | five `""` (not sent) | text | R51: 133819 not sent | OK | - |

## B. Decoy PATCHes

W1 `--decoys`, on each set's bt1.

| # | Property | Object | Written in | Value | HubSpot definition | Matrix / CR | Verdict | Fix |
|---|---|---|---|---|---|---|---|---|
| D1 | bt_to_rbt_path | BT/RBT | W1 decoy | `Yes` (`options[0]`) | select [Yes] | TK-12: never read | OK | - |
| D2 | external_system_id | BT/RBT | W1 decoy | `AzT decoy <N>` | text | TK-12, TF-01: never read; ExternalSystemId = record ID | OK | - |

## C. Round 2 push legs on the BT/RBT record

Not covered by the new pre-flight.

| # | Property | Object | Written in (step / push / part / leg) | Value(s) | HubSpot definition | Matrix row / CR format | Verdict | Fix |
|---|---|---|---|---|---|---|---|---|
| P1 | send_to_onboarding + send_to_credentialing | BT/RBT | W2 E3-ENTER-W p2 (NYW bt2); H1 E3-ENTER-HM p1-p2; H2 E3-CR400 p1-p2; W12 E5-BACKUP p1 (NJB bt1); S1 E7-SDI p1-p2 (SDI-*-BT, INS-C2-T); W28 E13-BLANK-SRC p2 (LV-31-T) | `true` / `Yes` | radio / select | TK-01 | OK | - |
| P2 | send_to_onboarding clear (stop rule 2) | BT/RBT | E3-ENTER-HM p2-p3, E3-CR400 p3 | `""` | radio | stop rule 2 | OK | - |
| P3 | apartment__work | BT/RBT | W5 E4-META (NYW bt1, UW-1); W13 E5-LOOP / -RESTORE (NYW bt2) | `$tag E4`, `Suite 13 LOOP`, `$before` | text | TK-17, TK-18 (133819) | OK | - |
| P4 | first_name / last_name U1 | BT/RBT | W7 E4-U1W p2, all 6 W | `Jane U1` / `Jill U1`; `... R<N> U1` | text | TF-05, TF-06 | OK | - |
| P5 | home_apt U1 | BT/RBT | E4-U1W p2 | `Apt <N>C U1` | text | TF-12 | OK | - |
| P6 | location U1 | BT/RBT | E4-U1W p2 | NYW to `Colorado`, COW to `New Jersey`, NJW to `New York` | checkbox | TLB-04 to TLB-12 Round 2 | OK | - |
| P7 | bt_rbt_type U1 | BT/RBT | E4-U1W p2 | BT and RBT swapped | select | TLB-07 to TLB-12 | OK | - |
| P8 | work address U1 | BT/RBT | E4-U1W p2 | `1305 Work Plaza U1`, `Suite 13 U1`, `New York U1`, `CO`, `10006` (COW `NJ 80206`; NJW `NY 07106`, zero kept) | text | TF-17 Round 2: identical joined strings | OK | - |
| P9 | email U1 | BT/RBT | E4-U1W p2 | `<addr>_u1@...` | text | TF-09 Round 2 | OK | No Contact or BT/RBT holds any `_u1` address (search). |
| P10 | date_of_birth U1 | BT/RBT | E4-U1W p2 | NYW bt1 `""` (U2-5); NYW bt2 `5/13/1995`; COW `1993-03-22`, `1996-06-14`; NJW `Apr 7, 1994`, `Jul 15, 1997` | text | TF-07 Round 2: 1995-05-13 ...; blank sends back the CR date | OK | - |
| P11 | workday_id | BT/RBT | W9 E4-WD p1 (NYW bt1 `2602941`), p2 (COW bt1 `2572936`); W27 E12-NJWD (NJW bt1 `2847316`); W22 E11-RESTORE-B (`2572936`); W25 E12-LINKED p2 U-37 restore (`2602941`) | 7 digits starting 2 | text | TF-18: 148668 as is | OK | Needs P1 SU-9 PASS (script guard), as planned. |
| P12 | workday_id off-format | BT/RBT | W22 E11-ERR-B p1, U-34 (COW bt1) | `651237` | text (stored) | TF-18: sent with the warning workday_id_unexpected_format | INTENDED BAD | - |
| P13 | workday_id blank | BT/RBT | E12-LINKED p2, U-37 (NYW bt1) | `""` | text | TF-18, TK-15: 148668 kept | OK | - |
| P14 | home_apt `$tag` probes | BT/RBT | CO-14a, E48, E48x, E7c1-3, E7S, E11h, E11p8, E11, E11p, E11ta, E11t2, E11r, E11q, E13s | `<current value> <tag>` | text | AddressLine2 probes | OK | - |
| P15 | final_confirmed_start_date_1 / _2 | BT/RBT | W11 E4-ACT p2 (NYW bt1 _1, U2-3b-T _2, LV-32a _1); W30 E13-SIG p2 (NJW bt1 _1) | `2027-01-04` | date | TF-21, TK-06, TK-07 | OK | - |
| P16 | final_confirmed_start_date_2 clear | BT/RBT | E4-ACT p3 (U2-3b-T, INA-X1) | `""` | date (a clear is allowed) | TK-06: a cleared date never deactivates | OK | - |
| P17 | location two states | BT/RBT | W14 E7-RULES-a p2: CO-20 (COW bt1), NJ-7 (NJW bt1) | `Colorado;New York`, `New Jersey;New York` | checkbox | TK-16 | OK | - |
| P18 | entered_in_centralreach | BT/RBT | W14 E7-RULES-c p2, BR12 (NYW bt1) | `Yes - Generic`, `No- Made Inactive`, `""` | radio: exact option strings, including `No-` with no space | TK-10 | OK | - |
| P19 | location BR12 | BT/RBT | E7-RULES-c p2 | `Colorado;New Jersey`, then `$before` (Colorado) | checkbox | TK-10 (T2) | OK | - |
| P20 | hs_pipeline_stage | BT/RBT | S1 E7-SDI p1 (INS-C2-T to 1299798140); W20 E11-R89 p1 (1263122062), p4 (1216507227); W21 E11-ERR-A p2 (1299798140), E11-RESTORE-A p3 (1275661880), p4 (1299798139); W30 E13-SIG p1 (1263175081), p3 (1263122062) | stage IDs | select; all exist in the only pipeline 822050166 | TK-07, TK-09, TF-21 | OK | - |
| P21 | everified_submission_date | BT/RBT | E11-R89 p2 (U2-3b-T) | `2027-01-04` | date | TK-09 (flow 1925710511 to Hired) | OK | - |
| P22 | bt_rbt_type `BT to RBT` | BT/RBT | W25 E12-LINKED p3, TL3 U1d (NJW bt1) | `BT to RBT` | select; the option exists but is **hidden** | TK-16: unmapped_bt_rbt_type warning (src upper-cases, not BT/RBT) | UNSURE | The push-time `settable` passes it, since the option is listed. HubSpot normally accepts hidden option values by API, but no sandbox record has ever held it (search: 0), so it is not proven. Settled by the first write; if refused, E12-LINKED part 3 stops after U1c. Low risk. |
| P23 | bt_rbt_type blank | BT/RBT | E12-LINKED p3 U1c, then p4 `$before` | `""` / prior value | select | TK-16 | OK | - |
| P24 | location blank | BT/RBT | E12-LINKED p2, X06-2 (NJW bt2), then `$before` | `""` | checkbox | TK-16 X06-2 | OK | - |
| P25 | test_record | BT/RBT | W21 E11-ERR-A p2 (COW bt2), E11-RESTORE-A p2 | `true` / `""` | bool | TK-11 | OK | - |
| P26 | first_name blank | BT/RBT | W22 E11-ERR-B p1, X04-3 update leg (NJW bt2); restore `Jill U1` | `""` | text | TF-05: error, no CentralReach write | INTENDED BAD | - |
| P27 | date_of_birth 2-digit year | BT/RBT | W23 E11-FORCED-LV18 p1, BT-084 (NJW bt1); W24 E12-RESTORE `$before` | `01/05/90` | text (stored) | TF-07: readTextDate gives "unreadable" for 2-digit years (dates.mjs:46-47), so skip and name the property | INTENDED BAD | - |
| P28 | email malformed | BT/RBT | W23 E11-FORCED-LV18-MAL p2, BT-078 (NYW bt2); p4 restore `$before` | `azure-test-not-an-email` | text (stored) | TF-09: skipped, CentralReach keeps the `_u1` address | INTENDED BAD | - |
| P29 | employee_id, central_reach_link_to_rt_rbt clear | BT/RBT | W26 E12-UNLINK (NJW bt1) | `""` | text | TF-02, TF-03 (LV-10 a) | OK | - |
| P30 | email blank | BT/RBT | W28 E13-BLANK-SRC p3 (U2-3b-T), p5 restore | `""` | text | TK-15: CentralReach keeps the primary email | INTENDED BAD | - |
| P31 | work address all five blank | BT/RBT | W29 E13-T6BLANK (NJW bt2), E13-T6RESTORE `$before` | `""` x 5 | text | TF-17: 133819 cleared, then restored | INTENDED BAD | - |

## D. BT/RBT Contact (0-1) legs

`bt1Contact` / `bt2Contact`, found through the BT/RBT association.

| # | Property | Object | Written in | Value(s) | HubSpot definition | Matrix row / CR format | Verdict | Fix |
|---|---|---|---|---|---|---|---|---|
| C1 | address | Contact | W10 E4-MCT1 (MC-T leg 1); W15 E7-MCT2 (NYW, K5) | `1303 / 1103 / 603 Azure BT St`; `... U1` | text | TF-11 via street_home | OK | - |
| C2 | city | Contact | E4-MCT1 | New York, Denver, Newark | text | TF-13 via location_city | OK | - |
| C3 | state_dropdown | Contact | E4-MCT1 | `New York`, `Colorado`, `New Jersey` | select (exact names) | TF-14: state_home mirror, readStateCode name to code | OK | - |
| C4 | zip | Contact | E4-MCT1; E7-MCT2 (COW `80205`, NJW `07108`) | `10004`, `80204`, `07104` | text (zero kept) | TF-15 | OK | - |
| C5 | phone | Contact | E4-MCT1; E7-MCT2 (COW); W21 E11-RESTORE-A `$before` | `212-555-1303 x12`, `(303) 555-1103`, `001 973 555 0603`, `001 303 555 1123` | phonenumber, **hubspotDefined** | TF-16: readPhone drops ` x12` and the `001` prefix, giving 2125551303 / 3035551103 / 9735550603 / 3035551123 | OK | The strict `+<digits>` check that refused BCBA `phone_number` is not applied to the default Contact `phone`. Evidence: Guardian Contact 270731649111 stored `(212) 555-1301` today; legacy BT/RBT Contacts stored the `x12` and parens forms, and their `employee_phone` mirror copied the raw text. The `001 ...` form is not individually proven. Do not reformat: the plain forms are the test (decision 46). |
| C6 | phone `12345` | Contact | W21 E11-ERR-A p2, U-39 (NJW bt1Contact) | `12345` | phonenumber (lenient, as C5) | TF-16: readPhone unreadable, so skipped and employee_phone named | INTENDED BAD | HubSpot is expected to store it (no strict check), but the form is not individually proven. |
| C7 | gender_employee | Contact | E4-MCT1 | `female`, `male`, `female` | select male/female (lower case matches) | TF-08: this is the source of the BT/RBT `gender` mirror (readGender gives Female/Male) | OK | - |
| C8 | gender | Contact | E4-MCT1 | `female` / `male` | text ("Gender Meta", Facebook Ads) | feeds nothing on the BT/RBT | OK | Harmless; kept as written. |
| C9 | gender (BT-088) | Contact | W23 E11-FORCED-LV18 p1, MC-T leg 4 (COW bt2Contact), `$g018 contactGender` | `unspecified-x` | text: HubSpot stores it, so no 400 | TF-08 CO-W, TK-14 BT-088: expects skip, last_sync_error names `gender`, CentralReach Gender unchanged | **WRONG FORMAT FOR CR** | See finding 1 below. |
| C10 | gender restore | Contact | W24 E12-RESTORE p1 `$before`, optionalBefore | prior value (blank) | text | - | OK | - |
| - | date_of_birth (`--e2e-contact-dob`) | Contact | not run: E2E_BTRBT_DOB_VIA_CONTACT is unset (not in `.env` or `local.settings.json`), so the DOB goes on the record | - | - | - | n/a | - |

### Finding 1: BT-088 writes the wrong Contact property

The leg writes Contact `gender`, the free-text Facebook "Gender Meta" property. That property does not feed the BT/RBT `gender` mirror. Why:

- The mirror is a calculated **enumeration select** (male / female, label "Gender - Employee"). It matches Contact `gender_employee` exactly in type, label and options. A HubSpot property sync cannot copy a text property into a select.
- The repo's own record-first table says so: `build-chat-4-record-first-and-nj-labels-2026-11-25.md:66-67` maps `gender_employee` to `gender`, and "gender (text) ... left out".
- The 11-25 run sheet (E2E-RUN-SHEET-2026-11-25.md:361) already said to write `gender_employee` too "if the pre-check shows that property feeds the BT/RBT gender".

What will happen in the run:

- The CO-W BT/RBT 2 mirror stays blank. Its Contact gets no MC-T leg 1.
- The integration sees no gender change and does not skip.
- The paired `home_apt` edit lands, but the BT-088 expectation (last_sync_error names `gender`) will FAIL or be NOT PROVEN.
- Nothing stops: HubSpot accepts the write.

`gender_employee` is a male/female select, so no unreadable value can be stored in the real source either. This is the same situation as BCBA `gender_new` (BCBA-098, already NOT RUN).

Fix options. Both change what the leg means, so they are Zeke's call:

- **a)** Set `GATE.g018.contactGender = false` (e2e-plan.mjs:222). BT-088 is then dropped with its paired edit and printed NOT RUN, like CASE-045 and BCBA-098. TF-08 CO-W and TK-14 BT-088 become NOT RUN (q8SkipBadField unit test only).
- **b)** Keep the leg and accept it as NOT PROVEN.

What settles the source without a write: the sandbox BT/RBT property `gender` settings screen (sync source). The data cannot settle it: on all 10 sandbox BT/RBTs with a gender, the Contact's `gender` and `gender_employee` are equal.

## E. Pushes with BT/RBT edits that the plan does not run

| Push | Status |
|---|---|
| E4-DUPWD (HM-DUPWD-T) | dropped (section 11) |
| E6-G4 (G-4) | dropped (section 11) |
| E8-SETUP and E9-RESTORE (NJW bt1 first_name LV-42) | next-morning tail dropped |
| HELD-RECORD-FIRST, HELD-WORKDAY-ESID | held, no props |

G-4, U-44 and HM-DUPWD-T are not in the H0 `--only` list, so they are never created.

## F. Extra lists

### (a) Matrix BT/RBT rows whose HubSpot property no step writes

These are coverage notes only.

| Row | Why nothing writes it |
|---|---|
| TF-01, TF-04 | hs_object_id (system) |
| TF-02, TF-03 | the integration writes these; the script only clears them in E12-UNLINK |
| TF-10 | no property |
| TF-19 | active_cases_count; workflow-owned by design |
| TLB-01 to TLB-03 | always sent, no property |
| `inactive` (TK-07, TK-08) | workflows only, by design |

### (b) Date properties

| Property | Type | Sent as | CR side | Status |
|---|---|---|---|---|
| BT/RBT `date_of_birth` | text | typed text forms: `M/D/YYYY`, `YYYY-MM-DD`, `Mon D, YYYY`; bad legs `01/05/90`, `azure-test-not-a-date`, `""` | readTextDate converts to YYYY-MM-DD | fine |
| final_confirmed_start_date_1 / _2, everified_submission_date | date | ISO `2027-01-04` (not epoch ms) | activation only checks "filled" | proven to be accepted on a date property (B13) |
| Contact `date_of_birth` | - | not written (switch off) | - | - |

### (c) Enumeration values: exact, case-sensitive internal values

| Property | Values written |
|---|---|
| location | `New York`, `Colorado`, `New Jersey`, `Colorado;New York` (CO-20), `New Jersey;New York` (NJ-7, LV-32a), `Colorado;New Jersey` (BR12, T2), `""` |
| bt_rbt_type | `BT`, `RBT`, `""`, `BT to RBT` (hidden: P22) |
| send_to_onboarding | `true`, `""` |
| send_to_credentialing | `Yes` |
| entered_in_centralreach | `Yes - Generic`, `No- Made Inactive`, `""` |
| bt_to_rbt_path | `Yes` |
| sandbox_test_field, test_record | `true`, `""` |
| Contact `gender_employee` | `male`, `female` |
| Contact `state_dropdown` | `New York`, `Colorado`, `New Jersey` |
| hs_pipeline_stage | the IDs in P20 |

All of these match the sandbox options.

## Notes outside BT/RBT scope

- The first stopped W1 Guardian Contact (270840800258) now returns 404. The second, 270731649111, still exists with the NY-W Guardian email.
- On a third W1 run, the Case checker should expect the fresh-record check to STOP on that Guardian email, since an email match is never ignored.
- MANB7 is the BCBA Contact (BCBA checker).
