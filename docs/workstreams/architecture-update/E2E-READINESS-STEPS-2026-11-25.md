> **Revision 2 of `E2E-RUN-SHEET-2026-11-25.md` (2026-11-25) supersedes parts of this file:** step 1 (no workflow is switched off: the promote workflows stay ON), the ON / OFF timing in step 2 (the creates workflows stay ON; only their date filter is set, run sheet G0-5), step 9 (fresh records only, no `--refresh`) and step 10 (the poller goes on at run sheet E5). Steps 3 to 8 and 11 stand where the run sheet does not say otherwise.

# E2E readiness steps (2026-11-25): everything before the full sandbox end-to-end test

Written 2026-11-25 by a set-up worker for the Stage 8 testing chat, offline. No HubSpot, CentralReach or Azure call was made, no git write was made, nothing under `src/` was touched, and `.env` / `local.settings.json` were not opened. Every command below is for Zeke (or the testing chat where marked) to run; nothing here has been run.

Sources read: `sandbox-rounds/retest-run-sheet-2026-11-24.md` (prerequisites P-1 to P-21, S0, S0-D, S1, S3, path rules), `test-side-update-after-build-3-2026-11-25.md`, `build-chat-3-handover-2026-11-25.md` (sections 4 and 5), `SANDBOX-TESTING-HANDOFF.md` (top block), `creates-workflow-script-note-2026-11-25.md`, `r6-label-test-run-note-2026-11-25.md`, `guide-extract-2026-11-24.md` (W1 to W6), `FEEDBACK-REVIEW-COORDINATOR-FORMATS-2026-11-23.md`, `sandbox-rounds/round-1-log.md`, `open-items-tracker/open-items.json`, `README.md`, `scripts/sandbox/*.mjs`, `scripts/check-triggers.mjs` (run offline), `git status --short`, `git log --oneline -8`.

## How to read this

- **Who:** "Zeke by hand" = a click on a screen. "Zeke runs script" = a command in Zeke's terminal, from the repo root, output pasted to the testing chat (the standing rule: any script that loads credentials is Zeke's to run). "Testing chat" = offline work or reads it may do itself.
- **Order matters.** Steps 1 to 5 write no sandbox record and can be done today. Step 6 (deploy) is the line: **no sandbox record write before the new build is deployed and proven** (run sheet line 13), because the webhooks are live and would push through the old code `655b385`.
- Sandbox portal is always **52311591**. HubSpot production 50317927 is never written.
- Record links: Case `https://app.hubspot.com/contacts/52311591/record/0-3/<id>`, BCBA `https://app.hubspot.com/contacts/52311591/record/2-72890322/<id>`, BT/RBT `https://app.hubspot.com/contacts/52311591/record/2-72890325/<id>`.

## Workflow IDs: what the repo has and what it does not

| Workflow (sandbox 52311591) | ID in repo | Source |
|---|---|---|
| Case refresh, "CR - Case Ongoing Refresh" (Case webhook workflow) | **1931927833** | `BUILD-PLAN.md` O-70, `OPEN-ITEMS.md:86` |
| BCBA refresh (BCBA webhook workflow, the W3 analogue) | **not in repo** | — |
| BT/RBT refresh (W2 analogue) | **not in repo** | — |
| Case, BCBA, BT/RBT entry workflows (W4 to W6 analogues) | **not in repo** | — |
| BCBA Care Coordinator workflow | **1932723082** | `round-1-log.md:530`, run sheet P-21 |
| Case Care Coordinator workflow | **1933886108** | `round-1-log.md:530` |
| Promote after create: Case / BCBA / BT/RBT | **1935391552 / 1935383679 / 1935391616** | `PROMOTE-WORKFLOW-PROMPT-2026-11-24.md:183-185` |
| Creates after cutover (3) | not created yet (step 2 creates them) | `create-creates-workflow.mjs` |

The W1 to W6 register in the guide extract (`guide-extract-2026-11-24.md:1018-1026`) belongs to the **old** sandbox 50850427; its IDs and names do not apply to 52311591.

**Search Zeke does for the missing IDs** (Zeke by hand, read-only, 3 minutes): open `https://app.hubspot.com/workflows/52311591`, type `Ongoing Refresh` in the search box, then `CR sync`, then `CR -`. Use the "Object" filter (Deal / BCBA / BT/RBT) to tell them apart. The ID is the number after `/flow/` in the URL when a workflow is opened. Paste the names and IDs to the testing chat so the run sheet can name them.

---

## Step 1. Promote workflows: read the trigger event, then turn them OFF

- **Who:** Zeke by hand (HubSpot sandbox). A workflow switch is "Zeke at step"; turning one OFF writes no record.
- **When:** today, before any sandbox record write (that is, before S1).
- **Why:** the run sheet expects them **OFF** from S0 to S3c-0b (P-5b). On 2026-11-25 Zeke turned them ON, event-based, on purpose. The preflight could not name the event (the API shows `EVENT_BASED` with no detail; tracker PROMOTE-ON).

**Clicks (once per workflow):**
1. Open each URL:
   - Case: `https://app.hubspot.com/workflows/52311591/platform/flow/1935391552/edit`
   - BCBA: `https://app.hubspot.com/workflows/52311591/platform/flow/1935383679/edit`
   - BT/RBT: `https://app.hubspot.com/workflows/52311591/platform/flow/1935391616/edit`
2. Click the trigger card at the top ("Enroll records when ..."). Note: the event name (for example "Property value changed"), the property it watches, the value condition, and every filter under it. Open the "Re-enrollment" tab and note whether it is on.
3. Close the panel **without saving** (no change).
4. Turn the workflow **OFF** (the On/Off toggle at the top right). Confirm it shows OFF.

**Done looks like:** for each of the three, one line pasted to the testing chat: `<object>: event <name> on <property> <condition>; filters <...>; re-enrolment <on/off>; now OFF`.

**Rows that need them OFF** (P-5b, `retest-run-sheet-2026-11-24.md` S0 to S3c-0b and S3e):
- S1 to S3c-0b item 3: the S1 refresh and new rounds, S1u, S2, **S3a** (webhook creates: R2-1 to R2-26, R3b-1 to R3b-3, R1c-1 to R1c-3, G-1, G-1c, X07a-7), **S3a-2** (skip legs G-2, G-9 and the BR4-CU legs CASE-184, BCBA-011, BT-034, TRG-076, TRG-145, LBL-085: they need "linked, creates ticked, updates blank"), **S3b** (G-3, G-4, G-5, G-8, X02-3), S3c-0 and the S3c-0b hand tick (G-2 tick leg, R2-23b/d/f).
- **ON only from S3c-0b item 4 to S3e** (S3c poller creates and S3d first updates; BR4-P measures the tick delay).
- **OFF again from S3e to S13** (S4 onwards; S13 "promote workflows stay OFF").

**Unblocks:** S3a, S3a-2, S3b; the BR4-P reading (the event must be "the CR ID becomes known" or an equivalent integration-only write; if the event is something else, tell the testing chat before S3c).

---

## Step 2. Create the three creates workflows (OFF)

- **Who:** Zeke runs script.
- **When:** any time before S3c; it writes no record (created OFF). The preflight passed on 2026-11-25 with `--cutover-date 2026-11-26` (28 HubSpot calls).
- **Date to give:** `--cutover-date` is the **first day whose new records are enrolled** (Zeke: "Keep cutover day itself as counting"). Give the **deploy day**, which must be on or before the day S1 runs (S1 makes rounds 3, 5, 6, 7, 10). If the deploy slips past the date given, the date still works; if the date given is **after** the S1 day, nothing is enrolled and TRG-084 fails silently. The date can be changed later on the HubSpot screen (the "Create date is after" filter).

```bash
# a. Dry run (offline): check the "Cutover: created after <day before> 23:59:59.999 America/New_York" line.
node scripts/sandbox/create-creates-workflow.mjs --cutover-date <deploy day YYYY-MM-DD>

# b. Create, OFF, then read back. Runs every preflight check first and stops on any failure.
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-creates-workflow.mjs --cutover-date <deploy day YYYY-MM-DD> --write
```

**Done looks like:** three read-back blocks, each with an id, the name `CR creates after cutover - Case` / `- BCBA` / `- BT/RBT`, `isEnabled false`, the three filters, the one set-property action and an edit URL; exit code 0. Paste the output.

**When to turn them ON:** never before the deploy (S0-D) and SU-1. Turn them **ON at run sheet S3c-0b item 4**, together with the three promote workflows, choosing **not** to enrol existing records; note the time. Turn them **OFF at S3e** with the promote workflows. (`creates-workflow-script-note-2026-11-25.md` section 5.)

**Two open points for the testing chat before S3c** (from the script note, section 8, not yet in the run sheet):
1. Bring back "untick `centralreach_creates_only` on the R3 Case, R3 BCBA and R3 BT/RBT 1 before S3c", so the workflow has something to tick (otherwise TRG-084 cannot be read from property history).
2. A widened census before switching ON: list unflagged sandbox records created on or after the date with Entered = Yes and no CR ID (the workflow would tick them too).

**Unblocks:** TRG-084 (today BLOCKED, open decision 2), S3c.

---

## Step 3. Offline checks before the commit

- **Who:** testing chat (offline) or Zeke.
- **When:** right before step 4.

```bash
npm test                       # expect: 1483 pass, 0 fail (build chat 3 hand-over)
npm run check:requirements     # expect: exit 0
node --check scripts/sandbox/create-test-records.mjs && node --check scripts/sandbox/check-cr-record.mjs && node --check scripts/sandbox/create-creates-workflow.mjs && node --check scripts/sandbox/test-cr-label-read-lag.mjs
```

**Done looks like:** all pass. **Unblocks:** step 4.

---

## Step 4. The commit (two commits, named paths, never `-A`)

- **Who:** Zeke's word, then Zeke (or the chat he names) runs these. This worker ran only `git status --short` and `git log --oneline -8`.
- **Branch:** `architecture-update` (HEAD `fcb300e`, equal to origin).

### 4a. Decide first: files to hold back or clean

| File | Why | Recommendation |
|---|---|---|
| `docs/workstreams/architecture-update/open-items-tracker/db-backup-2026-11-25.json` | Scratch backup of the tracker database (a copy of `open-items.json` before a change, plus page status) | **Do not commit.** Left out of the commands below |
| `docs/workstreams/architecture-update/open-items-tracker/.claude/` | Empty tool folder | Do not add (git skips empty folders anyway) |
| `BUILD-PACKAGE-DRAFT-2026-11-23.md`, `GUIDE-INSERT-DRAFT-PRODUCTION-GATING-2026-11-23.md`, `QUESTIONS-FOR-ZEKE-2026-11-25.md` (line 69), `open-items-tracker/apply_reviews.py` (line 343), `open-items-tracker/open-items.json` (line 1465) | Each newly adds Zeke's real work email address (the dead-letter receiver answer, question 21). No earlier commit holds it. | **Zeke decides.** Either replace the address with "Zeke's Optidge address" in those lines before the commit (matches his "no address in the repo" rule for the coordinator email), or accept it. These five paths are in a separate `git add` line (4c) so they can be held back |
| `sandbox-rounds/retest-run-sheet-2026-11-24.md`, `SANDBOX-TEST-PLAN.md`, `sandbox-test-matrix.md`, `SANDBOX-TESTING-HANDOFF.md`, `scripts/sandbox/check-cr-record.mjs` | Hold plus-addressed test aliases | Fine: the same aliases are already in `fcb300e` |
| `src/tests/smoke/*` | Fake `example.com` addresses in fixtures | Fine |

No file held a token, key, connection string or settings value (pattern scan of all 80 changed or new files).

### 4b. Commit 1: build (build chat 3, hand-over section 5)

```bash
git add -- \
  README.md \
  docs/workstreams/architecture-update/BUILD-PLAN.md \
  docs/workstreams/architecture-update/build-chat-3-handover-2026-11-25.md \
  src/constants/centralReach.mjs \
  src/lib/centralReachClient.mjs \
  src/lib/mappedState.mjs \
  src/lib/queueRetry.mjs \
  src/lib/retry.mjs \
  src/mappings/client/buildClientMetadata.mjs \
  src/mappings/client/clientProperties.mjs \
  src/mappings/employees/buildEmployeePayload.mjs \
  src/mappings/employees/employeeProperties.mjs \
  src/mappings/shared/careCoordinator.mjs \
  src/workflows/clientSyncWorkflow.mjs \
  src/workflows/employeeSyncWorkflow.mjs \
  src/tests/smoke/br16UnmappedFieldsKept.test.mjs \
  src/tests/smoke/br21NoValuesInLogs.test.mjs \
  src/tests/smoke/careCoordinatorMapping.test.mjs \
  src/tests/smoke/checkRequirements.test.mjs \
  src/tests/smoke/clientMetadataMapping.test.mjs \
  src/tests/smoke/employeePayloadMapping.test.mjs \
  src/tests/smoke/item20SweepRetryCap.test.mjs \
  src/tests/smoke/laneDCaseReads.test.mjs \
  src/tests/smoke/laneDRunSummary.test.mjs \
  src/tests/smoke/laneLClientCreatePath.test.mjs \
  src/tests/smoke/laneLLabelSender.test.mjs \
  src/tests/smoke/r6FreshLabelRead.test.mjs \
  src/tests/smoke/stage2Fakes.mjs \
  src/tests/smoke/stage4CaseMappings.test.mjs \
  src/tests/smoke/stage4and5PropertyLists.test.mjs \
  src/tests/smoke/stage5EmployeeMappings.test.mjs \
  src/tests/smoke/stage8BcbaCareCoordinator.test.mjs \
  src/tests/smoke/stageP1PropertyLists.test.mjs \
  src/tests/smoke/stageP3SendableLabels.test.mjs \
  src/tests/smoke/stageP5Contracts.test.mjs
git diff --cached --name-only | wc -l     # expect 35
git commit -F - <<'EOF'
Stage 8 build 3: sweep retry cap (item 20), client restore before any write (SG-1, SG-2), Care Coordinator on Case and BCBA, BCBA credential labels (BL6), fresh label read (R-6), README app name.

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>
EOF
```

Note: decisions 70 and up are owed in `BUILD-PLAN.md` "with the commit" (tracker DECISIONS-70). They are not written yet. Either the build chat writes them before this commit, or Zeke accepts them in a later commit; it does not change the deployed code.

### 4c. Commit 2: testing side

```bash
git add -- \
  docs/workstreams/architecture-update/E2E-READINESS-STEPS-2026-11-25.md \
  docs/workstreams/architecture-update/SANDBOX-TEST-PLAN.md \
  docs/workstreams/architecture-update/SANDBOX-TESTING-HANDOFF.md \
  docs/workstreams/architecture-update/sandbox-coverage-ledger-2026-11-24.md \
  docs/workstreams/architecture-update/sandbox-rounds/retest-run-sheet-2026-11-24.md \
  docs/workstreams/architecture-update/sandbox-test-matrix.md \
  docs/workstreams/architecture-update/BATCH-5-COVERAGE-CONDITIONS-2026-11-25.md \
  docs/workstreams/architecture-update/GUIDE-UPDATE-PREVIEW-2026-11-25.md \
  docs/workstreams/architecture-update/GUIDE-UPDATE-WRITE-LOG-2026-11-25.md \
  docs/workstreams/architecture-update/NEW-CHAT-PROMPT-TESTING-2026-11-25.md \
  docs/workstreams/architecture-update/apply-recheck-2-log-2026-11-24.md \
  docs/workstreams/architecture-update/apply-recheck-3-log-2026-11-25.md \
  docs/workstreams/architecture-update/batch3-verification-2026-11-25.md \
  docs/workstreams/architecture-update/batch4-verification-2026-11-25.md \
  docs/workstreams/architecture-update/cr-care-coordinator-field-2026-11-25.md \
  docs/workstreams/architecture-update/cr-live-checks-remaining-2026-11-24.md \
  docs/workstreams/architecture-update/creates-workflow-script-note-2026-11-25.md \
  docs/workstreams/architecture-update/creates-workflow-script-review-2026-11-25.md \
  docs/workstreams/architecture-update/label-group-and-1pm-verification-2026-11-25.md \
  docs/workstreams/architecture-update/r6-label-read-lag-options-2026-11-25.md \
  docs/workstreams/architecture-update/r6-label-test-run-note-2026-11-25.md \
  docs/workstreams/architecture-update/r6-label-test-script-review-2026-11-25.md \
  docs/workstreams/architecture-update/referral-other-sandbox-sync-2026-11-25.md \
  docs/workstreams/architecture-update/sandbox-coverage-recheck-2-2026-11-24.md \
  docs/workstreams/architecture-update/sandbox-coverage-recheck-3-2026-11-24.md \
  docs/workstreams/architecture-update/test-side-update-after-build-3-2026-11-25.md \
  docs/workstreams/architecture-update/open-items-tracker/BUILD-NOTES.md \
  docs/workstreams/architecture-update/open-items-tracker/apply-reviews-log-2026-11-25.md \
  docs/workstreams/architecture-update/open-items-tracker/build_items.py \
  docs/workstreams/architecture-update/open-items-tracker/index.html \
  docs/workstreams/architecture-update/open-items-tracker/review-1-commit-deploy-after-phase2.md \
  docs/workstreams/architecture-update/open-items-tracker/review-2-sandbox-retest.md \
  docs/workstreams/architecture-update/open-items-tracker/review-3-cutover-a.md \
  docs/workstreams/architecture-update/open-items-tracker/review-4-cutover-b.md \
  scripts/sandbox/check-cr-record.mjs \
  scripts/sandbox/create-test-records.mjs \
  scripts/sandbox/check-cr-remaining-sendback.mjs \
  scripts/sandbox/create-creates-workflow.mjs \
  scripts/sandbox/find-cr-new-metadata-fields.mjs \
  scripts/sandbox/test-cr-label-read-lag.mjs

# Only after Zeke's 4a decision on the address (cleaned or accepted):
git add -- \
  docs/workstreams/architecture-update/BUILD-PACKAGE-DRAFT-2026-11-23.md \
  docs/workstreams/architecture-update/GUIDE-INSERT-DRAFT-PRODUCTION-GATING-2026-11-23.md \
  docs/workstreams/architecture-update/QUESTIONS-FOR-ZEKE-2026-11-25.md \
  docs/workstreams/architecture-update/open-items-tracker/apply_reviews.py \
  docs/workstreams/architecture-update/open-items-tracker/open-items.json

git status --short      # expect left over: only ?? open-items-tracker/db-backup-2026-11-25.json (and any held file)
git commit -F - <<'EOF'
Stage 8 testing: test side after build 3, creates-workflow and label-lag scripts, tracker reviews, guide write log and E2E readiness steps.

Co-Authored-By: Claude Fable 5.2 <noreply@anthropic.com>
EOF
```

### 4d. Push

```bash
git push origin architecture-update
git status -sb           # expect: ## architecture-update...origin/architecture-update (no "ahead")
git rev-parse HEAD       # this is the commit S0-D deploys
```

**Done looks like:** two new commits, pushed, working tree clean except the held files. **Unblocks:** P-1b, P-15, open decision 14 (tested build = cutover build), step 6.

---

## Step 5. CentralReach screen checks and hand adds (S0, P-9, P-6)

- **Who:** Zeke by hand (CentralReach screen, test records; covered by the 11/24 test-record approval).
- **When:** before the S0 baselines; independent of the deploy.
1. **P-9 / SU-10:** client 5384589 and employees 5384531, 5384530, 5385360, 5385357 are **Active**. An inactive one: stop and tell the testing chat.
2. **P-6:** on client 5384589 hand-add labels School 1052688, Pending 97151 Services 1156742, Aetna NY 1082497; Chosen Name `AzT Chosen`, Middle Initial `Z`. On employees 5384530 and 5384531: Job Title `Azure Test Job Title`, Chosen Name `AzT Chosen`. Keep every entry until S13.

**Done looks like:** one line "5 active; P-6 entries added". **Unblocks:** S0 UW baselines, S1 (R1F-5), SU-10.

Then the run sheet's own **S0** read-only checks (census, Workday collisions, UW baselines with the SSN shape line) run as written in `retest-run-sheet-2026-11-24.md` S0 items 1 to 6.

---

## Step 6. Deploy (S0-D) and the checks after it

- **Who:** Zeke runs every command (Azure writes are his; `az` and `func` from his own terminal).
- **When:** after step 4 is pushed. Resource group `centralreachintegration`, Function App `centralreachserverless` (not the old README name).

### 6a. Before: poller off, app stopped

```bash
az functionapp config appsettings list --name centralreachserverless -g centralreachintegration \
  --query "[?name=='AzureWebJobs.intakePoller.Disabled'].value" -o tsv
# expect: true. Only if it is not true:
az functionapp config appsettings set --name centralreachserverless -g centralreachintegration \
  --settings "AzureWebJobs.intakePoller.Disabled=true" -o none

az functionapp stop --name centralreachserverless -g centralreachintegration
az functionapp show --name centralreachserverless -g centralreachintegration --query "properties.state || state" -o tsv
# expect: Stopped
```

### 6b. Package from the pushed commit and publish (`README.md:57`, run sheet S0-D, the 2026-11-23 method)

```bash
COMMIT=$(git rev-parse HEAD); echo "$COMMIT"
DEPLOY_DIR=$(mktemp -d); NPM_CACHE=$(mktemp -d)
git archive "$COMMIT" | tar -x -C "$DEPLOY_DIR"
cd "$DEPLOY_DIR"
test ! -e local.settings.json && test ! -e .env && echo "OK: no local settings in the package"
npm ci --omit=dev --cache "$NPM_CACHE"
func azure functionapp publish centralreachserverless --javascript
cd -
```

The publish health check can fail while the app is Stopped; that is expected (2026-11-23 deploy).

### 6c. Email receiver for the dead-letter alert (S0-D; P-11 / question 21)

```bash
az monitor action-group list --query "[?name=='uca-sync-deadletter-owners'].resourceGroup" -o tsv
az monitor action-group update --name uca-sync-deadletter-owners -g <resource group from the line above> \
  --add-action email deadletter-receiver <the receiver address Zeke chose for question 21>
```

(Zeke types the address in his terminal; it is not written in this file.)

### 6d. Start, then the checks

```bash
az functionapp start --name centralreachserverless -g centralreachintegration
az functionapp show --name centralreachserverless -g centralreachintegration --query "properties.state || state" -o tsv
# expect: Running

# Functions listed (expect 7: hubspotWebhook, intakePoller, processClientQueue, processEmployeeQueue
# and the three test functions; the three test functions disabled, as on 2026-11-23)
az functionapp function list --name centralreachserverless -g centralreachintegration \
  --query "[].{name:name,disabled:isDisabled}" -o table

# Poller still disabled, plus the non-secret settings the run depends on (values of named settings only)
az functionapp config appsettings list --name centralreachserverless -g centralreachintegration \
  --query "[?name=='AzureWebJobs.intakePoller.Disabled' || name=='ALLOW_EMPLOYEE_CREATE' || name=='PUT_ONLY_MODE' || name=='HUBSPOT_PORTAL_ID' || name=='SYNC_RECORD_GATE_PROPERTY' || name=='SYNC_CREATE_GATE_PROPERTY' || name=='SYNC_UPDATE_GATE_PROPERTY' || name=='INTAKE_POLLER_SCHEDULE'].{name:name,value:value}" -o table
# expect: Disabled true; ALLOW_EMPLOYEE_CREATE true; PUT_ONLY_MODE false; HUBSPOT_PORTAL_ID 52311591;
#         SYNC_RECORD_GATE_PROPERTY sandbox_test_field; the two path gate settings absent (set only at S3-0).
```

### 6e. SU-1: the deployed files equal the commit

```bash
SU1=$(mktemp -d)
for f in src/lib/mappedState.mjs src/lib/centralReachClient.mjs src/workflows/employeeSyncWorkflow.mjs \
         src/workflows/clientSyncWorkflow.mjs src/lib/retry.mjs src/lib/queueRetry.mjs \
         src/mappings/shared/careCoordinator.mjs src/mappings/employees/buildEmployeePayload.mjs \
         src/mappings/client/buildClientMetadata.mjs; do
  if az rest --method get --url "https://centralreachserverless.scm.azurewebsites.net/api/vfs/site/wwwroot/$f" \
       --output-file "$SU1/remote.mjs" >/dev/null; then
    remote=$(shasum -a 256 < "$SU1/remote.mjs" | cut -d' ' -f1)
    commit=$(git show "$COMMIT:$f" | shasum -a 256 | cut -d' ' -f1)
    [ "$remote" = "$commit" ] && echo "EQUAL     $f" || echo "DIFFERENT $f"
    [ "$f" = "src/lib/mappedState.mjs" ] && grep -c 'MAPPING_VERSION = "stage7-2026-11-23"' "$SU1/remote.mjs"
  else
    echo "READ FAILED $f"
  fi
done
```

**Done looks like:** app Running; 7 functions; poller `true`; every file `EQUAL`; the MAPPING_VERSION count `1`. Paste it all.
- `DIFFERENT`: stop, do not start S1.
- `READ FAILED` on every file: the SCM endpoint may not serve the Flex plan, or `az rest` sent no token to it. Run sheet rule: stop and ask (no assumption). One thing to try first, read-only: add `--resource https://management.azure.com/` to the `az rest` line.

**Unblocks:** SU-1, then everything from S1 (the "no sandbox record write" rule lifts here).

---

## Step 7. HubSpot sandbox set-up at S1 item 0 (P-3, P-7, P-18, P-19, P-20, P-21, PT-50)

- **Who:** Zeke by hand (HubSpot sandbox; workflow edits are "Zeke at step").
- **When:** after step 6 (run sheet S1 item 0). The run sheet does these with the Case, BCBA and BT/RBT **refresh** workflows OFF while editing (re-check O3), then back ON.
- **Method:** by hand. A script is not safer here: changing a workflow's triggers through the v4 API means a full PUT of the workflow, which can drop settings the screen keeps; the screen edit is one property at a time and visible.

**Common clicks for each trigger edit:** open the workflow, click the trigger card, "Add trigger" / "+ Add event" → "Property value changed" → choose the object's property → keep the same pattern as the existing triggers (the existing ones use two groups per property, new value **known** OR **unknown**; `guide-extract-2026-11-24.md` [SENR]) → in the "Re-enrollment" tab, turn re-enrolment ON for the new triggers, as for the existing ones (decision 51) → Save / Review and publish. If HubSpot asks whether to enrol records that already meet the criteria: **No**.

| # | Workflow | Add these triggers (internal names) | Done looks like | Unblocks |
|---|---|---|---|---|
| 7.1 (P-18) | **BCBA refresh** (ID not in repo; search "Ongoing Refresh", object BCBA) | `co_insurance_labels`, `nj_insurance_labels` (the guide notes `co_insurance_labels` missing from W3), `care_coordinator_first_name`, `care_coordinator_last_name`, `care_coordinator_email`, `coordinator_export_status` | Zeke's screenshot or word per property; re-enrolment on | S4 BL6-U1, BL6-U2, B11-4; webhook cells of LBL-030 to LBL-033, TRG-245, TRG-243 |
| 7.2 (P-19, inside P-3) | **Case refresh** "CR - Case Ongoing Refresh" `https://app.hubspot.com/workflows/52311591/platform/flow/1931927833/edit` | `care_coordinator_email`; and the rest of P-3's list: `service__stateregion_2`, `coordinator_export_status`, `care_coordinator_first_name`, `care_coordinator_last_name`, `guardian_first_name`, `guardian_last_name`, `email`, `phone`, `location`, `referral_source`. O-70 also found `bt_rbt_2_work_schedule`, `referral_other`, `enter_in_central_reach` missing and the retired `client_service_hours_total`, `full_home_address` still present (BUILD-PLAN O-70 says "Done and read back"; confirm on the screen) | Every property listed on the trigger card | S1 C10, U-49 (CASE-070), SU-6, S4 |
| 7.3 (P-3) | Deal property `referral_other` | Settings > Properties > Deal > "Referral - Other": if the field type is not "Property sync" from the Contact's "Referral - Other", follow `referral-other-sandbox-sync-2026-11-25.md` steps 1 to 4 (by hand only; the API cannot do it) | Field type shows "Property sync" | S1, S4 referral rows |
| 7.4 (P-7) | "BT - Active Cases Sync" | Fix its enrolment, or use the hand-set fallback (decided as recommended; BT-151 then not proven live) | Zeke's word which | S3a T7 / R2-15 |
| 7.5 (P-20) | BCBA property `nj_insurance_labels` | Confirm the options `Aetna` and `Cigna` exist (Zeke added them 2026-11-25, not re-read): Settings > Properties > BCBA > NJ insurance labels > options | Both options listed | S1 rounds 3 and 6 (BL6 NJ); else the script prints FALLBACK |
| 7.6 (P-21) | **BCBA Care Coordinator** `https://app.hubspot.com/workflows/52311591/platform/flow/1932723082/edit` | Read only: it is ON; trigger `hubspot_owner_id` changed (known or unknown); re-enrolment ON (Zeke 2026-11-24: "turned on and functioning", not re-read). Also open the Case one `.../flow/1933886108/edit` and check the same | Both ON, re-enrolment on | S1 B11-1 (stop rule 10b), B11-3, B11-4; C10 |
| 7.7 (PT-50) | R4 BCBA `https://app.hubspot.com/contacts/52311591/record/2-72890322/67208227438` | `bcba_in_cr_checklist` was ticked on 11/23 (tracker PT-50); if still ticked, the S1 R4 refresh ends `error` CHECKLIST_STILL_TEMPORARY. **Testing chat decides** before S1 whether to untick it here (then S4 WD-1 "R4 BCBA checklist untick" needs a new tick first) or to accept the S1 error on R4 | Testing chat's ruling recorded | S1 R4 refresh, S4 WD-1 |

Then the refresh workflows back ON, and `record-timeline.kql` for R1 / R2 / R4 shows no run since the deploy (run sheet S1 item 0).

**Optional cross-check (testing chat, offline):** `npm run check:triggers` prints every property the code maps per object (Case 71, BCBA 30, BT/RBT 22). Each refresh workflow should trigger on its object's list (decision 51: Zeke owns the lists; the script compares nothing).

---

## Step 8. Second sandbox user for the owner-change test (B11-2)

- **Who:** Zeke by hand, read-only (or the testing chat through the HubSpot connector, read-only, sandbox confirmed first).
- **When:** any time; B11-2 is today "not run" in the matrix, so this only decides whether a row can be added.

**What B11-2 needs** (`batch3-verification-2026-11-25.md` line 183): change a test BCBA's owner to **another owner who has an active Team Member record** → the coordinator workflow sets `ready` with the new names and email → the BCBA webhook (step 7.1) → CentralReach Employee field 140495 holds the new three-line value (TRG-243).

**Read-only check:**
1. Owner ID of the second sandbox user: `https://app.hubspot.com/settings/52311591/users` → open the user. Or open any test BCBA, click the Owner field, pick nothing, and read the name in the list; the owner ID shows in the URL of a list filtered by that owner. Note the **owner ID** (the number HubSpot stores in `hubspot_owner_id`).
2. Team Member record: open the Team Members object (`p52311591_team_members`, type `2-72890324`) list in the sandbox (CRM menu, custom objects). Filter "HubSpot user" = the second sandbox user. Expect exactly one record with `active` = Yes and `first_name`, `last_name`, `email` filled. Today the sandbox holds one Team Member record (67210242697, for owner 161391908, test-safe values).

**Done looks like:** one line: "second sandbox user owner ID `<id>`; Team Member record: yes / no; active; three fields filled".

**Watch out (conflict to settle before adding B11-2):** the run sheet uses owner **167266469** as the owner **with no Team Member record**, for U-49 (Case) and B11-4 (BCBA) (`missing_match`). If the second sandbox user **is** owner 167266469, giving them a Team Member record turns U-49 and B11-4 into `ready` and breaks both rows. In that case either run B11-2 only after S4 (create the Team Member record after U-49 and B11-4 are read), or use a third owner. If a Team Member record must be created, use test-safe values (like the existing one: test names, an `example.com` email), not the colleague's own details, because the values reach CentralReach test records and the round files.

**Unblocks:** B11-2 (and a stronger TRG-243); not on the critical path.

---

## Step 9. Sandbox record refresh and new sets (S1 items 1 to 4)

> **SUPERSEDED (2026-11-25, Revision 2 of `E2E-RUN-SHEET-2026-11-25.md`).** Do not run any command of this step: fresh records only (Zeke 2026-11-25), and `--refresh` on rounds 1, 2, 4 would tick the creates box on records created before the cutover date (independent check M8). Records are made by run sheet E2 (`--e2e-sets`, `--e2e-handmade`).

- **Who:** Zeke runs script (it loads the HubSpot token), output pasted; Zeke by hand for the owner re-saves.
- **When:** after steps 6 and 7. Poller **off**, all webhook workflows ON, promote and creates workflows OFF.
- **Rule:** plan (dry run) first, then `--write`. `--refresh` only here, only on rounds 1, 2, 4 (stop rule 3).

**9.1 Owner re-save (Zeke by hand):** on the R1, R2, R4 Cases re-save the owner (161391908), so the Case coordinator workflow sets `coordinator_export_status` = `ready`:
- R1 `https://app.hubspot.com/contacts/52311591/record/0-3/68493177375`
- R2 `https://app.hubspot.com/contacts/52311591/record/0-3/68589573817`
- R4 `https://app.hubspot.com/contacts/52311591/record/0-3/68592605796`

**9.2 Commands, in this order:**

```bash
# Census first (read-only): (1) planned only, "linked, creates ticked, updates blank" = 0; (2) empty
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --census

# Re-runs of existing rounds: plan, then write with --refresh
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --round 1
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --round 1 --write --refresh
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --round 2
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --round 2 --write --refresh
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --round 4
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --round 4 --write --refresh

# New rounds (Entered blank, so no CR call): plan, then write
for r in 3 5 6 7 10; do NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --round $r; done
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --round 3 --write
NODE_USE_ENV_PROXY=1 node scripts/sandbox/check-cr-record.mjs --round 3 --record bt1 --workday-id 8146275
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --round 5 --write
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --round 6 --write
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --round 7 --write
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --round 10 --write
NODE_USE_ENV_PROXY=1 node scripts/sandbox/check-cr-record.mjs --round 10 --record bt1 --workday-id 6029417
NODE_USE_ENV_PROXY=1 node scripts/sandbox/check-cr-record.mjs --round 10 --record bcba --workday-id 7741953

# Hand-made sets: plan, then write
for r in 1 2 3; do NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --round $r --handmade; done
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --round 1 --handmade --write
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --round 2 --handmade --write
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --round 3 --handmade --write
```

**Done looks like** (run sheet S1 item 2): each read-back with BCBA `differs` [], "matches the Contact", no NOT FOUND / BAD OPTION, Case `coordinator.status` `ready` (stop rule 10), BCBA `coordinator.status` `ready` (else `NOTE (B11)`, stop rule 10b), no `FALLBACK (BL6)` line (else step 7.5), `active_cases_count` not blank (else step 7.4 fallback); the three Workday lookups print "No CR employee holds …". New round files appear in `sandbox-rounds/` (testing-side files for the next commit).

**Unblocks:** R1F-1 to R1F-5, B11-1, BL6 (R1, R4), X07a-9, SU-7, SU-9; then the run sheet continues at S1 items 5 and 6 and **S1u**.

---

## Step 10. Poller ON: at S3c-0, not before

- **Who:** Zeke runs the `az` commands, on his word at the step.
- **When:** run sheet **S3c-0**, after S3a, S3a-2 and S3b (path rules: "The poller is turned on only after the webhook-window steps"). Turning it on right after step 9 would let the poller take the S3a webhook creates and break the webhook-path proofs. Before that, S3-0 sets the two gate settings (also Zeke's, at the step).

```bash
az functionapp config appsettings set --name centralreachserverless -g centralreachintegration \
  --settings "AzureWebJobs.intakePoller.Disabled=false" "INTAKE_POLLER_SCHEDULE=0 */5 * * * *" -o none
az functionapp config appsettings list --name centralreachserverless -g centralreachintegration \
  --query "[?name=='AzureWebJobs.intakePoller.Disabled' || name=='INTAKE_POLLER_SCHEDULE'].{name:name,value:value}" -o table
# expect: false and 0 */5 * * * *; then the first poll line in App Insights (SU-2)
```

**The first run-sheet step after the set-up in this file is S1 items 5 and 6, then S1u** (the UW metadata-only leg), with the poller still off.

---

## Step 11. Label test Part 2 (R-6 screen-edit case) on test employee 5338681

- **State:** **paused on Zeke's word** ("Pause on the label testing please"). Run only when he resumes it. It does not block the E2E test and does not touch any HubSpot record (5338681 has no HubSpot record). Production CentralReach calls (CentralReach has no sandbox): 8 to 19.
- **Who:** Zeke runs script and makes two screen edits.
- **Do not overlap** with the optional pay-list run on 5338681 (P-17) or R6-1; any label call on 5338681 restarts the 5-minute gap.

**Before:** open employee **5338681** on the CentralReach screen, labels section. It must hold exactly All Employees 1052618, Behavior Technician NY 1052630, Clinical 1052643, NY Employee 1132655, and the label editor must offer **Clinic**. If not: do not run; tell the testing chat.

```bash
node scripts/sandbox/test-cr-label-read-lag.mjs --part 2                       # dry run, no call
NODE_USE_ENV_PROXY=1 node scripts/sandbox/test-cr-label-read-lag.mjs --part 2 --run
```

**Timing (the part that failed last time):**
1. The script refuses to start until **300 s** after the last label call on 5338681 and prints how long to wait.
2. It makes one prime read, then prints `>>> ZEKE, NOW`. **Within 60 seconds:** reload the CentralReach screen, add **Clinic**, Save, and press **Enter the moment the save completes**. Over 90 s gives `INCONCLUSIVE` (repeat after another 5-minute gap). No Enter within 5 minutes: the script restores the list by API and stops (what happened on 2026-11-25).
3. Do not press Enter while it reads (+3, +45, +120, +320 s; about 5.5 minutes).
4. At the second `>>> ZEKE, NOW`: reload the screen, remove **Clinic**, Save, press Enter. The script posts the original four back and confirms by read.
5. Exit code 2 (restore not confirmed): `NODE_USE_ENV_PROXY=1 node scripts/sandbox/test-cr-label-read-lag.mjs --restore --run`, or set the four labels by hand.

**Done looks like:** a `VERDICT:` line and "original list confirmed". Paste the output.

**Then R6-1 on the deployed build** (run sheet S0 item 9; at least 5 minutes after Part 2):

```bash
node scripts/sandbox/check-cr-record.mjs --fresh-label-read                                   # dry run
NODE_USE_ENV_PROXY=1 node scripts/sandbox/check-cr-record.mjs --fresh-label-read --run        # expect PASS R6-1 … HTTP 200
```

**Unblocks:** the R-6 screen-edit case (today unproven, flagged), R6-1.

---

## Step 12. Other prerequisites still open (run sheet section 2 and tracker)

| # | State on 2026-11-25 | Owner | Blocks |
|---|---|---|---|
| P-1 / P-1b / P-15 | Built and reviewed, **uncommitted**; closes with step 4 and the step 6 deploy | Zeke's word | S0-D; cutover |
| P-2 | **Done** 2026-11-23: Team Member record 67210242697 for owner 161391908 (`round-1-log.md:530`) | — | — |
| P-3 | **Open**: Case trigger list and `referral_other` sync (step 7.2, 7.3) | Zeke | S1, S4 |
| P-4 | **Open**: one-line confirmation that no Contact workflow is needed (43 ledger lines, 9 matrix rows wait on it) | Zeke | ledger sign-off, not the run |
| P-5 / TRG-084 | Preflight passed; `--write` owed (step 2); the R3 untick and widened census to settle | Zeke; testing chat | S3c |
| P-5b / PROMOTE-ON | Workflows are **ON** (event-based); event unread; must be OFF before S1 (step 1) | Zeke | S3a to S3b |
| P-6 | **Partly done**: client lists and latitude / longitude done 2026-11-24; hand-adds open (step 5) | Zeke | S0, S1 |
| P-7 | Decided "as recommended" (hand-set fallback allowed); Zeke still picks fix or fallback at step 7.4 | Zeke | S3a T7 / R2-15 |
| P-8 | Closed 2026-11-25 (tracker) | — | — |
| P-9 | **Open** (step 5) | Zeke | S1 |
| P-10 | 1 PM half answered (hand-set `staffing_status` in S4, orchestrator's reading); the 1 PM workflow itself untested unless Zeke asks | Zeke | S4 hand-set |
| P-11 | Method answered (labels on test employee 5385357, orchestrator's reading); still open: whether the CR screen lets him remove them (found at the step); receiver at step 6c | Zeke | S8-3 |
| P-12 | **Not built**: the failures reports and waiting views in the sandbox | Zeke | U-40 in S7 (6 lines BLOCKED until built) |
| P-14 | **Not run**: S0 read-only checks; add the values of `ALLOW_EMPLOYEE_CREATE` / `PUT_ONLY_MODE` (step 6d does) | testing chat | S1 |
| P-17 | **Open** (decision 16): pay type / pay code names (option A) or a build guard (option B) | Zeke | the cutover, not the retest |
| P-18 / P-19 | **Open** (step 7.1, 7.2) | Zeke | S4 BL6-U1/U2, B11-4; S1 C10 |
| P-20 | Done by Zeke 2026-11-25 (not re-read); confirm at step 7.5 | Zeke | S1 rounds 3, 6 |
| P-21 | "Turned on and functioning" (2026-11-24, not re-read); confirm at step 7.6 | Zeke | S1 B11-1 |
| PT-50 | R4 BCBA checklist still ticked (unconfirmed); ruling owed (step 7.7) | testing chat; Zeke | S1 R4, S4 WD-1 |
| CC-1 | Whether CentralReach keeps line breaks in 138851 / 140495: one screen look at S1 | Zeke | C10, B11-1 |
| CC-3 | Which names and email the test coordinator holds; the checks now follow the round read-back | testing chat at S1 | C10, B11 |
| DECISIONS-70 | Decisions 70 and up owed in BUILD-PLAN | build chat | not the run |
| Open decision 2 (TRG-084) | Being settled by step 2 plus its S3c test | — | S3c |
| R-6 Part 2 | Paused (step 11) | Zeke | R-6 screen-edit case only |
| B11-2 | Not run; needs step 8 and a run-sheet row | testing chat | TRG-243 strength only |

---

## One-page checklist

| # | Step | Owner | Minutes | Blocks what |
|---|---|---|---|---|
| 0 | Find the missing workflow IDs (search "Ongoing Refresh", "CR sync", "CR -") | Zeke by hand | 3 | naming in the run sheet; step 7.1 |
| 1 | Promote workflows: read trigger event, then OFF | Zeke by hand | 10 | S3a, S3a-2, S3b; BR4-P reading |
| 2 | Creates workflows: dry run, then `--write` with the deploy day | Zeke runs script | 5 | S3c, TRG-084 |
| 3 | `npm test`, `check:requirements`, `node --check` | testing chat | 5 | step 4 |
| 4 | Address decision, two commits (named paths), push | Zeke's word; Zeke runs | 15 | P-1b, P-15, decision 14, step 6 |
| 5 | CR screen: 5 records active; P-6 hand-adds; then run sheet S0 reads | Zeke by hand; testing chat | 20 + S0 | S0 baselines, S1 |
| 6 | Deploy: poller off, stop, publish HEAD, receiver, start, checks, SU-1 | Zeke runs `az` / `func` | 30 | every sandbox record write (S1 on) |
| 7 | S1 item 0: BCBA and Case triggers, `referral_other` sync, Active Cases Sync, NJ options, coordinator workflows, PT-50 ruling | Zeke by hand | 30 | S1, S4 (BL6-U1/U2, B11-4, C10, U-49) |
| 8 | Second sandbox user: owner ID and Team Member record (read-only); check it is not 167266469 | Zeke by hand | 5 | B11-2 (optional) |
| 9 | Owner re-saves; census; rounds 1, 2, 4 `--refresh`; rounds 3, 5, 6, 7, 10; hand-made 1 to 3 (plan first) | Zeke runs script | 40 | R1F, B11-1, BL6, S1u onward |
| 10 | Poller ON at S3c-0 (not before) | Zeke runs `az` | 5 | S3c onward |
| 11 | Label Part 2 + R6-1 (only when label testing resumes) | Zeke runs script + 2 clicks | 15 | R-6 screen-edit case, R6-1 |
| 12 | Remaining open prerequisites (P-4, P-12, P-17, CC-1, CC-3) | Zeke; testing chat | — | see section 12 |
