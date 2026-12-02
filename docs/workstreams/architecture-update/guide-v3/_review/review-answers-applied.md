# Independent review: Zeke's 43 answers applied to guide-v3 (2026-12-02)

Checked against `open-question-answers-2026-11-26.json` (choice, note, `resolution_2026_12_02`) and the conflict table of `OPEN-QUESTION-ANSWERS-2026-11-26.md`, not against the worker's log. Method: the backup in the session scratchpad (`ap/backup`) was diffed against guide-v3 row by row (48 rows changed); the decision-log quotes were compared with the JSON by script; the counts, Q IDs, decision IDs, part files, index, sizes and "Current as of" lines were checked by script. No network calls, no edits outside this file.

Result: **36 PASS, 7 FAIL** (A2, B9, B10, B14, D16, D25, O4). Points a to e: a FAIL, b PASS, c FAIL, d PASS (rows) with a wording FAIL carried under O4, e PASS.

## 1. Per card

What every card passed (not repeated below): the decision entry quotes his choice and note verbatim (script: 43 of 43 match after trimming trailing spaces; D17's record ID is replaced with "[removed]" per log rule 7, and matches once restored), Who = Zeke, date 2026-11-26 (2026-12-02 for the six cards with a ruling, whose 11-26 choices are quoted inside the ruling entry), the card's requirement IDs are all in Changes, and the Q ID matches `guide_question`. Statuses: "interim (still open)" on C1, C3, D2, D3, D17, D18, D28, D30, D31, "current" on the rest. That is right: each interim note says pending, follow up, review or confirm with Danny, or asks for a check (C3's choice hands the format to United Care).

| Card | Entry | Verdict | Rows, question, notes |
|---|---|---|---|
| A1 | D-2026-11-26-07 | PASS | CASE-R-031, BCBA-F-021 Decided, "(as proposed)" gone, Built yes. Q-046 closed. |
| A2 | D-2026-12-02-01 | **FAIL** | CASE-F-063 is right: Not mapped, Built "yes (nothing sent)", Q-048 closed. FAIL because the Approved Auth Hours part of his note is left as a "check" and never asked. CASE-F-021 and CASE-F-073 are Decided with no Q ID, although his note and the 12-02 ruling name a different source. See point c. |
| A3, A22 | D-2026-11-26-08 | PASS | CASE-F-068 Not mapped, "proposed" wording archived. Q-049 closed. |
| A4, A23 | D-2026-11-26-09 | PASS | CASE-F-069 Not mapped. Q-050 closed. |
| A5 | D-2026-11-26-10 | PASS | CASE-F-036 Decided. Q-051 closed. |
| A6 | D-2026-11-26-11 | PASS | CASE-R-034 Decided, "Go-live checklist item". Built "no (HubSpot data and workflow setup)" is right. The task was added to 10's cutover list and 09's go-live bullet. Q-047 closed. |
| A7 | D-2026-11-26-12 | PASS | CASE-F-039 Decided, Built yes. Q-030 closed. |
| A10 | D-2026-11-26-13 | PASS | CASE-R-014 Decided, code change to remove the branch. 10 "Who creates" and "Polling is the backup" were corrected. Q-006 closed. No remaining statement says the poller creates (point a). |
| A13 | D-2026-11-26-14 | PASS | CASE-F-054 Decided, blank when both are blank, Built yes. The record check is listed in 06 "Checks". Q-007 closed. |
| A15 | D-2026-11-26-15 | PASS | CASE-F-028 Decided. Q-031 closed. |
| A21 | D-2026-12-02-01 | PASS | Per-BT hours, as A2: CASE-F-063 right. |
| B4 | D-2026-11-26-16 | PASS | BCBA-R-008 and BCBA-R-010 add the offline-only sentence; old text kept (sentences appended, nothing replaced). Q-009 closed. |
| B5 | D-2026-11-26-17 | PASS | Same rows. Q-010 closed. |
| B6 | D-2026-11-26-18 | PASS | BCBA-R-008: "no test creates a CentralReach employee with a Workday ID". Q-011 closed. |
| B7 | D-2026-11-26-19 | PASS | BCBA-R-011 adds NY, CO, NJ. Q-012 closed. |
| B9 | D-2026-11-26-20 | **FAIL** | BCBA-F-008 is right (never clear; code change needed, because the build clears an integration-written value). FAIL: ALL-R-036 still says "a blank Personal Email or Medicaid ID is open (BCBA-F-008, BCBA-F-018)". Correction 1. |
| B10 | D-2026-11-26-21 | **FAIL** | BCBA-F-018 is right (as built, Built yes). Same stale ALL-R-036 sentence. Correction 1. |
| B14 | D-2026-11-26-22 | **FAIL** | Entry right. Q-015 was already closed. The normalisation check is listed. FAIL: the card is about the BCBA (Q-015: `date_of_birth`, `employee_phone`, `state_home`, `gender_new`), but ALL-R-037 now states the normalisation request and "code change needed" for the Case, the BCBA and the BT/RBT, and 06 "Checks" adds "(and the same rule on every entity, ALL-R-037)". That is more than he ruled. Correction 2. |
| C1 | D-2026-11-26-23 (interim) | PASS | ALL-R-033, BCBA-F-006, BT-F-006 unchanged. Q-020 open (United Care), interim text in "What is settled so far". |
| C2 | D-2026-11-26-24 | PASS | BT-F-025 "Not sent in Phase I", Not mapped; 08a 138069 and 08b `personal_email` updated. Q-043 closed. |
| C3 | D-2026-11-26-25 (interim) | PASS | BCBA-R-009, BT-R-019, BT-R-022 unchanged. Q-021 open (United Care). |
| C8 | D-2026-11-26-26 | PASS | ALL-R-038 Decided, BCBA-F-023 and BCBA-R-013 updated; Q-005 removed from BCBA-F-006 and BT-F-006. No "open" date of birth statement remains. Q-005 closed. |
| D1 | D-2026-11-26-27 | PASS | CASE-L-031 to 036 Decided, code change needed. The "matching sandbox values" are answered: the stage IDs are the same in both portals (D-2026-11-25-121 quotes the read), and CentralReach has one instance. 02 label list updated. Q-033 closed. |
| D2 | D-2026-11-26-28 (interim) | PASS | CASE-L-037 to 043 Open (United Care), Q-034 open, same owner. |
| D3 | D-2026-11-26-30 (interim) | PASS | CASE-L-044 Open (United Care), Q-035 open. Nothing states Discharged as decided. |
| D4 | D-2026-11-26-29 | PASS | CASE-L-045 Decided, code change. Q-036 closed. |
| D14, D15 | D-2026-12-02-02 | PASS | ALL-R-009 Decided, nothing written back, Built "yes"; BCBA-F-028 and BT-F-021 updated; 08b workbook row updated. Q-019 closed. BT-F-021 keeps Q-026, which is open and unrelated (`external_system_id` clean-up). Optional wording alignment: correction 7. |
| D16, D25 | D-2026-12-02-03 | **FAIL** | BCBA-F-005, BCBA-F-024, BCBA-R-013, ALL-R-032 (HubSpot and Built cells), 08b and 09 (row 1925711000, W3) are right. FAIL: BCBA-R-006 and 09 finding 11 still contradict the ruling (point a), and ALL-R-032's Latest decision cell does not name the decision that changed the row. Corrections 3, 4, 5. |
| D17 | D-2026-11-26-31 (interim) | PASS | BCBA-F-002, 003, 007 unchanged. Q-041 open (United Care). Check listed. |
| D18 | D-2026-11-26-32 (interim) | PASS | BCBA-F-030 Open (United Care). Q-042 open. |
| D20 | D-2026-11-26-33 | PASS | BT-F-014 Decided, Built yes. Q-044 closed. |
| D27 | D-2026-11-26-34 | PASS | BT-F-011 Decided, BT-F-026 Q removed, 08b "Location" row updated. Q-017 closed. |
| D28 | D-2026-11-26-35 (interim) | PASS | CASE-L-007 Open (United Care), CASE-L-008 and 009 Not mapped, all Q-032, which is open. |
| D30 | D-2026-11-26-36 (interim) | PASS | CASE-F-037 unchanged. Q-008 open, still Zeke's (06a). Check listed. |
| D31 | D-2026-11-26-37 (interim) | PASS | BT-F-005 Open (United Care), BT-F-027 unchanged. Q-045 open. Check listed. |
| O1 | D-2026-11-26-03 | PASS | ALL-R-047 Decided. Card O1's remaining question covered both halves, the inclusion rule and the four exclusion wordings, so stating both is right. Q-001 closed. |
| O2 | D-2026-11-26-04 | PASS | ALL-R-007 Latest decision updated; the rows already existed (BCBA-R-007, BCBA-R-014, BT-F-002, BT-F-017); the metadata-sheet update is listed as a check. One fragment of his note is not acted on anywhere: "as a requirement or BCBA in ABT/IDT, and some supervisor notes on what to create". It is quoted in the log, so nothing is lost, but its meaning is unclear (client item 4). |
| O3 | D-2026-11-26-05 | PASS | ALL-R-051 and ALL-R-052 Decided, old wording archived, 00 line updated; no "repository files win" statement remains. Q-002 closed. |
| O4 | D-2026-11-26-06 | **FAIL** | Entry and ALL-R-049 right; Q-003 removed from CASE-L-015 to 017. FAIL: ALL-R-042, 05-labels.md rule 5 and the 05 paragraph add a condition he did not give, "and United Care has not said to hold it" / "unless United Care has said to hold it". It is used only to explain the funding labels, which his rule does not reach anyway (point d). Correction 6. |

## 2. Specific points

### a. The 12-02 rulings and A10: remaining contradictions — FAIL

Searched every 0*.md, 08*.md, 09 and 10 file, leaving out 07 and 11.

- **Per-BT hours (CASE-F-063):** no contradiction. CASE-F-053, CASE-F-062 and 06 Q-048 agree.
- **External System ID (ALL-R-009, BCBA-F-028, BT-F-021):** nothing says it is written back. Three reference lines are incomplete, not contradictory: they name `workday_id` as the only source and leave out the temporary `hs_object_id`:
  - 08b-reference-hubspot-properties.md, line 225 (BCBA, not read): "`workday_id` is the source of the CentralReach External System ID."
  - 08b line 293 (BT/RBT, not read): the same sentence.
  - 10-architecture-operations.md, closed item 1: "The CentralReach External System ID is the Workday ID, sent from `workday_id`; HubSpot `external_system_id` is not used."

  Correction 7 aligns them.
- **A10 (the poller never creates a Case):** no contradiction. ALL-R-014, BCBA-R-004, BCBA-R-018, 10 "Gate" and 09 finding 2 describe the gate or a past test, not a create path.
- **BCBA Primary Email:** two contradictions remain.
  1. 03-bcba-requirements.md, **BCBA-R-006**. The requirement reads "**Record-first create with `email`.** The BCBA record is created first, with its `email` on the record." The On create cell reads "`email` is on the record before Entered = `Yes` (a blank email is an error, BCBA-F-005)." Under BCBA-F-005, a blank `ucaba_email_address` is the error, not a blank `email`. **Should read:** correction 3.
  2. 09-hubspot-workflows.md, **finding 11**, column "What it means": "It does nothing useful: `ucaba_email_address` is no longer read." It is read again from 2026-12-02. **Should read:** correction 4.
  
  Also 01 **ALL-R-032**: the Latest decision cell still names only D-2026-11-21-01, which D-2026-12-02-03 superseded in part, while the row's HubSpot and Built cells carry the 12-02 change (correction 5).

### b. The four confirmed proposals marked "superseded" — PASS

"Superseded" is right under the spec. The spec allows two statuses, current and superseded, and allows only one edit to an old entry: setting "Superseded by". Keeping the entries "current" with a "Confirmed by" link would need a status change from "proposed" and a field the spec does not have, so it is two disallowed edits. The confirming entries restate the rule. Each names the proposal under "Supersedes ... (proposal confirmed)", and each old entry names the confirming entry under "Superseded by ... (confirmed by Zeke)". The newest entry is therefore the one the rows cite, and no row cites a proposal. The split links are complete: D-2026-11-24-22 is superseded by -11-25-011 (no_owner) and -11-26-07 (the rest). D-2026-11-24-36 is superseded by -08, -09, -10 and D-2026-12-02-01, which covers all four of its points. No correction is needed. The worker did add a sentence to rule 5 of 07-decision-log.md ("The confirming entry then supersedes the proposal ..."). That is a page rule, not an entry, and it matches the spec.

### c. Approved Auth Hours — FAIL: a contradiction that needs a question for Zeke

- His A2 note (2026-11-26), verbatim: "Approved Auth Hours  map to hours/units- approved cpt codes- ongoing line 2  97153 hours 00/Units 000 (the zeros get filled in) in hubspot".
- His 12-02 ruling, verbatim: "Only the two existing mappings stay: Total Assigned Hours (97153) from the two BT/RBT work schedule hours, and Approved Auth Hours from the approved CPT codes field." Effect: "No code change."
- CASE-F-021, verbatim: "Send the approved authorization hours. The Case's authorization track chooses the source: with prior authorization, the hours the insurer approved; without prior authorization, the hours from the initial assessment. Any other track, or a blank track, sends a blank." The sources are `n97153_approved_assessment_hours_auth_req` or `ia_hours_from_the_ia`, chosen by `initial_auth_tracks` (Sara, D-2026-10-22-03; D-2026-11-25-144).
- CASE-F-073, verbatim: "Do not read the "approved CPT codes, ongoing" hours text that United Care's workbook names for Approved Auth Hours. The value sent comes from the two properties chosen by the authorization track (CASE-F-021)." Status: Not mapped.

This is a contradiction. His newest words name `hoursunits__approved_cpt_codes__ongoing` as the source. The same ruling also says the existing mapping stays with no code change, and the existing mapping does not read that property. D-2026-11-25-144 is a requirements-review entry, not his decision, and it does not settle the point. The worker listed this under "Checks requested by Zeke", so it was not silently resolved. But it is a decision only Zeke can make, so a check is the wrong place for it. Correction 8 turns it into Q-057.

### d. O4 rule against the label rows — PASS (no row should change); wording FAIL carried under O4

His rule applies to a label that is (1) marked "not in CR yet" and (2) shown in the map to be added.

| Label rows (status) | Should the rule change it? | Why |
|---|---|---|
| School CASE-L-008, Clinic CASE-L-009 (Not mapped, Q-032) | No, not now | The labels exist in CentralReach (1052688, 1052655). The workbook's "does not yet exist but we will need for future" is about the HubSpot source "Service Address School / Clinic", which exists in neither portal. Which property drives these labels is D28, pending the Google Drive doc (Q-032). Once Q-032 names a source, his rule makes them required. Suggested addition to Q-032 "What is settled so far": "Once the source is settled, School and Clinic are required under D-2026-11-26-06." |
| BT/RBT header 1131825, BT-L-003 (Decided, not built, Q-052) | No | It exists in CentralReach and was never marked "not in CR yet". It is already a requirement (code change needed). Q-052 asks about records whose type is blank or `BT to RBT`, which his rule does not answer. |
| Active Client stage sub-labels CASE-L-037 to 043 (Open (United Care), Q-034) | No | They exist in CentralReach. The old guide's "not in CR yet" and "not in Sara's list" marks (L713, L720) are on stages with no label name, not on these labels. D2 defers them pending Danny. |
| Discharged CASE-L-044 (Open, Q-035) | No | It exists. D3 is pending a review with Danny. |
| Funding labels CASE-L-019 to 027 (Not mapped) | No | They exist in CentralReach (not "not in CR yet"). They are off by United Care's 11/19 note. |
| Funding combinations with no label, CASE-L-028 (Not mapped, Q-037) | No | Marked "(no CR label)" by the old guide (L388, L756), but no label name is shown in the map to be added: the workbook has no row for Aetna NJ, Cigna NJ, Aetna CO or Other (CL-30 to CL-38 are existing labels). So his rule does not apply. United Care's hold is not needed as a reason, which is why the worker's added condition should go (correction 6). |
| NM / VA Employee BCBA-L-007, 008, BT-L-007, 008 (Not mapped) | No | They exist in CentralReach (1157030, 1157031). Their deferral is Zeke's own decision about sending (D-2026-11-23-03), not a missing label. |
| `MCD-NJ`, `Horizon-NJ` BCBA-L-020 (Not mapped) | No | No label is shown in the map to be added; decided to send no label. |
| Parents and categories (CASE-L-010, 011, 029, 030; BCBA-L-024, 025), CASE-L-018, BCBA-L-011, 014, 023 | No | The workbook says "does not need to flow", or no source maps them. |

### e. Scripted consistency checks — PASS

- Status counts: the tables count 364 rows: Decided 278, Proposed 0, Open (Zeke) 1, Open (United Care) 11, Not mapped 74. The entity and type tables of 00 match row for row, and 05's label totals (49 / 9 / 27) match.
- Questions: `_question-index.json` has 28 closed and 28 open (Zeke 4, United Care 19, Confirm only 5). 06, 06a (4 rows) and 06b (19 rows) agree. The 06 intro (nine interim positions) matches 06b's eight plus Q-008. 00 ("28 open, 9 Zeke's, seven checks") agrees.
- Every Q ID in an Open question cell is open. No closed Q ID is on any row. Every Open or Proposed row names an open Q. Every open question's requirement rows carry its ID.
- Every decision ID cited in 00 to 06 and 08 to 11 exists. No row's first-cited Latest decision is superseded or interim.
- Part files, 07 table and `_decision-index.json`: 432 entries in each, file fields correct, statuses agree.
- Every .md file is under 50,000 characters (largest: 03 at 48,644). 00's size table matches the actual character counts (42 files, 1,291,234).
- "Current as of 2026-12-02 (latest decision D-2026-12-02-03)" is the same in all 42 files.
- Superseded row wording: every replaced requirement cell is verbatim in an 11c file. Rows not archived only had cells appended or Q and decision cells changed: ALL-R-007, ALL-R-037, CASE-L-015 to 017, BCBA-R-008, 010, 011, BCBA-F-006, BT-F-006.

## 3. Corrections

1. **01-rules-all-entities.md, ALL-R-036, requirement cell.** Replace "For employees the send-back rule is decided for the primary email (ALL-R-032) and the date of birth (ALL-R-034) only; a blank Personal Email or Medicaid ID is open (BCBA-F-008, BCBA-F-018)." with "For employees the send-back rule is decided for the primary email (ALL-R-032) and the date of birth (ALL-R-034). A blank BCBA Personal Email never clears CentralReach (BCBA-F-008, D-2026-11-26-20), and a blank Medicaid ID clears only a value the integration wrote (BCBA-F-018, D-2026-11-26-21)." Archive the old sentence verbatim in 11c-archive-superseded-row-wording-btrbt-and-rules.md. Source: cards B9, B10.
2. **01, ALL-R-037, requirement cell.** Replace the last sentence with "For the BCBA, Zeke has also asked for values to be normalised before this check so that they can be pushed into CentralReach (card B14); the normalisation rules, and whether they apply to the Case and the BT/RBT, are not defined yet (D-2026-11-26-22)." Built: "yes; code change needed for the BCBA once normalisation rules are defined (D-2026-11-26-22)." **06-open-questions.md "Checks" row:** in "Which record or property", drop "(and the same rule on every entity, ALL-R-037)" and add "whether the Case and the BT/RBT are included is to be asked". Source: card B14 (question Q-015 lists BCBA properties only).
3. **03-bcba-requirements.md, BCBA-R-006.**
   - Requirement: "**Record-first create.** The BCBA record is created first, with its primary email in `ucaba_email_address` (BCBA-F-005) and its `email` on the record. A HubSpot workflow then creates the associated Contact, and the BCBA's address and phone fill in as read-only syncs from that Contact. The integration reads the BCBA record only; it never reads the Contact for a BCBA. Test records are made the same way: a synced field is set on the Contact and passes only when it is read back on the BCBA record."
   - Latest decision: "D-2026-11-25-036 · 2026-11-25 · Zeke · the BCBA is created first and its email populated; a workflow creates and fills the associated Contact. Primary email source: D-2026-12-02-03."
   - HubSpot: "BCBA · `ucaba_email_address`, `email` (editable on the record); ..." (rest unchanged).
   - On create: "`ucaba_email_address` is on the record before Entered = `Yes` (a blank value is an error, BCBA-F-005). Until that code change is built the integration checks `email`."
   - Built: "yes; code change needed: BCBA-F-005."
   - Archive the old requirement and On create wording.
   - Keeping `email` follows D-2026-11-25-036 ("The email goes in email on both objects"). Whether test records still need `email` once BCBA-F-005 is built is client item 2.
4. **09-hubspot-workflows.md, finding 11, column "What it means".** Replace "It does nothing useful: `ucaba_email_address` is no longer read." with "The integration does not depend on it: from 2026-12-02 the BCBA primary email is read from `ucaba_email_address` itself (BCBA-F-005, D-2026-12-02-03). Until that code change is built the integration reads `email`." The "Fix and status" cell stays.
5. **01, ALL-R-032, Latest decision.** "D-2026-12-02-03 (2026-12-02, Zeke): the BCBA primary email source is `ucaba_email_address`. Blank and malformed rules: D-2026-11-21-01 (2026-11-21, Zeke)."
6. **01, ALL-R-042, requirement cell.** Replace "where the guide or the workbook maps it as to be added and United Care has not said to hold it, it is a requirement (Zeke, 2026-11-26)" with "where it is marked "not in CentralReach yet" and the guide or the workbook shows it as to be added, it is a requirement (Zeke, 2026-11-26)".
   - **05-labels.md rule 5:** the same change, deleting "and United Care has not said to hold it".
   - **05 paragraph "Zeke's rule of 2026-11-26 applied to this table":** delete ", unless United Care has said to hold it".
   - In the same paragraph, replace the funding sentence with "The four client funding combinations have no label name in the guide or the workbook to add (the old guide asks United Care what to show, Q-037); the funding labels that exist in CentralReach are off by United Care's note of 2026-11-19 (CASE-L-028)."
   - Replace the School / Clinic sentence with "School and Clinic exist in CentralReach (1052688, 1052655); what is missing is the HubSpot source, which waits on Q-032 (CASE-L-008, CASE-L-009)."
   - Archive the old ALL-R-042 and rule 5 wording. Source: card O4, whose note has no United Care condition.
7. **Optional alignment (D14, D15).**
   - 08b lines 225 and 293: "Not read and not written. HubSpot is the source: `workday_id`, or the HubSpot record ID as a temporary value, is sent as the CentralReach External System ID; nothing is written back (ALL-R-009)."
   - 10, closed item 1: replace "The CentralReach External System ID is the Workday ID, sent from `workday_id`; HubSpot `external_system_id` is not used." with "The CentralReach External System ID is sent from HubSpot: `workday_id`, or the HubSpot record ID as a temporary value until United Care replaces it; HubSpot `external_system_id` is not read or written (ALL-R-009)."
8. **Approved Auth Hours (A2).**
   - Add Q-057 to 06a-open-questions-zeke.md. Question: "Which property is the source of Approved Auth Hours (132431): `hoursunits__approved_cpt_codes__ongoing` (line 2, 97153), as your A2 note and the 12-02 ruling say, or the authorization-track properties `n97153_approved_assessment_hours_auth_req` / `ia_hours_from_the_ia` as built (CASE-F-021, from Sara's answer of 2026-10-22)?" Requirement(s): CASE-F-021, CASE-F-073. Put the four verbatim texts of point c in "What the sources say". Code change depends on it: "Yes, if the CPT codes field is chosen (parse line 2 for 97153)".
   - Put Q-057 in the Open question cell of CASE-F-021 and CASE-F-073. Statuses stay: the built rule stays in force until he answers.
   - Move the "Confirm the source of Approved Auth Hours" row of 06 "Checks" to point at Q-057.
   - Update the counts: open 29, Zeke 5 (00, 06, 06a, `_question-index.json`).
   - In D-2026-12-02-01, the closing paragraph should name Q-057.
9. **07, D-2026-11-25-049.** Set "Superseded by: D-2026-11-26-06 (in part: a label marked "not in CentralReach yet" that the map shows as to be added is required without a label-by-label call)". Set "Status: current (superseded in part)". Update the 07 table and `_decision-index.json`. Set D-2026-11-26-06 "Supersedes: D-2026-11-25-049 (in part)". Source: ALL-R-042 already cites both entries as rule and exception.

## 4. Items that need the client's (Zeke's) decision

1. **Approved Auth Hours source** (correction 8, Q-057): the approved CPT codes field, as his note and ruling say, or the authorization-track properties as built?
2. **BCBA test records after the email ruling**: do they still need `email` filled beside `ucaba_email_address` (D-2026-11-25-036 says "The email goes in email on both objects"), and does the BCBA Contact-creation workflow need `email`? The guide does not record what that workflow reads.
3. **B14 normalisation scope and rules**: BCBA only, or the Case and the BT/RBT too, and which rules (formats to accept per field)?
4. **O2 note fragment**: what "as a requirement or BCBA in ABT/IDT, and some supervisor notes on what to create" asks for.
