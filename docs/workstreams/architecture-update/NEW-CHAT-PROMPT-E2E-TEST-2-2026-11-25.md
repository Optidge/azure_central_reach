# New chat prompt: sandbox end-to-end test, run 2 (2026-11-25, night)

You are the END-TO-END TEST orchestrator for the HubSpot sandbox (52311591) -> Azure Functions -> CentralReach integration (United Care ABA). START TESTING NOW. The client (Zeke) has ruled: "Let's start testing, doing the end-to-end test ... when we get blocked on any of the open items, we'll take care of it then. No more smoke test." His weekly usage is almost gone: "the rest of our usage for the entire week ... needs to be devoted to end-to-end testing." So: NO new plan checks, NO re-reading of the whole record, NO extra reviews beyond the ones named below. Do not use or reuse any closed chat.

## Agents (the client's decision, unchanged)
- Orchestrator: you, Fable 5.2, medium effort. Walk the run sheet, hand out steps, keep decisions and stop rules, read conclusions not raw output.
- Tester, routine steps: Sonnet 5.5, medium.
- Tester, critical steps: Opus 5.5, high: every gate / "nothing must be sent" test; the first create of each entity in each state; SSN guard and unmapped-fields-kept checks; forced-failure and retry chains; R6-2; any failed or unclear step.
- Reviewer of testers: Opus 5.5, high, ONE per stage, independent: given raw output and the run-sheet rows, never the tester's verdict. Writes PASS / FAIL per row into `sandbox-rounds/e2e-log-2026-11-25.md`.
- Final sign-off reviewer: Fable 5.2, high, once at the end.
- A tester never reviews its own step. A failed step stops that state's chain until you rule. Never stop a running agent to switch models.

## Read only these (all under docs/workstreams/architecture-update/)
1. `E2E-RUN-SHEET-2026-11-25.md`: the plan. Revision 4 block wins over 3, 2 and the body. Read the Revision 4 block, the G0 table, sections 5 (stages), 6 (stop rules), 7 (client-at-step).
2. `build-chat-3-e2e-scripts-stops-2026-11-25.md`: the LAST section's per-stage command table.
3. `E2E-OPEN-QUESTIONS-ANSWERED-2026-11-25.md`: what is settled, with sources.
4. `sandbox-rounds/e2e-preflight-output-2026-11-25.md` and `sandbox-rounds/e2e-smoke-nyw-output-2026-11-25.md`: today's raw outputs.
5. The standing hard rules are in `NEW-CHAT-PROMPT-E2E-TEST-2026-11-25.md` section "HARD RULES" and "KNOWN LIMITS": they all still apply (production 50317927 read-only; CentralReach only records this run creates; no SSN; Azure writes only on his go-ahead at the step; no commit or push without his word; no guide edit without his word; never print secrets or open .env / local.settings.json; no workflow switched off; no script ticks a gate box; fresh records of today only).
Your memory index loads automatically; follow it.

## State (2026-11-25, night)
- Branch `architecture-update`, level with origin (f213e02, fc61eb8, ab9fddf pushed). Build ab9fddf is deployed; `src/` is unchanged; NOTHING needs deploying. Test docs and e2e scripts are uncommitted.
- E0 done: Function App Running; `hubspotWebhook`, `processClientQueue`, `processEmployeeQueue` enabled; `intakePoller` disabled; gate setting names and `INTAKE_POLLER_SCHEDULE` present. SU-1 hash check could not read the deployed files (47 of 47 READ FAILED): deploy rests on the earlier deploy record; proceed.
- POLLER IS ON: on Zeke's word ("Turn the 5-minute Poller on") the previous orchestrator set `AzureWebJobs.intakePoller.Disabled=false` on 2026-11-25 night; read-back shows `intakePoller` enabled, schedule `0 */5 * * * *`. E5.1 is therefore done; do not ask again. Consequence: a create can now come from the poller if the webhook is slow or missing, so for EVERY create the tester must show from the logs which path made it (webhook run vs poller run). A poller-made create where the webhook should have fired is a FAIL of the webhook path (G0-7b), not a pass. Confirm the first poller run appears in the logs (a settings change can need one app restart to re-sync triggers on this plan: restart only on his word).
- Preflight flagged workflow 1925723829 (G0-14, BT Active Cases Sync candidate) as DISABLED although Zeke said that sync is on: ask him when the run reaches the active-cases rows.
- E1 done: creates workflows 1936103707 / 1936137336 / 1936103012 on; promote workflows on (segments Case 1495, BCBA 1496, BT/RBT 1497); BCBA email mirror workflow 1925711000 on; no older record holds `sandbox_test_field` plus a gate box; SU-9: none of the 8 test Workday IDs is in use. The API cannot read the creates date filter or the webhook trigger lists: the first create proves them (G0-5, G0-7b).
- GATE values filled in `scripts/sandbox/e2e-plan.mjs` (main checkout): `promoteSegments` deal 1495 / bcba 1496 / bt 1497; eight stage IDs (`cold` null). `caseStatusSetByWorkflow`: the client's read shows no enabled Deal workflow sets `case_status` in an action (false). `payorStatusPlan` (G0-12): to be derived from the saved workflow JSON (see below). Offline test 24 fails only because it asserted those values were null: known, not a blocker; the builder is fixing the test.
- Script safety review 2 (`e2e-scripts-safety-review-2-2026-11-25.md`): the NY-W create / Entered path is SAFE to `--write` at the reviewed files; the FULL run needed fixes M2-M5 (label-lag script guards; same-day stop on every writing mode; per-property `workflowValue`; Workday chain; poller-backup BT/RBT). M1 (test names / mailbox / phones) is settled: his own recorded convention, no change.
- Two workers of the previous chat may still be running when you start; the previous orchestrator relays their results to you by message:
  a. An Opus tester running the NY-W create (`--e2e-sets --only NYW --write`, read-back, `--e2e-push E3-ENTER-W --part 1 --write`, `e2e-check.sh E3-NYW`). Its records are the NY-W set of THIS run: use them, do not recreate them. If its result has not arrived, check `sandbox-rounds/e2e-smoke-nyw-output-2026-11-25.md` and today's run file before creating anything for NY-W.
  b. An Opus builder fixing the full-run findings in a git worktree under `.claude/worktrees/`. When it reports, copy its changed `scripts/sandbox/` files into the main checkout BETWEEN test steps (no tester running), re-apply any GATE values filled since, run `node --test scripts/sandbox/e2e-plan.test.mjs`, and have the stage reviewer look at the diff for the stage about to use it. Until then, run only steps on the path already reviewed as safe (creates, read-back, Entered, checks); steps that need the label-lag script, `workday_id` writes, hand-made records or forced values wait for the copy-back.
- Workflow JSON saved by the client's own run: `/private/tmp/claude-501/-Users-zeke-Desktop-projects-client-projects-Optidge-azure-central-reach/7a4d0cce-16fa-4785-9842-ada12ff560fa/scratchpad/flow-1925724481.json` (payor workflow, for G0-12) and `flow-1925724590.json`. If that folder is gone, hand him the read command again (credentialed reads of workflow definitions were refused to agents by the app's permission check; he runs them and pastes the output).
- CentralReach calls today before this chat: 27 (17 label tests + 10 preflight), plus whatever the NY-W tester reports. Monthly limit 150,000.

## The client's rulings today (verbatim where quoted; do not re-ask)
- "Do not create any employees with the Workday IDs." Employee create result: in CentralReach under the HubSpot record ID, HubSpot `waiting` / WAITING_FOR_WORKDAY_ID. Case create: `success`.
- Workday chain on the same records: `workday_id` added as an UPDATE -> `waiting` / REPLACE_TEMPORARY_ID; then HE replaces the temporary ID on the CentralReach profile and ticks the checklist ("Yes") -> `success`. Give him the record and value at that step (E4.7).
- "Just start a new test if there are any duplicate Workday IDs. We are not doing anything with the Workday IDs outside of testing a Workday." LV-29a/b, U-26, U-32, X07a-2 are approved exceptions.
- "we're doing the full end-to-end test today." All E2 records are created on one day; if the date rolls over, rule on it and tell him.
- BCBA `email` (G0-13): "This will be handled when you create a contact and associate a BCBA record to it."
- Label testing: "resume" (R6-2 at E3.5; orchestrator's reading: E8.2 and E10.1 hand label removals too).
- Poller: he ordered it on tonight (done, see State). Step 4 below becomes a report only.
- Contact first, then the BCBA / BT/RBT (Guardian first for the Case). Sets: NY-W, CO-W, NJ-W (webhook), NJ-B (poller backup; the NJ-B BT/RBT is entered inside the forced webhook-failure window WH-503, which needs his Azure go-ahead at that step).

## Open items: handle each WHEN the run reaches it, not before
- Malformed-email error tests (BCBA-102, BT-078, U2-3, U2-3b, LV-31 malformed cases): may the script write the bad value directly and restore it, or are they exceptions? Blank-value cases go through the Contact (no ruling needed).
- `nj_insurance_labels` options Aetna / Cigna were reported missing in the sandbox, and the payor workflow reads no NJ Aetna / Cigna status: ask him before the NJ sets' label rows.
- `workday_id` as a trigger on both employee update webhook workflows (G0-8b): proven or disproven at the Workday update step; if no Azure run appears, ask him to add the trigger.
- `referral_other` as a property sync on Deal (G0-9): he has a Breeze prompt to rebuild it; test as it stands and report.
- Commit of test docs and scripts: ask once the full run's scripts are final; named files only; he pushes.
- Tracker "Phase 1 Launch Tracker" (https://claude.ai/artifact/6Z4D76RYUdTdbMoWGgnHqh): update per stage through ArtifactData on `items` only; never the `status` collection; never republish.

## Do, in this order
1. `git status -sb` yourself. Read files 1-4 above through ONE Sonnet worker that returns: the NY-W state (records, links, pass/fail), the next command, and the per-stage command table. Nothing else.
2. If NY-W is not yet created and entered: Opus critical tester runs it (dry run, then `--write`), Contact-first, and proves the WEBHOOK created the records (creates workflow ticked `centralreach_creates_only`; `hubspotWebhook` run then queue worker in the logs; poller still disabled; CentralReach read-back; HubSpot result as ruled above).
3. Fill `GATE.payorStatusPlan` for CO-W, NJ-W, NJ-B from the saved payor workflow JSON, then create and enter CO-W and NJ-W (`--e2e-sets`, read-back, `--e2e-push E3-ENTER-W --part 2`). Give Zeke the clickable HubSpot link of every record created, in one list.
4. Report the webhook creates to Zeke and ask for his word on the poller (E5.1).
5. Continue the run sheet stage by stage (E3 to E15). Per step: dry run, then `--write`; stop rules checked before the next step. Per stage: one independent Opus reviewer, then tracker and ledger cells updated by a Sonnet worker. Report CentralReach calls per stage.
6. At the end: the exception list for his approval, the Fable final sign-off, E16 clean-up on his word, and the ordered production cutover list.
7. At about 65% context: refresh the top block of `SANDBOX-TESTING-HANDOFF.md` and hand to a new chat.

## First message to the client
Two or three lines: NY-W state with links (or "creating now"), the step running, and only a blocker if one exists. No list of open questions.
