# E2E round 2: creates and read-back output (2026-11-25)

Raw output, CREATES AND READ-BACK ONLY step. Each command is preceded by its UTC start timestamp. No Entered push, no --e2e-push, no e2e-check.sh, no CentralReach or Azure call.

## 2026-11-25T23:30:39Z

`NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --only NYW` (exit 0)

```text
(node:7430) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
E2E sets NYW (spec 3.2). Guardian Contact first, then the records; employees record first with their email, no employee Contact (a workflow makes it); Entered blank, no gate box, sandbox_test_field true, no Workday ID.
Expected after E3: every employee create ends waiting WAITING_FOR_WORKDAY_ID (External System ID = the HubSpot record ID).

NYW: round 13, New York, created by webhook, pattern A; records in order: guardianContact, bcba, bcba2, bt1, bt2, deal.
  Case CR Azure Test R13; BCBA Zeke Swanson Bcba Azure Test Round Thirteen; BT/RBT 1 Jane Swanson Azure Test Round Thirteen (BT); BT/RBT 2 Jill Swanson Azure Test Round Thirteen (RBT, pushed).
  Required fields (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md section 2): all present.

Decoys off: no decoy PATCH is written (opt in with --decoys).
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
Sandbox 52311591 confirmed. Mode: dry run / read-only.
PASS G0-5 creates workflow 1936103707 (deal): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936137336 (bcba): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936103012 (bt): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
NYW/guardianContact: 6 to set
NYW/bcba: 22 to set
NYW/bcba2: 4 to set
NYW/bt1: 13 to set
NYW/bt2: 13 to set
NYW/deal: 58 to set; read-only, not sent: total_hours_btrbt_12
PASS pre-flight: every planned write of NYW passes the write door (creates; no decoys).

Dry run: nothing was written. Re-run with --write.

SUMMARY e2e-sets plan: PASS 4, FAIL 0, SKIP 0; records []; HubSpot calls 117; CentralReach calls 0; exit 0
```

## 2026-11-25T23:31:41Z

`NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --only NYW --write` (exit 1)

```text
(node:7517) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
E2E sets NYW (spec 3.2). Guardian Contact first, then the records; employees record first with their email, no employee Contact (a workflow makes it); Entered blank, no gate box, sandbox_test_field true, no Workday ID.
Expected after E3: every employee create ends waiting WAITING_FOR_WORKDAY_ID (External System ID = the HubSpot record ID).

NYW: round 13, New York, created by webhook, pattern A; records in order: guardianContact, bcba, bcba2, bt1, bt2, deal.
  Case CR Azure Test R13; BCBA Zeke Swanson Bcba Azure Test Round Thirteen; BT/RBT 1 Jane Swanson Azure Test Round Thirteen (BT); BT/RBT 2 Jill Swanson Azure Test Round Thirteen (RBT, pushed).
  Required fields (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md section 2): all present.

Decoys off: no decoy PATCH is written (opt in with --decoys).
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
Sandbox 52311591 confirmed. Mode: WRITE.
PASS G0-5 creates workflow 1936103707 (deal): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936137336 (bcba): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936103012 (bt): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
NYW/guardianContact: 6 to set
NYW/bcba: 22 to set
NYW/bcba2: 4 to set
NYW/bt1: 13 to set
NYW/bt2: 13 to set
NYW/deal: 58 to set; read-only, not sent: total_hours_btrbt_12
PASS pre-flight: every planned write of NYW passes the write door (creates; no decoys).
LINK NYW/guardianContact https://app.hubspot.com/contacts/52311591/record/0-1/265605322656
LINK NYW/bcba https://app.hubspot.com/contacts/52311591/record/2-72890322/67394027576
LINK NYW/bcba2 https://app.hubspot.com/contacts/52311591/record/2-72890322/67384352412
LINK NYW/bt1 https://app.hubspot.com/contacts/52311591/record/2-72890325/67385135681
LINK NYW/bt2 https://app.hubspot.com/contacts/52311591/record/2-72890325/67391717224
LINK NYW/deal https://app.hubspot.com/contacts/52311591/record/0-3/68722613564
NYW: created and saved to round-13.json.

Waiting 60 s for the employee-Contact workflow, the Guardian syncs, the payor and coordinator workflows, then reading back...
PASS B4 NYW/bcba hs:67394027576 email holds the planned value (written by the script at create)
PASS B4 NYW/bcba hs:67394027576: Contact 265593680176 (made by the workflow, not this script) is associated and holds the same email
NOTE NYW/bcba address blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bcba apartment__home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bcba city_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bcba postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bcba state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bcba employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS BL6 NYW/bcba hs:67394027576 ny_insurance_labels holds the planned options (payor workflow)
FAIL BL6 NYW/bcba ny_insurance_labels history: set by INTEGRATION 61797839 = this script's own source (must be the workflow)
PASS BL6 NYW/bcba hs:67394027576 co_insurance_labels holds the planned options (payor workflow)
PASS BL6 NYW/bcba hs:67394027576 nj_insurance_labels holds the planned options (payor workflow)
FAIL BL6 NYW/bcba nj_insurance_labels history: set by INTEGRATION 61797839 = this script's own source (must be the workflow)
PASS T2 NYW/bt1 hs:67385135681 email holds the planned value (written by the script at create)
NOTE NYW/bt1 hs:67385135681: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 NYW/bt1 hs:67385135681: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE NYW/bt1 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS T2 NYW/bt2 hs:67391717224 email holds the planned value (written by the script at create)
NOTE NYW/bt2 hs:67391717224: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 NYW/bt2 hs:67391717224: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE NYW/bt2 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
FAIL C10 NYW/deal hs:68722613564 coordinator_export_status ready: STOP before this Case's push (stop rule 10)
SKIP B11 NYW/bcba hs:67394027576 coordinator_export_status blank (stop rule 10b)
STOP before E3 for NYW: C10 Case coordinator failed above (stop rules 10 and G0-12). Do not run E3-ENTER-W for this set until --e2e-readback shows them PASS. B11 (BCBA coordinator) is not ready either: the BCBA proves nothing for BCBA-137 this round (stop rule 10b).
NOTE NYW/deal referral_source blank after 60 s (Contact-fed, optional)
NOTE NYW/deal referral_other blank after 60 s (Contact-fed, optional)

Links: docs/workstreams/architecture-update/sandbox-rounds/e2e-record-links.md. Entered is blank on every record; E3-ENTER-W enters them.

SUMMARY e2e-sets write: PASS 11, FAIL 5, SKIP 1; records [265605322656, 67394027576, 67384352412, 67385135681, 67391717224, 68722613564]; HubSpot calls 141; CentralReach calls 0; exit 1
```

## 2026-11-25T23:33:30Z

`NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --only COW,NJW,NJB` (exit 0)

```text
(node:7564) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
E2E sets COW, NJW, NJB (spec 3.2). Guardian Contact first, then the records; employees record first with their email, no employee Contact (a workflow makes it); Entered blank, no gate box, sandbox_test_field true, no Workday ID.
Expected after E3: every employee create ends waiting WAITING_FOR_WORKDAY_ID (External System ID = the HubSpot record ID).

COW: round 11, Colorado, created by webhook, pattern B; records in order: guardianContact, bcba, bcba2, bt1, bt2, deal.
  Case CR Azure Test R11; BCBA Zeke Swanson Bcba Azure Test Round Eleven; BT/RBT 1 Jane Swanson Azure Test Round Eleven (BT); BT/RBT 2 Jill Swanson Azure Test Round Eleven (RBT, pushed).
  Required fields (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md section 2): all present.

NJW: round 6, New Jersey, created by webhook, pattern C-full; records in order: guardianContact, bcba, bcba2, bt1, bt2, deal.
  Case CR Azure Test R6; BCBA Zeke Swanson Bcba Azure Test Round Six; BT/RBT 1 Jane Swanson Azure Test Round Six (BT); BT/RBT 2 Jill Swanson Azure Test Round Six (RBT, pushed).
  Required fields (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md section 2): all present.

NJB: round 3, New Jersey, created by poller (Case, BCBA, BT/RBT 1, inside WH-503), pattern C; records in order: guardianContact, bcba, bcba2, bt1, bt2, deal.
  Case CR Azure Test R3; BCBA Zeke Swanson Bcba Azure Test Round Three; BT/RBT 1 Jane Swanson Azure Test Round Three (BT); BT/RBT 2 Jill Swanson Azure Test Round Three (BT, not pushed).
  Required fields (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md section 2): all present.

Decoys off: no decoy PATCH is written (opt in with --decoys).
Sandbox 52311591 confirmed. Mode: dry run / read-only.
PASS G0-5 creates workflow 1936103707 (deal): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936137336 (bcba): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936103012 (bt): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
COW/guardianContact: 8 to set
COW/bcba: 22 to set
COW/bcba2: 4 to set
COW/bt1: 13 to set
COW/bt2: 13 to set
COW/deal: 58 to set; read-only, not sent: total_hours_btrbt_12
NJW/guardianContact: 8 to set
NJW/bcba: 19 to set
NJW/bcba2: 4 to set
NJW/bt1: 13 to set
NJW/bt2: 13 to set
NJW/deal: 58 to set
NJB/guardianContact: 3 to set
NJB/bcba: 16 to set
NJB/bcba2: 4 to set
NJB/bt1: 13 to set
NJB/bt2: 13 to set
NJB/deal: 49 to set
PASS pre-flight: every planned write of COW, NJW, NJB passes the write door (creates; no decoys).

Dry run: nothing was written. Re-run with --write.

SUMMARY e2e-sets plan: PASS 4, FAIL 0, SKIP 0; records []; HubSpot calls 144; CentralReach calls 0; exit 0
```

## 2026-11-25T23:36:52Z

`NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-readback --only NYW` (exit 1)

```text
(node:7812) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
Sandbox 52311591 confirmed. Mode: dry run / read-only.
PASS B4 NYW/bcba hs:67394027576 email holds the planned value (written by the script at create)
PASS B4 NYW/bcba hs:67394027576: Contact 265593680176 (made by the workflow, not this script) is associated and holds the same email
NOTE NYW/bcba address blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bcba apartment__home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bcba city_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bcba postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bcba state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bcba employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS BL6 NYW/bcba hs:67394027576 ny_insurance_labels holds the planned options (payor workflow)
FAIL BL6 NYW/bcba ny_insurance_labels history: set by INTEGRATION 61797839 = this script's own source (must be the workflow)
PASS BL6 NYW/bcba hs:67394027576 co_insurance_labels holds the planned options (payor workflow)
PASS BL6 NYW/bcba hs:67394027576 nj_insurance_labels holds the planned options (payor workflow)
FAIL BL6 NYW/bcba nj_insurance_labels history: set by INTEGRATION 61797839 = this script's own source (must be the workflow)
PASS T2 NYW/bt1 hs:67385135681 email holds the planned value (written by the script at create)
NOTE NYW/bt1 hs:67385135681: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 NYW/bt1 hs:67385135681: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE NYW/bt1 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS T2 NYW/bt2 hs:67391717224 email holds the planned value (written by the script at create)
NOTE NYW/bt2 hs:67391717224: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 NYW/bt2 hs:67391717224: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE NYW/bt2 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
FAIL C10 NYW/deal hs:68722613564 coordinator_export_status ready: STOP before this Case's push (stop rule 10)
SKIP B11 NYW/bcba hs:67394027576 coordinator_export_status blank (stop rule 10b)
STOP before E3 for NYW: C10 Case coordinator failed above (stop rules 10 and G0-12). Do not run E3-ENTER-W for this set until --e2e-readback shows them PASS. B11 (BCBA coordinator) is not ready either: the BCBA proves nothing for BCBA-137 this round (stop rule 10b).
NOTE NYW/deal referral_source blank after 60 s (Contact-fed, optional)
NOTE NYW/deal referral_other blank after 60 s (Contact-fed, optional)

SUMMARY e2e-readback NYW: PASS 7, FAIL 5, SKIP 1; records []; HubSpot calls 9; CentralReach calls 0; exit 1
```

## 2026-11-25T23:37:00Z

`NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --only COW,NJW,NJB --write` (exit 1)

```text
(node:7841) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
E2E sets COW, NJW, NJB (spec 3.2). Guardian Contact first, then the records; employees record first with their email, no employee Contact (a workflow makes it); Entered blank, no gate box, sandbox_test_field true, no Workday ID.
Expected after E3: every employee create ends waiting WAITING_FOR_WORKDAY_ID (External System ID = the HubSpot record ID).

COW: round 11, Colorado, created by webhook, pattern B; records in order: guardianContact, bcba, bcba2, bt1, bt2, deal.
  Case CR Azure Test R11; BCBA Zeke Swanson Bcba Azure Test Round Eleven; BT/RBT 1 Jane Swanson Azure Test Round Eleven (BT); BT/RBT 2 Jill Swanson Azure Test Round Eleven (RBT, pushed).
  Required fields (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md section 2): all present.

NJW: round 6, New Jersey, created by webhook, pattern C-full; records in order: guardianContact, bcba, bcba2, bt1, bt2, deal.
  Case CR Azure Test R6; BCBA Zeke Swanson Bcba Azure Test Round Six; BT/RBT 1 Jane Swanson Azure Test Round Six (BT); BT/RBT 2 Jill Swanson Azure Test Round Six (RBT, pushed).
  Required fields (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md section 2): all present.

NJB: round 3, New Jersey, created by poller (Case, BCBA, BT/RBT 1, inside WH-503), pattern C; records in order: guardianContact, bcba, bcba2, bt1, bt2, deal.
  Case CR Azure Test R3; BCBA Zeke Swanson Bcba Azure Test Round Three; BT/RBT 1 Jane Swanson Azure Test Round Three (BT); BT/RBT 2 Jill Swanson Azure Test Round Three (BT, not pushed).
  Required fields (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md section 2): all present.

Decoys off: no decoy PATCH is written (opt in with --decoys).
Sandbox 52311591 confirmed. Mode: WRITE.
PASS G0-5 creates workflow 1936103707 (deal): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936137336 (bcba): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936103012 (bt): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
COW/guardianContact: 8 to set
COW/bcba: 22 to set
COW/bcba2: 4 to set
COW/bt1: 13 to set
COW/bt2: 13 to set
COW/deal: 58 to set; read-only, not sent: total_hours_btrbt_12
NJW/guardianContact: 8 to set
NJW/bcba: 19 to set
NJW/bcba2: 4 to set
NJW/bt1: 13 to set
NJW/bt2: 13 to set
NJW/deal: 58 to set
NJB/guardianContact: 3 to set
NJB/bcba: 16 to set
NJB/bcba2: 4 to set
NJB/bt1: 13 to set
NJB/bt2: 13 to set
NJB/deal: 49 to set
PASS pre-flight: every planned write of COW, NJW, NJB passes the write door (creates; no decoys).
LINK COW/guardianContact https://app.hubspot.com/contacts/52311591/record/0-1/265597373203
LINK COW/bcba https://app.hubspot.com/contacts/52311591/record/2-72890322/67394720395
LINK COW/bcba2 https://app.hubspot.com/contacts/52311591/record/2-72890322/67384969069
LINK COW/bt1 https://app.hubspot.com/contacts/52311591/record/2-72890325/67393855050
LINK COW/bt2 https://app.hubspot.com/contacts/52311591/record/2-72890325/67384934724
LINK COW/deal https://app.hubspot.com/contacts/52311591/record/0-3/68745315718
COW: created and saved to round-11.json.
LINK NJW/guardianContact https://app.hubspot.com/contacts/52311591/record/0-1/265587645705
LINK NJW/bcba https://app.hubspot.com/contacts/52311591/record/2-72890322/67394507784
LINK NJW/bcba2 https://app.hubspot.com/contacts/52311591/record/2-72890322/67394822582
LINK NJW/bt1 https://app.hubspot.com/contacts/52311591/record/2-72890325/67385032486
LINK NJW/bt2 https://app.hubspot.com/contacts/52311591/record/2-72890325/67384741781
LINK NJW/deal https://app.hubspot.com/contacts/52311591/record/0-3/68741947917
NJW: created and saved to round-6.json.
LINK NJB/guardianContact https://app.hubspot.com/contacts/52311591/record/0-1/265596875113
LINK NJB/bcba https://app.hubspot.com/contacts/52311591/record/2-72890322/67369271871
LINK NJB/bcba2 https://app.hubspot.com/contacts/52311591/record/2-72890322/67394355889
LINK NJB/bt1 https://app.hubspot.com/contacts/52311591/record/2-72890325/67385214273
LINK NJB/bt2 https://app.hubspot.com/contacts/52311591/record/2-72890325/67385109912
LINK NJB/deal https://app.hubspot.com/contacts/52311591/record/0-3/68713241897
NJB: created and saved to round-3.json.

Waiting 60 s for the employee-Contact workflow, the Guardian syncs, the payor and coordinator workflows, then reading back...
PASS B4 COW/bcba hs:67394720395 email holds the planned value (written by the script at create)
PASS B4 COW/bcba hs:67394720395: Contact 265596849822 (made by the workflow, not this script) is associated and holds the same email
NOTE COW/bcba address blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bcba apartment__home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bcba city_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bcba postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bcba state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bcba employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS BL6 COW/bcba hs:67394720395 ny_insurance_labels holds the planned options (payor workflow)
FAIL BL6 COW/bcba ny_insurance_labels history: set by INTEGRATION 61797839 = this script's own source (must be the workflow)
PASS BL6 COW/bcba hs:67394720395 co_insurance_labels holds the planned options (payor workflow)
FAIL BL6 COW/bcba co_insurance_labels history: set by INTEGRATION 61797839 = this script's own source (must be the workflow)
PASS BL6 COW/bcba hs:67394720395 nj_insurance_labels holds the planned options (payor workflow)
FAIL BL6 COW/bcba nj_insurance_labels history: set by INTEGRATION 61797839 = this script's own source (must be the workflow)
PASS T2 COW/bt1 hs:67393855050 email holds the planned value (written by the script at create)
NOTE COW/bt1 hs:67393855050: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 COW/bt1 hs:67393855050: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE COW/bt1 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt1 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt1 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt1 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt1 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt1 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt1 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS T2 COW/bt2 hs:67384934724 email holds the planned value (written by the script at create)
NOTE COW/bt2 hs:67384934724: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 COW/bt2 hs:67384934724: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE COW/bt2 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt2 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt2 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt2 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt2 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt2 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt2 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
FAIL C10 COW/deal hs:68745315718 coordinator_export_status ready: STOP before this Case's push (stop rule 10)
SKIP B11 COW/bcba hs:67394720395 coordinator_export_status blank (stop rule 10b)
STOP before E3 for COW: C10 Case coordinator failed above (stop rules 10 and G0-12). Do not run E3-ENTER-W for this set until --e2e-readback shows them PASS. B11 (BCBA coordinator) is not ready either: the BCBA proves nothing for BCBA-137 this round (stop rule 10b).
NOTE COW/deal referral_other blank after 60 s (Contact-fed, optional)
PASS B4 NJW/bcba hs:67394507784 email holds the planned value (written by the script at create)
PASS B4 NJW/bcba hs:67394507784: Contact 265606198350 (made by the workflow, not this script) is associated and holds the same email
NOTE NJW/bcba address blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bcba apartment__home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bcba city_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bcba postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bcba state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bcba employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS BL6 NJW/bcba hs:67394507784 ny_insurance_labels holds the planned options (payor workflow)
PASS BL6 NJW/bcba hs:67394507784 co_insurance_labels holds the planned options (payor workflow)
PASS BL6 NJW/bcba hs:67394507784 nj_insurance_labels holds the planned options (payor workflow)
FAIL BL6 NJW/bcba nj_insurance_labels history: set by INTEGRATION 61797839 = this script's own source (must be the workflow)
PASS T2 NJW/bt1 hs:67385032486 email holds the planned value (written by the script at create)
NOTE NJW/bt1 hs:67385032486: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 NJW/bt1 hs:67385032486: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE NJW/bt1 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt1 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt1 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt1 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt1 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt1 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt1 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS T2 NJW/bt2 hs:67384741781 email holds the planned value (written by the script at create)
NOTE NJW/bt2 hs:67384741781: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 NJW/bt2 hs:67384741781: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE NJW/bt2 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt2 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt2 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt2 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt2 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt2 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt2 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
FAIL C10 NJW/deal hs:68741947917 coordinator_export_status ready: STOP before this Case's push (stop rule 10)
SKIP B11 NJW/bcba hs:67394507784 coordinator_export_status blank (stop rule 10b)
STOP before E3 for NJW: C10 Case coordinator failed above (stop rules 10 and G0-12). Do not run E3-ENTER-W for this set until --e2e-readback shows them PASS. B11 (BCBA coordinator) is not ready either: the BCBA proves nothing for BCBA-137 this round (stop rule 10b).
NOTE NJW/deal referral_other blank after 60 s (Contact-fed, optional)
PASS B4 NJB/bcba hs:67369271871 email holds the planned value (written by the script at create)
PASS B4 NJB/bcba hs:67369271871: Contact 265604152399 (made by the workflow, not this script) is associated and holds the same email
NOTE NJB/bcba address blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bcba apartment__home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bcba city_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bcba postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bcba state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bcba employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS BL6 NJB/bcba hs:67369271871 ny_insurance_labels holds the planned options (payor workflow)
PASS BL6 NJB/bcba hs:67369271871 co_insurance_labels holds the planned options (payor workflow)
PASS BL6 NJB/bcba hs:67369271871 nj_insurance_labels holds the planned options (payor workflow)
FAIL BL6 NJB/bcba nj_insurance_labels history: set by INTEGRATION 61797839 = this script's own source (must be the workflow)
PASS T2 NJB/bt1 hs:67385214273 email holds the planned value (written by the script at create)
NOTE NJB/bt1 hs:67385214273: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 NJB/bt1 hs:67385214273: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE NJB/bt1 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt1 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt1 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt1 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt1 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt1 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt1 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS T2 NJB/bt2 hs:67385109912 email holds the planned value (written by the script at create)
NOTE NJB/bt2 hs:67385109912: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 NJB/bt2 hs:67385109912: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE NJB/bt2 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt2 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt2 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt2 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt2 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt2 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt2 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
FAIL C10 NJB/deal hs:68713241897 coordinator_export_status ready: STOP before this Case's push (stop rule 10)
SKIP B11 NJB/bcba hs:67369271871 coordinator_export_status blank (stop rule 10b)
STOP before E3 for NJB: C10 Case coordinator failed above (stop rules 10 and G0-12). Do not run E3-ENTER-W for this set until --e2e-readback shows them PASS. B11 (BCBA coordinator) is not ready either: the BCBA proves nothing for BCBA-137 this round (stop rule 10b).
NOTE NJB/deal email blank after 60 s (Contact-fed, optional)
NOTE NJB/deal phone blank after 60 s (Contact-fed, optional)
NOTE NJB/deal location blank after 60 s (Contact-fed, optional)
NOTE NJB/deal referral_other blank after 60 s (Contact-fed, optional)

Links: docs/workstreams/architecture-update/sandbox-rounds/e2e-record-links.md. Entered is blank on every record; E3-ENTER-W enters them.

SUMMARY e2e-sets write: PASS 25, FAIL 14, SKIP 3; records [265597373203, 67394720395, 67384969069, 67393855050, 67384934724, 68745315718, 265587645705, 67394507784, 67394822582, 67385032486, 67384741781, 68741947917, 265596875113, 67369271871, 67394355889, 67385214273, 67385109912, 68713241897]; HubSpot calls 216; CentralReach calls 0; exit 1
```

## 2026-11-25T23:39:18Z

Step 5: `NODE_USE_ENV_PROXY=1 node $TMPDIR/step5.mjs` (GET-only scratch script: imports hs, main, setPlan; main(["--census"]) first; email and phone shown as <test value>) (exit 0)

```text
(node:8079) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
Sandbox 52311591 confirmed. Mode: dry run / read-only.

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

(4) Records holding an E2E round name (Azure Test R13, R11, R6, R3):
  Case R13: 68722613564 planned
  Case R11: 68745315718 planned
  Case R6: 68741947917 planned
  Case R3: 68713241897 planned
  BCBA R13: 67394027576 planned; 67384352412 planned
  BCBA R11: 67394720395 planned; 67384969069 planned
  BCBA R6: 67394507784 planned; 67394822582 planned
  BCBA R3: 67369271871 planned; 67394355889 planned
  BT/RBT R13: 67385135681 planned; 67391717224 planned
  BT/RBT R11: 67393855050 planned; 67384934724 planned
  BT/RBT R6: 67385032486 planned; 67384741781 planned
  BT/RBT R3: 67385214273 planned; 67385109912 planned

(5) Records outside this run with sandbox_test_field = true and a gate box true (must be none before E5.1, poller on):
  Case: 0
  BCBA: 0
  BT/RBT: 0
PASS SF4 no older record holds sandbox_test_field and a gate box

(6) The U-45a records (sandbox_test_field blank): U-45a-C not created; U-45a-B not created; U-45a-T not created
PASS SU-11 census: nothing unplanned in (1), (2), (4)

SUMMARY census -: PASS 2, FAIL 0, SKIP 0; records []; HubSpot calls 24; CentralReach calls 0; exit 0

=== NYW/bcba 2-72890322/67394027576
record createdate undefined; email <test value> (matches plan: true)
  record employee_phone = (blank)
  record state_home = null
  record postal_code_home = null
  record address = null
  record city_home = null
  associated Contacts: 1 -> 265593680176 [USER_DEFINED/191]
  Contact 265593680176: createdate 2026-11-25T23:32:21.705Z; email <test value> (matches plan: true); firstname null; lastname null; phone (blank); address null; city null; state null; zip null; date_of_birth null
    email history: 2026-11-25T23:32:21.705Z AUTOMATION_PLATFORM enrollmentId:3006048383040;actionExecutionIndex:5 = <test value>
    firstname history: none

=== NYW/bt1 2-72890325/67385135681
record createdate undefined; email <test value> (matches plan: true)
  record employee_phone = (blank)
  record state_home = null
  record postal_code_home = null
  record date_of_birth = null
  record street_home = null
  record location_city = null
  associated Contacts: 0

=== NYW/deal 0-3/68722613564
  coordinator_export_status = "ready"; history: 2026-11-25T23:32:20.770Z INTEGRATION 61797839 = "ready" | 2026-11-25T23:32:20.053Z INTEGRATION 61797839 = "refreshing"
  care_coordinator_first_name = "Test"; history: 2026-11-25T23:32:20.770Z INTEGRATION 61797839 = "Test"
  care_coordinator_last_name = "Coordinator"; history: 2026-11-25T23:32:20.770Z INTEGRATION 61797839 = "Coordinator"
  care_coordinator_email = <test value>; history: 2026-11-25T23:32:20.770Z INTEGRATION 61797839 = <test value>

=== NYW/bcba labels 2-72890322/67394027576
  ny_insurance_labels = "Carelon-NY;Cigna-NY;MCD FFS-NY"; planned at create by script: "(not in create body)"; history: 2026-11-25T23:32:19.184Z INTEGRATION 61797839 = "Carelon-NY;Cigna-NY;MCD FFS-NY"
  co_insurance_labels = null; planned at create by script: "(not in create body)"; history: none
  nj_insurance_labels = "Horizon-NJ;MCD-NJ"; planned at create by script: "(not in create body)"; history: 2026-11-25T23:32:19.184Z INTEGRATION 61797839 = "Horizon-NJ;MCD-NJ"
```

## 2026-11-25T23:39:46Z

Step 5 follow-up: `NODE_USE_ENV_PROXY=1 node $TMPDIR/step5b.mjs` (read-only: census first, then GETs and a Contact search by email; census output omitted, same as above)

```text
BCBA create-body payor keys: ny_medicaid__status, ny_cigna__status, ny_carelon__status, nj_medicaid__status, nj_horizon__status
NYW/bcba hs_createdate 2026-11-25T23:32:15.217Z; first_name history 2026-11-25T23:32:15.217Z INTEGRATION 61797839; email history 2026-11-25T23:32:15.217Z INTEGRATION 61797839
  Contacts anywhere with the NYW/bcba email: 265593680176 (created 2026-11-25T23:32:21.705Z)
NYW/bt1 hs_createdate 2026-11-25T23:32:16.479Z; first_name history 2026-11-25T23:32:16.479Z INTEGRATION 61797839; email history 2026-11-25T23:32:16.479Z INTEGRATION 61797839
  Contacts anywhere with the NYW/bt1 email: none
```

## 2026-11-26T00:07:32Z

`NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-readback --only NYW,COW,NJW,NJB` (exit 1)

```text
(node:11973) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
Sandbox 52311591 confirmed. Mode: dry run / read-only.
PASS B4 NYW/bcba hs:67394027576 email holds the planned value (written by the script at create)
PASS B4 NYW/bcba hs:67394027576: Contact 265593680176 (made by the workflow, not this script) is associated and holds the same email
NOTE NYW/bcba address blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bcba apartment__home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bcba city_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bcba postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bcba state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bcba employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS BL6 NYW/bcba hs:67394027576 ny_insurance_labels holds the planned options (payor workflow)
FAIL BL6 NYW/bcba ny_insurance_labels history: set by INTEGRATION 61797839 = this script's own source (must be the workflow)
PASS BL6 NYW/bcba hs:67394027576 co_insurance_labels holds the planned options (payor workflow)
PASS BL6 NYW/bcba hs:67394027576 nj_insurance_labels holds the planned options (payor workflow)
FAIL BL6 NYW/bcba nj_insurance_labels history: set by INTEGRATION 61797839 = this script's own source (must be the workflow)
PASS T2 NYW/bt1 hs:67385135681 email holds the planned value (written by the script at create)
NOTE NYW/bt1 hs:67385135681: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 NYW/bt1 hs:67385135681: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE NYW/bt1 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt1 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS T2 NYW/bt2 hs:67391717224 email holds the planned value (written by the script at create)
NOTE NYW/bt2 hs:67391717224: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 NYW/bt2 hs:67391717224: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE NYW/bt2 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NYW/bt2 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
FAIL C10 NYW/deal hs:68722613564 coordinator_export_status ready: STOP before this Case's push (stop rule 10)
SKIP B11 NYW/bcba hs:67394027576 coordinator_export_status blank (stop rule 10b)
STOP before E3 for NYW: C10 Case coordinator failed above (stop rules 10 and G0-12). Do not run E3-ENTER-W for this set until --e2e-readback shows them PASS. B11 (BCBA coordinator) is not ready either: the BCBA proves nothing for BCBA-137 this round (stop rule 10b).
NOTE NYW/deal referral_source blank after 60 s (Contact-fed, optional)
NOTE NYW/deal referral_other blank after 60 s (Contact-fed, optional)
PASS B4 COW/bcba hs:67394720395 email holds the planned value (written by the script at create)
PASS B4 COW/bcba hs:67394720395: Contact 265596849822 (made by the workflow, not this script) is associated and holds the same email
NOTE COW/bcba address blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bcba apartment__home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bcba city_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bcba postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bcba state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bcba employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS BL6 COW/bcba hs:67394720395 ny_insurance_labels holds the planned options (payor workflow)
FAIL BL6 COW/bcba ny_insurance_labels history: set by INTEGRATION 61797839 = this script's own source (must be the workflow)
PASS BL6 COW/bcba hs:67394720395 co_insurance_labels holds the planned options (payor workflow)
FAIL BL6 COW/bcba co_insurance_labels history: set by INTEGRATION 61797839 = this script's own source (must be the workflow)
PASS BL6 COW/bcba hs:67394720395 nj_insurance_labels holds the planned options (payor workflow)
FAIL BL6 COW/bcba nj_insurance_labels history: set by INTEGRATION 61797839 = this script's own source (must be the workflow)
PASS T2 COW/bt1 hs:67393855050 email holds the planned value (written by the script at create)
NOTE COW/bt1 hs:67393855050: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 COW/bt1 hs:67393855050: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE COW/bt1 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt1 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt1 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt1 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt1 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt1 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt1 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS T2 COW/bt2 hs:67384934724 email holds the planned value (written by the script at create)
NOTE COW/bt2 hs:67384934724: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 COW/bt2 hs:67384934724: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE COW/bt2 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt2 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt2 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt2 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt2 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt2 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE COW/bt2 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
FAIL C10 COW/deal hs:68745315718 coordinator_export_status ready: STOP before this Case's push (stop rule 10)
SKIP B11 COW/bcba hs:67394720395 coordinator_export_status blank (stop rule 10b)
STOP before E3 for COW: C10 Case coordinator failed above (stop rules 10 and G0-12). Do not run E3-ENTER-W for this set until --e2e-readback shows them PASS. B11 (BCBA coordinator) is not ready either: the BCBA proves nothing for BCBA-137 this round (stop rule 10b).
NOTE COW/deal referral_other blank after 60 s (Contact-fed, optional)
PASS B4 NJW/bcba hs:67394507784 email holds the planned value (written by the script at create)
PASS B4 NJW/bcba hs:67394507784: Contact 265606198350 (made by the workflow, not this script) is associated and holds the same email
NOTE NJW/bcba address blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bcba apartment__home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bcba city_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bcba postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bcba state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bcba employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS BL6 NJW/bcba hs:67394507784 ny_insurance_labels holds the planned options (payor workflow)
PASS BL6 NJW/bcba hs:67394507784 co_insurance_labels holds the planned options (payor workflow)
PASS BL6 NJW/bcba hs:67394507784 nj_insurance_labels holds the planned options (payor workflow)
FAIL BL6 NJW/bcba nj_insurance_labels history: set by INTEGRATION 61797839 = this script's own source (must be the workflow)
PASS T2 NJW/bt1 hs:67385032486 email holds the planned value (written by the script at create)
NOTE NJW/bt1 hs:67385032486: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 NJW/bt1 hs:67385032486: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE NJW/bt1 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt1 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt1 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt1 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt1 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt1 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt1 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS T2 NJW/bt2 hs:67384741781 email holds the planned value (written by the script at create)
NOTE NJW/bt2 hs:67384741781: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 NJW/bt2 hs:67384741781: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE NJW/bt2 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt2 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt2 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt2 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt2 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt2 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJW/bt2 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
FAIL C10 NJW/deal hs:68741947917 coordinator_export_status ready: STOP before this Case's push (stop rule 10)
SKIP B11 NJW/bcba hs:67394507784 coordinator_export_status blank (stop rule 10b)
STOP before E3 for NJW: C10 Case coordinator failed above (stop rules 10 and G0-12). Do not run E3-ENTER-W for this set until --e2e-readback shows them PASS. B11 (BCBA coordinator) is not ready either: the BCBA proves nothing for BCBA-137 this round (stop rule 10b).
NOTE NJW/deal referral_other blank after 60 s (Contact-fed, optional)
PASS B4 NJB/bcba hs:67369271871 email holds the planned value (written by the script at create)
PASS B4 NJB/bcba hs:67369271871: Contact 265604152399 (made by the workflow, not this script) is associated and holds the same email
NOTE NJB/bcba address blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bcba apartment__home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bcba city_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bcba postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bcba state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bcba employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS BL6 NJB/bcba hs:67369271871 ny_insurance_labels holds the planned options (payor workflow)
PASS BL6 NJB/bcba hs:67369271871 co_insurance_labels holds the planned options (payor workflow)
PASS BL6 NJB/bcba hs:67369271871 nj_insurance_labels holds the planned options (payor workflow)
FAIL BL6 NJB/bcba nj_insurance_labels history: set by INTEGRATION 61797839 = this script's own source (must be the workflow)
PASS T2 NJB/bt1 hs:67385214273 email holds the planned value (written by the script at create)
NOTE NJB/bt1 hs:67385214273: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 NJB/bt1 hs:67385214273: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE NJB/bt1 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt1 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt1 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt1 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt1 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt1 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt1 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
PASS T2 NJB/bt2 hs:67385109912 email holds the planned value (written by the script at create)
NOTE NJB/bt2 hs:67385109912: 0 associated Contact(s), none with the planned email after 60 s.
FAIL T2 NJB/bt2 hs:67385109912: no associated Contact holds the planned email: the Contact-creating workflow did not act (does not block E3-ENTER-W; the CentralReach create does not depend on the Contact; read again with --e2e-readback)
NOTE NJB/bt2 street_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt2 location_city blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt2 postal_code_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt2 state_home blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt2 employee_phone blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt2 gender blank after 60 s (a property sync from the workflow-made Contact, optional)
NOTE NJB/bt2 date_of_birth blank after 60 s (a property sync from the workflow-made Contact, optional)
FAIL C10 NJB/deal hs:68713241897 coordinator_export_status ready: STOP before this Case's push (stop rule 10)
SKIP B11 NJB/bcba hs:67369271871 coordinator_export_status blank (stop rule 10b)
STOP before E3 for NJB: C10 Case coordinator failed above (stop rules 10 and G0-12). Do not run E3-ENTER-W for this set until --e2e-readback shows them PASS. B11 (BCBA coordinator) is not ready either: the BCBA proves nothing for BCBA-137 this round (stop rule 10b).
NOTE NJB/deal email blank after 60 s (Contact-fed, optional)
NOTE NJB/deal phone blank after 60 s (Contact-fed, optional)
NOTE NJB/deal location blank after 60 s (Contact-fed, optional)
NOTE NJB/deal referral_other blank after 60 s (Contact-fed, optional)

SUMMARY e2e-readback NYW,COW,NJW,NJB: PASS 28, FAIL 19, SKIP 4; records []; HubSpot calls 33; CentralReach calls 0; exit 1
```

## 2026-11-26T00:07:54Z

Case coordinator GET: `NODE_USE_ENV_PROXY=1 node $TMPDIR/cases.mjs` (read-only: census first, census output omitted; email shown only as set/blank)

```text
NYW Case 68722613564: coordinator_export_status "ready"; first "Test"; last "Coordinator"; care_coordinator_email set; hubspot_owner_id "161391908"
  coordinator_export_status history: 2026-11-25T23:32:20.770Z INTEGRATION 61797839 = "ready" | 2026-11-25T23:32:20.053Z INTEGRATION 61797839 = "refreshing"
  hubspot_owner_id history: 2026-11-25T23:32:17.504Z INTEGRATION 61797839 = "161391908"
COW Case 68745315718: coordinator_export_status "ready"; first "Test"; last "Coordinator"; care_coordinator_email set; hubspot_owner_id "161391908"
  coordinator_export_status history: 2026-11-25T23:37:48.154Z INTEGRATION 61797839 = "ready" | 2026-11-25T23:37:47.536Z INTEGRATION 61797839 = "refreshing"
  hubspot_owner_id history: 2026-11-25T23:37:44.477Z INTEGRATION 61797839 = "161391908"
NJW Case 68741947917: coordinator_export_status "ready"; first "Test"; last "Coordinator"; care_coordinator_email set; hubspot_owner_id "161391908"
  coordinator_export_status history: 2026-11-25T23:37:54.559Z INTEGRATION 61797839 = "ready" | 2026-11-25T23:37:53.993Z INTEGRATION 61797839 = "refreshing"
  hubspot_owner_id history: 2026-11-25T23:37:51.273Z INTEGRATION 61797839 = "161391908"
NJB Case 68713241897: coordinator_export_status "ready"; first "Test"; last "Coordinator"; care_coordinator_email set; hubspot_owner_id "161391908"
  coordinator_export_status history: 2026-11-25T23:38:02.365Z INTEGRATION 61797839 = "ready" | 2026-11-25T23:38:01.708Z INTEGRATION 61797839 = "refreshing"
  hubspot_owner_id history: 2026-11-25T23:37:58.382Z INTEGRATION 61797839 = "161391908"
```

