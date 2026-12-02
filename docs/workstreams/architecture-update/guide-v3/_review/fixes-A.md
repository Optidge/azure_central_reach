# Fixer A: corrections applied, 2026-11-26

Files edited: 01-rules-all-entities.md, 02a-case-fields.md, 02b-case-staffing-and-rules.md, 02c-case-fields-not-mapped.md, 03-bcba-requirements.md, 04-btrbt-requirements.md, 05a-case-labels.md, 05b-bcba-labels.md, 06-open-questions.md, 06a-open-questions-zeke.md, _question-index.json. Each source was checked before editing (old guide guide.txt, final-cards.json, recheck-3.json, hs-defs, _decision-index.json, 07 entries).

## review-rules-bcba-btrbt.md

| # | Row | Source checked | Result |
|---|---|---|---|
| 1 | 03 BCBA-F-023 | Old guide L359, 11/21 Zeke note names the Case, the BCBA and the BT/RBT; D-2026-11-21-03 (current, Zeke); cards C5, C6 | Applied. Decided, D-2026-11-21-03; phone, state, gender end as `error`; `stateregion` exception does not apply; date of birth points to ALL-R-038; Open question "Q-005 (date of birth only)". "Malformed email only" and "goes the other way" sentences removed. |
| 2 | 03 BCBA-R-013 | L359 | Applied. Error case added; Open question cell "Q-005 (unreadable date of birth only: ALL-R-038)". |
| 3 | 03 BCBA-F-004, F-012, F-014 | L359 | Applied. Q-015 cleared. |
| 4 | 03 BCBA-F-006, 01 ALL-R-038 | Q-005 (card C8) | Applied. "Q-020; Q-005" and "Q-005". |
| 5 | 03 BCBA-F-012, F-014 | Cards C5, C6: the employee read has no phone or address keys | Applied. "field name not confirmed by a saved read". The same note added to the BCBA-F-023 CentralReach cell. |
| 6 | 03 BCBA-F-030 | Card D18 PARTLY, United Care; Q-042 already exists (D18, United Care, lists BCBA-F-030) | Applied. Open (United Care), Q-042 kept, "Not sent" kept. Section intro of "BCBA fields not mapped" now says this one row is open. No new question needed. |
| 7 | 03 BCBA-R-016 | D-2026-11-20-02 (current, Zeke) | Applied. |
| 8 | 01 ALL-R-036 | Cards B9, B10 OPEN | Applied. |
| 9 | 01 ALL-R-027 | hs-defs: `care_coordinator_email` in production Case; the other four not | Applied in the requirement text, HubSpot cell and Built cell. |
| 10 | 01 ALL-R-049, 06a Q-003 | Card O4 (93, 66); D-2026-11-25-035 (94, 92); recheck-3 O4 lists 1131825 as "named by the workbook only", "ID in guide: no" | Applied with the orchestrator's wording: 66 of the 93 (card O4); 1131825 added afterwards, giving 94 named, 92 existing. Added "named only in United Care's workbook and also not in the old guide" (recheck-3 O4). |
| 11 | 01 ALL-R-017 | L269 "Status 11/25: being built." | Applied. Repository-code clause removed. |
| 12 | 04 BT-F-013 | No source names the Contact property | Applied. "Contact source property is not recorded". |
| 13 | 04 BT-R-011 | Index: D-2026-11-17-07 "current (superseded in part)" by D-2026-11-18-10 | Applied. |
| 14 | 01 ALL-R-022 | Index: D-2026-11-24-09 superseded in part by D-2026-11-25-005; L267 | Applied. |
| 15 | Q-015 | As above | Closed, not narrowed (narrowing would copy Q-005). Removed from 06a; "Closed questions" table added to 06; index entry kept with group "Closed" and a `closed` note so the ID is not reused. Q-005 now covers both employee types (cards C8, B14; adds BCBA-F-006, BCBA-F-023, BCBA-R-013). |

Not applied (outside Fixer A's files): the correcting live-read entry for D-2026-11-25-112 (07 log) and setting D-2026-11-24-22 to "superseded in part" (_decision-index.json). The minor wording notes in section E were not in the corrections list and were left alone.

## review-case.md

| # | Row | Source checked | Result |
|---|---|---|---|
| 1 | 02a CASE-F-007 On create | L359, D-2026-11-21-03; CASE-R-023 is the Case rule for unreadable values | Applied. |
| 2 | 02c CASE-F-068 | Card A3; hs-defs (sandbox yes, production read no) | Applied. |
| 3 | 02c CASE-F-069 | Card A4; hs-defs (neither portal; sandbox has 1,296 Case properties) | Applied. |
| 4 | 02b CASE-R-034 | Card A6 portals; hs-defs | Applied. |
| 5 | 02c CASE-F-060 | D-2026-11-23-22 and D-2026-11-23-21 (L369, L555) | Applied. |
| opt | 02a core note 3 | L523 "Date fields ... midnight UTC"; 08c rule 9 | Applied. Now cites API rule 9 (old guide L523; 08c rule 9), not "code read of 2026-11-25". |
| opt | 02b CASE-R-009 | D-2026-10-30-01 (L586) | Applied. "original guide (production IDs read live on 2026-10-21)" plus D-2026-10-30-01. |

## review-labels-reference-workflows.md (05 items only)

| # | Row | Result |
|---|---|---|
| C-1 | 05a CASE-L-011 | Applied. D-2026-11-25-125 lists CASE-L-011 in its Changes; D-2026-11-19-01 kept as second source. |
| C-2 | 05b BCBA-L-024 | Applied. "No logged decision; the source is workbook row BL-05". |
| D-1 | 05a note on 08a | Applied. 08a L283 confirms the 26 unlisted labels. |

## review-log-archive-questions.md (06 item only)

Item 19 applied: 06 first paragraph says the 6 proposals come from 4 log entries (D-2026-11-24-22, -24, -28, -36).

## Checks after the edits

- Every Q ID in an Open question cell exists in _question-index.json and is not closed; every Open or Proposed row cites a question owned by the right person; every row is listed in its question's requirement_ids: 0 problems.
- Every Open or Proposed row has a Q ID: 0 missing. No card ID left in an Open question cell.
- Every table row in 01, 02*, 03, 04, 05*, 06* has the header's cell count: 0 problems.
- Every file is under 50,000 characters. Over 45,000: 03 (47,721), 05a (45,635); outside Fixer A's files: 07 (47,054), 08b (47,838).

Status counts (pieces 01 to 05, 364 rows):

| Entity | Decided | Proposed | Open (Zeke) | Open (United Care) | Not mapped | Total |
|---|---|---|---|---|---|---|
| Every entity | 46 | 0 | 5 | 1 | 2 | 54 |
| Case | 91 | 6 | 2 | 18 | 36 | 153 |
| BCBA | 57 | 1 | 2 | 1 | 22 | 83 |
| BT/RBT | 59 | 0 | 1 | 2 | 12 | 74 |
| All | 253 | 7 | 10 | 22 | 72 | 364 |

By type, only BCBA fields changed: Decided 20, Proposed 1, Open (Zeke) 2, Open (United Care) 1, Not mapped 14 (38).

Questions: 55 open (Waiting on Zeke 17, Waiting on United Care 27, Proposed 6, Confirm only 5), plus Q-015 closed.

For the other fixer (00-start-here.md): the status table (BCBA row, BCBA fields row, All row) and the question counts (56 to 55; Waiting on Zeke 18 to 17; "29 are Zeke's" to 28) need the figures above.
