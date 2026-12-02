# Reference: HubSpot properties the integration reads and writes

> Index: 00-start-here.md. Current as of 2026-12-02 (latest decision D-2026-12-02-25).

Lookup tables for every Case, BCBA, BT/RBT and Contact property the integration reads or writes: its internal name, the label staff see, its type, where its value comes from and which portal holds it. It also resolves the labels used in the United Care workbook to internal names. Stored option values and the HubSpot API rules are in 08c-reference-option-values-api-rules.md; object, stage, association and CentralReach IDs are in 08a-reference-ids.md.

## How to read the property tables

Source: read-only reads of the property definitions of production (50317927) and the sandbox (52311591) on 2026-11-25. No record was read.

- **Property** is the internal name. It is what the API and the workflows use.
- **Label in HubSpot** is what staff see. Icons that some labels carry are left out.
- **Value comes from**:
  - `typed by staff`: a plain editable property. No workflow that sets it is recorded in this guide.
  - `Contact sync (read-only)`: a property sync from the associated Contact. It cannot be written on the record; change the Contact.
  - `calculated (read-only)`: HubSpot works the value out. It cannot be written.
  - `HubSpot workflow`: a workflow sets it (named in 09-hubspot-workflows.md).
  - `integration`: the integration writes it.
  - `HubSpot system`: a standard HubSpot value.
- **Portals**: `production and sandbox`; `sandbox only, to be deployed to production`; `production only`; or `not readable in production (sensitive)`. The last one means the production definitions read did not return the property, because it is in HubSpot's sensitive-data tier; the property is expected to exist there (see API rule 2 in 08c-reference-option-values-api-rules.md, where every API rule cited in this piece is listed). The sandbox has no sensitive-data tier, so the same properties are ordinary properties in the sandbox.

Writing to a read-only property makes HubSpot reject the whole call (API rule 4). The integration writes only the properties marked `integration`.

## Case properties the integration reads

| Property | Label in HubSpot | Type | Value comes from | Portals | Used for |
|---|---|---|---|---|---|
| `phi_first_name__cloned_` | First Name | single-line text | typed by staff | not readable in production (sensitive) | Client first name. Required for a create. |
| `phi_last_name` | Last Name | single-line text | typed by staff | not readable in production (sensitive) | Client last name. Required for a create. |
| `phi_date_of_birth` | Date of Birth | date | typed by staff | not readable in production (sensitive) | Client date of birth. Required for a create. |
| `phi_gender` | Gender | dropdown | typed by staff | not readable in production (sensitive) | Client gender. |
| `email` | Guardian Email | single-line text | Contact sync (read-only) | production and sandbox | Client primary email, from the Parent/Guardian Contact. |
| `phone` | Guardian Phone Number | phone number | Contact sync (read-only) | production and sandbox | Client phone, from the Parent/Guardian Contact. |
| `guardian_first_name` | Guardian First Name | single-line text | Contact sync (read-only) | production and sandbox | Guardian first name. |
| `guardian_last_name` | Guardian Last Name | single-line text | Contact sync (read-only) | production and sandbox | Guardian last name. |
| `street_address` | Street Address | single-line text | typed by staff | production and sandbox | Mailing address line 1. Also line 1 of the service address for Child's House and More Than One Location. |
| `home_apt` | Home Apt # | single-line text | typed by staff | production and sandbox | Mailing address line 2. |
| `location_city` | City | single-line text | typed by staff | production and sandbox | City. |
| `stateregion` | State/Region | single-line text | typed by staff | production and sandbox | State sent to CentralReach (first choice). |
| `postal_code` | Postal Code | single-line text | typed by staff | production and sandbox | ZIP code. |
| `location` | Location | dropdown | calculated (read-only) | production and sandbox | Client state label. Also the state when `stateregion` is blank or not a state. |
| `specific_home_location` | Specific Service Location | dropdown | typed by staff | production and sandbox | Home label. Chooses which address is the service address. |
| `case_status` | Case Status | dropdown | HubSpot workflow | production and sandbox | Active Client / In-Active Client label. |
| `staffing_status` | Staffing Status | dropdown | HubSpot workflow | production and sandbox | Staffing label. |
| `allergies` | Allergies | radio select | typed by staff | production and sandbox | Known Allergies (126214). |
| `allergies__yes__explain` | Allergies - Yes - Explain | single-line text | typed by staff | production and sandbox | Known Allergies (126214). |
| `maladaptive_behaviors__parentguardian` | Maladaptive Behaviors | multiple checkboxes | typed by staff | production and sandbox | Maladaptive Behaviors (126207). |
| `does_your_child_have_any_other_comorbid_diagnoses_` | Comorbid Diagnosis | single-line text | typed by staff | production and sandbox | Comorbid Diagnosis (132303). |
| `severity_level_clinical` | Severity Level - Clinical | dropdown | typed by staff | production and sandbox | Severity Level (133826). |
| `important_information` | Important Information Re Home | single-line text | typed by staff | production and sandbox | Important Information- Parent (138378). |
| `ongoing_central_reach_provider_supplier` | Ongoing Central Reach Provider Supplier | single-line text | typed by staff | production and sandbox | Supervising BCBA (131308), only when no BCBA is associated in a supervising role. |
| `work_schedule_details` | BT/RBT Work Schedule 1 Details | single-line text | typed by staff | production and sandbox | Work Schedule #1 (132304). |
| `btrbt_work_schedule_2_details` | BT/RBT Work Schedule 2 Details | single-line text | typed by staff | production and sandbox | Work Schedule #2 (138093). |
| `finalized_client_service_hours_post_assessment` | Finalized Client Schedule - Post Assessment | multi-line text | typed by staff | production and sandbox | Client Availability (126209). |
| `hours_bt_work_schedule_1` | Hours BT/RBT 1 Work Schedule | number | typed by staff | production and sandbox | Total Assigned Hours (134331): added to the next row. |
| `bt_rbt_2_work_schedule` | Hours BT/RBT 2 Work Schedule | number | typed by staff | production and sandbox | Total Assigned Hours (134331). |
| `initial_auth_tracks` | Initial Auth Tracks | dropdown | typed by staff | production and sandbox | Chooses the source of Approved Auth Hours (132431). |
| `n97153_approved_assessment_hours_auth_req` | 97153 Hrs Insurance Approved- Prior Auth Req | single-line text | typed by staff | production and sandbox | Approved Auth Hours when the track is Prior Authorization Required. |
| `ia_hours_from_the_ia` | 97153 Hrs From IA - No Auth Req | number | typed by staff | production and sandbox | Approved Auth Hours when the track is No Prior Authorization Required. |
| `ongoing_auth_period_start_date` | Ongoing Auth period start date | date | typed by staff | production and sandbox | Auth Period (134672), start. |
| `ongoing_autrh_period_end_date` | Ongoing Auth period end date | date | typed by staff | production and sandbox | Auth Period (134672), end. The typo in the name is real. |
| `service__street_address` | Service - Street Address | single-line text | typed by staff | production and sandbox | Service Location Address (137697) for Other Location. |
| `service__apt` | Service - Apt # | single-line text | typed by staff | production and sandbox | Service Location Address for Other Location. |
| `service__city` | Service - City | single-line text | typed by staff | production and sandbox | Service Location Address for Other Location. |
| `service__stateregion_2` | Service -State | dropdown | typed by staff | production and sandbox | State for Other Location (first choice). |
| `service__postal_code` | Service - Postal Code | single-line text | typed by staff | production and sandbox | Service Location Address for Other Location. |
| `service_address__other` | Service Address - Other | multi-line text | typed by staff | production and sandbox | Service Location Address 2 (138091), More Than One Location only. |
| `n1_what_type_of_insurance` | 1. What Type of Insurance? | dropdown | typed by staff | production and sandbox | Chooses the Medicaid or the commercial physician pair. |
| `physician_name` | Dr. FIRST & LAST Name - Medicaid | single-line text | typed by staff | production and sandbox | Referring Physician, Credentials & NPI (131151), Medicaid pair. |
| `npi_number` | NPI Number | single-line text | typed by staff | production and sandbox | Referring Physician, Credentials & NPI (131151), Medicaid pair. |
| `physician_name__commercial` | Physician Name - Commercial - 1 | single-line text | typed by staff | production and sandbox | Referring Physician, Credentials & NPI (131151), commercial pair. |
| `npi_number__commercial` | NPI Number - Commercial - 1 | single-line text | typed by staff | production and sandbox | Referring Physician, Credentials & NPI (131151), commercial pair. |
| `referring_provider_medicaid_id` | Medicaid ID + State Referring Provider # | single-line text | typed by staff | production and sandbox | Referring Physician Medicaid ID State and ID # (141233). |
| `phi_diagnosis` | Diagnosis | radio select | typed by staff | not readable in production (sensitive) | Diagnosis (144793). |
| `diagnosis_other` | Diagnosis Other? | single-line text | typed by staff | production and sandbox | Diagnosis (144793). |
| `most_recent_asd_diagnosis_date_1` | Most Recent ASD CDE Date w/ Diagnosis 1 | date | typed by staff | production and sandbox | Date of Most Recent ASD Diagnosis (131195). |
| `most_recent_asd_diagnosis_date_medicaid` | Most Recent ASD Diagnosis Date (Medicaid) | date | typed by staff | production and sandbox | Date of Most Recent ASD Diagnosis Medicaid FFS NY (138701). |
| `policy_holder_name` | Policy Holder Name 1 | single-line text | typed by staff | production and sandbox | Policy Holder Name (138090). |
| `phi__policy_holder_dob` | Policy Holder DOB - 1 | date | typed by staff | not readable in production (sensitive) | Policy Holder DOB (137667). |
| `insurance_primary` | Insurance Primary | dropdown | typed by staff | production and sandbox | Current Primary Insurance (126210). |
| `insurance_1__other__summary` | Primary Insurance - Other | single-line text | typed by staff | production and sandbox | Current Primary Insurance when `insurance_primary` is Other. |
| `insurance_id_1` | Insurance ID Primary | single-line text | typed by staff | not readable in production (sensitive) | Primary Insurance ID (131316). |
| `insurance_2` | Insurance 2 | dropdown | typed by staff | production and sandbox | Secondary Insurance (144600). |
| `insurance_2__other__summary` | Insurance 2 (Other) | single-line text | typed by staff | production and sandbox | Secondary Insurance when `insurance_2` is Other. |
| `insurance_id_2` | Insurance ID 2 | single-line text | typed by staff | not readable in production (sensitive) | Secondary Insurance ID (144601). |
| `referral_source` | Referral Source | dropdown | calculated (read-only) | production and sandbox | Referral Source (126222). |
| `referral_other` | Referral - Other | single-line text | typed by staff | sandbox only, to be deployed to production | Referral Source when `referral_source` is Other. See the note under this table. |
| `care_coordinator_first_name` | Care Coordinator - First Name | single-line text | HubSpot workflow | sandbox only, to be deployed to production | Care Coordinator (138851), line 1. |
| `care_coordinator_last_name` | Care Coordinator - Last Name | single-line text | HubSpot workflow | sandbox only, to be deployed to production | Care Coordinator (138851), line 2. |
| `care_coordinator_email` | Care Coordinator - Email | single-line text | HubSpot workflow | production and sandbox | Care Coordinator (138851), line 3. |
| `coordinator_export_status` | Coordinator export status | dropdown | HubSpot workflow | sandbox only, to be deployed to production | The Care Coordinator is written only when this is `ready`, and cleared when it is `no_owner`. |
| `dealstage` | Case Stage | radio select | typed by staff or HubSpot workflow | production and sandbox | Change signal. Cases in the four Cleanup stages are skipped. |
| `supervising_bcba_name` | Supervising BCBA Name | single-line text | calculated (read-only) | production and sandbox | Change signal only: staffing changed, read the associations again. |
| `ia_bcba_name` | IA BCBA Name | single-line text | calculated (read-only) | production and sandbox | Change signal only. |
| `reassessment_bcba_name` | Reassessment BCBA Name | single-line text | calculated (read-only) | production and sandbox | Change signal only. |
| `current_primary_bt` | Current Primary BT 1 | single-line text | calculated (read-only) | production and sandbox | Change signal only. |
| `current_primary_bt_2` | Current Primary BT 2 | single-line text | calculated (read-only) | production and sandbox | Change signal only. |

Notes:

- `case_status` and `staffing_status` are editable properties, but in production nobody types them: workflows set them (09-hubspot-workflows.md).
- `n97153_approved_assessment_hours_auth_req` is filled automatically from the approved hours and units; `ia_hours_from_the_ia` is entered at QA review.
- `referral_other` is described in the guide as a sync of the Contact property `other___hear_about_us_` (label "Referral - Other"). In the sandbox it is a plain editable text property, not a sync (definition read 2026-11-25). It does not exist in production yet.
- On the Case, `care_coordinator_email` already exists in production; the other three coordinator properties are sandbox only.
- The staff name properties are signals because a HubSpot workflow cannot trigger on an association label. The names sent to CentralReach come from the associations, never from these properties. The roles SUB BCBA, Outgoing SUB BCBA, Outgoing Supervising BCBA and Outgoing BT 1 / 2 have no signal property of their own.

## Case properties: create signal, gate, link and write-back

| Property | Label in HubSpot | Type | Value comes from | Portals | Used for |
|---|---|---|---|---|---|
| `enter_in_central_reach` | Entered Client in CR | multiple checkboxes | typed by staff | production and sandbox | Create signal: the Case is created in CentralReach when this contains `Yes` and the Case has no CentralReach ID. |
| `client_id_number` | Central Reach ID number | single-line text | integration | production and sandbox | The CentralReach client ID. Written after a create. A filled value means the Case is linked. |
| `central_reach_link_to_client` | Central Reach Link to Client | single-line text | integration | production and sandbox | Link to the CentralReach client. Written with the ID. |
| `updated_by_integration` | Updated by integration | multiple checkboxes | integration | production and sandbox | Write-back: marks a record the integration wrote. |
| `integration_last_write` | Integration last write | date and time | integration | production and sandbox | Write-back: time of the last integration write. |
| `last_sync_at` | Last Sync At | date and time | integration | production and sandbox | Write-back: time of the last sync. |
| `last_sync_status` | Last Sync Status | single-line text | integration | production and sandbox | Write-back: `success`, `error` or `waiting`. |
| `last_sync_error` | Last Sync Error | multi-line text | integration | production and sandbox | Write-back: the reason for `error` or `waiting`. |
| `last_sync_hash` | Last Sync Hash | single-line text | integration | production and sandbox | Write-back: fingerprint of the last synced state. |
| `centralreach_creates_only` | CentralReach creates only | single checkbox | HubSpot workflow | sandbox only, to be deployed to production | Gate: a record with no CentralReach ID is created only when this is true. |
| `centralreach_updates_only` | CentralReach updates only | single checkbox | HubSpot workflow | sandbox only, to be deployed to production | Gate: a record with a CentralReach ID is updated only when this is true. |
| `sandbox_test_field` | Sandbox Test Field | single checkbox | typed by staff | sandbox only (the sandbox test gate; the production gate is decided after the end-to-end test) | Sandbox record gate: must be true on every sandbox test record, with the checkbox above. |
| `test_record` | Test Record | single checkbox | typed by staff | production and sandbox | A record with `true` is skipped in normal processing. Sandbox test records leave it blank. |
| `hs_object_id` | Record ID | number | HubSpot system | production and sandbox | The HubSpot record ID. Sent as the client External System ID and inside the HubSpot link field (138702). |
| `hs_lastmodifieddate` | Last Modified Date | date and time | HubSpot system | production and sandbox | Read with the record. |

## Case properties named in the guide that the integration does not read

| Property | Label in HubSpot | Type | Portals | Why the integration does not read it |
|---|---|---|---|---|
| `dealname` | Case Name | single-line text | production and sandbox | The internal Case name. The client name comes from the two sensitive name properties. |
| `full_home_address` | Service Address - Home | multi-line text | production and sandbox | Its free-text format cannot be converted reliably. The service address is built from the structured address parts. |
| `client_service_hours_total` | Total Finalized Hrs of Child Avail Post Assessment | number | production and sandbox | The weekly hours are not appended to Client Availability. |
| `total_hours_bt1bt2_work_schedule` | Total Hours BT1+BT2 Work Schedule | number (calculation), read-only | production and sandbox | Not used: its formula gives 2 on every Case. The integration adds the two hours itself. |
| `total_hours_btrbt_12` | Total Hours BT/RBT 1+2 | number (calculation), read-only | production and sandbox | Older total. A formula of the same two hours; not read. |
| `total_hours_bt_12_work_schedule` | Total Hours BT 1+2 Work Schedule | number (calculation), read-only | production and sandbox | Older total. Not read. |
| `hours_bt_work_schedule_2` | Hours BT Work Schedule 2 | number | production and sandbox | Not the second-BT hours the integration adds; that is `bt_rbt_2_work_schedule`. |
| `work_schedule_1_details__for_location_2_other` | Work Schedule 1 Details - For Location #2 Other | single-line text | production and sandbox | No mapping for the Location #2 schedules for now. Empty on every production Case (read 2026-11-23). |
| `work_schedule_2_details__for_location_2_other` | Work Schedule 2 Details - For Location #2 Other | single-line text | production and sandbox | No mapping for the Location #2 schedules for now. Empty on every production Case (read 2026-11-23). |
| `n2_what_type_of_insurance` | 2. What Type of Insurance? | dropdown | production and sandbox | Not a carrier source. Secondary Insurance comes from `insurance_2`. |
| `insurance_id_3` | Insurance ID 3 | single-line text | sandbox; not confirmed in production (the production read leaves out sensitive properties) | No CentralReach target field. Open question (piece 06). |
| `insurance_id_4` | none | none | not in the sandbox; not confirmed in production (the production read leaves out sensitive properties) | No CentralReach target field. Open question (piece 06). |
| `hubspot_owner_id` | Case owner | dropdown | production and sandbox | Read by the coordinator export workflow in HubSpot, not by the integration. |
| `care_coordinator_name` | Care Coordinator - Name | single-line text | production and sandbox | No longer read. Replaced by the first name, last name and email properties. |
| `phone_number__second_` | Phone Number (Second) | phone number | sandbox only | Not used. Leave it out of test Cases. |
| `if_services_will_be_in_more_than_one_location__list_the_other_address` | If services will be in more than one location, list the other address | multi-line text | production and sandbox | Never read. No copy workflow is needed; the structured service address properties are read directly. |
| `hoursunits__approved_cpt_codes__ongoing` | Hours/Units - Approved CPT Codes - Ongoing | multi-line text | production and sandbox | The workbook names it; Approved Auth Hours is sent from other properties (see the workbook table). |
| `ongoing_auth_period_start_date_f` | Ongoing Auth period start date F | date | production and sandbox | An "F" twin (upcoming auth). Not mapped (API rule 8). |
| `case_initials` | Case Initials | single-line text | production and sandbox | Used by staff in messages (API rule 10). Not sent. |
| `employee_id` | Employee ID | single-line text | production and sandbox | Kept on the Case by decision; not mapped. |
| `supervising_bcba` | Supervising BCBA | single-line text | production and sandbox | Kept on the Case by decision; not mapped. |
| `create_record` | Create Record | dropdown | production and sandbox | Kept on the Case by decision; not mapped. |
| `sync_to_centralreach` | none | none | does not exist in either portal | Not used. The gate is the two checkboxes. |

## BCBA properties the integration reads

| Property | Label in HubSpot | Type | Value comes from | Portals | Used for |
|---|---|---|---|---|---|
| `workday_id` | Workday ID# | single-line text | typed by staff | production and sandbox | CentralReach External System ID. Must be exactly 7 digits when filled. |
| `first_name` | First Name | single-line text | typed by staff | production and sandbox | First name. Required for a create. |
| `last_name` | Last Name | single-line text | typed by staff | production and sandbox | Last name. Required for a create. |
| `date_of_birth` | Date of birth (production); Date of Birth (sandbox) | single-line text | typed by staff | production and sandbox | Date of birth, typed as text and converted to a date. When blank, a create sends the placeholder. |
| `gender_new` | Gender | dropdown | typed by staff | production and sandbox | Gender. |
| `ucaba_email_address` | UCABA Email Address | single-line text | typed by staff | production and sandbox | Primary email from 2026-12-02 (BCBA-F-005, D-2026-12-02-03). Required for a create. The code reads `email` until that change is built; existing BCBAs need it filled. |
| `personal_email` | Personal Email (backup only, never emailed) | single-line text | typed by staff | production and sandbox | Personal Email (138069). |
| `address` | Street Address (Home) | single-line text | Contact sync (read-only) | production and sandbox | Mailing address line 1. |
| `apartment__home` | Apartment # (Home) | single-line text | Contact sync (read-only) | production and sandbox | Mailing address line 2. |
| `city_home` | City (Home) | single-line text | Contact sync (read-only) | production and sandbox | City. |
| `state_home` | State (Home) | dropdown | Contact sync (read-only) | production and sandbox | State. |
| `postal_code_home` | Postal Code (Home) | single-line text | Contact sync (read-only) | production and sandbox | ZIP code. |
| `employee_phone` | Employee Phone Number | phone number | Contact sync (read-only) | production and sandbox | Phone. |
| `medicaid_id__ny` | Medicaid ID - NY | single-line text | typed by staff | production and sandbox | Medicaid ID # NY (126216). |
| `medicaid_id__nj` | Medicaid ID - NJ | single-line text | typed by staff | production and sandbox | Medicaid ID # NJ (138112). |
| `medicaid_id__co` | Medicaid ID - CO | single-line text | typed by staff | production and sandbox | Medicaid ID # CO (138113). |
| `location` | Work State(s) | multiple checkboxes | typed by staff | production and sandbox | Work State(s): one employee state label per state. |
| `assign_states` | Assign States | multiple checkboxes | typed by staff or HubSpot workflow | production and sandbox | BCBA Colorado and BCBA LBA NJ labels. |
| `lba_licensure__ny` | LBA Licensure - NY | dropdown | typed by staff or HubSpot workflow | production and sandbox | BCBA LBA NY and GRAD Student- LBA NY labels. Also the Grad Permit check for a Case. |
| `ny_insurance_labels` | NY Insurance Labels | multiple checkboxes | HubSpot workflow | production and sandbox | Credential labels. |
| `co_insurance_labels` | CO Insurance Labels | multiple checkboxes | HubSpot workflow | production and sandbox | Credential labels. |
| `nj_insurance_labels` | NJ Insurance Labels | multiple checkboxes | HubSpot workflow | production and sandbox | Credential labels. Stored values differ by portal (see 08c). |
| `work_status` | Hourly or Salary? | dropdown | typed by staff | production and sandbox | Salaried label. |
| `cr_billing_hold_label` | CR Billing hold label | dropdown | typed by staff | production and sandbox | Billing Hold Medicaid affiliation label. |
| `care_coordinator_first_name` | Care Coordinator - First Name | single-line text | HubSpot workflow | sandbox only, to be deployed to production | Care Coordinator (140495), line 1. |
| `care_coordinator_last_name` | Care Coordinator - Last Name | single-line text | HubSpot workflow | sandbox only, to be deployed to production | Care Coordinator (140495), line 2. |
| `care_coordinator_email` | Care Coordinator - Email | single-line text | HubSpot workflow | sandbox only, to be deployed to production | Care Coordinator (140495), line 3. |
| `coordinator_export_status` | Coordinator export status | dropdown | HubSpot workflow | sandbox only, to be deployed to production | The Care Coordinator is written only when this is `ready`, and cleared when it is `no_owner`. |

Notes:

- `email` is the only one of the contact fields that can be written on the BCBA record. The address and phone properties are read-only syncs from the associated Contact. `date_of_birth` and `gender_new` are the BCBA's own editable properties.
- On the BCBA all four coordinator properties, `care_coordinator_email` included, are sandbox only.
- The label of `date_of_birth` differs only in capital letters between the portals.

## BCBA properties: create signal, gate, link and write-back

| Property | Label in HubSpot | Type | Value comes from | Portals | Used for |
|---|---|---|---|---|---|
| `entered_in_centralreach` | Enter BCBA in CentralReach | radio select | typed by staff | production and sandbox | Create signal: the BCBA is created in CentralReach when this is `Yes` and the record has no CentralReach ID. |
| `bcba_in_cr_checklist` | BCBA in CR Checklist | multiple checkboxes | typed by staff | production and sandbox | Workday ID check: the option stored as `External System ID` says staff replaced the temporary ID in CentralReach. |
| `employee_id` | Employee ID (from CR) | single-line text | integration | production and sandbox | The CentralReach employee ID (the API `contactId`). Written after a create or a link. |
| `central_reach_record_link` | Central Reach Record Link | single-line text | integration | production and sandbox | Link to the CentralReach employee. Written with the ID. |
| `updated_by_integration` | Updated by Integration | single checkbox | integration | production and sandbox | Write-back: marks a record the integration wrote. |
| `integration_last_write` | Integration Last Write | date and time | integration | production and sandbox | Write-back: time of the last integration write. |
| `last_sync_at` | Last Sync At | date and time | integration | production and sandbox | Write-back: time of the last sync. |
| `last_sync_status` | Last Sync Status | single-line text | integration | production and sandbox | Write-back: `success`, `error` or `waiting`. |
| `last_sync_error` | Last Sync Error | multi-line text | integration | production and sandbox | Write-back: the reason for `error` or `waiting`. |
| `last_sync_hash` | Last Sync Hash | single-line text | integration | production and sandbox | Write-back: fingerprint of the last synced state. |
| `centralreach_creates_only` | CentralReach creates only | single checkbox | HubSpot workflow | sandbox only, to be deployed to production | Gate: a record with no CentralReach ID is created only when this is true. |
| `centralreach_updates_only` | CentralReach updates only | single checkbox | HubSpot workflow | sandbox only, to be deployed to production | Gate: a record with a CentralReach ID is updated only when this is true. |
| `sandbox_test_field` | Sandbox Test Field | single checkbox | typed by staff | sandbox only (the sandbox test gate; the production gate is decided after the end-to-end test) | Sandbox record gate: must be true on every sandbox test record, with the checkbox above. |
| `test_record` | Test Record | single checkbox | typed by staff | production and sandbox | A record with `true` is skipped in normal processing. Sandbox test records leave it blank. |
| `hs_object_id` | Record ID | number | HubSpot system | production and sandbox | The HubSpot record ID. Sent as a temporary External System ID when `workday_id` is blank, and inside the HubSpot link field (138703). |
| `hs_lastmodifieddate` | Object last modified date/time | date and time | HubSpot system | production and sandbox | Read with the record. |

## BCBA properties named in the guide that the integration does not read

| Property | Label in HubSpot | Type | Portals | Why the integration does not read it |
|---|---|---|---|---|
| `email` | Email | single-line text | production and sandbox | Not read for the primary email from 2026-12-02: the source is `ucaba_email_address` (BCBA-F-005, D-2026-12-02-03). The code reads it until that change is built. Filled on every BCBA record, test records included, next to `ucaba_email_address` (BCBA-R-006, D-2026-12-02-05). |
| `full_name` | Full Name | single-line text | production and sandbox | Refreshes automatically when the first or last name changes. The integration reads first and last name. |
| `bcba_name` | BCBA name | single-line text | production and sandbox | Composite name. Not read. |
| `gender` | Gender - ARCHIVED | dropdown, read-only | production and sandbox | Archived in place. `gender_new` is read. |
| `dob` | DOB | single-line text | production and sandbox | Not read. `date_of_birth` is read. |
| `credentialed_insurances__ny` | Credentialed Insurances - NY | multiple checkboxes | production and sandbox | Not used. The insurance label fields are read. |
| `external_system_id` | External System ID | single-line text | production and sandbox | Not read and not written. HubSpot is the source: `workday_id`, or the HubSpot record ID as a temporary value, is sent as the CentralReach External System ID; nothing is written back (ALL-R-009). |
| `hubspot_owner_id` | Owner | dropdown | production and sandbox | Read by the coordinator export workflow in HubSpot, not by the integration. |
| `enrollment_status__ny_aetna` | NY Aetna - Status | dropdown | production and sandbox | Payor status. A HubSpot workflow turns the statuses into the insurance label fields; the integration reads the label fields. |
| `ny_cigna__status` | NY Cigna - Status | dropdown | production and sandbox | Payor status. Not read. |
| `ny_carelon__status` | NY Carelon - Status | dropdown | production and sandbox | Payor status. Not read. |
| `co_medicaid__status` | CO Medicaid - Status | dropdown | production and sandbox | Payor status. Not read. |
| `ny_medicaid__status` | NY Medicaid - Status | dropdown | production and sandbox | Payor status. Not read. "Credentialed" stores `Credentialing`. |
| `nj_aetna__status` | NJ Aetna - Status | dropdown | production only | Payor status. Not read, and not in the sandbox. |
| `nj_cigna__status` | NJ Cigna - Status | dropdown | production only | Payor status. Not read, and not in the sandbox. |
| `entered_in_ucaba_payroll_system` | Entered in Workday | radio select | production and sandbox | Label "Entered in Workday". Not read. |

## BT/RBT properties the integration reads

| Property | Label in HubSpot | Type | Value comes from | Portals | Used for |
|---|---|---|---|---|---|
| `workday_id` | Workday ID# | single-line text | typed by staff | production and sandbox | CentralReach External System ID. Must be exactly 7 digits when filled. |
| `first_name` | First Name | single-line text | typed by staff | production and sandbox | First name. Required for a create. |
| `last_name` | Last Name | single-line text | typed by staff | production and sandbox | Last name. Required for a create. |
| `date_of_birth` | Date of Birth | single-line text | Contact sync (read-only) | production and sandbox | Date of birth, text converted to a date. When blank, a create sends the placeholder. |
| `gender` | Gender - Employee | dropdown | Contact sync (read-only) | production and sandbox | Gender. |
| `email` | Email | single-line text | typed by staff | production and sandbox | Primary email. Required for a create. |
| `street_home` | Street (Home) | single-line text | Contact sync (read-only) | production and sandbox | Mailing address line 1. |
| `home_apt` | Home Apt # | single-line text | typed by staff | production and sandbox | Mailing address line 2. |
| `location_city` | City (Home) | single-line text | Contact sync (read-only) | production and sandbox | City. |
| `state_home` | State (Home) | dropdown | Contact sync (read-only) | production and sandbox | State. |
| `postal_code_home` | Postal Code (Home) | single-line text | Contact sync (read-only) | production and sandbox | ZIP code. |
| `employee_phone` | Phone Number | phone number | Contact sync (read-only) | production and sandbox | Phone. |
| `location` | Location | multiple checkboxes | typed by staff or HubSpot workflow | production and sandbox | Work State(s): employee state labels, role labels and the contact form on a create. |
| `bt_rbt_type` | BT/RBT Type | dropdown | typed by staff or HubSpot workflow | production and sandbox | Role labels: `BT` or `RBT` with each Work State. |
| `active_cases_count` | # of Active Cases | number | HubSpot workflow | production and sandbox | Active Case Count (147882). Display only. |
| `street_address__work_` | Street Address (Work) | single-line text | typed by staff | production and sandbox | Work address (133819). |
| `apartment__work` | Apartment # (Work) | single-line text | typed by staff | production and sandbox | Work address (133819). |
| `city__work_` | City (Work) | single-line text | typed by staff | production and sandbox | Work address (133819). |
| `state__work_` | State (Work) | single-line text | typed by staff | production and sandbox | Work address (133819). |
| `postal_code__work_` | Postal Code (Work) | single-line text | typed by staff | production and sandbox | Work address (133819). |

Notes:

- `email` and `home_apt` are the BT/RBT record's own editable properties. The other address properties, the phone, the date of birth and the gender are read-only syncs from the associated Contact.
- `active_cases_count` is an editable number that a production workflow fills (09-hubspot-workflows.md).
- `state__work_` is free text, not a dropdown.

## BT/RBT properties: create signal, gate, link and write-back

| Property | Label in HubSpot | Type | Value comes from | Portals | Used for |
|---|---|---|---|---|---|
| `entered_in_centralreach` | Entered in Central Reach | radio select | typed by staff or HubSpot workflow | production and sandbox | Create signal: the BT/RBT is created when this is `Yes` (shown as "Yes - Active") and the record has no CentralReach ID. Linked records keep syncing in `Yes - Generic` and `No- Made Inactive`. |
| `btrbt_in_cr_checklist` | BT/RBT in CR Checklist | multiple checkboxes | typed by staff | production and sandbox | Workday ID check: the option stored as `External System ID` says staff replaced the temporary ID in CentralReach. |
| `employee_id` | Employee ID (from CR) | single-line text | integration | production and sandbox | The CentralReach employee ID (the API `contactId`). Written after a create or a link. |
| `central_reach_link_to_rt_rbt` | Central Reach Record Link | single-line text | integration | production and sandbox | Link to the CentralReach employee. Written with the ID. |
| `updated_by_integration` | Updated by Integration | single checkbox | integration | production and sandbox | Write-back: marks a record the integration wrote. |
| `integration_last_write` | Integration Last Write | date and time | integration | production and sandbox | Write-back: time of the last integration write. |
| `last_sync_at` | Last Sync At | date and time | integration | production and sandbox | Write-back: time of the last sync. |
| `last_sync_status` | Last Sync Status | single-line text | integration | production and sandbox | Write-back: `success`, `error` or `waiting`. |
| `last_sync_error` | Last Sync Error | multi-line text | integration | production and sandbox | Write-back: the reason for `error` or `waiting`. |
| `last_sync_hash` | Last Sync Hash | single-line text | integration | production and sandbox | Write-back: fingerprint of the last synced state. |
| `centralreach_creates_only` | CentralReach creates only | single checkbox | HubSpot workflow | sandbox only, to be deployed to production | Gate: a record with no CentralReach ID is created only when this is true. |
| `centralreach_updates_only` | CentralReach updates only | single checkbox | HubSpot workflow | sandbox only, to be deployed to production | Gate: a record with a CentralReach ID is updated only when this is true. |
| `sandbox_test_field` | Sandbox Test Field | single checkbox | typed by staff | sandbox only (the sandbox test gate; the production gate is decided after the end-to-end test) | Sandbox record gate: must be true on every sandbox test record, with the checkbox above. |
| `test_record` | Test Record | single checkbox | typed by staff | production and sandbox | A record with `true` is skipped in normal processing. Sandbox test records leave it blank. |
| `hs_object_id` | Record ID | number | HubSpot system | production and sandbox | The HubSpot record ID. Sent as a temporary External System ID when `workday_id` is blank, and inside the HubSpot link field (138703). |
| `hs_lastmodifieddate` | Object last modified date/time | date and time | HubSpot system | production and sandbox | Read with the record. |

## BT/RBT properties named in the guide that the integration does not read

| Property | Label in HubSpot | Type | Portals | Why the integration does not read it |
|---|---|---|---|---|
| `bt_name` | Full Name | single-line text | production and sandbox | Composite name. The integration reads first and last name. |
| `external_system_id` | External System ID | single-line text | production and sandbox | Not read and not written. HubSpot is the source: `workday_id`, or the HubSpot record ID as a temporary value, is sent as the CentralReach External System ID; nothing is written back (ALL-R-009). |
| `bt_to_rbt_path` | BT to RBT Path | dropdown | production and sandbox | Has no effect on labels. |
| `entered_in_workday` | Entered in Workday | dropdown | production and sandbox | Not read. |
| `entered_in_workday_by` | Entered in Workday By | dropdown | production only | Not read. Shows who the Workday ID alerts go to. |
| `location_home` | Location (Home) | dropdown, read-only | production and sandbox | Mirror of the Contact `location`. The mailing state is read from `state_home`. |
| `email_contact` | Email. | single-line text, read-only | production and sandbox | Mirror of the Contact email. The record's own `email` is read. |
| `personal_email` | none | none | does not exist in either portal | No such property. A BT/RBT personal email is not sent in Phase I (BT-F-025, D-2026-11-26-24). |

## Contact properties behind the synced fields

No Contact value is sent to CentralReach directly. The integration reads the synced copies on the Case, the BCBA and the BT/RBT. A change on a Contact queues the Cases associated with it; a Contact-synced field on a BCBA or BT/RBT reaches CentralReach through that employee's own workflow, the poller or the daily sweep. The property definitions do not record which Contact property feeds each synced field, so the "feeds" column gives the guide's statement where there is one.

| Contact property | Label in HubSpot | Type | Portals | Feeds |
|---|---|---|---|---|
| `firstname` | First Name | single-line text | production and sandbox | Case `guardian_first_name` (Parent/Guardian Contact). |
| `lastname` | Last Name | single-line text | production and sandbox | Case `guardian_last_name` (Parent/Guardian Contact). |
| `email` | Email | single-line text | production and sandbox | Case `email` (Parent/Guardian Contact). On a BT/RBT, the mirror `email_contact`, which is not read. |
| `phone` | Phone Number | phone number | production and sandbox | Case `phone` (Parent/Guardian Contact). The employee phone on the BCBA and BT/RBT. |
| `contact_category` | Contact Category | dropdown | production and sandbox | Says which kind of person the Contact is. The Case sync properties come from the Parent/Guardian Contact. |
| `address` | Street Address | single-line text | production and sandbox | Employee mailing address, line 1 (not recorded in the definition). |
| `apartment` | Apartment # | single-line text | production and sandbox | Employee mailing address, line 2 (not recorded in the definition). |
| `city` | City | single-line text | production and sandbox | Employee city (not recorded in the definition). |
| `state_dropdown` | State | dropdown | production and sandbox | Employee `state_home` (not recorded in the definition). |
| `zip` | Postal Code | single-line text | production and sandbox | Employee postal code (not recorded in the definition). |
| `date_of_birth` | Date of birth | single-line text | production and sandbox | BT/RBT `date_of_birth`. |
| `gender_employee` | Gender - Employee | dropdown | production and sandbox | BT/RBT `gender` (not recorded in the definition). |
| `location` | Location | dropdown | production and sandbox | BT/RBT `location_home`. Whether it also feeds the Case `location` is not confirmed: that calculation is not visible in its definition. |
| `other___hear_about_us_` | Referral - Other | single-line text | production and sandbox | Case `referral_other`, per the guide. |
| `test_record` | Test Record | single checkbox | production and sandbox | Not a sync. A Contact with `true` is skipped in normal processing. |

## Properties the integration writes (do not rename or archive)

A missing or renamed property makes HubSpot reject the whole write (API rule 11). United Care was asked to leave these in place.

| Object | Properties the integration writes |
|---|---|
| Case | `client_id_number`, `central_reach_link_to_client` |
| BCBA | `employee_id`, `central_reach_record_link` |
| BT/RBT | `employee_id`, `central_reach_link_to_rt_rbt` |
| Case, BCBA and BT/RBT | `updated_by_integration`, `integration_last_write`, `last_sync_at`, `last_sync_status`, `last_sync_error`, `last_sync_hash` |

`last_sync_status` holds one of three values: `success`, `error` (a person needs to act) or `waiting` (held on purpose, with the reason in `last_sync_error`). The value `blocked` is retired. The CentralReach ID and link properties are kept out of every workflow trigger, so the integration's own write-back does not start a new sync.

The integration never writes the gate checkboxes, the create-signal properties, `external_system_id`, or any mapped field.

## United Care workbook labels and the HubSpot property behind each

The United Care metadata workbook ("United Care ABA - Client Metadata Flow - HubSpot to Central Reach") gives the label staff see in HubSpot, not the internal name, and CentralReach names without IDs. The labels below were resolved against the property definitions of both portals on 2026-11-25. Where the last column says open, the question is in piece 06.

| Workbook wording | Object | HubSpot property | Label in HubSpot | What the integration reads | Open? |
|---|---|---|---|---|---|
| "Client ID number" | Case | `client_id_number` | Central Reach ID number | Written by the integration (CentralReach client ID). | no |
| "Employee ID" | BCBA, BT/RBT | `employee_id` | Employee ID (from CR) | Written by the integration: the CentralReach employee ID, the API `contactId` (D-2026-11-26-04). | no |
| "External System ID" (drawn CentralReach to HubSpot) | BCBA, BT/RBT | `external_system_id` | External System ID | Not read and not written. HubSpot is the source: the integration sends `workday_id`, or the HubSpot record ID as a temporary value, to CentralReach as the External System ID, and writes nothing back (ALL-R-009). | no (D-2026-12-02-02) |
| "Finalized Client Schedule - Post Assessment" | Case | `finalized_client_service_hours_post_assessment` | Finalized Client Schedule - Post Assessment | Read. Sent alone as Client Availability (126209). | no |
| "Total Finalized Hrs of Child Avail Post Assessment" | Case | `client_service_hours_total` | Total Finalized Hrs of Child Avail Post Assessment | Not read. The weekly hours are not appended. | no |
| "Hours/Units - Approved CPT Codes - Ongoing" ("line 2 97153 hours") | Case | `hoursunits__approved_cpt_codes__ongoing` | Hours/Units - Approved CPT Codes - Ongoing | Not read. "Line 2" is a line of text inside this multi-line field. Approved Auth Hours (132431) is sent from `n97153_approved_assessment_hours_auth_req` or `ia_hours_from_the_ia`, chosen by `initial_auth_tracks`. | no (D-2026-12-02-04) |
| "Medicaid ID + State Referring Provider #" | Case | `referring_provider_medicaid_id` | Medicaid ID + State Referring Provider # | Read. Sent as typed to 141233. No separate state property exists. | open (Zeke): whether the state must be added |
| "Service Address Home" | Case | `full_home_address` | Service Address - Home | Not read. The Home label comes from `specific_home_location`. | open (United Care) |
| "Service Address School", "Service Address Clinic" | Case | no such property | none | Nothing. No School or Clinic property or option exists in either portal. | open (United Care) |
| "Hourly or Salary?" / "if Salary is selected" | BCBA | `work_status` | Hourly or Salary? | Read. The options are `Salaried` and `Hourly`; there is no option named Salary. `Salaried` sends the label Salaried (1132653). | no |
| "NY Aetna - Status" | BCBA | `enrollment_status__ny_aetna` | NY Aetna - Status | Not read. The integration reads the insurance label fields. | no |
| "NY Cigna - Status" | BCBA | `ny_cigna__status` | NY Cigna - Status | Not read. | no |
| "NY Carelon - Status" | BCBA | `ny_carelon__status` | NY Carelon - Status | Not read. | no |
| "CO Medicaid - Status" | BCBA | `co_medicaid__status` | CO Medicaid - Status | Not read. | no |
| "NY Medicaid - Status" | BCBA | `ny_medicaid__status` | NY Medicaid - Status | Not read. "Credentialed" stores `Credentialing`. | no |
| "United Care Work Email" / "UCABA Work Email" | BCBA | `ucaba_email_address` (no property carries the workbook's label) | UCABA Email Address | The BCBA primary email is read from `ucaba_email_address` (BCBA-F-005); the code reads `email` until that change is built. | no (D-2026-12-02-03) |
| "Personal Email Address" (Contact) | Contact / BCBA | Contact `email`; BCBA `personal_email` | Email; Personal Email (backup only, never emailed) | The BCBA record's own `personal_email`, sent to Personal Email (138069). No Contact is read for it. | no |
| "Email Address" (BT/RBT) | BT/RBT | `email` | Email | Read: the BT/RBT record's own `email`. `email_contact` (label "Email.") is the read-only mirror of the Contact email and is not read. | no (D-2026-12-02-24); whether a BT/RBT work email exists is to be confirmed with Danny (Q-063) |
| "Location" in the BT/RBT mailing address | BT/RBT | `state_home` (not Contact `location` or BT/RBT `location_home`) | State (Home) | The home state: the mailing state is read from BT/RBT `state_home` (BT-F-011). | no (D-2026-11-26-34) |
| "Case Count" / "Active Staffed" | BT/RBT | `active_cases_count` | # of Active Cases | Read. Sent to the employee field Active Case Count (147882). | no |
