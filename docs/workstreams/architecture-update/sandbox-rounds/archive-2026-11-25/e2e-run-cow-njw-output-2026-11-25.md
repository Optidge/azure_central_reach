# E2E run output: CO-W and NJ-W record sets (2026-11-25)

Raw output of every command, HubSpot sandbox 52311591 only. No push, no Entered, no Azure, no CentralReach.

## `NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --only COW` (dry run)

UTC: 2026-11-25T22:24:02Z

```
(node:3270) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
E2E sets COW (spec 3.2). Contacts first, then the records; Entered blank, no gate box, sandbox_test_field true, no Workday ID.
Expected after E3: every employee create ends waiting WAITING_FOR_WORKDAY_ID (External System ID = the HubSpot record ID).

COW: round 8, Colorado, created by webhook, pattern B; records in order: guardianContact, bcbaContact, bcba, bcba2, bt1Contact, bt1, bt2Contact, bt2, deal.
  Case CR Azure Test R8; BCBA Zeke Swanson Bcba Azure Test Round Eight; BT/RBT 1 Jane Swanson Azure Test Round Eight (BT); BT/RBT 2 Jill Swanson Azure Test Round Eight (RBT, pushed).
  Required fields (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md section 2): all present.

Decoys off: no decoy PATCH is written (opt in with --decoys).
Sandbox 52311591 confirmed. Mode: dry run / read-only.
PASS G0-5 creates workflow 1936103707 (deal): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936137336 (bcba): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936103012 (bt): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
Stopped: POST /crm/v3/objects/2-72890325/search -> HTTP 429: {"status":"error","message":"You have reached your secondly limit.","errorType":"RATE_LIMIT","correlationId":"01a214cf-169c-7218-9020-5f4b6f30cafe","policyName":"SECONDLY","groupName":"publicapi:crm:s

SUMMARY stopped -: PASS 3, FAIL 0, SKIP 0; records []; HubSpot calls 8; CentralReach calls 0; exit 0
exit=1
```

## Retry after HTTP 429: `NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --only COW` (dry run, attempt 2)

UTC: 2026-11-25T22:24:42Z

```
(node:3339) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
E2E sets COW (spec 3.2). Contacts first, then the records; Entered blank, no gate box, sandbox_test_field true, no Workday ID.
Expected after E3: every employee create ends waiting WAITING_FOR_WORKDAY_ID (External System ID = the HubSpot record ID).

COW: round 8, Colorado, created by webhook, pattern B; records in order: guardianContact, bcbaContact, bcba, bcba2, bt1Contact, bt1, bt2Contact, bt2, deal.
  Case CR Azure Test R8; BCBA Zeke Swanson Bcba Azure Test Round Eight; BT/RBT 1 Jane Swanson Azure Test Round Eight (BT); BT/RBT 2 Jill Swanson Azure Test Round Eight (RBT, pushed).
  Required fields (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md section 2): all present.

Decoys off: no decoy PATCH is written (opt in with --decoys).
Sandbox 52311591 confirmed. Mode: dry run / read-only.
PASS G0-5 creates workflow 1936103707 (deal): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936137336 (bcba): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936103012 (bt): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
COW/guardianContact: 8 to set
COW/bcbaContact: 9 to set
COW/bt1Contact: 11 to set
COW/bt2Contact: 11 to set
COW/bcba: 21 to set
COW/bcba2: 4 to set
COW/bt1: 12 to set
COW/bt2: 12 to set
COW/deal: 58 to set; read-only, not sent: total_hours_btrbt_12
PASS pre-flight: every planned write of COW passes the write door (creates; no decoys).

Dry run: nothing was written. Re-run with --write.

SUMMARY e2e-sets plan: PASS 4, FAIL 0, SKIP 0; records []; HubSpot calls 121; CentralReach calls 0; exit 0
exit=0
```

## `NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --only COW --write`

UTC: 2026-11-25T22:25:37Z

```
(node:3458) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
E2E sets COW (spec 3.2). Contacts first, then the records; Entered blank, no gate box, sandbox_test_field true, no Workday ID.
Expected after E3: every employee create ends waiting WAITING_FOR_WORKDAY_ID (External System ID = the HubSpot record ID).

COW: round 8, Colorado, created by webhook, pattern B; records in order: guardianContact, bcbaContact, bcba, bcba2, bt1Contact, bt1, bt2Contact, bt2, deal.
  Case CR Azure Test R8; BCBA Zeke Swanson Bcba Azure Test Round Eight; BT/RBT 1 Jane Swanson Azure Test Round Eight (BT); BT/RBT 2 Jill Swanson Azure Test Round Eight (RBT, pushed).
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
COW/guardianContact: 8 to set
COW/bcbaContact: 9 to set
COW/bt1Contact: 11 to set
COW/bt2Contact: 11 to set
COW/bcba: 21 to set
COW/bcba2: 4 to set
COW/bt1: 12 to set
COW/bt2: 12 to set
COW/deal: 58 to set; read-only, not sent: total_hours_btrbt_12
PASS pre-flight: every planned write of COW passes the write door (creates; no decoys).
LINK COW/guardianContact https://app.hubspot.com/contacts/52311591/record/0-1/265589176348
LINK COW/bcbaContact https://app.hubspot.com/contacts/52311591/record/0-1/265601569614
LINK COW/bcba https://app.hubspot.com/contacts/52311591/record/2-72890322/67383834214
LINK COW/bcba2 https://app.hubspot.com/contacts/52311591/record/2-72890322/67393683742
LINK COW/bt1Contact https://app.hubspot.com/contacts/52311591/record/0-1/265591057268
LINK COW/bt1 https://app.hubspot.com/contacts/52311591/record/2-72890325/67393595728
LINK COW/bt2Contact https://app.hubspot.com/contacts/52311591/record/0-1/265587890103
LINK COW/bt2 https://app.hubspot.com/contacts/52311591/record/2-72890325/67380033708
LINK COW/deal https://app.hubspot.com/contacts/52311591/record/0-3/68724886089
COW: created and saved to round-8.json.

Waiting 60 s for the Contact workflows, the mirror, the payor and coordinator workflows, then reading back...
FAIL B4 COW/bcba hs:67383834214 email is blank or differs: STOP before E3-ENTER-W (gate G0-13, the BCBA email mirror)
FAIL BL6 COW/bcba hs:67383834214 ny_insurance_labels differs from CREDENTIAL_PLAN (G0-12; the options read back are saved)
FAIL BL6 COW/bcba ny_insurance_labels history: no value (the workflow did not set it)
FAIL BL6 COW/bcba hs:67383834214 co_insurance_labels differs from CREDENTIAL_PLAN (G0-12; the options read back are saved)
FAIL BL6 COW/bcba co_insurance_labels history: no value (the workflow did not set it)
FAIL BL6 COW/bcba hs:67383834214 nj_insurance_labels differs from CREDENTIAL_PLAN (G0-12; the options read back are saved)
FAIL BL6 COW/bcba nj_insurance_labels history: no value (the workflow did not set it)
FAIL T2 COW/bt1 hs:67393595728 email is blank or differs: STOP before E3-ENTER-W (the BT/RBT Contact-to-record email workflow; not named in the gate list)
FAIL T2 COW/bt2 hs:67380033708 email is blank or differs: STOP before E3-ENTER-W (the BT/RBT Contact-to-record email workflow; not named in the gate list)
FAIL C10 COW/deal hs:68724886089 coordinator_export_status blank: STOP before this Case's push (stop rule 10)
SKIP B11 COW/bcba hs:67383834214 coordinator_export_status ready (stop rule 10b)
STOP before E3 for COW: BL6 ny_insurance_labels, BL6 co_insurance_labels, BL6 nj_insurance_labels, C10 Case coordinator failed above (stop rules 10 and G0-12). Do not run E3-ENTER-W for this set until --e2e-readback shows them PASS. B11 (BCBA coordinator) is not ready either: the BCBA proves nothing for BCBA-137 this round (stop rule 10b).
NOTE COW/deal referral_other blank after 60 s (Contact-fed, optional)

Links: docs/workstreams/architecture-update/sandbox-rounds/e2e-record-links.md. Entered is blank on every record; E3-ENTER-W enters them.

SUMMARY e2e-sets write: PASS 4, FAIL 10, SKIP 1; records [265589176348, 265601569614, 67383834214, 67393683742, 265591057268, 67393595728, 265587890103, 67380033708, 68724886089]; HubSpot calls 149; CentralReach calls 0; exit 1
exit=1
```

## `NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-readback --only COW` (about 5 min after the create)

UTC: 2026-11-25T22:30:37Z (write started 2026-11-25T22:25:37Z)

```
(node:3661) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
Sandbox 52311591 confirmed. Mode: dry run / read-only.
FAIL B4 COW/bcba hs:67383834214 email is blank or differs: STOP before E3-ENTER-W (gate G0-13, the BCBA email mirror)
FAIL BL6 COW/bcba hs:67383834214 ny_insurance_labels differs from CREDENTIAL_PLAN (G0-12; the options read back are saved)
FAIL BL6 COW/bcba ny_insurance_labels history: no value (the workflow did not set it)
FAIL BL6 COW/bcba hs:67383834214 co_insurance_labels differs from CREDENTIAL_PLAN (G0-12; the options read back are saved)
FAIL BL6 COW/bcba co_insurance_labels history: no value (the workflow did not set it)
FAIL BL6 COW/bcba hs:67383834214 nj_insurance_labels differs from CREDENTIAL_PLAN (G0-12; the options read back are saved)
FAIL BL6 COW/bcba nj_insurance_labels history: no value (the workflow did not set it)
FAIL T2 COW/bt1 hs:67393595728 email is blank or differs: STOP before E3-ENTER-W (the BT/RBT Contact-to-record email workflow; not named in the gate list)
FAIL T2 COW/bt2 hs:67380033708 email is blank or differs: STOP before E3-ENTER-W (the BT/RBT Contact-to-record email workflow; not named in the gate list)
FAIL C10 COW/deal hs:68724886089 coordinator_export_status blank: STOP before this Case's push (stop rule 10)
SKIP B11 COW/bcba hs:67383834214 coordinator_export_status ready (stop rule 10b)
STOP before E3 for COW: BL6 ny_insurance_labels, BL6 co_insurance_labels, BL6 nj_insurance_labels, C10 Case coordinator failed above (stop rules 10 and G0-12). Do not run E3-ENTER-W for this set until --e2e-readback shows them PASS. B11 (BCBA coordinator) is not ready either: the BCBA proves nothing for BCBA-137 this round (stop rule 10b).
NOTE COW/deal referral_other blank after 60 s (Contact-fed, optional)

SUMMARY e2e-readback COW: PASS 0, FAIL 10, SKIP 1; records []; HubSpot calls 5; CentralReach calls 0; exit 1
exit=1
```

## `NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --only NJW` (dry run)

UTC: 2026-11-25T22:30:49Z

```
(node:3681) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
ERROR: failed to copy trust settings of system certificate-25291
E2E sets NJW (spec 3.2). Contacts first, then the records; Entered blank, no gate box, sandbox_test_field true, no Workday ID.
Expected after E3: every employee create ends waiting WAITING_FOR_WORKDAY_ID (External System ID = the HubSpot record ID).

NJW: round 6, New Jersey, created by webhook, pattern C-full; records in order: guardianContact, bcbaContact, bcba, bcba2, bt1Contact, bt1, bt2Contact, bt2, deal.
  Case CR Azure Test R6; BCBA Zeke Swanson Bcba Azure Test Round Six; BT/RBT 1 Jane Swanson Azure Test Round Six (BT); BT/RBT 2 Jill Swanson Azure Test Round Six (RBT, pushed).
  Required fields (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md section 2): all present.
  HOLD G0-12 not read: on the sandbox workflow "BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO)" (--e2e-preflight prints it on the "G0-12 payor" line with the properties it reads; the actions are read on the workflow screen): for every option of CREDENTIAL_PLAN (create) and CREDENTIAL_PLAN_U1 (u1), the BCBA status property and value that make the workflow add it. Put the value in GATE.payorStatusPlan.NJW.create in scripts/sandbox/e2e-plan.mjs as { NYW: { create: { "<status property>": "<value>", ... }, u1: { ... } }, COW: { create, u1 }, NJW: { create, u1 }, NJB: { create } }; nothing else changes. Target lists: {"ny_insurance_labels":[],"co_insurance_labels":[],"nj_insurance_labels":["Cigna","MCD-NJ","Horizon-NJ"]}.

Decoys off: no decoy PATCH is written (opt in with --decoys).
Sandbox 52311591 confirmed. Mode: dry run / read-only.
PASS G0-5 creates workflow 1936103707 (deal): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936137336 (bcba): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936103012 (bt): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
NJW/guardianContact: 8 to set
NJW/bcbaContact: 9 to set
NJW/bt1Contact: 11 to set
NJW/bt2Contact: 10 to set
NJW/bcba: 16 to set
NJW/bcba2: 4 to set
NJW/bt1: 12 to set
NJW/bt2: 12 to set
NJW/deal: 58 to set
PASS pre-flight: every planned write of NJW passes the write door (creates; no decoys).
SKIP HOLD: NJW cannot be written until the gate reads above are filled in the plan module GATE. 

Dry run: nothing was written. Re-run with --write.

SUMMARY e2e-sets plan: PASS 4, FAIL 0, SKIP 1; records []; HubSpot calls 115; CentralReach calls 0; exit 0
exit=0
```

