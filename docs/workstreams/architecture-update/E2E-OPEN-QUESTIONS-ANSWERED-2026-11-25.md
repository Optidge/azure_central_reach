# E2E open questions, answered from the record (2026-11-25)

Read-only research worker. Nothing was edited except this file. No repo script, `az`, or CentralReach call was run. `.env` and `local.settings.json` were not opened. No git state was changed.

**Portal check.** The HubSpot connector `get_user_details` returned accountId **52311591**, which is the sandbox. Production 50317927 cannot be reached through this connector, so every production fact below comes from the written record. The connector has **no workflow-read tool**, so it cannot read workflow triggers or enrolment.

**Guide.** Read through the Drive connector, file 1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk: all 2,148 lines of the connector text were extracted. Searches and the cited sections were read in full. Line numbers below are lines of that connector text ("guide L").

**Notation.**
- "Zeke:" marks his verbatim words.
- "Reading:" marks an orchestrator's or worker's wording. These are not his words.
- Settled today, verbatim, and not re-opened here:
  - "Just start a new test if there are any duplicate Workday IDs…"
  - the "Yes" to replacing the temporary ID himself
  - "No, we're doing the full end-to-end test today… The NY-W smoke is only done to ensure the creates are creating before we turn the workflow on."
  - "This will be handled when you create a contact and associate a BCBA record to it." (G0-13)

---

## Q1. What is turned on after the first webhook create, by whom, on whose word

**ANSWER: SETTLED. It is the Azure poller (the `intakePoller` timer function). No HubSpot workflow is switched on at that point. A tester switches the poller on at E5.1, and only on Zeke's go-ahead.** Confidence: high that the record means the poller. Medium that this is what he meant by "the workflow" today.

- Record:
  - BUILD-PACKAGE-DRAFT-2026-11-23.md:1748, in the list of his set-up statements (paraphrased, not in quotation marks): "The poller goes on only after the first webhook create is confirmed and he says so."
  - Guide L2106 (11/24, Zeke): "the poller runs every 5 minutes during sandbox testing … and is turned on for the end-to-end tests once the changes are deployed."
- Every HubSpot workflow is already on, by his choice:
  - Creates workflows. Zeke: "They are not. I'm leaving them on." (guide L267; BUILD-PACKAGE:1697)
  - Promote workflows. Zeke: "Yes, on purpose" (BUILD-PACKAGE:1561)
  - Zeke: "Not webhook workflows should not ever be off because they will not ever be off in production." (run sheet L224)
  - So "turn the workflow on" can only refer to the poller.
- Who acts:
  - Run sheet E5.1 (L365): "Zeke's go-ahead; tester runs | poller on: `AzureWebJobs.intakePoller.Disabled=false`".
  - Section 7 (L498) lists it as an Azure change that needs his go-ahead at the step. G0-19 (L278) says the same.
  - R4-11 (L213) adds a precondition: G0-22 must be clean before the poller goes on. Any older record holding `sandbox_test_field` and a gate box must be unticked by Zeke first.

## Q2. Is a stop needed after the smoke before CO-W and NJ-W, or only before the poller?

**ANSWER: The plan requires two stops. Only one comes from his own words.** Confidence: high.

- **Plan, R4-3** (run sheet L109-113; orchestrator's ruling, not his words):
  - "Then STOP for Zeke's word. The tester sends him the HubSpot and CentralReach links. After his word: Part 2 runs" (CO-W, NJ-W, NJ-B and the hand-made records).
  - Separately: "Poller on (E5.1, an Azure change) happens only on Zeke's word given after the smoke."
  - Section 7 (L513) repeats both: "the word after the NY-W smoke (E3.1a) before E3.1b and before poller on (E5.1)".
- **His words** cover only the poller (BUILD-PACKAGE:1748) and Azure changes in general (G0-19).
- Today he said "we're doing the full end-to-end test today" and called the smoke "only done to ensure the creates are creating". That fits a short report followed by continuing.
- **Practical reading:**
  - One message after E3-NYW passes can give him the links and ask for his word to continue with E2.1b/E3.1b.
  - The poller go-ahead is a separate Azure go-ahead at E5.1, after E4.
  - Not a new question. The stop itself is the plan's, and it is cheap.

## Q3. Poller backup: what must it prove, per entity? How is a poller-created record produced?

**ANSWER: SETTLED in principle. The guide does not require a poller create per entity. The method (WH-503) rests on his words. Whether the BT/RBT also gets a poller create (R4-6) is for the orchestrator to rule, not a client question.** Confidence: medium-high.

- **What the guide requires:**
  - L2102 (11/17, Zeke, approved design): "webhook first; an hourly, checkpointed poller as a safety check; a daily sweep of linked records".
  - L2106 (11/18): the record gate "so the poller can be tested in the sandbox".
  - G17 (3) (L257): a waiting record "is checked again … by the hourly poller and by the daily sweep".
  - No guide line asks for one poller create per entity.
  - Guide L203 (11/25) records his "Two sets" with the team's reading "one created through the webhook and one through the poller". **That reading was later superseded by his own words**, quoted in run sheet L224 and E2E-PLAN-REVISION-2-LOG:32. Zeke: "The only crate should come from the webhook. The Poller is there for a backup check." / "The end state of the production is that webhooks do the creation, and then a 1-hour poller does a check for any misfields."
  - Guide note owed: R4-11 SF5 (L214). The guide still carries "Two sets".
- **Per entity or per path:**
  - Coverage convention, coverage-reaudit-run-everything-live-2026-11-25.md:349: "Zeke chose option (a): 'once per line, and per state or per path only where the rule actually reads the state or the path differs.'" The quote is the option text he chose.
  - This gives **one proof per path**, plus per entity only where the code differs.
  - Code fact: `src/workflows/intakePollerWorkflow.mjs:81-110`. BT/RBT and BCBA use the same `employee()` poll definition (same entry filter, `pollSource: "employeePoller"`). Only the object type ID differs.
- **How a poller-created record is produced:**
  - Revision 2 R2-3 (run sheet L17): inside the forced window WH-503, the webhook secret setting is removed, so every webhook answers 503 and the 5-minute poller does the work. No workflow is switched off.
  - His words behind it: "Not webhook workflows should not ever be off" and "1. Tes" (forced failures: yes; REVISION-2-LOG:38).
  - The Azure change still needs his go-ahead at E5.2 and E5.4.
- **Open part, R4-6** (run sheet L149-154; second check N5):
  - The NJ-B BT/RBT 1 is created by webhook in the LV-26 window, so no BT/RBT poller create runs.
  - The fix proposed by the second check: enter NJB-T inside WH-503, and move LV-26 to a fresh hand-made BT/RBT. This adds one CentralReach record.
  - It can run in the sandbox. Under his rule "every line that can run in the sandbox to be run live" (run sheet L222), the orchestrator can adopt it without asking.

## Q4. Label testing (G0-20, R6-2): what was paused, any resume

**ANSWER: NOT SETTLED.** Confidence: high.

- **What was paused.** Zeke: "Pause on the label testing please" (2026-11-25). Sources:
  - BUILD-PACKAGE:1578 and :1613
  - r6-label-test-run-note-2026-11-25.md:138
  - guide L2105, 11/25 note: "Not yet proven for a label changed by hand on the CentralReach screen: label testing is paused"
- **Context.** It was said during part 2 of the R-6 timing test on old test employee 5338681. Part 1 had run (API write; no lag at +3.2 s). Part 2 (the hand-add of Clinic 1052655) timed out INCONCLUSIVE, the labels were restored, and 17 CentralReach calls were made.
- **Reading** (BUILD-PACKAGE:1615): part 2 "is not to be run or raised again until he says resume".
- **No later resume** appears in any source. No condition for resuming was recorded.
- His chosen fix stands and is built. Zeke: "Do a fresh read of the labels, then, please." (BUILD-PACKAGE:1569)
- Later he was asked "3. Whether the label test on a CentralReach screen edit (paused) is part of this gate." He gave no answer (BUILD-PACKAGE:1682).
- "Label screen-edit test is a gate row" (BUILD-PACKAGE:1734; QUESTIONS:126) is the orchestrator's reading, not his words.
- **What R6-2 needs.** Run sheet E3.5 (L345):
  - Zeke's go-ahead.
  - On the fresh NY-W BT/RBT 1, Zeke adds Clinic 1052655 on the CentralReach screen, presses Enter, and later removes it.
  - The script's fresh read must show the label at the first read after Enter, and the resting labels must be restored.
  - About 19 CentralReach calls.
  - It is a hard gate before E4 (stop rule 14, L486).
- **Side effect worth asking in the same breath.** E8.2 (LV-03, LV-04 a), E9.3 and E10.1 also have Zeke removing labels by hand on test records. They are failure-chain set-ups, not the R-6 timing test, but the pause wording ("the label testing") could be read to cover them.
- **Question for the client:** "Do you resume label testing for R6-2 at E3.5 (you add, then remove, Clinic on the new NY-W BT/RBT 1 on the CentralReach screen), or accept R6-2 as an exception, and does the pause also cover the hand label removals in E8.2 and E10.1?"

## Q5. `referral_other` sandbox sync (G0-9)

**ANSWER: NOT SETTLED.** The state cannot be read through the connector. Confidence: high.

- **Requirement.** Guide L381 and L576.
  - 11/23, Zeke: "send referral_source as stored … When it is Other, send the Case's referral_other ('Referral - Other', a sync of the Contact's other___hear_about_us_) instead."
  - 11/23, decided: if that is blank, send "Other".
  - 11/24, decided: "built now and proven in the sandbox before production; referral_other is deployed from the sandbox to production."
  - Rows CO-17 and NJ-18 (ledger CASE-160, SU-6).
- **What is open.**
  - Zeke on recreating it as a sync: "In progress to update" (BUILD-PACKAGE:207).
  - BUILD-PLAN O-70 (a) (L1075, 11/24): the sandbox property "is a plain text property, not the planned property sync".
  - Run sheet G0-9 (L269): "open".
- **Today's read (sandbox 52311591, read-only):**
  - Deal `referral_other`, label "Referral - Other": type string. Its description says "Property sync from the Parent/Guardian Contact's 'Referral - Other' (other___hear_about_us_)…".
  - Contact `other___hear_about_us_`: exists, type string.
  - Deal `referral_source` has the option `Other`.
  - **The connector does not expose a sync or calculated flag**, so whether the Deal property is a real sync cannot be confirmed. The same limit is recorded in referral-other-sandbox-sync-2026-11-25.md.
- **Production.** `referral_other` returned 404 on 2026-11-24 (BUILD-PLAN R-45 L1237; parity check D9). Production creation (PD1) is deferred by him until after the sandbox test ("Pause here…", QUESTIONS:68). Do not ask about it.
- **Why it matters today.** R4-2 says Contact-fed fields are "never written by a script". If the Case property is not a real sync, CO-17 and NJ-18 cannot pass live.
- It is also unconfirmed whether `referral_other` is a trigger on the Case refresh workflow:
  - O-70 (b) said it was not, as of 11/24.
  - His "New BCBA and Case properties are accounted for in the workflows" (BUILD-PACKAGE:1745) does not name it.
  - The preflight read settles that.
- **Question for the client:** "In the sandbox, does Settings > Properties > Deal > 'Referral - Other' show field type 'Property sync' from the Contact's 'Referral - Other'?"

## Q6. `workday_id` as a trigger on the sandbox BT/RBT refresh webhook workflow

**ANSWER: NOT SETTLED. It needs the preflight read (E1.1, G0-8b).** The connector cannot read workflows. Confidence: high.

- Record:
  - Run sheet R4-5 (L144-147): "Recorded for the BCBA only (round 1 log). The BT/RBT is unconfirmed." It is a hard gate for E4.5. If it is missing, "E4.5 stops and Zeke adds the trigger on the HubSpot screen."
  - Guide L254 (11/17): "The workflows need a trigger on these two properties; it is not in the workflow definitions recorded below."
  - The guide's W2 snapshot (L1314-1351) shows no `workday_id`.
  - His G0-8 confirmation (BUILD-PACKAGE:1745) names only the BCBA and Case properties.
- The action on a miss is already agreed in R4-5, so the client is asked only if the preflight shows the trigger missing.

## Q7. G0-4 "no real address in repo files"

**ANSWER: The check is defined only loosely. Two hits were found. Not approved as a check by him in words.** Confidence: medium.

- **Definition.**
  - Run sheet G0-4 (L263): "No real address in repo files (Zeke: 'remove the email') | Zeke | owed | `git grep` finds none".
  - No pattern or scope is written there.
  - The concrete meaning comes from E2E-READINESS-STEPS-2026-11-25.md:113: Zeke's real work email address (the dead-letter receiver answer, question 21) must not be added to the repo. Plus-addressed test aliases and `example.com` fixtures are "Fine".
  - His words behind it: "3. Hash: a small script change, and no address in the repo." (BUILD-PACKAGE:1649) and "remove the email" (BUILD-PACKAGE:1701). GUIDE-UPDATE-PREVIEW-2 L32 notes that the context of "remove the email" is unclear.
- **Check run.** Read-only `git grep -I --untracked` over tracked and untracked files, excluding `.env` and `local.settings.json`.
  - Exact work address: **0 hits**. The five readiness-step files were already cleaned; QUESTIONS:69 now reads "Zeke's Optidge address".
  - Any address on his domain without a plus sign: 2 hits, both in one file committed earlier (commit 91e67b8). Both are non-plus addresses, and they are not the exact work address checked above.
    - `.tmp-rclone-doc/United Care ABA - CentralReach-HubSpot Integration Guide for Zeke - V 2.0.txt:1918`
    - `.tmp-rclone-doc/United Care ABA - CentralReach-HubSpot Integration Guide for Zeke - V 2.0.txt:1919`
  - The other 4 domain hits are plus-alias placeholders from the guide (`e2e-lookups-2026-11-25.md:17-19`).
  - Other domains: only `example.*`, `.test`, `.example` fixtures, plus 2 `anthropic.com` addresses (commit attribution lines).
- **Approval.** The "Zeke" owner cell means he decides. No word approving or closing G0-4 was found.
- **Question for the client:** "The guide export in `.tmp-rclone-doc/` (already committed) holds two non-test addresses on your domain at lines 1918-1919: leave it, or remove them?" Only needed if G0-4 is meant to cover history as well as new files.

## Q8. U-24: what it proves, and whether `waiting` is consistent with the guide

**ANSWER: SETTLED on the result: `waiting` REPLACE_TEMPORARY_ID is what the guide expects. Where U-24 goes is the orchestrator's ruling, not a client question.** Confidence: high.

- **What U-24 proves.**
  - Matrix L531: "BCBA `workday_id` → `7354186` → `error` WORKDAY_ID_MISMATCH, no `labelPost`".
  - Ledger rows: BCBA-038 (BCBA only), TRG-044, TRG-057 (also U-30), TRG-035 (BCBA webhook trigger leg).
  - Guide G17, 11/18 (L257): "(4) … CR still holds the temporary ID and the checklist is not ticked → waiting … CR holds another value that differs from workday_id → error, and no update is sent. (5) Only that last case stops updates."
- **Why `waiting` is correct.** The NY-W BCBA's checklist is unticked again at E5.5, and CentralReach still holds the temporary HubSpot record ID. So the guide's own rule gives `waiting`, not `error`. Code: `syncDecisions.mjs:40-45` (second check, line 102).
- **Consequence.** On the temporary record, U-24 no longer proves BCBA-038 (the BCBA mismatch stop). U-30 proves only the BT/RBT half.
- **Recommendation for the orchestrator** (R4-4, L142): give U-24 its own push on the CO-W BCBA after E4.7, when CentralReach holds 3916582, and not inside E11-ERR-A (stop rule 8). It needs no CentralReach record and no client input.

## Q9. Commit of test documents and scripts

**ANSWER: The rule is settled. No commit of the test documents or scripts is approved yet.** Confidence: high.

- **Rule.**
  - NEW-CHAT-PROMPT L82: "No commit or push without his word; he runs any push."
  - L59: "named files only, never `git add -A`; the tracker backup JSON stays out; he runs `git push origin architecture-update`."
- **State.**
  - The build commits f213e02, fc61eb8 and ab9fddf are pushed: `git status -sb` shows `architecture-update...origin/architecture-update`, with nothing ahead.
  - R4-10 G0-3 (L206): "The e2e script changes are not committed yet; that commit still needs Zeke's word."
  - Question 12 (commit go-ahead) is listed as unanswered (BUILD-PACKAGE:1736; QUESTIONS:128).
- **Question for the client:** "May I commit the test documents and the e2e scripts (named files, backup JSON left out) for you to push?"

## Q10. Other items marked "needs the client" for today

| Item | Record answer | Status |
|---|---|---|
| Run sheet §10.1, G0-7b | Zeke: "centralreach_creates_on se set on the entry webhook workflows" (BUILD-PACKAGE:1744). Verified at the first create | Settled |
| §10.2 exceptions TRG-282, TRG-086, S8-4, E9.2 05:00 leg; §10.3 CLB-150 / CLB-123 | NEW-CHAT-PROMPT L96: "The exception list is for his approval after the run" | Not for now |
| G0-2 script safety review | Internal: an Opus reviewer of the post-review fixes (NEW-CHAT-PROMPT L55) | Not a client item |
| G0-3 commit | Q9 | Ask |
| G0-4 | Q7 | Ask only if history counts |
| G0-5 date filter | Zeke: "I've udpated the create date to include today." (run sheet L3). **Only today counts: the E2 records must be created today (New York day)** | Settled |
| G0-6, G0-12, G0-15, G0-18 | Tester reads at E1.1 (R4-8, L173) | Not a client item |
| G0-9 | Q5 | Ask |
| G0-13 | Settled today | Settled |
| G0-19 Azure go-aheads | Asked at each step (E5.1, E5.2/E5.4, E6.9, E11.3) | At step |
| G0-20 | Q4 | Ask |
| G0-22 older records | Zeke unticks at the step if the census flags any (R4-11) | At step |
| R4-4 (c) E4.7 replace step | "Yes" today | Settled |
| R4-6 BT/RBT poller create | Q3: orchestrator rules | Not a client item |
| R4-7 duplicate-Workday rows | Settled today ("Just start a new test if there are any duplicate Workday IDs…"). Apply as the orchestrator records it | Settled |
| R4-8 held rows (E7-RELABEL, LV-19, LV-25, GS-1 b, E12-UNLINK part 7) | Plan and builder choices; each hold names its unblocker | Not a client item |
| QUESTIONS 8 active-cases workflow | Zeke: "BT - Active Cases Sync … this is on" (BUILD-PACKAGE:1746) | Settled |
| QUESTIONS 9 who runs credentialed scripts | Zeke: "Testers can run the commands" (run sheet L5). Refused scripts go to him | Settled |
| QUESTIONS 10 promote trigger | Zeke: "Segment membership changed / is added to segment CR promote enrollment" (BUILD-PACKAGE:1747). Case and BT/RBT segments read at E1.1 | Settled |
| QUESTIONS 12 commit | Q9 | Ask |
| P-10 1 PM property | Superseded: R2-11, "3. except as an exception" (Z5), stage moves only (run sheet L25) | Settled |
| Q22 P-11 (labels on 5385357) | Superseded by fresh records only. The failure chain runs on NJ-B (E10.1). Only the label-pause scope question in Q4 remains | Via Q4 |
| QUESTIONS 25 NL-f, 27 SG-5, 30 O-29, 31 O-61 | Not needed for the run. Pay types and codes are set by Zeke on screen ("5. yes", run sheet L227) | Not for today |
| "17 Yes, none" read as Q16 (AR-10-11) | Unconfirmed reading, but the test does not depend on it (offline legs on old record 5338681, which is now out of scope) | Not for today |

## Q11. Test-record names, mailbox and phones reaching CentralReach

**ANSWER: SETTLED. These are his own conventions.** Confidence: high for names and mailbox, medium for the phone range.

- **Names (his own surname, a family surname, the "Azure Test" marker) and the mailbox:**
  - Guide [G20] L188-200, heading "11/20 — Sandbox test record requirements (Zeke)". It prescribes:
    - "Every name contains 'Azure Test' and the round number"
    - the Case client "Zeke Swanson Azure Test #N", the Guardian "Don Azure Test #N / Swanson", the policy holder "Don Swanson"
    - the BT/RBT "Jane Swanson Azure Test #N" and the BCBA "Zeke Swanson BCBA Azure Test #N"
    - emails in his plus-addressed mailbox form for the Case, BT/RBT and BCBA
  - SANDBOX-TEST-PLAN.md:3: "Agreed record convention, Zeke, 2026-11-18."
  - 2026-11-25, verbatim (BUILD-PACKAGE:1719): "Be sure to review the naming convention for the sandbox test created in the google doc here - 11/20 — Sandbox test record requirements (Zeke) each record will follow these naming conventions."
  - Guide L203 (11/25): the E2E records are "named by the conventions in this section".
  - No line explains why the mailbox was chosen. That any CentralReach email lands with him is an inference.
- **Phones:**
  - [G20] sets 212-555-NN01 to NN04, where NN is the round in two digits.
  - The 11/24 note (L200) and SANDBOX-TEST-PLAN.md:41 keep the digits `AAA-555-NNSS`, with the state's area code and a two-digit suffix per record.
  - So any round above 01 falls outside 555-0100 to 0199 by design. For example, round 10 gives 555-10xx.
  - No record shows the reserved fictional range was considered. That is a risk note, not an open requirement: CentralReach is production, and these numbers could in principle belong to real lines.
  - Raise it only if the orchestrator wants the reserved range. Changing it would alter his convention, so it would need his word.
- `sandbox-team-member-setup-2026-11-25.md` covers only the Team Member record, with test-safe values (L20). It holds nothing on the set records.

## Q12. Forced script writes to Contact-fed or workflow-owned properties in negative tests

**ANSWER: NOT SETTLED. No recorded client approval for these writes, and no word of his that explicitly forbids them.** Confidence: high.

- **Rule on record:**
  - Run sheet L223, decision 2: Zeke: "Run the whole test in the production configuration - yes." It continues: "Real sandbox workflows set every value a workflow sets in production." That second sentence is the sheet's wording, not his.
  - R4-2 (L87): "Contact-fed fields are filled by the sandbox workflows and property syncs, never written by a script." This is the orchestrator's reading of Zeke: "You must create a contact for the bcba and bt/rbt first … the contact in hubspot will trigger the workflow."
  - Spec section 10 (E2E-SCRIPT-CHANGES-SPEC:285) carves out exceptions: "BCBA `email` (the mirror; exceptions only as listed below as forced values) … `active_cases_count` (except the forced LV-31 clear)".
  - Those exceptions are a plan choice. His "1. Tes" (forced failures: yes; REVISION-2-LOG:38) was given for WH-503 and CR-400, not for these writes.
  - "Forced sandbox settings or schema changes count as live" (BUILD-PACKAGE:1734) is the orchestrator's reading.
- **Edits and the rows that need them** (`scripts/sandbox/e2e-plan.mjs`):

| Line | Edit | Row (requirement) | Workflow-driven alternative |
|---|---|---|---|
| :1240 | NY-W BCBA `email` → malformed | BCBA-102 (malformed primary email is unreadable, no clear) | Probably none: HubSpot validates the Contact `email` format, so the mirror cannot carry a malformed value (unverified). Otherwise OFFLINE-ONLY, or a named exception |
| :1243 | NY-W BT/RBT 2 `email` → malformed (G0-18 conditional) | BT-078 | Same as BCBA-102 |
| :1263, :1266 | restores of the two above | — | Not needed if the two are dropped |
| :1324 | NY-W BCBA `email` → blank | U2-3 (BCBA-104: a blank email on update, CentralReach keeps its primary email) | Clear the BCBA Contact's email and let the mirror copy it. This works only if the mirror workflow copies a blank (unverified) |
| :1325 | NY-W BT/RBT 1 `email` → blank | U2-3b (BT-077: record email blank, Contact untouched) | None: the row is defined as "Contact untouched". Matrix L661 already says: "If a sandbox sync refills it, stop: BT-077 falls back to OFFLINE-ONLY" |
| :1343 | CO-W BT/RBT 1 `active_cases_count` → blank | LV-31 (BT-106: a blank clears a value the integration wrote) | Remove the CO-W BT/RBT 1's Case associations so "BT - Active Cases Sync" recalculates. This only works if the workflow then blanks the field (it may set 0), and it would change other CO-W rows. Matrix L758 marks the row conditional |

- The `case_status` edits (:920, :1122-1140, :1337) run only if G0-15 shows no workflow owns `case_status`. They are already conditioned.
- **Question for the client:** "For the negative tests BCBA-102, BT-078, U2-3, U2-3b and LV-31, may the script set the record's `email` / `active_cases_count` directly (a forced value, restored afterwards), or should these be listed as exceptions because a workflow owns those fields?"
