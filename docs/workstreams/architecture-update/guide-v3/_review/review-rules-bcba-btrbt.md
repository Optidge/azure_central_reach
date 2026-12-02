# Independent review: rules for every entity, BCBA, BT/RBT and their archive pieces

Reviewed 2026-11-26 against the sources themselves: old guide `$S/guide.txt` (L246-273, L286-344, L397-476 employee parts, L623-670, plus L359, L360, L508, L852, L905 where rows lean on them), `$N/final-cards.json` (B*, C*, BCBA and BT/RBT D*, S1-S4, S6-S8, O1-O4), live reads `$S/hs-defs/*.json` (both portals) and `central_reach_test_integration/output_files` (employee and client metadata fields 2026-11-25, org labels 2026-11-25, employee 5391077 and client 5391079 reads), `_decision-index.json`, `_question-index.json`.

Pieces: `01-rules-all-entities.md` (54 rows), `03-bcba-requirements.md` (58 rows + 25 label names), `04-btrbt-requirements.md` (59 rows + 15 label names), `11c-archive-superseded-row-wording-bcba.md`, `11c-archive-superseded-row-wording-btrbt-and-rules.md`.

## Result

| Check | Result | Count |
|---|---|---|
| A. Nothing lost | PASS | 0 old lines lost (1 documented edit noted) |
| B. Nothing wrong | FAIL | 171 of 171 rows read; 6 rows wrong |
| C. Status and latest decision | FAIL | 2 statuses wrong; 3 latest-decision cells to fix; 6 open-question cells point at a question the sources already answer |
| D. Nothing invented | FAIL | 3 statements with no source; 0 IDs or file pointers that do not exist |
| E. Form | PASS | 5 files; minor wording notes only |
| F. Read test | FAIL | 4 of 5 questions answered in two files or fewer; 1 contradiction |

## Ruling on the known point: ALL-R-037 against BCBA-F-023

The sources support ALL-R-037 for phone, email, state and gender, on the BCBA too. BCBA-F-023 is wrong for those three fields. It is right only for date of birth, which ALL-R-038 already holds as Open.

- Old guide L359 (Case Mailing Address row, dated note): "11/21 — Zeke: on the Case, the BCBA and the BT/RBT, any other filled phone, email, state or gender that cannot be converted ends the run as error (the reason names the property, never the value) and nothing is sent." The note names the BCBA. It is logged as D-2026-11-21-03 (current).
- The only exception is the Case `stateregion` (same cell, 11/23 note: "an unreadable stateregion is logged as a warning by property name, not an error"). That is CASE-R-023. It does not apply to employees, so it is not a rule that "goes the other way" for the BCBA.
- Card B14 (PARTLY), which BCBA-F-023 and D-2026-11-25-112 follow, cites only L336 and L546 and missed L359. Cards C5, C6 and C7 (all ANSWERED) correct the same mistake for the BT/RBT: "Correction to the earlier card: the guide does give a rule. L359 ... names the Case, the BCBA and the BT/RBT."
- Date of birth is not covered. L359 names phone, email, state and gender only, and L337 covers only a blank date and readable text (card C8, PARTLY). So an unreadable `date_of_birth` stays Open (Zeke) for both employee types: ALL-R-038, Q-005.

What follows: BCBA-F-023 becomes Decided for `employee_phone`, `state_home` and `gender_new` (pointing to ALL-R-037). Q-015 is either narrowed to date of birth (and is then a copy of Q-005) or closed. Corrections 1 to 4 below spell this out.

## A. Nothing lost: PASS

Method: every sentence of every non-empty old line in the assigned ranges was normalized (escape marks, bold marks and links removed) and searched in all `guide-v3/*.md`. Each sentence not found word for word was then checked by hand for a restated current row.

- L246-L272 (the 11/17 Workday ID, status, gate and deploy notes): every sentence is verbatim in the 07 decision log. PASS.
- L286-L295 (How to read): verbatim in 11a, restated in ALL-R-050 and ALL-R-053. PASS.
- L314-L315 (Requirements 1 and 2): the undated rule text is restated in ALL-R-001, ALL-R-002 and ALL-R-003, and the dated notes are verbatim in 07i. PASS.
- L321, L327-L341 (Entity requirements intro, required create fields): the undated text is restated (ALL-R-012, ALL-R-030, ALL-R-031, ALL-R-043, ALL-R-054, BCBA-F-001 to F-006, BT-F-001 to F-006, CASE-F-001 to F-004), superseded text is verbatim in both 11c files, and the notes are in 07. PASS.
- L397-L424 (BCBA requirements), L428-L450 (BT/RBT requirements), L461-L467 (employee parts of the Contact requirements), L623-L641 (section 5) and L652-L667 (section 6): the undated text is restated in the BCBA-R/F and BT-R/F rows or in 05b and 05c label rows, superseded wording is verbatim in 11c, and the notes are verbatim in 07. Spot checks: "Will Apply stores No" is in BCBA-L-014; "No HubSpot internal value is required yet" (L448) is restated as "No HubSpot value has to be created for it" in BT-L-007 and BT-L-008; the counts "(6 filled)", "(79 filled)" and "(only 15 filled)" are in 04, "Notes on the BT/RBT fields". PASS.
- 11c verbatim check: 91 archived lines were compared with the old guide line they name. All match. The only differences are the documented ones: cell bold marks were dropped (L412, L415, L461, L464, L465, L467) and links were reduced to their link text (L321, L430, L449).
- Note (not counted as a loss): `11c-archive-superseded-row-wording-btrbt-and-rules.md` L667 replaces the comment URL after "Answer" with "[comment link removed]", and the file header says so. The comment-thread pointer is now in no guide-v3 file. Keep it removed only if that was intended (see Q-053); otherwise restore the URL in the archive.

## B. Nothing wrong: FAIL (6 rows)

All 171 rows were read against the newest dated note or card, and every HubSpot internal name, stored value and portal against `hs-defs`. All 13 CentralReach metadata IDs and the base label IDs in the pieces were checked against the 2026-11-25 CentralReach reads. Every name and ID matches (126216, 138112, 138113, 138069, 140495, 138851, 138703, 133819, 147882, 134444, 134445, 134446, 134466, 1052619, 1052618, 1052643, 1131825). The gate checkboxes and `sandbox_test_field` are missing in production, which matches "sandbox only, to be deployed to production".

| # | File · row | What the source says | Correction |
|---|---|---|---|
| B1 | 03 · BCBA-F-023 | Old guide L359, 11/21 Zeke: "on the Case, the BCBA and the BT/RBT, any other filled phone, email, state or gender that cannot be converted ends the run as error ... and nothing is sent." The row says this is "not decided" and that "the guide states the end-the-run rule for a malformed email only". | Rewrite the row: "**A filled value that cannot be converted.** Rule ALL-R-037 applies to the BCBA unchanged: a filled `employee_phone`, `state_home` or `gender_new` that cannot be converted ends the run as `error` and nothing is sent. The Case `stateregion` exception (CASE-R-023) does not apply. Date of birth text that cannot be read is open: ALL-R-038." Status Decided. Latest decision: D-2026-11-21-03 · 2026-11-21 · Zeke · a filled phone, email, state or gender that cannot be converted ends the run as error. On create and On update: `error`, nothing sent. Built: yes. Open question: Q-005 (date of birth only). |
| B2 | 03 · BCBA-R-013 | Same L359 quote. The Open question cell says "no guide line states it" for phone, state and gender. | Add to the list of error cases: "a filled phone, state or gender that cannot be converted (ALL-R-037)". Replace the Open question cell with "Q-005 (unreadable date of birth only: ALL-R-038)". |
| B3 | 03 · BCBA-F-012 | The employee read (`employee_5391077.json`) returns no address keys; card C6 fact: "the employee state field name cannot be confirmed from that read". The row says "StateProvince (core) · no ID · yes". | CentralReach cell: "StateProvince (core) · no ID · field name not confirmed by a saved read" (as in BT-F-011). |
| B4 | 03 · BCBA-F-014 | The employee read returns no phone key; card C5 fact: "the employee phone field name cannot be confirmed from that read". The row says "PhoneCell (core) · no ID · yes". | CentralReach cell: "PhoneCell (core) · no ID · field name not confirmed by a saved read" (as in BT-F-013). |
| B5 | 01 · ALL-R-036 | Cards B9 and B10 (OPEN, Zeke) say a blank `personal_email` or Medicaid ID clears CentralReach when the integration wrote the value earlier, and leave the rule undecided. The row says "The same principle holds for employees ...: a blank or failed read is never sent as a clear." | Replace that sentence with: "For employees the send-back rule is decided for the primary email (ALL-R-032) and the date of birth (ALL-R-034) only; a blank Personal Email or Medicaid ID is open (BCBA-F-008, BCBA-F-018)." |
| B6 | 01 · ALL-R-027 | `hs-defs/production-case.json` holds `care_coordinator_email` ("Care Coordinator - Email"). `care_coordinator_first_name`, `care_coordinator_last_name`, `coordinator_export_status` and `referral_other` are missing in production, and all four Care Coordinator properties are missing on the production BCBA. The row marks every named property "sandbox only, to be deployed to production". | HubSpot cell: "Case `care_coordinator_email`: production and sandbox. The other properties named: sandbox only, to be deployed to production." |

No superseded wording is presented as current in 01, 03 or 04. The 11c blocks are each labelled "not a current requirement" and point to the current row.

## C. Status and latest decision: FAIL

Every status was checked against the spec. Every cited decision ID was checked in `_decision-index.json`: they all exist, and none is fully superseded, apart from the cases below. Every Q ID was checked in `_question-index.json`.

| # | File · row | Finding | Correction |
|---|---|---|---|
| C1 | 03 · BCBA-F-023 | Open (Zeke), but a dated decision covers three of the four fields (see the ruling above). | Decided, as in B1. |
| C2 | 03 · BCBA-F-030 | Not mapped. No source says not to fill the four "Credentialed with" fields. L637 maps those CentralReach fields HS to CR through the label fields, and card D18 is PARTLY, with United Care deciding ("Fill the CentralReach 'Credentialed with' fields, or labels only?"). The row itself says the question is open. | Status: Open (United Care). Keep "Not sent (as built)" in the On create and On update cells, and keep Q-042. |
| C3 | 03 · BCBA-R-016 | Cites D-2026-11-06-08. The newest current decision on `test_record` is D-2026-11-20-02, which ALL-R-029 and BT-R-007 cite. | Latest decision: "D-2026-11-20-02 · 2026-11-20 · Zeke · on every test record `test_record` stays blank. Rule from D-2026-11-06-08 (Danny)." |
| C4 | 04 · BT-R-011 | Cites D-2026-11-17-07, which the index marks "current (superseded in part)" by D-2026-11-18-10. | Add: "Its 'proposed, not decided' part was replaced by D-2026-11-18-10 (2026-11-18, Zeke; see BT-R-009)." |
| C5 | 01 · ALL-R-022 | Cites D-2026-11-24-09, "current (superseded in part)" by D-2026-11-25-005. The unticking sentence itself is unchanged. | Add: "(its cutover-date wording was replaced by D-2026-11-25-005; the unticking rule is unchanged)". |
| C6 | 03 · BCBA-F-004, BCBA-F-012, BCBA-F-014 | The Open question cell holds Q-015, but L359 answers the unreadable gender, state and phone cases. | Clear Q-015 from these three cells. |
| C7 | 03 · BCBA-F-006; 01 · ALL-R-038 | Q-015 is listed next to Q-005 for the same date of birth gap. | BCBA-F-006: "Q-020; Q-005". ALL-R-038: "Q-005". |

Outside these pieces, as a result of C6 and C7: in `06a-open-questions-zeke.md` and `_question-index.json`, narrow Q-015 to the BCBA date of birth and merge it into Q-005, or close it with "answered by D-2026-11-21-03 (L359) for phone, state and gender". The decision log entry D-2026-11-25-112 repeats card B14's statement that the guide states the rule "for a malformed email only". Because the log is append-only, log a correcting live-read entry that points to L359, and do not edit the old entry.

Checked and right: every other Open row matches a PARTLY or OPEN card with the right owner (ALL-R-009 O2/D14/D15 United Care; ALL-R-019; ALL-R-038 C8; ALL-R-047 O1; ALL-R-049 O4; ALL-R-052 O3; BCBA-F-008 B9; BCBA-F-018 B10; BT-F-005 D31; BT-F-011 D27; BT-F-014 D20). BCBA-F-021 is correctly Proposed: L360 says only "The no_owner half of the 11/24 proposal above is decided". The index marks D-2026-11-24-22 as fully superseded by D-2026-11-25-011. That index entry should say "superseded in part" (an index fix, not a row fix). The Not mapped rows each have a "do not use / not read / left out" source (L422, L448, L634, L635, L637, D-2026-11-23-10, D-2026-11-23-30, D-2026-11-25-015, D-2026-11-25-062), except BCBA-F-030 (C2).

Not counted as a FAIL: many rows have newer current review findings ("live read") linked in the index that only confirm the row. The drafters cite the governing human decision instead, which keeps each row readable. Of the newer human decisions linked to a row, only C3 to C5 change what the cell should say. ALL-R-045 could also name D-2026-11-25-042 (testing paused) next to D-2026-11-25-001.

## D. Nothing invented: FAIL (3 statements)

All decision IDs, requirement IDs, Q IDs and file pointers in the five files exist (scripted check: 0 missing).

| # | File · row | Statement | Source check | Correction |
|---|---|---|---|---|
| D1 | 01 · ALL-R-049 | "67 of the 94 were not written anywhere in the old guide" | Card O4: "66 of the 93 IDs are not written anywhere in the guide". D-2026-11-25-035 gives 94 checked and 92 existing, with no "not in the guide" count. No source says 67. | "66 of the 93 IDs in the card O4 check were not written anywhere in the old guide (card O4; D-2026-11-25-078). A later check of 94 IDs found 92 (D-2026-11-25-035)." Fix the same figure in Q-003 (06a). |
| D2 | 01 · ALL-R-017, Built cell | "the repository code holds the combined gate, its deployment is not recorded" | Not in the old guide, the cards, the live reads or any 07 entry. The newest source, L269, says "Status 11/25: being built." | Built: "being built on 2026-11-25 (last recorded status)". |
| D3 | 04 · BT-F-013, HubSpot cell | "from Contact · `phone`" | No source names the Contact property behind `employee_phone`. L443 and L665 say only "Contact mirrors", and 04's own note (line 77) says "The property definitions do not record which Contact property feeds each synced field." | Drop "from Contact · `phone`", or write "Contact source property not recorded". (BT-F-006's "from Contact · `date_of_birth`" is sourced: L337 "a property sync from the associated Contact's date of birth".) |

Statements that looked unsourced and are sourced: ALL-R-007 "writes nothing else" (old guide L905, the full write list); ALL-R-017 "set when a test record is created" (L193); ALL-R-024 "tagged so they can be removed in one pass" (card S8); ALL-R-033 "the real date replaces the placeholder on the next update" (card S7); BCBA-F-037 "a write would make HubSpot reject the whole call" (L508); BT-R-011 "a BT/RBT and a BCBA" (L852); BT-R-019 "leading 0" (card C3); ALL-R-041 "Clinical is not sent on a client" (card A14 ANSWERED, D-2026-11-25-048). BT-F-029 is marked "(inferred: no guide line states this)" and has its own Q-054, so it is acceptable.

## E. Form: PASS

- Sizes in characters: 01 36,946; 03 47,332; 04 40,317; 11c BCBA 21,233; 11c BT/RBT and rules 21,223. All are under 50,000. 03 is close to the limit, so any additions belong in a split.
- Each file has a title naming the entity or topic, the index pointer and the "Current as of 2026-11-26 (latest decision D-2026-11-26-01)" line (the decision exists), and real content within the first 10%.
- Each requirement table has the spec's 10 columns in order, and every row has 10 cells (scripted check). The label lists have 4 columns, which is allowed for the closing label section.
- No emails, secrets or person record values. The CentralReach test employee 5324521 appears only inside verbatim old-guide text in 11c. "Agent context" appears only as verbatim archived old headings.
- Minor wording notes, not counted as fails:
  - ALL-R-011 ("Not checkable from the saved reads: the production app's overview page ...") reads like a reviewer note. Shorten it to "Built: yes (no v1 or v2 path in the code)".
  - BT-R-023 and BT-F-001 call the BT/RBT `location` "Work State(s)", which is the old guide's term, but its HubSpot label is "Location" ("Work State(s)" is the BCBA label).
  - ALL-R-016 could add that `sync_to_centralreach` exists on none of the three objects in either portal.

## F. Read test: FAIL (1 of 5)

| Question | Path taken | Result |
|---|---|---|
| What is sent for the BCBA Care Coordinator, and who decided it last? | 03 BCBA-F-019 (three lines, only when `ready`; D-2026-11-25-015, Zeke) and BCBA-F-020 (no_owner clears; D-2026-11-25-016) | PASS, 1 file |
| What External System ID does a BT/RBT get when it is created without a Workday ID, and what status? | 04 BT-F-002 to BT-R-012 (temporary HubSpot record ID; `waiting`, "Waiting for the Workday ID"; D-2026-11-18-08) | PASS, 1 file |
| Which sandbox records can reach CentralReach? | 01 ALL-R-017 (`sandbox_test_field` and the path checkbox; D-2026-11-25-008) | PASS, 1 file |
| What happens when a BT/RBT phone cannot be read? | 04 BT-F-013 to 01 ALL-R-037 (`error`, nothing sent; D-2026-11-21-03) | PASS, 2 files |
| What happens when a BCBA phone cannot be read? | 03 BCBA-F-014 (Q-015) to BCBA-F-023 ("not decided") against 01 ALL-R-037 ("Decided ... on the Case, the BCBA and the BT/RBT") | FAIL: two current statements contradict each other. Fixed by B1, B2 and C6. |

## Corrections list (one line each)

1. 03 BCBA-F-023: Decided per D-2026-11-21-03 for phone, state and gender (rule ALL-R-037); date of birth goes to ALL-R-038 / Q-005; delete the "malformed email only" and "goes the other way" sentences.
2. 03 BCBA-R-013: add the unreadable phone, state and gender error case (ALL-R-037); Open question cell becomes "Q-005 (date of birth only: ALL-R-038)".
3. 03 BCBA-F-004, BCBA-F-012, BCBA-F-014: clear Q-015 from the Open question cell.
4. 03 BCBA-F-006 and 01 ALL-R-038: replace Q-015 with Q-005.
5. 03 BCBA-F-012 and BCBA-F-014: CentralReach cell becomes "field name not confirmed by a saved read".
6. 03 BCBA-F-030: status Not mapped becomes Open (United Care) (card D18); as built, not sent.
7. 03 BCBA-R-016: latest decision becomes D-2026-11-20-02 (rule from D-2026-11-06-08).
8. 01 ALL-R-036: replace "The same principle holds for employees ..." with the decided employee send-back rules plus the open BCBA-F-008 and BCBA-F-018.
9. 01 ALL-R-027: Case `care_coordinator_email` already exists in production; only the other named properties are sandbox only.
10. 01 ALL-R-049: "67 of the 94" becomes "66 of the 93 (card O4; D-2026-11-25-078)"; same in Q-003.
11. 01 ALL-R-017: drop the unsourced "repository code holds the combined gate" clause from the Built cell.
12. 04 BT-F-013: drop "from Contact · `phone`" (no source; contradicts the 04 note).
13. 04 BT-R-011: note that D-2026-11-17-07 is superseded in part by D-2026-11-18-10.
14. 01 ALL-R-022: note that D-2026-11-24-09 is superseded in part by D-2026-11-25-005 (unticking unchanged).
15. Outside these pieces: narrow or close Q-015 (06a, `_question-index.json`); log a correcting live-read entry for D-2026-11-25-112 (L359); set D-2026-11-24-22 to "superseded in part" in `_decision-index.json`.
