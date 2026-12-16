# New chat: Round 1 prep and the one-day end-to-end run (2026-12-15)

The previous chat handed off at 50% context, before the run started. Read this whole file first, then the files it names.

## Roles

- **Orchestrator:** this chat. Opus 5.5 high, which Zeke sets in the model selector. The chat only orchestrates. Builds, script edits, doc and artifact edits, wide reads and the run steps all go to background workers; the chat keeps conclusions only. Watch the context window: at about 65%, refresh "State at 2026-12-15" in `SANDBOX-TESTING-HANDOFF.md` and hand off to a new chat.
- **Builder workers:** Opus 5.5 high, for script and run-plan changes that decide what is written to CentralReach.
- **Reviewer:** Fable 5.2 high. Exactly one independent review of the one-day run plan before the first write. Check scope, order, the pause rule, record-gate fields, and that nothing touches production.
- **Script runners:** Haiku 5.5, low effort. They run a run-sheet script step (the scripts already do the 5-minute wait, the rechecks, the step ledger line and the KQL file) and return its output. If the output is unexpected (an error, a missing ID, a step that did not settle), stop and report; never retry or work around it.
- **Page rebuild and republish:** Haiku 5.5, low effort. Run `node scripts/sandbox/build-matrix-v2-pages.mjs` and republish the ledger artifact.
- **Readers:** Sonnet 5.5, medium effort. GET read-backs from HubSpot and CentralReach, compare to the matrix rows, and write PASS / FAIL / NOT PROVEN into `ledger-results.json`.
- **Manual judgement steps:** Sonnet 5.5 high, only for the loop checks and for diagnosing a FAIL. A fix that needs a code change goes to an Opus builder.

## Goal (Zeke, 2026-12-15)

"We will be doing the end-to-end test in one day. This should be done within the next few hours."

The run has two rounds plus the behaviour checks, and every outcome goes into the run ledger:
- **Round 1:** brand-new test records created in New York, Colorado and New Jersey.
  - Case: NY-W, CO-W, NJ-W.
  - BCBA: NY-W, CO-W, NJ-W.
  - BT/RBT: per state, BT/RBT 1 (a BT) and BT/RBT 2 (an RBT), plus NJ-B BT/RBT 1, a webhook create.
- **Round 2:** updates on the same records. NJ-B gets no update.
- **Behaviour checks:** every live row of each entity's checks table.

## Where things are (D = docs/workstreams/architecture-update)

**Requirements (reviewed and aligned 12/15):**
- `D/matrix-v2/case.json`, `bcba.json` and `bt.json`: every field, label and check row, with round1/round2 expected values per record.

**Pages:**
- Matrix page: the "UCA Sandbox Matrix" artifact, slug d6c893f0-44a0-411d-87ea-01056733ef0f.
- Run ledger: the "UCA Run Ledger" artifact, slug 9db552c5-935a-4f61-855a-14bea5a4d341.
- Both are built by `node scripts/sandbox/build-matrix-v2-pages.mjs`.

**Recording results:**
- Write results to `D/matrix-v2/ledger-results.json`.
  - Record IDs go under `records`, keyed `<entity>|<recordKey>` with `{hubspotId, crId, createdAt}`.
  - Results go under `results`, keyed `<entity>|<round>|<recordKey>|<rowId>` with `{hubspot, centralreach, verdict, settleMinutes, note, checkedAt}`. Behaviour checks use recordKey `checks`.
- Verdicts are PASS, FAIL, NOT PROVEN or NOT RUN.
- Rebuild the pages and republish the ledger after each part of the run.

**Run plan and scripts:**
- `D/E2E-RUN-SHEET-2026-11-25.md`, now at Revision 9 with the 12/15 run rules and the 12/15 alignment.
- `scripts/sandbox/e2e-plan.mjs`, `create-test-records.mjs`, `stage-walk.mjs`, `settle.mjs`, `check-cr-record.mjs` and `e2e-check.sh`. The sandbox script tests pass 166/166.

**Tracking:**
- Living tracker: "UCA Sandbox Test Tracker", source `D/e2e-living-tracker.html`, slug 50db4697-c6a1-41b4-851f-cfa359e1a178.
- Today's answers: "UCA Follow-up Questions 12/15", source `D/follow-up-questions-2026-12-15.html`.

## Run rules (Zeke, 2026-12-15; already in the scripts and run sheet)

1. **Pause after stage updates.** After every stage update or trigger edit, wait 5 minutes, then read HubSpot and CentralReach.
   - If a field or label has not settled, recheck every 5 minutes up to 20 minutes.
   - Record the settle minutes. Not settled at 20 minutes is FAIL, with the time.
   - One stage update at a time per record, read before that record's next move.
   - Different records may run in parallel. That is how the run fits in a few hours.
2. **App Insights.** Zeke reads the logs in Application Insights himself.
   - Each step writes its UTC window, the record IDs and ready-to-paste KQL. These go to `D/sandbox-rounds/e2e-step-ledger.jsonl` and `D/sandbox-rounds/step-kql/`.
   - The ledger page shows them. Do not pull traces with `az` unless he asks.

## Zeke's decisions today that shape the run

- **Create gate:** a create needs the record gate (`sandbox_test_field` = true on every test record) plus the entity's trigger.
  - Case: Enter in CentralReach = Yes.
  - BCBA and BT/RBT: `send_to_onboarding` = true.
- **The creates box:** "We're not using this field - centralreach_creates_only. The triggers for each entity are set up in the workflows and that will handle the create."
- **Update gate:** unchanged. The record gate plus `centralreach_updates_only`.
- **Workflows:** "Do not recheck the workflows. They are set and ready to go. I will tell you if the workflows need to be rechecked again." No workflow preflight, read-back or question. If a row FAILs because a flow did not fire, report it as a run result.
- **BCBA create values (B3):** "There's a workflow mapping the BCBA fields to the contacts, so we just need to ensure the first name, last name, and phone number." Every Round 1 BCBA create carries first name, last name and phone.
- **States (T2):** "We are testing New York, Colorado, and New Jersey." Fix the run sheet's R7-T9 text, "Colorado;New York", to the plan's "Colorado;New Jersey".
- **Marked complete, do not re-ask:** OBS-1, CUT-CREATEFLOW, S3, S6a, B1 and T1.
- **Keep as built:** C1 (Auth Period with one date blank), C2 (Insurance = Other with a blank summary), C3 (the ten stages with no label).
- **Removed rows:** R2-9, the Case half of BR8, LV-09, LV-41, REENROL and U-45a. The backup rows are observed, not forced, so they are unit-only.

## Before the first write (in order)

1. **Deploy go-ahead.** The create-gate code is **committed (8f44fc0) but not deployed or pushed**. It lives on branch architecture-update, in `src/`. The matrix, ledger and run-rule work is commit 2d11c90. The tree was clean at handoff.
   - The run tests the new gate, so it needs a deploy first. Ask Zeke for the go-ahead.
   - Run step E0.0, the census, before the deploy. The last count was 0 for every entity, with 29 non-test Cases held back by the record gate alone, so the record-gate setting must stay.
   - Deploy as in memory `azure-cli-resources-and-sandbox`: `git archive` into a scratch folder, `npm ci --omit=dev`, zip, then `az functionapp deployment source config-zip`.
   - The [12/15 - E2E run] chat (local_710a493f-2259-474c-b607-29a418c46ba5) owns `src/` and `README.md`, with one open line at README:89. It is idle and knows its work is in 8f44fc0. Agree with it who deploys, and deploy nothing without Zeke's word.
2. **One-day run plan.** Have a builder cut the run sheet down to the steps that create and update the records listed above, plus the steps that the live check rows name.
   - Order the steps so the 5-minute pauses overlap across records.
   - Estimate the run time.
   - Apply the B3 and T2 changes.
   - Then the Fable reviewer checks the plan once. Show Zeke the plan and the time estimate.
3. **Run.** Round 1, then Round 2, then the remaining checks. Record each result in `ledger-results.json`, rebuild the pages, and republish the ledger.

## Standing rules (memory has the full text)

- **Systems:**
  - HubSpot sandbox 52311591 only.
  - Production HubSpot 50317927 is never written. Production reads are GET-only.
  - CentralReach writes go only to test records the run creates. Brand-new records only.
- **Test records:**
  - No Workday ID at create.
  - BCBA and BT/RBT records are created directly with `email` and fields, and the workflow makes the Contact.
  - A Case is created with its Guardian first.
- **Reporting:**
  - Report only PASS, FAIL or NOT PROVEN, each backed by a sandbox, CentralReach and (where it applies) step-window check.
  - No personal data in pages. IDs and roles only; the first names Danny, Sara and Zeke are allowed.
- **Tracker and questions:**
  - Findings and questions go into the living tracker.
  - If the chat ends with questions for Zeke, also publish them as a questions page split by entity, with a free-text box per card.
- **Approvals:** commits, deploys, Azure writes and Google Doc edits need Zeke's explicit word.
- **Complete means stop:** when Zeke says something is complete, mark it complete. No extra check, never re-ask.
