# New chat prompt: requirements and test matrix rebuild from the guide (2026-11-25, night)

You are the REQUIREMENTS REVIEW orchestrator for the HubSpot -> Azure Functions -> CentralReach integration (United Care ABA; HubSpot sandbox 52311591, production 50317927 read-only; CentralReach has no sandbox). The client (Zeke) ordered this in a fresh chat. Sandbox end-to-end testing is PAUSED until this is done and he approves the result; testing then restarts from the new matrix.

## Agents (Zeke's decision)
- Orchestrator: you, Fable 5.2, medium effort. Split the work, keep decisions, read conclusions not raw text.
- Workers: 3 x Opus 5.5, high. Each owns one slice of the guide and produces its rows.
- Reviewers: 3 x Opus 5.5, high, independent. Each reviewer checks a slice it did NOT write, against the guide text itself, never against the worker's summary.
- No worker reviews its own slice. Never stop a running agent to switch models. Check every worker on a timer; if one stalls, tell it to finish or rerun it.

## His instruction (verbatim, do not re-ask what it settles)
"combine the test matrix with the requirement fields, and first I want you to review the Google Doc. You are to review the business rules and entity requirements, and these sections: 1, 2, 3, 4, 5, 6, 7; the stage IDs table, the client, state, and service location; the number 8 BCBA dashboard labels; 9 BT dashboard labels, the most relevant. If you needed to review the change log, most relevant context comes first. ... Unless something is marked as 'don't map,' it needs to be included on the testing matrix and the requirements for each entity. You also need to be sure you include the labels that are required, please. We need to make sure that the create is able to create every single thing that is marked in the tables. In the update, we need to be sure that we update everything that we're able to update as well. That includes the staffing and the way the updates work with the labels in the stages. We need to note if there are any labels or things that are marked not in CR yet and haven't been clarified. We should either create them in CentralReach so we can test them as labels, or send out clarifying messages. I prefer 2 to 3 reviewers or 2 to 3 workers and 2 to 3 reviewers on this document, as this is incredibly important. Ask every single clarifying question that you have, and clarify my intent. ... Be sure to include any of our context from this chat that is not in the Google Drive doc yet."

Also from him the same night: "We need to update our required fields, create an update, and review every requirement line. ... Make this clean. Separate the test matrix from the ledger runs. Shouldn't the test matrix be combined with the required fields create/update?" And: results are reported as PASS or FAIL only ("No appears. It's a pass or failed."), each backed by a check in the sandbox portal, Azure and CentralReach.

## Do, in this order
1. Read the guide (CR-HubSpot Integration Guide V2.0) through the Google Drive connector by file ID (see memory `uca-integration-guide-via-rclone`). READ ONLY: no guide edit without his word. Read the business rules, the entity requirements, sections 1 to 7, the stage IDs table, client / state / service location, section 8 (BCBA dashboard labels), section 9 (BT dashboard labels). In the change log read the newest entries first. Split the read across the three workers by slice once you have the outline.
2. BEFORE writing any deliverable: return to Zeke, in one message, every clarifying question (yours plus the pending list below), each with your recommended answer. Wait for his answers.
3. Build the deliverables (below). Every row cites the guide location it comes from.
4. Three independent reviews. Fix what they find. Then give Zeke: the files, the count of rows per entity, the list of gaps (below), and the questions still open.
5. Do NOT run sandbox tests, do NOT build or change `src/` or `scripts/`, do NOT deploy, do NOT commit. List code and script changes the new matrix implies as a fix list for the testing chat.

## Deliverables (proposed shape; confirm with him in step 2)
A. ONE requirements and test matrix, replacing `REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md` and `sandbox-test-matrix.md` (keep the old files, mark them superseded at the top; do not delete). Per entity (Case, BCBA, BT/RBT), one row per field, label, stage rule and business rule that is not marked "don't map": guide location; HubSpot object and property (and where the value really comes from: record, Contact sync, Guardian Contact, workflow); CentralReach target (API field, metadata field ID, label name and ID); transform; required for create (yes / no); sent on create (yes / no); updatable (yes / no, and what triggers the update); expected result; the test step that proves it on create and the one that proves it on update; requirement ID (keep existing IDs such as C10, B4, BL6, T2, BCBA-102, U-26, LV-41 where a row already has one).
B. Labels: every label in sections 8 and 9 and the stage / staffing rules, as rows: the HubSpot value, stage or status that adds it, what removes it, the CentralReach label ID. Any label marked "not in CR yet" or unclear goes on a separate list with a drafted clarifying message; creating a label in CentralReach is a production change and is his call, never an agent's.
C. A separate RUN LEDGER (results only): one line per matrix row per run: PASS / FAIL / NOT RUN, date, record IDs, and the evidence (HubSpot read, Azure log invocation ID, CentralReach read). Start it from the existing `sandbox-coverage-ledger-2026-11-24.md` results and the NY-W results below. No requirement text in the ledger; no results in the matrix.
D. Gap lists: (1) guide rows with no code behind them; (2) code that maps something the guide does not list or marks "don't map"; (3) guide rows the sandbox cannot test as it stands, and why; (4) context from the testing chat that is not in the guide (below), as a proposed guide insert for his approval.

Inputs already in the repo (all under `docs/workstreams/architecture-update/` unless noted):
- `e2e-field-map-2026-11-25.json`: 182 rows extracted from `src/mappings/` tonight (Case 88, BCBA 57, BT/RBT 37) with code references and requirement IDs. Built from the code, NOT from the guide: use it to compare, not as the source.
- `REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md`, `sandbox-test-matrix.md`, `sandbox-coverage-ledger-2026-11-24.md`, `E2E-RUN-SHEET-2026-11-25.md`, `E2E-OPEN-QUESTIONS-ANSWERED-2026-11-25.md`.
- `src/mappings/` (what the deployed build ab9fddf sends).

## Pending clarifying questions from the testing chat (put them in your step 2 message)
1. Shape: one combined matrix file with per-entity tables plus a separate run ledger, old files kept and marked superseded. Confirm.
2. "The most relevant" / "most relevant context comes first": read as "newest change-log entries first, and where two guide passages disagree the newer one wins". Confirm.
3. Where the guide and the deployed code disagree: the guide wins and the code goes on a fix list. Confirm, or name the exceptions.
4. Labels "not in CR yet": the chat lists them and drafts the clarifying message; he decides per label whether to create it in CentralReach or send the message. Confirm.
5. Context not in the guide (list below): does he want it written into the Drive guide (a guide edit, on his word, with a preview first), or kept only in the repo matrix?
6. Care Coordinator email: the code sends it to CentralReach; requirement CASE-070 and the matrix exclusions say it is never sent. Which is right?
7. NJ insurance labels: production options "Aetna-NJ" / "Cigna-NJ": are those the stored values or only the display labels? (The code now maps both spellings, not deployed.) And `nj_aetna__status` / `nj_cigna__status` are not in the guide: stay excluded?
8. Employee address, phone, date of birth, gender arrive on the BCBA / BT/RBT only by property sync from the workflow-made Contact. Does the guide's source column for those rows need to say "Contact", and is a blank date of birth (sent as the 2000-01-01 placeholder) acceptable on create or must create wait for it?
9. Gate checkboxes (`centralreach_creates_only`, `centralreach_updates_only`): he said "if these ... continue to block the integration, then we're going to remove them". Does the matrix keep the gate rows as requirements for now?
10. Ledger lines with no code behind them (CASE-064 second phone, C18, C21, C38, CASE-107, CASE-113, CASE-147, CASE-148, NM / VA labels, BT/RBT personal email T9): in scope for the build, or "don't map"?

## Context from the testing chat that is NOT in the guide yet (2026-11-25 night; verify each against the guide before calling it a gap)
Rulings by Zeke:
- Employees are created RECORD first: "Production: the BCBA is created first, and then there's a workflow that creates an associated contact record that is populated by a workflow. We actually don't need to create the contacts first. We need to create the BCBA, populate its email. Same for the BT/RBT." Email goes in `email` on both objects. Cases: Guardian Contact first. This reverses his earlier "Contact first" ruling of the same day.
- Contact route confirmed for address, phone, date of birth, gender: the script creates the record with `email`, the sandbox workflow creates the Contact (BT/RBT: 1925735491, now on), the script fills those fields on that Contact, and PASS requires the values read back on the record itself.
- No Workday ID at create. Employee create result: in CentralReach under the HubSpot record ID as External System ID; HubSpot `waiting`, WAITING_FOR_WORKDAY_ID. Workday ID is an update test.
- "The case needs to be created by the webhook, not the Poller." A poller-made Case create is a FAIL.
- Gate: keep the deployed two-checkbox gate and the workflows that tick them; the test script does not judge who ticked. May be removed if it keeps blocking.
- NJ labels: "Make these resolve to Cigna-NJ -> Cigna in central reach and Aetna-NJ -> Aetna in central reach." NJ Aetna / Cigna status properties: "these aren't noted in the drive we won't include them for now."
- A fresh test round comes after the open items are confirmed; tonight's un-entered sets are abandoned.

Facts found (each with evidence in `sandbox-rounds/e2e-run-*-output-2026-11-25.md`, `E2E-ROUND-1-SANDBOX-FIXES-2026-11-25.md`, `build-chat-4-record-first-and-nj-labels-2026-11-25.md`, `e2e-scripts-safety-review-3-2026-11-25.md`):
- Sandbox object types: Deal 0-3, Contact 0-1, BCBA 2-72890322, BT/RBT 2-72890325, Team Member 2-72890324. Production BCBA is 2-48354212.
- On BCBA and BT/RBT only `email` is writable among the former Contact fields. Read-only syncs from the Contact: BCBA `address`, `apartment__home`, `city_home`, `state_home`, `postal_code_home`, `employee_phone`; BT/RBT `street_home`, `location_city`, `state_home`, `postal_code_home`, `employee_phone`, `date_of_birth`, `gender`.
- The three creates workflows (1936103707 Case, 1936137336 BCBA, 1936103012 BT/RBT) enrol on a ROLLING "create date is today, US/Eastern" filter: a record created one day and entered the next does not enrol. For cutover this differs from a fixed cutover date.
- HubSpot property history never names the workflow ID for a workflow write (sourceType AUTOMATION_PLATFORM, sourceId an enrolment ID), so a test can prove "a workflow wrote it", not which one. The payor workflow writes with the same private app as the test script (INTEGRATION 61797839).
- Coordinator export: Case workflow 1933886108 needs `TYPE='0-3'` (fixed by Zeke, PASS: status `ready` 3 s after create on four Cases). BCBA workflow 1932723082 has `TYPE='0-3'` and needs `'2-72890322'` (FAIL until edited; BCBA status blank). The sandbox Team Member 67210242697 (owner 161391908) is named "Test Coordinator".
- Payor workflow 1925724481 (status "Credentialed" -> insurance label lists) was fixed by Zeke: PASS, labels set on the BCBAs.
- Webhook workflows: 1931820080 (BT/RBT) triggers on `entered_in_centralreach`; 1931927833 (Case) and 1929929369 (BCBA) have NO trigger on Entered (`enter_in_central_reach` on the Deal) or on either gate box. Result: the NY-W Case was created by the poller (FAIL G0-7b). Fix is two triggers in each workflow; Zeke's to make; not yet confirmed done. A webhook sent on Entered alone arrives before the creates tick and is skipped at the gate (`record_gate`), so a trigger on the tick itself is what makes the webhook create work.
- First live creates, NY-W "Azure Test R13" (2026-11-26 00:10 to 00:30 UTC), build ab9fddf: BT/RBT 1 HubSpot 67385135681 -> CentralReach 5391070; BT/RBT 2 67391717224 -> 5391076; BCBA 67394027576 -> 5391077 (all three by webhook, `waiting` WAITING_FOR_WORKDAY_ID, External System ID = HubSpot ID); Case 68722613564 -> 5391079 (`success`, by the poller). One CentralReach record each, no second POST, promote tick within 2 minutes, 0 field FAIL. NOT PROVEN: BT/RBT address line 1, city, state, zip, phone, gender; BT/RBT date of birth went as 2000-01-01 with an Azure warning; BCBA B7; Case C18, C21, C36, C38; screen rows C1, B1, T1. The BCBA holds CentralReach label 1052549 that no check covers.
- Code vs requirement mismatches found by the field-map extract: Care Coordinator email (sent by code, CASE-070 says never sent); `NM_EMPLOYEE` and `VA_EMPLOYEE` label constants exist but are unmapped; ledger lines with no code (question 10).
- NJ label map in `src/mappings/employees/buildEmployeePayload.mjs` now accepts `Aetna`, `Aetna-NJ`, `Cigna`, `Cigna-NJ` (built, unit tests pass, NOT deployed; marked "may change").
- Test-script gap (for the testing chat's fix list): the Entered push blocks on a blank record `email` but not on a blank Case coordinator status or a wrong label list.

Owed to Zeke from the testing chat (carry it): an artifact page showing the requirements and, from the actual Azure logs and CentralReach read-backs, everything created with its mapped HubSpot fields and labels, PASS / FAIL per row. Build it from the new matrix and ledger once they exist.

## Hard rules (unchanged)
Production HubSpot 50317927 read-only. CentralReach: no writes by agents; reads only on this project's test records. No Azure write, no deploy, no commit or push, no guide edit, without his word at the step. Never print secrets or open `.env` / `local.settings.json`. Nothing in the repo is committed: work in the main checkout on branch `architecture-update` and do not stash, reset or switch branches. Your memory index loads automatically; follow it.

## First message to Zeke
Three lines: the guide read has started with the worker split, when the question list will come, and nothing else.
