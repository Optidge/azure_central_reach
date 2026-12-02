# Zeke's answers applied to guide-v3 (2026-12-02)

Source: OPEN-QUESTION-ANSWERS-2026-11-26.md and open-question-answers-2026-11-26.json (43 cards, saved 2026-11-26; three conflict rulings of 2026-12-02). Card-to-question map: _question-index.json. No network calls, no git writes, no check performed. A backup of guide-v3 as it stood before this pass is in the session scratchpad (`ap/backup`).

## Cards by case

| Case | Cards | Count |
|---|---|---|
| (1) Clear decision | O1, O2, O3, O4, A1, A2, A3, A4, A5, A6, A7, A10, A13, A15, A21, A22, A23, B4, B5, B6, B7, B9, B10, B14, C2, C8, D1, D4, D14, D15, D16, D20, D25, D27 | 34 |
| (2) Still pending by his note | C1, C3, D2, D3, D18, D28, D31 | 7 |
| (3) Asks for a check, question stays open | D17, D30 | 2 |

Also recorded as check requests while decided: A13 (second half), O2 (metadata sheet), B14 (normalisation rules), A2 (note asks for a confirmation; see "Not settled"), D31 (confirm in production).

Cards on one question share one entry: A3 + A22, A4 + A23, A2 + A21 (12-02 ruling), D14 + D15 (12-02 ruling), D16 + D25 (12-02 ruling). The 11-26 choices of the three conflicting pairs are quoted verbatim inside the 12-02 entries; they have no entry of their own.

## Decision entries added (38)

- D-2026-11-26-03 to D-2026-11-26-37 (35): 26 current, 9 "interim (still open)" (C1 -23, C3 -25, D2 -28, D3 -30, D17 -31, D18 -32, D28 -35, D30 -36, D31 -37). Numbered in the order the answers were saved.
- D-2026-12-02-01 (A2/A21, per-BT hours not mapped), D-2026-12-02-02 (D14/D15, External System ID: HubSpot is the source), D-2026-12-02-03 (D16/D25, BCBA Primary Email reads `ucaba_email_address`).
- New part file 07a-decision-log-2026-11-26-03-to-2026-12-02-03.md. The old parts 07a to 07k were renamed 07b to 07l (content unchanged except the header line and the supersede links below); 07-decision-log.md part table, entry table and _decision-index.json "file" fields updated.

Old entries given "Superseded by" (status in brackets):
- D-2026-11-21-01 by D-2026-12-02-03, BCBA source property only (current, superseded in part). This is the one reversal of a logged decision by a 12-02 ruling.
- D-2026-11-24-04 by D-2026-11-26-05 and D-2026-12-02-03 (current, superseded in part).
- D-2026-11-24-01 by D-2026-11-26-05 (current, superseded in part).
- D-2026-11-23-05 by D-2026-11-26-13, the poller as a Case create path (stays current, superseded in part).
- D-2026-11-25-071 by D-2026-11-26-13, the open code question (current, superseded in part).
- Proposals confirmed (status superseded, per decision-log rule 5): D-2026-11-24-22 by D-2026-11-26-07; D-2026-11-24-24 by D-2026-11-26-11; D-2026-11-24-28 by D-2026-12-02-01; D-2026-11-24-36 by D-2026-11-26-08, -09, -10 and D-2026-12-02-01.

## Requirement rows changed (48)

| Piece | Rows |
|---|---|
| 01 | ALL-R-007, ALL-R-009, ALL-R-032, ALL-R-037, ALL-R-038, ALL-R-042, ALL-R-047, ALL-R-049, ALL-R-051, ALL-R-052 |
| 02a | CASE-F-028, CASE-F-036, CASE-F-039 |
| 02b | CASE-F-054, CASE-R-014, CASE-R-031, CASE-R-034 |
| 02c | CASE-F-063, CASE-F-068, CASE-F-069 (plus the introduction and note 1) |
| 03 | BCBA-R-008, BCBA-R-010, BCBA-R-011, BCBA-R-013, BCBA-F-005, BCBA-F-006 (Q cell only), BCBA-F-008, BCBA-F-018, BCBA-F-021, BCBA-F-023, BCBA-F-024, BCBA-F-028 (plus the not-mapped section note) |
| 04 | BT-F-006 (Q cell only), BT-F-011, BT-F-014, BT-F-021, BT-F-025, BT-F-026 |
| 05a | CASE-L-015 to CASE-L-017 (Q-003 cleared only), CASE-L-031 to CASE-L-036, CASE-L-045 (plus the introduction) |

Also changed: 02 label list (seven statuses), 05 (counts, rule 5, O4 paragraph), 06, 06a, 06b, 08a (138069), 08b (BCBA `email` / `ucaba_email_address`, BT/RBT `personal_email`, workbook rows Employee ID, External System ID, United Care Work Email, Location), 09 (workflow 1925711000 row, W3 trigger list, coordinator go-live bullet), 10 ("Who creates", "Polling is the backup", new cutover task for A6), 00, 11-archive.md, and the Current-as-of line of every piece. 52 replaced rows and lines are archived verbatim in the last section of the four 11c files.

Status change: Decided 253 -> 278, Proposed 7 -> 0, Open (Zeke) 10 -> 1, Open (United Care) 22 -> 11, Not mapped 72 -> 74 (364 rows).

## A10: poller sentences checked

Corrected: CASE-R-014 and 10-architecture-operations.md "Who creates"; a sentence added to "Polling is the backup". Not changed, because they do not say the poller creates: ALL-R-014 and 10 "Gate" (the gate is read on every path), CASE-R-013, 09 finding 2 (a past test result).

## O2: CentralReach-to-HubSpot rows

They exist: ALL-R-007, BCBA-R-014, BT-F-017 (Employee ID and link) and BCBA-R-007, BT-F-002 (temporary External System ID). None added.

## O4: label rows marked "not in CentralReach yet"

No row changed status. Left: stages with no label name (nothing to add); School, Clinic (CASE-L-008, -009: workbook "we will need for future", no HubSpot source, deferred); funding labels (CASE-L-028: United Care's 11/19 note); MCD-NJ and Horizon-NJ (BCBA-L-020: mapped to no label); Aetna, Cigna, Carelon CO and the three staffing labels (exist and are sent); the three retired staffing labels (retired by United Care); NM and VA Employee (BCBA-L-007, -008, BT-L-007, -008: exist, deferred by D-2026-11-23-03). The rule itself was written into ALL-R-042 and 05-labels.md rule 5.

## Questions

Closed (27, plus Q-015 already closed): Q-001, 002, 003, 005, 006, 007, 009 to 014, 017, 019, 030, 031, 033, 036, 040, 043, 044, 046 to 051. Open now 28: Zeke 4 (Q-004, Q-008, Q-016, Q-018), United Care 19, proposed 0, confirm only 5. Interim positions written in "What is settled so far" for Q-008, 020, 021, 032, 034, 035, 041, 042, 045.

## Not settled from the answers (left as written)

- Approved Auth Hours source: the A2 note and the 12-02 ruling name the approved CPT codes field; CASE-F-021 and CASE-F-073 (D-2026-11-25-144) send the authorization-track properties and do not read `hoursunits__approved_cpt_codes__ongoing`. Rows not changed; listed as a check in 06.
- BCBA-R-006 (record-first create with `email`, test records with `email`) and 09 finding 11 (workflow 1925711000 "does nothing useful") after the `ucaba_email_address` ruling.
- B14 normalisation: no rules given; recorded as a build request only.

## Notes on method

- 07-decision-log.md would have passed 50,000 characters; the one-line column of the entry table is now cut at 48 characters (full headings are in the part files).
- _decision-index.json is 279,376 characters (it was 255,016 before this pass); it is a data file and was already over the limit.
- _review/fixes-B.md and _coverage/linking-2.md still name the old part-file letters; they were not edited.

## Checks run by script after the edits

(a) every Open or Proposed row names an open Q ID and no row names a closed one; (b) every cited decision ID exists, no row's latest decision is superseded, the part files, the 07 table and the JSON index agree (432 entries); (c) every table row has its table's cell count; (d) every Markdown file is under 50,000 characters. All passed.

## Corrections after the independent review (review-answers-applied.md, 2026-12-02)

Each correction was checked against open-question-answers-2026-11-26.json before it was applied.

| Correction | Applied | Where |
|---|---|---|
| 1. ALL-R-036 stale "open" sentence (B9, B10) | yes, as written | 01; old row archived (11c btrbt-and-rules) |
| 2. ALL-R-037 normalisation scoped to the BCBA (B14) | yes, as written, plus Q-059 in the Open question cell | 01; 06 checks row; old sentence archived |
| 3. BCBA-R-006 | coordinator's version: primary email read from `ucaba_email_address` (blank or malformed is the error, code change BCBA-F-005); whether `email` is still needed is not decided, asked as Q-058 | 03; old row archived (11c bcba) |
| 4. 09 finding 11 | yes, as written | 09; archived (11c bcba) |
| 5. ALL-R-032 Latest decision | yes, as written | 01 |
| 6. O4 condition removed | yes, as written (ALL-R-042, 05 rule 5, 05 paragraph incl. School/Clinic and funding sentences) | 01, 05; first-pass wording archived |
| 7. External System ID alignment | yes, as written | 08b (two rows), 10 item 1; archived |
| 8. Approved Auth Hours as Q-057 | yes | 06a; CASE-F-021, CASE-F-073 Open question cells; 06 checks row; D-2026-12-02-01 closing paragraph |
| 9. D-2026-11-25-049 superseded in part by D-2026-11-26-06 | yes | 07e entry, 07 table, _decision-index.json; D-2026-11-26-06 Supersedes |

New questions for Zeke: Q-057 (Approved Auth Hours source), Q-058 (do BCBA records still need `email` beside `ucaba_email_address`), Q-059 (normalisation scope and rules; on ALL-R-037 and BCBA-F-023, statuses unchanged). Open questions now 31: Zeke 7, United Care 19, confirm only 5. Row statuses unchanged by the corrections. The same-pass entries D-2026-11-26-06, -22 and D-2026-12-02-01, -03 had their closing notes updated to name the new questions. All script checks re-run and pass.
