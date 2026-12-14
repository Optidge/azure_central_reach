# E2E production parity check (2026-11-25)

Independent reviewer, offline. Question (Zeke, 2026-11-25): "are we now going to actually run the actual form, the actual code, with these sandboxes? I don't want to use the test code. I want to actually test the full sandbox end-to-end with the code that will be used in production."

Read: every file under `src/` except `src/tests/` (searched in full for sandbox, test, portal IDs, NODE_ENV, dry, mock, fake, gate and allow-list terms), `host.json`, `package.json`, `local.settings.example.json` (names only), every script under `scripts/sandbox/` (headers and write paths), `README.md`, `BUILD-PLAN.md` (gate, 7.3, 9.x), `SANDBOX-TESTING-HANDOFF.md`, `SANDBOX-TEST-PLAN.md`, `E2E-READINESS-STEPS-2026-11-25.md`, `sandbox-rounds/retest-run-sheet-2026-11-24.md` (all), `sandbox-test-matrix.md` (gate, stand-in and offline rows), `QUESTIONS-FOR-ZEKE-2026-11-25.md`, `BUILD-PACKAGE-DRAFT-2026-11-23.md` (PT-42 answer). No HubSpot, CentralReach or Azure call; no git write; `.env` and `local.settings.json` not opened. Setting names only, no values.

---

## 1. Summary

**Is it the real code? Yes, with differences in settings and in HubSpot set-up, not in the code.**

- **The integration code is the production code.** The test deploys the committed build to the Function App `centralreachserverless` with `git archive` → `npm ci --omit=dev` → `func azure functionapp publish centralreachserverless --javascript`. Nothing in `src/` is test-only logic that changes what the sandbox does: there is no `NODE_ENV`, dry-run, mock or fake branch, no record-ID allow-list, and no sandbox shortcut in the CentralReach client. The only places the code behaves differently by environment are driven by **app settings**, and every one of them is a deliberate production rule (listed in section 2).
- **The webhooks, the queue workers, the poller and the daily sweep that run in the test are the deployed functions.** No script does the integration's work during the end-to-end run. The test scripts create HubSpot test records, read CentralReach back, and count things.
- **What is not production-identical is the set-up around the code:**
  1. **The gate.** Most of the run (S0 to S2 and S4 to S13; 26 of the 33 pushes) uses the sandbox's single gate, `sandbox_test_field`, for both paths. Only the S3 window (7 pushes) uses the production two-property gate (`centralreach_creates_only` / `centralreach_updates_only`). Every update push after S3 is therefore gated by a property production will not use.
  2. **HubSpot automation is partly stood in by hand or by script.** In the run sheet the script ticks the creates box (the production "creates" workflow is not in the run sheet; TRG-084 BLOCKED). The testing chat ticks the updates box by hand on the S3a set. The promote workflows are OFF for most of the run. Several upstream workflows (BCBA email mirror, Active Cases Sync, payor status, 1 PM flip) are replaced by hand-set values. The sandbox webhook workflows enrol on `sandbox_test_field` lists, not on the production segments.
  3. **The portal row.** The code picks object type IDs and association type IDs from a per-portal table (`src/lib/config.mjs:98-141`). The test runs only the sandbox row. The production row is checked by reads, never by a run.
  4. **No HubSpot form is used.** The integration does not read a HubSpot form. The plan creates records with `create-test-records.mjs` through the HubSpot API and edits properties directly. No step submits a form. The only "form" in the code is the CentralReach `ContactForm` value sent on a client create (`src/mappings/client/buildClientPayload.mjs:41`).
  5. **Production deploy target is not decided.** Whether production runs on the same Function App (PT-42) is unanswered, and Zeke has deferred it until after the end-to-end test.

To make the run as close to production as the code allows, the main change is to run the **whole** test on the two-property gate, with the creates and promote workflows ON (section 3).

---

## 2. Every difference: sandbox test vs production

| # | What differs | Where | Does the E2E run the production form of it? | Risk | How to remove it, or why it cannot be removed |
|---|---|---|---|---|---|
| D1 | **Gate settings.** `SYNC_CREATE_GATE_PROPERTY` / `SYNC_UPDATE_GATE_PROPERTY` absent → both paths fall back to `SYNC_RECORD_GATE_PROPERTY` (`sandbox_test_field`) | `src/lib/config.mjs:218-270`, `src/lib/syncEligibility.mjs:34-41`; run sheet S3-0 sets them, S3e removes them; `E2E-READINESS-STEPS-2026-11-25.md:312` expects them absent after the deploy | Only in S3-0 to S3e (S3a, S3a-2, S3b, S3c-0, S3c-0b, S3c, S3d). S0-S2 and S4-S13 use the sandbox gate | **High.** Every update push after S3 (S4 to S10: the webhook update push, poller pushes, error pushes, restores, blank round, sweep) passes the update gate because `sandbox_test_field` = true, not because `centralreach_updates_only` = true. A record that production would skip (promote workflow did not fire) is updated in the test | Set both path settings at S0-D and never remove them. Section 3 lists the follow-on changes |
| D2 | **Production guard.** On portal `50317927` only, a path gate name other than the exact production name, `SYNC_RECORD_GATE_PROPERTY` = `none`, or `INCLUDE_TEST_RECORDS` = true makes the configuration invalid | `src/lib/config.mjs:274-295` | No. The branch runs only when `HUBSPOT_PORTAL_ID` is the production ID | Low. A wrong production setting stops every run instead of syncing | Cannot run in the sandbox. Covered by offline tests. At cutover, call the deployed `connectivityTest` (`src/functions/connectivityTest.mjs`, returns `invalidNames`) or read the run logs once the settings are switched |
| D3 | **Portal table row.** Object type IDs, excluded staffing association IDs, staffing role association IDs and the Grad Permit Supervisor type differ by portal (for example 236 is On Leave BCBA in production and Outgoing BT 2 in the sandbox) | `src/lib/config.mjs:98-141`; picked by `HUBSPOT_PORTAL_ID` | No. Only the sandbox row runs | Medium. A wrong production ID would silently mis-route a staffing role or include an excluded association | Cannot be run before cutover. The production IDs were matched by Zeke's production read (`requirements-review-2026-11-24/00-MASTER.md:242`, J1); the reverse types 75, 144, 289 are noted as unverified (`01-objects-associations.md:423`). Re-read before cutover; first production Case run checked by hand |
| D4 | **Poller schedule.** `INTAKE_POLLER_SCHEDULE` set to a test schedule (production: absent = hourly) | `src/functions/intakePoller.mjs:35-48`; `BUILD-PLAN.md:176`, `:990`, `:1008` | Partly. S4 runs hourly (S8-4); every other step uses the test schedule | Low. Each change is queued twice at the test interval; call counts are not production numbers (`BUILD-PLAN.md:990`) | Accept (it makes the test fit in two days). Removed at cutover (9.7) |
| D5 | **HubSpot portal and token.** `HUBSPOT_PORTAL_ID`, `HUBSPOT_PRIVATE_APP_TOKEN` (and the token's scopes, including sensitive data), `HS_BCBA_OBJECT_TYPE_ID` / `HS_BT_RBT_OBJECT_TYPE_ID` (must match the table or be left out) | `src/lib/config.mjs:143-200`; `src/lib/hubspotClient.mjs:8-16` (the token must belong to the configured portal, F-3) | No (cannot) | Medium. A production token without a scope the sandbox token has fails at the first read | Cannot be removed: different portal. At cutover, the F-3 check stops a token/portal mismatch; confirm the production token's scopes match the sandbox token's (handoff line 65, item 3) |
| D6 | **Webhook signing.** `HUBSPOT_WEBHOOK_CLIENT_SECRET` and `HUBSPOT_WEBHOOK_URI` (the URI used in the signature) | `src/lib/hubspotWebhook.mjs:28-46`; `src/functions/hubspotWebhook.mjs:76`, `:190-193` | No (cannot) | Medium. A wrong secret or URI rejects every production webhook; the poller still picks the changes up within the hour | Cannot be removed: production has its own app secret. Set at cutover; prove with the first production webhook arrival |
| D7 | **Employee create switches.** `ALLOW_EMPLOYEE_CREATE` and `PUT_ONLY_MODE` | `src/lib/config.mjs:297-307` | Yes: the sandbox has creates on (`sandbox-test-matrix.md:399` SU-3) | Medium. The production settings list (PT-42) omits both (handoff line 65, item 3): without them every production employee create is blocked | Add both to the production settings list |
| D8 | **`INCLUDE_TEST_RECORDS`** absent (test records excluded) | `src/lib/config.mjs:201-209`, `syncEligibility.mjs:64` | Yes, the production form (absent) | None | Same in both |
| D9 | **HubSpot properties that exist only in the sandbox.** The Care Coordinator fields on the Case and the BCBA, `referral_other`, `coordinator_export_status` answer 404 in production | `src/mappings/client/clientProperties.mjs:86-93`; `src/mappings/employees/employeeProperties.mjs:105-110`; `BUILD-PLAN.md:1003` (9.6) | n/a: the code asks for them on every Case and BCBA run | **High at cutover.** Without them every production Case and BCBA run ends `HUBSPOT_PROPERTY_MISSING` | Create them in production before the deploy (9.6 pre-deploy check). Not a code difference |
| D10 | **Function App and deploy.** Test: `centralreachserverless` (resource group `centralreachintegration`), deployed from a commit by `git archive` → `npm ci --omit=dev` → `func ... publish`. Production: not decided (PT-42) | Run sheet S0-D; `E2E-READINESS-STEPS-2026-11-25.md:255-300`; `README.md:57`; `BUILD-PLAN.md:1004` (9.7 says "deploy with the commit recorded") | Unknown | Medium. A second app or a rebuild at cutover means production runs a different artefact than the one tested | Answer PT-42. Simplest: the same app, no redeploy at cutover, settings switch only; or the same commit and the same three commands, with SU-1 over the whole `src/` tree (today SU-1 hashes 9 files) |
| D11 | **Webhook workflow filters.** Sandbox webhook workflows enrol only records in lists 1463 / 1464 / 1465 (`sandbox_test_field` = true). Production: filtered on the two segments (`centralreach_creates_only` / `centralreach_updates_only`) | `SANDBOX-TEST-PLAN.md:15`; `GUIDE-INSERT-DRAFT-PRODUCTION-GATING-2026-11-23.md:140-141`; `BUILD-PLAN.md:1003` (9.6) | No, not even in S3 | Medium. G-4, G-3, G-8 prove "webhook arrives, code skips `record_gate`". In production a record outside both segments sends no webhook at all; the segment filters themselves are never tested | Re-filter the sandbox webhook workflows on the segments for the run (section 3) |
| D12 | **Creates box ticked by the test script**, not by the "creates" workflow | `scripts/sandbox/create-test-records.mjs:220-225` (`CREATES_BOX`), `:887-913`; run sheet S3c ("no creates workflow"), P-5, open decision 2 | No (TRG-084 BLOCKED in the run sheet) | Medium. The production enrolment rule (created on or after the cutover day, Entered = Yes, no CR ID) and its timing are never run | `E2E-READINESS-STEPS-2026-11-25.md` step 2 builds the three workflows OFF and turns them ON at S3c-0b. To use them, the script must stop ticking the box (or untick it on R3 before S3c, readiness open point 1) |
| D13 | **Updates box ticked by hand** (testing chat, S3c-0b, 9 S3a records), not by the promote workflows; promote workflows OFF from S0 to S3c-0b and from S3e to S13 | Run sheet S3c-0b item 2, P-5b, S3e, S13 | Only in S3c / S3d | Medium. Production promote workflows are always ON; their trigger and list filter run only in S3c. `E2E-READINESS-STEPS-2026-11-25.md:44-50` says Zeke turned them ON event-based on 2026-11-25 and the event is not known, so the sandbox workflow may not match its spec (list enrolment) | Read the trigger (readiness step 1). Keep the hand tick only for the G-2 "linked, creates ticked, updates blank" legs, declared as a forced condition |
| D14 | **CentralReach credentials and API user.** Same setting names; a dedicated CentralReach API user is a planned cutover task | `src/lib/config.mjs:436-443`; `SANDBOX-TESTING-HANDOFF.md:287` | Yes for the current user | Medium if the user changes: which CR contacts it can see ("connected") decides lookups | If the API user changes at cutover, re-run one read-only lookup with the new credentials before go-live |
| D15 | **Code only the sandbox meets.** None found: sandbox-only things in `src/` are comments (`src/constants/hubspot.mjs:39-41`, `src/lib/syncRunSummary.mjs:2`, `src/functions/intakePoller.mjs:32`, `src/mappings/employees/buildEmployeePayload.mjs:127`) | — | — | None | — |
| D16 | **Three HTTP test functions** (`clientSyncHttpTest`, a 501 stub; `connectivityTest`; `intakePollerHttpTest`) are in the build, function-key protected, and disabled on the app | `src/functions/*HttpTest.mjs`, `connectivityTest.mjs`; readiness 6d | They are not used by the run sheet | Low (same files ship to production) | Keep disabled in production; or remove the 501 stub (`clientSyncHttpTest`) in a later build |

Queue names, the Cosmos container, the Service Bus namespace and the Cosmos keys need no change. Cosmos state, poller checkpoints, the sweep marker and the poller lease are all keyed by portal ID (`src/workflows/clientSyncWorkflow.mjs:318`, `employeeSyncWorkflow.mjs:296`, `intakePollerWorkflow.mjs:173`, `:312`, `:442`), and the queue workers check the message's portal (`processClientQueue.mjs:154`, `processEmployeeQueue.mjs:99`). So sandbox state cannot leak into production runs on the same app.

---

## 3. The gate: what the run sheet uses, and how to run it all on the production gate

### 3.1 Gate per stage (run sheet `retest-run-sheet-2026-11-24.md`)

| Stage | App gate settings | Create path reads | Update path reads | Webhook workflows enrol on | Creates box set by | Updates box set by | Promote workflows |
|---|---|---|---|---|---|---|---|
| S0, S0-D | record gate only (path settings absent; readiness 6d) | `sandbox_test_field` | `sandbox_test_field` | lists 1463-1465 | — | — | OFF |
| S1, S1u, S2 | same | `sandbox_test_field` | `sandbox_test_field` | same | script (rounds 2, 3, 5-10, hand-made) | — | OFF |
| S3-0 to S3d | both path settings = production names (S3-0) | `centralreach_creates_only` | `centralreach_updates_only` | same (still `sandbox_test_field` lists) | script | hand (S3c-0b), promote (S3c), hand (G-6/G-7 R1 Case) | OFF to S3c-0b item 3; ON S3c-0b item 4 to S3e |
| S3e | path settings removed | `sandbox_test_field` | `sandbox_test_field` | same | — | — | OFF |
| S4 to S13 | record gate only | `sandbox_test_field` | `sandbox_test_field` | same | — | — | OFF |

The docs disagree because they were written at different times: "The sandbox stays on `sandbox_test_field`" (`SANDBOX-TESTING-HANDOFF.md:326`, `GUIDE-INSERT-DRAFT-PRODUCTION-GATING-2026-11-23.md:140`, `BUILD-PLAN.md:334`) and "the two path settings set for a time" (`BUILD-PLAN.md:975`, the BR4 / G rows). The run sheet does the second: one gate window inside a sandbox-gated run.

### 3.2 Can the whole test run on the production gate? Yes. Should it? Yes, for phase one.

The code has no obstacle. With both path settings set, `SYNC_RECORD_GATE_PROPERTY` is not read (`config.mjs:218-270`, `syncEligibility.mjs:36-41`) and the poller searches on each path's own box (`intakePollerWorkflow.mjs:109-117`, `:208-209`). Phase one is defined as "new records created through the creates gate, and later updates of records the integration created" (run sheet section 1). That is exactly what production runs. Today 26 of 33 pushes prove it under a different gate.

What would have to change:

1. **Function App (Zeke at step):** set `SYNC_CREATE_GATE_PROPERTY` and `SYNC_UPDATE_GATE_PROPERTY` to the production names at S0-D, before the app starts, and drop the S3e removal. `SYNC_RECORD_GATE_PROPERTY` may stay (unread) or be removed, as in production.
2. **HubSpot sandbox webhook workflows (Case, BCBA, BT/RBT; entry and refresh):** change enrolment from lists 1463-1465 to the production segment filters (creates segment for the entry workflows, updates segment for the refresh workflows, or whatever split production will use; production 9.6 is not written yet). This also tests the segment filters. Then G-3, G-4, G-8 expect **no webhook** (the production result), with the code's `record_gate` skip still shown by the poller and sweep legs.
3. **Creates workflows:** build them (readiness step 2) and turn them ON from S1, with the cutover date on or before S1. `create-test-records.mjs` stops setting `centralreach_creates_only` (`CREATES_BOX`, `:220-225`, `:427`, `:674`, `:896-913`). The creates box is then set by the production workflow, which proves TRG-084.
4. **Promote workflows:** ON for the whole run, as in production. The only legs that need them OFF are the G-2 / BR4-CU "linked, creates ticked, updates blank" skip legs (S3a-2). Keep those as one declared forced window.
5. **Existing linked test records (R1, R4, created on earlier builds):** they have neither box. Tick `centralreach_updates_only` by hand once at S1. In production this is the phase-two "confirmed batch" step (9.8 step 3), so a hand tick is the production-real action for them.
6. **Rows that use `sandbox_test_field` as the negative** (U-45, X02-3 second half, census section (2)) become "both boxes blank" rows. G-4 already covers that, so U-45 can be merged into G-4.
7. **`sandbox_test_field`** can stay on test records (harmless, unread) or be dropped from `create-test-records.mjs`. Keep it only if other sandbox lists need it.

Cost: about one hour of HubSpot set-up (the filter changes) and a run-sheet rewrite of S3 / S3e and the G / U-45 rows. No code change.

---

## 4. Test-only stand-ins (HubSpot side and hand-set values)

| Stand-in in the test | Production equivalent | Where |
|---|---|---|
| `sandbox_test_field` as the app gate, and lists 1463 / 1464 / 1465 as the webhook workflow filter | `centralreach_creates_only` / `centralreach_updates_only` and their segments | D1, D11 |
| Creates box ticked by `create-test-records.mjs` (rounds 2, 3, 5-10 and hand-made records) | "CR creates after cutover" workflows per object, created OFF by `create-creates-workflow.mjs` (the Case / BCBA / BT/RBT IDs 1936103707 / 1936137336 / 1936103012 given in the brief are not recorded in the repo) | D12 |
| Updates box ticked by hand on the 9 S3a records (S3c-0b) and on the R1 Case (G-6) | Promote-after-create workflows 1935391552 / 1935383679 / 1935391616 and their active lists ("ID known AND creates = Yes AND link known"), to be rebuilt in production with the list filter still undecided (PW-FILTER, open decision 8) | D13 |
| Promote workflows OFF for most of the run | ON permanently | D13 |
| BCBA `email` set directly by the script because the sandbox Contact → BCBA email mirror does not run | The production mirror workflow | `create-test-records.mjs:232-236` |
| `active_cases_count` set by hand if "BT - Active Cases Sync" enrolment is not fixed (P-7, R2-15 fallback) | The Active Cases Sync workflow | run sheet P-7; matrix `:454` |
| `staffing_status` hand-set "97151 Services" → "Staffed 97153" on the R3 and R2 Cases (P-10) | The 1 PM workflow (its Eastern-time schedule half is an accepted exception). "ZZ TEST COPY (delete later) - BT/RBT - Start Date 1 Compliance" is ON in the sandbox but is not shown to be the 1 PM workflow (`batch3-verification-2026-11-25.md:272`) | run sheet S4 NJ, P-10 |
| `ny_insurance_labels` edited by hand if the payor-status workflow is not in the sandbox (U-46, P-8) | The live payor-status workflow | matrix `:550` |
| `nj_insurance_labels` options `Aetna` / `Cigna` added to the sandbox by hand (P-20) | Already in production | run sheet P-20 |
| Team Member record for the test owner made by hand (P-2) | Real Team Member records | run sheet P-2 |
| Sandbox Care Coordinator workflows (Case 1933886108, BCBA 1932723082) and their properties | To be built in production; the properties are 404 there today | D9 |
| Sandbox webhook workflows (Case refresh 1931927833; the BCBA / BT/RBT refresh and entry workflow IDs are not in the repo) with hand-edited trigger lists (P-3, P-18, P-19), switched off and on to isolate the webhook and poller paths | Production webhook workflows with full trigger lists, always on | readiness "Workflow IDs" table |
| Records made through the HubSpot API with final values (no form submission anywhere; no upstream intake flow) | Records made by staff or by the upstream intake process and its workflows | `create-test-records.mjs` |

**Forced conditions (harness, acceptable as declared):** the hand-made incomplete records (S3a, S3c, S6), the S6 error pushes, `test_record` flips (U-29), the S8-3 label removal on the CentralReach screen, workflows switched off for poller-path proof, the U-43 edit near hh:00. Each makes the deployed code meet a condition. None does the code's work.

---

## 5. Test harness vs product

| Script | What it does in the test | Writes to CentralReach? |
|---|---|---|
| `create-test-records.mjs` | Creates and refreshes HubSpot sandbox test records and associations (portal and sandbox checked first), the census (read-only), the R2-5 Grad Permit link | No (`:6`) |
| `check-cr-record.mjs` | Reads CentralReach test records back and prints PASS / FAIL; `--unmapped save/compare`; `--fresh-label-read` (R6-1, one label GET) | No: GET only, plus the token POST (`:6-8`, `:119`) |
| `create-creates-workflow.mjs` | Creates the three creates workflows in the sandbox, OFF | No |
| `prod-review-reads.mjs` | HubSpot production counts (Workday ID collisions, SU-9) | No; HubSpot production read-only |
| `read-case-associations.mjs` | Sandbox association reads | No |
| `find-cr-new-metadata-fields.mjs` | CentralReach field definitions | No (GET) |
| `purge-dead-letters.mjs` | Empties dead-letter queues, on Zeke's word only | No |
| `test-cr-label-read-lag.mjs` | Declared R-6 label read-lag test on test employee 5338681 (label POSTs) | **Yes, declared** |
| `check-cr-l1-l3.mjs --write` | L1: builds the integration's PUT body (`buildEmployeePayloadForContactId` from `src/`) and **sends the PUT itself** to test employee 5338681 and test client 5384589 | **Yes** |
| `check-cr-remaining-sendback.mjs --write` | Adds a diagnosis code, additional contact, secondary payor and latitude / longitude to 5384589 by API, then echoes; optional employee pay-list leg (P-17) | **Yes** |
| `check-cr-sendback-risks.mjs --write`, `check-cr-unmapped-fields.mjs --write` | Earlier N1 / V36 checks with script-sent PUTs on the same two test records | **Yes** (not in the run sheet; earlier evidence) |

No script runs in place of the deployed code during S1 to S12: every CentralReach write in those steps comes from a webhook, poller or sweep run. But four scripts besides the label test **do write to CentralReach**. Their results are carried as evidence in the run sheet.

**Rows whose proof is a script's own write, an offline test, or a hand-set value:**

| Row | Proof today | Production-real version |
|---|---|---|
| L1 client lists, latitude / longitude (S0 item 6, P-16, open decisions 7 and 12) | Script PUTs on 5384589 | Already planned: the R1 Case UW-2 legs (S1, S2) echo the same lists through the deployed code. Count the script runs as pre-checks only and sign off on the UW-2 pipeline lines |
| L1 employee `languages` (S0 item 6) | Script PUT on 5338681, which has no HubSpot record | UW-1 on R1 BT/RBT 1 (5384530) with `languages` filled before the S0 baseline (today "observation only") |
| Employee pay types / pay codes (P-17, decision 16) | Unproven; option A is another script PUT | A pay type and code set on a pipeline test employee (5384530 or 5384531) before the S0 baseline, then UW-1 compare; or option B, a code guard |
| R2-15 `active_cases_count` (fallback) | Hand-set value | The fixed Active Cases Sync workflow (P-7) |
| R2-24 / X07b-3b / TRG-274 (1 PM flip) | Hand-set `staffing_status` | The 1 PM workflow, on the sandbox copy if it exists; the schedule half stays an exception |
| U-46 / LBL-082 (fallback) | Hand edit of `ny_insurance_labels` | The payor-status workflow (P-8) |
| TRG-084 creates enrolment, G-1 creates box | Script tick | Creates workflows ON (section 3.2 item 3) |
| G-2 tick leg, R2-23b/d/f | Hand tick of the updates box | Promote workflow tick (S3c already does this for the S3c set) |
| B4 BCBA email | Script-set value | The production mirror; cannot run in the sandbox, so check it once on a production BCBA read |
| OFFLINE-ONLY rows (441 ledger lines, for example X07a-10 / TRG-070 / TRG-305, CLB-160 / TRG-297, K4, SG-1 / SG-2, rule 7, CASE-003 / CASE-005) | Offline tests in `src/tests/smoke/` | Mostly cannot be made live (they need a CR failure, a race or a second CR record). Accepted by class in the ledger |
| R-6 screen-edit case | Unproven (label testing paused) | One CentralReach screen edit on a test record when label testing resumes |

**Run-sheet inconsistency found:** S4 says the hand-set step "replaces X07b-3b / R2-24" and S9 keeps X07b-3b "only as the original design", but S10 still schedules X07b-3b at 13:00 ET, and the totals still count the 13:00 flip as day-2 work. One of them should be removed.

---

## 6. CentralReach parity

CentralReach has no sandbox, so the test writes to the real tenant on test records. The deployed code uses one client for every portal:

- Setting names: `CR_BASE_URL`, `CR_TOKEN_URL`, `CR_CLIENT_ID`, `CR_CLIENT_SECRET`, `CR_API_KEY` (`src/lib/config.mjs:436-443`). There is no tenant or sandbox setting (`config.mjs:1-3`).
- Base URL and key: `axios` `baseURL: config.centralReach.baseUrl` and the `x-api-key` header (`src/lib/centralReachClient.mjs:64-67`, `:336-343`). The token is a POST to `tokenUrl` (`:106`).
- Endpoints (identical in both environments; no portal or sandbox branch in the file): `/contacts/{client|employee}/byExternalSystemId`, `/contacts/client`, `/contacts/client/{id}`, `/contacts/employee`, `/contacts/employee/{id}`, `/contacts/{id}/labels`, `/contacts/labels`, `/contacts/{id}/metadata/{fieldId}`, `/contacts/client/{id}/metadata/{fieldId}` (`:192-193`, `:461-475`, `:526`, `:574`, `:714-744`, `:908-960`, `:1087-1153`).
- Label and metadata field IDs in `src/constants/centralReach.mjs` are tenant constants, the same for both.

Only the credential **values** could differ at cutover, if the planned dedicated CentralReach API user replaces the current one (D14).

---

## 7. Assumptions and open questions for Zeke

Assumptions (stated, not verified live):
- A1. The Function App settings match `E2E-READINESS-STEPS-2026-11-25.md` 6d. In particular `INCLUDE_TEST_RECORDS` is absent and the employee create switches are on (`sandbox-test-matrix.md:399`). Not read here.
- A2. The three HTTP test functions stay disabled on the app (readiness 6d expectation).
- A3. The creates workflow IDs given in the brief (1936103707 / 1936137336 / 1936103012) are the three "CR creates after cutover" workflows. They are not in the repo.

Questions the record does not settle:
1. **PT-42 (deferred by you until after the E2E test, so for later):** will production run on `centralreachserverless` with a settings switch and no redeploy? If there is a redeploy or a second app, is it the same commit and the same three commands?
2. **Gate:** run the whole test on the two-property gate (section 3.2), with the sandbox webhook workflows re-filtered on the two segments, the creates workflows ON from S1 and the promote workflows ON except for the G-2 window? Or keep the current single S3 window?
3. **Production webhook workflow filters:** which segment does each production entry and refresh workflow filter on (creates, updates, or either)? The test can copy that only once it is decided (9.6).
4. **Promote workflows:** what is the trigger event you set on 2026-11-25 (readiness step 1)? Should it be the list enrolment in the spec?
5. **Employee pay lists and `languages`:** may a pay type, a pay code and a language be set on a pipeline test employee before the S0 baseline, so the proof runs through the deployed code instead of a script PUT?
6. **1 PM flip:** keep the hand-set step and drop S10's 13:00 ET X07b-3b, or the reverse?
