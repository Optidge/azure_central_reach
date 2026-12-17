# Round 1 BCBA blind review

Read UTC 2026-12-17T02:18Z (HubSpot sandbox 52311591, object 2-72890322, CentralReach employee GET, labels GET, metadata GET, byExternalSystemId lookup). Read only. Matrix: matrix-v2/bcba.json. IDs and roles only.

Records read. W = NY-W 69142448385 / CR 5428695; CO-W 69147402156 / CR 5428700; NJ-W 69150686502 / CR 5428704. Placeholders PH-NY-B 69159393830 / CR 5429328; PH-CO-B 69152126491 / CR 5429334. No-signal records (no CR expected): bcba NJ-B 69152901470, bcba2 NY/CO/NJ/NJ-B, PH-NJ-B 69159236784, SDI-* BCBAs. Negatives: DOB-B 69169854484, DOB-U-B 69156856245, EM-BAD-B 69148495521, CR-400-B2 69153837230. Out of scope, not read: CR-400-B, SIG-C-B.

Setup read on W records: stage Applied (NY-W, CO-W) and Hiring In Process (NJ-W); workflow-made Contact associated on every record (email only; no address); send_to_onboarding true, send_to_credentialing Yes, sandbox_test_field true, creates box true, updates box true; inactive blank; CR isActive true; byExternalSystemId lookup returns the one employee whose ExternalSystemId = HubSpot ID.

## Verdicts

| row | record key | verdict | evidence (HS / CR, read 2026-12-17T02:18Z) |
|---|---|---|---|
| BF-01 | bcba NY-W, CO-W, NJ-W | PASS | HS last_sync_status success, last_sync_error blank / CR ExternalSystemId = HS ID on 5428695, 5428700, 5428704 (lookup returns the same ID) |
| BF-02 | NY-W, CO-W, NJ-W | PASS | HS workday_id blank / CR metadata 148668 not filled |
| BF-03 | NY-W, CO-W, NJ-W | PASS | HS employee_id = 5428695 / 5428700 / 5428704 = CR ContactId |
| BF-04 | NY-W, CO-W, NJ-W | PASS | HS central_reach_record_link filled with the CR employee ID each |
| BF-05 | NY-W, CO-W, NJ-W | PASS | CR 138703 = https://app.hubspot.com/contacts/52311591/record/2-72890322/<own HS ID> each |
| BF-06, BF-07 | NY-W, CO-W, NJ-W | PASS | HS first_name / last_name = CR FirstName / LastName on all three |
| BF-08 | NY-W, CO-W, NJ-W | PASS | HS gender_new Male / Female / Male = CR Gender Male / Female / Male |
| BF-09 | NY-W, CO-W, NJ-W | PASS | HS date_of_birth 1/15/1990, Feb 16, 1991, 3/5/1992 = CR DateOfBirth 1990-01-15, 1991-02-16, 1992-03-05 |
| BF-10 | NY-W, CO-W, NJ-W | PASS | HS ucaba_email_address = email / CR PrimaryEmail = that address (lower case), isActive true |
| BF-11 | NY-W, CO-W, NJ-W | PASS | HS personal_email / CR 138069 equal on all three |
| BF-12 to BF-16 | NY-W, CO-W, NJ-W | PASS (not sent, as the row expects) | HS BCBA mirror and Contact address parts blank / CR AddressLine1, City, StateProvince, ZipPostalCode all empty. Address-on-create half: see NOT PROVEN |
| BF-17 | NY-W, CO-W, NJ-W | PASS on the CR rule | CR PhoneCell 2125551304 / 3035551104 / 9735550604 (10 digits, +1 and ext dropped). Deviation from the row text, see Deviations |
| BF-18, BF-19, BF-20 | NY-W, CO-W, NJ-W | PASS | HS medicaid_id__ny/nj/co = CR 126216 / 138112 / 138113 (AZTNY0013 / AZTNJ0013 / AZTCO0013; ...0011; ...006) |
| BF-21 | NY-W, CO-W, NJ-W | PASS | HS owner 161391908 (owners API: Zeke Swanson, zeke@optidge.com) / CR 140495 = first name, last name, email on three lines |
| BF-22 | NY-W, CO-W, NJ-W | NOT PROVEN | The contact form is not in the employee GET (no field). Only the label Admin 1052549 is held on every employee, which fits the form but does not prove it |
| BF-23 | NY-W, CO-W, NJ-W | PASS | HS updated_by_integration true, integration_last_write, last_sync_at, last_sync_status success, last_sync_hash filled, last_sync_error blank on all three. "No other property written" not provable by read |
| BL-01, BL-02 | NY-W, CO-W, NJ-W | PASS | CR holds 1052618 and 1052643 on all three |
| BL-03 | NY-W, CO-W, NJ-W | PASS | CR holds 1130668; 1131825 absent on all three |
| BL-04 | NY-W / CO-W / NJ-W | PASS | HS location New York / Colorado;New York / New Jersey; CR 1107687 absent / held / absent |
| BL-05 | NY-W / CO-W / NJ-W | PASS | CR 1132655 held / held / absent |
| BL-06 | NY-W / CO-W / NJ-W | PASS | CR 1107686 absent / absent / held |
| BL-07 | NY-W / CO-W / NJ-W | PASS | HS assign_states Assign NY;NJ / Assign CO / Assign CO;NJ; CR 1124246 absent / held / held |
| BL-08 | NY-W / CO-W / NJ-W | PASS | CR 1124245 held / absent / held |
| BL-09 | NY-W / CO-W / NJ-W | PASS | HS lba_licensure__ny Yes / Grad Permit / No; CR 1052629 held / absent / absent |
| BL-10 | NY-W / CO-W / NJ-W | PASS | CR 1092164 absent / held / absent |
| BL-11 | NY-W / CO-W / NJ-W | PASS | HS ny_insurance_labels Carelon-NY;Cigna-NY;MCD FFS-NY / Aetna-NY / blank; CR 1107649 absent / held / absent |
| BL-12 | NY-W / CO-W / NJ-W | PASS | CR 1107650 held / absent (Cigna-CO sends nothing) / absent |
| BL-13 | NY-W / CO-W / NJ-W | PASS | CR 1132654 held / absent (Carelon-CO sends nothing) / absent |
| BL-14 | NY-W / CO-W / NJ-W | PASS | HS co_insurance_labels incl. MCD-CO on CO-W only; CR 1107651 absent / held / absent |
| BL-15 | NY-W / CO-W / NJ-W | PASS | CR 1107647 held / absent / absent |
| BL-16 | NY-W / CO-W / NJ-W | PASS | HS cr_billing_hold_label Yes / No / No; CR 1103437 held / absent / absent |
| BL-17 | NY-W / CO-W / NJ-W | PASS | HS work_status Salaried / Hourly / Salaried; CR 1132653 held / absent / held |
| BK-01 | NY-W, CO-W, NJ-W | PASS (state) | HS success, employee_id and link written, stage and signals as set, updates box true / CR isActive true, one employee per ExternalSystemId. The one-webhook count and first source live in App Insights, not read; the 15-minute tick delay not judged |
| BK-02 | bcba2 x4, bcba NJ-B, PH-NJ-B, SDI-* BCBAs | PASS (no-trigger half) | HS employee_id, link and last_sync_status blank, no send signal / CR lookup returns no employee. Record-gate-blank and backup-create halves: NOT PROVEN (unit only) |
| BK-03 | PH-NY-B, PH-CO-B | PASS (create leg) | HS ucaba_email_address blank, email set, sync success / CR isActive false on 5429328 and 5429334. POST-then-one-PUT count not read; activation legs are later |
| BK-04 | W records | NOT PROVEN | No Round 1 leg performed on the records read: HS inactive blank, CR isActive true (consistent, not a test). SDI BCBAs were never sent (no CR employee) |
| BK-05 | NY-W, CO-W, NJ-W | PASS (create half) | ExternalSystemId = HS ID, workday_id blank, 148668 empty. The Workday legs belong to the later rounds |
| BK-07 | DOB-B | PASS | HS last_sync_status error, 'Missing required field: date_of_birth' / CR lookup returns no employee |
| BK-07 | DOB-U-B | PASS | HS error 'Unreadable date: date_of_birth' (value 02/30/1990) / no CR employee |
| BK-07 | EM-BAD-B | PASS | HS error 'Unreadable value: email'; no Contact made / no CR employee |
| BK-07 | CR-400-B2 | PASS (fails as intended) | HS error 'CentralReach rejected the employee create (400). Fields: FirstName' / no CR employee for the ID |
| BK-09 | NY-W, CO-W, NJ-W | PASS | HS dob 3/9/1975 and external_system_id 'AzT decoy ...' held / CR DateOfBirth is the real DOB, ExternalSystemId = HS ID, metadata 134444, 134445, 134446, 134466 not filled |
| BK-10 | NY-W, CO-W, NJ-W | PASS | None of 1052612, 1052545, 1052613, 1052541, 1052621, 1157030, 1157031, 1131825 held. Extra held label 1052549 (Admin) is outside the managed set and not on the forbidden list |
| BK-14 | W records | Recorded, not judged | Creates and updates boxes both true on all three W records, which matches the 12/15 flow description. Flows were not read |
| BK-16 | settings | NOT PROVEN | Azure app settings cannot be read through HubSpot or CentralReach |
| BK-06, BK-08, BK-11, BK-12, BK-13, BK-17 | none | NOT RUN in Round 1 | Round 2 legs, or Q8-OPT-B not among the records given |
| BK-15 | none | NOT RUN | UNIT-ONLY in the matrix (production never written) |

## FAILs

None.

## Deviations (not a verdict change)

- BF-17 row text expects HS employee_phone to read back as 10 digits and phone_number = digits at create. Read: employee_phone holds the raw input ('+12125551304', '+13035551104 ext 7', '+19735550604'), the Contact phone holds the same raw value, and phone_number is blank on all three. CR PhoneCell is the correct 10 digits, so the rule holds. The row text likely needs correcting.
- Placeholder PH-NY-B read: CR isActive false as BK-03 expects.

## NOT PROVEN

- Address on create (BF-12 to BF-16): its proof record, bcba NJ-B 69152901470, was never sent (send_to_onboarding and send_to_credentialing blank, no CR employee). The W records only prove "not sent".
- BF-22 Contact form (no API read).
- BK-02 record-gate-blank and backup-create halves; BK-15 (unit only).
- BK-01 webhook count and first source, BK-03 POST/PUT counts, BK-07 "no value in any log line" (App Insights, Zeke).
- BK-04 Round 1 legs; BK-16 settings.
- BCBA 2 records: no CR record, as expected (bcba2 NY/CO/NJ/NJ-B, PASS for the no-signal expectation, see BK-02).
