# Round 1 Case review (blind, medium effort)

Reads (GET only, plus HubSpot batch-read POST): HubSpot sandbox 52311591 deals (0-3), Guardian contacts, BCBA and BT associations and names; CentralReach `GET /contacts/client/{id}`, `/contacts/{id}/metadata`, `/contacts/{id}/labels` (no-cache), `byExternalSystemId` for 10 HubSpot IDs. CR read time: 2026-12-17T02:19Z (labels read about 4.5 h after the last sync write, so past the 150 s settle). HubSpot read at about 02:15-02:25Z the same night. IDs and roles only; no names, emails, phones or dates of birth.

Records read: Cases NY-W 69996994949 / CR 5428936, CO-W 70014014118 / CR 5428980, NJ-W 70015477580 / CR 5429027, NJ-B 70006892054 (no CR record), hand-made CO-30 70006117696, X01-4 70018264922, X01-4b 69992194733, X01-4c 70008904483, X01-4d 70000183955, G-5 70004776106. Not read (no Round 1 row names them): later-step hand-mades WALK-C, SDI-*, LV-31-C, and the BCBA/BT hand-mades.

## Record setup (all three set Cases)

| check | record key | verdict | evidence |
|---|---|---|---|
| Stage | case\|NY-W, CO-W, NJ-W | PASS | HS dealstage NY 1213681739 (Initial Assessment), CO 1348616086 (Pending IA Auth), NJ 1278121498 (First Three Days); pipeline default; matches the Round 1 stages. Stage labels in CR agree (CL rows) |
| Guardian association | case\|NY-W, CO-W, NJ-W | PASS | HS: exactly one Contact on each Case: NY 270870561363, CO 270850476186, NJ 270855625786 (the guardian\|set records); Case sync props guardian_first_name/last_name/email/phone filled |
| One CR client, ExternalSystemId = HubSpot ID | case\|NY-W, CO-W, NJ-W | PASS | CR contact externalSystemId equals the HS ID on each; `byExternalSystemId` returns the same contactId (5428936 / 5428980 / 5429027); isActive true |
| Write-back | case\|NY-W, CO-W, NJ-W | PASS | HS client_id_number = CR contactId (5428936 / 5428980 / 5429027); central_reach_link_to_client = members.centralreach.com/#contacts/details/?id=<same>; last_sync_status success; last_sync_error blank; last_sync_at 2026-12-16T21:26:55Z / 21:36:52Z / 21:44:58Z; sandbox_test_field true; Entered contains Yes (NY "Yes", CO "CDE;Yes", NJ "Yes;Insurance Card(s)") |

## Field rows (CF)

Evidence format: HS value / CR value. All three sets judged unless stated.

| row | record key | verdict | evidence |
|---|---|---|---|
| CF-01 ContactForm | case\|NY-W, CO-W, NJ-W | NOT PROVEN | The CR client GET and metadata hold no form key and the form list is not in the API; the "Public Client Intake Form" cannot be read. The matrix itself relies on a screen look by Zeke (NY) and the create call log (CO, NJ), neither readable here |
| CF-02 ExternalSystemId | case\|NY-W, CO-W, NJ-W | PASS | HS hs_object_id 69996994949 / 70014014118 / 70015477580 = CR externalSystemId, same values |
| CF-03 Client ID + link write-back | case\|NY-W, CO-W, NJ-W | PASS | See Record setup. client_id_number and link filled, status success |
| CF-04 Legal name | case\|NY-W, CO-W, NJ-W | PASS | HS phi_first_name__cloned_ / phi_last_name end R13 / R11 / R6 = CR firstName / lastName, same; dealname (CR Azure Test R13/R11/R6) appears nowhere in CR |
| CF-05 Date of birth | case\|NY-W, CO-W, NJ-W | PASS | HS 2016-01-15 / 2017-02-16 / 2018-03-17 = CR 2016-01-15T00:00:00Z / 2017-02-16T00:00:00Z / 2018-03-17T00:00:00Z (midnight UTC) |
| CF-06 Gender | case\|NY-W, CO-W, NJ-W | PASS | HS male / female / male = CR Male / Female / Male |
| CF-07 Primary email | case\|NY-W, CO-W, NJ-W | PASS | HS Case email (Guardian sync) = CR primaryEmail, identical on each (set 13 / 11 / 6) |
| CF-08 Guardian names | case\|NY-W, CO-W, NJ-W | PASS | HS guardian_first_name / guardian_last_name = CR guardianFirstName / guardianLastName, identical ("... R13/R11/R6" / Swanson) |
| CF-09 Mailing address | case\|NY-W, CO-W, NJ-W | PASS | HS street_address / home_apt / location_city / postal_code = CR addressLine1 / addressLine2 / city / zipPostalCode: NY 1301 Azure Test St / Apt 13A / New York / 10001; CO 1101 ... / Apt 11A / Denver / 80201; NJ 601 ... / Apt 6A / Newark / 07101 |
| CF-10 State | case\|NY-W, CO-W, NJ-W | PASS | HS stateregion NY / CO / NJ = CR stateProvince NY / CO / NJ |
| CF-11 Cell phone | case\|NY-W, CO-W, NJ-W | PASS | HS "(212) 555-1301" / "+1 303.555.1101" / "(973) 555-0601" = CR 2125551301 / 3035551101 / 9735550601 |
| CF-12 Care Coordinator | case\|NY-W, CO-W, NJ-W | PASS | HS owner 161391908 (owners read-back: first Zeke, last Swanson, email zeke@optidge.com) = CR 138851 three lines "Zeke / Swanson / zeke@optidge.com" on all three. Workflow coordinator props (care_coordinator_*, decoy) not sent |
| CF-13 IA BCBA | case\|NY-W, CO-W, NJ-W | PASS | HS IA BCBA (223) holder on each Case = BCBA record 69142448385 / 69147402156 / 69150686502 (first+last R13/R11/R6) = CR 131314 same name; Potential IA BCBA / Previous IA holders not included |
| CF-14 RE BCBA | case\|NY-W, CO-W, NJ-W | PASS | HS RE BCBA (229) holder 69140816047 / 69173749115 / 69172659874 (BCBA2 R13/R11/R6) = CR 144602 same name |
| CF-15 Supervising BCBA | case\|NY-W | PASS | HS Supervising (247) holder licensure NY = Yes (not Grad Permit) = CR 131308 "<BCBA name> BCBA LBA" |
| CF-15 | case\|CO-W | PASS | HS Supervising (247) holder 69147402156 has lba_licensure__ny = Grad Permit and no Grad Permit Supervisor (151) link; typed supplier "Azure Test Supervising 11" present on the Case = CR 131308 blank (field not sent, as the row says) |
| CF-15 | case\|NJ-W | PASS | HS holder licensure NY = No = CR 131308 "<BCBA name> BCBA LBA" |
| CF-16 Grad Permit Holder | case\|NY-W, NJ-W | PASS | Not a Grad Permit holder (Yes / No); CR 136052 blank |
| CF-16 | case\|CO-W | PASS | HS holder licensure Grad Permit; CR 136052 = "<BCBA name R11> Grad Permit Holder" |
| CF-17 BT #1 | case\|NY-W, CO-W, NJ-W | PASS | HS Primary BT 1 (238) holder (69162020141 / 69173279105 / 69145505121) = CR 131313 same name only; Potential BT 1 (242) holders (the BT 2 records) not appended |
| CF-18 BT #2 | case\|NY-W, CO-W, NJ-W | PASS | HS Primary BT 2 (240) holder (69150092123 / 69152281494 / 69162793858) = CR 138092 same name |
| CF-19 Work Schedule #1 | case\|NY-W, CO-W, NJ-W | PASS | HS work_schedule_details = CR 132304, identical ("AzT 13/11/6 Sched 1 Mon-Fri 9-12") |
| CF-20 Work Schedule #2 | case\|NY-W, CO-W, NJ-W | PASS | HS btrbt_work_schedule_2_details = CR 138093, identical |
| CF-21 Client Availability | case\|NY-W, CO-W, NJ-W | PASS | HS finalized_client_service_hours_post_assessment = CR 126209, identical text; no hours total appended |
| CF-22 Total Assigned Hours | case\|NY-W, CO-W, NJ-W | PASS | HS 10+6 / 7+4 / 14+6 = CR 16 / 11 / 20 |
| CF-23 Approved Auth Hours | case\|NY-W, CO-W, NJ-W | PASS | NY track Prior Auth, req hours 8 -> CR 8; CO track No Prior Auth, ia_hours_from_the_ia 6 (req hours field holds 8) -> CR 6; NJ Prior Auth, 8 -> CR 8 |
| CF-24 Auth Period | case\|NY-W, CO-W, NJ-W | PASS | HS 2026-11-01..2027-04-30 / 2026-12-01..2027-05-31 / 2027-01-01..2027-06-30 = CR "11/01/2026 - 04/30/2027" / "12/01/2026 - 05/31/2027" / "01/01/2027 - 06/30/2027"; the _f twins (2030-01-01) not used |
| CF-25 Service Location Address | case\|NY-W | PASS | HS Child's House: home parts = CR 137697 "1301 Azure Test St Apt 13A" line break "New York NY 10001" |
| CF-25 | case\|CO-W | PASS | HS Other Location: service parts (200 Service Rd / Suite 11 / Denver / Colorado / 80202) = CR "200 Service Rd Suite 11" line break "Denver CO 80202" |
| CF-25 | case\|NJ-W | PASS | HS More Than One Location: home parts = CR "601 Azure Test St Apt 6A" line break "Newark NJ 07101" |
| CF-26 Service Location Address 2 | case\|NY-W, CO-W | PASS | HS service_address__other is filled on both but the location is not More Than One; CR 138091 blank |
| CF-26 | case\|NJ-W | PASS | HS service_address__other "300 Second Site Ave, Newark NJ 07106" = CR 138091 same |
| CF-27 Known Allergies | case\|NY-W, CO-W, NJ-W | PASS | HS Confirmed + "AzT 13 peanuts" -> CR same; CO Denial (explain text present) -> CR "None"; NJ Confirmed + "AzT 6 peanuts" -> CR same |
| CF-28 Comorbid | case\|NY-W, CO-W, NJ-W | PASS | HS = CR 132303, identical |
| CF-29 Maladaptive | case\|NY-W, CO-W, NJ-W | PASS | HS Aggression / Elopement / "Mouthing Non Food Itemsth" = CR 126207 same |
| CF-30 Severity digit | case\|NY-W, CO-W, NJ-W | PASS | HS Level 2 / 1 / 3 = CR 2 / 1 / 3 |
| CF-31 Important info - Parent | case\|NY-W, CO-W, NJ-W | PASS | HS = CR 138378, identical |
| CF-32 Primary Insurance | case\|NY-W, CO-W, NJ-W | PASS | HS Medicaid FFS / Other + summary "AzT 11 other carrier" / Aetna = CR Medicaid FFS / "AzT 11 other carrier" / Aetna |
| CF-33 Primary Insurance ID | case\|NY-W, CO-W, NJ-W | PASS | HS insurance_id_1 = CR 131316, identical (AZT-13/11/6-INS1) |
| CF-34 Secondary Insurance | case\|NY-W, CO-W, NJ-W | PASS | HS Cigna / Other + summary "AzT 11 other carrier 2" / Cigna = CR same; n2_what_type_of_insurance not used |
| CF-35 Secondary Insurance ID | case\|NY-W, CO-W, NJ-W | PASS | HS insurance_id_2 = CR 144601, identical |
| CF-36 Referring Physician + NPI | case\|NY-W, CO-W, NJ-W | PASS | n1 type Medicaid FFS (NY) / Medicaid FFS - CO / Medicaid FFS - NJ: Medicaid pair "<physician_name> <npi_number>" = CR 131151 "Dr AzT 13 Medicaid 1000000013" / "...11 Medicaid 1000000011" / "...6 Medicaid 1000000006"; the commercial pair (2000000013 etc.) not sent |
| CF-37 Referring Physician Medicaid ID | case\|NY-W, CO-W, NJ-W | PASS | HS ID + state NY/CO/NJ = CR 141233 "AZTMCD0013 NY" / "AZTMCD0011 CO" / "AZTMCD006 NJ" |
| CF-38 Diagnosis | case\|NY-W, CO-W, NJ-W | PASS | HS Yes + "AzT 13 dx note" / Other + "AzT 11 dx note" / "Yes- Down's Syndrome" + "AzT 6 dx note" = CR "Yes-F84.0, AzT 13 dx note" / "Other, AzT 11 dx note" / "Yes- Down's Syndrome, AzT 6 dx note" |
| CF-39 ASD date | case\|NY-W, CO-W, NJ-W | PASS | HS 2025-03-10 / 04-10 / 05-10 = CR 03/10/2025 / 04/10/2025 / 05/10/2025 |
| CF-40 ASD date Medicaid FFS NY | case\|NY-W, CO-W, NJ-W | PASS | HS 2025-04-11 / 05-11 / 06-11 = CR 04/11/2025 / 05/11/2025 / 06/11/2025 |
| CF-41 Policyholder Name | case\|NY-W, CO-W, NJ-W | PASS | HS policy_holder_name = CR 138090, same value on all three sets |
| CF-42 Policyholder DOB | case\|NY-W, CO-W, NJ-W | PASS | HS 1985-06-20 = CR 06/20/1985 on all three |
| CF-43 Referral Source | case\|NY-W | PASS | HS referral_source blank, Guardian other___hear_about_us_ blank; CR 126222 blank (row expects blank) |
| CF-43 | case\|CO-W, NJ-W | PASS | HS referral_source Other + referral_other "AzT 11 / AzT 6 referral other" (Case copy matches Guardian other___hear_about_us_, so the workflow copy ran) = CR 126222 same text |
| CF-44 HubSpot link | case\|NY-W, CO-W, NJ-W | PASS | CR 138702 = https://app.hubspot.com/contacts/52311591/record/0-3/ + 69996994949 / 70014014118 / 70015477580 |

## Label rows (CL) and staffing rows (SS)

CR labels held (read 2026-12-17T02:19Z), by label ID. NY-W: 1052619, 1052656, 1082499, 1121491, 1125427, 1142656, 1156743. CO-W: 1052619, 1052657, 1125427, 1132648, 1142656, 1156743. NJ-W: 1052619, 1052646, 1052656, 1125427, 1132637, 1132647, 1156746. HS: case_status Warm on all; staffing_status 97151 Services (NY, CO), Staffed 97153 (NJ); specific_home_location Child's House / Other Location / More Than One Location.

| row | record key | verdict | evidence |
|---|---|---|---|
| CL-01 All Clients | case\|NY-W, CO-W, NJ-W | PASS | 1052619 held on all three |
| CL-02 NY Client | case\|NY-W, CO-W, NJ-W | PASS | HS location New York: 1082499 held on NY-W; absent on CO-W, NJ-W (as the row says) |
| CL-03 CO Client | case\|NY-W, CO-W, NJ-W | PASS | HS location Colorado: 1132648 held on CO-W only |
| CL-04 NJ Client | case\|NY-W, CO-W, NJ-W | PASS | HS location New Jersey: 1132647 held on NJ-W only |
| CL-05 Active Client | case\|NY-W, CO-W, NJ-W | PASS | HS case_status Warm; 1125427 held on all three |
| CL-06 In-Active Client | case\|NY-W, CO-W, NJ-W | PASS | 1121488 absent on all three |
| CL-07 Active Client IA | case\|NY-W, CO-W, NJ-W | PASS | IA stages NY, CO: 1142656 held; NJ (First Three Days): absent |
| CL-08 Initial Assessment | case\|NY-W, CO-W, NJ-W | PASS | stage 1213681739: 1121491 held on NY-W only |
| CL-09 Pending IA Auth | case\|NY-W, CO-W, NJ-W | PASS | stage 1348616086: 1052657 held on CO-W only |
| CL-10 IA In Process | case\|NY-W, CO-W, NJ-W | PASS | 1082206 absent on all three (no Case on that stage) |
| CL-11 IA Complete | case\|NY-W, CO-W, NJ-W | PASS | 1132634 absent on all three |
| CL-12 Pending Ongoing Auth | case\|NY-W, CO-W, NJ-W | PASS | 1121490 absent on all three |
| CL-13 Service Ready | case\|NY-W, CO-W, NJ-W | PASS | 1132635 absent on all three |
| CL-14 Restaffing- Paused (no BT) | case\|NY-W, CO-W, NJ-W | PASS | 1052664 absent on all three |
| CL-15 Ongoing | case\|NY-W, CO-W, NJ-W | PASS | stage 1278121498 (First Three Days): 1052646 held on NJ-W; absent on NY-W, CO-W |
| CL-16 First three days | case\|NY-W, CO-W, NJ-W | PASS | 1132637 held on NJ-W only |
| CL-17 Ongoing- 2nd BT needed | case\|NY-W, CO-W, NJ-W | PASS | 1132638 absent on all three |
| CL-18 Restaffing-BCBA Needed | case\|NY-W, CO-W, NJ-W | PASS | 1052663 absent on all three |
| CL-19 Reasessment | case\|NY-W, CO-W, NJ-W | PASS | 1132640 absent on all three |
| CL-20 Discharged | case\|NY-W, CO-W, NJ-W | PASS | 1052647 absent on all three |
| CL-21 Paused | case\|NY-W, CO-W, NJ-W | PASS | 1052650 absent on all three |
| CL-22 Home | case\|NY-W, CO-W, NJ-W | PASS | Child's House: 1052656 held; Other Location: absent; More Than One Location: held |
| SS-01 Pending 97151 Services | case\|NY-W, CO-W, NJ-W | PASS | HS staffing_status not Pending 97151 on any; 1156742 absent on all three |
| SS-02 97151 Services | case\|NY-W, CO-W, NJ-W | PASS | HS 97151 Services on NY-W, CO-W: 1156743 held; NJ-W (Staffed 97153): absent |
| SS-03 Staffed 97153 | case\|NY-W, CO-W, NJ-W | PASS | HS Staffed 97153 on NJ-W: 1156746 held; absent on NY-W, CO-W |
| SS-04 X 97153 | case\|NY-W, CO-W, NJ-W | PASS | 1156747 absent on all three (no hand-add yet) |
| SS-05 Retired values | case\|NY-W, CO-W, NJ-W | NOT RUN | Round 1 cell is "Not applicable"; no set Case holds a retired value (the removal leg is unit-only per the row) |
| SS-06 Lead / blank values | case\|NY-W, CO-W, NJ-W | NOT RUN | Round 1 cell is "Not applicable"; no Round 1 Case holds a lead value |
| SS-07 No staffing label on Paused/Discharged/Disqualified/Closed Lost | case\|NY-W, CO-W, NJ-W | NOT RUN | Round 1 cell is "Not applicable"; none of the three is on those stages |

## Checks (CK)

| row | record key | verdict | evidence |
|---|---|---|---|
| CK-01 Webhook create | case\|NY-W, CO-W, NJ-W | PASS | HS: unlinked-then-entered Cases now hold Entered containing Yes, sandbox_test_field true, client_id_number and link filled, last_sync_status success; CR: one client each with ExternalSystemId = HS ID. Not read: the Azure log line that names the source (hubspotWorkflow) and "one create" count; the HS+CR pair is consistent with one create each |
| CK-03 Create missing a required field | handmade\|CO-30\|deal (70006117696) | PASS | HS last_sync_status error, last_sync_error "Missing required field: phi_date_of_birth" (date of birth blank); CR `byExternalSystemId` 70006117696 returns no client. Note: Entered in CentralReach reads blank now, so the HS read does not show who cleared it; the error naming the property is present |
| CK-03 X02-1 / X02-2 legs | n/a | NOT RUN | Matrix: Required in HubSpot; CentralReach never receives a blank (Zeke 12/16); unit-only |
| CK-04 Cleanup stages skipped | handmade\|X01-4, X01-4b, X01-4c, X01-4d (deals 70018264922 / 69992194733 / 70008904483 / 70000183955) | NOT PROVEN | HS stages 1383894301 / 1383894303 / 1383894302 / 1332962645 (the four Cleanup stages); CR `byExternalSystemId` returns no client for each; no last_sync_status or error written. But Entered in CentralReach is blank on all four now, so "no client" would also hold with no entry; the excluded_stage skip is only shown by the Azure run result (not read in this review). Moving a linked Case through the stages is a later step, not run |
| CK-06 Decoys never reach CR | case\|NY-W, CO-W, NJ-W | PASS | HS decoys present on all three: n2_what_type_of_insurance, total_hours_* (2 / 18 / 16 and equivalents), _f auth dates 2030-01-01, care_coordinator_* ("Azt Decoy Coordinator"), dealname, plus Potential IA / Supervising / BT 1 and Previous IA associations. CR contact + all 38 metadata fields: no 2030, no decoy coordinator text, no dealname; 131314 / 131313 hold only the real role names. Caveat: on NY-W the decoy n2 value equals the real Primary Insurance (Medicaid FFS), so that one decoy is not distinguishable by value |
| CK-12 Label send, hand-added kept | case\|NY-W | NOT RUN | The hand-add leg (E4.1 / E4.3: School, Clinic, Aetna NY, X 97153 added on the NY-W client) has not been run: CR NY-W holds none of 1052688, 1052655, 1082497, 1156747. The "never sent" half holds in this read: no funding, School, Clinic or Referring Provider label on any of the three |
| CK-17 Backup create | n/a | NOT RUN | Matrix unitOnly: not run live (no forced webhook failure) |
| CK-22 Record gate | n/a | NOT RUN | Matrix unitOnly: no live negative record since 12/15 (R8-5) |
| CK-24 Unlinked Case without Yes never created | handmade\|G-5\|deal (70004776106), guardian 270890008367 | PASS | HS: Entered blank, no client_id_number, no last_sync_status; Guardian contact modified after creation (21:51Z created, 21:58Z modified); CR `byExternalSystemId` 70004776106 returns no client. Not read: the Azure entry_not_yes skip line |
| CK-25 Guardian-first create | case\|NY-W, CO-W, NJ-W | PASS | HS: Guardian Contact associated to each Case; Case sync props guardian_first_name / last_name / email / phone / referral_other present (the script does not write them); CR create carries them (CF-07, CF-08, CF-10, CF-11, CF-43 all match); one client per Case |
| CK-26 Production no gate | n/a | NOT RUN | Matrix unitOnly: sandbox always runs with the record gate |
| CK-27 Gate settings | n/a | NOT RUN | Matrix unitOnly (settings read-back is E0.2, not a Case record) |

## NJ-B (case\|NJ-B, 70006892054)

| row | record key | verdict | evidence |
|---|---|---|---|
| All CF, CL, SS rows and CK-01 | case\|NJ-B | NOT RUN | Case not entered until a later step (E5.3 a). HS: Entered blank, no client_id_number, no sync status, dealstage 1136629068 (Service Ready), staffing_status "Pending 97153 Services" (retired value); CR `byExternalSystemId` returns no client. As expected before entry |

## Counts

- Round 1 field rows CF-01..44 (44): 43 PASS (several with per-set splits, all PASS), 1 NOT PROVEN (CF-01), 0 FAIL.
- Labels CL-01..22: 22 PASS. Staffing SS-01..04: 4 PASS; SS-05..07: 3 NOT RUN.
- Checks: PASS CK-01, CK-03 (CO-30), CK-06, CK-24, CK-25; NOT PROVEN CK-04; NOT RUN CK-12, CK-17, CK-22, CK-26, CK-27 and the CK-03 X02 legs.
- Record setup (stage, Guardian, one client, write-back): PASS on all three set Cases.

## FAILs

None.

## NOT PROVEN

- CF-01 (all three): the CR client form list is not in the API (no form key on the client read or metadata). Needs Zeke's screen look; the matrix expects it for NY only.
- CK-04 (X01-4, 4b, 4c, 4d): no CR client, but Entered is blank on all four, so the exclusion is not isolated; needs the Azure run result (excluded_stage) or the entry set before the check.

## Notes for the orchestrator

- CK-01, CK-24 and CK-03 name Azure log facts (first source hubspotWorkflow, entry_not_yes, no CR call). Those were not read (outside the HubSpot + CR evidence rule here); the verdicts rest on the HS and CR states, which match the expected outcome.
- CK-03 CO-30: HS shows the error naming the property but Entered reads blank now. If the row's "entered at E3.3" matters, confirm from the push ledger who cleared it.
- NJ-W and CO-W Entered values (Yes;Insurance Card(s), CDE;Yes) differ from a plain Yes; both contain Yes and the Cases synced. No effect on Round 1 verdicts.
