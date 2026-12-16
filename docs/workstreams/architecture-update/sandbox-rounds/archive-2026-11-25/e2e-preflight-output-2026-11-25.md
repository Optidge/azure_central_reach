# E0/E1 preflight raw output 2026-11-25 (read-only, no secrets)

## E0
- su1-hash.sh ab9fddf (sandbox off, then SU1_AZ_RESOURCE=https://management.azure.com/): READ FAILED 47 of 47, EQUAL 0, DIFFERENT 0
- az functionapp show state: Running
- function list isDisabled: clientSyncHttpTest true, connectivityTest true, hubspotWebhook false, intakePoller true, intakePollerHttpTest true, processClientQueue false, processEmployeeQueue false
- app setting names present: SYNC_RECORD_GATE_PROPERTY, SYNC_CREATE_GATE_PROPERTY, SYNC_UPDATE_GATE_PROPERTY, INTAKE_POLLER_SCHEDULE, ALLOW_EMPLOYEE_CREATE, PUT_ONLY_MODE (values not read)

## E1.1 preflight
```
Sandbox 52311591 confirmed. Mode: dry run / read-only.
PASS G0-5 (deal) flow 1936103707 "CR creates after cutover - Case": isEnabled true; enrolment LIST_BASED
FAIL G0-5 flow 1936103707: date filter not readable (read it on the screen); must include 2026-11-25
PASS G0-5 (bcba) flow 1936137336 "CR creates after cutover - BCBA": isEnabled true; enrolment LIST_BASED
FAIL G0-5 flow 1936137336: date filter not readable (read it on the screen); must include 2026-11-25
PASS G0-5 (bt) flow 1936103012 "CR creates after cutover - BT/RBT": isEnabled true; enrolment LIST_BASED
FAIL G0-5 flow 1936103012: date filter not readable (read it on the screen); must include 2026-11-25
PASS G0-6 (deal) flow 1935391552 "CR promote after create - Case": isEnabled true; enrolment EVENT_BASED; segments [1495]
  segment 1495 "CR promote enrollment - Case": filter properties []
PASS G0-6 (bcba) flow 1935383679 "CR promote after create - BCBA": isEnabled true; enrolment EVENT_BASED; segments [1496]
  segment 1496 "CR promote enrollment - BCBA": filter properties []
PASS G0-6 (bt) flow 1935391616 "CR promote after create - BT/RBT": isEnabled true; enrolment EVENT_BASED; segments [1497]
  segment 1497 "CR promote enrollment - BT/RBT": filter properties []
PASS G0-10 (deal) flow 1933886108 "[Sandbox] Case - Record owner coordinator export v2 (Cloned on 11/23/2026)": isEnabled true; enrolment EVENT_BASED
PASS G0-10 (bcba) flow 1932723082 "[Sandbox] BCBA - Record owner coordinator export v2": isEnabled true; enrolment EVENT_BASED
PASS G0-15 Daily Counter Refresh flow 1925725367 "Case - Board View - Stage Detail - Daily Counter Refresh": isEnabled true; enrolment LIST_BASED
NOTE G0-15 1925725367 properties named in its actions: []; writes staffing_status: no (E9.2 is an exception for Zeke)
FAIL G0-7 webhook flow 1928027550 "Sandbox - CentralReach - BCBA Ongoing Refresh" object 2-72890322 isEnabled false; enrolment filter holds sandbox_test_field: NO; trigger properties [hs_name, hs_value]
FAIL G0-7 webhook flow 1928031349 "Sandbox - CentralReach - BT-RBT Ongoing Refresh" object 2-72890325 isEnabled false; enrolment filter holds sandbox_test_field: NO; trigger properties [hs_name, hs_value]
FAIL G0-7 webhook flow 1928203542 "Sandbox - CentralReach - Case Ongoing Refresh" object 0-3 isEnabled false; enrolment filter holds sandbox_test_field: NO; trigger properties [hs_name, hs_value]
FAIL G0-7 webhook flow 1929808985 "Sandbox - CentralReach - BT-RBT Ongoing Refresh v2 - List Gated" object 2-72890325 isEnabled false; enrolment filter holds sandbox_test_field: yes; trigger properties [hs_name, hs_value]
PASS G0-7 webhook flow 1929929369 "CR - BCBA Ongoing Refresh" object 2-72890322 isEnabled true; enrolment filter holds sandbox_test_field: yes; trigger properties [hs_name, hs_value, hs_lastmodifieddate]
PASS G0-7 webhook flow 1931820080 "CR - BT-RBT Ongoing Refresh" object 2-72890325 isEnabled true; enrolment filter holds sandbox_test_field: yes; trigger properties [hs_name, hs_value, hs_lastmodifieddate]
PASS G0-7 webhook flow 1931927833 "CR - Case Ongoing Refresh" object 0-3 isEnabled true; enrolment filter holds sandbox_test_field: yes; trigger properties [hs_name, hs_value, hs_lastmodifieddate]
PASS G0-12 payor flow 1925724481 "BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO)" object 2-72890322 isEnabled true; properties read: [nj_medicaid__status, ny_carelon__status, ny_medicaid__status, ny_cigna__status, co_aetna__status, co_carelon__status, co_medicaid__status, nj_horizon__status, co_cigna__status, enrollment_status__ny_aetna, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925689396 "[TXT/VIRTUAL] BT/RBT - Session Note Issue 1 - Addendum Email (Zapier)" object 2-72890325 isEnabled false; properties read: [session_issue_date, addendum_email_sent, session_issue_status, cr_issue_tag_applied, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925691769 "Team Member - Created or Email Change - Link to Staff Contact" object 2-72890324 isEnabled false; properties read: [hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925700102 "OFF Nov 12 2026 (merged into 1809273637) - BCBA - Onboarding - 3 - Email Given - Ready for Staffing and Assigned Stage" object 2-72890322 isEnabled false; properties read: [ucaba_email_address, assign_states]
FAIL G0-13 BCBA email mirror flow 1925700119 "PAUSED - Initial Assessment - Checkpoints Stage 2 - 2B - 5 Day Email - Follow Up" object 0-27 isEnabled false; properties read: [hs_task_subject, hs_task_status, hs_name, hs_value, hs_createdate]
FAIL G0-13 BCBA email mirror flow 1925700126 "BT/RBT - Email Autom - Electronic Visit Verification (EVV) Requirement Confirmation" object 2-72890325 isEnabled false; properties read: [final_confirmed_start_date_1, explanation_of_evv, final_confirmed_start_date_2, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925709069 "BCBA - Email Re E-Verify to BCBA = Yes - Date, Close Task, Email BCBA (Zapier)" object 2-72890322 isEnabled false; properties read: [email_re_everify_to_bcba, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925710615 "BT/RBT - Unconverted Session - Catch-up (restart email for dates added mid-flow)" object 2-72890325 isEnabled false; properties read: [unconverted_session_catchup, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925710645 "BT/RBT - Sign Addendum 2 - Email Logged + 11:59 PM Auto-Clear" object 2-72890325 isEnabled false; properties read: [addendum_sign_issue_clear_date, bt_sign_addendum_emails_sent, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925710933 "Welcome Email - Referral Minus Paid Media" object 0-1 isEnabled false; properties read: [email, how_did_you_hear_about_us_, hs_lastmodifieddate]
PASS G0-13 BCBA email mirror flow 1925711000 "BCBA - Work Email Becomes Primary (UCABA Email Address -> Email, personal to backup, Contact primary)" object 2-72890322 isEnabled true; properties read: [ucaba_email_address, email, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925711030 "[TXT/VIRTUAL] BT/RBT - Unconverted Session Email to BT (Zapier)" object 2-72890325 isEnabled false; properties read: [unconverted_session_date, second_notice_session_date, unconverted_session_resend, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925715624 "Send a follow-up email after form submission" object 0-1 isEnabled false; properties read: []
FAIL G0-13 BCBA email mirror flow 1925721686 "Email: BT/RBT - CR SETUP = YES | CR Setup Email - 3 Emails" object 2-72890325 isEnabled false; properties read: [hubspot_owner_id, entered_in_centralreach, hs_name, hs_value, hs_createdate]
FAIL G0-13 BCBA email mirror flow 1925723455 "[TXT/VIRTUAL] BT/RBT - Sign Addendum 1 - Email to BT (Zapier)" object 2-72890325 isEnabled false; properties read: [bt_sign_addendum_emails_sent, session_needing_signature, addendum_signature_notes, addendum_signature_alert, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925723487 "Team Members - Weekly Monday - CentralReach Deactivation Reconciliation (Email Mirel) (Optidge Nov 12 2026)" object 2-72890324 isEnabled false; properties read: [hs_object_id]
FAIL G0-13 BCBA email mirror flow 1925723492 " BCBA Onboarding and Credentialing  Applies Date for UCABA email address request" object 2-72890322 isEnabled false; properties read: [apply_for_ucaba_emailcr_setup]
FAIL G0-13 BCBA email mirror flow 1925723745 "BT/RBT - Recruiting - Send BT Email (Zapier)" object 2-72890325 isEnabled false; properties read: [send_bt_email, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925723778 "Weekly - Apploi Possibility Email Sara Turned off temporariloy 10.13" object 2-72890325 isEnabled false; properties read: [hs_pipeline_stage, or_opt_out_of_emails]
FAIL G0-13 BCBA email mirror flow 1925723918 "Non Qualified - Location - Send Email" object 0-1 isEnabled false; properties read: [qualification_reasons, hs_lastmodifieddate]
FAIL G0-13 BCBA email mirror flow 1925723932 "BT/RBT - Session Note Issue 2 - Email Logged + 11:59 PM Auto-Clear" object 2-72890325 isEnabled false; properties read: [session_issue_auto_clear_date, addendum_email_sent, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925723937 "Contact - Incoming Email assigning it to Deal, BCBA, and/or BT/RBT - Custom Code" object 0-1 isEnabled false; properties read: [hs_sales_email_last_replied, hs_lastmodifieddate]
FAIL G0-13 BCBA email mirror flow 1925723948 "[TXT/VIRTUAL] BT/RBT - Unconverted Tracker 2 - Session Issue Warning Email (Zapier)" object 2-72890325 isEnabled false; properties read: [unconverted_notice_send_date, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925723954 "BCBA Enrollment - 1 - Email and CR Setup" object 2-72890322 isEnabled false; properties read: [grad_permit_lba_id, apply_for_ucaba_emailcr_setup]
FAIL G0-13 BCBA email mirror flow 1925724515 "Staff Contact - Created or Email Change - Link to Team Member" object 0-1 isEnabled false; properties read: [hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925724538 "[TXT/VIRTUAL] [CR Training 5] BT/RBT - Cancel CR Full Review / eVerify Emails" object 2-72890325 isEnabled false; properties read: [cancel_eveify_date, cancel_cr_full_review_date, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925724561 "BCBA Enrollment - 3 - Email/CR Setup Done + Assign tag - Ready to Be Staffed (one combined alert, Nov 12 2026)" object 2-72890322 isEnabled false; properties read: [assign_states, primary_bcba_email_update, entered_in_centralreach]
FAIL G0-13 BCBA email mirror flow 1925725509 "[TXT/VIRTUAL] [CR Training 2] BT/RBT - Final Confirmed Start Date 2: Perri Alert, 3 Training Emails, Reminders" object 2-72890325 isEnabled false; properties read: [cr_training_token_2, entered_in_centralreach, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925730138 "BT/RBT - Onboarding - Workday Employee Email" object 2-72890325 isEnabled false; properties read: [send_employee_workday_email, entered_in_workday, workday_id]
FAIL G0-13 BCBA email mirror flow 1925730147 "TURN OFF WHEN OTHER TURNED ON - Email: BT/RBT - CR SETUP = YES | CR Setup Email - 3 Emails (cloned)" object 2-72890325 isEnabled false; properties read: [entered_in_centralreach, hs_name, hs_value, hs_createdate]
FAIL G0-13 BCBA email mirror flow 1925730183 "Email: Reply to BT/RBT Central Reach Setup" object 0-1 isEnabled false; properties read: [hs_email_campaign_group_id, hs_lastmodifieddate]
FAIL G0-13 BCBA email mirror flow 1925730194 "BCBA - UCABA Email Known - E-Verify Setup Alert + Task to [staff name]" object 2-72890322 isEnabled false; properties read: [everify_bcba_setup, bcba_name, ucaba_email_address]
FAIL G0-13 BCBA email mirror flow 1925730213 "[TXT/VIRTUAL] [CR Training 2] BT/RBT - Final Confirmed Start Date 1: Perri Alert, 3 Training Emails, Reminders" object 2-72890325 isEnabled false; properties read: [cr_training_token_1, entered_in_centralreach, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925730307 "BCBA - Onboarding - Workday Employee Email" object 2-72890322 isEnabled false; properties read: [send_employee_workday_email, workday_id, entered_in_ucaba_payroll_system]
FAIL G0-13 BCBA email mirror flow 1925730591 "Service Ready - BT/RBT 1 + 2 Work Schedule Email Received  Confirmation - Part 1" object 2-72890325 isEnabled false; properties read: [hubspot_owner_id, automation__btrbt_owner_work_schedule_notification, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925735176 "Email: BT/RBT - Send to Onboarding - Part 2 - Onboarding Specialist Alert (Nov 12 2026)" object 2-72890325 isEnabled false; properties read: [btrbt_collaborator, send_to_onboarding, prioritize_credentialing, onboarding_alert_event, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925735180 "[TXT/VIRTUAL] [6 Hrs Plus 1] BT - Session Length Compliance Email (Session 6 Hrs Plus Tracker)" object 2-72890325 isEnabled false; properties read: [session_6_hrs_plus_tracker, hs_name, hs_value]
FAIL G0-13 BCBA email mirror flow 1925736488 "BCBA - Credentialing ACTIVE Status -> Apply for Email" object 2-72890322 isEnabled false; properties read: [credentialing_checkpoints, request_ucaba_email_address]
FAIL G0-13 BCBA email mirror flow 1925750789 "Team Members - Weekly Check - Staff With No Linked Contact (Email Hannah + Sara)" object 2-72890324 isEnabled false; properties read: [hs_object_id]
PASS G0-14 active cases flow 1925715753 "BT - Active Cases Sync (# of Active Cases / Active Cases)" object 2-72890325 isEnabled true; properties read: [hs_name]
FAIL G0-14 active cases flow 1925723829 "Case - Active Cases Sync on BTs (Case Status changed)" object 0-3 isEnabled false; properties read: [hs_name]
PASS G0-15 stage detail flow 1925724590 "Case - Board View - Stage Detail" object 0-3 isEnabled true; properties read: [case_status, board_stage_detail, dealstage, hs_name, hs_value, hs_lastmodifieddate]
PASS G0-15 stage detail flow 1925725367 "Case - Board View - Stage Detail - Daily Counter Refresh" object 0-3 isEnabled true; properties read: [dealstage, hs_lastmodifieddate]
NOTE G0-15 Case stage firstThreeDays: 1278121498 "🤖First Three Days"; plan module null (fill it)
NOTE G0-15 Case stage serviceReady: 1136629068 "🤖Service Ready"; plan module null (fill it)
NOTE G0-15 Case stage cold: not found by name; plan module null (fill it)
NOTE G0-15 Case stage paused: 1341412154 "🤖Restaffing- Paused-No BTBT)"; plan module null (fill it)
NOTE G0-15 Case stage discharged: 1315313037 "Discharged"; plan module null (fill it)
PASS G0-15 Case stage cleanup1 1383894301: "Prior Service Cleanup"
PASS G0-15 Case stage cleanup2 1383894303: "Prior In Process Cleanup"
PASS G0-15 Case stage cleanup3 1383894302: "Contact Only Cleanup"
PASS G0-15 Case stage cleanup4 1332962645: "Lost in the Shuffle"
  G0-15 bcba stages: 1275899417 "Applied"; 1275899418 "Contacted"; 1275697157 "Sent Application"; 1275697158 "Hiring In Process"; 1363901493 "Hired"; 1275697162 "Paused"; 1275697163 "Disqualified"; 1344955696 "Resigned"; 1344955697 "Terminated"; 1331112264 "Possibility (Apploi)"; 1467178927 "🤖Apploi from Link"
  G0-15 bt stages: 1216616245 "🤖Applied"; 1216616246 "🤖Contacted"; 1263122061 "🤖Sent Application"; 1263122062 "🤖Hiring In Process"; 1275661880 "🤖Hired"; 1216507227 "Paused"; 1263175081 "Disqualified"; 1299798139 "Resigned"; 1299798140 "Terminated"; 1331052049 "🤖Apploi Possibility"; 1432363113 "Apploi Responded"; 1445425691 "Apploi Candidate"; 1466375189 "🤖Apploi from Link"
NOTE G0-9 Case referral_other: type string/text; read-only false
FAIL G0-16 nj_insurance_labels options Aetna / Cigna: Aetna NO, Cigna NO
NOTE G0-18 (P-22): fill GATE.g018 from the property definitions (an unreadable value HubSpot can hold, or false).
PASS G0-11 owner 28317035: exists; Team Member records 1 (expected 1)
PASS G0-11 owner 167266469: exists; Team Member records 0 (expected 0)

Census, read-only. Record IDs only.

(1) Gate boxes held:
  Case: 0
  BCBA: 0
  BT/RBT: 0

(2) Unlinked, sandbox_test_field = true, Entered holds Yes:
  Case: 0
  BCBA: 0
  BT/RBT: 0

(3) Sandbox holders of the Workday values used by the update steps:
  BCBA: none
  BT/RBT: none

(4) Records holding an E2E round name (Azure Test R10, R8, R6, R3):

(5) Records outside this run with sandbox_test_field = true and a gate box true (must be none before E5.1, poller on):
  Case: 0
  BCBA: 0
  BT/RBT: 0
PASS SF4 no older record holds sandbox_test_field and a gate box

(6) The U-45a records (sandbox_test_field blank): U-45a-C not created; U-45a-B not created; U-45a-T not created
PASS SU-11 census: nothing unplanned in (1), (2), (4)

SUMMARY e2e-preflight -: PASS 25, FAIL 46, SKIP 0; records []; HubSpot calls 104; CentralReach calls 0; exit 1
```
## E1.2 SU-9
```
PASS SU-9 6029417: No CR employee holds it
PASS SU-9 7741953: No CR employee holds it
PASS SU-9 3916582: No CR employee holds it
PASS SU-9 5729364: No CR employee holds it
PASS SU-9 5163947: No CR employee holds it
PASS SU-9 7354186: No CR employee holds it
PASS SU-9 6512374: No CR employee holds it
PASS SU-9 5284617: No CR employee holds it

Per row:
  SU-9: PASS 8 / FAIL 0 / SKIP 0

SUMMARY e2e-workday-check SU-9: PASS 8, FAIL 0, SKIP 0; records []; HubSpot calls 0; CentralReach calls 9; exit 0
```
## check:triggers
```

> azure_central_reach@0.1.0 check:triggers
> node scripts/check-triggers.mjs

Case (71)
allergies
allergies__yes__explain
bt_rbt_2_work_schedule
btrbt_work_schedule_2_details
care_coordinator_email
care_coordinator_first_name
care_coordinator_last_name
case_status
coordinator_export_status
current_primary_bt
current_primary_bt_2
dealstage
diagnosis_other
does_your_child_have_any_other_comorbid_diagnoses_
email
enter_in_central_reach
finalized_client_service_hours_post_assessment
guardian_first_name
guardian_last_name
home_apt
hours_bt_work_schedule_1
ia_bcba_name
ia_hours_from_the_ia
important_information
initial_auth_tracks
insurance_1__other__summary
insurance_2
insurance_2__other__summary
insurance_id_1
insurance_id_2
insurance_primary
location
location_city
maladaptive_behaviors__parentguardian
most_recent_asd_diagnosis_date_1
most_recent_asd_diagnosis_date_medicaid
n1_what_type_of_insurance
n97153_approved_assessment_hours_auth_req
npi_number
npi_number__commercial
ongoing_auth_period_start_date
ongoing_autrh_period_end_date
ongoing_central_reach_provider_supplier
phi__policy_holder_dob
phi_date_of_birth
phi_diagnosis
phi_first_name__cloned_
phi_gender
phi_last_name
phone
physician_name
physician_name__commercial
policy_holder_name
postal_code
reassessment_bcba_name
referral_other
referral_source
referring_provider_medicaid_id
service__apt
service__city
service__postal_code
service__stateregion_2
service__street_address
service_address__other
severity_level_clinical
specific_home_location
staffing_status
stateregion
street_address
supervising_bcba_name
work_schedule_details

BCBA (30)
address
apartment__home
assign_states
bcba_in_cr_checklist
care_coordinator_email
care_coordinator_first_name
care_coordinator_last_name
city_home
co_insurance_labels
coordinator_export_status
cr_billing_hold_label
date_of_birth
email
employee_phone
entered_in_centralreach
first_name
gender_new
last_name
lba_licensure__ny
location
medicaid_id__co
medicaid_id__nj
medicaid_id__ny
nj_insurance_labels
ny_insurance_labels
personal_email
postal_code_home
state_home
work_status
workday_id

BT/RBT (22)
active_cases_count
apartment__work
bt_rbt_type
btrbt_in_cr_checklist
city__work_
date_of_birth
email
employee_phone
entered_in_centralreach
first_name
gender
home_apt
last_name
location
location_city
postal_code__work_
postal_code_home
state__work_
state_home
street_address__work_
street_home
workday_id

Contact (4)
email
firstname
lastname
phone
```
