# Zeke's follow-up answers applied to guide-v3 (2026-12-02, second round)

Source: zeke-followup-answers-2026-12-02.md (his words verbatim, with the coordinator's context note), the coordinator's brief, and the coordinator's three corrections of the same day (listed at the end). Check result used for Q-059: normalisation-check-2026-12-02.md. No network calls, no git writes, src/ read only. A backup of guide-v3 as it stood before this pass is in the session scratchpad (`ap2/backup`).

## Summary

- 22 decision entries added: D-2026-12-02-04 to D-2026-12-02-24 (one per answer, in the order of his message) and D-2026-12-02-25 (finding: the format check for Q-059). New part file 07a-decision-log-2026-12-02-04-to-2026-12-02-25.md; the old parts 07a to 07l were renamed 07b to 07m (content unchanged except the supersede links below). 07-decision-log.md: 454 entries; its one-line column is now cut at 40 characters (it would have passed 50,000 characters at 48).
- Questions: 11 closed (Q-023, Q-034, Q-037 parked, Q-038, Q-039, Q-041, Q-042, Q-045, Q-057, Q-058, Q-059). 5 added: Q-060 (United Care), Q-061 (confirm with United Care), Q-062 and Q-063 (confirm with Danny), Q-064 (Zeke). Q-022, Q-028 and Q-032 moved from United Care to Zeke. Q-035 reworded and kept open for United Care.
- 03-bcba-requirements.md was at 49,958 characters after the edits; the section "BCBA fields not mapped" (BCBA-F-024 to BCBA-F-038) was moved unchanged to the new file 03a-bcba-fields-not-mapped.md, and 00-start-here.md lists it.
- Replaced wording archived verbatim: last section of each 11c file ("Rewritten-guide wording replaced by Zeke's follow-up answers (2026-12-02)"): case 12 blocks, bcba 10, btrbt-and-rules 12, labels 19; one row added to 11-archive.md.
- Item 4 of his follow-up ("Nothing more needed here", the O2 note sentence): nothing changed.

## Per answer

| Q | His words (verbatim) | Rows and files changed | Decision | Code |
|---|---|---|---|---|
| Q-057 | "1. Follow what the guide says. the authorization-track properties (n97153_approved_assessment_hours_auth_req / ia_hours_from_the_ia, from Sara's 10/22 answer)" | CASE-F-021, CASE-F-073 (Latest decision, Q cleared); 08b workbook row "Hours/Units - Approved CPT Codes - Ongoing" (last column); 06 (closed; Approved Auth Hours check removed); 06a (row removed). D-2026-12-02-01 set "current (superseded in part)": his A2 note and ruling naming `hoursunits__approved_cpt_codes__ongoing` are superseded on this point. | D-2026-12-02-04 | None (as built) |
| Q-058 | "2. Fill  in both ucaba_email_address and email" | BCBA-R-006 (requirement, Latest decision, HubSpot, On create, Q cleared); 08b BCBA `email` row; 06, 06a. D-2026-12-02-03 untouched. No required-create-field rule changed: ALL-R-030 lists CentralReach's required fields, and the primary email stays `ucaba_email_address` (BCBA-F-005). | D-2026-12-02-05 | None new (BCBA-F-005 still needed) |
| Q-059 | "3. It applies to the BCBA, the case, MBT/RBT. Phone state engine needs to be normalized. If you need to have a background worker, check the values of how the phone state and gender come through from CentralReach, then do a check so you know how the field needs to be normalized." | ALL-R-037 (requirement now states the rules; Latest decision; Built; Q cleared); BCBA-F-023 (requirement sentence, Latest decision, Q cleared); 06 (closed; three checks not run added); 06a (row removed). | D-2026-12-02-06 (scope), D-2026-12-02-25 (finding) | None: built in src/lib/fieldFormats.mjs (the earlier "code change needed for normalisation" is no longer needed) |
| Q-020 | "Q-020 (card C1) - still open. Mark it as pending United Care with include What the sources say (guide, workbook, build)" | 06b row: settled cell note; "What the sources say" as **Guide**, **Workbook**, **Build** (workbook silent). Rows unchanged. | D-2026-12-02-07 (interim) | None |
| Q-021 | "Q-021 (card C3) still open. Mark it as pending United Care with include What the sources say (guide, workbook, build)" | 06b row as above (workbook silent). | D-2026-12-02-08 (interim) | None |
| Q-022 | "Q-022 BCBAs follow the same order as the BT/RBTs. created in CentralReach first, Workday ID later), and do they get the same Workday ID alerts" | BCBA-R-007 (Latest decision; Q now Q-024 only); BT-R-022 (BCBA timing removed from the open list; Q-022 removed); BT-R-029 (Q-022 added); 10 items 6, 12, 13; 06 hand-off table; Q-022 moved to 06a, reworded to the alerts part only. | D-2026-12-02-09 | None |
| Q-023 | "Q-023 - yes for now. Leave a note that we may need to switch this back to the original trigger stages for each entity for a future state need to confirm with United Care." | BCBA-R-002, BT-R-003 (Latest decision; Q-061); 10 item 13; 06 (closed; new group "Confirm with United Care", Q-061). The guide does not record which stages the "original trigger stages" were; Q-061 asks United Care to name them. | D-2026-12-02-10 | None now |
| Q-024 | "Q-024 - still open. Mark it as pending United Care with include What the sources say (guide, workbook, build)" | 06b row as above (workbook: rows BM-03, TM-03 name External System ID; silent on the point). | D-2026-12-02-11 (interim) | None |
| Q-025 | "Q-025 - still open. Mark it as pending United Care with include What the sources say (guide, workbook, build)" / "My note Assume the Build: one Workday ID, one CentralReach employee  until confirmed with United Care" | BT-R-011 (requirement states the assumption as the rule in force; Latest decision); 10 item 8; 06b row as above (workbook silent). | D-2026-12-02-12 (current; Q-025 open) | None |
| Q-026 | "Q-026 -  still open. Mark it as pending United Care with include What the sources say (guide, workbook, build)" | 06b row as above. | D-2026-12-02-13 (interim) | None |
| Q-027 | "Q-027 -  still open. Mark it as pending United Care with include What the sources say (guide, workbook, build)" | 06b row as above (workbook silent). | D-2026-12-02-14 (interim) | None |
| Q-028 | "Q-028 -  make a recommendation." | Q-028 moved to 06a with "Recommendation (Claude, 2026-12-02), not yet decided"; 10 items 11 and 13; 06 "How to read" bullet on Recommended. Row BT-R-029 unchanged. | D-2026-12-02-15 (interim) | None |
| Q-032 | "Q-032 (card D28) - specific_home_location is Child's House or More Than One Location (as built); full_home_address is filled; or either one turns Home on" | Logged as received, not as a decision (correction 2). CASE-L-007 status Open (Zeke), Latest decision cell; 02 label list; 05 counts; Q-032 moved to 06a: "Your Q-032 answer repeats all three choices; which one turns Home (1052656) on: `specific_home_location` as built, `full_home_address` filled, or either one?" D-2026-11-26-35 stays in force. | D-2026-12-02-16 (interim) | None listed until he answers |
| Q-034 | "Q-034 (card D2) - Only the parent Active Client (or In-Active Client) label based on case_status, along with the approved staffing, state, and service location labels." ... "United Care confirms: the seven label IDs and a Case-stage-to-label table that keeps Ongoing while one of its four child stages applied?" ... "please include the seven label IDs as well." | CASE-L-037 to CASE-L-043 (Not mapped; Q-060); CASE-L-031 to CASE-L-036 and CASE-L-045 (Q cell Q-064 only; still Decided, code change kept, correction 1); 02 label list; 05a introduction and the note on unlisted stages; 05 Status bullet and the Reassessment row; 06b new Q-060 with the seven IDs; 06a new Q-064; 06 closed. | D-2026-12-02-17 | None. The IA and Paused code changes stay needed |
| Q-035 | "Guide: sends only In-Active Client from case_status; its stage table of October 22 records "Inactive" only." / "when client case stage is changed to discharged, should the label in CR  be changed?  Sarah marked this on the workbook, but the guide shows a  discrepancy" | CASE-L-044 (Not mapped; Q-035); 02 label list; 06b Q-035 reworded with both sources. | D-2026-12-02-18 | None (only if United Care asks for the label) |
| Q-037 | "No client funding-source label is sent at all since United Care's note of 2026-11-19, "No payor tags in CentralReach for now" (D-2026-11-19-02, D-2026-11-25-128), so the question is parked. If funding labels are turned on, United Care creates these labels first." | CASE-L-028 (requirement, Latest decision, Q cleared; status stays Not mapped); 05 two lines; 06 closed with "2026-12-02, parked"; question index `parked`. | D-2026-12-02-19 | None |
| Q-038 | "Q-038 - These stay in HubSpot." | CASE-L-018 (Latest decision, Q cleared); 05 Case stage reference bullet; 06. | D-2026-12-02-20 | None |
| Q-039 | "Q-039 - No (a HubSpot workflow sets the value)" | CASE-L-013 (Latest decision, Q cleared); 05 bullet; 06. | D-2026-12-02-21 | None |
| Q-041 | "Q-041 (card D17) - Yes, the same values: keep reading the BCBA record" | BCBA-F-002, BCBA-F-003, BCBA-F-007 (Latest decision, Q cleared); 06 (closed; BCBA record review check removed). | D-2026-12-02-22 | None |
| Q-042 | "Q-042 (card D18) - Labels only for now." / "please leave a note to confirm with Danny. Do we need to fill in the fields as well?" | BCBA-F-030 (Not mapped; Q-062); not-mapped introduction (now in 03a); 06 new group "Confirm with Danny" (Q-062). | D-2026-12-02-23 | None |
| Q-045 | "Q-045 (card D31) - Use email on the BT/RBT record." / " and please leave a note that we need to confirm with Danny: is there a work email for the BT/RBT records? Currently, only see the use of the field "email"." | BT-F-005 (Decided; Q-063), BT-F-027 (Latest decision, Q cleared); 08b workbook row "Email Address" (BT/RBT); 06 (closed; production email check removed; Q-063). | D-2026-12-02-24 | None |

## Supersede links set on older entries

- D-2026-12-02-01: Superseded by D-2026-12-02-04 (in part: the Approved Auth Hours source); status current (superseded in part).
- D-2026-11-26-28 (interim, Q-034): superseded by D-2026-12-02-17.
- D-2026-11-26-30 (interim, Q-035): superseded by D-2026-12-02-18.
- D-2026-11-26-31 (interim, Q-041): superseded by D-2026-12-02-22.
- D-2026-11-26-32 (interim, Q-042): superseded by D-2026-12-02-23.
- D-2026-11-26-37 (interim, Q-045): superseded by D-2026-12-02-24.
- Not superseded (correction 1 and 2): D-2026-11-26-27 (Active Client IA and the five stage labels), D-2026-11-26-29 (Paused), D-2026-11-26-35 (Home interim), D-2026-11-23-24.

Each new entry's Supersedes line names the same links; 07-decision-log.md and _decision-index.json agree (454 entries, file fields updated for the renamed parts).

## Coordinator's corrections of 2026-12-02 (applied; the first draft was undone from the backup)

1. Q-034 covers only the seven Active Client sub-labels. Active Client IA with its five stage labels (D-2026-11-26-27) and Paused (D-2026-11-26-29) stay Decided with their code changes. New Q-064 for Zeke, his wording as given by the coordinator.
2. Q-032: his answer is the three choices word for word, so no choice is proven. Logged as received (interim), Home stays as built, Q-032 moved to Zeke with the coordinator's wording. No Home code change listed. (The first draft had read it as "either one" and listed a code change; undone.)
3. Q-059: the format rules from normalisation-check-2026-12-02.md replace the placeholder line in ALL-R-037; BCBA-F-023 no longer says the rules are undefined; Built yes (src/lib/fieldFormats.mjs), no code change; Q-059 closed. Checks recorded as not run: "Female" as CentralReach holds it; phone and state on an employee test record; the `state_home` option list (50 states plus DC assumed). The finding is logged as D-2026-12-02-25 (CentralReach IDs of non-test records in the quote replaced with "[removed]").

## Code changes

Needed now (unchanged by this pass): BCBA primary email from `ucaba_email_address` (BCBA-F-005, BCBA-F-024, BCBA-R-013, ALL-R-032); blank BCBA personal email never clears CentralReach (BCBA-F-008); remove the poller's Case create branch (CASE-R-014); send Active Client IA and the five Initial Assessment stage labels (CASE-L-031 to CASE-L-036) and Paused (CASE-L-045); BT/RBT header label 1131825 (BT-L-003, after the Q-052 confirmation).

No longer needed: normalisation code (ALL-R-037, BCBA-F-023: built).

Not needed by this round's answers: Q-057, Q-058, Q-041, Q-042, Q-045, Q-037 to Q-039, Q-023, Q-034 (sub-labels not sent; nothing was built).

Depend on open questions: Q-032 (Home source), Q-064 (if the Q-034 answer covers IA and Paused, their code changes drop), Q-060, Q-035, Q-020 (new integration work if the date comes from Workday), Q-021 (the 7-digit check in src/lib/syncDecisions.mjs if another format), Q-061 (the create signal in the code and the HubSpot creates workflow), Q-062 (filling the four Credentialed with fields is new code).

## Checks run by script after the edits

(a) every Open or Proposed row names an open Q ID and no row names a closed one; (b) every cited decision ID exists, no row's latest decision is fully superseded, the part files, the 07 table and the JSON index agree (454); (c) every requirement row has its table's cell count; (d) every Markdown file in guide-v3 and _review is under 50,000 characters. All passed. Status counts from a recount of pieces 01 to 05: Decided 279, Proposed 0, Open (Zeke) 2, Open (United Care) 0, Not mapped 83 (364 rows).

## Review corrections applied (review-answers-applied-2026-12-02.md)

All 19 corrections were applied; none was left out. Where a statement above conflicts with this section, this section is current. First-pass wording replaced by the corrections is archived word for word under "Corrections after the independent review of 2026-12-02" at the end of the 11c files (labels 4 blocks, bcba 2, btrbt-and-rules 1). A backup of guide-v3 taken before the corrections is in the session scratchpad (`ap2/backup2`).

| # | Correction | Done? | Where |
|---|---|---|---|
| 1 | Q-035 over-read | done, as the coordinator ruled (no one asked) | CASE-L-044 back to Open (United Care): not sent today, as built; the guide's position is the rule in force until United Care answers; Q cell "Q-035; Q-065". 02 label list; 05a introduction; 05 Status bullet and count table; 06b Q-035 "What is settled" without "decided", the card's three answer choices restored. D-2026-12-02-18 is now "Interim: ... received, not confirmed as a decision", Supersedes none, status interim (still open). D-2026-11-26-30 un-superseded (Superseded by none, status interim (still open)), so the links stay reciprocal. New confirm-only item Q-065 for Zeke: "Is the guide line you pasted for Q-035 (only In-Active Client from `case_status`) your decision, replacing your 11/26 interim answer to send Discharged?" Both JSON indexes and the 07 table updated. |
| 2 | Q-060 "What is settled" over-scoped | done | 06b |
| 3 | Q-060 answer choices | done ("Not listed in the sources") | 06b |
| 4 | Q-022 answer choices | done ("Not listed in the sources") | 06a |
| 5 | 06b introduction "decided the Case stage labels" | done | 06b |
| 6 | 08a stage-label note | done | 08a |
| 7 | 08a notes of 134445, 134446, 134466 | done | 08a |
| 8 | 05a parent and sub-label rule note | done | 05a |
| 9 | CASE-L-007 Built cell | done | 05a |
| 10 | Q-058 reason not in his words | done | BCBA-R-006 (requirement and HubSpot cells), 08b BCBA `email` row, D-2026-12-02-05 heading, its index one-line and 07 table cell |
| 11 | Q-025 quotation | done (his text verbatim, double space kept) | 06b introduction and Q-025 row |
| 12 | BT-R-022 Latest decision | done | 04 |
| 13 | 06 closed row Q-005 | done | 06 |
| 14 | 07 File column of the 35 "current, part superseded" rows | done: the File column of every row was rebuilt from _decision-index.json | 07 |
| 15 | D-2026-12-02-01 status cell | done ("current, part superseded") | 07 |
| 16 | 03a introduction | done | 03a |
| 17 | 03 summary line | done | 03 |
| 18 | "Depend on open questions" | done | this file, section "Code changes" |
| 19 | D-2026-12-02-25 quote introduction | done ("excerpt: summary bullets 1-2, gaps 1-7 and the conclusion") | 07a |

Counts after the corrections (recount by script of pieces 01 to 05 and of 06, 06a, 06b and _question-index.json):

- Rows: Decided 279, Proposed 0, Open (Zeke) 2 (ALL-R-019, CASE-L-007), Open (United Care) 1 (CASE-L-044), Not mapped 82; 364 rows. Case: 105 / 0 / 1 / 1 / 46. Every entity 51 / 0 / 1 / 0 / 2; BCBA 61 / 0 / 0 / 0 / 22; BT/RBT 62 / 0 / 0 / 0 / 12.
- Questions: 26 open (Zeke 8; United Care 9; confirm only, Zeke, 6 with Q-065; confirm with Danny 2; confirm with United Care 1), 39 closed, 65 IDs. 00-start-here.md and 06-open-questions.md updated.

Supersede links after the corrections: D-2026-12-02-01 (in part, by -04); D-2026-11-26-28 (-17), -31 (-22), -32 (-23), -37 (-24). Not superseded: D-2026-11-26-27, -29, -30, -35, D-2026-11-23-24.

Checks re-run after the corrections: (a) every Open row names an open question and no row names a closed one; (b) every cited decision ID exists, no row's latest decision is fully superseded; the part files, the 07 table (File and Status columns) and _decision-index.json agree on 454 entries; (c) every requirement row has its table's cell count; (d) every Markdown file in guide-v3 and _review is under 50,000 characters. All passed. One older finding of the reciprocity check is not from this round: the index lists D-2026-11-25-011 among the entries D-2026-11-26-07 supersedes (its Supersedes line names it only inside the bracket "the part not decided by D-2026-11-25-011"), and D-2026-11-25-011 has no matching "Superseded by"; left as it was.
