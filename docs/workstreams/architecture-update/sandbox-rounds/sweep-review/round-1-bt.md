# Round 1 BT/RBT review (blind)

Reads: HubSpot sandbox 52311591, object 2-72890325 batch read + Contact batch read, 2026-12-17T02:18:29Z; per-record property history 02:19:35Z. CentralReach: byExternalSystemId lookup, employee GET, labels GET, metadata GET, 2026-12-17T02:18:43Z. Read only. IDs and roles only.

Keys: HS id / CR id.
NY-W-1 69162020141 / 5428697 (BT). NY-W-2 69150092123 / 5428956 (RBT).
CO-W-1 69173279105 / 5428699 (BT). CO-W-2 69152281494 / 5428696 (RBT).
NJ-W-1 69145505121 / 5428702 (BT). NJ-W-2 69162793858 / 5428703 (RBT).

## Verdicts

| row | record key | verdict | evidence (HS / CR, read UTC) |
|---|---|---|---|
| TF-01 | bt\|NY-W-1, NY-W-2, CO-W-1, CO-W-2, NJ-W-1, NJ-W-2 | PASS | CR ExternalSystemId = HS record ID on all six (lookup by that ID returns exactly the one employee each). HS external_system_id decoy ("AzT decoy ...") on the three BT/RBT 1 is not in CR ExternalSystemId. 02:18:43Z |
| TF-01 | bt\|NJ-B-1 | NOT RUN | CR create is at W12; HS has no employee_id; CR lookup by HS ID returns none |
| TF-02 | six W records | PASS | HS employee_id = CR ContactId on all six; property history: one write each, sourceType INTEGRATION (02:19:35Z) |
| TF-02 | bt\|NJ-B-1 | NOT RUN | as TF-01 |
| TF-03 | six W records | PASS | HS central_reach_link_to_rt_rbt = https://members.centralreach.com/#contacts/details/?id=<ContactId> on all six; one INTEGRATION write each |
| TF-04 | six W records | PASS | CR metadata 138703 = https://app.hubspot.com/contacts/52311591/record/2-72890325/<HS id> on all six |
| TF-05 | six W records | PASS | HS first_name / CR FirstName: Jane (BT/RBT 1), Jill (BT/RBT 2) match on all six |
| TF-06 | six W records | PASS | CR LastName = HS last_name, ends "Azure Test R13" (NY), "R11" (CO), "R6" (NJ) |
| TF-07 | six W records | PASS | HS 2/20/1992 -> CR 1992-02-20; 5/12/1995 -> 1995-05-12; 1993-03-21 and 1996-06-13 unchanged; Apr 6, 1994 -> 1994-04-06; Jul 14, 1997 -> 1997-07-14 |
| TF-08 | six W records | PASS | Contact gender_employee -> BT/RBT gender -> CR Gender: NY-W-1 male -> Male; NY-W-2 female -> Female; CO-W-1 female -> Female; CO-W-2 male -> Male; NJ-W-1 male -> Male; NJ-W-2 female -> Female |
| TF-08 | bt\|NJ-B-1 | NOT RUN | not created (W12); HS gender male is on the record, no CR employee |
| TF-09 | six W records | PASS | HS email = CR PrimaryEmail on all six (bt_azure_test_<round> / bt2_azure_test_<round> pattern) |
| TF-10 | six W records | PASS | CR metadata 138069 not filled on all six; no HS property holds it |
| TF-11 | six W records | PASS | HS mirror street_home blank; CR AddressLine1 blank (nothing expected) |
| TF-12 | six W records | PASS | HS home_apt "Apt 13C" / "Apt 11C" / "Apt 6C" = CR AddressLine2 on both records of each set |
| TF-13 | six W records | PASS | HS location_city blank; CR City blank |
| TF-14 | six W records | PASS | HS state_home blank; CR StateProvince blank |
| TF-15 | six W records | PASS | HS postal_code_home blank; CR ZipPostalCode blank |
| TF-16 | six W records | PASS | HS employee_phone (and Contact phone) 212-555-1307/1308, 303-555-1107/1108, 973-555-0607/0608 -> CR PhoneCell 2125551307/1308, 3035551107/1108, 9735550607/0608 (10 digits) |
| TF-17 | six W records | PASS | HS five work-address parts -> CR metadata 133819: "1305 Work Plaza, Suite 13, New York, NY 10005" (NY pair), "1105 Work Plaza, Suite 11, Denver, CO 80205" (CO pair), "605 Work Plaza, Suite 6, Newark, NJ 07105" (NJ pair) |
| TF-18 | six W records | PASS | HS workday_id blank (history: blank, no write); CR metadata 148668 not filled; ExternalSystemId = record ID; create status success |
| TF-19 | six W records | NOT PROVEN | HS active_cases_count is blank on all six (matrix expected 1 on BT/RBT 1 from the Active Cases Sync); CR 147882 blank. HS and CR agree, but no non-blank value was ever sent, so the mapping is not proven, and the expected count of 1 never reached HubSpot |
| TF-20 | NY-W-1/2, CO-W-1/2, NJ-W-1/2 | NOT PROVEN | CR employee GET exposes no contact form field (no key matching "form"); needs Zeke's screen look (CO-W-1, NY-W-1) as the matrix states; other branches unit-only |
| TF-21 | NY-W-1 | PASS | HS no start dates; CR isActive false (M05 hard gate) |
| TF-21 | NY-W-2 | PASS | HS final_confirmed_start_date_1 filled; CR isActive true. (Whether the date was in the create body or added later is not distinguishable from this read; the record was entered at E3-ENTER-W part 2.) |
| TF-21 | CO-W-1 | PASS | HS no dates; CR isActive false |
| TF-21 | CO-W-2 | PASS | HS final_confirmed_start_date_2 filled; CR isActive true |
| TF-21 | NJ-W-1, NJ-W-2 | PASS | HS no dates; CR isActive false on both |
| TF-21 | bt\|NJ-B-1 | NOT RUN | not created (W12) |
| TLB-01 | six W records | PASS | CR labels include All Employees (1052618) on all six |
| TLB-02 | six W records | PASS | CR labels include Clinical (1052643) on all six |
| TLB-03 | six W records | PASS | CR labels include Behavior Technician/ RBT (1131825) on all six |
| TLB-04 | CO-W-1, CO-W-2 | PASS | HS location Colorado; CR CO Employee (1107687) present on both; absent on NY and NJ records |
| TLB-05 | NY-W-1, NY-W-2 | PASS | HS location New York; CR NY Employee (1132655) present on both; absent on CO and NJ |
| TLB-06 | NJ-W-1, NJ-W-2 | PASS | HS location New Jersey; CR NJ Employee (1107686) present on both; absent on CO and NY |
| TLB-07 | CO-W-1 | PASS | HS BT + Colorado; CR Behavior Technician CO (1132650) present; absent on CO-W-2 |
| TLB-08 | NY-W-1 | PASS | HS BT + New York; CR Behavior Technician NY (1052630) present; absent on NY-W-2 |
| TLB-09 | NJ-W-1 | PASS | HS BT + New Jersey; CR Behavior Technician NJ (1132652) present; RBT NJ not on it |
| TLB-10 | CO-W-2 | PASS | HS RBT + Colorado; CR RBT CO (1107692) present |
| TLB-11 | NY-W-2 | PASS | HS RBT + New York; CR RBT NY (1052631) present |
| TLB-12 | NJ-W-2 | PASS | HS RBT + New Jersey; CR RBT NJ (1132651) present; Behavior Technician NJ not on it |
| TLB-06, TLB-09 | bt\|NJ-B-1 | NOT RUN | not created (W12) |
| TK-01 | six W records | PASS (source not read) | each record: HS send_to_onboarding true + send_to_credentialing Yes + sandbox_test_field true; one CR employee found by External System ID; HS last_sync_status success, last_sync_error blank. The first-run source (hubspotWorkflow) is an App Insights read, not done here |
| TK-01 | bt\|NJ-B-1 | NOT RUN | create is at W12 (E5.3 a) |
| TK-01 | bt\|NJ-B-2 | PASS (observation) | no send_to_onboarding, no send_to_credentialing; no CR employee, no employee_id, no sync status. Expected: no create. The no-signal rule itself stays unit-only |
| TK-03 | six W records | PASS (create half) | ExternalSystemId = HS record ID, as TF-01. The "after Round 2 updates" half is a later read |
| TK-04 | six W records | PASS | HS workday_id blank, CR 148668 not filled, HS last_sync_status success on all six |
| TK-05 | six W records | PASS (create half) | CR lookup by External System ID returns exactly one employee per HS record; employee_id written once. The U-38 duplicate-message leg is Round 2 |
| TK-06 | six W records | PASS (Round 1 create legs) | no-date records CR isActive false: NY-W-1, CO-W-1, NJ-W-1, NJ-W-2. Date-filled records CR isActive true: NY-W-2, CO-W-2. The fill/clear legs are E4.8 (later) |
| TK-12 | NY-W-1, CO-W-1, NJ-W-1 | PASS | HS external_system_id = "AzT decoy 13/11/6"; CR ExternalSystemId = record ID; role labels equal the set for type and location (TLB rows). bt_to_rbt_path was blank on the six, so no value to compare |
| TK-13 | handmade\|DOB-T (69163413283) | PASS | HS last_sync_status error, last_sync_error "Missing required field: date_of_birth" (names the property, no value); no employee_id; CR lookup by HS ID returns none |
| TK-13 | handmade\|R20-T (69162026392) | PASS | HS error "Unreadable date: date_of_birth"; no employee_id; CR none |
| TK-13 | handmade\|Q8-4b-T (69142139487) | PASS | HS error "Unreadable value: email"; no employee_id; CR none |
| (no BT matrix row) | handmade\|CR-400-T2 (69148341176) | PASS (negative create) | HS last_sync_status error, last_sync_error "CentralReach rejected the employee create (400). Fields: FirstName. Codes: ValidationException, Custom."; no employee_id; CR lookup none. Note: this error came back from CentralReach (a call was made), unlike TK-13 where no CR call is expected; no matrix Round 1 row covers it |
| TK-18 | six W records | PASS (partial) | HS history: the integration wrote employee_id, central_reach_link_to_rt_rbt, last_sync_status, last_sync_error (blank), last_sync_hash; sandbox promote workflow (AUTOMATION_PLATFORM) wrote centralreach_updates_only. A second last_sync_hash write (21:10:39-21:10:47Z) sits on five records (see NOT PROVEN); CR 140495 (Care Coordinator) not filled on all six. Loop check beyond this needs the App Insights window |
| TK-19 | six W records | PASS | HS centralreach_updates_only = true on all six; history: set 15-20 s after the ID write by AUTOMATION_PLATFORM (e.g. NY-W-1 employee_id 20:57:01Z, box 20:57:21Z) |
| TK-02, TK-20, TK-21 | n/a | NOT RUN | UNIT-ONLY in the matrix |

## Records expected to have no CentralReach record (confirmed)

CR lookup by HS ID returns none, no employee_id, no sync status: NJ-B-1 (69143068965, create at W12), NJ-B-2 (69143725908, no send signal), and the set-up BT/RBTs LV-31-T, SDI-PAU-BT, SDI-DISQ-BT, SDI-DIS-BT, SDI-CL-BT, SDI-2C-BT, INS-C2-T. Out of scope but read: CR-400-T (CR 5429410), U2-3b-T (CR 5429067), LV-32a (CR 5429085) exist in CR, all isActive false with ExternalSystemId = HS ID.

## FAILs

None.

## NOT PROVEN

- TF-19 (active_cases_count): HubSpot count is blank on all six BT/RBTs, CR 147882 blank. Nothing non-blank was sent, so the mapping is unproven. The matrix expected 1 on BT/RBT 1 (Primary BT 1 of a Warm Case) and HubSpot never held it; check the Case association / Active Cases Sync in set-up.
- TF-20 (contact form): not in the CR employee GET; needs Zeke's screen look.
- TK-01 first-run source: needs App Insights.
- TK-18 no-loop: only the HubSpot history was read; a second last_sync_hash write (21:10:39-21:10:47Z) exists on NY-W-1, CO-W-1, CO-W-2, NJ-W-1, NJ-W-2 with no change in status or error. Not matched to a cause here (likely the gender update from the Contact edit); confirm in App Insights.
- NJ-B-1 rows: NOT RUN until W12.
