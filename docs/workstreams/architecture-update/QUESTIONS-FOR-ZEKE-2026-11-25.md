# Questions for Zeke, consolidated (2026-11-25)

Source: section 4 of `open-items-tracker/review-1..4`, plus the items still waiting from the last chat. 41 review questions merged to 38, plus the coverage approval (batch 5). Shortest first. Answers are recorded verbatim in `BUILD-PACKAGE-DRAFT-2026-11-23.md` (eighth set, 2026-11-25).

Already decided, not asked: BP-11, PT-11 (decision 61), P-7, D-3, PT-40, A-18, O-62 ("Yes to all please"), NO-MERGE ("We will do your recommendation please"), O-43, O-14/O-18/O-19, GT-BASE (decision 14), leftover "English" entry ("This is uncesssary - mark completed").

## Batch 1: keep what the code sends today (yes / no each)
| # | Item | Question | Recommended | Why |
|---|---|---|---|---|
| 1 | O-21 | No separate Contact workflow for the Guardian fields? | Yes, none | Guardian name, email, phone are Case sync properties since 11/09 (guide L359, L509, L1314) |
| 2 | NL-g | Leave the test latitude/longitude on test client 5384589? | Yes | Test record; the API cannot clear them; retest baselines include them |
| 3 | O-20 | Keep sending BT/RBT `home_apt` as address line 2, and add it to the guide? | Keep | Address is incomplete without it; BCBA side already sends one |
| 4 | GT-138702 | Keep sending the HubSpot Case link to CentralReach field 138702, and add it to the guide? | Keep | Mirrors 138703, which the guide lists |
| 5 | R-10 | Keep contact form "RBT CO" for Colorado BT/RBTs (including Colorado + New Jersey), and add it to the guide? | Keep | Set only at create; New Jersey has no form of its own |
| 6 | Labels | Keep labels All Clients / All Employees / Clinical and the label removals, and add them to the guide? | Keep | Live today; staff filter on them |
| 7 | X-7 | Accept that a CentralReach edit made in the ~10 s between our read and update is overwritten? | Yes | Window is seconds; far safer than the old blanking update |
| 8 | O-69 | Send allergy texts "Not sure", "unknown", "NKA" as typed? | Yes | Two existing Cases, both outside phase one |

**Answer (Zeke, 2026-11-25, verbatim):**
- "1 yes"
- "2 yes"
- "3. keep https://docs.google.com/spreadsheets/d/19z3vue0JSkE0QlBO34_83EirCok4q65i?rtpof=true&usp=drive_fs"
- "5. If there cannot be a matched contact form for the state and employee type, use the admin form as a fallback default."
- "For the rest of the batch 1 questions, yes to all."

Orchestrator's reading: 1, 2, 6, 7, 8 accepted as recommended; 3 and 4 keep, with guide notes owed (not yet drafted); 6's guide text is already drafted (N-19). **5 (R-10): amended by his second message (below): the code stays as built "for now"; the admin-form fallback is a stated rule not applied now, revisit after cutover.** (Earlier reading, superseded: a new rule that changes the build.) Recorded in `BUILD-PACKAGE-DRAFT-2026-11-23.md` (eighth set) and the tracker.

## Batch 2: phase one rules, accept as built
| # | Item | Question | Recommended | Why |
|---|---|---|---|---|
| 9 | O-67 | Send service address line 1 as built; cleanup rules at phase two? | Yes | Staff-typed text, not a wrong record |
| 10 | O-68 | Send physician name as stored (", MD" stays); decide at phase two? | Yes | Display text only |
| 11 | O-17 | Leave BCBA Care Coordinator unsent until United Care creates a CentralReach field? | Yes | No field exists to target |
| 12 | R-6 | Accept that a staff label added within ~150 s of an integration label write may be undone? | Yes | Read lag; rare on new clients |
| 13 | H-Q6 / TRG-323 | Should the daily sweep skip records in error? | No | Only self-heal after an outage; item 20 caps retries |
| 14 | WD-RANGE | At clean-up, rewrite test employees' External System IDs in CentralReach to a non-7-digit value? | Yes | Stops a real Workday ID matching a test record |
| 15 | PT-32 | Close "save trigger lists in the repo" per decision 51? | Yes | Webhook-arrival rows are the proof |
| 16 | AR-10-11 | No extra live legs for X07a-10 and CASE-162? | Yes, none | Cannot run on 5338681; offline tests cover both |

**Answer (Zeke, 2026-11-25, second message, verbatim):**
- "Question 3."
- "Question 5  Just leave the code for the form in its current state for now."
- "Batch 2: phase one rules, accept as built."
- "11 I created a care coordinator field in the metadata. Please fetch the field ID so you can map to it."
- "12 no, please resolve this so our labels are added correctly."
- "13 No"
- "14 Yes"
- "15 Yes"
- "17 Yes, none"
- "For the remainder, yes."

Answer note (orchestrator's reading): 9 and 10 accepted as built (phase two decides). **11 O-17: not accepted as "unsent"; he created a Care Coordinator field in CentralReach metadata; field ID being fetched; becomes builder work, field ID pending.** **12 R-6: NOT accepted; fix the label-undo case; blocker for phase one cutover, owner builder, fix options being analysed.** 13 H-Q6: the sweep does not skip records in error. 14: rewrite the test employees' External System IDs at clean-up (S13). 15: PT-32 closed. "17 Yes, none" is read as question 16 (AR-10-11: no extra live legs), since question 17 had not been asked; being confirmed with him. "Question 3." is read as a pointer to his batch 1 answer 3 (nothing new).

## Batch 3: production and sandbox set-up
| # | Item | Question | Recommended | Why |
|---|---|---|---|---|
| 17 | PT-42 | Production runs on the same Function App (`centralreachserverless`), switched at cutover? | Yes | Simpler; sandbox testing stops at the switch |
| 18 | PW-FILTER | Add "create date after cutover date" to each production promote list? | Yes | Only filter that stops the mistake case |
| 19 | PD1 | Create `referral_other` in production as a property sync, fixing the sandbox first? | Yes | Decided 11/23; sandbox has the wrong type |
| 20 | P-5 / TRG-084 | Build the creates workflow in the sandbox now and test once? | Yes (A) | It is the phase one gate |
| 21 | PT-43 + P-11 | Which inbox gets dead-letter and poller-failure emails? | Danny + a shared United Care inbox + you | Runs unattended; today only the subscription Owner |
| 22 | P-11 | For the forced-failure test, remove labels on test record 5385357 on the CentralReach screen? | Yes | Test record; unblocks TRG-321/330 |
| 23 | P-8 | Is the payor-status workflow in the sandbox? | Say what is true | If no, LBL-082 becomes a first-week production check |
| 24 | P-10 | Which BT 1 start-date property does the 1 PM workflow read, and does the sandbox run it? | Name it, or accept as first-week check | Sweep catches the flip within a day |

**Answer (Zeke, 2026-11-25, third message, verbatim):** terminal output of `find-cr-new-metadata-fields.mjs`: "Name holds "coordinator" (2): 138851 | Care Coordinator | type: input | contact type: Client; 140495 | Care Coordinator | type: input | contact type: Employee". Then:
- "question 11 ... BCBA: Care Coordinator - First Name `care_coordinator_first_name`, Last Name `care_coordinator_last_name`, Email `care_coordinator_email` (same three for Case — Record owner coordinator export v2)"
- "Anything that needs to be moved over into production will be deployed from the HubSpot sandbox. Pause here. We don't need to build or test anything in the HubSpot production until the full end-to-end test in the sandbox is completed."
- "21. Zeke's Optidge address for now"
- "23. Use the per-state label fields: ny_insurance_labels (MCD FFS-NY, Aetna-NY, Cigna-NY, Carelon-NY), nj_insurance_labels, co_insurance_labels. A live workflow keeps them in step with the payor statuses. Don't use credentialed_insurances__ny (1 BCBA filled). This also answers the three TBD rows and the "not built for NY" note:  NY is built. BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO) - workflow is turned on in sandbox to test"
- "24. This workflow - ZZ TEST COPY (delete later) - BT/RBT - Start Date 1 Compliance (CR Review, EVV, E-Verify) - [Custom Code] - its' turned on  care coordinator field is attached as context in the chat."

Answer note (orchestrator's reading): **11 O-17: Employee field "Care Coordinator" = 140495 (new; the catalog had only 138851 on the Client); builder maps the BCBA first/last/email to it; value format and whether the email is sent are being verified (pending).** "Pause here": production set-up deferred until the sandbox end-to-end test is complete; **17 PT-42, 18 PW-FILTER, 19 PD1 NOT answered, kept open, not to be asked again before then.** 20 P-5 and 22 P-11 (label removal on 5385357): not answered, still open. **21 PT-43: alert emails go to Zeke's Optidge address for now;** production receivers set at cutover (P-11's email half settled for the sandbox). **23 P-8: payor-status workflow is ON in the sandbox;** labels come from ny/nj/co_insurance_labels, not credentialed_insurances__ny; whether the code reads all three and the effect on B38 and LBL-082 are being verified (B38 not closed). **24 P-10: the ZZ TEST COPY workflow is ON;** the start-date property name is still not stated (half open). R-6 (batch 2): fix depends on a ~20-call live test on a test record with hand-added labels (r6-label-read-lag-options-2026-11-25.md); awaiting Zeke's go-ahead. "17 Yes, none" (batch 2) still read as question 16, unconfirmed.

**Batch 3 follow-up (Zeke, 2026-11-25, two further messages, verbatim):**
- Message A: "Why do I need to do this by hand? Do you not have the ability to add and remove the labels and test this with a background worker?"
- Message B: "How I've taken your answers: #11 Insert the care coordinator's first name, last name, and email into the metadata field. Separate each with a line. First Name / Last Name / email. Question 20 yes create this in the sandbox with a script please. A worker here can't call CentralReach at al - please give me the scripts to ru and I'll paste the output. So the test splits into two parts: - let's proced with this"

Answer note (orchestrator's reading): **11 O-17: BCBA value in Employee field 140495 is three lines (first name, last name, email), from care_coordinator_first_name/last_name/email; format and email settled for the BCBA.** Unsettled, being put to him: whether Case field 138851 changes to the same three lines; blank-part handling. Builder work; guide note owed. **20 P-5 / TRG-084: yes; the creates workflow is built in the sandbox by a script Zeke runs (being written, created OFF); no decision needed; open until the workflow exists and its test passes.** **R-6: two-part label timing test approved (scripted part plus one hand click); he runs the script and pastes the output; script being written.** Standing rule: CentralReach scripts go to him to run. Still unanswered: 22 (P-11, label removal on 5385357); "17 Yes, none" read as question 16.

## Batch 4: send-back, client questions, housekeeping
| # | Item | Question | Recommended | Why |
|---|---|---|---|---|
| 25 | NL-f | Pay types/codes: name one existing of each (A), or stop employee updates when those lists are filled (B)? | A if you can read them; else B before cutover | Real payroll fields sent back untested |
| 26 | NL-d | Ask Danny whether United Care keeps employee SSNs in CentralReach? | Yes | If no, the item closes |
| 27 | SG-5 | Send CentralReach support the question: is a filled SSN returned in full or masked? | Yes, before cutover | Decides whether the guard ever stops an update |
| 28 | B38 | May Danny send the credential-label mapping question? | Yes, after cutover | Four payor labels added by hand meanwhile |
| 29 | LG-UC | Send United Care the 9 open questions; accept built behaviour meanwhile? | Yes | None changes a new record |
| 30 | O-29 | Danny tells staff: edit mapped fields in HubSpot, not CentralReach? | Yes | A HubSpot change overwrites them anyway |
| 31 | O-61 | One-JSON-line logging (item 13) after phase one? | After | Touches every log line just before cutover |
| 32 | OI-4 | API version migration: Optidge builder, ticket after cutover? | Yes | Only HubSpot v3/v4 calls in `src/` |
| 33 | R-41 (+R-4, R-17, R-27, OI-1.11) | Accept for phase one; decide at phase two readiness? | Yes | Existing-record matters |
| 34 | PT-56 / PT-55 | Accept the lighter review of guide lines 705-1280 and 1616-1754; close PT-55? | Yes | Later passes covered them |
| 35 | GD-LEFT | Any guide inserts for left-over history lines? | No | Live rows covered |
| 36 | PT-09 | Was anything lost after "I ne..."? | Skip | Unless you remember |

**Answer notes added 2026-11-25 (afternoon).**
- Question 22 (P-11): Zeke asked "What labels do I remove on the test record for question 22?" Answer given: all labels on test employee 5385357, noted or screenshotted first, restored by hand as soon as "Retries used up" shows and before the next poll. Orchestrator's reading (not his words): he accepts the record-isolated method; not an explicit yes.
- Cutover day: "Yes to cutover day." Orchestrator's reading: records created ON the cutover day are enrolled; `create-creates-workflow.mjs` changed to match (dry run checked).
- 1 PM test (P-10): "Tell me exactly what I need to do to test 1 pm sit. Give me the links that I need to hand-set the staffing status on." Orchestrator's reading: the hand-set step is accepted (not an explicit yes); S4: CO Case and NJ Case `staffing_status` "97151 Services" to "Staffed 97153", expect label 1156746.
- NJ options: "Yes, add Aetna and Cigna to the NJ_insurance_labels in the sandbox." Zeke adds them by hand (tracker NJ-OPTIONS).

**Batch 4 verification (2026-11-25), source `batch4-verification-2026-11-25.md`.** Settled without asking: 32 OI-4 (build already v3/v4 only; guide date September 2027), 33 R-41 group (phase two per the guide), 34 PT-55/PT-56 (closed), 35 GD-LEFT (no inserts). Still to ask, with recommendations: 25 NL-f, 26 NL-d, 27 SG-5 (fold into 26), 29 LG-UC, 30 O-29, 31 O-61, 36 PT-09. Question 28 was already settled.

**Answer notes added 2026-11-25 (late), batches 4 and 5.** Verbatim words are in `BUILD-PACKAGE-DRAFT-2026-11-23.md`, "Eighth set, batch 4 and 5 answers and the end-to-end rule". Orchestrator's reading (not his words):
- 26 NL-d: "Unless SSN is marked as a field that we are mapping in google drive don't include it." SSN is not a mapped field in the guide, so it is not included: no SSN question to United Care, no SSN mapping; the SSN guard is unchanged.
- 27 SG-5: falls under "for the rest yes to all", but unclear whether he still wants the CentralReach support question given 26; being asked.
- 25 NL-f and 30 O-29: no answer; being asked again. 31 O-61: "Please log" is ambiguous (build the JSON logging now, or note it); being asked.
- 29 LG-UC: yes (Danny chases the 11/18 questions; CLB-050 retired). 36 PT-09: yes, closed. LG-UC stays open as "Danny chasing".
- Test-plan questions: a second sandbox user exists (B11-2 can run); test labels may stay on the NY test BCBAs until clean-up.

## Batch 5: coverage conditions (after the ledger worker reports)
Exception classes (155 / 33 / 32 / 20 / 7), the BLOCKED lines by cause and owner, the two conventions with samples.

**Answer notes added 2026-11-25 (late).** Batch 5 is NOT approved and the draft sheet (`BATCH-5-COVERAGE-CONDITIONS-2026-11-25.md`) is superseded. Zeke's rule: "I expect every line that can run in the sandbox to be run live, with exceptions only where it is physically impossible." The coverage is being re-audited under it (`coverage-reaudit-run-everything-live-2026-11-25.md`, in progress). Orchestrator's recommendations, awaiting his confirmation: re-run all 45 cells that lean on the 11/23 old-build runs on the new build; the label screen-edit test is part of the gate. The end-to-end test runs in a separate orchestrator chat with testers and reviewers of the testers.

## Batch 6: sequence, each on your word at that step
| # | Item | Question | Recommended |
|---|---|---|---|
| 37 | Item 20 first | Build item 20, SG-1, SG-2, README, then deploy once? | Yes; one deploy serves retest and cutover |
| 38 | AZ-LIST, D-1, PT-49, A-13, GUIDE-B1..B3 | Approve the Azure write list "ask me at each step"; deploy word; refresh rounds 1, 2, 4; keep BL5 and check label 1107647 at phase two; guide batches 1, 2, 3 | Yes to each, asked again at its step |

**Answer notes added 2026-11-25 (evening), end-to-end configuration.** Verbatim words are in `BUILD-PACKAGE-DRAFT-2026-11-23.md`, "Eighth set, end-to-end configuration answers (2026-11-25, evening)". Orchestrator's reading (not his words):
- Gate: the record gate property (`sandbox_test_field` in the sandbox) AND the path checkbox, enforced in code (builder item started; BUILD-PLAN decision 76 owed). Production's additional gate property is confirmed after the sandbox end-to-end test (final production deploy).
- The whole test runs in the production configuration: creates and promote workflows on throughout (the three creates workflows are on by Zeke's choice), real sandbox workflows instead of hand-set values, two fresh record sets per state (one by webhook, one by poller) with Case, BCBA, BT/RBT and Contacts, named per the guide's 11/20 note; the same records serve the update tests.
- PT-42 (question 17 area): answered, same Function App with a settings switch at cutover. TRG-322 after cutover. LV-45 dropped. Label screen-edit test is a gate row. Guide update authorised before the test.
- After the sandbox test: workflows and fields to production, then one final round with test records in production.
- Still unanswered: 8 (active-cases workflow), 9 (who runs credentialed scripts), 10 (promote trigger screenshot not received), 12 (commit go-ahead).
