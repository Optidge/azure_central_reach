# E2E round 2: E3-ENTER-W part 1 (NY-W Entered) and E3-NYW check output (2026-11-25)

Raw output, critical tester. Each command is preceded by its UTC start timestamp (the UTC date is 2026-11-26; the New York day is 2026-11-25). Secrets and email addresses excluded. Every node command ran from the repo root with `NODE_USE_ENV_PROXY=1`.

## 2026-11-26T00:10:01Z

`NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-readback --only NYW`

```text
(node:12464) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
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
PASS C10 NYW/deal hs:68722613564 coordinator_export_status ready with the test names and an email hash
SKIP B11 NYW/bcba hs:67394027576 coordinator_export_status blank (stop rule 10b)
NOTE NYW/deal referral_source blank after 60 s (Contact-fed, optional)
NOTE NYW/deal referral_other blank after 60 s (Contact-fed, optional)

SUMMARY e2e-readback NYW: PASS 8, FAIL 4, SKIP 1; records []; HubSpot calls 9; CentralReach calls 0; exit 1
exit 1
```

## 2026-11-26T00:10:09Z

`NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-push E3-ENTER-W --part 1` (dry run)

```text
(node:12493) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
Push E3-ENTER-W (run sheet E3.1), part 1 of 2:
  [1] row NYW-T NYW/bt1 hs:67385135681: entered_in_centralreach="Yes"
  [2] row NYW-T2 NYW/bt2 hs:67391717224: entered_in_centralreach="Yes"
  [3] row NYW-B NYW/bcba hs:67394027576: entered_in_centralreach="Yes"
  [4] row NYW-C NYW/deal hs:68722613564: enter_in_central_reach="Yes"
  [5] MANUAL: CHECK (NY-W smoke, N3): read `e2e-check.sh E3-NYW` (one webhook create per record, the Case success, the three employees waiting under their HubSpot IDs). When it passes, report to Zeke with the HubSpot and CentralReach links (no wait) and run part 2 (CO-W, NJ-W). The only client stop is before poller-on at E5.1.
Next: --e2e-push E3-ENTER-W --part 2 (after the MANUAL step above).
Sandbox 52311591 confirmed. Mode: dry run / read-only.
Dry run: every target verified and its required fields read. Nothing was written. Re-run with --write.

SUMMARY e2e-push E3-ENTER-W: PASS 0, FAIL 0, SKIP 0; records []; HubSpot calls 8; CentralReach calls 0; exit 0
exit 0
```

## 2026-11-26T00:10:20Z

`NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-push E3-ENTER-W --part 1 --write` (each output line prefixed with its UTC time by the tester; the script's SUMMARY says exit 1; the tester's "exit" capture after the pipe came out blank)

```text
[00:10:20Z] (node:12525) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
[00:10:20Z] (Use `node --trace-warnings ...` to show where the warning was created)
[00:10:20Z] ERROR: failed to copy trust settings of system certificate-25291
[00:10:20Z] ERROR: failed to copy trust settings of system certificate-25291
[00:10:20Z] ERROR: failed to copy trust settings of system certificate-25291
[00:10:20Z] ERROR: failed to copy trust settings of system certificate-25291
[00:10:20Z] Push E3-ENTER-W (run sheet E3.1), part 1 of 2:
[00:10:20Z]   [1] row NYW-T NYW/bt1 hs:67385135681: entered_in_centralreach="Yes"
[00:10:20Z]   [2] row NYW-T2 NYW/bt2 hs:67391717224: entered_in_centralreach="Yes"
[00:10:20Z]   [3] row NYW-B NYW/bcba hs:67394027576: entered_in_centralreach="Yes"
[00:10:20Z]   [4] row NYW-C NYW/deal hs:68722613564: enter_in_central_reach="Yes"
[00:10:20Z]   [5] MANUAL: CHECK (NY-W smoke, N3): read `e2e-check.sh E3-NYW` (one webhook create per record, the Case success, the three employees waiting under their HubSpot IDs). When it passes, report to Zeke with the HubSpot and CentralReach links (no wait) and run part 2 (CO-W, NJ-W). The only client stop is before poller-on at E5.1.
[00:10:20Z] Next: --e2e-push E3-ENTER-W --part 2 (after the MANUAL step above).
[00:10:20Z] Sandbox 52311591 confirmed. Mode: WRITE.
[00:10:23Z] PASS NYW-T NYW/bt1 hs:67385135681 applied: entered_in_centralreach="Yes"
[00:12:18Z] FAIL LV-41 NYW-T hs:67385135681: creates box ticked at 2026-11-26T00:12:02.396Z by AUTOMATION_PLATFORM enrollmentId:3005965071431;actionExecutionIndex:0 (expected workflow 1936103012)
[00:12:18Z] FAIL STOP (S1): the creates workflow did not tick centralreach_creates_only (creates box ticked at 2026-11-26T00:12:02.396Z by AUTOMATION_PLATFORM enrollmentId:3005965071431;actionExecutionIndex:0 (expected workflow 1936103012)). The remaining 3 edit(s) of this part are NOT written: NYW-T2 | NYW-B | NYW-C. Find the cause (creates workflow ON and its date filter, the webhook) before any further Entered write.
[00:12:18Z] 
[00:12:18Z] SUMMARY e2e-push E3-ENTER-W: PASS 1, FAIL 2, SKIP 0; records [67385135681]; HubSpot calls 16; CentralReach calls 0; exit 1
exit 
end 2026-11-26T00:12:18Z
```

## 2026-11-26T00:12:56Z

`NODE_USE_ENV_PROXY=1 bash scripts/sandbox/e2e-check.sh E3-NYW` (run outside the command sandbox for az; read-only). Run after the S1 STOP, to record the one record that was Entered; no further Entered write was made.

```text
=== 1/3 HubSpot: create-test-records.mjs --e2e-status E3-NYW ===
Sandbox 52311591 confirmed. Mode: dry run / read-only.

NYW/deal hs:68722613564 https://app.hubspot.com/contacts/52311591/record/0-3/68722613564: Entered ""; sandbox_test_field true; creates blank; updates blank; CR ID -; link no; last_sync_status blank; last_sync_error code -; last_sync_at -
  history case_status: "Warm" at 2026-11-25T23:32:17.504Z source INTEGRATION 61797839
  history coordinator_export_status: "ready" at 2026-11-25T23:32:20.770Z source INTEGRATION 61797839
  history coordinator_export_status: "refreshing" at 2026-11-25T23:32:20.053Z source INTEGRATION 61797839
  history email: <test value> at 2026-11-25T23:32:19.714Z source CALCULATED sourceTimestamp=1795649534573;evaluationType=SYNC;sourceObjectTypeId=0-1;sourceObjectId=265605322656;sourcePropertyName=email
  lists: [150, 158, 473, 1412, 1463, 1485, 1489]; promote segment 1495 not a member
FAIL LV-41 NYW-C hs:68722613564: creates box never ticked (expected workflow 1936103707)
FAIL BR4-P NYW-C hs:68722613564: T1 CR ID none; T3 updates tick none; T1 -> T3 - min (expected promote workflow 1935391552 within 15 min; stop rule 5)
FAIL E3-NYW NYW-C hs:68722613564: last_sync_status blank: last_sync_status blank, expected success

NYW/bcba hs:67394027576 https://app.hubspot.com/contacts/52311591/record/2-72890322/67394027576: Entered ""; sandbox_test_field true; creates blank; updates blank; CR ID -; link no; last_sync_status blank; last_sync_error code -; last_sync_at -
  history email: <test value> at 2026-11-25T23:32:15.217Z source INTEGRATION 61797839
  history ny_insurance_labels: "Carelon-NY;Cigna-NY;MCD FFS-NY" at 2026-11-25T23:32:19.184Z source INTEGRATION 61797839
  history nj_insurance_labels: "Horizon-NJ;MCD-NJ" at 2026-11-25T23:32:19.184Z source INTEGRATION 61797839
  lists: [514, 748, 1069, 1464]; promote segment 1496 not a member
FAIL LV-41 NYW-B hs:67394027576: creates box never ticked (expected workflow 1936137336)
FAIL BR4-P NYW-B hs:67394027576: T1 CR ID none; T3 updates tick none; T1 -> T3 - min (expected promote workflow 1935383679 within 15 min; stop rule 5)
FAIL E3-NYW NYW-B hs:67394027576: last_sync_status blank: last_sync_status blank, expected waiting; last_sync_error is not "Waiting for the Workday ID" (WAITING_FOR_WORKDAY_ID)

NYW/bt1 hs:67385135681 https://app.hubspot.com/contacts/52311591/record/2-72890325/67385135681: Entered "Yes"; sandbox_test_field true; creates true; updates blank; CR ID 5391070; link yes; last_sync_status waiting; last_sync_error code (text); last_sync_at 2026-11-26T00:12:07.281Z
  history centralreach_creates_only: "true" at 2026-11-26T00:12:02.396Z source AUTOMATION_PLATFORM enrollmentId:3005965071431;actionExecutionIndex:0
  history email: <test value> at 2026-11-25T23:32:16.479Z source INTEGRATION 61797839
  lists: [1418, 1465, 1488, 1500]; promote segment 1497 not a member
FAIL LV-41 NYW-T hs:67385135681: creates box ticked at 2026-11-26T00:12:02.396Z by AUTOMATION_PLATFORM enrollmentId:3005965071431;actionExecutionIndex:0 (expected workflow 1936103012)
FAIL BR4-P NYW-T hs:67385135681: T1 CR ID 2026-11-26T00:12:06.779Z; T3 updates tick none; T1 -> T3 - min (expected promote workflow 1935391616 within 15 min; stop rule 5)
PASS E3-NYW NYW-T hs:67385135681: last_sync_status waiting (expected waiting, reason "Waiting for the Workday ID")

NYW/bt2 hs:67391717224 https://app.hubspot.com/contacts/52311591/record/2-72890325/67391717224: Entered ""; sandbox_test_field true; creates blank; updates blank; CR ID -; link no; last_sync_status blank; last_sync_error code -; last_sync_at -
  history email: <test value> at 2026-11-25T23:32:17.027Z source INTEGRATION 61797839
  lists: [1418, 1465]; promote segment 1497 not a member
FAIL LV-41 NYW-T2 hs:67391717224: creates box never ticked (expected workflow 1936103012)
FAIL BR4-P NYW-T2 hs:67391717224: T1 CR ID none; T3 updates tick none; T1 -> T3 - min (expected promote workflow 1935391616 within 15 min; stop rule 5)
FAIL E3-NYW NYW-T2 hs:67391717224: last_sync_status blank: last_sync_status blank, expected waiting; last_sync_error is not "Waiting for the Workday ID" (WAITING_FOR_WORKDAY_ID)

KQL written: /var/folders/rm/mrtw9wn93b72_g20rd5hw40c0000gn/T/e2e-E3-NYW.kql
AZ: az monitor app-insights query --app df1c0c8f-12fe-41b7-a022-e3e5f1989f2e --offset 3h --analytics-query @/var/folders/rm/mrtw9wn93b72_g20rd5hw40c0000gn/T/e2e-E3-NYW.kql -o json --query "tables[0].rows"

SUMMARY e2e-status E3-NYW: PASS 1, FAIL 11, SKIP 0; records [68722613564, 67394027576, 67385135681, 67391717224]; HubSpot calls 9; CentralReach calls 0; exit 1

=== 2/3 CentralReach: check-cr-record.mjs --e2e E3-NYW ===

Check E3-NYW (step create). Read-only GETs.
FAIL C5 NYW/deal hs:68722613564 cr:- no CR client holds External System ID 68722613564
FAIL B2/T2 NYW/bcba hs:67394027576 cr:- no CR employee holds External System ID 67394027576
SKIP T1 NYW/bt1 hs:67385135681 cr:5391070 SCREEN: contact form: CR screen
PASS T2 NYW/bt1 hs:67385135681 cr:5391070 externalSystemId: expected "67385135681" actual "67385135681"
PASS T2 NYW/bt1 hs:67385135681 cr:5391070 firstName: expected "Jane" actual "Jane"
PASS T2 NYW/bt1 hs:67385135681 cr:5391070 lastName: expected "Swanson Azure Test R13" actual "Swanson Azure Test R13"
PASS T2 NYW/bt1 hs:67385135681 cr:5391070 primaryEmail: expected "<email removed>" actual "<email removed>"
SKIP T2 dateOfBirth NYW/bt1 hs:67385135681 cr:5391070 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
SKIP T3 NYW/bt1 hs:67385135681 cr:5391070 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
SKIP T4 NYW/bt1 hs:67385135681 cr:5391070 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
PASS T5 NYW/bt1 hs:67385135681 cr:5391070 addressLine2: expected "Apt 13C" actual "Apt 13C"
PASS T6 NYW/bt1 hs:67385135681 cr:5391070 Meta 133819: expected "1305 Work Plaza, Suite 13, New York, NY 10005" actual "1305 Work Plaza, Suite 13, New York, NY 10005"
PASS T7 NYW/bt1 hs:67385135681 cr:5391070 Meta 147882: expected "" actual ""
PASS T8 NYW/bt1 hs:67385135681 cr:5391070 Meta 138703: expected "https://app.hubspot.com/contacts/52311591/record/2-72890325/67385135681" actual "https://app.hubspot.com/contacts/52311591/record/2-72890325/67385135681"
SKIP T9 NYW/bt1 hs:67385135681 cr:5391070 held (Zeke 2026-11-23): BT/RBT personal email (O-51)
PASS B11-5 (no 140495 on a BT/RBT) NYW/bt1 hs:67385135681 cr:5391070 Meta 140495: expected "" actual ""
PASS TL1 NYW/bt1 hs:67385135681 cr:5391070 labels: expected [1132655] actual [1132655]
SKIP TL2 NYW/bt1 hs:67385135681 cr:5391070 deferred (Zeke 2026-11-23): no Virginia label
PASS TL3 NYW/bt1 hs:67385135681 cr:5391070 labels: expected [1052630] actual [1052630]
PASS TL4 NYW/bt1 hs:67385135681 cr:5391070 labels: expected [1052618, 1052643] actual [1052618, 1052643]
PASS TL4 (no staffing label) NYW/bt1 hs:67385135681 cr:5391070 labels: expected [] actual []
  NYW/bt1 hs:67385135681 cr:5391070 labels held [1052618, 1052630, 1052643, 1132655]; extra in a checked group []; extra, not checked []
FAIL B2/T2 NYW/bt2 hs:67391717224 cr:- no CR employee holds External System ID 67391717224

Per row:
  C5: PASS 0 / FAIL 1 / SKIP 0
  B2/T2: PASS 0 / FAIL 2 / SKIP 0
  T1: PASS 0 / FAIL 0 / SKIP 1
  T2: PASS 4 / FAIL 0 / SKIP 0
  T2 dateOfBirth: PASS 0 / FAIL 0 / SKIP 1
  T3: PASS 0 / FAIL 0 / SKIP 1
  T4: PASS 0 / FAIL 0 / SKIP 1
  T5: PASS 1 / FAIL 0 / SKIP 0
  T6: PASS 1 / FAIL 0 / SKIP 0
  T7: PASS 1 / FAIL 0 / SKIP 0
  T8: PASS 1 / FAIL 0 / SKIP 0
  T9: PASS 0 / FAIL 0 / SKIP 1
  B11-5 (no 140495 on a BT/RBT): PASS 1 / FAIL 0 / SKIP 0
  TL1: PASS 1 / FAIL 0 / SKIP 0
  TL2: PASS 0 / FAIL 0 / SKIP 1
  TL3: PASS 1 / FAIL 0 / SKIP 0
  TL4: PASS 1 / FAIL 0 / SKIP 0
  TL4 (no staffing label): PASS 1 / FAIL 0 / SKIP 0

SUMMARY e2e E3-NYW: PASS 13, FAIL 3, SKIP 6; records [hs:68722613564, hs:67394027576, hs:67385135681, cr:5391070, hs:67391717224]; HubSpot calls 0; CentralReach calls 8; exit 1

=== 3/3 App Insights ===
[
  [
    "67385135681",
    "2026-11-26T00:10:38.9489714Z",
    "hubspotWorkflow",
    "skipped",
    "create",
    "record_gate",
    "[]",
    null,
    "0",
    "[]",
    "WEBHOOK ARRIVAL 38.3 min after the edit",
    "HTTP 202 at 00:10:31 (0.1 min before the run)"
  ],
  [
    "67385135681",
    "2026-11-26T00:12:07.5447817Z",
    "hubspotWorkflow",
    "waiting",
    "",
    "WAITING_FOR_WORKDAY_ID",
    "[{\"kind\":\"lookup\",\"status\":404},{\"kind\":\"create\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200}]",
    null,
    "0",
    "[\"employee.addressLine1\",\"employee.addressLine2\",\"employee.city\",\"employee.dateOfBirth\",\"employee.externalSystemId\",\"employee.firstName\",\"employee.gender\",\"employee.lastName\",\"employee.phoneCell\",\"employee.primaryEmail\",\"employee.stateProvince\",\"employee.zipPostalCode\",\"identity.checklistTicked\",\"identity.workdayId\",\"labels\",\"metadata.133819\",\"metadata.138703\",\"metadata.147882\"]",
    "WEBHOOK ARRIVAL 38.3 min after the edit",
    "HTTP 202 at 00:12:03 (0.1 min before the run)"
  ]
]
exit 1
```

## 2026-11-26T00:13:39Z

Read-only App Insights queries (outside the command sandbox). Query files are copies in the scratchpad: `record-timeline.kql` with recordId 67385135681, editTime 2026-11-26 00:10:23, since 2h; `errors-retries-deadletters.kql` with since 1h.

`az monitor app-insights query --app df1c0c8f-12fe-41b7-a022-e3e5f1989f2e --offset 2h --analytics-query @<scratchpad>/timeline-bt1.kql -o json --query "tables[0].rows"` then `az monitor app-insights query --app df1c0c8f-12fe-41b7-a022-e3e5f1989f2e --offset 1h --analytics-query @<scratchpad>/errors-1h.kql -o json --query "tables[0].rows"`

```text
== timeline bt1
[
  [
    "2026-11-26T00:10:31.0170947Z",
    "log",
    1,
    "",
    "HubSpot webhook accepted.",
    "HubSpot webhook accepted. {\ntarget: 'employee',\nobjectTypeId: '2-72890325',\nrecordId: '67385135681'\n}",
    "",
    "",
    "WEBHOOK ARRIVAL",
    0.1
  ],
  [
    "2026-11-26T00:10:38.4764307Z",
    "host",
    1,
    "processEmployeeQueue",
    "Executing 'Functions.processEmployeeQueue' (Reason='(null)', Id=7864911c-151e-4563-bbd9-0c159c3e37f2)",
    "",
    "7864911c-151e-4563-bbd9-0c159c3e37f2",
    "bb823817cfc33e2fde8d9511dce72832",
    "",
    0.3
  ],
  [
    "2026-11-26T00:10:38.4768486Z",
    "host",
    1,
    "processEmployeeQueue",
    "Trigger Details: MessageId: bb38c6daf54654c145472bc91b1ffee1ebbded2d49692498d1bc839844740eca, SequenceNumber: 1279, DeliveryCount: 1, EnqueuedTimeUtc: 2026-11-26T00:10:30.9990000+00:00, LockedUntilUtc: 2026-11-26T00:11:38.3900000+00:00, SessionId: (null)",
    "",
    "7864911c-151e-4563-bbd9-0c159c3e37f2",
    "bb823817cfc33e2fde8d9511dce72832",
    "",
    0.3
  ],
  [
    "2026-11-26T00:10:38.493561Z",
    "log",
    1,
    "processEmployeeQueue",
    "Employee queue message accepted.",
    "Employee queue message accepted. {\nfunctionName: 'processEmployeeQueue',\ninvocationId: '7864911c-151e-4563-bbd9-0c159c3e37f2',\nrecordId: '67385135681',\nemployeeType: 'bt_rbt',\nworkflow: 'employeeSync',\nhsLastModifiedDate: '',\nattempt: '0',\nmessageId: 'bb38c6daf54654c145472bc91b1ffee1ebbded2d49692498d1bc839844740eca',\ndeliveryCount: '1',\nenqueuedTimeUtc: '2026-11-26T00:10:30.999'\n}",
    "7864911c-151e-4563-bbd9-0c159c3e37f2",
    "bb823817cfc33e2fde8d9511dce72832",
    "queued",
    0.3
  ],
  [
    "2026-11-26T00:10:38.9487744Z",
    "log",
    1,
    "processEmployeeQueue",
    "Employee sync skipped by eligibility gate.",
    "Employee sync skipped by eligibility gate. {\nworkflow: 'employeeSync',\nrecordId: '67385135681',\nemployeeType: 'bt_rbt',\nsource: 'hubspotWorkflow',\nreason: 'record_gate',\ngate: 'create',\nlinked: 'false',\ninvocationId: '7864911c-151e-4563-bbd9-0c159c3e37f2'\n}",
    "7864911c-151e-4563-bbd9-0c159c3e37f2",
    "bb823817cfc33e2fde8d9511dce72832",
    "",
    0.3
  ],
  [
    "2026-11-26T00:10:38.9489714Z",
    "log",
    1,
    "processEmployeeQueue",
    "Sync run summary.",
    "Sync run summary. {\nworkflow: 'employeeSync:bt_rbt',\nrecordId: '67385135681',\nportalId: '52311591',\nsource: 'hubspotWorkflow',\ninvocationId: '7864911c-151e-4563-bbd9-0c159c3e37f2',\nattempt: '0',\noutcome: 'skipped',\nreasonCode: 'record_gate',\noperation: 'none',\nchangedFieldNames: '[]',\ncrCalls: '[]',\nlabels: '',\nwriteback: '{\"written\":false,\"status\":null}',\ngate: 'create'\n}",
    "7864911c-151e-4563-bbd9-0c159c3e37f2",
    "bb823817cfc33e2fde8d9511dce72832",
    "run: source hubspotWorkflow, outcome skipped, gate create",
    0.3
  ],
  [
    "2026-11-26T00:10:38.9831613Z",
    "log",
    1,
    "processEmployeeQueue",
    "Employee queue message processed.",
    "Employee queue message processed. {\nfunctionName: 'processEmployeeQueue',\ninvocationId: '7864911c-151e-4563-bbd9-0c159c3e37f2',\nrecordId: '67385135681',\nemployeeType: 'bt_rbt',\nworkflow: 'employeeSync',\nhsLastModifiedDate: '',\nattempt: '0',\nmessageId: 'bb38c6daf54654c145472bc91b1ffee1ebbded2d49692498d1bc839844740eca',\ndeliveryCount: '1',\nenqueuedTimeUtc: '2026-11-26T00:10:30.999',\nstatus: 'skipped',\noperation: '',\ncrContactId: '',\nmetadataUpdatedCount: '',\nmetadataFailedCount: '',\nwritebackFallbackUsed: ''\n}",
    "7864911c-151e-4563-bbd9-0c159c3e37f2",
    "bb823817cfc33e2fde8d9511dce72832",
    "",
    0.3
  ],
  [
    "2026-11-26T00:10:38.9874499Z",
    "host",
    1,
    "processEmployeeQueue",
    "Executed 'Functions.processEmployeeQueue' (Succeeded, Id=7864911c-151e-4563-bbd9-0c159c3e37f2, Duration=524ms)",
    "",
    "7864911c-151e-4563-bbd9-0c159c3e37f2",
    "bb823817cfc33e2fde8d9511dce72832",
    "",
    0.3
  ],
  [
    "2026-11-26T00:12:03.0559376Z",
    "log",
    1,
    "",
    "HubSpot webhook accepted.",
    "HubSpot webhook accepted. {\ntarget: 'employee',\nobjectTypeId: '2-72890325',\nrecordId: '67385135681'\n}",
    "",
    "",
    "WEBHOOK ARRIVAL",
    1.7
  ],
  [
    "2026-11-26T00:12:03.0571752Z",
    "host",
    1,
    "processEmployeeQueue",
    "Executing 'Functions.processEmployeeQueue' (Reason='(null)', Id=969a94c5-6057-4d28-9d0e-e4605ce2a1e7)",
    "",
    "969a94c5-6057-4d28-9d0e-e4605ce2a1e7",
    "8c15f40dfd0e3d7bf3df31fa21b2de26",
    "",
    1.7
  ],
  [
    "2026-11-26T00:12:03.0572943Z",
    "host",
    1,
    "processEmployeeQueue",
    "Trigger Details: MessageId: b5b49372f6fdceb9cd3257c082f4d23bd4a53e8485ec473b4083e58d441d8fc5, SequenceNumber: 1280, DeliveryCount: 1, EnqueuedTimeUtc: 2026-11-26T00:12:03.0260000+00:00, LockedUntilUtc: 2026-11-26T00:13:03.0420000+00:00, SessionId: (null)",
    "",
    "969a94c5-6057-4d28-9d0e-e4605ce2a1e7",
    "8c15f40dfd0e3d7bf3df31fa21b2de26",
    "",
    1.7
  ],
  [
    "2026-11-26T00:12:03.0614933Z",
    "log",
    1,
    "processEmployeeQueue",
    "Employee queue message accepted.",
    "Employee queue message accepted. {\nfunctionName: 'processEmployeeQueue',\ninvocationId: '969a94c5-6057-4d28-9d0e-e4605ce2a1e7',\nrecordId: '67385135681',\nemployeeType: 'bt_rbt',\nworkflow: 'employeeSync',\nhsLastModifiedDate: '',\nattempt: '0',\nmessageId: 'b5b49372f6fdceb9cd3257c082f4d23bd4a53e8485ec473b4083e58d441d8fc5',\ndeliveryCount: '1',\nenqueuedTimeUtc: '2026-11-26T00:12:03.026'\n}",
    "969a94c5-6057-4d28-9d0e-e4605ce2a1e7",
    "8c15f40dfd0e3d7bf3df31fa21b2de26",
    "queued",
    1.7
  ],
  [
    "2026-11-26T00:12:06.9464187Z",
    "log",
    1,
    "processEmployeeQueue",
    "Employee created in Central Reach with the placeholder date of birth.",
    "Employee created in Central Reach with the placeholder date of birth. {\nworkflow: 'employeeSync',\nrecordId: '67385135681',\nemployeeType: 'bt_rbt',\ncrContactId: '5391070',\ninvocationId: '969a94c5-6057-4d28-9d0e-e4605ce2a1e7'\n}",
    "969a94c5-6057-4d28-9d0e-e4605ce2a1e7",
    "8c15f40dfd0e3d7bf3df31fa21b2de26",
    "",
    1.7
  ],
  [
    "2026-11-26T00:12:07.2814602Z",
    "log",
    1,
    "processEmployeeQueue",
    "Employee sync compared mapped state.",
    "Employee sync compared mapped state. {\nworkflow: 'employeeSync',\nrecordId: '67385135681',\nemployeeType: 'bt_rbt',\nsource: 'hubspotWorkflow',\nmappingVersion: 'stage7-2026-11-23',\noutcome: 'waiting',\nchangedFieldNames: '[\"employee.addressLine1\",\"employee.addressLine2\",\"employee.city\",\"employee.dateOfBirth\",\"employee.externalSystemId\",\"employee.firstName\",\"employee.gender\",\"employee.lastName\",\"employee.phoneCell\",\"employee.primaryEmail\",\"employee.stateProvince\",\"employee.zipPostalCode\",\"identity.checklistTicked\",\"identity.workdayId\",\"labels\",\"metadata.133819\",\"metadata.138703\",\"metadata.147882\"]',\ninvocationId: '969a94c5-6057-4d28-9d0e-e4605ce2a1e7'\n}",
    "969a94c5-6057-4d28-9d0e-e4605ce2a1e7",
    "8c15f40dfd0e3d7bf3df31fa21b2de26",
    "",
    1.7
  ],
  [
    "2026-11-26T00:12:07.5447817Z",
    "log",
    1,
    "processEmployeeQueue",
    "Sync run summary.",
    "Sync run summary. {\nworkflow: 'employeeSync:bt_rbt',\nrecordId: '67385135681',\nportalId: '52311591',\nsource: 'hubspotWorkflow',\ninvocationId: '969a94c5-6057-4d28-9d0e-e4605ce2a1e7',\nattempt: '0',\noutcome: 'waiting',\nreasonCode: 'WAITING_FOR_WORKDAY_ID',\noperation: 'create',\nchangedFieldNames: '[\"employee.addressLine1\",\"employee.addressLine2\",\"employee.city\",\"employee.dateOfBirth\",\"employee.externalSystemId\",\"employee.firstName\",\"employee.gender\",\"employee.lastName\",\"employee.phoneCell\",\"employee.primaryEmail\",\"employee.stateProvince\",\"employee.zipPostalCode\",\"identity.checklistTicked\",\"identity.workdayId\",\"labels\",\"metadata.133819\",\"metadata.138703\",\"metadata.147882\"]',\ncrCalls: '[{\"kind\":\"lookup\",\"status\":404},{\"kind\":\"create\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200}]',\nlabels: '{\"postedLabelIds\":null,\"confirmed\":true,\"skipWindowHeldBack\":false}',\nwriteback: '{\"written\":true,\"status\":\"waiting\"}'\n}",
    "969a94c5-6057-4d28-9d0e-e4605ce2a1e7",
    "8c15f40dfd0e3d7bf3df31fa21b2de26",
    "run: source hubspotWorkflow, outcome waiting",
    1.7
  ],
  [
    "2026-11-26T00:12:07.5745575Z",
    "log",
    1,
    "processEmployeeQueue",
    "Employee queue message processed.",
    "Employee queue message processed. {\nfunctionName: 'processEmployeeQueue',\ninvocationId: '969a94c5-6057-4d28-9d0e-e4605ce2a1e7',\nrecordId: '67385135681',\nemployeeType: 'bt_rbt',\nworkflow: 'employeeSync',\nhsLastModifiedDate: '',\nattempt: '0',\nmessageId: 'b5b49372f6fdceb9cd3257c082f4d23bd4a53e8485ec473b4083e58d441d8fc5',\ndeliveryCount: '1',\nenqueuedTimeUtc: '2026-11-26T00:12:03.026',\nstatus: 'waiting',\noperation: 'create',\ncrContactId: '5391070',\nmetadataUpdatedCount: '2',\nmetadataFailedCount: '0',\nwritebackFallbackUsed: 'false'\n}",
    "969a94c5-6057-4d28-9d0e-e4605ce2a1e7",
    "8c15f40dfd0e3d7bf3df31fa21b2de26",
    "",
    1.7
  ],
  [
    "2026-11-26T00:12:07.5752051Z",
    "host",
    1,
    "processEmployeeQueue",
    "Executed 'Functions.processEmployeeQueue' (Succeeded, Id=969a94c5-6057-4d28-9d0e-e4605ce2a1e7, Duration=4518ms)",
    "",
    "969a94c5-6057-4d28-9d0e-e4605ce2a1e7",
    "8c15f40dfd0e3d7bf3df31fa21b2de26",
    "",
    1.7
  ]
]
exit 0
== errors 1h
[
  [
    "2026-11-26T00:12:06.9464187Z",
    "warn/error",
    1,
    "processEmployeeQueue",
    "67385135681",
    "",
    "",
    "",
    "Employee created in Central Reach with the placeholder date of birth.",
    "Employee created in Central Reach with the placeholder date of birth. {\nworkflow: 'employeeSync',\nrecordId: '67385135681',\nemployeeType: 'bt_rbt',\ncrContactId: '5391070',\ninvocationId: '969a94c5-6057-4d28-9d0e-e4605ce2a1e7'\n}",
    "969a94c5-6057-4d28-9d0e-e4605ce2a1e7",
    "8c15f40dfd0e3d7bf3df31fa21b2de26"
  ]
]
exit 0
```

## 2026-11-26T00:14:02Z

Read-only App Insights `requests` rows 00:09 to 00:30 UTC (outside the command sandbox):

```kql
requests
| where timestamp between (datetime(2026-11-26 00:09:00) .. datetime(2026-11-26 00:30:00))
| project timestamp, name, resultCode, success, duration, operation_Id, id, cloud_RoleInstance
| order by timestamp asc
```

`az monitor app-insights query --app df1c0c8f-12fe-41b7-a022-e3e5f1989f2e --offset 1h --analytics-query @<scratchpad>/requests.kql -o json --query "tables[0].rows"`

```text
[
  [
    "2026-11-26T00:10:00.0055169Z",
    "intakePoller",
    "0",
    "True",
    875.5579,
    "f313414a1b7eb24849398c3eed38ac7f",
    "2ef44babfb2d8a16",
    "0--1e339502-06a5-4dde-b637-76834d5ea951"
  ],
  [
    "2026-11-26T00:10:30.1974742Z",
    "hubspotWebhook",
    "202",
    "True",
    827.1994,
    "c9a8f3e218e5e88403992f59b6b5e527",
    "0a42ebce0ba5387a",
    "0--2f42dbfd-d201-4c33-8c9d-a4b71ae1efc2"
  ],
  [
    "2026-11-26T00:12:03.0121671Z",
    "hubspotWebhook",
    "202",
    "True",
    49.1077,
    "625f36a664e0992d37fcdb64267bfa12",
    "6944347830826311",
    "0--2f42dbfd-d201-4c33-8c9d-a4b71ae1efc2"
  ],
  [
    "2026-11-26T00:12:03.0563205Z",
    "processEmployeeQueue",
    "0",
    "True",
    4597.6837,
    "8c15f40dfd0e3d7bf3df31fa21b2de26",
    "5d4c8df75ed32221",
    "0--e1e3493b-90c5-42a5-8441-77a9061afa00"
  ]
]
exit 0
```

## 2026-11-26T00:22:22Z

`NODE_USE_ENV_PROXY=1 bash scripts/sandbox/e2e-check.sh E3-NYW` (re-check 10 minutes after the BT/RBT 1 creates tick; outside the command sandbox for az; read-only)

```text
=== 1/3 HubSpot: create-test-records.mjs --e2e-status E3-NYW ===
Sandbox 52311591 confirmed. Mode: dry run / read-only.

NYW/deal hs:68722613564 https://app.hubspot.com/contacts/52311591/record/0-3/68722613564: Entered ""; sandbox_test_field true; creates blank; updates blank; CR ID -; link no; last_sync_status blank; last_sync_error code -; last_sync_at -
  history case_status: "Warm" at 2026-11-25T23:32:17.504Z source INTEGRATION 61797839
  history coordinator_export_status: "ready" at 2026-11-25T23:32:20.770Z source INTEGRATION 61797839
  history coordinator_export_status: "refreshing" at 2026-11-25T23:32:20.053Z source INTEGRATION 61797839
  history email: <test value> at 2026-11-25T23:32:19.714Z source CALCULATED sourceTimestamp=1795649534573;evaluationType=SYNC;sourceObjectTypeId=0-1;sourceObjectId=265605322656;sourcePropertyName=email
  lists: [150, 158, 473, 1412, 1463, 1485, 1489]; promote segment 1495 not a member
FAIL LV-41 NYW-C hs:68722613564: creates box never ticked (expected workflow 1936103707)
FAIL BR4-P NYW-C hs:68722613564: T1 CR ID none; T3 updates tick none; T1 -> T3 - min (expected promote workflow 1935391552 within 15 min; stop rule 5)
FAIL E3-NYW NYW-C hs:68722613564: last_sync_status blank: last_sync_status blank, expected success

NYW/bcba hs:67394027576 https://app.hubspot.com/contacts/52311591/record/2-72890322/67394027576: Entered ""; sandbox_test_field true; creates blank; updates blank; CR ID -; link no; last_sync_status blank; last_sync_error code -; last_sync_at -
  history email: <test value> at 2026-11-25T23:32:15.217Z source INTEGRATION 61797839
  history ny_insurance_labels: "Carelon-NY;Cigna-NY;MCD FFS-NY" at 2026-11-25T23:32:19.184Z source INTEGRATION 61797839
  history nj_insurance_labels: "Horizon-NJ;MCD-NJ" at 2026-11-25T23:32:19.184Z source INTEGRATION 61797839
  lists: [514, 748, 1069, 1464]; promote segment 1496 not a member
FAIL LV-41 NYW-B hs:67394027576: creates box never ticked (expected workflow 1936137336)
FAIL BR4-P NYW-B hs:67394027576: T1 CR ID none; T3 updates tick none; T1 -> T3 - min (expected promote workflow 1935383679 within 15 min; stop rule 5)
FAIL E3-NYW NYW-B hs:67394027576: last_sync_status blank: last_sync_status blank, expected waiting; last_sync_error is not "Waiting for the Workday ID" (WAITING_FOR_WORKDAY_ID)

NYW/bt1 hs:67385135681 https://app.hubspot.com/contacts/52311591/record/2-72890325/67385135681: Entered "Yes"; sandbox_test_field true; creates true; updates true; CR ID 5391070; link yes; last_sync_status waiting; last_sync_error code (text); last_sync_at 2026-11-26T00:12:07.281Z
  history centralreach_creates_only: "true" at 2026-11-26T00:12:02.396Z source AUTOMATION_PLATFORM enrollmentId:3005965071431;actionExecutionIndex:0
  history centralreach_updates_only: "true" at 2026-11-26T00:13:40.844Z source AUTOMATION_PLATFORM enrollmentId:3006111767372;actionExecutionIndex:0
  history email: <test value> at 2026-11-25T23:32:16.479Z source INTEGRATION 61797839
  lists: [1418, 1465, 1488, 1497]; promote segment 1497 member
FAIL LV-41 NYW-T hs:67385135681: creates box ticked at 2026-11-26T00:12:02.396Z by AUTOMATION_PLATFORM enrollmentId:3005965071431;actionExecutionIndex:0 (expected workflow 1936103012)
FAIL BR4-P NYW-T hs:67385135681: T1 CR ID 2026-11-26T00:12:06.779Z; T3 updates tick 2026-11-26T00:13:40.844Z by enrollmentId:3006111767372;actionExecutionIndex:0; T1 -> T3 1.6 min (expected promote workflow 1935391616 within 15 min; stop rule 5)
PASS E3-NYW NYW-T hs:67385135681: last_sync_status waiting (expected waiting, reason "Waiting for the Workday ID")

NYW/bt2 hs:67391717224 https://app.hubspot.com/contacts/52311591/record/2-72890325/67391717224: Entered ""; sandbox_test_field true; creates blank; updates blank; CR ID -; link no; last_sync_status blank; last_sync_error code -; last_sync_at -
  history email: <test value> at 2026-11-25T23:32:17.027Z source INTEGRATION 61797839
  lists: [1418, 1465]; promote segment 1497 not a member
FAIL LV-41 NYW-T2 hs:67391717224: creates box never ticked (expected workflow 1936103012)
FAIL BR4-P NYW-T2 hs:67391717224: T1 CR ID none; T3 updates tick none; T1 -> T3 - min (expected promote workflow 1935391616 within 15 min; stop rule 5)
FAIL E3-NYW NYW-T2 hs:67391717224: last_sync_status blank: last_sync_status blank, expected waiting; last_sync_error is not "Waiting for the Workday ID" (WAITING_FOR_WORKDAY_ID)

KQL written: /var/folders/rm/mrtw9wn93b72_g20rd5hw40c0000gn/T/e2e-E3-NYW.kql
AZ: az monitor app-insights query --app df1c0c8f-12fe-41b7-a022-e3e5f1989f2e --offset 3h --analytics-query @/var/folders/rm/mrtw9wn93b72_g20rd5hw40c0000gn/T/e2e-E3-NYW.kql -o json --query "tables[0].rows"

SUMMARY e2e-status E3-NYW: PASS 1, FAIL 11, SKIP 0; records [68722613564, 67394027576, 67385135681, 67391717224]; HubSpot calls 9; CentralReach calls 0; exit 1

=== 2/3 CentralReach: check-cr-record.mjs --e2e E3-NYW ===

Check E3-NYW (step create). Read-only GETs.
FAIL C5 NYW/deal hs:68722613564 cr:- no CR client holds External System ID 68722613564
FAIL B2/T2 NYW/bcba hs:67394027576 cr:- no CR employee holds External System ID 67394027576
SKIP T1 NYW/bt1 hs:67385135681 cr:5391070 SCREEN: contact form: CR screen
PASS T2 NYW/bt1 hs:67385135681 cr:5391070 externalSystemId: expected "67385135681" actual "67385135681"
PASS T2 NYW/bt1 hs:67385135681 cr:5391070 firstName: expected "Jane" actual "Jane"
PASS T2 NYW/bt1 hs:67385135681 cr:5391070 lastName: expected "Swanson Azure Test R13" actual "Swanson Azure Test R13"
PASS T2 NYW/bt1 hs:67385135681 cr:5391070 primaryEmail: expected "<email removed>" actual "<email removed>"
SKIP T2 dateOfBirth NYW/bt1 hs:67385135681 cr:5391070 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
SKIP T3 NYW/bt1 hs:67385135681 cr:5391070 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
SKIP T4 NYW/bt1 hs:67385135681 cr:5391070 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
PASS T5 NYW/bt1 hs:67385135681 cr:5391070 addressLine2: expected "Apt 13C" actual "Apt 13C"
PASS T6 NYW/bt1 hs:67385135681 cr:5391070 Meta 133819: expected "1305 Work Plaza, Suite 13, New York, NY 10005" actual "1305 Work Plaza, Suite 13, New York, NY 10005"
PASS T7 NYW/bt1 hs:67385135681 cr:5391070 Meta 147882: expected "" actual ""
PASS T8 NYW/bt1 hs:67385135681 cr:5391070 Meta 138703: expected "https://app.hubspot.com/contacts/52311591/record/2-72890325/67385135681" actual "https://app.hubspot.com/contacts/52311591/record/2-72890325/67385135681"
SKIP T9 NYW/bt1 hs:67385135681 cr:5391070 held (Zeke 2026-11-23): BT/RBT personal email (O-51)
PASS B11-5 (no 140495 on a BT/RBT) NYW/bt1 hs:67385135681 cr:5391070 Meta 140495: expected "" actual ""
PASS TL1 NYW/bt1 hs:67385135681 cr:5391070 labels: expected [1132655] actual [1132655]
SKIP TL2 NYW/bt1 hs:67385135681 cr:5391070 deferred (Zeke 2026-11-23): no Virginia label
PASS TL3 NYW/bt1 hs:67385135681 cr:5391070 labels: expected [1052630] actual [1052630]
PASS TL4 NYW/bt1 hs:67385135681 cr:5391070 labels: expected [1052618, 1052643] actual [1052618, 1052643]
PASS TL4 (no staffing label) NYW/bt1 hs:67385135681 cr:5391070 labels: expected [] actual []
  NYW/bt1 hs:67385135681 cr:5391070 labels held [1052618, 1052630, 1052643, 1132655]; extra in a checked group []; extra, not checked []
FAIL B2/T2 NYW/bt2 hs:67391717224 cr:- no CR employee holds External System ID 67391717224

Per row:
  C5: PASS 0 / FAIL 1 / SKIP 0
  B2/T2: PASS 0 / FAIL 2 / SKIP 0
  T1: PASS 0 / FAIL 0 / SKIP 1
  T2: PASS 4 / FAIL 0 / SKIP 0
  T2 dateOfBirth: PASS 0 / FAIL 0 / SKIP 1
  T3: PASS 0 / FAIL 0 / SKIP 1
  T4: PASS 0 / FAIL 0 / SKIP 1
  T5: PASS 1 / FAIL 0 / SKIP 0
  T6: PASS 1 / FAIL 0 / SKIP 0
  T7: PASS 1 / FAIL 0 / SKIP 0
  T8: PASS 1 / FAIL 0 / SKIP 0
  T9: PASS 0 / FAIL 0 / SKIP 1
  B11-5 (no 140495 on a BT/RBT): PASS 1 / FAIL 0 / SKIP 0
  TL1: PASS 1 / FAIL 0 / SKIP 0
  TL2: PASS 0 / FAIL 0 / SKIP 1
  TL3: PASS 1 / FAIL 0 / SKIP 0
  TL4: PASS 1 / FAIL 0 / SKIP 0
  TL4 (no staffing label): PASS 1 / FAIL 0 / SKIP 0

SUMMARY e2e E3-NYW: PASS 13, FAIL 3, SKIP 6; records [hs:68722613564, hs:67394027576, hs:67385135681, cr:5391070, hs:67391717224]; HubSpot calls 0; CentralReach calls 8; exit 1

=== 3/3 App Insights ===
[
  [
    "67385135681",
    "2026-11-26T00:10:38.9489714Z",
    "hubspotWorkflow",
    "skipped",
    "create",
    "record_gate",
    "[]",
    null,
    "0",
    "[]",
    "WEBHOOK ARRIVAL 38.3 min after the edit",
    "HTTP 202 at 00:10:31 (0.1 min before the run)"
  ],
  [
    "67385135681",
    "2026-11-26T00:12:07.5447817Z",
    "hubspotWorkflow",
    "waiting",
    "",
    "WAITING_FOR_WORKDAY_ID",
    "[{\"kind\":\"lookup\",\"status\":404},{\"kind\":\"create\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200}]",
    null,
    "0",
    "[\"employee.addressLine1\",\"employee.addressLine2\",\"employee.city\",\"employee.dateOfBirth\",\"employee.externalSystemId\",\"employee.firstName\",\"employee.gender\",\"employee.lastName\",\"employee.phoneCell\",\"employee.primaryEmail\",\"employee.stateProvince\",\"employee.zipPostalCode\",\"identity.checklistTicked\",\"identity.workdayId\",\"labels\",\"metadata.133819\",\"metadata.138703\",\"metadata.147882\"]",
    "WEBHOOK ARRIVAL 38.3 min after the edit",
    "HTTP 202 at 00:12:03 (0.1 min before the run)"
  ],
  [
    "67385135681",
    "2026-11-26T00:15:01.2162479Z",
    "employeePoller",
    "noop",
    "",
    "WAITING_FOR_WORKDAY_ID",
    "[{\"kind\":\"lookup\",\"status\":200}]",
    null,
    "0",
    "[]",
    "WEBHOOK ARRIVAL 38.3 min after the edit",
    "HTTP 202 at 00:12:03 (3.0 min before the run)"
  ],
  [
    "67385135681",
    "2026-11-26T00:20:01.1983029Z",
    "employeePoller",
    "noop",
    "",
    "WAITING_FOR_WORKDAY_ID",
    "[{\"kind\":\"lookup\",\"status\":200}]",
    null,
    "0",
    "[]",
    "WEBHOOK ARRIVAL 38.3 min after the edit",
    "HTTP 202 at 00:12:03 (8.0 min before the run)"
  ]
]
exit 1
```

## 2026-11-26T00:22:47Z

`az monitor app-insights query --app df1c0c8f-12fe-41b7-a022-e3e5f1989f2e --offset 1h --analytics-query @<scratchpad>/errors-1h.kql -o json --query "tables[0].rows"` (re-run; read-only)

```text
[
  [
    "2026-11-26T00:12:06.9464187Z",
    "warn/error",
    1,
    "processEmployeeQueue",
    "67385135681",
    "",
    "",
    "",
    "Employee created in Central Reach with the placeholder date of birth.",
    "Employee created in Central Reach with the placeholder date of birth. {\nworkflow: 'employeeSync',\nrecordId: '67385135681',\nemployeeType: 'bt_rbt',\ncrContactId: '5391070',\ninvocationId: '969a94c5-6057-4d28-9d0e-e4605ce2a1e7'\n}",
    "969a94c5-6057-4d28-9d0e-e4605ce2a1e7",
    "8c15f40dfd0e3d7bf3df31fa21b2de26"
  ]
]
exit 0
```

## Tester notes (facts only)

- The S1 STOP at 00:12:18Z stopped part 1 after the first edit. Only BT/RBT 1 (67385135681) was Entered (00:10:23Z). BT/RBT 2, the BCBA and the Case were NOT written; they have no Entered, no creates tick, no CentralReach record. No further Entered write was made and no script was changed.
- The STOP cause as printed: the creates-box history `sourceId` is `enrollmentId:3005965071431;actionExecutionIndex:0` (sourceType AUTOMATION_PLATFORM), which the script compares to the workflow ID 1936103012 (`create-test-records.mjs:1132`). The history does not name the workflow ID.
- CentralReach calls made by the tester: 16 (two `check-cr-record.mjs --e2e E3-NYW` runs, 8 each, as their SUMMARY lines report). All GETs (and the token request) by the script.
- `pathProof` says "38.3 min after the edit": the edit time the KQL used appears to be the set create (~23:32Z), not the 00:10:23Z Entered write. The record-timeline query with editTime 00:10:23 gives 0.1 and 1.7 min.

# Continuation after the coordinator ruling on S1 (byWorkflow accepts an AUTOMATION_PLATFORM enrolment entry)

## 2026-11-26T00:24:01Z

`NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-push E3-ENTER-W --part 1` (dry run). Tester note: the numbered list still prints `[1] NYW-T`, but the "ALREADY DONE" line and the write loop (`create-test-records.mjs:993` -> `P.editsToWrite`, which drops already-entered edits) leave it out; HubSpot calls 7 (8 before).

```text
(node:15899) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
Push E3-ENTER-W (run sheet E3.1), part 1 of 2:
  ALREADY DONE row NYW-T NYW/bt1: Entered was written (or its intent logged) by an earlier run of E3-ENTER-W (e2e-pushes.json); not written again
  [1] row NYW-T NYW/bt1 hs:67385135681: entered_in_centralreach="Yes"
  [2] row NYW-T2 NYW/bt2 hs:67391717224: entered_in_centralreach="Yes"
  [3] row NYW-B NYW/bcba hs:67394027576: entered_in_centralreach="Yes"
  [4] row NYW-C NYW/deal hs:68722613564: enter_in_central_reach="Yes"
  [5] MANUAL: CHECK (NY-W smoke, N3): read `e2e-check.sh E3-NYW` (one webhook create per record, the Case success, the three employees waiting under their HubSpot IDs). When it passes, report to Zeke with the HubSpot and CentralReach links (no wait) and run part 2 (CO-W, NJ-W). The only client stop is before poller-on at E5.1.
Next: --e2e-push E3-ENTER-W --part 2 (after the MANUAL step above).
Sandbox 52311591 confirmed. Mode: dry run / read-only.
Dry run: every target verified and its required fields read. Nothing was written. Re-run with --write.

SUMMARY e2e-push E3-ENTER-W: PASS 0, FAIL 0, SKIP 0; records []; HubSpot calls 7; CentralReach calls 0; exit 0
exit 0
```

## 2026-11-26T00:24:47Z

`NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-push E3-ENTER-W --part 1 --write`. Entered write times from e2e-pushes.json: NYW-T2 00:24:50.620Z, NYW-B 00:25:22.681Z, NYW-C 00:25:54.651Z.

```text
(node:16106) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
Push E3-ENTER-W (run sheet E3.1), part 1 of 2:
  ALREADY DONE row NYW-T NYW/bt1: Entered was written (or its intent logged) by an earlier run of E3-ENTER-W (e2e-pushes.json); not written again
  [1] row NYW-T NYW/bt1 hs:67385135681: entered_in_centralreach="Yes"
  [2] row NYW-T2 NYW/bt2 hs:67391717224: entered_in_centralreach="Yes"
  [3] row NYW-B NYW/bcba hs:67394027576: entered_in_centralreach="Yes"
  [4] row NYW-C NYW/deal hs:68722613564: enter_in_central_reach="Yes"
  [5] MANUAL: CHECK (NY-W smoke, N3): read `e2e-check.sh E3-NYW` (one webhook create per record, the Case success, the three employees waiting under their HubSpot IDs). When it passes, report to Zeke with the HubSpot and CentralReach links (no wait) and run part 2 (CO-W, NJ-W). The only client stop is before poller-on at E5.1.
Next: --e2e-push E3-ENTER-W --part 2 (after the MANUAL step above).
Sandbox 52311591 confirmed. Mode: WRITE.
PASS NYW-T2 NYW/bt2 hs:67391717224 applied: entered_in_centralreach="Yes"
PASS LV-41 NYW-T2 hs:67391717224: creates box ticked at 2026-11-26T00:25:12.165Z by AUTOMATION_PLATFORM enrollmentId:3006111879526;actionExecutionIndex:0 (expected workflow 1936103012)
PASS S1 NYW-T2 hs:67391717224: integration run seen (last_sync_at 2026-11-26T00:25:18.116Z, last_sync_status waiting)
PASS NYW-B NYW/bcba hs:67394027576 applied: entered_in_centralreach="Yes"
PASS LV-41 NYW-B hs:67394027576: creates box ticked at 2026-11-26T00:25:36.949Z by AUTOMATION_PLATFORM enrollmentId:3006114409095;actionExecutionIndex:0 (expected workflow 1936137336)
PASS S1 NYW-B hs:67394027576: integration run seen (last_sync_at 2026-11-26T00:25:48.575Z, last_sync_status waiting)
PASS NYW-C NYW/deal hs:68722613564 applied: enter_in_central_reach="Yes"
PASS LV-41 NYW-C hs:68722613564: creates box ticked at 2026-11-26T00:26:08.756Z by AUTOMATION_PLATFORM enrollmentId:3006119621047;actionExecutionIndex:0 (expected workflow 1936103707)
FAIL S1 NYW-C hs:68722613564: no last_sync_at at or after the Entered write within 3 minutes (no webhook run seen)
FAIL STOP (S1): no integration run seen after the Entered write (no last_sync_at at or after the Entered write within 3 minutes (no webhook run seen)). The remaining 0 edit(s) of this part are NOT written: none. Find the cause (creates workflow ON and its date filter, the webhook) before any further Entered write.

SUMMARY e2e-push E3-ENTER-W: PASS 8, FAIL 2, SKIP 0; records [67391717224, 67394027576, 68722613564]; HubSpot calls 29; CentralReach calls 0; exit 1
exit 1
end 2026-11-26T00:29:20Z
```

## 2026-11-26T00:29:36Z

`NODE_USE_ENV_PROXY=1 bash scripts/sandbox/e2e-check.sh E3-NYW` (outside the command sandbox for az; read-only)

```text
=== 1/3 HubSpot: create-test-records.mjs --e2e-status E3-NYW ===
Sandbox 52311591 confirmed. Mode: dry run / read-only.

NYW/deal hs:68722613564 https://app.hubspot.com/contacts/52311591/record/0-3/68722613564: Entered "Yes"; sandbox_test_field true; creates true; updates blank; CR ID -; link no; last_sync_status blank; last_sync_error code -; last_sync_at -
  history centralreach_creates_only: "true" at 2026-11-26T00:26:08.756Z source AUTOMATION_PLATFORM enrollmentId:3006119621047;actionExecutionIndex:0
  history case_status: "Warm" at 2026-11-25T23:32:17.504Z source INTEGRATION 61797839
  history coordinator_export_status: "ready" at 2026-11-25T23:32:20.770Z source INTEGRATION 61797839
  history coordinator_export_status: "refreshing" at 2026-11-25T23:32:20.053Z source INTEGRATION 61797839
  history email: <test value> at 2026-11-25T23:32:19.714Z source CALCULATED sourceTimestamp=1795649534573;evaluationType=SYNC;sourceObjectTypeId=0-1;sourceObjectId=265605322656;sourcePropertyName=email
  lists: [150, 158, 473, 1412, 1463, 1485, 1489, 1498]; promote segment 1495 not a member
PASS LV-41 NYW-C hs:68722613564: creates box ticked at 2026-11-26T00:26:08.756Z by AUTOMATION_PLATFORM enrollmentId:3006119621047;actionExecutionIndex:0 (expected workflow 1936103707)
FAIL BR4-P NYW-C hs:68722613564: T1 CR ID none; T3 updates tick none; T1 -> T3 - min (expected promote workflow 1935391552 within 15 min; stop rule 5)
FAIL E3-NYW NYW-C hs:68722613564: last_sync_status blank: last_sync_status blank, expected success

NYW/bcba hs:67394027576 https://app.hubspot.com/contacts/52311591/record/2-72890322/67394027576: Entered "Yes"; sandbox_test_field true; creates true; updates true; CR ID 5391077; link yes; last_sync_status waiting; last_sync_error code (text); last_sync_at 2026-11-26T00:25:48.575Z
  history centralreach_creates_only: "true" at 2026-11-26T00:25:36.949Z source AUTOMATION_PLATFORM enrollmentId:3006114409095;actionExecutionIndex:0
  history centralreach_updates_only: "true" at 2026-11-26T00:25:55.637Z source AUTOMATION_PLATFORM enrollmentId:3006114412351;actionExecutionIndex:0
  history email: <test value> at 2026-11-25T23:32:15.217Z source INTEGRATION 61797839
  history ny_insurance_labels: "Carelon-NY;Cigna-NY;MCD FFS-NY" at 2026-11-25T23:32:19.184Z source INTEGRATION 61797839
  history nj_insurance_labels: "Horizon-NJ;MCD-NJ" at 2026-11-25T23:32:19.184Z source INTEGRATION 61797839
  lists: [514, 748, 1069, 1464, 1490, 1496]; promote segment 1496 member
PASS LV-41 NYW-B hs:67394027576: creates box ticked at 2026-11-26T00:25:36.949Z by AUTOMATION_PLATFORM enrollmentId:3006114409095;actionExecutionIndex:0 (expected workflow 1936137336)
PASS BR4-P NYW-B hs:67394027576: T1 CR ID 2026-11-26T00:25:42.550Z; T3 updates tick 2026-11-26T00:25:55.637Z by enrollmentId:3006114412351;actionExecutionIndex:0; T1 -> T3 0.2 min (expected promote workflow 1935383679 within 15 min; stop rule 5)
PASS E3-NYW NYW-B hs:67394027576: last_sync_status waiting (expected waiting, reason "Waiting for the Workday ID")

NYW/bt1 hs:67385135681 https://app.hubspot.com/contacts/52311591/record/2-72890325/67385135681: Entered "Yes"; sandbox_test_field true; creates true; updates true; CR ID 5391070; link yes; last_sync_status waiting; last_sync_error code (text); last_sync_at 2026-11-26T00:12:07.281Z
  history centralreach_creates_only: "true" at 2026-11-26T00:12:02.396Z source AUTOMATION_PLATFORM enrollmentId:3005965071431;actionExecutionIndex:0
  history centralreach_updates_only: "true" at 2026-11-26T00:13:40.844Z source AUTOMATION_PLATFORM enrollmentId:3006111767372;actionExecutionIndex:0
  history email: <test value> at 2026-11-25T23:32:16.479Z source INTEGRATION 61797839
  lists: [1418, 1465, 1488, 1497]; promote segment 1497 member
PASS LV-41 NYW-T hs:67385135681: creates box ticked at 2026-11-26T00:12:02.396Z by AUTOMATION_PLATFORM enrollmentId:3005965071431;actionExecutionIndex:0 (expected workflow 1936103012)
PASS BR4-P NYW-T hs:67385135681: T1 CR ID 2026-11-26T00:12:06.779Z; T3 updates tick 2026-11-26T00:13:40.844Z by enrollmentId:3006111767372;actionExecutionIndex:0; T1 -> T3 1.6 min (expected promote workflow 1935391616 within 15 min; stop rule 5)
PASS E3-NYW NYW-T hs:67385135681: last_sync_status waiting (expected waiting, reason "Waiting for the Workday ID")

NYW/bt2 hs:67391717224 https://app.hubspot.com/contacts/52311591/record/2-72890325/67391717224: Entered "Yes"; sandbox_test_field true; creates true; updates true; CR ID 5391076; link yes; last_sync_status waiting; last_sync_error code (text); last_sync_at 2026-11-26T00:25:18.116Z
  history centralreach_creates_only: "true" at 2026-11-26T00:25:12.165Z source AUTOMATION_PLATFORM enrollmentId:3006111879526;actionExecutionIndex:0
  history centralreach_updates_only: "true" at 2026-11-26T00:25:30.474Z source AUTOMATION_PLATFORM enrollmentId:3006136346631;actionExecutionIndex:0
  history email: <test value> at 2026-11-25T23:32:17.027Z source INTEGRATION 61797839
  lists: [1418, 1465, 1488, 1497]; promote segment 1497 member
PASS LV-41 NYW-T2 hs:67391717224: creates box ticked at 2026-11-26T00:25:12.165Z by AUTOMATION_PLATFORM enrollmentId:3006111879526;actionExecutionIndex:0 (expected workflow 1936103012)
PASS BR4-P NYW-T2 hs:67391717224: T1 CR ID 2026-11-26T00:25:17.479Z; T3 updates tick 2026-11-26T00:25:30.474Z by enrollmentId:3006136346631;actionExecutionIndex:0; T1 -> T3 0.2 min (expected promote workflow 1935391616 within 15 min; stop rule 5)
PASS E3-NYW NYW-T2 hs:67391717224: last_sync_status waiting (expected waiting, reason "Waiting for the Workday ID")

KQL written: /var/folders/rm/mrtw9wn93b72_g20rd5hw40c0000gn/T/e2e-E3-NYW.kql
AZ: az monitor app-insights query --app df1c0c8f-12fe-41b7-a022-e3e5f1989f2e --offset 3h --analytics-query @/var/folders/rm/mrtw9wn93b72_g20rd5hw40c0000gn/T/e2e-E3-NYW.kql -o json --query "tables[0].rows"

SUMMARY e2e-status E3-NYW: PASS 10, FAIL 2, SKIP 0; records [68722613564, 67394027576, 67385135681, 67391717224]; HubSpot calls 9; CentralReach calls 0; exit 1

=== 2/3 CentralReach: check-cr-record.mjs --e2e E3-NYW ===

Check E3-NYW (step create). Read-only GETs.
FAIL C5 NYW/deal hs:68722613564 cr:- no CR client holds External System ID 68722613564
SKIP B1 NYW/bcba hs:67394027576 cr:5391077 SCREEN: contact form Admin: CR screen
PASS B2 NYW/bcba hs:67394027576 cr:5391077 externalSystemId: expected "67394027576" actual "67394027576"
PASS B3 NYW/bcba hs:67394027576 cr:5391077 firstName: expected "Zeke" actual "Zeke"
PASS B3 NYW/bcba hs:67394027576 cr:5391077 lastName: expected "Swanson BCBA Azure Test R13" actual "Swanson BCBA Azure Test R13"
PASS B4 NYW/bcba hs:67394027576 cr:5391077 primaryEmail: expected "<email removed>" actual "<email removed>"
PASS B5 NYW/bcba hs:67394027576 cr:5391077 dateOfBirth: expected "1990-01-15" actual "1990-01-15T00:00:00.0000000Z"
PASS B6 NYW/bcba hs:67394027576 cr:5391077 gender: expected "Male" actual "Male"
SKIP B7 NYW/bcba hs:67394027576 cr:5391077 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
PASS B8 NYW/bcba hs:67394027576 cr:5391077 Meta 126216: expected "AZTNY0013" actual "AZTNY0013"
PASS B8 NYW/bcba hs:67394027576 cr:5391077 Meta 138112: expected "AZTNJ0013" actual "AZTNJ0013"
PASS B8 NYW/bcba hs:67394027576 cr:5391077 Meta 138113: expected "AZTCO0013" actual "AZTCO0013"
PASS B9 NYW/bcba hs:67394027576 cr:5391077 Meta 138069: expected "<email removed>" actual "<email removed>"
PASS B10 NYW/bcba hs:67394027576 cr:5391077 labels: expected [1132653] actual [1132653]
PASS B11 NYW/bcba hs:67394027576 cr:5391077 Meta 140495: expected "" actual ""
PASS B12 NYW/bcba hs:67394027576 cr:5391077 Meta 138703: expected "https://app.hubspot.com/contacts/52311591/record/2-72890322/67394027576" actual "https://app.hubspot.com/contacts/52311591/record/2-72890322/67394027576"
PASS B13 NYW/bcba hs:67394027576 cr:5391077 Meta 134444: expected "" actual ""
PASS BL1 NYW/bcba hs:67394027576 cr:5391077 labels: expected [1130668] actual [1130668]
PASS BL2 NYW/bcba hs:67394027576 cr:5391077 labels: expected [1132655] actual [1132655]
SKIP BL3 NYW/bcba hs:67394027576 cr:5391077 deferred (Zeke 2026-11-23): no New Mexico label
PASS BL4 NYW/bcba hs:67394027576 cr:5391077 labels: expected [1124245, 1052629] actual [1124245, 1052629]
PASS BL5 NYW/bcba hs:67394027576 cr:5391077 labels: expected [1107647] actual [1107647]
PASS BL6 NYW/bcba hs:67394027576 cr:5391077 labels: expected [1132654, 1107650] actual [1107650, 1132654]
PASS BL7 NYW/bcba hs:67394027576 cr:5391077 labels: expected [1103437] actual [1103437]
PASS BL8 NYW/bcba hs:67394027576 cr:5391077 labels: expected [1052618, 1052643] actual [1052618, 1052643]
PASS BL8 (no staffing label) NYW/bcba hs:67394027576 cr:5391077 labels: expected [] actual []
  NYW/bcba hs:67394027576 cr:5391077 labels held [1052549, 1052618, 1052629, 1052643, 1103437, 1107647, 1107650, 1124245, 1130668, 1132653, 1132654, 1132655]; extra in a checked group []; extra, not checked [1052549]
SKIP T1 NYW/bt1 hs:67385135681 cr:5391070 SCREEN: contact form: CR screen
PASS T2 NYW/bt1 hs:67385135681 cr:5391070 externalSystemId: expected "67385135681" actual "67385135681"
PASS T2 NYW/bt1 hs:67385135681 cr:5391070 firstName: expected "Jane" actual "Jane"
PASS T2 NYW/bt1 hs:67385135681 cr:5391070 lastName: expected "Swanson Azure Test R13" actual "Swanson Azure Test R13"
PASS T2 NYW/bt1 hs:67385135681 cr:5391070 primaryEmail: expected "<email removed>" actual "<email removed>"
SKIP T2 dateOfBirth NYW/bt1 hs:67385135681 cr:5391070 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
SKIP T3 NYW/bt1 hs:67385135681 cr:5391070 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
SKIP T4 NYW/bt1 hs:67385135681 cr:5391070 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
PASS T5 NYW/bt1 hs:67385135681 cr:5391070 addressLine2: expected "Apt 13C" actual "Apt 13C"
PASS T6 NYW/bt1 hs:67385135681 cr:5391070 Meta 133819: expected "1305 Work Plaza, Suite 13, New York, NY 10005" actual "1305 Work Plaza, Suite 13, New York, NY 10005"
PASS T7 NYW/bt1 hs:67385135681 cr:5391070 Meta 147882: expected "" actual ""
PASS T8 NYW/bt1 hs:67385135681 cr:5391070 Meta 138703: expected "https://app.hubspot.com/contacts/52311591/record/2-72890325/67385135681" actual "https://app.hubspot.com/contacts/52311591/record/2-72890325/67385135681"
SKIP T9 NYW/bt1 hs:67385135681 cr:5391070 held (Zeke 2026-11-23): BT/RBT personal email (O-51)
PASS B11-5 (no 140495 on a BT/RBT) NYW/bt1 hs:67385135681 cr:5391070 Meta 140495: expected "" actual ""
PASS TL1 NYW/bt1 hs:67385135681 cr:5391070 labels: expected [1132655] actual [1132655]
SKIP TL2 NYW/bt1 hs:67385135681 cr:5391070 deferred (Zeke 2026-11-23): no Virginia label
PASS TL3 NYW/bt1 hs:67385135681 cr:5391070 labels: expected [1052630] actual [1052630]
PASS TL4 NYW/bt1 hs:67385135681 cr:5391070 labels: expected [1052618, 1052643] actual [1052618, 1052643]
PASS TL4 (no staffing label) NYW/bt1 hs:67385135681 cr:5391070 labels: expected [] actual []
  NYW/bt1 hs:67385135681 cr:5391070 labels held [1052618, 1052630, 1052643, 1132655]; extra in a checked group []; extra, not checked []
SKIP T1 NYW/bt2 hs:67391717224 cr:5391076 SCREEN: contact form: CR screen
PASS T2 NYW/bt2 hs:67391717224 cr:5391076 externalSystemId: expected "67391717224" actual "67391717224"
PASS T2 NYW/bt2 hs:67391717224 cr:5391076 firstName: expected "Jill" actual "Jill"
PASS T2 NYW/bt2 hs:67391717224 cr:5391076 lastName: expected "Swanson Azure Test R13" actual "Swanson Azure Test R13"
PASS T2 NYW/bt2 hs:67391717224 cr:5391076 primaryEmail: expected "<email removed>" actual "<email removed>"
SKIP T2 dateOfBirth NYW/bt2 hs:67391717224 cr:5391076 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
SKIP T3 NYW/bt2 hs:67391717224 cr:5391076 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
SKIP T4 NYW/bt2 hs:67391717224 cr:5391076 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
PASS T5 NYW/bt2 hs:67391717224 cr:5391076 addressLine2: expected "Apt 13C" actual "Apt 13C"
PASS T6 NYW/bt2 hs:67391717224 cr:5391076 Meta 133819: expected "1305 Work Plaza, Suite 13, New York, NY 10005" actual "1305 Work Plaza, Suite 13, New York, NY 10005"
PASS T7 NYW/bt2 hs:67391717224 cr:5391076 Meta 147882: expected "" actual ""
PASS T8 NYW/bt2 hs:67391717224 cr:5391076 Meta 138703: expected "https://app.hubspot.com/contacts/52311591/record/2-72890325/67391717224" actual "https://app.hubspot.com/contacts/52311591/record/2-72890325/67391717224"
SKIP T9 NYW/bt2 hs:67391717224 cr:5391076 held (Zeke 2026-11-23): BT/RBT personal email (O-51)
PASS B11-5 (no 140495 on a BT/RBT) NYW/bt2 hs:67391717224 cr:5391076 Meta 140495: expected "" actual ""
PASS TL1 NYW/bt2 hs:67391717224 cr:5391076 labels: expected [1132655] actual [1132655]
SKIP TL2 NYW/bt2 hs:67391717224 cr:5391076 deferred (Zeke 2026-11-23): no Virginia label
PASS TL3 NYW/bt2 hs:67391717224 cr:5391076 labels: expected [1052631] actual [1052631]
PASS TL4 NYW/bt2 hs:67391717224 cr:5391076 labels: expected [1052618, 1052643] actual [1052618, 1052643]
PASS TL4 (no staffing label) NYW/bt2 hs:67391717224 cr:5391076 labels: expected [] actual []
  NYW/bt2 hs:67391717224 cr:5391076 labels held [1052618, 1052631, 1052643, 1132655]; extra in a checked group []; extra, not checked []

Per row:
  C5: PASS 0 / FAIL 1 / SKIP 0
  B1: PASS 0 / FAIL 0 / SKIP 1
  B2: PASS 1 / FAIL 0 / SKIP 0
  B3: PASS 2 / FAIL 0 / SKIP 0
  B4: PASS 1 / FAIL 0 / SKIP 0
  B5: PASS 1 / FAIL 0 / SKIP 0
  B6: PASS 1 / FAIL 0 / SKIP 0
  B7: PASS 0 / FAIL 0 / SKIP 1
  B8: PASS 3 / FAIL 0 / SKIP 0
  B9: PASS 1 / FAIL 0 / SKIP 0
  B10: PASS 1 / FAIL 0 / SKIP 0
  B11: PASS 1 / FAIL 0 / SKIP 0
  B12: PASS 1 / FAIL 0 / SKIP 0
  B13: PASS 1 / FAIL 0 / SKIP 0
  BL1: PASS 1 / FAIL 0 / SKIP 0
  BL2: PASS 1 / FAIL 0 / SKIP 0
  BL3: PASS 0 / FAIL 0 / SKIP 1
  BL4: PASS 1 / FAIL 0 / SKIP 0
  BL5: PASS 1 / FAIL 0 / SKIP 0
  BL6: PASS 1 / FAIL 0 / SKIP 0
  BL7: PASS 1 / FAIL 0 / SKIP 0
  BL8: PASS 1 / FAIL 0 / SKIP 0
  BL8 (no staffing label): PASS 1 / FAIL 0 / SKIP 0
  T1: PASS 0 / FAIL 0 / SKIP 2
  T2: PASS 8 / FAIL 0 / SKIP 0
  T2 dateOfBirth: PASS 0 / FAIL 0 / SKIP 2
  T3: PASS 0 / FAIL 0 / SKIP 2
  T4: PASS 0 / FAIL 0 / SKIP 2
  T5: PASS 2 / FAIL 0 / SKIP 0
  T6: PASS 2 / FAIL 0 / SKIP 0
  T7: PASS 2 / FAIL 0 / SKIP 0
  T8: PASS 2 / FAIL 0 / SKIP 0
  T9: PASS 0 / FAIL 0 / SKIP 2
  B11-5 (no 140495 on a BT/RBT): PASS 2 / FAIL 0 / SKIP 0
  TL1: PASS 2 / FAIL 0 / SKIP 0
  TL2: PASS 0 / FAIL 0 / SKIP 2
  TL3: PASS 2 / FAIL 0 / SKIP 0
  TL4: PASS 2 / FAIL 0 / SKIP 0
  TL4 (no staffing label): PASS 2 / FAIL 0 / SKIP 0

SUMMARY e2e E3-NYW: PASS 48, FAIL 1, SKIP 15; records [hs:68722613564, hs:67394027576, cr:5391077, hs:67385135681, cr:5391070, hs:67391717224, cr:5391076]; HubSpot calls 0; CentralReach calls 14; exit 1

=== 3/3 App Insights ===
[
  [
    "67385135681",
    "2026-11-26T00:10:38.9489714Z",
    "hubspotWorkflow",
    "skipped",
    "create",
    "record_gate",
    "[]",
    null,
    "0",
    "[]",
    "WEBHOOK ARRIVAL 38.3 min after the edit",
    "HTTP 202 at 00:10:31 (0.1 min before the run)"
  ],
  [
    "67385135681",
    "2026-11-26T00:12:07.5447817Z",
    "hubspotWorkflow",
    "waiting",
    "",
    "WAITING_FOR_WORKDAY_ID",
    "[{\"kind\":\"lookup\",\"status\":404},{\"kind\":\"create\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200}]",
    null,
    "0",
    "[\"employee.addressLine1\",\"employee.addressLine2\",\"employee.city\",\"employee.dateOfBirth\",\"employee.externalSystemId\",\"employee.firstName\",\"employee.gender\",\"employee.lastName\",\"employee.phoneCell\",\"employee.primaryEmail\",\"employee.stateProvince\",\"employee.zipPostalCode\",\"identity.checklistTicked\",\"identity.workdayId\",\"labels\",\"metadata.133819\",\"metadata.138703\",\"metadata.147882\"]",
    "WEBHOOK ARRIVAL 38.3 min after the edit",
    "HTTP 202 at 00:12:03 (0.1 min before the run)"
  ],
  [
    "67385135681",
    "2026-11-26T00:15:01.2162479Z",
    "employeePoller",
    "noop",
    "",
    "WAITING_FOR_WORKDAY_ID",
    "[{\"kind\":\"lookup\",\"status\":200}]",
    null,
    "0",
    "[]",
    "WEBHOOK ARRIVAL 38.3 min after the edit",
    "HTTP 202 at 00:12:03 (3.0 min before the run)"
  ],
  [
    "67385135681",
    "2026-11-26T00:20:01.1983029Z",
    "employeePoller",
    "noop",
    "",
    "WAITING_FOR_WORKDAY_ID",
    "[{\"kind\":\"lookup\",\"status\":200}]",
    null,
    "0",
    "[]",
    "WEBHOOK ARRIVAL 38.3 min after the edit",
    "HTTP 202 at 00:12:03 (8.0 min before the run)"
  ],
  [
    "67391717224",
    "2026-11-26T00:25:03.9929563Z",
    "hubspotWorkflow",
    "skipped",
    "create",
    "record_gate",
    "[]",
    null,
    "0",
    "[]",
    "WEBHOOK ARRIVAL 52.8 min after the edit",
    "HTTP 202 at 00:25:03 (0.0 min before the run)"
  ],
  [
    "67391717224",
    "2026-11-26T00:25:18.4281777Z",
    "hubspotWorkflow",
    "waiting",
    "",
    "WAITING_FOR_WORKDAY_ID",
    "[{\"kind\":\"lookup\",\"status\":404},{\"kind\":\"create\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelPost\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200}]",
    null,
    "0",
    "[\"employee.addressLine1\",\"employee.addressLine2\",\"employee.city\",\"employee.dateOfBirth\",\"employee.externalSystemId\",\"employee.firstName\",\"employee.gender\",\"employee.lastName\",\"employee.phoneCell\",\"employee.primaryEmail\",\"employee.stateProvince\",\"employee.zipPostalCode\",\"identity.checklistTicked\",\"identity.workdayId\",\"labels\",\"metadata.133819\",\"metadata.138703\",\"metadata.147882\"]",
    "WEBHOOK ARRIVAL 52.8 min after the edit",
    "HTTP 202 at 00:25:13 (0.1 min before the run)"
  ],
  [
    "67394027576",
    "2026-11-26T00:25:48.9283545Z",
    "hubspotWorkflow",
    "waiting",
    "",
    "WAITING_FOR_WORKDAY_ID",
    "[{\"kind\":\"lookup\",\"status\":404},{\"kind\":\"create\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelPost\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200}]",
    "[\"[\\\"care_coordinator_not_ready\\\"]\"]",
    "0",
    "[\"employee.addressLine1\",\"employee.addressLine2\",\"employee.city\",\"employee.dateOfBirth\",\"employee.externalSystemId\",\"employee.firstName\",\"employee.gender\",\"employee.lastName\",\"employee.phoneCell\",\"employee.primaryEmail\",\"employee.stateProvince\",\"employee.zipPostalCode\",\"identity.checklistTicked\",\"identity.workdayId\",\"labels\",\"metadata.126216\",\"metadata.138069\",\"metadata.138112\",\"metadata.138113\",\"metadata.138703\"]",
    "WEBHOOK ARRIVAL 53.4 min after the edit",
    "HTTP 202 at 00:25:37 (0.2 min before the run)"
  ]
]
exit 1
```

## 2026-11-26T00:30:08Z

Read-only App Insights (outside the command sandbox): `requests2.kql` (= requests.kql with the window 00:24 to 01:00), `timeline-case.kql` (record-timeline.kql with recordId 68722613564, editTime 2026-11-26 00:25:50, since 2h), `errors-1h.kql`. Each run as `az monitor app-insights query --app df1c0c8f-12fe-41b7-a022-e3e5f1989f2e --offset <1h|2h> --analytics-query @<scratchpad>/<file> -o json --query "tables[0].rows"`.

```text
== requests 00:24-01:00
[
  [
    "2026-11-26T00:25:00.0084608Z",
    "intakePoller",
    "0",
    "True",
    1253.1902,
    "2c728725fc6a964168385ce3cded055e",
    "a96d83ad2f7ef92d",
    "0--174b021c-822a-4b57-9414-9b7389da749a"
  ],
  [
    "2026-11-26T00:25:02.9033859Z",
    "hubspotWebhook",
    "202",
    "True",
    805.843,
    "5b14bd1d19200249205de6f212c2c3cf",
    "bf38f0ce7825a169",
    "0--2c12e403-5723-48f1-9fe4-69ff2e32377a"
  ],
  [
    "2026-11-26T00:25:03.695339Z",
    "processEmployeeQueue",
    "0",
    "True",
    347.2814,
    "d0e92fbcf2782c04fb69c05e13b79a80",
    "2fa13bf80844268e",
    "0--e1e3493b-90c5-42a5-8441-77a9061afa00"
  ],
  [
    "2026-11-26T00:25:13.858717Z",
    "hubspotWebhook",
    "202",
    "True",
    21.0661,
    "ebc6c2ee915f211e3c3e6d26020f8f15",
    "5c1535eca8615dcd",
    "0--2c12e403-5723-48f1-9fe4-69ff2e32377a"
  ],
  [
    "2026-11-26T00:25:13.8741562Z",
    "processEmployeeQueue",
    "0",
    "True",
    4610.0842,
    "b9922c456470eeee87e11ec871afd095",
    "cb06b4ec90891a66",
    "0--e1e3493b-90c5-42a5-8441-77a9061afa00"
  ],
  [
    "2026-11-26T00:25:37.5392306Z",
    "hubspotWebhook",
    "202",
    "True",
    19.1642,
    "8a128c77b60556ee43cef369d3a306f2",
    "751399e2f1280a93",
    "0--2c12e403-5723-48f1-9fe4-69ff2e32377a"
  ],
  [
    "2026-11-26T00:25:37.5535467Z",
    "processEmployeeQueue",
    "0",
    "True",
    11509.7315,
    "b7fc336da8d809b3a3f44022f052ac6e",
    "f9365f108cbc2f73",
    "0--e1e3493b-90c5-42a5-8441-77a9061afa00"
  ]
]
exit 0
== timeline case 68722613564
[]
exit 0
== errors 1h
[
  [
    "2026-11-26T00:12:06.9464187Z",
    "warn/error",
    1,
    "processEmployeeQueue",
    "67385135681",
    "",
    "",
    "",
    "Employee created in Central Reach with the placeholder date of birth.",
    "Employee created in Central Reach with the placeholder date of birth. {\nworkflow: 'employeeSync',\nrecordId: '67385135681',\nemployeeType: 'bt_rbt',\ncrContactId: '5391070',\ninvocationId: '969a94c5-6057-4d28-9d0e-e4605ce2a1e7'\n}",
    "969a94c5-6057-4d28-9d0e-e4605ce2a1e7",
    "8c15f40dfd0e3d7bf3df31fa21b2de26"
  ],
  [
    "2026-11-26T00:25:17.6122602Z",
    "warn/error",
    1,
    "processEmployeeQueue",
    "67391717224",
    "",
    "",
    "",
    "Employee created in Central Reach with the placeholder date of birth.",
    "Employee created in Central Reach with the placeholder date of birth. {\nworkflow: 'employeeSync',\nrecordId: '67391717224',\nemployeeType: 'bt_rbt',\ncrContactId: '5391076',\ninvocationId: '809cbefb-fa4a-4860-9abe-fcb7f626a3b6'\n}",
    "809cbefb-fa4a-4860-9abe-fcb7f626a3b6",
    "b9922c456470eeee87e11ec871afd095"
  ],
  [
    "2026-11-26T00:25:37.813426Z",
    "warn/error",
    2,
    "processEmployeeQueue",
    "67394027576",
    "",
    "",
    "",
    "Employee mapping warnings.",
    "Employee mapping warnings. {\nworkflow: 'employeeSync',\nrecordId: '67394027576',\nemployeeType: 'bcba',\nwarningCodes: '[\"care_coordinator_not_ready\"]',\ninvocationId: 'c5975fc4-c56a-4a65-9798-05455f4e0bdf'\n}",
    "c5975fc4-c56a-4a65-9798-05455f4e0bdf",
    "b7fc336da8d809b3a3f44022f052ac6e"
  ]
]
exit 0
```

## 2026-11-26T00:31:41Z

Same `requests2.kql` and `timeline-case.kql` queries, after the 00:30 poll.

```text
== requests 00:24-01:00
[
  [
    "2026-11-26T00:25:00.0084608Z",
    "intakePoller",
    "0",
    "True",
    1253.1902,
    "2c728725fc6a964168385ce3cded055e",
    "a96d83ad2f7ef92d",
    "0--174b021c-822a-4b57-9414-9b7389da749a"
  ],
  [
    "2026-11-26T00:25:02.9033859Z",
    "hubspotWebhook",
    "202",
    "True",
    805.843,
    "5b14bd1d19200249205de6f212c2c3cf",
    "bf38f0ce7825a169",
    "0--2c12e403-5723-48f1-9fe4-69ff2e32377a"
  ],
  [
    "2026-11-26T00:25:03.695339Z",
    "processEmployeeQueue",
    "0",
    "True",
    347.2814,
    "d0e92fbcf2782c04fb69c05e13b79a80",
    "2fa13bf80844268e",
    "0--e1e3493b-90c5-42a5-8441-77a9061afa00"
  ],
  [
    "2026-11-26T00:25:13.858717Z",
    "hubspotWebhook",
    "202",
    "True",
    21.0661,
    "ebc6c2ee915f211e3c3e6d26020f8f15",
    "5c1535eca8615dcd",
    "0--2c12e403-5723-48f1-9fe4-69ff2e32377a"
  ],
  [
    "2026-11-26T00:25:13.8741562Z",
    "processEmployeeQueue",
    "0",
    "True",
    4610.0842,
    "b9922c456470eeee87e11ec871afd095",
    "cb06b4ec90891a66",
    "0--e1e3493b-90c5-42a5-8441-77a9061afa00"
  ],
  [
    "2026-11-26T00:25:37.5392306Z",
    "hubspotWebhook",
    "202",
    "True",
    19.1642,
    "8a128c77b60556ee43cef369d3a306f2",
    "751399e2f1280a93",
    "0--2c12e403-5723-48f1-9fe4-69ff2e32377a"
  ],
  [
    "2026-11-26T00:25:37.5535467Z",
    "processEmployeeQueue",
    "0",
    "True",
    11509.7315,
    "b7fc336da8d809b3a3f44022f052ac6e",
    "f9365f108cbc2f73",
    "0--e1e3493b-90c5-42a5-8441-77a9061afa00"
  ],
  [
    "2026-11-26T00:30:00.0033186Z",
    "intakePoller",
    "0",
    "True",
    1167.0423,
    "76907a2aa659eeb312756698de8149e2",
    "35739dc9cb69da9b",
    "0--174b021c-822a-4b57-9414-9b7389da749a"
  ],
  [
    "2026-11-26T00:30:00.8715371Z",
    "processEmployeeQueue",
    "0",
    "True",
    540.2685,
    "276f96363116fa7a01b8e6af81e0d98b",
    "ee623d8457e4a99a",
    "0--e1e3493b-90c5-42a5-8441-77a9061afa00"
  ],
  [
    "2026-11-26T00:30:01.1034197Z",
    "processEmployeeQueue",
    "0",
    "True",
    379.8348,
    "09205373eb5136d7ca769ef2def83ccc",
    "c01eae55ab0dda87",
    "0--e1e3493b-90c5-42a5-8441-77a9061afa00"
  ]
]
exit 0
== timeline case 68722613564
[
  [
    "2026-11-26T00:30:12.6236822Z",
    "host",
    1,
    "processClientQueue",
    "Executing 'Functions.processClientQueue' (Reason='(null)', Id=299f7d7e-9c51-4bdf-99d6-24f90e8413be)",
    "",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec",
    "",
    4.4
  ],
  [
    "2026-11-26T00:30:12.6239865Z",
    "host",
    1,
    "processClientQueue",
    "Trigger Details: MessageId: 6d55be79b37f6bff1dac1ce2970a8294cad76026849de1a28017f70776d20267, SequenceNumber: 1332, DeliveryCount: 1, EnqueuedTimeUtc: 2026-11-26T00:30:00.5870000+00:00, LockedUntilUtc: 2026-11-26T00:35:12.5300000+00:00, SessionId: (null)",
    "",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec",
    "",
    4.4
  ],
  [
    "2026-11-26T00:30:12.6396242Z",
    "log",
    1,
    "processClientQueue",
    "Client queue message accepted.",
    "Client queue message accepted. {\nfunctionName: 'processClientQueue',\ninvocationId: '299f7d7e-9c51-4bdf-99d6-24f90e8413be',\ndealId: '68722613564',\nhsLastModifiedDate: '2026-11-26T00:26:08.756Z',\nworkflow: 'clientSync',\nsource: 'intakePoller',\nenqueuedAt: '2026-11-26T00:30:00.007Z',\nattempt: '0',\nmessageId: '6d55be79b37f6bff1dac1ce2970a8294cad76026849de1a28017f70776d20267',\ndeliveryCount: '1',\nenqueuedTimeUtc: '2026-11-26T00:30:00.587'\n}",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec",
    "queued",
    4.4
  ],
  [
    "2026-11-26T00:30:13.3843919Z",
    "log",
    1,
    "processClientQueue",
    "Change found by the poller or the daily sweep, not delivered by a webhook.",
    "Change found by the poller or the daily sweep, not delivered by a webhook. {\nworkflow: 'clientSync',\nrecordId: '68722613564',\nsource: 'intakePoller',\nchangedFieldNames: '[\"core.AddressLine1\",\"core.AddressLine2\",\"core.City\",\"core.ContactForm\",\"core.DateOfBirth\",\"core.ExternalSystemId\",\"core.FirstName\",\"core.Gender\",\"core.GuardianFirstName\",\"core.GuardianLastName\",\"core.LastName\",\"core.PhoneCell\",\"core.PrimaryEmail\",\"core.StateProvince\",\"core.ZipPostalCode\",\"labels\",\"metadata.126207\",\"metadata.126209\",\"metadata.126210\",\"metadata.126214\",\"metadata.126222\",\"metadata.131151\",\"metadata.131195\",\"metadata.131308\",\"metadata.131313\",\"metadata.131314\",\"metadata.131316\",\"metadata.132303\",\"metadata.132304\",\"metadata.132431\",\"metadata.133826\",\"metadata.134331\",\"metadata.134672\",\"metadata.136052\",\"metadata.137667\",\"metadata.137697\",\"metadata.138090\",\"metadata.138091\",\"metadata.138092\",\"metadata.138093\",\"metadata.138378\",\"metadata.138701\",\"metadata.138702\",\"metadata.138851\",\"metadata.141233\",\"metadata.144600\",\"metadata.144601\",\"metadata.144602\",\"metadata.144793\",\"relationships\"]',\ninvocationId: '299f7d7e-9c51-4bdf-99d6-24f90e8413be'\n}",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec",
    "",
    4.4
  ],
  [
    "2026-11-26T00:30:21.8469816Z",
    "log",
    1,
    "processClientQueue",
    "Client sync compared mapped state.",
    "Client sync compared mapped state. {\nworkflow: 'clientSync',\nrecordId: '68722613564',\nsource: 'intakePoller',\nmappingVersion: 'stage7-2026-11-23',\noutcome: 'success',\nchangedFieldNames: '[\"core.AddressLine1\",\"core.AddressLine2\",\"core.City\",\"core.ContactForm\",\"core.DateOfBirth\",\"core.ExternalSystemId\",\"core.FirstName\",\"core.Gender\",\"core.GuardianFirstName\",\"core.GuardianLastName\",\"core.LastName\",\"core.PhoneCell\",\"core.PrimaryEmail\",\"core.StateProvince\",\"core.ZipPostalCode\",\"labels\",\"metadata.126207\",\"metadata.126209\",\"metadata.126210\",\"metadata.126214\",\"metadata.126222\",\"metadata.131151\",\"metadata.131195\",\"metadata.131308\",\"metadata.131313\",\"metadata.131314\",\"metadata.131316\",\"metadata.132303\",\"metadata.132304\",\"metadata.132431\",\"metadata.133826\",\"metadata.134331\",\"metadata.134672\",\"metadata.136052\",\"metadata.137667\",\"metadata.137697\",\"metadata.138090\",\"metadata.138091\",\"metadata.138092\",\"metadata.138093\",\"metadata.138378\",\"metadata.138701\",\"metadata.138702\",\"metadata.138851\",\"metadata.141233\",\"metadata.144600\",\"metadata.144601\",\"metadata.144602\",\"metadata.144793\",\"relationships\"]',\ninvocationId: '299f7d7e-9c51-4bdf-99d6-24f90e8413be'\n}",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec",
    "",
    4.5
  ],
  [
    "2026-11-26T00:30:22.1327903Z",
    "log",
    1,
    "processClientQueue",
    "Sync run summary.",
    "Sync run summary. {\nworkflow: 'clientSync',\nrecordId: '68722613564',\nportalId: '52311591',\nsource: 'intakePoller',\ninvocationId: '299f7d7e-9c51-4bdf-99d6-24f90e8413be',\nattempt: '0',\noutcome: 'success',\nreasonCode: '',\noperation: 'create',\nchangedFieldNames: '[\"core.AddressLine1\",\"core.AddressLine2\",\"core.City\",\"core.ContactForm\",\"core.DateOfBirth\",\"core.ExternalSystemId\",\"core.FirstName\",\"core.Gender\",\"core.GuardianFirstName\",\"core.GuardianLastName\",\"core.LastName\",\"core.PhoneCell\",\"core.PrimaryEmail\",\"core.StateProvince\",\"core.ZipPostalCode\",\"labels\",\"metadata.126207\",\"metadata.126209\",\"metadata.126210\",\"metadata.126214\",\"metadata.126222\",\"metadata.131151\",\"metadata.131195\",\"metadata.131308\",\"metadata.131313\",\"metadata.131314\",\"metadata.131316\",\"metadata.132303\",\"metadata.132304\",\"metadata.132431\",\"metadata.133826\",\"metadata.134331\",\"metadata.134672\",\"metadata.136052\",\"metadata.137667\",\"metadata.137697\",\"metadata.138090\",\"metadata.138091\",\"metadata.138092\",\"metadata.138093\",\"metadata.138378\",\"metadata.138701\",\"metadata.138702\",\"metadata.138851\",\"metadata.141233\",\"metadata.144600\",\"metadata.144601\",\"metadata.144602\",\"metadata.144793\",\"relationships\"]',\ncrCalls: '[{\"kind\":\"lookup\",\"status\":404},{\"kind\":\"create\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelPost\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200}]',\nlabels: '{\"postedLabelIds\":[1052619,1082499,1052656,1125427],\"confirmed\":true,\"skipWindowHeldBack\":false}',\nwriteback: '{\"written\":true,\"status\":\"success\"}'\n}",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec",
    "run: source intakePoller, outcome success",
    4.5
  ],
  [
    "2026-11-26T00:30:22.1632365Z",
    "log",
    1,
    "processClientQueue",
    "Client queue message processed.",
    "Client queue message processed. {\nfunctionName: 'processClientQueue',\ninvocationId: '299f7d7e-9c51-4bdf-99d6-24f90e8413be',\ndealId: '68722613564',\nhsLastModifiedDate: '2026-11-26T00:26:08.756Z',\nworkflow: 'clientSync',\nsource: 'intakePoller',\nenqueuedAt: '2026-11-26T00:30:00.007Z',\nattempt: '0',\nmessageId: '6d55be79b37f6bff1dac1ce2970a8294cad76026849de1a28017f70776d20267',\ndeliveryCount: '1',\nenqueuedTimeUtc: '2026-11-26T00:30:00.587'\n}",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec",
    "",
    4.5
  ],
  [
    "2026-11-26T00:30:22.1682023Z",
    "host",
    1,
    "processClientQueue",
    "Executed 'Functions.processClientQueue' (Succeeded, Id=299f7d7e-9c51-4bdf-99d6-24f90e8413be, Duration=9556ms)",
    "",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec",
    "",
    4.5
  ]
]
exit 0
```

## 2026-11-26T00:31:57Z

`NODE_USE_ENV_PROXY=1 bash scripts/sandbox/e2e-check.sh E3-NYW` (re-check; outside the command sandbox for az; read-only)

```text
=== 1/3 HubSpot: create-test-records.mjs --e2e-status E3-NYW ===
Sandbox 52311591 confirmed. Mode: dry run / read-only.

NYW/deal hs:68722613564 https://app.hubspot.com/contacts/52311591/record/0-3/68722613564: Entered "Yes"; sandbox_test_field true; creates true; updates true; CR ID 5391079; link yes; last_sync_status success; last_sync_error code -; last_sync_at 2026-11-26T00:30:21.846Z
  history centralreach_creates_only: "true" at 2026-11-26T00:26:08.756Z source AUTOMATION_PLATFORM enrollmentId:3006119621047;actionExecutionIndex:0
  history centralreach_updates_only: "true" at 2026-11-26T00:30:33.354Z source AUTOMATION_PLATFORM enrollmentId:3006136811097;actionExecutionIndex:0
  history case_status: "Warm" at 2026-11-25T23:32:17.504Z source INTEGRATION 61797839
  history coordinator_export_status: "ready" at 2026-11-25T23:32:20.770Z source INTEGRATION 61797839
  history coordinator_export_status: "refreshing" at 2026-11-25T23:32:20.053Z source INTEGRATION 61797839
  history email: <test value> at 2026-11-25T23:32:19.714Z source CALCULATED sourceTimestamp=1795649534573;evaluationType=SYNC;sourceObjectTypeId=0-1;sourceObjectId=265605322656;sourcePropertyName=email
  lists: [150, 158, 473, 1412, 1463, 1485, 1489, 1495]; promote segment 1495 member
PASS LV-41 NYW-C hs:68722613564: creates box ticked at 2026-11-26T00:26:08.756Z by AUTOMATION_PLATFORM enrollmentId:3006119621047;actionExecutionIndex:0 (expected workflow 1936103707)
PASS BR4-P NYW-C hs:68722613564: T1 CR ID 2026-11-26T00:30:14.476Z; T3 updates tick 2026-11-26T00:30:33.354Z by enrollmentId:3006136811097;actionExecutionIndex:0; T1 -> T3 0.3 min (expected promote workflow 1935391552 within 15 min; stop rule 5)
PASS E3-NYW NYW-C hs:68722613564: last_sync_status success (expected success)

NYW/bcba hs:67394027576 https://app.hubspot.com/contacts/52311591/record/2-72890322/67394027576: Entered "Yes"; sandbox_test_field true; creates true; updates true; CR ID 5391077; link yes; last_sync_status waiting; last_sync_error code (text); last_sync_at 2026-11-26T00:25:48.575Z
  history centralreach_creates_only: "true" at 2026-11-26T00:25:36.949Z source AUTOMATION_PLATFORM enrollmentId:3006114409095;actionExecutionIndex:0
  history centralreach_updates_only: "true" at 2026-11-26T00:25:55.637Z source AUTOMATION_PLATFORM enrollmentId:3006114412351;actionExecutionIndex:0
  history email: <test value> at 2026-11-25T23:32:15.217Z source INTEGRATION 61797839
  history ny_insurance_labels: "Carelon-NY;Cigna-NY;MCD FFS-NY" at 2026-11-25T23:32:19.184Z source INTEGRATION 61797839
  history nj_insurance_labels: "Horizon-NJ;MCD-NJ" at 2026-11-25T23:32:19.184Z source INTEGRATION 61797839
  lists: [514, 748, 1069, 1464, 1490, 1496]; promote segment 1496 member
PASS LV-41 NYW-B hs:67394027576: creates box ticked at 2026-11-26T00:25:36.949Z by AUTOMATION_PLATFORM enrollmentId:3006114409095;actionExecutionIndex:0 (expected workflow 1936137336)
PASS BR4-P NYW-B hs:67394027576: T1 CR ID 2026-11-26T00:25:42.550Z; T3 updates tick 2026-11-26T00:25:55.637Z by enrollmentId:3006114412351;actionExecutionIndex:0; T1 -> T3 0.2 min (expected promote workflow 1935383679 within 15 min; stop rule 5)
PASS E3-NYW NYW-B hs:67394027576: last_sync_status waiting (expected waiting, reason "Waiting for the Workday ID")

NYW/bt1 hs:67385135681 https://app.hubspot.com/contacts/52311591/record/2-72890325/67385135681: Entered "Yes"; sandbox_test_field true; creates true; updates true; CR ID 5391070; link yes; last_sync_status waiting; last_sync_error code (text); last_sync_at 2026-11-26T00:12:07.281Z
  history centralreach_creates_only: "true" at 2026-11-26T00:12:02.396Z source AUTOMATION_PLATFORM enrollmentId:3005965071431;actionExecutionIndex:0
  history centralreach_updates_only: "true" at 2026-11-26T00:13:40.844Z source AUTOMATION_PLATFORM enrollmentId:3006111767372;actionExecutionIndex:0
  history email: <test value> at 2026-11-25T23:32:16.479Z source INTEGRATION 61797839
  lists: [1418, 1465, 1488, 1497]; promote segment 1497 member
PASS LV-41 NYW-T hs:67385135681: creates box ticked at 2026-11-26T00:12:02.396Z by AUTOMATION_PLATFORM enrollmentId:3005965071431;actionExecutionIndex:0 (expected workflow 1936103012)
PASS BR4-P NYW-T hs:67385135681: T1 CR ID 2026-11-26T00:12:06.779Z; T3 updates tick 2026-11-26T00:13:40.844Z by enrollmentId:3006111767372;actionExecutionIndex:0; T1 -> T3 1.6 min (expected promote workflow 1935391616 within 15 min; stop rule 5)
PASS E3-NYW NYW-T hs:67385135681: last_sync_status waiting (expected waiting, reason "Waiting for the Workday ID")

NYW/bt2 hs:67391717224 https://app.hubspot.com/contacts/52311591/record/2-72890325/67391717224: Entered "Yes"; sandbox_test_field true; creates true; updates true; CR ID 5391076; link yes; last_sync_status waiting; last_sync_error code (text); last_sync_at 2026-11-26T00:25:18.116Z
  history centralreach_creates_only: "true" at 2026-11-26T00:25:12.165Z source AUTOMATION_PLATFORM enrollmentId:3006111879526;actionExecutionIndex:0
  history centralreach_updates_only: "true" at 2026-11-26T00:25:30.474Z source AUTOMATION_PLATFORM enrollmentId:3006136346631;actionExecutionIndex:0
  history email: <test value> at 2026-11-25T23:32:17.027Z source INTEGRATION 61797839
  lists: [1418, 1465, 1488, 1497]; promote segment 1497 member
PASS LV-41 NYW-T2 hs:67391717224: creates box ticked at 2026-11-26T00:25:12.165Z by AUTOMATION_PLATFORM enrollmentId:3006111879526;actionExecutionIndex:0 (expected workflow 1936103012)
PASS BR4-P NYW-T2 hs:67391717224: T1 CR ID 2026-11-26T00:25:17.479Z; T3 updates tick 2026-11-26T00:25:30.474Z by enrollmentId:3006136346631;actionExecutionIndex:0; T1 -> T3 0.2 min (expected promote workflow 1935391616 within 15 min; stop rule 5)
PASS E3-NYW NYW-T2 hs:67391717224: last_sync_status waiting (expected waiting, reason "Waiting for the Workday ID")

KQL written: /var/folders/rm/mrtw9wn93b72_g20rd5hw40c0000gn/T/e2e-E3-NYW.kql
AZ: az monitor app-insights query --app df1c0c8f-12fe-41b7-a022-e3e5f1989f2e --offset 3h --analytics-query @/var/folders/rm/mrtw9wn93b72_g20rd5hw40c0000gn/T/e2e-E3-NYW.kql -o json --query "tables[0].rows"

SUMMARY e2e-status E3-NYW: PASS 12, FAIL 0, SKIP 0; records [68722613564, 67394027576, 67385135681, 67391717224]; HubSpot calls 9; CentralReach calls 0; exit 0

=== 2/3 CentralReach: check-cr-record.mjs --e2e E3-NYW ===

Check E3-NYW (step create). Read-only GETs.
SKIP C1 NYW/deal hs:68722613564 cr:5391079 SCREEN: contact form on create: CR screen
PASS C2 NYW/deal hs:68722613564 cr:5391079 FirstName: expected "Zeke" actual "Zeke"
PASS C2 NYW/deal hs:68722613564 cr:5391079 LastName: expected "Swanson Azure Test R13" actual "Swanson Azure Test R13"
PASS C3 NYW/deal hs:68722613564 cr:5391079 DateOfBirth: expected "2016-01-15" actual "2016-01-15T00:00:00.0000000Z"
PASS C4 NYW/deal hs:68722613564 cr:5391079 Gender: expected "Male" actual "Male"
PASS C5 NYW/deal hs:68722613564 cr:5391079 lookup by External System ID 68722613564: expected "5391079" actual "5391079"
PASS C6 NYW/deal hs:68722613564 cr:5391079 PrimaryEmail: expected "<email removed>" actual "<email removed>"
PASS C7 NYW/deal hs:68722613564 cr:5391079 GuardianFirstName: expected "Don Azure Test R13" actual "Don Azure Test R13"
PASS C7 NYW/deal hs:68722613564 cr:5391079 GuardianLastName: expected "Swanson" actual "Swanson"
PASS C8 NYW/deal hs:68722613564 cr:5391079 AddressLine1: expected "1301 Azure Test St" actual "1301 Azure Test St"
PASS C8 NYW/deal hs:68722613564 cr:5391079 AddressLine2: expected "Apt 13A" actual "Apt 13A"
PASS C8 NYW/deal hs:68722613564 cr:5391079 City: expected "New York" actual "New York"
PASS C8 NYW/deal hs:68722613564 cr:5391079 StateProvince: expected "NY" actual "NY"
PASS C8 NYW/deal hs:68722613564 cr:5391079 ZipPostalCode: expected "10001" actual "10001"
PASS C8 NYW/deal hs:68722613564 cr:5391079 PhoneCell: expected "2125551301" actual "2125551301"
PASS C10 NYW/deal hs:68722613564 cr:5391079 Meta 138851: expected "Test
Coordinator
sha256:8c51b69d9229f2fcd81055aba3ac28399fb934bf5fadf56e5ba5bd9adfb192c7" actual "Test
Coordinator
sha256:8c51b69d9229f2fcd81055aba3ac28399fb934bf5fadf56e5ba5bd9adfb192c7"
PASS C11 NYW/deal hs:68722613564 cr:5391079 Meta 131314: expected "Zeke Swanson BCBA Azure Test R13" actual "Zeke Swanson BCBA Azure Test R13"
PASS C11 NYW/deal hs:68722613564 cr:5391079 Meta 144602: expected "Zara Swanson BCBA2 Azure Test R13" actual "Zara Swanson BCBA2 Azure Test R13"
PASS C12 NYW/deal hs:68722613564 cr:5391079 Meta 131308: expected "Zeke Swanson BCBA Azure Test R13 BCBA LBA" actual "Zeke Swanson BCBA Azure Test R13 BCBA LBA"
PASS C13 NYW/deal hs:68722613564 cr:5391079 Meta 136052: expected "" actual ""
PASS C14 NYW/deal hs:68722613564 cr:5391079 Meta 131313: expected "Jane Swanson Azure Test R13" actual "Jane Swanson Azure Test R13"
PASS C14 NYW/deal hs:68722613564 cr:5391079 Meta 138092: expected "Jill Swanson Azure Test R13" actual "Jill Swanson Azure Test R13"
PASS C17 NYW/deal hs:68722613564 cr:5391079 Meta 132304: expected "AzT 13 Sched 1 Mon-Fri 9-12" actual "AzT 13 Sched 1 Mon-Fri 9-12"
PASS C17 NYW/deal hs:68722613564 cr:5391079 Meta 138093: expected "AzT 13 Sched 2 Sat 10-1" actual "AzT 13 Sched 2 Sat 10-1"
SKIP C18 NYW/deal hs:68722613564 cr:5391079 open (O-14): no CR field
PASS C19 NYW/deal hs:68722613564 cr:5391079 Meta 126209: expected "AzT 13 weekdays after 3pm" actual "AzT 13 weekdays after 3pm"
PASS C20 NYW/deal hs:68722613564 cr:5391079 Meta 134331: expected "16" actual "16"
SKIP C21 NYW/deal hs:68722613564 cr:5391079 open (O-18)
PASS C22 NYW/deal hs:68722613564 cr:5391079 Meta 132431: expected "8" actual "8"
PASS C23 NYW/deal hs:68722613564 cr:5391079 Meta 134672: expected "11/01/2026 - 04/30/2027" actual "11/01/2026 - 04/30/2027"
PASS C24 NYW/deal hs:68722613564 cr:5391079 Meta 137697: expected "1301 Azure Test St Apt 13A
New York NY 10001" actual "1301 Azure Test St Apt 13A
New York NY 10001"
PASS C25 NYW/deal hs:68722613564 cr:5391079 Meta 138091: expected "" actual ""
PASS C26 NYW/deal hs:68722613564 cr:5391079 Meta 126214: expected "AzT 13 peanuts" actual "AzT 13 peanuts"
PASS C27 NYW/deal hs:68722613564 cr:5391079 Meta 126207: expected "Aggression" actual "Aggression"
PASS C27 NYW/deal hs:68722613564 cr:5391079 Meta 132303: expected "AzT 13 comorbid" actual "AzT 13 comorbid"
PASS C28 NYW/deal hs:68722613564 cr:5391079 Meta 133826: expected "2" actual "2"
PASS C28 NYW/deal hs:68722613564 cr:5391079 Meta 138378: expected "AzT 13 parent note" actual "AzT 13 parent note"
PASS C29 NYW/deal hs:68722613564 cr:5391079 Meta 126210: expected "Medicaid FFS" actual "Medicaid FFS"
PASS C29 NYW/deal hs:68722613564 cr:5391079 Meta 131316: expected "AZT-13-INS1" actual "AZT-13-INS1"
PASS C30 NYW/deal hs:68722613564 cr:5391079 Meta 144600: expected "Cigna" actual "Cigna"
PASS C30 NYW/deal hs:68722613564 cr:5391079 Meta 144601: expected "AZT-13-INS2" actual "AZT-13-INS2"
PASS C31 NYW/deal hs:68722613564 cr:5391079 Meta 131151: expected "Dr AzT 13 Medicaid 1000000013" actual "Dr AzT 13 Medicaid 1000000013"
PASS C32 NYW/deal hs:68722613564 cr:5391079 Meta 141233: expected "AZTMCD0013" actual "AZTMCD0013"
PASS C33 NYW/deal hs:68722613564 cr:5391079 Meta 144793: expected "Yes-F84.0, AzT 13 dx note" actual "Yes-F84.0, AzT 13 dx note"
PASS C34 NYW/deal hs:68722613564 cr:5391079 Meta 131195: expected "03/10/2025" actual "03/10/2025"
PASS C34 NYW/deal hs:68722613564 cr:5391079 Meta 138701: expected "04/11/2025" actual "04/11/2025"
PASS C35 NYW/deal hs:68722613564 cr:5391079 Meta 138090: expected "Don Swanson" actual "Don Swanson"
PASS C35 NYW/deal hs:68722613564 cr:5391079 Meta 137667: expected "06/20/1985" actual "06/20/1985"
SKIP C36 NYW/deal hs:68722613564 cr:5391079 the Guardian's how_did_you_hear_about_us_ is blank: the Case referral_source may hold an older value; compare by hand
PASS C37 NYW/deal hs:68722613564 cr:5391079 Meta 138702: expected "https://app.hubspot.com/contacts/52311591/record/0-3/68722613564" actual "https://app.hubspot.com/contacts/52311591/record/0-3/68722613564"
SKIP C38 NYW/deal hs:68722613564 cr:5391079 open (O-19)
PASS CL1 NYW/deal hs:68722613564 cr:5391079 labels: expected [1082499] actual [1082499]
PASS CL2 NYW/deal hs:68722613564 cr:5391079 labels: expected [1052656] actual [1052656]
PASS CL3 NYW/deal hs:68722613564 cr:5391079 labels: expected [1125427] actual [1125427]
PASS CL4 NYW/deal hs:68722613564 cr:5391079 labels: expected [] actual []
PASS CL5 NYW/deal hs:68722613564 cr:5391079 labels: expected [] actual []
PASS CL6 NYW/deal hs:68722613564 cr:5391079 labels: expected [1052619] actual [1052619]
PASS C16 NYW/deal hs:68722613564 cr:5391079 Meta 131314: expected "Zeke Swanson BCBA Azure Test R13" actual "Zeke Swanson BCBA Azure Test R13"
PASS C16 NYW/deal hs:68722613564 cr:5391079 Meta 131313: expected "Jane Swanson Azure Test R13" actual "Jane Swanson Azure Test R13"
  NYW/deal hs:68722613564 cr:5391079 labels held [1052619, 1052656, 1082499, 1125427]; extra in a checked group []; extra, not checked []
SKIP B1 NYW/bcba hs:67394027576 cr:5391077 SCREEN: contact form Admin: CR screen
PASS B2 NYW/bcba hs:67394027576 cr:5391077 externalSystemId: expected "67394027576" actual "67394027576"
PASS B3 NYW/bcba hs:67394027576 cr:5391077 firstName: expected "Zeke" actual "Zeke"
PASS B3 NYW/bcba hs:67394027576 cr:5391077 lastName: expected "Swanson BCBA Azure Test R13" actual "Swanson BCBA Azure Test R13"
PASS B4 NYW/bcba hs:67394027576 cr:5391077 primaryEmail: expected "<email removed>" actual "<email removed>"
PASS B5 NYW/bcba hs:67394027576 cr:5391077 dateOfBirth: expected "1990-01-15" actual "1990-01-15T00:00:00.0000000Z"
PASS B6 NYW/bcba hs:67394027576 cr:5391077 gender: expected "Male" actual "Male"
SKIP B7 NYW/bcba hs:67394027576 cr:5391077 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
PASS B8 NYW/bcba hs:67394027576 cr:5391077 Meta 126216: expected "AZTNY0013" actual "AZTNY0013"
PASS B8 NYW/bcba hs:67394027576 cr:5391077 Meta 138112: expected "AZTNJ0013" actual "AZTNJ0013"
PASS B8 NYW/bcba hs:67394027576 cr:5391077 Meta 138113: expected "AZTCO0013" actual "AZTCO0013"
PASS B9 NYW/bcba hs:67394027576 cr:5391077 Meta 138069: expected "<email removed>" actual "<email removed>"
PASS B10 NYW/bcba hs:67394027576 cr:5391077 labels: expected [1132653] actual [1132653]
PASS B11 NYW/bcba hs:67394027576 cr:5391077 Meta 140495: expected "" actual ""
PASS B12 NYW/bcba hs:67394027576 cr:5391077 Meta 138703: expected "https://app.hubspot.com/contacts/52311591/record/2-72890322/67394027576" actual "https://app.hubspot.com/contacts/52311591/record/2-72890322/67394027576"
PASS B13 NYW/bcba hs:67394027576 cr:5391077 Meta 134444: expected "" actual ""
PASS BL1 NYW/bcba hs:67394027576 cr:5391077 labels: expected [1130668] actual [1130668]
PASS BL2 NYW/bcba hs:67394027576 cr:5391077 labels: expected [1132655] actual [1132655]
SKIP BL3 NYW/bcba hs:67394027576 cr:5391077 deferred (Zeke 2026-11-23): no New Mexico label
PASS BL4 NYW/bcba hs:67394027576 cr:5391077 labels: expected [1124245, 1052629] actual [1124245, 1052629]
PASS BL5 NYW/bcba hs:67394027576 cr:5391077 labels: expected [1107647] actual [1107647]
PASS BL6 NYW/bcba hs:67394027576 cr:5391077 labels: expected [1132654, 1107650] actual [1107650, 1132654]
PASS BL7 NYW/bcba hs:67394027576 cr:5391077 labels: expected [1103437] actual [1103437]
PASS BL8 NYW/bcba hs:67394027576 cr:5391077 labels: expected [1052618, 1052643] actual [1052618, 1052643]
PASS BL8 (no staffing label) NYW/bcba hs:67394027576 cr:5391077 labels: expected [] actual []
  NYW/bcba hs:67394027576 cr:5391077 labels held [1052549, 1052618, 1052629, 1052643, 1103437, 1107647, 1107650, 1124245, 1130668, 1132653, 1132654, 1132655]; extra in a checked group []; extra, not checked [1052549]
SKIP T1 NYW/bt1 hs:67385135681 cr:5391070 SCREEN: contact form: CR screen
PASS T2 NYW/bt1 hs:67385135681 cr:5391070 externalSystemId: expected "67385135681" actual "67385135681"
PASS T2 NYW/bt1 hs:67385135681 cr:5391070 firstName: expected "Jane" actual "Jane"
PASS T2 NYW/bt1 hs:67385135681 cr:5391070 lastName: expected "Swanson Azure Test R13" actual "Swanson Azure Test R13"
PASS T2 NYW/bt1 hs:67385135681 cr:5391070 primaryEmail: expected "<email removed>" actual "<email removed>"
SKIP T2 dateOfBirth NYW/bt1 hs:67385135681 cr:5391070 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
SKIP T3 NYW/bt1 hs:67385135681 cr:5391070 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
SKIP T4 NYW/bt1 hs:67385135681 cr:5391070 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
PASS T5 NYW/bt1 hs:67385135681 cr:5391070 addressLine2: expected "Apt 13C" actual "Apt 13C"
PASS T6 NYW/bt1 hs:67385135681 cr:5391070 Meta 133819: expected "1305 Work Plaza, Suite 13, New York, NY 10005" actual "1305 Work Plaza, Suite 13, New York, NY 10005"
PASS T7 NYW/bt1 hs:67385135681 cr:5391070 Meta 147882: expected "" actual ""
PASS T8 NYW/bt1 hs:67385135681 cr:5391070 Meta 138703: expected "https://app.hubspot.com/contacts/52311591/record/2-72890325/67385135681" actual "https://app.hubspot.com/contacts/52311591/record/2-72890325/67385135681"
SKIP T9 NYW/bt1 hs:67385135681 cr:5391070 held (Zeke 2026-11-23): BT/RBT personal email (O-51)
PASS B11-5 (no 140495 on a BT/RBT) NYW/bt1 hs:67385135681 cr:5391070 Meta 140495: expected "" actual ""
PASS TL1 NYW/bt1 hs:67385135681 cr:5391070 labels: expected [1132655] actual [1132655]
SKIP TL2 NYW/bt1 hs:67385135681 cr:5391070 deferred (Zeke 2026-11-23): no Virginia label
PASS TL3 NYW/bt1 hs:67385135681 cr:5391070 labels: expected [1052630] actual [1052630]
PASS TL4 NYW/bt1 hs:67385135681 cr:5391070 labels: expected [1052618, 1052643] actual [1052618, 1052643]
PASS TL4 (no staffing label) NYW/bt1 hs:67385135681 cr:5391070 labels: expected [] actual []
  NYW/bt1 hs:67385135681 cr:5391070 labels held [1052618, 1052630, 1052643, 1132655]; extra in a checked group []; extra, not checked []
SKIP T1 NYW/bt2 hs:67391717224 cr:5391076 SCREEN: contact form: CR screen
PASS T2 NYW/bt2 hs:67391717224 cr:5391076 externalSystemId: expected "67391717224" actual "67391717224"
PASS T2 NYW/bt2 hs:67391717224 cr:5391076 firstName: expected "Jill" actual "Jill"
PASS T2 NYW/bt2 hs:67391717224 cr:5391076 lastName: expected "Swanson Azure Test R13" actual "Swanson Azure Test R13"
PASS T2 NYW/bt2 hs:67391717224 cr:5391076 primaryEmail: expected "<email removed>" actual "<email removed>"
SKIP T2 dateOfBirth NYW/bt2 hs:67391717224 cr:5391076 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
SKIP T3 NYW/bt2 hs:67391717224 cr:5391076 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
SKIP T4 NYW/bt2 hs:67391717224 cr:5391076 record first (Zeke 2026-11-25): a property sync from the workflow-made Contact, whose value the plan does not set; compare by hand
PASS T5 NYW/bt2 hs:67391717224 cr:5391076 addressLine2: expected "Apt 13C" actual "Apt 13C"
PASS T6 NYW/bt2 hs:67391717224 cr:5391076 Meta 133819: expected "1305 Work Plaza, Suite 13, New York, NY 10005" actual "1305 Work Plaza, Suite 13, New York, NY 10005"
PASS T7 NYW/bt2 hs:67391717224 cr:5391076 Meta 147882: expected "" actual ""
PASS T8 NYW/bt2 hs:67391717224 cr:5391076 Meta 138703: expected "https://app.hubspot.com/contacts/52311591/record/2-72890325/67391717224" actual "https://app.hubspot.com/contacts/52311591/record/2-72890325/67391717224"
SKIP T9 NYW/bt2 hs:67391717224 cr:5391076 held (Zeke 2026-11-23): BT/RBT personal email (O-51)
PASS B11-5 (no 140495 on a BT/RBT) NYW/bt2 hs:67391717224 cr:5391076 Meta 140495: expected "" actual ""
PASS TL1 NYW/bt2 hs:67391717224 cr:5391076 labels: expected [1132655] actual [1132655]
SKIP TL2 NYW/bt2 hs:67391717224 cr:5391076 deferred (Zeke 2026-11-23): no Virginia label
PASS TL3 NYW/bt2 hs:67391717224 cr:5391076 labels: expected [1052631] actual [1052631]
PASS TL4 NYW/bt2 hs:67391717224 cr:5391076 labels: expected [1052618, 1052643] actual [1052618, 1052643]
PASS TL4 (no staffing label) NYW/bt2 hs:67391717224 cr:5391076 labels: expected [] actual []
  NYW/bt2 hs:67391717224 cr:5391076 labels held [1052618, 1052631, 1052643, 1132655]; extra in a checked group []; extra, not checked []

Per row:
  C1: PASS 0 / FAIL 0 / SKIP 1
  C2: PASS 2 / FAIL 0 / SKIP 0
  C3: PASS 1 / FAIL 0 / SKIP 0
  C4: PASS 1 / FAIL 0 / SKIP 0
  C5: PASS 1 / FAIL 0 / SKIP 0
  C6: PASS 1 / FAIL 0 / SKIP 0
  C7: PASS 2 / FAIL 0 / SKIP 0
  C8: PASS 6 / FAIL 0 / SKIP 0
  C10: PASS 1 / FAIL 0 / SKIP 0
  C11: PASS 2 / FAIL 0 / SKIP 0
  C12: PASS 1 / FAIL 0 / SKIP 0
  C13: PASS 1 / FAIL 0 / SKIP 0
  C14: PASS 2 / FAIL 0 / SKIP 0
  C17: PASS 2 / FAIL 0 / SKIP 0
  C18: PASS 0 / FAIL 0 / SKIP 1
  C19: PASS 1 / FAIL 0 / SKIP 0
  C20: PASS 1 / FAIL 0 / SKIP 0
  C21: PASS 0 / FAIL 0 / SKIP 1
  C22: PASS 1 / FAIL 0 / SKIP 0
  C23: PASS 1 / FAIL 0 / SKIP 0
  C24: PASS 1 / FAIL 0 / SKIP 0
  C25: PASS 1 / FAIL 0 / SKIP 0
  C26: PASS 1 / FAIL 0 / SKIP 0
  C27: PASS 2 / FAIL 0 / SKIP 0
  C28: PASS 2 / FAIL 0 / SKIP 0
  C29: PASS 2 / FAIL 0 / SKIP 0
  C30: PASS 2 / FAIL 0 / SKIP 0
  C31: PASS 1 / FAIL 0 / SKIP 0
  C32: PASS 1 / FAIL 0 / SKIP 0
  C33: PASS 1 / FAIL 0 / SKIP 0
  C34: PASS 2 / FAIL 0 / SKIP 0
  C35: PASS 2 / FAIL 0 / SKIP 0
  C36: PASS 0 / FAIL 0 / SKIP 1
  C37: PASS 1 / FAIL 0 / SKIP 0
  C38: PASS 0 / FAIL 0 / SKIP 1
  CL1: PASS 1 / FAIL 0 / SKIP 0
  CL2: PASS 1 / FAIL 0 / SKIP 0
  CL3: PASS 1 / FAIL 0 / SKIP 0
  CL4: PASS 1 / FAIL 0 / SKIP 0
  CL5: PASS 1 / FAIL 0 / SKIP 0
  CL6: PASS 1 / FAIL 0 / SKIP 0
  C16: PASS 2 / FAIL 0 / SKIP 0
  B1: PASS 0 / FAIL 0 / SKIP 1
  B2: PASS 1 / FAIL 0 / SKIP 0
  B3: PASS 2 / FAIL 0 / SKIP 0
  B4: PASS 1 / FAIL 0 / SKIP 0
  B5: PASS 1 / FAIL 0 / SKIP 0
  B6: PASS 1 / FAIL 0 / SKIP 0
  B7: PASS 0 / FAIL 0 / SKIP 1
  B8: PASS 3 / FAIL 0 / SKIP 0
  B9: PASS 1 / FAIL 0 / SKIP 0
  B10: PASS 1 / FAIL 0 / SKIP 0
  B11: PASS 1 / FAIL 0 / SKIP 0
  B12: PASS 1 / FAIL 0 / SKIP 0
  B13: PASS 1 / FAIL 0 / SKIP 0
  BL1: PASS 1 / FAIL 0 / SKIP 0
  BL2: PASS 1 / FAIL 0 / SKIP 0
  BL3: PASS 0 / FAIL 0 / SKIP 1
  BL4: PASS 1 / FAIL 0 / SKIP 0
  BL5: PASS 1 / FAIL 0 / SKIP 0
  BL6: PASS 1 / FAIL 0 / SKIP 0
  BL7: PASS 1 / FAIL 0 / SKIP 0
  BL8: PASS 1 / FAIL 0 / SKIP 0
  BL8 (no staffing label): PASS 1 / FAIL 0 / SKIP 0
  T1: PASS 0 / FAIL 0 / SKIP 2
  T2: PASS 8 / FAIL 0 / SKIP 0
  T2 dateOfBirth: PASS 0 / FAIL 0 / SKIP 2
  T3: PASS 0 / FAIL 0 / SKIP 2
  T4: PASS 0 / FAIL 0 / SKIP 2
  T5: PASS 2 / FAIL 0 / SKIP 0
  T6: PASS 2 / FAIL 0 / SKIP 0
  T7: PASS 2 / FAIL 0 / SKIP 0
  T8: PASS 2 / FAIL 0 / SKIP 0
  T9: PASS 0 / FAIL 0 / SKIP 2
  B11-5 (no 140495 on a BT/RBT): PASS 2 / FAIL 0 / SKIP 0
  TL1: PASS 2 / FAIL 0 / SKIP 0
  TL2: PASS 0 / FAIL 0 / SKIP 2
  TL3: PASS 2 / FAIL 0 / SKIP 0
  TL4: PASS 2 / FAIL 0 / SKIP 0
  TL4 (no staffing label): PASS 2 / FAIL 0 / SKIP 0

SUMMARY e2e E3-NYW: PASS 102, FAIL 0, SKIP 20; records [hs:68722613564, cr:5391079, hs:67394027576, cr:5391077, hs:67385135681, cr:5391070, hs:67391717224, cr:5391076]; HubSpot calls 0; CentralReach calls 17; exit 0

=== 3/3 App Insights ===
[
  [
    "67385135681",
    "2026-11-26T00:10:38.9489714Z",
    "hubspotWorkflow",
    "skipped",
    "create",
    "record_gate",
    "[]",
    null,
    "0",
    "[]",
    "WEBHOOK ARRIVAL 38.3 min after the edit",
    "HTTP 202 at 00:10:31 (0.1 min before the run)"
  ],
  [
    "67385135681",
    "2026-11-26T00:12:07.5447817Z",
    "hubspotWorkflow",
    "waiting",
    "",
    "WAITING_FOR_WORKDAY_ID",
    "[{\"kind\":\"lookup\",\"status\":404},{\"kind\":\"create\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200}]",
    null,
    "0",
    "[\"employee.addressLine1\",\"employee.addressLine2\",\"employee.city\",\"employee.dateOfBirth\",\"employee.externalSystemId\",\"employee.firstName\",\"employee.gender\",\"employee.lastName\",\"employee.phoneCell\",\"employee.primaryEmail\",\"employee.stateProvince\",\"employee.zipPostalCode\",\"identity.checklistTicked\",\"identity.workdayId\",\"labels\",\"metadata.133819\",\"metadata.138703\",\"metadata.147882\"]",
    "WEBHOOK ARRIVAL 38.3 min after the edit",
    "HTTP 202 at 00:12:03 (0.1 min before the run)"
  ],
  [
    "67385135681",
    "2026-11-26T00:15:01.2162479Z",
    "employeePoller",
    "noop",
    "",
    "WAITING_FOR_WORKDAY_ID",
    "[{\"kind\":\"lookup\",\"status\":200}]",
    null,
    "0",
    "[]",
    "WEBHOOK ARRIVAL 38.3 min after the edit",
    "HTTP 202 at 00:12:03 (3.0 min before the run)"
  ],
  [
    "67385135681",
    "2026-11-26T00:20:01.1983029Z",
    "employeePoller",
    "noop",
    "",
    "WAITING_FOR_WORKDAY_ID",
    "[{\"kind\":\"lookup\",\"status\":200}]",
    null,
    "0",
    "[]",
    "WEBHOOK ARRIVAL 38.3 min after the edit",
    "HTTP 202 at 00:12:03 (8.0 min before the run)"
  ],
  [
    "67391717224",
    "2026-11-26T00:25:03.9929563Z",
    "hubspotWorkflow",
    "skipped",
    "create",
    "record_gate",
    "[]",
    null,
    "0",
    "[]",
    "WEBHOOK ARRIVAL 52.8 min after the edit",
    "HTTP 202 at 00:25:03 (0.0 min before the run)"
  ],
  [
    "67391717224",
    "2026-11-26T00:25:18.4281777Z",
    "hubspotWorkflow",
    "waiting",
    "",
    "WAITING_FOR_WORKDAY_ID",
    "[{\"kind\":\"lookup\",\"status\":404},{\"kind\":\"create\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelPost\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200}]",
    null,
    "0",
    "[\"employee.addressLine1\",\"employee.addressLine2\",\"employee.city\",\"employee.dateOfBirth\",\"employee.externalSystemId\",\"employee.firstName\",\"employee.gender\",\"employee.lastName\",\"employee.phoneCell\",\"employee.primaryEmail\",\"employee.stateProvince\",\"employee.zipPostalCode\",\"identity.checklistTicked\",\"identity.workdayId\",\"labels\",\"metadata.133819\",\"metadata.138703\",\"metadata.147882\"]",
    "WEBHOOK ARRIVAL 52.8 min after the edit",
    "HTTP 202 at 00:25:13 (0.1 min before the run)"
  ],
  [
    "67391717224",
    "2026-11-26T00:30:01.2691143Z",
    "employeePoller",
    "noop",
    "",
    "WAITING_FOR_WORKDAY_ID",
    "[{\"kind\":\"lookup\",\"status\":200}]",
    null,
    "0",
    "[]",
    "WEBHOOK ARRIVAL 52.8 min after the edit",
    "HTTP 202 at 00:25:13 (4.8 min before the run)"
  ],
  [
    "67394027576",
    "2026-11-26T00:25:48.9283545Z",
    "hubspotWorkflow",
    "waiting",
    "",
    "WAITING_FOR_WORKDAY_ID",
    "[{\"kind\":\"lookup\",\"status\":404},{\"kind\":\"create\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelPost\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200}]",
    "[\"[\\\"care_coordinator_not_ready\\\"]\"]",
    "0",
    "[\"employee.addressLine1\",\"employee.addressLine2\",\"employee.city\",\"employee.dateOfBirth\",\"employee.externalSystemId\",\"employee.firstName\",\"employee.gender\",\"employee.lastName\",\"employee.phoneCell\",\"employee.primaryEmail\",\"employee.stateProvince\",\"employee.zipPostalCode\",\"identity.checklistTicked\",\"identity.workdayId\",\"labels\",\"metadata.126216\",\"metadata.138069\",\"metadata.138112\",\"metadata.138113\",\"metadata.138703\"]",
    "WEBHOOK ARRIVAL 53.4 min after the edit",
    "HTTP 202 at 00:25:37 (0.2 min before the run)"
  ],
  [
    "67394027576",
    "2026-11-26T00:30:01.4114707Z",
    "employeePoller",
    "noop",
    "",
    "WAITING_FOR_WORKDAY_ID",
    "[{\"kind\":\"lookup\",\"status\":200}]",
    "[\"[\\\"care_coordinator_not_ready\\\"]\"]",
    "0",
    "[]",
    "WEBHOOK ARRIVAL 53.4 min after the edit",
    "HTTP 202 at 00:25:37 (4.4 min before the run)"
  ],
  [
    "68722613564",
    "2026-11-26T00:30:22.1327903Z",
    "intakePoller",
    "success",
    "",
    "",
    "[{\"kind\":\"lookup\",\"status\":404},{\"kind\":\"create\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelPost\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200}]",
    null,
    "0",
    "[\"core.AddressLine1\",\"core.AddressLine2\",\"core.City\",\"core.ContactForm\",\"core.DateOfBirth\",\"core.ExternalSystemId\",\"core.FirstName\",\"core.Gender\",\"core.GuardianFirstName\",\"core.GuardianLastName\",\"core.LastName\",\"core.PhoneCell\",\"core.PrimaryEmail\",\"core.StateProvince\",\"core.ZipPostalCode\",\"labels\",\"metadata.126207\",\"metadata.126209\",\"metadata.126210\",\"metadata.126214\",\"metadata.126222\",\"metadata.131151\",\"metadata.131195\",\"metadata.131308\",\"metadata.131313\",\"metadata.131314\",\"metadata.131316\",\"metadata.132303\",\"metadata.132304\",\"metadata.132431\",\"metadata.133826\",\"metadata.134331\",\"metadata.134672\",\"metadata.136052\",\"metadata.137667\",\"metadata.137697\",\"metadata.138090\",\"metadata.138091\",\"metadata.138092\",\"metadata.138093\",\"metadata.138378\",\"metadata.138701\",\"metadata.138702\",\"metadata.138851\",\"metadata.141233\",\"metadata.144600\",\"metadata.144601\",\"metadata.144602\",\"metadata.144793\",\"relationships\"]",
    "no arrival",
    "no webhook arrival in the 15.0 min before the run"
  ]
]
exit 0
```

## 2026-11-26T00:36:31Z

Same `requests2.kql`, `timeline-case.kql` and `errors-1h.kql` queries, 10 minutes after the Case tick (read-only, outside the command sandbox).

```text
== requests 00:24-01:00
[
  [
    "2026-11-26T00:25:00.0084608Z",
    "intakePoller",
    "0",
    "True",
    1253.1902,
    "2c728725fc6a964168385ce3cded055e",
    "a96d83ad2f7ef92d",
    "0--174b021c-822a-4b57-9414-9b7389da749a"
  ],
  [
    "2026-11-26T00:25:02.9033859Z",
    "hubspotWebhook",
    "202",
    "True",
    805.843,
    "5b14bd1d19200249205de6f212c2c3cf",
    "bf38f0ce7825a169",
    "0--2c12e403-5723-48f1-9fe4-69ff2e32377a"
  ],
  [
    "2026-11-26T00:25:03.695339Z",
    "processEmployeeQueue",
    "0",
    "True",
    347.2814,
    "d0e92fbcf2782c04fb69c05e13b79a80",
    "2fa13bf80844268e",
    "0--e1e3493b-90c5-42a5-8441-77a9061afa00"
  ],
  [
    "2026-11-26T00:25:13.858717Z",
    "hubspotWebhook",
    "202",
    "True",
    21.0661,
    "ebc6c2ee915f211e3c3e6d26020f8f15",
    "5c1535eca8615dcd",
    "0--2c12e403-5723-48f1-9fe4-69ff2e32377a"
  ],
  [
    "2026-11-26T00:25:13.8741562Z",
    "processEmployeeQueue",
    "0",
    "True",
    4610.0842,
    "b9922c456470eeee87e11ec871afd095",
    "cb06b4ec90891a66",
    "0--e1e3493b-90c5-42a5-8441-77a9061afa00"
  ],
  [
    "2026-11-26T00:25:37.5392306Z",
    "hubspotWebhook",
    "202",
    "True",
    19.1642,
    "8a128c77b60556ee43cef369d3a306f2",
    "751399e2f1280a93",
    "0--2c12e403-5723-48f1-9fe4-69ff2e32377a"
  ],
  [
    "2026-11-26T00:25:37.5535467Z",
    "processEmployeeQueue",
    "0",
    "True",
    11509.7315,
    "b7fc336da8d809b3a3f44022f052ac6e",
    "f9365f108cbc2f73",
    "0--e1e3493b-90c5-42a5-8441-77a9061afa00"
  ],
  [
    "2026-11-26T00:30:00.0033186Z",
    "intakePoller",
    "0",
    "True",
    1167.0423,
    "76907a2aa659eeb312756698de8149e2",
    "35739dc9cb69da9b",
    "0--174b021c-822a-4b57-9414-9b7389da749a"
  ],
  [
    "2026-11-26T00:30:00.8715371Z",
    "processEmployeeQueue",
    "0",
    "True",
    540.2685,
    "276f96363116fa7a01b8e6af81e0d98b",
    "ee623d8457e4a99a",
    "0--e1e3493b-90c5-42a5-8441-77a9061afa00"
  ],
  [
    "2026-11-26T00:30:01.1034197Z",
    "processEmployeeQueue",
    "0",
    "True",
    379.8348,
    "09205373eb5136d7ca769ef2def83ccc",
    "c01eae55ab0dda87",
    "0--e1e3493b-90c5-42a5-8441-77a9061afa00"
  ],
  [
    "2026-11-26T00:35:00.0012206Z",
    "intakePoller",
    "0",
    "True",
    1340.2919,
    "875c2dd01f3b8e052eddf82616f0045c",
    "1e648b8f190d32d8",
    "0--174b021c-822a-4b57-9414-9b7389da749a"
  ],
  [
    "2026-11-26T00:35:00.5954503Z",
    "processClientQueue",
    "0",
    "True",
    689.5751,
    "1ef37c08772f9392d7323b9bb78e73f2",
    "ab1bf9c75e499c35",
    "0--be5cc1a3-4ef2-4841-9238-6df3dfcfb2b1"
  ],
  [
    "2026-11-26T00:35:01.0118099Z",
    "processEmployeeQueue",
    "0",
    "True",
    590.2266,
    "af5af251a0ea906bc1ada4b2b19e3332",
    "5f4c1c93b8f1df80",
    "0--e1e3493b-90c5-42a5-8441-77a9061afa00"
  ],
  [
    "2026-11-26T00:35:01.2940227Z",
    "processEmployeeQueue",
    "0",
    "True",
    417.3745,
    "acaddaace31edf26c8966ccf135529c1",
    "0fffcb19523f59f9",
    "0--e1e3493b-90c5-42a5-8441-77a9061afa00"
  ]
]
exit 0
== timeline case 68722613564
[
  [
    "2026-11-26T00:30:12.6236822Z",
    "host",
    1,
    "processClientQueue",
    "Executing 'Functions.processClientQueue' (Reason='(null)', Id=299f7d7e-9c51-4bdf-99d6-24f90e8413be)",
    "",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec",
    "",
    4.4
  ],
  [
    "2026-11-26T00:30:12.6239865Z",
    "host",
    1,
    "processClientQueue",
    "Trigger Details: MessageId: 6d55be79b37f6bff1dac1ce2970a8294cad76026849de1a28017f70776d20267, SequenceNumber: 1332, DeliveryCount: 1, EnqueuedTimeUtc: 2026-11-26T00:30:00.5870000+00:00, LockedUntilUtc: 2026-11-26T00:35:12.5300000+00:00, SessionId: (null)",
    "",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec",
    "",
    4.4
  ],
  [
    "2026-11-26T00:30:12.6396242Z",
    "log",
    1,
    "processClientQueue",
    "Client queue message accepted.",
    "Client queue message accepted. {\nfunctionName: 'processClientQueue',\ninvocationId: '299f7d7e-9c51-4bdf-99d6-24f90e8413be',\ndealId: '68722613564',\nhsLastModifiedDate: '2026-11-26T00:26:08.756Z',\nworkflow: 'clientSync',\nsource: 'intakePoller',\nenqueuedAt: '2026-11-26T00:30:00.007Z',\nattempt: '0',\nmessageId: '6d55be79b37f6bff1dac1ce2970a8294cad76026849de1a28017f70776d20267',\ndeliveryCount: '1',\nenqueuedTimeUtc: '2026-11-26T00:30:00.587'\n}",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec",
    "queued",
    4.4
  ],
  [
    "2026-11-26T00:30:13.3843919Z",
    "log",
    1,
    "processClientQueue",
    "Change found by the poller or the daily sweep, not delivered by a webhook.",
    "Change found by the poller or the daily sweep, not delivered by a webhook. {\nworkflow: 'clientSync',\nrecordId: '68722613564',\nsource: 'intakePoller',\nchangedFieldNames: '[\"core.AddressLine1\",\"core.AddressLine2\",\"core.City\",\"core.ContactForm\",\"core.DateOfBirth\",\"core.ExternalSystemId\",\"core.FirstName\",\"core.Gender\",\"core.GuardianFirstName\",\"core.GuardianLastName\",\"core.LastName\",\"core.PhoneCell\",\"core.PrimaryEmail\",\"core.StateProvince\",\"core.ZipPostalCode\",\"labels\",\"metadata.126207\",\"metadata.126209\",\"metadata.126210\",\"metadata.126214\",\"metadata.126222\",\"metadata.131151\",\"metadata.131195\",\"metadata.131308\",\"metadata.131313\",\"metadata.131314\",\"metadata.131316\",\"metadata.132303\",\"metadata.132304\",\"metadata.132431\",\"metadata.133826\",\"metadata.134331\",\"metadata.134672\",\"metadata.136052\",\"metadata.137667\",\"metadata.137697\",\"metadata.138090\",\"metadata.138091\",\"metadata.138092\",\"metadata.138093\",\"metadata.138378\",\"metadata.138701\",\"metadata.138702\",\"metadata.138851\",\"metadata.141233\",\"metadata.144600\",\"metadata.144601\",\"metadata.144602\",\"metadata.144793\",\"relationships\"]',\ninvocationId: '299f7d7e-9c51-4bdf-99d6-24f90e8413be'\n}",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec",
    "",
    4.4
  ],
  [
    "2026-11-26T00:30:21.8469816Z",
    "log",
    1,
    "processClientQueue",
    "Client sync compared mapped state.",
    "Client sync compared mapped state. {\nworkflow: 'clientSync',\nrecordId: '68722613564',\nsource: 'intakePoller',\nmappingVersion: 'stage7-2026-11-23',\noutcome: 'success',\nchangedFieldNames: '[\"core.AddressLine1\",\"core.AddressLine2\",\"core.City\",\"core.ContactForm\",\"core.DateOfBirth\",\"core.ExternalSystemId\",\"core.FirstName\",\"core.Gender\",\"core.GuardianFirstName\",\"core.GuardianLastName\",\"core.LastName\",\"core.PhoneCell\",\"core.PrimaryEmail\",\"core.StateProvince\",\"core.ZipPostalCode\",\"labels\",\"metadata.126207\",\"metadata.126209\",\"metadata.126210\",\"metadata.126214\",\"metadata.126222\",\"metadata.131151\",\"metadata.131195\",\"metadata.131308\",\"metadata.131313\",\"metadata.131314\",\"metadata.131316\",\"metadata.132303\",\"metadata.132304\",\"metadata.132431\",\"metadata.133826\",\"metadata.134331\",\"metadata.134672\",\"metadata.136052\",\"metadata.137667\",\"metadata.137697\",\"metadata.138090\",\"metadata.138091\",\"metadata.138092\",\"metadata.138093\",\"metadata.138378\",\"metadata.138701\",\"metadata.138702\",\"metadata.138851\",\"metadata.141233\",\"metadata.144600\",\"metadata.144601\",\"metadata.144602\",\"metadata.144793\",\"relationships\"]',\ninvocationId: '299f7d7e-9c51-4bdf-99d6-24f90e8413be'\n}",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec",
    "",
    4.5
  ],
  [
    "2026-11-26T00:30:22.1327903Z",
    "log",
    1,
    "processClientQueue",
    "Sync run summary.",
    "Sync run summary. {\nworkflow: 'clientSync',\nrecordId: '68722613564',\nportalId: '52311591',\nsource: 'intakePoller',\ninvocationId: '299f7d7e-9c51-4bdf-99d6-24f90e8413be',\nattempt: '0',\noutcome: 'success',\nreasonCode: '',\noperation: 'create',\nchangedFieldNames: '[\"core.AddressLine1\",\"core.AddressLine2\",\"core.City\",\"core.ContactForm\",\"core.DateOfBirth\",\"core.ExternalSystemId\",\"core.FirstName\",\"core.Gender\",\"core.GuardianFirstName\",\"core.GuardianLastName\",\"core.LastName\",\"core.PhoneCell\",\"core.PrimaryEmail\",\"core.StateProvince\",\"core.ZipPostalCode\",\"labels\",\"metadata.126207\",\"metadata.126209\",\"metadata.126210\",\"metadata.126214\",\"metadata.126222\",\"metadata.131151\",\"metadata.131195\",\"metadata.131308\",\"metadata.131313\",\"metadata.131314\",\"metadata.131316\",\"metadata.132303\",\"metadata.132304\",\"metadata.132431\",\"metadata.133826\",\"metadata.134331\",\"metadata.134672\",\"metadata.136052\",\"metadata.137667\",\"metadata.137697\",\"metadata.138090\",\"metadata.138091\",\"metadata.138092\",\"metadata.138093\",\"metadata.138378\",\"metadata.138701\",\"metadata.138702\",\"metadata.138851\",\"metadata.141233\",\"metadata.144600\",\"metadata.144601\",\"metadata.144602\",\"metadata.144793\",\"relationships\"]',\ncrCalls: '[{\"kind\":\"lookup\",\"status\":404},{\"kind\":\"create\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelPost\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"labelRead\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200},{\"kind\":\"metadata\",\"status\":200}]',\nlabels: '{\"postedLabelIds\":[1052619,1082499,1052656,1125427],\"confirmed\":true,\"skipWindowHeldBack\":false}',\nwriteback: '{\"written\":true,\"status\":\"success\"}'\n}",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec",
    "run: source intakePoller, outcome success",
    4.5
  ],
  [
    "2026-11-26T00:30:22.1632365Z",
    "log",
    1,
    "processClientQueue",
    "Client queue message processed.",
    "Client queue message processed. {\nfunctionName: 'processClientQueue',\ninvocationId: '299f7d7e-9c51-4bdf-99d6-24f90e8413be',\ndealId: '68722613564',\nhsLastModifiedDate: '2026-11-26T00:26:08.756Z',\nworkflow: 'clientSync',\nsource: 'intakePoller',\nenqueuedAt: '2026-11-26T00:30:00.007Z',\nattempt: '0',\nmessageId: '6d55be79b37f6bff1dac1ce2970a8294cad76026849de1a28017f70776d20267',\ndeliveryCount: '1',\nenqueuedTimeUtc: '2026-11-26T00:30:00.587'\n}",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec",
    "",
    4.5
  ],
  [
    "2026-11-26T00:30:22.1682023Z",
    "host",
    1,
    "processClientQueue",
    "Executed 'Functions.processClientQueue' (Succeeded, Id=299f7d7e-9c51-4bdf-99d6-24f90e8413be, Duration=9556ms)",
    "",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec",
    "",
    4.5
  ],
  [
    "2026-11-26T00:35:00.5964219Z",
    "host",
    1,
    "processClientQueue",
    "Executing 'Functions.processClientQueue' (Reason='(null)', Id=6944b7fa-a28d-4571-a06b-a11dcf0e2f13)",
    "",
    "6944b7fa-a28d-4571-a06b-a11dcf0e2f13",
    "1ef37c08772f9392d7323b9bb78e73f2",
    "",
    9.2
  ],
  [
    "2026-11-26T00:35:00.5965543Z",
    "host",
    1,
    "processClientQueue",
    "Trigger Details: MessageId: a4a57579445ef79122a7dd12807ec5b5e20e06bf224e5734c6a95ab4c411e575, SequenceNumber: 1333, DeliveryCount: 1, EnqueuedTimeUtc: 2026-11-26T00:35:00.5690000+00:00, LockedUntilUtc: 2026-11-26T00:40:00.5840000+00:00, SessionId: (null)",
    "",
    "6944b7fa-a28d-4571-a06b-a11dcf0e2f13",
    "1ef37c08772f9392d7323b9bb78e73f2",
    "",
    9.2
  ],
  [
    "2026-11-26T00:35:00.5995974Z",
    "log",
    1,
    "processClientQueue",
    "Client queue message accepted.",
    "Client queue message accepted. {\nfunctionName: 'processClientQueue',\ninvocationId: '6944b7fa-a28d-4571-a06b-a11dcf0e2f13',\ndealId: '68722613564',\nhsLastModifiedDate: '2026-11-26T00:30:33.354Z',\nworkflow: 'clientSync',\nsource: 'intakePoller',\nenqueuedAt: '2026-11-26T00:35:00.004Z',\nattempt: '0',\nmessageId: 'a4a57579445ef79122a7dd12807ec5b5e20e06bf224e5734c6a95ab4c411e575',\ndeliveryCount: '1',\nenqueuedTimeUtc: '2026-11-26T00:35:00.569'\n}",
    "6944b7fa-a28d-4571-a06b-a11dcf0e2f13",
    "1ef37c08772f9392d7323b9bb78e73f2",
    "queued",
    9.2
  ],
  [
    "2026-11-26T00:35:01.1824489Z",
    "log",
    1,
    "processClientQueue",
    "Client sync compared mapped state.",
    "Client sync compared mapped state. {\nworkflow: 'clientSync',\nrecordId: '68722613564',\nsource: 'intakePoller',\nmappingVersion: 'stage7-2026-11-23',\noutcome: 'noop',\nchangedFieldNames: '[]',\ninvocationId: '6944b7fa-a28d-4571-a06b-a11dcf0e2f13'\n}",
    "6944b7fa-a28d-4571-a06b-a11dcf0e2f13",
    "1ef37c08772f9392d7323b9bb78e73f2",
    "",
    9.2
  ],
  [
    "2026-11-26T00:35:01.1825424Z",
    "log",
    1,
    "processClientQueue",
    "Sync run summary.",
    "Sync run summary. {\nworkflow: 'clientSync',\nrecordId: '68722613564',\nportalId: '52311591',\nsource: 'intakePoller',\ninvocationId: '6944b7fa-a28d-4571-a06b-a11dcf0e2f13',\nattempt: '0',\noutcome: 'noop',\nreasonCode: '',\noperation: 'none',\nchangedFieldNames: '[]',\ncrCalls: '[]',\nlabels: '',\nwriteback: '{\"written\":false,\"status\":null}'\n}",
    "6944b7fa-a28d-4571-a06b-a11dcf0e2f13",
    "1ef37c08772f9392d7323b9bb78e73f2",
    "run: source intakePoller, outcome noop",
    9.2
  ],
  [
    "2026-11-26T00:35:01.2099128Z",
    "log",
    1,
    "processClientQueue",
    "Client queue message processed.",
    "Client queue message processed. {\nfunctionName: 'processClientQueue',\ninvocationId: '6944b7fa-a28d-4571-a06b-a11dcf0e2f13',\ndealId: '68722613564',\nhsLastModifiedDate: '2026-11-26T00:30:33.354Z',\nworkflow: 'clientSync',\nsource: 'intakePoller',\nenqueuedAt: '2026-11-26T00:35:00.004Z',\nattempt: '0',\nmessageId: 'a4a57579445ef79122a7dd12807ec5b5e20e06bf224e5734c6a95ab4c411e575',\ndeliveryCount: '1',\nenqueuedTimeUtc: '2026-11-26T00:35:00.569'\n}",
    "6944b7fa-a28d-4571-a06b-a11dcf0e2f13",
    "1ef37c08772f9392d7323b9bb78e73f2",
    "",
    9.2
  ],
  [
    "2026-11-26T00:35:01.2104195Z",
    "host",
    1,
    "processClientQueue",
    "Executed 'Functions.processClientQueue' (Succeeded, Id=6944b7fa-a28d-4571-a06b-a11dcf0e2f13, Duration=614ms)",
    "",
    "6944b7fa-a28d-4571-a06b-a11dcf0e2f13",
    "1ef37c08772f9392d7323b9bb78e73f2",
    "",
    9.2
  ]
]
exit 0
== errors 1h
[
  [
    "2026-11-26T00:12:06.9464187Z",
    "warn/error",
    1,
    "processEmployeeQueue",
    "67385135681",
    "",
    "",
    "",
    "Employee created in Central Reach with the placeholder date of birth.",
    "Employee created in Central Reach with the placeholder date of birth. {\nworkflow: 'employeeSync',\nrecordId: '67385135681',\nemployeeType: 'bt_rbt',\ncrContactId: '5391070',\ninvocationId: '969a94c5-6057-4d28-9d0e-e4605ce2a1e7'\n}",
    "969a94c5-6057-4d28-9d0e-e4605ce2a1e7",
    "8c15f40dfd0e3d7bf3df31fa21b2de26"
  ],
  [
    "2026-11-26T00:25:17.6122602Z",
    "warn/error",
    1,
    "processEmployeeQueue",
    "67391717224",
    "",
    "",
    "",
    "Employee created in Central Reach with the placeholder date of birth.",
    "Employee created in Central Reach with the placeholder date of birth. {\nworkflow: 'employeeSync',\nrecordId: '67391717224',\nemployeeType: 'bt_rbt',\ncrContactId: '5391076',\ninvocationId: '809cbefb-fa4a-4860-9abe-fcb7f626a3b6'\n}",
    "809cbefb-fa4a-4860-9abe-fcb7f626a3b6",
    "b9922c456470eeee87e11ec871afd095"
  ],
  [
    "2026-11-26T00:25:37.813426Z",
    "warn/error",
    2,
    "processEmployeeQueue",
    "67394027576",
    "",
    "",
    "",
    "Employee mapping warnings.",
    "Employee mapping warnings. {\nworkflow: 'employeeSync',\nrecordId: '67394027576',\nemployeeType: 'bcba',\nwarningCodes: '[\"care_coordinator_not_ready\"]',\ninvocationId: 'c5975fc4-c56a-4a65-9798-05455f4e0bdf'\n}",
    "c5975fc4-c56a-4a65-9798-05455f4e0bdf",
    "b7fc336da8d809b3a3f44022f052ac6e"
  ],
  [
    "2026-11-26T00:30:01.3446518Z",
    "warn/error",
    2,
    "processEmployeeQueue",
    "67394027576",
    "",
    "",
    "",
    "Employee mapping warnings.",
    "Employee mapping warnings. {\nworkflow: 'employeeSync',\nrecordId: '67394027576',\nemployeeType: 'bcba',\nwarningCodes: '[\"care_coordinator_not_ready\"]',\ninvocationId: '150da259-a2d0-4aa5-b54b-2accd14e5aec'\n}",
    "150da259-a2d0-4aa5-b54b-2accd14e5aec",
    "09205373eb5136d7ca769ef2def83ccc"
  ],
  [
    "2026-11-26T00:30:13.3843919Z",
    "warn/error",
    1,
    "processClientQueue",
    "68722613564",
    "",
    "",
    "",
    "Change found by the poller or the daily sweep, not delivered by a webhook.",
    "Change found by the poller or the daily sweep, not delivered by a webhook. {\nworkflow: 'clientSync',\nrecordId: '68722613564',\nsource: 'intakePoller',\nchangedFieldNames: '[\"core.AddressLine1\",\"core.AddressLine2\",\"core.City\",\"core.ContactForm\",\"core.DateOfBirth\",\"core.ExternalSystemId\",\"core.FirstName\",\"core.Gender\",\"core.GuardianFirstName\",\"core.GuardianLastName\",\"core.LastName\",\"core.PhoneCell\",\"core.PrimaryEmail\",\"core.StateProvince\",\"core.ZipPostalCode\",\"labels\",\"metadata.126207\",\"metadata.126209\",\"metadata.126210\",\"metadata.126214\",\"metadata.126222\",\"metadata.131151\",\"metadata.131195\",\"metadata.131308\",\"metadata.131313\",\"metadata.131314\",\"metadata.131316\",\"metadata.132303\",\"metadata.132304\",\"metadata.132431\",\"metadata.133826\",\"metadata.134331\",\"metadata.134672\",\"metadata.136052\",\"metadata.137667\",\"metadata.137697\",\"metadata.138090\",\"metadata.138091\",\"metadata.138092\",\"metadata.138093\",\"metadata.138378\",\"metadata.138701\",\"metadata.138702\",\"metadata.138851\",\"metadata.141233\",\"metadata.144600\",\"metadata.144601\",\"metadata.144602\",\"metadata.144793\",\"relationships\"]',\ninvocationId: '299f7d7e-9c51-4bdf-99d6-24f90e8413be'\n}",
    "299f7d7e-9c51-4bdf-99d6-24f90e8413be",
    "b0d441a8959299f4fb2629fda068c8ec"
  ],
  [
    "2026-11-26T00:35:01.5113793Z",
    "warn/error",
    2,
    "processEmployeeQueue",
    "67394027576",
    "",
    "",
    "",
    "Employee mapping warnings.",
    "Employee mapping warnings. {\nworkflow: 'employeeSync',\nrecordId: '67394027576',\nemployeeType: 'bcba',\nwarningCodes: '[\"care_coordinator_not_ready\"]',\ninvocationId: '0fc2e677-77c9-4d83-8ea1-ab4051d467c0'\n}",
    "0fc2e677-77c9-4d83-8ea1-ab4051d467c0",
    "acaddaace31edf26c8966ccf135529c1"
  ]
]
exit 0
```

## Tester notes (continuation, facts only)

- Case 68722613564: no `hubspotWebhook` request and no "HubSpot webhook accepted." line for the record from its Entered write (00:25:54.651Z) to 00:36:31Z. The create ran from the `intakePoller` (00:30:00Z poll, `processClientQueue` invocation 299f7d7e-9c51-4bdf-99d6-24f90e8413be, operation b0d441a8959299f4fb2629fda068c8ec, source intakePoller, outcome success, operation create; log "Change found by the poller or the daily sweep, not delivered by a webhook."). The 00:35 poll run (invocation 6944b7fa-a28d-4571-a06b-a11dcf0e2f13) was noop with crCalls [].
- CentralReach calls made by the tester in the continuation: 31 (check runs at 00:29:36Z = 14 and 00:31:57Z = 17, as their SUMMARY lines report). Total for the step: 47.
