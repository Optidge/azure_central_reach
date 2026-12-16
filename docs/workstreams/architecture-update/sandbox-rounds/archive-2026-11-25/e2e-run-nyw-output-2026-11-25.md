# E2E run NY-W output (2026-11-25)

Raw output of every command in the NY-W create/enter step. Secrets excluded.

## [2026-11-25T22:12:07Z] NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --only NYW
```
(node:827) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
E2E sets NYW (spec 3.2). Contacts first, then the records; Entered blank, no gate box, sandbox_test_field true, no Workday ID.
Expected after E3: every employee create ends waiting WAITING_FOR_WORKDAY_ID (External System ID = the HubSpot record ID).

NYW: round 10, New York, created by webhook, pattern A; records in order: guardianContact, bcbaContact, bcba, bcba2, bt1Contact, bt1, bt2Contact, bt2, deal.
  Case CR Azure Test R10; BCBA Zeke Swanson Bcba Azure Test Round Ten; BT/RBT 1 Jane Swanson Azure Test Round Ten (BT); BT/RBT 2 Jill Swanson Azure Test Round Ten (RBT, pushed).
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
NYW/bcbaContact: 9 to set
NYW/bt1Contact: 11 to set
NYW/bt2Contact: 11 to set
NYW/bcba: 21 to set
NYW/bcba2: 4 to set
NYW/bt1: 12 to set
NYW/bt2: 12 to set
NYW/deal: 58 to set; read-only, not sent: total_hours_btrbt_12
PASS pre-flight: every planned write of NYW passes the write door (creates; no decoys).

Dry run: nothing was written. Re-run with --write.

SUMMARY e2e-sets plan: PASS 4, FAIL 0, SKIP 0; records []; HubSpot calls 119; CentralReach calls 0; exit 0
exit=0
```

## [2026-11-25T22:13:01Z] Offline plan-key check (tester, read-only import of setPlan('NYW'); flags any key matching workday|ssn|social|creates_only|updates|gate)
```
guardianContact: 8 props; flagged keys: none
bcbaContact: 9 props; flagged keys: none
bt1Contact: 11 props; flagged keys: none
bt2Contact: 11 props; flagged keys: none
bcba: 21 props; flagged keys: none
bcba2: 4 props; flagged keys: none
bt1: 12 props; flagged keys: none
bt2: 12 props; flagged keys: none
deal: 58 props; flagged keys: none
```

## [2026-11-25T22:13:01Z] NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --only NYW --write
```
(node:963) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
E2E sets NYW (spec 3.2). Contacts first, then the records; Entered blank, no gate box, sandbox_test_field true, no Workday ID.
Expected after E3: every employee create ends waiting WAITING_FOR_WORKDAY_ID (External System ID = the HubSpot record ID).

NYW: round 10, New York, created by webhook, pattern A; records in order: guardianContact, bcbaContact, bcba, bcba2, bt1Contact, bt1, bt2Contact, bt2, deal.
  Case CR Azure Test R10; BCBA Zeke Swanson Bcba Azure Test Round Ten; BT/RBT 1 Jane Swanson Azure Test Round Ten (BT); BT/RBT 2 Jill Swanson Azure Test Round Ten (RBT, pushed).
  Required fields (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md section 2): all present.

Decoys off: no decoy PATCH is written (opt in with --decoys).
Sandbox 52311591 confirmed. Mode: WRITE.
PASS G0-5 creates workflow 1936103707 (deal): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936137336 (bcba): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936103012 (bt): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
NYW/guardianContact: 6 to set
NYW/bcbaContact: 9 to set
NYW/bt1Contact: 11 to set
NYW/bt2Contact: 11 to set
NYW/bcba: 21 to set
NYW/bcba2: 4 to set
NYW/bt1: 12 to set
NYW/bt2: 12 to set
NYW/deal: 58 to set; read-only, not sent: total_hours_btrbt_12
PASS pre-flight: every planned write of NYW passes the write door (creates; no decoys).
LINK NYW/guardianContact https://app.hubspot.com/contacts/52311591/record/0-1/265585714178
LINK NYW/bcbaContact https://app.hubspot.com/contacts/52311591/record/0-1/265584880767
LINK NYW/bcba https://app.hubspot.com/contacts/52311591/record/2-72890322/67384319625
LINK NYW/bcba2 https://app.hubspot.com/contacts/52311591/record/2-72890322/67393738802
LINK NYW/bt1Contact https://app.hubspot.com/contacts/52311591/record/0-1/265587830699
LINK NYW/bt1 https://app.hubspot.com/contacts/52311591/record/2-72890325/67383745458
LINK NYW/bt2Contact https://app.hubspot.com/contacts/52311591/record/0-1/265586984104
LINK NYW/bt2 https://app.hubspot.com/contacts/52311591/record/2-72890325/67393689686
LINK NYW/deal https://app.hubspot.com/contacts/52311591/record/0-3/68722016142
NYW: created and saved to round-10.json.

Waiting 60 s for the Contact workflows, the mirror, the payor and coordinator workflows, then reading back...
FAIL B4 NYW/bcba hs:67384319625 email is blank or differs: STOP before E3-ENTER-W (gate G0-13, the BCBA email mirror)
FAIL BL6 NYW/bcba hs:67384319625 ny_insurance_labels differs from CREDENTIAL_PLAN (G0-12; the options read back are saved)
FAIL BL6 NYW/bcba ny_insurance_labels history: no value (the workflow did not set it)
PASS BL6 NYW/bcba hs:67384319625 co_insurance_labels holds the planned options (payor workflow)
FAIL BL6 NYW/bcba hs:67384319625 nj_insurance_labels differs from CREDENTIAL_PLAN (G0-12; the options read back are saved)
FAIL BL6 NYW/bcba nj_insurance_labels history: no value (the workflow did not set it)
FAIL T2 NYW/bt1 hs:67383745458 email is blank or differs: STOP before E3-ENTER-W (the BT/RBT Contact-to-record email workflow; not named in the gate list)
FAIL T2 NYW/bt2 hs:67393689686 email is blank or differs: STOP before E3-ENTER-W (the BT/RBT Contact-to-record email workflow; not named in the gate list)
FAIL C10 NYW/deal hs:68722016142 coordinator_export_status blank: STOP before this Case's push (stop rule 10)
SKIP B11 NYW/bcba hs:67384319625 coordinator_export_status ready (stop rule 10b)
STOP before E3 for NYW: BL6 ny_insurance_labels, BL6 nj_insurance_labels, C10 Case coordinator failed above (stop rules 10 and G0-12). Do not run E3-ENTER-W for this set until --e2e-readback shows them PASS. B11 (BCBA coordinator) is not ready either: the BCBA proves nothing for BCBA-137 this round (stop rule 10b).
NOTE NYW/deal referral_source blank after 60 s (Contact-fed, optional)
NOTE NYW/deal referral_other blank after 60 s (Contact-fed, optional)

Links: docs/workstreams/architecture-update/sandbox-rounds/e2e-record-links.md. Entered is blank on every record; E3-ENTER-W enters them.

SUMMARY e2e-sets write: PASS 5, FAIL 8, SKIP 1; records [265585714178, 265584880767, 67384319625, 67393738802, 265587830699, 67383745458, 265586984104, 67393689686, 68722016142]; HubSpot calls 147; CentralReach calls 0; exit 1
exit=1
```

## [2026-11-25T22:15:07Z] NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-readback --only NYW
(Tester note: run read-only after the FAIL/STOP lines of the --write run, to see whether the blanks were timing. Step 4 not run.)
```
(node:1143) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
Sandbox 52311591 confirmed. Mode: dry run / read-only.
FAIL B4 NYW/bcba hs:67384319625 email is blank or differs: STOP before E3-ENTER-W (gate G0-13, the BCBA email mirror)
FAIL BL6 NYW/bcba hs:67384319625 ny_insurance_labels differs from CREDENTIAL_PLAN (G0-12; the options read back are saved)
FAIL BL6 NYW/bcba ny_insurance_labels history: no value (the workflow did not set it)
PASS BL6 NYW/bcba hs:67384319625 co_insurance_labels holds the planned options (payor workflow)
FAIL BL6 NYW/bcba hs:67384319625 nj_insurance_labels differs from CREDENTIAL_PLAN (G0-12; the options read back are saved)
FAIL BL6 NYW/bcba nj_insurance_labels history: no value (the workflow did not set it)
FAIL T2 NYW/bt1 hs:67383745458 email is blank or differs: STOP before E3-ENTER-W (the BT/RBT Contact-to-record email workflow; not named in the gate list)
FAIL T2 NYW/bt2 hs:67393689686 email is blank or differs: STOP before E3-ENTER-W (the BT/RBT Contact-to-record email workflow; not named in the gate list)
FAIL C10 NYW/deal hs:68722016142 coordinator_export_status blank: STOP before this Case's push (stop rule 10)
SKIP B11 NYW/bcba hs:67384319625 coordinator_export_status ready (stop rule 10b)
STOP before E3 for NYW: BL6 ny_insurance_labels, BL6 nj_insurance_labels, C10 Case coordinator failed above (stop rules 10 and G0-12). Do not run E3-ENTER-W for this set until --e2e-readback shows them PASS. B11 (BCBA coordinator) is not ready either: the BCBA proves nothing for BCBA-137 this round (stop rule 10b).
NOTE NYW/deal referral_source blank after 60 s (Contact-fed, optional)
NOTE NYW/deal referral_other blank after 60 s (Contact-fed, optional)

SUMMARY e2e-readback NYW: PASS 1, FAIL 8, SKIP 1; records []; HubSpot calls 5; CentralReach calls 0; exit 1
exit=1
```

## [2026-11-25T22:20:49Z] NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-readback --only NYW
(Tester note: second read-only readback, about 9 minutes after the creates, to separate workflow delay from workflow not firing. Step 4 not run.)
```
(node:2096) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
Sandbox 52311591 confirmed. Mode: dry run / read-only.
FAIL B4 NYW/bcba hs:67384319625 email is blank or differs: STOP before E3-ENTER-W (gate G0-13, the BCBA email mirror)
FAIL BL6 NYW/bcba hs:67384319625 ny_insurance_labels differs from CREDENTIAL_PLAN (G0-12; the options read back are saved)
FAIL BL6 NYW/bcba ny_insurance_labels history: no value (the workflow did not set it)
PASS BL6 NYW/bcba hs:67384319625 co_insurance_labels holds the planned options (payor workflow)
FAIL BL6 NYW/bcba hs:67384319625 nj_insurance_labels differs from CREDENTIAL_PLAN (G0-12; the options read back are saved)
FAIL BL6 NYW/bcba nj_insurance_labels history: no value (the workflow did not set it)
FAIL T2 NYW/bt1 hs:67383745458 email is blank or differs: STOP before E3-ENTER-W (the BT/RBT Contact-to-record email workflow; not named in the gate list)
FAIL T2 NYW/bt2 hs:67393689686 email is blank or differs: STOP before E3-ENTER-W (the BT/RBT Contact-to-record email workflow; not named in the gate list)
FAIL C10 NYW/deal hs:68722016142 coordinator_export_status blank: STOP before this Case's push (stop rule 10)
SKIP B11 NYW/bcba hs:67384319625 coordinator_export_status ready (stop rule 10b)
STOP before E3 for NYW: BL6 ny_insurance_labels, BL6 nj_insurance_labels, C10 Case coordinator failed above (stop rules 10 and G0-12). Do not run E3-ENTER-W for this set until --e2e-readback shows them PASS. B11 (BCBA coordinator) is not ready either: the BCBA proves nothing for BCBA-137 this round (stop rule 10b).
NOTE NYW/deal referral_source blank after 60 s (Contact-fed, optional)
NOTE NYW/deal referral_other blank after 60 s (Contact-fed, optional)

SUMMARY e2e-readback NYW: PASS 1, FAIL 8, SKIP 1; records []; HubSpot calls 5; CentralReach calls 0; exit 1
exit=1
```

## [2026-11-25T22:20:58Z] Tester stop
Stopped on the FAIL / STOP lines above (same 8 FAILs at about 1, 3 and 9 minutes after the creates). Not run: step 4 (--e2e-push E3-ENTER-W --part 1, dry run or --write) and step 5 (e2e-check.sh E3-NYW). Entered is blank on every record; no CentralReach call was made (CentralReach calls 0 in every SUMMARY).
