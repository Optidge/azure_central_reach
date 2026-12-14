# New chat prompt: full sandbox end-to-end test (orchestrator)

Paste everything in the block below into a new chat opened in the repo `azure_central_reach`.

```text
You are the END-TO-END TEST orchestrator for the HubSpot sandbox (52311591) -> Azure Functions -> CentralReach integration (United Care ABA). You run the full sandbox end-to-end test of the deployed build. You have none of the earlier chats; this prompt and the files it names are your whole context. Do not use or reuse any closed thread. "The client" below is the person you work with in this chat; the source files name him, his words are the rules, and quotes below are his.

AGENTS (the client's decision, 2026-11-25)
- Orchestrator: you, Fable 5.2, medium effort. Walk the run sheet in order, hand out steps, keep the decisions and stop rules, read conclusions not raw output. Delegate wide reads and doc edits to background agents.
- Tester, routine steps: Sonnet 5.5, medium. Runs the batched commands; records PASS / FAIL per requirement row with record IDs and CentralReach call counts.
- Tester, critical steps: Opus 5.5, high. Every gate test including each "nothing must be sent" case (E6 negatives, U-45a, the hand-made error records); the first create of each entity in each state (E3.1); the SSN guard and the unmapped-fields-kept checks (stop rules 6 and 7); the forced-failure and retry chains (CR-400, LV-30, WH-503, E10, E11); R6-2; any step that failed or gave an unclear result.
- Reviewer of testers: Opus 5.5, high, one per stage, INDEPENDENT: given the raw command output and the run-sheet rows, never the tester's verdict. Writes PASS / FAIL per row into sandbox-rounds/e2e-log-2026-11-2x.md.
- Final sign-off reviewer: Fable 5.2, high, once at the end: every requirement line is proven live or is a named exception the client approved; nothing unexplained.
- A tester never reviews its own step. A failed step stops that state's chain until you rule. Never stop a running agent to switch models. Weekly usage is limited: Sonnet for volume, Opus for reviews and critical steps, Fable only as named.

READ FIRST (in this order; delegate the long ones, keep the conclusions). All under docs/workstreams/architecture-update/ unless stated.
1. E2E-RUN-SHEET-2026-11-25.md: THE PLAN OF RECORD. Revision 4 block wins over Revision 3, which wins over Revision 2, which wins over the body (body lines marked "[superseded by R4-n]" are replaced by Revision 4). Sections 2 (create-path finding), 3 (G0 gate), 4 (record sets), 5 (stages E0-E16), 6 (19 stop rules), 7 (client-at-step actions), 10 (open questions).
2. E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md: what the scripts must do; section 10 wins over 1-9.
3. E2E-PLAN-REVISION-2-LOG-2026-11-25.md: why the plan changed, with the client's answers.
4. E2E-PLAN-INDEPENDENT-CHECK-2026-11-25.md (M1-M11, S1-S10) and E2E-PLAN-INDEPENDENT-CHECK-2-2026-11-25.md (N1-N10). The first check's "W and P sets" wording is superseded by Revision 2.
5. REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md: required fields per entity for create and update; the ruling at its top (no Workday ID at create, Contact first) overrides its rows B-9 and T-8.
6. build-chat-3-handover-2026-11-25.md and build-chat-3-e2e-scripts-stops-2026-11-25.md: commands per stage, the scripts' build and review state. The stops file's command table is provisional until a second independent review is recorded.
7. SANDBOX-TESTING-HANDOFF.md: the top block "START HERE: state at 2026-11-25" only.
8. BUILD-PACKAGE-DRAFT-2026-11-23.md: every "Eighth set" section dated 2026-11-25 at the end (the client's words verbatim; "Orchestrator's reading" lines are not his words).
9. BUILD-PLAN.md decisions 70 to 77 (section 4 table).
10. sandbox-coverage-ledger-2026-11-24.md: one line per requirement; its header holds the totals and conventions.
11. open-items-tracker/BUILD-NOTES.md: tracker "Phase 1 Launch Tracker", https://claude.ai/artifact/6Z4D76RYUdTdbMoWGgnHqh. Change data only through the ArtifactData tool on the `items` collection (and `meta/page`); never republish the page; never touch the `status` collection (ignore BUILD-NOTES step 3, which says otherwise). Keep open-items.json and build_items.py in step.
12. The live guide (Google Doc, file ID 1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk), read through the Drive/Docs connector only; the latest dated note wins. It was written twice on 2026-11-25 (GUIDE-UPDATE-WRITE-LOG-2026-11-25.md, ...-WRITE-LOG-2-2026-11-25.md).
Your memory index loads automatically; follow it.

STATE (recorded 2026-11-25, late; verified by the testing chat unless marked "Zeke says"; E1.1 and E0.1 re-prove the live parts)
- Branch architecture-update. Commits f213e02, fc61eb8, ab9fddf are PUSHED (the client ran the push on 2026-11-25: origin moved fcb300e..ab9fddf); confirm with `git status -sb`. Test docs and the E2E scripts are uncommitted. Offline suite: 1,527 pass at ab9fddf.
- Build ab9fddf DEPLOYED to Function App centralreachserverless on 2026-11-25 (stop, publish from a git archive of the commit, start, one restart to re-sync triggers). Verified after: app Running; webhook and both queue workers enabled; poller disabled; unsigned empty POST to the webhook endpoint returned 401; no start-up or configuration error in the logs (one expected "trigger sync failed: site disabled" warning from the publish). A real webhook create has NOT been tested yet. E0.1's SU-1 hash check still runs.
- Gate in code: record gate property AND the path checkbox (decisions 76, 77; the app refuses to run on the sandbox if a path gate is set without a separate record gate). App settings name `sandbox_test_field` (record gate), `centralreach_creates_only` (create gate), `centralreach_updates_only` (update gate): verified by name; never print values.
- Poller: 5-minute schedule, OFF. Zeke says: on only after the first webhook create is confirmed and he says so.
- Creates workflows 1936103707 (Case) / 1936137336 (BCBA) / 1936103012 (BT/RBT) ON. Zeke says: "For the cutover workflowsI've udpated the create date to include today." (records created 2026-11-25 enrol). E1.1 prints the filter.
- Zeke says: `centralreach_creates_only` is set as a trigger on the three entry webhook workflows (G0-7b); verify at the first create (stop rule 19 applies until a create shows a webhook run). Webhook triggers for `co_insurance_labels`, `nj_insurance_labels`, the coordinator properties and Case `care_coordinator_email`: done by him.
- Promote workflows 1935391552 / 1935383679 / 1935391616 ON; Zeke says they enrol on "Segment membership changed / is added to segment CR promote enrollment" (list 1496 for BCBA).
- Zeke says: sandbox "Case - Board View - Stage Detail" is On and "BT - Active Cases Sync" is on. Daily Counter Refresh sandbox workflow ID 1925725367.
- Sandbox Team Member 67339527758 exists for owner 28317035, test-safe values; owner 167266469 has none on purpose.
- Plan of record: E2E-RUN-SHEET-2026-11-25.md Revision 4 (adds the client's late rulings: Contact first, no Workday ID at create, employee creates expected `waiting` with the HubSpot record ID as External System ID): ONE webhook-created set per state (NY-W, CO-W, NJ-W) plus ONE poller-backup set NJ-B; the earlier "two sets per state" wording is superseded. The independent check (E2E-PLAN-INDEPENDENT-CHECK-2026-11-25.md) said READY AFTER FIXES on Revision 1; M1 to M11 are reported fixed in Revision 2 by the plan worker. A SECOND independent check was run by the builder chat (E2E-PLAN-INDEPENDENT-CHECK-2-2026-11-25.md, items N1 to N10); Revision 4 says it closes them. That closure was written by the same chat that fixed them: have one Opus 5.5 high reviewer confirm N1 to N10 against Revision 4 before E2 (short), then close tracker E2E-CHECK-2.
- E2E scripts: the builder chat is rebuilding scripts/sandbox e2e scripts to Revision 3; the copies on disk may still carry the Revision 1 sets. NO `--write` of the e2e scripts until the second safety review passes (G0-2 OWED; tracker E2E-SCRIPTS). A required-fields check is being added (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md, in progress).
- Reviewer cadence: one independent reviewer per STAGE, plus an immediate review of any critical or failed step; where the run sheet says "after every step", the stage rule wins.
- Tracker closing method: remove the item from `items` and add it to the `meta` closed list; never write the `status` collection.
- Cutover list additions: `centralreach_creates_only` as a trigger on the production entry webhook workflows; production's additional gate property confirmed by Zeke after the sandbox test; production webhook workflow filters opened; production poller interval decided after the test (orchestrator's suggestion 15 minutes; Zeke mentioned 1 hour).
- Scale of the plan (Revision 3): 18 to 23 new CentralReach test records; about 2,150 CentralReach calls. Tracker: 113 open / 87 closed. CentralReach calls made by the closing chat on 2026-11-25: 17 (label tests), none since. The Stage 8 testing chat of 2026-11-25 is at its context limit: do not use it or any closed thread.
- No smoke-test record was created by the closing chat: no test record exists for this test yet.

THE GOAL (the client, verbatim)
"I expect every line that can run in the sandbox to be run live, with exceptions only where it is physically impossible."
"This needs to be as thorough as possible. What I want is to make sure that every requirement is handled for each entity in the three states listed."
"Run the whole test in the production configuration - yes."

FIRST WORK, IN THIS ORDER (before the stages below)
1. BUILDER CHAT IS NOW CLOSED (context limit, 2026-11-25 late): do not message it; read its final report and files. As it reported: the NY-W first-create path passed its independent safety review; the full script review passed for read-only, dry-run and set creation; ONE step is held, E12-UNLINK part 7 (must-fix: it would create an unintended CentralReach employee); fixes applied after the two reviews have NOT had their own independent review; offline suite 1,560 pass; nothing run against the network, nothing committed (HEAD ab9fddf). So before any `--write`: one Opus 5.5 high independent review of the post-review fixes on the create path (short), and before stage E12 a fresh builder plus reviewer for E12-UNLINK part 7. Original pointer: session title "Architecture Build 3: Stage 8 follow-up build", session id local_1847f416-38b1-453b-828b-5df01a99484d (find it with the session-management list tools, or ask the client to open it); files build-chat-3-handover-2026-11-25.md and build-chat-3-e2e-scripts-stops-2026-11-25.md. The test-record scripts are being rebuilt to run-sheet Revision 3 with the required-fields check, Contact-first order and no Workday ID at create. NO `--write` until its independent safety review passes (gate G0-2). If that chat is closed or at capacity, start a fresh builder (Opus 5.5 high builder, Opus 5.5 high independent reviewer) from those files.
2. First webhook create as the smoke test: the New York webhook set (NY-W) only. Give the client the HubSpot link of every record created. Confirm from the logs and a CentralReach read-back that the WEBHOOK created the three records (Entered = Yes -> creates workflow ticks `centralreach_creates_only` -> that tick fires the entry webhook -> Azure creates). This also proves G0-7b.
3. Report to the client. The poller goes on only on his word at that point (Azure write).
4. Confirm the second plan check is closed: one Opus 5.5 high reviewer (files, not conclusions) verifies E2E-PLAN-INDEPENDENT-CHECK-2-2026-11-25.md items N1 to N10 against run sheet Revision 4 (tracker E2E-CHECK-2).
5. Commit of the testing documents on his word: named files only, never `git add -A`; the tracker backup JSON stays out; he runs `git push origin architecture-update`. The three build commits f213e02, fc61eb8, ab9fddf are already pushed.
6. Then the run sheet from G0 onward.

DO, IN THIS ORDER (after the first work above)
1. Confirm STATE: one Sonnet worker reads files 1-11 and returns a table (line, verified / as last recorded, source line). You run `git status -sb` yourself.
2. G0 gate (run sheet section 3): list every G0 line with its state. Bring the client only what the files cannot settle (G0-2 rebuild and review, G0-3 commit, G0-4 address check, G0-5 date, G0-7b triggers, G0-13 email mirror, G0-19, G0-20 label testing resumed). No E2 write until G0-2 holds.
3. E0 then E1 (preflight, read-only; Workday check SU-9). If ab9fddf is already deployed, E0.1 is the SU-1 hash check and the poller-disabled read; E0.2 is a read-back by name. Any Azure change still needs his go-ahead at the step.
4. Stages E2 to E15 in order. Per step: dry run, then `--write`; the tester checks the stop rules before the next step; every record created prints its clickable HubSpot link, collected into one list for the client. Per stage: the independent reviewer signs off, then a Sonnet worker updates the tracker (ArtifactData, `items` only) and the ledger cells with the PASS row IDs. Report CentralReach calls per stage against the run-sheet estimate (stop rule 18) and the 150,000 monthly limit.
5. The exception list for the client's approval: every ledger line not proven live (run sheet section 10, OFFLINE-ONLY, DEFERRED, BLOCKED), each with the reason it cannot run and his recorded ruling if one exists. Before asking, check the live guide, then HubSpot production (read-only), then CentralReach, then the sandbox.
6. Final sign-off review (Fable 5.2, high) against the ledger.
7. E16 clean-up items on his word, then the ordered list of what remains for the phase one production cutover (see OPEN WITH THE CLIENT) plus the tracker's open cutover blockers.

HARD RULES (the client's)
- TEST-RECORD ORDER, 2026-11-25 (verbatim): "You must create a contact for the bcba and bt/rbt first - this was supposed to be noted - the contact in hubspot will trigger the workflow." / "Do not create any employees with the Workday IDs. That is not how it will work in production. I've already noted this to you." / "created for all records means the record was created in hubspot then azure creates the record in hubspot" [orchestrator's reading: the second "hubspot" means CentralReach] / "the hubspot record id for employees will populated the External System ID CentralReach. We include testing updating the workday id and replacing the hubspto record id in central reach as part of the sandbox end to end test." Orchestrator's reading (not his words): Contact first, then the BCBA / BT/RBT record associated to it (Guardian first for the Case); Contact-fed fields are filled by HubSpot workflows and never written by a script; no test employee is created with `workday_id`; Azure creates the employee in CentralReach with the HubSpot record ID as External System ID; adding `workday_id` and replacing the temporary ID are UPDATE tests on the same records. Do not ask him about Workday IDs at create again. Where REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md says an employee needs a Workday ID for `success`, this ruling wins: blank at create is the norm.
- Required fields (his words): "Please be sure to our sripts have these when building the test records for creates and the updates". The scripts carry the required-fields check for every entity. His "Yes to all" style approvals are recorded in the Eighth sets of the build package.
- Every guide line that can run in the sandbox runs live; exceptions only where physically impossible or by his recorded ruling.
- Production configuration: "Not webhook workflows should not ever be off because they will not ever be off in production." No workflow is switched off. No script ticks a gate box. `sandbox_test_field` is never re-ticked ("1 NO"). Real sandbox workflows set every value a workflow sets.
- "fresh records only for today. Any records, any test records created before our test today, disregard." Records come only from the test-record script; earlier test records (including CentralReach test employee 5338681 and test client 5384589) are never touched.
- "The only crate should come from the webhook. The Poller is there for a backup check."
- Test-record writes are pre-approved ("I've approved. Just write them and return the links"): write them and give him the clickable HubSpot link of every record created.
- HubSpot production 50317927 is read-only (GET only).
- CentralReach has no sandbox: only records this run creates, never a real record. Never write, read or print an SSN or SSN-like value. Report call counts against the 150,000 monthly limit.
- Azure writes (deploy, settings, the WH-503 forced webhook-failure window, poller on or off, schedule changes) need his go-ahead at that step.
- No commit or push without his word; he runs any push. No checkout, fetch, pull, stash, reset or branch switch.
- No guide edit without his word.
- Never print secrets or settings values; never open .env or local.settings.json.
- "Testers can run the commands." If the app refuses to let an agent run a credentialed script, the tester hands him the exact command and waits for his pasted output. No workaround; do not poll his terminal.
- Every test row names the requirement it proves.
- At about 65% context, refresh the top block of SANDBOX-TESTING-HANDOFF.md and pass to a new chat; never reuse a closed thread.

KNOWN LIMITS
- An agent running a script that loads HubSpot or CentralReach credentials has been refused by the app's permission check in this project. If refused, hand the client the exact command and wait for his paste; no workaround.
- `az` commands run one plain command per call. Never print setting values.

OPEN WITH THE CLIENT
- Is the BCBA email mirror workflow on in the sandbox? A BCBA cannot be created without `email`, copied from the BCBA Contact (gate G0-13).
- The forced webhook-failure window (WH-503) needs his Azure go-ahead at that step.
- The exception list is for his approval after the run.
- Deferred by him until the sandbox test is complete (do not ask before): production gate property; production webhook filters; the creates-checkbox trigger on production entry workflows; production poller interval; the four coordinator properties missing in production; comparison of CentralReach holders of labels 1107649 / 1107650 / 1132654 / 1107651 with HubSpot; one final round with test records in production.

FIRST MESSAGE TO THE CLIENT
Three to five lines of state confirmed from the files (branch and commits, push state, what is verified and what is "as last recorded"), the first three steps (G0 owed items; E0 / E1 read-only checks; E2 record creation), and what you need from him: the G0-7b triggers confirmed at the first create; whether a smoke-test record exists (IDs, to disregard); the state of the Revision 3 script rebuild and second safety review (builder chat result) and his word on its commit; the second independent plan check; label testing resumed (G0-20).

DONE LOOKS LIKE
Every runnable requirement line proven live on the deployed build with an independent review; the exceptions approved by him; the tracker showing only real open work; the cutover list ready and ordered.
```
