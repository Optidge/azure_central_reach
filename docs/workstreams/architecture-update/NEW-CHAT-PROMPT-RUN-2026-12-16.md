# New chat: the one-day end-to-end run (2026-12-16)

The 12/16 prep chat handed off at about 65% context with everything ready for Round 1. Read this whole file first. It wins over `NEW-CHAT-PROMPT-ROUND1-2026-12-15.md` where they differ. Then read `ONE-DAY-RUN-PLAN-2026-12-16.md` in full: that plan is the run sheet now. The old `E2E-RUN-SHEET-2026-11-25.md` is history.

Repo: /Users/zeke/Desktop/projects/client_projects/Optidge/azure_central_reach, branch architecture-update. D = docs/workstreams/architecture-update.

## Roles

- **Orchestrator:** this chat, Opus 5.5 high. Only orchestrate; keep conclusions, not file dumps. At about 65% context, refresh the State section below and hand off with a new prompt file.
- **Builders:** Opus 5.5 high, for any script or plan change.
- **Script runners and page rebuilds:** Haiku 5.5, low effort. Run the plan step, return the output. Stop and report on any unexpected output (error, missing ID, STOP line, a step that did not settle). Never retry or work around.
- **Readers:** Sonnet 5.5, medium effort. GET read-backs from HubSpot sandbox and CentralReach, compare to the matrix rows, write PASS / FAIL / NOT PROVEN into `D/matrix-v2/ledger-results.json`.
- **Manual judgement steps and FAIL diagnosis:** Sonnet 5.5 high. A fix that needs code goes to an Opus builder.
- **No Fable review and no time estimate** (Zeke, 12/16). No smoke tests from here on (Zeke, 12/16).

## State at 2026-12-16 ~18:45 UTC (verified)

- **Deploy: PASS.** Commit 8f44fc0 deployed to `centralreachserverless` as deployment `fdd1fd08-6352-474b-99f8-093360b0a0cb` (17:49-17:50 UTC, status 4, complete, active). The stored package's `src/` matches `git archive 8f44fc0` file for file (140 files), compared from blob `fdd1fd08-...zip` in storage `centralreachintegrab751`, container `app-package-centralreachserverless-97cf55c`. `scripts/sandbox/su1-hash.sh` cannot work on this Flex Consumption app (no wwwroot; old scm host name): do not use it.
- **App:** Running. Dead-letter action group `uca-sync-deadletter-owners` has 1 email receiver (Zeke added it; never print the address).
- **Settings (read back):** `SYNC_RECORD_GATE_PROPERTY` = sandbox_test_field, `SYNC_UPDATE_GATE_PROPERTY` = centralreach_updates_only, `SYNC_CREATE_GATE_PROPERTY` absent (Zeke deleted it 12/16; plan step Z0 is done: BK-16 / TK-21 read-back), `INTAKE_POLLER_SCHEDULE` = "0 */5 * * * *", `ALLOW_EMPLOYEE_CREATE` true, `PUT_ONLY_MODE` false, `INCLUDE_TEST_RECORDS` absent.
- **Poller: ON.** Zeke switched it back on at about 19:24 UTC; read back `AzureWebJobs.intakePoller.Disabled` = false at 19:24 UTC (earlier window 17:55-18:22 UTC). Before W1, read it back once more; if it ever reads true, ask Zeke to run:
  `az functionapp config appsettings set -g centralreachintegration -n centralreachserverless --settings AzureWebJobs.intakePoller.Disabled=false -o none`
  Read it back and record the UTC time in the step ledger. KQL for the first poll line: `D/sandbox-rounds/step-kql/E5-POLLON-2026-12-16.kql`.
- **Pre-run checks:** E0.0 census PASS; P1 (SU-9 Workday holders) PASS, 0 in production HubSpot and CentralReach; P2 dry run PASS: 24 creates planned (NY-W, CO-W, NJ-W, NJ-B x 6 records), 0 STOPs. Script tests 167/167.
- **New run:** the 11-25 run's files are in `D/sandbox-rounds/archive-2026-11-25/` (git mv, staged). No `e2e-run.json` exists; W1 (`--e2e-sets --write`) creates it.
- **Run cutoff (Zeke, 12/16):** "We're starting with brand new records today. Disregard any records built from this time stamp of 12:32 PM of 12/16." = `RUN_CUTOFF = "2026-12-16T18:32:00Z"` in `scripts/sandbox/e2e-plan.mjs`. Older sandbox records are ignored by the census and the fresh-record check. The four old NY-W records with the update box (Case 68722613564, BCBA 67394027576, BT/RBT 67385135681, 67391717224) are ignored; no plan step edits them.
- **Emails:** every run email ends `_1216@optidge.com` (HubSpot Contacts are unique by email), e.g. `zeke+swanson_azure_test_13_1216@optidge.com`. Names, phones and round numbers (NY-W 13, CO-W 11, NJ-W 6, NJ-B 3) follow the record convention (`SANDBOX-TEST-PLAN.md` "Record convention", guide [G20]; values from `buildValues()` in e2e-plan.mjs). An old record that matches a planned email still STOPs.
- **Test values table (Zeke's decision, relayed 12/16 by the "12/15 - Matrix simplification and run ledger" chat):** done. `build-matrix-v2-pages.mjs` imports `createValues` from e2e-plan.mjs and prints a "Test values" table per entity (rounds, names, `_1216` emails, phones, display names; rules and citations under the Case table). Matrix artifact republished as version `1797446389-bc0b`. Tests: `node --test scripts/sandbox/*.test.mjs` (167/167).
- **Committed:** all 12/16 prep work is the commit "One-day run prep (12/16)" on architecture-update (Zeke's word, 12/16). Nothing is pushed. The deployed code is 8f44fc0; that commit changes only docs and scripts/sandbox, not src/.

## Zeke's decisions on 12/16 (do not re-ask)

- **Deploy and poller:** approved and done.
- **B3 phone:** BCBA creates send `first_name`, `last_name` and **`phone_number`** (writable). `employee_phone` is a read-only mirror of the Contact and is never written; it is read back after the workflow copies it. B7 compares CentralReach PhoneCell with the create `phone_number`.
- **T2:** states are New York, Colorado, New Jersey; the plan writes `Colorado;New Jersey` where R7-T9 applies.
- **G0-18:** filled from a sandbox definition read. Only the BT/RBT gender leg runs (`unspecified-x`); Case gender, BCBA gender, Case hours text and Q8-OPT legs print NOT RUN with the reason (select or number properties cannot hold an unmappable value); Guardian email is false by choice (never tested).
- **Next-morning tail dropped:** N1-N3, Z5 and W31 removed. `bt|2|NJ-W-1|TF-05` (LV-42 sweep leg) and `case|2|checks|CK-19` (05:00 leg) are NOT RUN in the ledger. TF-05 NJ is still proven on NJ-W BT/RBT 2 in W22.
- **Fresh run plan** built from matrix-v2 and the ledger, not the old run sheet. Test only what is in the matrix.
- Still standing from 12/15: do not recheck the HubSpot workflows; OBS-1, CUT-CREATEFLOW, S3, S6a, B1, T1 complete; C1/C2/C3 kept as built; removed rows stay removed.

## Run notes

- **Every node command needs `NODE_USE_ENV_PROXY=1`** and `allowed_domains` (api.hubapi.com; login.centralreach.com and *.centralreach.com for CR). Without it fetch gets no answer. The "failed to copy trust settings of system certificate" lines are harmless.
- **az:** one plain `az` per Bash call (no pipes, `&&`, `cd` or redirects). The app's `.scm` / default host does not resolve inside Claude's sandbox; use ARM (`az rest` on management.azure.com, `az functionapp show`) for proof. Zeke's own terminal resolves them.
- **Pause rule:** 5 minutes after every stage update or trigger edit, recheck every 5 to 20; record settle minutes; not settled at 20 = FAIL with the time. One stage update at a time per record; records run in parallel lanes as the plan orders them.
- **App Insights:** Zeke reads it. Each step writes its UTC window, IDs and KQL to `D/sandbox-rounds/e2e-step-ledger.jsonl` and `D/sandbox-rounds/step-kql/`. Do not pull traces unless he asks.
- **Results:** `D/matrix-v2/ledger-results.json` (records `<entity>|<recordKey>`, results `<entity>|<round>|<recordKey>|<rowId>`). After each part of the run: `node scripts/sandbox/build-matrix-v2-pages.mjs`, then republish the "UCA Run Ledger" artifact (slug 9db552c5-935a-4f61-855a-14bea5a4d341) and the matrix (d6c893f0-44a0-411d-87ea-01056733ef0f).
- **Side panel, first thing:** open these in the Browser pane (`preview_start` with the url for the first, `tabs_create` + `navigate` for the second, then `show_pane` "preview") so Zeke can watch them; they need a claude.ai sign-in in the pane:
  - UCA Run Ledger: https://claude.ai/artifact/LUXCBhzKCcbbfuxKP7L6wz
  - UCA Sandbox Matrix: https://claude.ai/artifact/TXJJDwqrcBNdUjtCe4qm8z
- **Where the run happens (Zeke, 12/16):** "We're just going to work via threads here for now." Run in this Claude Code desktop chat on this Mac (no Remote Control, no project). All lanes run in this one chat through background workers; stagger commands that write the same local JSON logs. Hand steps: send Zeke one at a time with the record ID and the exact change; he replies "done". Commits: ask Zeke at the end of each part (Round 1, Round 2, checks), local on architecture-update, never push.

## First steps

1. Open the two artifact links in the Browser pane (above). Confirm `git status` shows only this prompt file changed (or clean) on architecture-update at the "One-day run prep (12/16)" commit.
2. Read back the poller switch (above): it was on (false) at 19:24 UTC. Log that time in the step ledger.
3. Zeke said "let's begin testing": start the plan at W1 and its parallel lanes, in the plan's order, as soon as the poller reads on. Report PASS / FAIL / NOT PROVEN only.

## Standing rules (memory has the full text)

- HubSpot sandbox 52311591 only. Production HubSpot 50317927 is never written; production reads are GET-only.
- CentralReach writes only to records this run creates.
- No Workday ID at create. BCBA and BT/RBT created directly with email and fields; the workflow makes the Contact. A Case is created with its Guardian first.
- No personal data in pages: IDs and roles only.
- Findings and questions go into the living tracker (slug 50db4697-c6a1-41b4-851f-cfa359e1a178); questions for Zeke at chat end also go on a questions page split by entity.
- Commits, deploys, Azure writes and Google Doc edits need Zeke's explicit word. Complete means stop.
