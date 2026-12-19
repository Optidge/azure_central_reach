# New chat: the one-day run, continued (2026-12-16, part B)

Read this file first, then `NEW-CHAT-PROMPT-RUN-2026-12-16.md` (roles, run notes, standing rules — still valid where this file doesn't override) and `ONE-DAY-RUN-PLAN-2026-12-16.md` (the run sheet, updated today). Then memory. You are the orchestrator (Opus 5.5 high).

Repo: /Users/zeke/Desktop/projects/client_projects/Optidge/azure_central_reach, branch architecture-update. D = docs/workstreams/architecture-update. Nothing from today after "One-day run prep (12/16)" is committed (ask Zeke at the end of each part).

## State at 2026-12-19 — Round 1 complete; Round 2 next, in this same chat

Goal (Zeke 12/19): compact, then run **Round 2** in this chat. Everything below this section is history; this section wins where they differ.

### Where things stand
- **Round 1: complete** (commit 75245c2). Sweep: no FAIL. Case 214 PASS / 6 NOT PROVEN / 10 NOT RUN; BCBA 124/5/4; BT/RBT 197/13/33 (D/sandbox-rounds/sweep-review/round-1-judge.md).
- **Commits on architecture-update:** 75245c2 Round 1; 5430002 the 12/18 deactivation rule; then the No- Made Inactive rule (this section's commit). Pushed to origin/architecture-update (Zeke 12/19).
- **Poller: OFF** since 12/17 02:41Z (step ledger E5-POLLOFF-R1).
- **Deployed sandbox code is OLD:** neither 5430002 nor the No- Made Inactive change is deployed.
- **Guide Docs updated 12/18-19 (Zeke's word):**
  - Changelog Doc: a 12/18 entry plus a No- Made Inactive bullet.
  - Requirements Doc: dated 12/18 notes in the "Entry and updates" cells of the BT/RBT tab and the BCBA tab.
- **Pages:**
  - Run Ledger 9db552c5-935a-4f61-855a-14bea5a4d341: last upload 1797476157-37a4; the local file is newer (rebuilt after the 12/18 changes).
  - Matrix d6c893f0-44a0-411d-87ea-01056733ef0f: last upload 1797476159-ed46; the local file is newer.
  - Living tracker 50db4697-…: stale (not updated at the Round 1 sweep).
  - Questions page 999997cb-…: B7 open.

### Decisions made since Round 1, and why (do not re-ask)
1. **BT/RBTs are never deactivated by the `inactive` signal (Zeke 12/18).**
   - Zeke: "For now never deactivate the bt's/rbt's." This matches Danny's 11/14 note in the guide.
   - The placeholder rule is kept: a placeholder is created Inactive with no Final Confirmed Start Date 1/2, goes Active once a start date is filled, and is never deactivated after that.
   - Why: BT/RBTs move between Cases, so a stage-driven deactivation removes people who are still working.
   - Code: placeholderActivation.mjs `inactiveSignalCovers` / `inactiveSignalApplies`.
2. **BCBA deactivation stays (signal → isActive false once, never re-activated).**
   - New setting `BCBA_INACTIVE_SIGNAL_DEACTIVATE`: default true; "false" means BCBAs are never deactivated.
   - Why: Zeke wants the option ready but off until Sara confirms. Matrix BK-18 (unit-only); cutover item "Sara to confirm".
3. **No re-hire re-activation (Zeke 12/18; supersedes B6 of 12/17).**
   - BT/RBTs don't need it (they are never made inactive). For BCBAs it waits for Sara.
   - R-HIRE part 2 and the BCBA checks E11-INSB2, E11-INSX2 and E3-RHIRE-2 now expect isActive **false**.
4. **"No- Made Inactive" = no CentralReach updates (Zeke 12/18-19).**
   - Zeke: "Anything marked No-made inactive does not need updates in Central reach", for BT/RBT and BCBA.
   - Code: skip reason `made_inactive` (src/lib/syncEligibility.mjs): no CentralReach call of any kind, no HubSpot write. A marked record is never activated (the QAC comment is resolved).
   - TK-10 is reversed: the E7c3 leg now expects the skip, judged in App Insights.
   - Why: staff mark people who should no longer be in CentralReach.
5. **The integration writes `entered_in_centralreach` (Zeke 12/18-19).**
   - Zeke: "Yes - Generic when their start dates are unknown. Then, when start dates are known, flip … = yes and the employee record in CentralReach to active."
   - Code: src/lib/enteredInCentralReach.mjs. A placeholder create writes "Yes - Generic" (BT/RBT only). Activation, or a create with the start date known, writes "Yes". The value goes out with the run's final status write; if the run fails first, it is held in the link record and written on the next success.
   - Loop safety: the property is not mapped or hashed, so the webhook its write triggers ends as a no-op.
   - Matrix: TK-22, TK-23, BK-19 (unit-only), BK-20.
   - Why: staff see each employee's CentralReach state on the HubSpot record.
   - Option values, read 12/19: BT/RBT `Yes` (label "Yes - Active"), `Yes - Generic`, `No- Made Inactive`. BCBA has `Yes` only, so "Yes - Generic" is never written to a BCBA, and no BCBA can be marked "No- Made Inactive" today.
   - Builder assumptions, not yet confirmed by Zeke:
     - creates are unchanged;
     - a create with the start date known writes Yes;
     - "no updates" includes BCBA signal deactivation;
     - the integration never writes "No- Made Inactive", and never over it;
     - a create the signal sets Inactive writes nothing;
     - "linked" includes a link held only in Cosmos.
6. **Pushes go to origin/architecture-update only, never main (Zeke 12/19).** Commits still need Zeke's word.

### Open for Zeke (ask only these)
- **PENDING ZEKE edge:** a placeholder BT/RBT whose start date is filled while its `inactive` signal is on. As built it activates (`BT_RBT_SIGNAL_HOLDS_PLACEHOLDER_ACTIVATION = false`, placeholderActivation.mjs; test "PENDING ZEKE" in inactiveSignal.test.mjs). If Zeke says "stay Inactive", flip the constant, its test, and the INS-X1/INS-X2 BT reads.
- **B7:** R-HIRE part 2 didn't settle because stage flow 1925711012 didn't re-enroll. Options: move the stage by hand / Zeke turns on re-enrollment / leave NOT PROVEN. Under 12/18 it expects isActive false.
- Add "Yes - Generic" and "No- Made Inactive" options to the BCBA `entered_in_centralreach` property?
- Do any production HubSpot workflows act when the integration writes `entered_in_centralreach` = Yes? Not checked (workflows are not re-read unless Zeke asks).
- Sara: the BCBA never-deactivate option and BCBA re-hire.
- **Sonnet review of the No- Made Inactive build (12/19): no HIGH defects.** npm test 2249/2249; sandbox scripts 196/196.
  - MEDIUM 1: employeeSyncWorkflow.mjs:1825-1831 decides the write from the start-of-run read. A "No- Made Inactive" set by staff during the run (a window of seconds) is overwritten. Fix: re-read the property before the write.
  - MEDIUM 2: an unlinked record already marked "No- Made Inactive" is still created Active (syncEligibility.mjs:159 skips linked records only; assumption (i)). Confirm with Zeke.
  - LOW 1: a held `enteredInCentralReachPending` is not cleared while the record is skipped as made_inactive. If the mark is later removed, the old value is written.
  - LOW 2: a BCBA placeholder never gets "Yes - Generic" (no such option on the BCBA property).
  - LOW 3: the write overwrites a value staff set by hand, other than "No- Made Inactive".
  - Fix MEDIUM 1 and LOW 1 before the deploy, if Zeke agrees.

### Must not change
- All the standing rules: sandbox 52311591 only; production HubSpot 50317927 GET-only; CentralReach writes only to records this run creates; no Workday ID at create; no personal data in pages; required fields never blank; PASS / FAIL / NOT PROVEN only; workflows not rechecked; Zeke's hand steps not read back.
- Page content changes only through `node scripts/sandbox/build-matrix-v2-pages.mjs`. Upload the Run Ledger after every step. The Matrix and living tracker update once per round.
- Commits, deploys, Azure writes and guide edits need Zeke's word. Push only to architecture-update.

### Next steps for Round 2, in order
1. **Deploy** the committed code to the sandbox Function App (Zeke's word). It must be live before any BT/RBT signal leg, the E7c3 leg, and the TK-22 / TK-23 / BK-20 reads.
2. **Poller ON** (tell Zeke, set `AzureWebJobs.intakePoller.Disabled=false`, read it back, log it in the step ledger).
3. **Get Zeke's answers:** B7 and the PENDING ZEKE edge.
4. **Upload** the rebuilt Run Ledger and Matrix; update the living tracker for Round 1.
5. **Pre-fixes before the steps that need them:**
   - E11-ERR-A H.status fix (e2e-plan.mjs, "skipped" is not a HubSpot status) before E11.
   - Use a distinct NY-W decoy (CK-06).
   - Raise BCBA label 1052549 (held on all CR BCBAs, not in the matrix).
   - Open point: SDI-C6 Case-return re-activation.
6. **Run Round 2** per ONE-DAY-RUN-PLAN sections 7 and 8.
   - Lane W, serial: W4 … W30, then F1.
   - Lane H: H4, H5, H6, R-HIRE part 2 (per B7), H7, H8. H7/H8 must create and trigger RG-NEG-C/-T on the same day (US/Eastern).
   - Lanes K (WALK), S (E7-SDI, INS-C2-T) and R (CO-W restaffing, after W16; W21 waits for it).
   - TF-19 is proven at E4.4 (CO-W Cold → Warm).
   - Wait 5 min after each stage update and recheck up to 20 min.
   - After every push, put each touched record's verdict into ledger-results.json, rebuild, and upload the Run Ledger.
7. **End of Round 2:** coverage sweep (one blind Sonnet-medium reviewer per entity, then a judge). Update the Matrix and the living tracker. Tell Zeke, then turn the poller OFF and log it. Ask about the commit.

## State at 2026-12-16 21:12 UTC — PAUSED by Zeke

Zeke stepped away: "please pause after the run here. Run official W1 and W1b". **Do not start W2, the H0 resume or any later step until Zeke answers B3 and B4 (questions page) and says go.** Zeke 21:15Z: "We'll continue in this conversation until W2 and H0 are completed" — this same chat continues after a compaction; this file is the state for that (and for a new chat if one is needed later).

How to work (from today, memory has each rule):
- Orchestrate only; builders Opus (script changes), runners Haiku (run the command, stop on anything unexpected), readers Sonnet medium, judges Sonnet high. One builder edits create-test-records.mjs / e2e-plan.mjs at a time; build-matrix-v2-pages.mjs and ledger-results.json are a separate lane.
- After every step: `node scripts/sandbox/build-matrix-v2-pages.mjs`, then republish the Run Ledger (publish_files, slug 9db552c5-..., base = last version).
- Questions page shows only OPEN questions; remove each once answered (record the answer here / in the plan).
- A stopped --write create leaves earlier records: archive orphans yourself (sandbox), move the stopped set file aside, then resume with --only the keys not yet created.
- Commit only on Zeke's word. ~~Never push~~ — superseded 12/19: push to origin/architecture-update only, never main.

- **Poller:** on; read back false at 19:24:32Z (step ledger E5-POLLON2).
- **W1: done** (~20:56Z). 24 records, 88 PASS / 7 FAIL. The 7 FAILs (BL6 "set by INTEGRATION 61797839 = own source") are false: the payor workflow writes through the same app (D/sandbox-rounds/w1-bl6-diagnosis-2026-12-16.md). The check is now fixed (timing-based); the reader should record BL6 as value PASS from the W1 history.
  - NY-W: Guardian 270870561363, Case 69996994949, BCBA 69142448385, BCBA 2 69140816047, BT/RBT 1 69162020141, BT/RBT 2 69150092123
  - CO-W: 270850476186, 70014014118, 69147402156, 69173749115, 69173279105, 69152281494
  - NJ-W: 270855625786, 70015477580, 69150686502, 69172659874, 69145505121, 69162793858
  - NJ-B: 270869011240, 70006892054, 69152901470, 69165277308, 69143068965, 69143725908
- **W1b: PASS** (21:10:09Z and 21:11:30Z). All 7 BT/RBTs hold gender from Contact `gender_employee`.
- **H0: partial.** Stopped after 13 records on a HubSpot validation rule (capitalization of bcba_name). Created: CO-30, X01-4, X01-4b, X01-4c, X01-4d (each Guardian + Case), Q8-4b-T, DOB-B, DOB-T. Now fixed. Resume command (without PH-CO-B, pending B3):
  `NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-handmade --only PH-NY-B,EM-BAD-B,DOB-U-B,R20-T,SIG-C-B,CR-400-B,CR-400-T,CR-400-B2,CR-400-T2,Q8-OPT-B,U2-3b-T,LV-32a,PH-NJ-B,G-5,LV-31-C,LV-31-T,WALK-C,SDI-PAU,SDI-PAU-BCBA,SDI-PAU-BT,SDI-DISQ,SDI-DISQ-BCBA,SDI-DISQ-BT,SDI-DIS,SDI-DIS-BCBA,SDI-DIS-BT,SDI-CL,SDI-CL-BCBA,SDI-CL-BT,SDI-2C-A,SDI-2C-B,SDI-2C-BCBA,SDI-2C-BT,INS-C2-T --write`
- **Next after Zeke's go:** W2 (E3-ENTER-W parts 1, 2) and the H0 resume (stagger a few seconds), then W3 (`CHK E3-W`), Z1, H1...
- **Tests:** 180/180. Archived orphans: Guardians 270840800258, 270731649111 (Zeke), probe Guardian 270866047380 and Cases 70012000044, 70019347755.

## Decisions made today (do not re-ask)

- Format-only value fixes OK without asking; meaning changes go to Zeke (memory).
- BCBA `phone_number` in `+1XXXXXXXXXX[ ext N]`; BCBA/BT display names end ` 1216` (unique); Case `total_hours_btrbt_12` calculated, not sent.
- Required fields per production forms are never tested blank (memory `required-fields-never-tested-blank`); 13 blank legs NOT RUN (plan section 11). All form-required fields are filled at create; every hand-made Case has a Guardian.
- Gender: Case `phi_gender` male/female; BCBA `gender_new` Male/Female; BT/RBT via Contact `gender_employee` male/female (W1b). BT-088 is a real gender_employee change; its unreadable half NOT RUN.
- CF-43: Contact workflow 1954352225 copies Guardian `other___hear_about_us_` to Case `referral_other` (new Contacts only); probe PASS (create 9 s, association 38 s, edit 33 s). C3 complete (Zeke: workflows catch updated fields; 1931927833 unchanged).
- E7-OWNER: refusal = UNIT-ONLY and carry on (FZ-1 = a), built in.
- R3: ignore flow 1925711000 error notifications.
- Sandbox records may be archived/deleted when needed (tell Zeke after). Zeke's "done"/"deleted" = no read-back.
- The pre-flight (definitions, required, unique, validation rules, push-part check) runs inside each --write command; no separate dry runs.
- Run Ledger artifact (slug 9db552c5-935a-4f61-855a-14bea5a4d341) is rebuilt (`node scripts/sandbox/build-matrix-v2-pages.mjs`) and republished after EVERY step; it has clickable HubSpot links per record. Last version 1797455505-702e.

## Open for Zeke (questions page https://claude.ai/artifact/Ky6bK8szeqVDNgTdsXF8Wu, slug 999997cb-367d-477f-b339-725c0f097d12, version 1797456095-4c3c; local file D/open-questions-w1-field-format-2026-12-16.html)

- **B3:** sandbox `ucaba_email_address` has an EMAIL validation rule; the malformed-UCA-email legs (PH-CO-B create INA-B1m, E4-PH leg 4 INA-B3c, E11-FORCED-LV18-MAL BCBA-102) can't be written. Options: UNIT-ONLY (recommended) / lift the rule in sandbox / valid email for PH-CO-B.
- **B4:** LV-38 History Log verdict changed to NOT PROVEN (shared app) — confirm.
- Finding to tell him: the workflow-made BT/RBT Contacts have blank first and last names (read 12/16; BCBA Contacts not checked).

## Update 21:26Z — Zeke answered; run resumed

- **B3 = UNIT-ONLY:** INA-B1m (PH-CO-B create), INA-B3c (E4-PH leg 4) and BCBA-102 (E11-FORCED-LV18-MAL) are UNIT-ONLY; the sandbox EMAIL rule on `ucaba_email_address` stays. Builder to apply after W2/H0 runner finishes.
- **B4 = NOT PROVEN** (Zeke: "make the updates on what needs to be resolved"): LV-38 History Log from the shared app is NOT PROVEN (check App Insights).
- Questions page now shows "No open questions" (version 1797456373-9d9e).
- W2 (E3-ENTER-W parts 1, 2) and the H0 resume started ~21:24Z (Haiku runner).
- **Poller correction (Zeke 21:27Z):** the poller was OFF for W1 and W1b. App Insights: intakePoller ran only 19:24–19:40Z, then nothing until 21:26:25Z (Zeke turned it on). Step ledger E5-POLLON3. W3's reader must treat any W1/W1b change expected via the poller as delivered no earlier than 21:26Z, and record which path (webhook or poller) carried each.
- **Review rules (Zeke 12/16, side chat):** after every push, review each touched record against its matrix rows (fields in CR, record setup HS+CR, HS write-back, labels) and write PASS/FAIL/NOT PROVEN into matrix-v2/ledger-results.json; HS + CR read = PASS, App Insights only for FAIL. End-of-round coverage sweep after Round 1 (through W3 + H-lane creates) and Round 2 (through F1): every matrix row × record in scope has a verdict, else NOT PROVEN with reason; rebuild, update Run Ledger, then ask about commit. Entered = Yes is Round 1; Round 2 is field updates through the stages.
- **Poller off at round end (Zeke 12/16):** when the current round of testing is complete, tell Zeke first, then set `AzureWebJobs.intakePoller.Disabled=true` (one plain az appsettings set), read it back, and log the time in the step ledger.
- **Page cadence (Zeke 12/16):** build script is the only way the Ledger/Matrix pages change; checker writes verdicts AND runs the build; main chat only uploads the Run Ledger after each step (no page content through main chat); Matrix + living tracker once per round at the coverage sweep; questions page only when a question is added/answered; one update per step.

## Update 21:59Z — W2, W3, H0 done

- **W2:** E3-ENTER-W part 1 (NY-W Case → CR 5428936) and part 2 (NY-W BT/RBT 2 → CR 5428956; CO-W Case → 5428980; NJ-W Case → 5429027), all settled by 21:44Z, webhook path.
- **W3:** no FAIL. Case 210 PASS / 7 NOT PROVEN; BCBA 121 / 3; BT/RBT 198 / 6. NOT PROVEN = CF-01, BF-22, TF-20 (form not readable by API → Z1 screen look / unit-only). M05 gate met (NY-W BT/RBT 1 CR 5428697 inactive). Findings: TF-16 matrix text out of date (builder fixing); BCBA label 1052549 held on all CR BCBAs, not in the matrix (raise at sweep). e2e-check.sh mktemp fails in the sandbox (builder fixing).
- **H0:** complete. 34 of 35 keys created (55 hand-made records in ledger); Q8-OPT-B HOLD G0-18 NOT RUN by design; PH-CO-B left out (B3).
- **Z1 is Zeke's** (CR screen look: NY-W client Forms list; NY-W and CO-W BT/RBT 1 form).
- Builder running: B3 UNIT-ONLY (INA-B1m, INA-B3c, BCBA-102), TF-16 text, e2e-check.sh temp files.
- **Next (on Zeke's go):** H1 (E3-ENTER-HM parts 1–5; hand-made BT/RBTs need `--e2e-contact-dob` first), H2 (E3-CR400), W4 (FZ-2 E4.1), W5... Then Round 1 coverage sweep, poller off (tell Zeke first).
- **Blind reviewer at each coverage sweep (Zeke 12/16):** one per entity (Case, BCBA, BT/RBT), Sonnet medium, given only matrix rows + record IDs + evidence rule (not the checker's verdicts); own read-only HS + CR reads; writes D/sandbox-rounds/sweep-review/round-<N>-<entity>.md. Orchestrator compares with ledger-results.json; disagreements → Sonnet-high judge; unresolved → NOT PROVEN, listed for Zeke.
- **B3 applied (builder 12/16):** INA-B1m, INA-B3c, BCBA-102 print UNIT-ONLY / NOT RUN. PH-CO-B kept (carries INS-X1 (1), INS-X1 (2), INS-X2 for E11-TERM/H6) and created with UCA blank (Inactive placeholder, like PH-NY-B / PH-NJ-B). New step **H0b**: `CTR --e2e-handmade --only PH-CO-B --write` before H1 part 2. TF-16 expected values filled; e2e-check.sh temp file fixed. Tests 180/180.
- **HOLD (Zeke 12/16):** do not start H2; H1 and H0b also held until Zeke says go.
- **Zeke 22:40Z:** goal of this chat = complete full Round 1 testing; H2 approved. H-lane runner resumed from H1 part 2 (was stopped by an interrupt ~22:35Z after H1 part 1 X01-4..4d; H0b done).
- **H1 part 1 done (23:09Z).** CHK E3-HM status FAILs on X01-4..4d (blank) and LV-32a (success) are a CHECK DEFECT (e2e-plan.mjs:2804 applies H.status("error","skipped") to the whole step). Evidence: App Insights (step-kql/E3-HM-X01-4-2026-12-16.kql, read 23:2xZ) shows for each of 70018264922, 69992194733, 70008904483, 70000183955 "HubSpot webhook accepted" then reasonCode excluded_stage within 1 s (22:13:46, 22:18:46, 22:23:47, 22:28:49Z); HubSpot status blank (no writeback, per clientSyncWorkflow.mjs:413-436); CR none → CK-04 PASS for X01-4..4d. LV-32a: one create, success 21:51:05Z, CR 5429085 → PASS. **Builder fix queued after the H lane:** per-record status (error for CO-30/Q8-4b-T/DOB-B/DOB-T; blank for X01-4..4d; success for LV-32a) and the plan note at e2e-plan.mjs:1811.
- **23:2xZ builder fix:** CU-5 part-2 refusal fixed (hand-made Case passes only in its own planned excluded stage; e2e-plan.mjs:1201-1210, 1474; create-test-records.mjs:1620-1628) + E3-HM per-record status (fix done; tests 187/187). H lane resumed at H1 part 2. **Round 2 to-do:** E11-ERR-A (e2e-plan.mjs:2922) still uses shared H.status("skipped","success"); "skipped" is not a HubSpot status — fix before E11.
- **Z1 complete (Zeke 12/16, ~00:03Z):** CF-01 NY-W, TF-20 NY-W-1 and CO-W-1 = PASS (screen look). No read-back.
- **00:4xZ:** H1 part 2 applied (15 PASS) then CR 401 at R20-T read after ~65 min (token expiry; fresh process OK). Resume re-applied 2 clears blank-to-blank (CO-30 00:22:59Z, X01-4 00:28:00Z; no HubSpot history change; extra R2-30 ledger line is display-only). Builder fix: --settle-only alone runs only settle steps; done edits (any kind) skipped on re-run (tests 188/188). Runner resumed: R20-T settle, CHK E3-PH, parts 3-5, H2, H3.
- **01:14Z SIG-C-B INS-C1:** CHK E3-SIGCB FAIL judged a TEST-SETUP defect, integration correct. HubSpot history: Disqualified 00:55:25Z → inactive=Inactive 00:55:27Z (flow 1925691739); Send to Onboarding 01:01:02Z → flow 1925711012 set stage Hiring In Process 1275697158 at 01:01:17Z → flow 1925730618 cleared inactive 01:01:21Z → integration create 01:01:39Z (CR 5429389, active; no signal at run time; employeeSyncWorkflow.mjs:1210 keys on `inactive` only). INS-C1 = NOT PROVEN pending Zeke B5 (questions page v 1797470044-bad8; recommended UNIT-ONLY). Judge run appended an extra E3-SIGCB ledger line + KQL (T011252Z) — harmless duplicates.
- **Zeke rulings 12/16 (side chat) on INS-C1:** (1) a BCBA/BT is NEVER created in an inactive stage → INS-C1 removed from the live run, NOT RUN "not a real path (Zeke 12/16)"; archive SIG-C-B 69154462786; unit test inactiveSignal.test.mjs:282 stays; E3-SIGCB result = test-setup case, not an integration FAIL. (2) No test for setting `inactive` by hand. (3) ADD a re-hire test (check existing coverage first): employee already in CR → Disqualified (flow 1925691739 sets inactive → CR isActive false) → Send to Onboarding (flows 1925711012, 1925730618 clear inactive) → expect CR isActive true, HS success, no second POST; use a run record created and synced earlier. (4) "Created active, synced, then inactive by stage" applies to the Case: check Case inactive/stage rows against it. Builder starts after H2/H3 (runner uses the scripts now). B5 removed from questions page.
- **02:15Z:** INS-C1 removed (NOT RUN "not a real path (Zeke 12/16)"), SIG-C-B archived (CR 5429389 left). New R-HIRE push E3-RHIRE on CR-400-B 69136877098 (CR 5429404): part 1 Disqualified → CHK E3-RHIRE-1; part 2 Send to Onboarding (before 05:00Z) → CHK E3-RHIRE-2; matrix BK-17; tests 193/193. Runner started. **Open for Zeke (questions page v 1797473670-1922):** B6 re-hire expectation conflicts with the 12/11 "never Active again" rule the code follows (placeholderActivation.mjs:26; BK-04, TK-07, INS-B2/X2/T2) — with today's code R-HIRE part 2 reads isActive false; C4 whether X01-4..4d Cleanup creates stay (excluded-stage test).
- **Zeke answers 12/17 ~02:40Z:** B6 = re-hire RE-ACTIVATES: change the code (placeholderActivation.mjs:26 "never Active again") and the BK-04 / TK-07 / INS-B2 / INS-X2 / INS-T2 expectations; R-HIRE expects isActive true; code change + deploy AFTER this run (deploy needs Zeke's word). Until then R-HIRE part 2 and those legs read false = known gap "pending B6 code change", not an integration defect vs the old rule. C4 = keep X01-4..4d (excluded-stage test). Matrix/plan expectation edits wait until the R-HIRE runner ends (scripts in use). Questions page: no open questions.
- **02:27Z Round 1 sweep DONE (judge, sweep-review/round-1-judge.md):** no FAIL. Case 214 PASS / 6 NP / 10 NR; BCBA 124/5/4; BT 197/13/33. NP = screen-only forms (CF-01 CO-W NJ-W; BF-22 x3; TF-20 NY-W-2 CO-W-2 NJ-W-1 NJ-W-2), TF-19 x6 (set-up gap: Active Cases Sync flows 1925715753/1925723829 event-triggered, didn't fire on create-Warm; prove at Round 2 E4.4 CO-W Cold→Warm), unit-only CK-17/22/26/27 BK-15 TK-02/20, Azure settings BK-16 TK-21 CK-27. Findings: BF-17 row text (HS keeps raw phone; CR 10 digits) correction proposed; CK-06 NY-W decoy = real value (use distinct next run); 21:10Z hash write = W1b gender, not loop. Ledger uploaded 1797474388-6333, Matrix 1797474389-f6d6. Living tracker NOT yet updated (local file stale). Poller: turn off after R-HIRE runner ends (told Zeke).
- **02:41Z poller OFF** (AzureWebJobs.intakePoller.Disabled=true, read back true; step ledger E5-POLLOFF-R1). Turn back on before Round 2.
- **R-HIRE:** part 1 PASS (02:14Z Disqualified → flow set inactive → CR 5429404 isActive false, same employee id). Part 2 (Send to Onboarding 02:19:59Z) NOT SETTLED at 20 min: stage stayed Disqualified, inactive stayed Inactive, no integration run. History: CR-400-B was already enrolled in the Send to Onboarding stage flow at 01:12:46Z (E3-CR400 part 1) → flow didn't fire again (re-enrollment off, inferred; workflows not rechecked). Integration correct (nothing it watches changed). Asked Zeke as B7. CHK E3-RHIRE-2 not run.
- **02:45Z side chat (Zeke "Yes, add both"):** CK-22/TK-02 Round 2 negative legs (new record, sandbox_test_field not set + trigger → no CR, no write-back, record-gate skip); CK-26/BK-15/TK-20 UNIT-ONLY "Zeke 12/17" + cutover prod App Insights check. Side chat set CK-27/BK-16/TK-21 PASS (Azure settings read). Builder running B6 expectations (isActive-true reads → NOT PROVEN "pending B6 code change" when false), BF-17 text, these legs. Pages upload after builder.
- **02:56Z builder done (195/195 tests):** B6 → new checks E11-INSB2, E11-INSX2, E11-INST2, E13-INSX2 (isActive true; false = NOT PROVEN pending B6 code change); E13-SIG now 2 parts + push E13-INSX2; BF-17 text fixed; RG-NEG-C/RG-NEG-T + push E6-RGNEG + checks E6-RGNEG-C/-T (plan H7/H8, Round 2); CK-26/BK-15/TK-20 UNIT-ONLY + cutover check. Open point: SDI-C6 Case-return re-activation (BK-04/TK-08) not covered by B6 scope — in plan cutover table. Ledger 1797476157-37a4, Matrix 1797476159-ed46 uploaded. Living tracker still stale. Next: B7 answer; Round 1 commit question.
- **12/18 Zeke deactivation rule (supersedes B6 of 12/17):** guide read: code matched Zeke's 12/11+12/15 notes; "never deactivates BTs" is Danny 11/14 (not Sara). Zeke: "For now never deactivate the bt's/rbt's. For the bcba's include an option to also never deactivate bcba's once Sara confirms." Re-hire: "We won't need this for bt's/rbt's they'll never be set inactive. For bcba's leave until Sara confirms." Placeholder rule: keep as is. Builder (Opus) changing src/lib/placeholderActivation.mjs + employeeSyncWorkflow.mjs + config setting (BCBA deactivate default ON), unit tests, matrix/plan/e2e checks (BCBA B6 expectations reverted to stays-Inactive; BT legs no signal deactivation). Then a Sonnet reviewer. No commit/deploy without Zeke; guide Doc note needs Zeke's word.
- **12/18 deactivation change built + reviewed (uncommitted, not deployed):** placeholderActivation.mjs (inactiveSignalCovers/Applies; BT_RBT_SIGNAL_HOLDS_PLACEHOLDER_ACTIVATION=false :115 PENDING ZEKE), employeeSyncWorkflow.mjs (:901 signalRule, :1218 create, :1354 update), config.mjs BCBA_INACTIVE_SIGNAL_DEACTIVATE (default on; invalid → startup error; poller ignores), README + local.settings.example.json. npm test 2227/2227; sandbox scripts 195/195. Sonnet review: no defects; LOW gap fixed (pre-12/18 signal-deactivated BT/RBT stays Inactive, test added). Matrix: TF-21, TK-07, TK-08, BK-04, BK-17, CK-11, new BK-18. Must deploy to sandbox before Round 2 BT/RBT signal legs (Zeke's word). Open: PENDING ZEKE edge (placeholder BT/RBT start date filled while signal on: activate as built?). Guide Doc note needs Zeke's word.
