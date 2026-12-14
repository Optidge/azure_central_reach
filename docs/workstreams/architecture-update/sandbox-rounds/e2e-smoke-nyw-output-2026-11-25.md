# E2E NY-W smoke raw output 2026-11-25 (no secrets)

Result: STOPPED at Step 1 (G0-12 / G0-15). No HubSpot write, no CentralReach call, no Azure call made.

## Step 1: GATE values filled (scripts/sandbox/e2e-plan.mjs, read values from e2e-preflight-output-2026-11-25.md)

- `GATE.promoteSegments`: deal "1495" (flow 1935391552, preflight line 18), bcba "1496" (unchanged), bt "1497" (flow 1935391616, line 22)
- `GATE.stages`: firstThreeDays "1278121498", serviceReady "1136629068", paused "1341412154", discharged "1315313037" (lines 78-82); bcbaPaused "1275697162", bcbaHired "1363901493", bcbaTerminated "1344955697" (line 87); btTerminated "1299798140" (line 88); cold left null (not found by name, line 80)
- `GATE.payorStatusPlan`: still null (not read; see below)
- `GATE.caseStatusSetByWorkflow`: still null (not read; see below)

## Read-only workflow GET: refused by the app's permission check

Command (scratchpad script, GET only: /account-info/v3/details, /automation/v4/flows/1925724481, /automation/v4/flows/1925724590, the flow list and each enabled Deal flow):

```
cd /Users/zeke/Desktop/projects/client_projects/Optidge/azure_central_reach && SP=/private/tmp/claude-501/-Users-zeke-Desktop-projects-client-projects-Optidge-azure-central-reach/7a4d0cce-16fa-4785-9842-ada12ff560fa/scratchpad && NODE_USE_ENV_PROXY=1 node $SP/read-flows.mjs $SP
```

Output:

```
Permission for this action was denied by the Claude Code auto mode classifier. Reason: [Unauthorized Access].
```

Not worked around (hard rule). No other credentialed command was run.

## Offline checks after the edit

```
node --check scripts/sandbox/e2e-plan.mjs        -> OK
node --test scripts/sandbox/e2e-plan.test.mjs    -> tests 33, pass 32, fail 1
not ok 24 - [Task 5] each null GATE entry is a hard hold that names the read and the one constant to fill
  The input did not match the regular expression /GATE\.stages\.serviceReady/.
  (scripts/sandbox/e2e-plan.test.mjs:512)
```

The test asserts that E5-BACKUP is still held on `GATE.stages.serviceReady`, i.e. that the value is null. Filling the read value makes it fail by design of the test, not by a wrong value. Lines 518-519 of the same test also assert every set is held on G0-12 and G0-15, so they will fail as soon as those are filled. The test needs a fixture-based GATE (or those asserts removed) before "all pass" can hold with real values; that is a test edit outside this run's one allowed code location.

## Resume (after Zeke ran read-flows.mjs himself)

Zeke's output: flows total 831; enabled Deal flows 7 (1925689400, 1925724590, 1925725367, 1931927833, 1933886108,
1935391552, 1936103707); enabled Deal flows whose actions name case_status: 3, all "mention, not in action fields"
(1925689400, 1925724590, 1925725367).

### G0-15 caseStatusSetByWorkflow = false

flow-1925724590.json: one action, CUSTOM_CODE. Source line 554 reads `case_status`; lines 594-601 build `updates`
from `board_stage_detail`, `staffing_status`, `reassessment_underlying_stage` only, then `basicApi.update`. No set of
case_status. 1925689400 and 1925725367 source not inspected (a second GET for them was refused, below).

### G0-12 payorStatusPlan (flow-1925724481.json)

Enrolment (OR): nj_medicaid__status, ny_carelon__status, ny_cigna__status, co_aetna__status, co_carelon__status,
co_medicaid__status, nj_horizon__status, co_cigna__status, enrollment_status__ny_aetna IS_ANY_OF ["Credentialed"];
ny_medicaid__status IS_ANY_OF ["Credentialing"]. One CUSTOM_CODE action: label = "<Payor>-<ST>" option on
<st>_insurance_labels matched by payor token (aliases medicaid=mcd/mcdffs/ffs); credentialed = value or option label
"credentialed" (NY Medicaid internal value "Credentialing", label "Credentialed"); MODE = 'add_only' (never removes).

- NYW.create: ny_medicaid__status Credentialing, ny_cigna__status Credentialed, ny_carelon__status Credentialed,
  nj_medicaid__status Credentialed, nj_horizon__status Credentialed -> MCD FFS-NY, Cigna-NY, Carelon-NY; MCD-NJ, Horizon-NJ
- COW.create: enrollment_status__ny_aetna, co_medicaid__status, co_cigna__status, co_carelon__status,
  nj_medicaid__status = Credentialed -> Aetna-NY; MCD-CO, Cigna-CO, Carelon-CO; MCD-NJ
- NJW / NJB: null. Plan wants NJ "Cigna" (NJW) and "Aetna" (NJB): no NJ Cigna/Aetna status property and no such option.
- u1 (all sets): null. add_only means a status change can never remove a label (NYW u1 drops MCD FFS-NY; COW u1 drops Carelon-CO).
- RISK: the custom code hard-codes OBJECT_TYPE_ID '2-48354212' (production BCBA type; sandbox is 2-72890322) and reads
  process.env.masterAppToken while secretNames is []. In the sandbox it will most likely error, so BL6 (labels) is
  expected to FAIL no matter what statuses are written.

### Offline checks

node --check OK. node --test: 33 tests, 31 pass, 2 fail, both "still null" asserts on filled GATE values:
- not ok 17 [E2E spec 9.5]: expects /HOLD G0-12 not read: .*GATE\.payorStatusPlan\.NYW\.create/
- not ok 24 [Task 5]: expects /GATE\.stages\.serviceReady/ hold

### Second GET refused (1925689400, 1925725367 source)

```
cd /Users/zeke/Desktop/projects/client_projects/Optidge/azure_central_reach && NODE_USE_ENV_PROXY=1 node /private/tmp/claude-501/-Users-zeke-Desktop-projects-client-projects-Optidge-azure-central-reach/7a4d0cce-16fa-4785-9842-ada12ff560fa/scratchpad/read-two-flows.mjs /private/tmp/claude-501/-Users-zeke-Desktop-projects-client-projects-Optidge-azure-central-reach/7a4d0cce-16fa-4785-9842-ada12ff560fa/scratchpad
-> Permission for this action was denied by the Claude Code auto mode classifier. Reason: [Unauthorized Access].
```

## Step 2a: `NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --only NYW` (dry run)

```
E2E sets NYW (spec 3.2). Contacts first, then the records; Entered blank, no gate box, sandbox_test_field true, no Workday ID.
Expected after E3: every employee create ends waiting WAITING_FOR_WORKDAY_ID (External System ID = the HubSpot record ID).

NYW: round 10, New York, created by webhook, pattern A; records in order: guardianContact, bcbaContact, bcba, bcba2, bt1Contact, bt1, bt2Contact, bt2, deal.
  Case CR Azure Test R10; BCBA Zeke Swanson Bcba Azure Test Round Ten; BT/RBT 1 Jane Swanson Azure Test Round Ten (BT); BT/RBT 2 Jill Swanson Azure Test Round Ten (RBT, pushed).
  Required fields (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md section 2): all present.

Decoys off: no decoy PATCH is written (opt in with --decoys).
Sandbox 52311591 confirmed. Mode: dry run / read-only.
FAIL G0-5 creates workflow 1936103707 (deal): isEnabled true; accepts records created on or after (date filter not readable: read it on the screen); today 2026-11-25 (America/New_York)
FAIL G0-5 creates workflow 1936137336 (bcba): isEnabled true; accepts records created on or after (date filter not readable: read it on the screen); today 2026-11-25 (America/New_York)
FAIL G0-5 creates workflow 1936103012 (bt): isEnabled true; accepts records created on or after (date filter not readable: read it on the screen); today 2026-11-25 (America/New_York)
FAIL STOP (G0-5): a creates workflow would not enrol records created today. Nothing is written.

SUMMARY e2e-sets -: PASS 0, FAIL 4, SKIP 0; records []; HubSpot calls 4; CentralReach calls 0; exit 1
```

STOPPED here. No --write run. No records, no CentralReach call, no Azure call.
