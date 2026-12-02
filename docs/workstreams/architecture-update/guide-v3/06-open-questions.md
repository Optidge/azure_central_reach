# Open questions for the CentralReach and HubSpot integration: what is still undecided, and who answers

> Index: 00-start-here.md. Current as of 2026-12-02 (latest decision D-2026-12-02-25).

Every item of the guide that is not decided yet: 26 in all. 8 wait on Zeke, 9 wait on United Care, 6 are items that only need Zeke's confirmation, 2 are confirm items for Danny and 1 is a confirm item for United Care; the confirm items do not hold up a decision. Zeke answered the open questions on 2026-11-26 and 2026-12-02 (two rounds that day); 39 questions are closed and listed under "Closed questions" with the decision that closed each, one of them (Q-037) as parked. No proposal is waiting. Each open question names the requirement rows it holds up, what is already settled, what each source says, and whether the answer changes the code.

## Open questions by owner

| Group | Who answers | Questions | Q IDs | Where |
|---|---|---|---|---|
| Waiting on Zeke | Zeke | 8 | Q-004, Q-008, Q-016, Q-018, Q-022, Q-028, Q-032, Q-064 | 06a-open-questions-zeke.md |
| Waiting on United Care | United Care | 9 | Q-020, Q-021, Q-024 to Q-027, Q-029, Q-035, Q-060 | 06b-open-questions-united-care.md |
| Proposed in the guide, awaiting Zeke's confirmation | Zeke | 0 | none open (Q-046 to Q-051 closed) | this page |
| Confirm only | Zeke | 6 | Q-052 to Q-056, Q-065 | this page |
| Confirm with Danny | Danny | 2 | Q-062, Q-063 | this page |
| Confirm with United Care | United Care | 1 | Q-061 | this page |

United Care's open answers block production only, not the build or sandbox testing (ALL-R-013 in 01-rules-all-entities.md).

## How to read a question row

- **Q ID** is the stable number of the question. A requirement row in pieces 01 to 05 names it in its Open question column. "card O1" is the review card of the requirements review of 2026-11-25 that holds the full evidence; 07-decision-log.md names the same card as the source of its entry.
- **Question** is one sentence, worded so that it can be sent as it stands.
- **Requirement(s)** lists the rows the answer changes. Rows after "Also" only point to the question.
- **What is settled so far** is what a dated decision or a read-only check already fixes. Decision IDs (D-YYYY-MM-DD-NN) are entries of 07-decision-log.md.
- **What the sources say** sets the guide (the old guide and its dated notes), United Care's workbook and the build side by side. A source that is not named was not found to say anything on the point. "As built" describes the code today; it is not a decision.
- **Answer choices** come from the review card. "Not listed in the sources" means no source offers choices.
- **Recommended** is filled only where the review recommended an answer, or where Zeke asked for a recommendation; such a recommendation is labelled with its author and date and is not a decision until Zeke accepts it.
- **Code change depends on it?** says whether an answer would change the integration code, and which answer.

When a question is answered, the answer is logged as a new entry in 07-decision-log.md, the requirement rows are updated, and the question is removed from this piece. Its Q ID is not reused.

## Closed questions

| Q ID | Closed on | Why | Decision |
|---|---|---|---|
| Q-001 (card O1) | 2026-11-26 | Zeke: "Yes, that is the rule". Every guide and workbook row goes into the matrix unless explicitly excluded (ALL-R-047). | D-2026-11-26-03 |
| Q-002 (card O3) | 2026-11-26 | Zeke: drop old guide line L186; the guide wins everywhere (ALL-R-051, ALL-R-052). | D-2026-11-26-05 |
| Q-003 (card O4) | 2026-11-26 | Zeke: the checked CentralReach IDs and exact names are kept in the guide (ALL-R-049); a label marked "not in CentralReach yet" that the map shows as to be added is required (ALL-R-042). | D-2026-11-26-06 |
| Q-005 (cards C8, B14) | 2026-11-26 | Zeke: unreadable date of birth text is an error and nothing is sent until the date is fixed, as built (ALL-R-038). Card B14 asks also for values to be normalised: scope and rules settled on 2026-12-02 (Q-059; D-2026-12-02-06, D-2026-12-02-25). | D-2026-11-26-26; D-2026-11-26-22 |
| Q-006 (card A10) | 2026-11-26 | Zeke: the poller stops creating Cases; Case create is webhook only (CASE-R-014). Code change needed. | D-2026-11-26-13 |
| Q-007 (card A13) | 2026-11-26 | Zeke: a blank is sent when both hours are blank, as built (CASE-F-054). His read-only check of filled hours is listed below. | D-2026-11-26-14 |
| Q-009 (card B4) | 2026-11-26 | Zeke: an offline-only exception with its unit tests (BCBA-R-008, BCBA-R-010). | D-2026-11-26-16 |
| Q-010 (card B5) | 2026-11-26 | Zeke: an offline-only exception with its unit tests (BCBA-R-008, BCBA-R-010). | D-2026-11-26-17 |
| Q-011 (card B6) | 2026-11-26 | Zeke: an offline-only exception with its unit tests; no test creates an employee in CentralReach with a Workday ID (BCBA-R-008). | D-2026-11-26-18 |
| Q-012 (card B7) | 2026-11-26 | Zeke: one test BCBA per state, NY, CO and NJ (BCBA-R-011). | D-2026-11-26-19 |
| Q-013 (card B9) | 2026-11-26 | Zeke: never clear; keep what CentralReach holds (BCBA-F-008). Code change needed. | D-2026-11-26-20 |
| Q-014 (card B10) | 2026-11-26 | Zeke: clear only a value the integration wrote, as built (BCBA-F-018). | D-2026-11-26-21 |
| Q-015 (card B14) | 2026-11-26 | The question asked what happens when a filled BCBA `date_of_birth`, `employee_phone`, `state_home` or `gender_new` cannot be converted. The old guide's dated note of 2026-11-21 (D-2026-11-21-03, Zeke) already answers it for phone, state and gender: on the Case, the BCBA and the BT/RBT the run ends as `error` and nothing is sent (ALL-R-037, BCBA-F-023). The date of birth part is the same question as Q-005 and is asked there. | D-2026-11-26-02 |
| Q-017 (card D27) | 2026-11-26 | Zeke: "Location" is the home state, `state_home`, as built (BT-F-011, BT-F-026). | D-2026-11-26-34 |
| Q-019 (cards O2, D14, D15) | 2026-12-02 | Zeke: HubSpot is the source of the employee External System ID; nothing is written back to `external_system_id` (ALL-R-009). The Employee ID is the CentralReach `contactId` (ALL-R-007). | D-2026-12-02-02; D-2026-11-26-04 |
| Q-023 | 2026-12-02 | Zeke: "yes for now": the employee create signal stays Entered in CentralReach = Yes (BCBA-R-002, BT-R-003). A return to the original trigger stages of each entity is a confirm item for United Care (Q-061). | D-2026-12-02-10 |
| Q-030 (card A7) | 2026-11-26 | Zeke: show "Yes-F84.0", as built (CASE-F-039). | D-2026-11-26-12 |
| Q-031 (card A15) | 2026-11-26 | Zeke: a semicolon with no space, as HubSpot stores it (CASE-F-028). | D-2026-11-26-15 |
| Q-033 (card D1) | 2026-11-26 | Zeke: send Active Client IA and the five Initial Assessment stage labels alongside Active Client (CASE-L-031 to CASE-L-036). Code change needed. | D-2026-11-26-27 |
| Q-034 (card D2) | 2026-12-02 | Zeke: only the parent Active Client (or In-Active Client) label from `case_status`, with the staffing, state and service location labels: the seven Active Client sub-labels are not sent (CASE-L-037 to CASE-L-043). Their confirmation is asked of United Care as Q-060; whether the answer also covers Active Client IA and Paused is asked as Q-064. | D-2026-12-02-17 |
| Q-036 (card D4) | 2026-11-26 | Zeke: send Paused while the stage is `1344955718`, removed when it changes (CASE-L-045). Code change needed. | D-2026-11-26-29 |
| Q-037 | 2026-12-02, parked | Parked, not counted as open for anyone. Standing position, in Zeke's words: "No client funding-source label is sent at all since United Care's note of 2026-11-19, "No payor tags in CentralReach for now" (D-2026-11-19-02, D-2026-11-25-128), so the question is parked. If funding labels are turned on, United Care creates these labels first." (CASE-L-028) | D-2026-12-02-19 |
| Q-038 | 2026-12-02 | Zeke: Hot Lead, Warm Lead and Cold Lead stay in HubSpot (CASE-L-018). | D-2026-12-02-20 |
| Q-039 | 2026-12-02 | Zeke: no; a HubSpot workflow sets the value (CASE-L-013). | D-2026-12-02-21 |
| Q-040 (cards D16, D25) | 2026-12-02 | Zeke: the BCBA Primary Email source is `ucaba_email_address` (BCBA-F-005, BCBA-F-024). Code change needed; existing BCBAs need it filled. | D-2026-12-02-03 |
| Q-041 (card D17) | 2026-12-02 | Zeke: yes, the same values; keep reading the BCBA record (BCBA-F-002, BCBA-F-003, BCBA-F-007). The record review he asked for on 2026-11-26 is no longer needed. | D-2026-12-02-22 |
| Q-042 (card D18) | 2026-12-02 | Zeke: labels only for now; the four "Credentialed with" fields stay empty (BCBA-F-030). Whether the fields are needed as well is confirmed with Danny (Q-062). | D-2026-12-02-23 |
| Q-043 (card C2) | 2026-11-26 | Zeke: leave the BT/RBT personal email out for Phase I (BT-F-025). | D-2026-11-26-24 |
| Q-044 (card D20) | 2026-11-26 | Zeke: the full address, as built (BT-F-014). | D-2026-11-26-33 |
| Q-045 (card D31) | 2026-12-02 | Zeke: use `email` on the BT/RBT record, as built (BT-F-005, BT-F-027). Whether a BT/RBT work email exists is confirmed with Danny (Q-063). | D-2026-12-02-24 |
| Q-046 (card A1) | 2026-11-26 | Zeke: confirmed as built (CASE-R-031, BCBA-F-021). | D-2026-11-26-07 |
| Q-047 (card A6) | 2026-11-26 | Zeke: a go-live checklist item (CASE-R-034; cutover tasks in 10-architecture-operations.md). | D-2026-11-26-11 |
| Q-048 (cards A2, A21) | 2026-12-02 | Zeke: not mapped; there are no separate per-BT hour fields (CASE-F-063). | D-2026-12-02-01 |
| Q-049 (cards A3, A22) | 2026-11-26 | Zeke: confirmed as built, `insurance_id_3` is not mapped (CASE-F-068). | D-2026-11-26-08 |
| Q-050 (cards A4, A23) | 2026-11-26 | Zeke: confirmed as built, `insurance_id_4` is not mapped (CASE-F-069). | D-2026-11-26-09 |
| Q-051 (card A5) | 2026-11-26 | Zeke: confirmed as built, no physician pair for an Unsure or blank insurance type (CASE-F-036). | D-2026-11-26-10 |
| Q-057 (card A2) | 2026-12-02 | Zeke: Approved Auth Hours follows the guide, the authorization-track properties from Sara's answer of 2026-10-22 (CASE-F-021, CASE-F-073). His earlier note and ruling naming `hoursunits__approved_cpt_codes__ongoing` are superseded on this point. No code change. | D-2026-12-02-04 |
| Q-058 | 2026-12-02 | Zeke: fill in both `ucaba_email_address` and `email` on BCBA records, test records included (BCBA-R-006). The integration reads `ucaba_email_address`. | D-2026-12-02-05 |
| Q-059 (card B14) | 2026-12-02 | Zeke: normalisation applies to the Case, the BCBA and the BT/RBT, for phone, state and gender. The check of 2026-12-02 found the format rules already built (src/lib/fieldFormats.mjs); they are written into ALL-R-037 and BCBA-F-023. No code change. Three points are not proven and are listed under "Checks requested by Zeke, not run yet". | D-2026-12-02-06; D-2026-12-02-25 |

## Proposed in the guide, awaiting Zeke's confirmation

None is open. The old guide worded six items as "Proposed, for Zeke to confirm" on 2026-11-24 (Q-046 to Q-051). Zeke confirmed them on 2026-11-26 and 2026-12-02; they are listed under "Closed questions", and no requirement row has the status Proposed any more.

## Checks requested by Zeke, not run yet

Zeke's answers ask for these read-only checks or follow-ups. None has been run; each is recorded in the decision entry named. A check never changes a requirement by itself: its result is logged as a new entry first. On 2026-12-02 three checks of 2026-11-26 were dropped because his answers settled them (the Approved Auth Hours source, D-2026-12-02-04; the review of one production BCBA record, D-2026-12-02-22; the BT/RBT primary email in production, D-2026-12-02-24), and the normalisation check was run (D-2026-12-02-25); the three points that check could not prove are listed here.

| What | Which record or property | Why | Asked in |
|---|---|---|---|
| See how filled BT/RBT work schedule hours land in CentralReach | One production Case with `hours_bt_work_schedule_1` or `bt_rbt_2_work_schedule` filled, and its CentralReach Total Assigned Hours (134331) | To see how, and whether, the hours map into CentralReach; the both-blank rule is already decided (CASE-F-054) | D-2026-11-26-14 (card A13) |
| See how CentralReach holds "Female" | One test client or test employee created with gender female, read back from CentralReach (`contact.gender`) | The saved CentralReach reads show only `Male`; `Female` in that form is assumed (ALL-R-037) | D-2026-12-02-25 |
| See phone and state on an employee test record | The test BCBA, or a BT/RBT test employee, read back from CentralReach after its Contact has synced phone and state (`contact.phoneCell`, `contact.stateProvince`) | The 10-digit phone and the 2-letter state are proven on other employee reads, not on an employee test record | D-2026-12-02-25 |
| Read the `state_home` option list | BCBA and BT/RBT `state_home` property definition (sandbox; production read-only if needed) | The code accepts the 50 states and DC; the option list is assumed to hold no other value (a territory would end as error) | D-2026-12-02-25 |
| Update United Care's metadata workbook for Employee ID and External System ID | Workbook rows for the BCBA and the BT/RBT ("Employee ID", "External System ID") | Zeke asked for the guide and "the metadata sheet" to be updated; the guide is updated, and editing the workbook needs a go-ahead | D-2026-11-26-04 (card O2) |
| Read filled production values of the referring physician Medicaid ID | Case `referring_provider_medicaid_id` (production) | No change if the values hold the state and the ID (Q-008) | D-2026-11-26-36 (card D30) |

## Confirm only

These items are decided in the guide, from a source other than Zeke's own recorded words. Nothing is open except his confirmation. Other answers that the requirements review took from the deployed mapping under Zeke's rule of 2026-11-25 (D-2026-11-25-070) were not flagged for him and are not listed.

| Q ID | Item | Requirement(s) | Decided from | What to confirm |
|---|---|---|---|---|
| Q-052 | Every BT/RBT record gets the header label Behavior Technician/ RBT (1131825), as every BCBA gets the BCBA header label. | BT-L-003 | D-2026-11-25-065, requirements review, applied from Zeke's rulings of 2026-11-25. It rests on United Care's workbook (row TL-05: "All BTneed one overall lable so we can sort then below are subcategories") and on the CentralReach label read (D-2026-11-25-064), not on Zeke's recorded words. The workbook does not say whether a BT/RBT whose `bt_rbt_type` is blank or `BT to RBT` also gets it; the row reads it as every BT/RBT. | Confirm the label for every BT/RBT record. Not built: the code change (add 1131825 to the labels required on every BT/RBT) follows the confirmation. |
| Q-053 | In the verbatim quotes of the decision log (07-decision-log.md and its parts), email addresses, HubSpot record IDs of people and Cases, Workday ID values, CentralReach IDs of real people and street addresses are replaced with "[removed]". IDs of test records made for this project are kept; the archive keeps one CentralReach test employee number inside a quoted old row. | none (a rule of the guide itself) | Rule 7 of 07-decision-log.md, a working rule of the rewrite of 2026-11-26; it is not among the points Zeke approved in D-2026-11-26-01. The old guide held these values in Danny's message of 2026-11-18 and in the open items of 2026-11-17. | Confirm that the values stay masked in this guide, or say which ones to restore. |
| Q-054 | No Care Coordinator value is sent for a BT/RBT (row BT-F-029). | BT-F-029 | Inferred: no line of the old guide states it. It follows from D-2026-11-23-07 (the Care Coordinator properties are on the Case and the BCBA) and from the fact that the old guide has no BT/RBT Care Coordinator row. | Confirm that the row stays as a "not sent" requirement, or have it removed. |
| Q-055 | Three rulings of 2026-11-25 are logged as Zeke's but in the team's wording, because his own words are not in any source: no Workday ID at create on test records (D-2026-11-25-038); sandbox end-to-end testing is paused until the requirements and test matrix is rebuilt and approved (D-2026-11-25-042); a question may be answered from the deployed mapping, and a live read counts as a citation (D-2026-11-25-070). | BCBA-R-008, BT-R-030 | The testing chat of 2026-11-25, as recorded by the team. | Confirm that the three entries say what Zeke decided. |
| Q-056 | The private app scopes `crm.schemas.deals.read`, `crm.schemas.custom.read` and `crm.schemas.contacts.read` are needed only if the code reads property definitions or pipelines. | none (a hand-off item in 10-architecture-operations.md) | D-2026-11-14-08, Danny. 10-architecture-operations.md lists the item as "Answered; the schema scopes are to confirm". | Confirm at cutover whether the production app needs the three schema scopes. |
| Q-065 | Zeke's answer on Q-035 pastes the guide line "sends only In-Active Client from case_status; its stage table of October 22 records "Inactive" only" and asks for the question to stay open. It is recorded as received, not as a decision; CASE-L-044 stays as built. | CASE-L-044 | D-2026-12-02-18 (interim, 2026-12-02); his interim answer of 2026-11-26 was "Yes, send Discharged for stage 1315313037 only", pending a review with Danny (D-2026-11-26-30). | Is the guide line you pasted for Q-035 (only In-Active Client from `case_status`) your decision, replacing your 11/26 interim answer to send Discharged? |

## Confirm with Danny

Zeke's answers of 2026-12-02 decided these points and asked for a confirmation with Danny. The decision is in force; a confirmation that changes it is logged as a new decision entry.

| Q ID | Item | Requirement(s) | Decided | What to confirm |
|---|---|---|---|---|
| Q-062 | The CentralReach "Credentialed with" fields: Credentialed with Medicaid NY (134444), Credentialed with Aetna (134445), Credentialed with Medicaid CO (134446), Credentialed with Cigna (134466). | BCBA-F-030 | Labels only for now; the four fields stay empty (D-2026-12-02-23, Zeke). | Do we need to fill in the fields as well? If yes, the text for each field is needed, and filling them is new code. |
| Q-063 | The BT/RBT primary email. | BT-F-005 | Use `email` on the BT/RBT record (D-2026-12-02-24, Zeke). | Is there a work email for the BT/RBT records? Currently only the field `email` is in use. |

## Confirm with United Care

| Q ID | Item | Requirement(s) | Decided | What to confirm |
|---|---|---|---|---|
| Q-061 | The employee create signal. | BCBA-R-002, BT-R-003 | Entered in CentralReach = Yes stays the create signal for now (D-2026-12-02-10, Zeke). | Zeke's note: "we may need to switch this back to the original trigger stages for each entity for a future state". Confirm with United Care whether, and when, the create signal should go back to the original trigger stages of each entity. The guide does not record which stages those are, so United Care names them. A change would alter the create signal in the code and in the HubSpot creates workflow. |

## Hand-off items in 10-architecture-operations.md and their questions

The list "Still open with United Care" in 10-architecture-operations.md gives the current state of each old hand-off item. The open ones are asked here once:

| Item in that list | Question |
|---|---|
| 6. Workday ID timing (the order is settled for both since 2026-12-02; the BCBA alerts are open) | Q-022 |
| 7. Workday ID format | Q-021 |
| 8. One Workday ID on two records | Q-025 |
| 9. `external_system_id` clean-up | Q-026 |
| 10. Employees already in CentralReach (Phase II) | Q-027 |
| 11. Follow-up questions on the Workday ID alerts and the date of birth | Q-028, Q-029, Q-020, Q-026 |
| 12. Temporary External System ID | Q-024 |
| 13. The seven questions sent to United Care on 2026-11-18 | Question 1: Q-024. 2: Q-022 (the alerts part; the order is settled). 3: Q-023, closed (confirm item Q-061). 4: Q-028. 5: Q-029. 6: Q-020. 7: Q-026 |

Items 1 to 5 of that list are closed or deferred and have no question. The item "The private app's scopes" in the list "For you to confirm" is Q-056.
