# Review: decision log, archive, open questions, start page, architecture (guide v3)

Independent review, 2026-11-26. Pieces: 00-start-here.md, 06-open-questions.md, 06a, 06b, 07-decision-log.md and 07a to 07k, 10-architecture-operations.md, 11-archive.md, 11a, 11b, 11d. Checked against the old guide text ($S/guide.txt, 2,148 lines), final-cards.json, the W folder files and the live-read notes. Scripts are in the session scratchpad (`rv-archq/`). Nothing outside this file was written.

| Check | Result | Count |
|---|---|---|
| A. Nothing lost | FAIL (small) | 658 dated units checked: 555 quoted verbatim in the decision log, 93 non-decision lines verbatim in the archive only, 9 empty or table-header fragments, 1 miss (L333). 40 restated-only lines spot-checked: 36 carried, 4 partly lost. |
| B. Nothing wrong | FAIL | All 253 old-guide quotes verbatim (470 quote pieces, 0 misses). 135 of 137 other quotes found in their named source; the other 2 are masking differences only. 60 entries sampled: date and Who right in 60; Changes IDs wrong or padded in 11; 1 quote does not match its heading. |
| C. Status | FAIL | Links match both ways and agree with the index for all 390 entries. The 4 "proposed" entries are really unconfirmed. 2 status errors in the sample. 4 supersede links missing. |
| D. Nothing invented | FAIL (small) | 3 items: one untrue statement in 00, one dead file pointer in 11a, one fact in 10 with no logged source. Every D, Q and requirement ID in the pieces exists. |
| E. Form | PASS, with 2 notes | 21 files, all under 50,000 characters, with a title, index line and "Current as of" line. No email address and no secret. Notes: full surnames and a Slack member link inside verbatim quotes; 6 entries use a Source type the spec does not list. |
| F. Read test | PASS, 1 dead end | 5 questions. 4 reach the rule and its latest decision in 2 files or fewer. The poller-pause question has no "who decided". |
| 06 vs cards | PASS | All 43 PARTLY/OPEN cards are present (36 questions), each with the right owner. 56 questions, matching the index. Settled cells match the cards (12 read in full, the rest checked by word overlap). |
| 00 counts | PASS (counts) | Status tables recounted by script: 364 rows, every cell matches. The two copies of each label row agree on status. All 41 listed files exist, and all 41 character counts are exact (total 1,219,095). 56 / 29 / 27 questions are correct. |

## A. Nothing lost

### A1. Dated notes, dated blocks and change-log messages (by script)

Method. Units extracted from the ranges in the brief:
- Every non-empty line of L188-285, L1001-1196, L1539-1571 and L1572-1986.
- Every dated segment inside L1-174, L307-1000 (including L809-980) and L1987-2148. A segment runs from a "MM/DD —" or "Finding (read MM/DD):" marker to the next marker or the end of the cell.

That gives 658 units. Each unit was compared, word for word, against the quote text of all 390 entries. Masked values count as matches when they sit opposite "[removed]".

| Outcome | Units |
|---|---|
| Verbatim in a decision-log quote | 555 |
| Verbatim in 11a / 11b / 11d only, not in the log: 26 "Agent context" lines, 26 Nov 2 / Nov 7 edit-record lines (L1543-1567, L1600-1608, L1936-1943), 16 old index entries (L31-167), 5 headings, L1580, L1581, L1989, L2130, plus 16 short headings and bullets | 93 |
| Empty date fragments or table header rows (L1062, L1071) | 9 |
| Missing from the decision log | 1 |

**FAIL, 1 miss.**
- **Where.** L333, row "Employee · ExternalSystemId", the text from "Planned (11/17 — Danny): ..." through "...so updates send the ID CR already holds."
- **What the old guide says.** It is Danny's 11/17 wording of the hold, and it carries the dated test fact "CR rejects an update that sends a different External System ID (400, tested 11/16 on employee 5324521), so updates send the ID CR already holds."
- **Where it is now.** Only in 11c-archive-superseded-row-wording-btrbt-and-rules.md. D-2026-11-17-13 quotes the C17 and G17 wordings, not this one. No entry logs the 11/16 test.
- **Correction.** Add the L333 wording as a further quote block in D-2026-11-17-13, which the decision-log rule "each wording is quoted" requires. Log the 11/16 test as a finding (D-2026-11-16-NN, source live read), or quote it in the existing 11/17 test entry D-2026-11-17-02. 10-architecture-operations.md already states the rule ("an update that sends a different value is rejected (400)"), but the dated test behind it is not logged.

The 93 archive-only units are not decisions: index entries, agent-context lines, headings, and the guide's own Nov 2 / Nov 7 edit records. Under the spec they may live in the archive, and they are verbatim there. If the orchestrator wants every change-log message in the log, as the brief's wording suggests, the 26 edit-record lines need one entry each, or one grouped entry dated 2026-11-02 / 2026-11-07. I count this as a note, not a failure.

### A2. Spot check of 40 of the 183 restated-only lines (linking-2.md)

Sample: L338, 353, 361, 374, 380, 405, 436, 442, 488, 541, 548, 557, 566, 595, 636, 660, 664, 737, 751, 769, 1260, 1291, 1330, 1366, 1446, 1477, 1526, 2003, 2041, 2061, 2087, 2088, 2089, 2090, 2100, 2101, 2112, 2114, 2118, 2122.

**36 are fully carried.** Examples:
- L338 → CASE-F-001.
- L353 → CASE-R-011.
- L548 and L595 → CASE-F-045 / CASE-F-046.
- L557 → CASE-F-022.
- L636 → BCBA-F-009 to F-014 and BCBA-F-037.
- L737 → CASE-L-004 to L-006.
- L751 → CASE-L-020.
- L769 → BCBA-L-009 / L-010.
- L1260 to L1366 → the W1 to W3 trigger table in 09.
- L1446 / L1477 → W5 / W6.
- L2089, L2090, L2100, L2101, L2118, L2122 → 10 "In plain words", 10 "Design rules in force" and 09 rule 3.

**FAIL, 4 lines partly lost:**
1. **L2087.** "Keep the three initial enrollment workflows separate." Not in 10 or 09; 10 "In plain words" has the webhook sentence only. Correction: add to the first bullet of 10 "In plain words": "The three creates workflows stay separate from the webhook workflows."
2. **L2088.** "Recheck linked records and dependencies without stage or original-checkbox restrictions." is carried by the 10 Gate row. Not carried: "Test coverage before enabling or reducing polling frequency." Correction: add that sentence to the 10 "Poller schedule" row.
3. **L2114.** The code-change list is not in any piece: "Extend existing hashes/comparisons to cover the complete mapped state; address poller stage restrictions, employee timestamp shortcuts, skipped blank metadata, and rapid-notification loss." 08-09-10.md says it was "carried as tests", but the tests list does not name these four items. Correction: add a row to 10 "Tasks before cutover": "Code changes the design note lists: comparisons cover the full mapped state; no poller stage restriction; no employee timestamp shortcut; blank metadata not skipped; rapid notices not lost | not recorded | Not recorded as built". Or archive the sentence verbatim in 11d, block 4.
4. **L660.** The count "(6 filled)" on `employee_id` is in no piece. BT-F-017 has the rule. Correction: archive the line in 11d, or accept the loss as a stale count.

## B. Nothing wrong (decision entries)

### B1. Verbatim quotes (by script, all 390 entries)
- **253 entries cite the old guide.** All 470 quote pieces (split at "[removed]") are found verbatim in guide.txt once markup is ignored. **PASS.**
- **137 entries do not cite the old guide.** 135 have every quote piece found verbatim in the named source (final-cards.json, GUIDE-UPDATE-PREVIEW-3, LABEL-FLOW-PRODUCTION, recheck-1/3, questions-O, NEW-CHAT-PROMPT-REQUIREMENTS-MATRIX, REWRITE-SPEC or the outline). The other 2 differ only by masking (D-2026-11-26-01 quotes REWRITE-SPEC.md inside guide-v3; D-2026-11-25-074 uses "[record ID removed]"). **PASS.**

### B2. Structure (by script, all 390 entries)
**PASS.** The Date field equals the date in the ID. The leading "MM/DD — <name>" of every quote matches its ID date and its Who. Supersedes and Superseded-by links are reciprocal. Status agrees with the links. Every Changes ID exists. Status, links, Who and file agree with _decision-index.json. The 07 table holds 390 rows, newest first, with matching status and file. Every part file is in newest-first order.

### B3. Sample of 60 entries (4 proposed, then 5 per part file and 6 from 07k, with 2 superseded or partly superseded entries per file where they exist)

D-2026-11-24-36, -28, -24, -22; D-2026-11-25-149, -150, -163, -145, -143; -134, -127, -126, -116, -129; -093, -105, -085, -089, -096; -073, -052, -054, -064, -046; -018, -002, -037, -021, -004; D-2026-11-24-09, -11, -10, -21, -31; D-2026-11-23-14, D-2026-11-20-10, D-2026-11-23-19, -36, -26; D-2026-11-18-04, -05, D-2026-11-19-04, -05, -03; D-2026-11-14-06, D-2026-11-17-07, D-2026-11-14-10, -07, -09; D-2026-10-30-04, D-2026-11-06-01, D-2026-11-09-01, D-2026-10-30-03, -05; D-2026-10-22-01, D-2026-10-28-03, -05, D-2026-10-22-06, D-2026-10-27-01, D-2026-10-28-01.

- Quote verbatim: 60 of 60 (see B1).
- Date and Who: 60 of 60.
- Supersedes links present and correct: 60 of 60. Checked by opening the target entry, for example D-2026-11-24-26 → D-2026-10-22-01, D-2026-11-25-036 → D-2026-11-25-073, D-2026-11-25-005 → D-2026-11-24-09 / -11, D-2026-11-25-020 → D-2026-10-28-03.

**FAIL. Changes IDs that do not belong, 11 of 60.** The cause is the matching rule stated in 07-decision-log.md: a match by old guide line names every row that restates that line. Each correction keeps only the rows the entry is about:

| Entry | Wrong or padded IDs | Should be |
|---|---|---|
| D-2026-11-24-36 | CASE-F-032, F-034 (insurance IDs that are sent), F-044 (referral source), F-070 (Prior fields), CASE-R-024, R-025 | CASE-F-036, CASE-F-063, CASE-F-068, CASE-F-069 |
| D-2026-11-25-085 (insurance_id_4) | same 10 IDs as above | CASE-F-069 |
| D-2026-11-24-28 | CASE-F-053 to F-062 | CASE-F-063 (CASE-F-053 at most) |
| D-2026-11-24-24 | CASE-R-030 to R-033, CASE-F-019, F-072 | CASE-R-034 |
| D-2026-11-24-22 | CASE-R-032 to R-034, CASE-F-072 | CASE-R-030, CASE-R-031, CASE-F-019, BCBA-F-021 |
| D-2026-11-25-149 (five credential statuses) | ALL-R-029 (test records), BCBA-F-025 (gender), BCBA-F-037, BCBA-L-007 / L-008 (NM / VA Employee), BCBA-R-016 | BCBA-F-029, BCBA-F-031, BCBA-L-015 to BCBA-L-019 |
| D-2026-11-25-126 (All Clients) | ALL-R-012 (Case History Log), ALL-R-028, ALL-R-043, ALL-R-050, ALL-R-054, BCBA-L-*, BT-L-* | ALL-R-041, ALL-R-040, CASE-L-001 |
| D-2026-11-25-127 (All Employees) | ALL-R-012, ALL-R-028, ALL-R-043, ALL-R-050, ALL-R-054, CASE-L-001 | ALL-R-041, ALL-R-040, BCBA-L-001, BCBA-L-002, BT-L-001, BT-L-002 |
| D-2026-11-25-052 (BT #1 / #2 names) | CASE-F-047 (Supervising BCBA) | CASE-F-049, CASE-F-050, CASE-R-001 to R-005 |
| D-2026-11-14-10 (Apploi records) | BT-F-022, BT-L-007, BT-L-008, BT-L-015 | BT-R-003 (and BT-R-005 / R-007 if wanted) |
| D-2026-10-30-05 (Case Status unchanged) | CASE-L-011 to L-018 (staffing) | CASE-L-002, CASE-L-003 |

Borderline, not counted: D-2026-11-25-105 (first and last name rows), D-2026-11-25-037 (ALL-R-028), D-2026-11-25-054 / -089 (insurance ID rows). Because 11 of 60 entries (18%) are wrong, the log-wide rate is probably similar. Recommendation: re-derive Changes from the requirement rows that cite each entry in their Latest decision cell, rather than from shared old guide lines.

**FAIL. Quote does not match its heading, 1 of 60.**
- **Where.** D-2026-11-25-073 (07d), heading "Earlier 11/25 ruling: employee test records are created Contact first (reversed the same day)", status superseded.
- **What is wrong.** The quote is the reversal ("Employees are created RECORD first ... This reverses his earlier 'Contact first' ruling"). That is the current rule, and D-2026-11-25-036 already logs it. A reader sees the current rule under a superseded heading.
- **Why.** No source holds the Contact-first wording itself.
- **Correction.** Add a line above the quote: "The Contact-first ruling was not written down; the only record of it is the reversal below." Or fold this entry into D-2026-11-25-036 as a note and keep its ID as superseded with no quote.

## C. Status

- The 4 "proposed (not yet confirmed)" entries (D-2026-11-24-22, -24, -28, -36) are really unconfirmed. The related cards A1 to A6 and A21 to A23 are all PARTLY, and each asks "Do you confirm ...". There is no later note in the old guide and no ANSWERED card. **PASS.** D-2026-11-24-22 is also superseded in part by D-2026-11-25-011 (the no_owner half), and that is linked.
- Status errors in the sample, **FAIL, 2:**
  1. D-2026-11-25-018 (07e) is "superseded" by D-2026-11-25-061. D-061 only corrects the stored sandbox values ("the sandbox values are Aetna-NJ and Cigna-NJ"); the options still exist on `nj_insurance_labels`. Correction: status "current (superseded in part)"; Superseded by "D-2026-11-25-061 (the stored sandbox values only)".
  2. D-2026-11-20-10 (07g) is "current (superseded in part)" by D-2026-11-24-04. D-24-04 answers the whole point: names end in "RN" because HubSpot refused "#". Nothing in D-20-10 still holds. Correction: status "superseded".
- **Missing supersede links, FAIL, 4.** In each pair the newer entry contradicts the older one, and the older one is still "current" with no Superseded by:
  1. **D-2026-11-23-05** (07g) has no Superseded by, but its quote ends "the sandbox gate stays sandbox_test_field". D-2026-11-25-008 says: "This replaces 'the sandbox gate stays sandbox_test_field' above." Correction: D-2026-11-23-05 becomes "current (superseded in part)", Superseded by "D-2026-11-25-008 (the sandbox gate also needs the path checkbox)"; D-2026-11-25-008 Supersedes adds "D-2026-11-23-05".
  2. **D-2026-11-18-09** and **D-2026-11-18-18** (07h) say "the CR client read does not return the External System ID" and that 81 of 100 Client IDs were not found. Two later findings contradict them. D-2026-11-24-08 says: "the client read returns the External System ID when CentralReach holds one ... This updates the 11/18 findings above." D-2026-11-23-04 says: "after the CR API user was connected, 487 of 489 Case Client IDs resolve." Correction: both 11/18 entries become "current (superseded in part)", Superseded by D-2026-11-24-08 (ESID returned) and D-2026-11-23-04 (Client IDs resolve). Add the reverse links.
  3. **D-2026-11-18-11** (07h) says the production record gate is "one app setting [that] names a HubSpot checkbox ... The production checkbox is chosen at go-live". D-2026-11-23-05 replaces this: the production gate is two named checkboxes, `centralreach_creates_only` and `centralreach_updates_only`, and other names fail. Correction: D-2026-11-18-11 becomes "current (superseded in part)", Superseded by "D-2026-11-23-05 (the production gate design)"; add the reverse link.
  4. **D-2026-10-28-03** (Contact workflow) is already superseded by D-2026-11-25-020. D-2026-11-24-38 also says "This replaces the fourth Contact workflow requested in this guide" but has Supersedes: none. Correction: add D-2026-10-28-03 to D-2026-11-24-38 Supersedes, and add D-2026-11-24-38 to D-2026-10-28-03 Superseded by.
- **How the search was done.** Every entry whose quote says "replaces", "corrects", "no longer", "updates the" and so on, with Supersedes none (25 entries), was checked, along with every older current entry on the same old guide line (24 pairs). The other candidates point at undated row wording that sits in 11c, not at a log entry, or they do not contradict each other.
- **59 entries have no requirement ID in Changes.** They name a section instead, for example "11/20 sandbox test record requirements [G20]" or "Change detection Architecture tab". Acceptable for the test plan and architecture topics. Where a row exists, add the ID: D-2026-11-25-073 → BT-R-030 and the BCBA test-record row.

## D. Nothing invented

Every D-ID, Q-ID and requirement ID used in the 21 files exists (script). **FAIL, 3:**
1. **00-start-here.md, last line.** "This Markdown set and the Google Doc hold the same content, piece for piece: each file is one tab of the Google Doc, in the same order." That is untrue today. REWRITE-SPEC.md line 3 says "The Google Doc is NOT touched", and the Doc still holds Version 2.0. Correction: "Each file is meant to become one tab of the Google Doc, in the same order. The Doc is not changed yet: it still holds the old guide (Version 2.0)."
2. **11a-archive-old-index-and-reading-conventions.md, line 10.** "the section codes in square brackets are listed in the alias table in 08-reference-tables.md". That file does not exist, and no 08 file lists the section codes (G17, C14B and so on). Correction: "the section codes in square brackets ([G17], [C14B], ...) are the old guide's own index codes; the entries of 07-decision-log.md name each one in their Old guide line".
3. **10-architecture-operations.md, "Operating state", Intake poller.** "Paused on the night of 2026-11-25 (US time) by app setting `AzureWebJobs.intakePoller.Disabled` = `true`". It comes from the orchestrator brief (_coverage/08-09-10.md, item 78). No decision entry or live read records it, so a reader cannot find who paused it. Correction: log it as D-2026-11-26-02 (Who: Zeke or the reader; Source: live read of the app setting, or chat) and cite it in the row.

Minor, not counted: the Q-003 settled cell adds "so approving the rewrite answers 'in the guide'". That is an inference, not in card O4. Suggest "This rewritten guide lists them in 08a-reference-ids.md." and nothing more.

## E. Form

**PASS.**
- Sizes: the largest of my files is 07-decision-log.md at 47,054 characters.
- Every file starts with a "# " title that names the topic and has the index / "Current as of" line in its first lines. In 00 the line reads "00-start-here.md (this page)". Content starts at once.
- The 06 tables have all eight columns. No email address, token or secret is present.

Notes:
1. Verbatim quotes hold full surnames and a person's Slack member link:
   - 07j line 118: "@Zeke Swanson"
   - 07j line 476: "Hey[ @Zeke Swanson](https://optidge.slack.com/team/U0A4WN97N0H)"
   - 11a line 115: "Prepared for Zeke Swanson by Optidge (Danny Gavin) ... Sara Gluck's answers"
   - the test-record quotes in 07g ("Zeke Swanson BCBA Azure Test #N")

   The spec allows first names in the log. Suggest masking the Slack link as "[removed]" and the surnames in 07j and 11a. The test-record names are test values and can stay.
2. Six entries use Source "answers of Oct 22, 2026, recorded in guide Version 2 ...", which is not one of the spec's types. Suggest "doc note (Sara's answers of Oct 22, recorded in guide Version 2)".
3. 11a, 11b and 11d hold old "Agent context" lines. They are archived verbatim, which the archive rules allow, so this is not a failure.

## F. Read test (guide-v3 only)

| Question | Path | Result |
|---|---|---|
| What did United Care last say about payor labels? | 05a-case-labels.md CASE-L-019 to L-028 (Not mapped; cites United Care 11/19, D-2026-11-19-02, "no payor tags in centralreach for now", and D-2026-11-25-128) → 07h for the full quote | PASS, 2 files |
| Which decisions are still only proposed? | 07-decision-log.md table, Status column "proposed": D-2026-11-24-36, -28, -24, -22. Or 06-open-questions.md "Proposed in the guide": Q-046 to Q-051 | PASS, 1 file. Small confusion: 06 says "6 are proposals" while the log has 4 proposed entries (the 6 questions come from those 4). Suggest adding "(from 4 entries, D-2026-11-24-22 / -24 / -28 / -36)" to 06's first paragraph. |
| What is the sandbox gate, and who decided it last? | 01-rules-all-entities.md ALL-R-017 → D-2026-11-25-008 (Zeke) → 07e by the ID range in the file name | PASS, 2 files. But D-2026-11-23-05 still reads "the sandbox gate stays sandbox_test_field" as current (C, missing link 1). |
| What did Danny decide on 11/14 about the Cleanup stages? | 02b CASE-R-017 → D-2026-11-14-07 → 07i | PASS, 2 files |
| Is the poller running, and who paused it? | 10 "Operating state": paused | Dead end for "who": no decision entry (D3) |

## Corrections list (one line each)

1. D-2026-11-17-13: add the L333 "(11/17 — Danny)" wording as a quote; log the 11/16 test "update with a different External System ID rejected (400)" as a finding.
2. 10 "In plain words": add "The three creates workflows stay separate from the webhook workflows." (L2087).
3. 10 "Poller schedule": add "Test coverage before enabling or reducing polling frequency." (L2088).
4. 10 "Tasks before cutover": add the L2114 code-change list (full mapped state, poller stage restriction, employee timestamp shortcut, skipped blank metadata, rapid-notification loss), or archive L2114 in 11d.
5. L660 "(6 filled)": archive in 11d or accept the loss as a stale count.
6. Changes lines: fix the 11 entries in the B3 table, then re-derive Changes log-wide from the rows' Latest decision citations.
7. D-2026-11-25-073: say that the Contact-first wording was not recorded and the quote is the reversal, or fold it into D-2026-11-25-036.
8. D-2026-11-25-018: change the status to "current (superseded in part)" by D-2026-11-25-061 (stored sandbox values only).
9. D-2026-11-20-10: change the status to "superseded" (D-2026-11-24-04).
10. D-2026-11-23-05: change to "current (superseded in part)" by D-2026-11-25-008, and add the reverse link.
11. D-2026-11-18-09 and D-2026-11-18-18: change to "current (superseded in part)" by D-2026-11-24-08 and D-2026-11-23-04, and add the reverse links.
12. D-2026-11-18-11: change to "current (superseded in part)" by D-2026-11-23-05, and add the reverse link.
13. D-2026-11-24-38: add Supersedes D-2026-10-28-03, and add the reverse link.
14. 00 last line: say that the Google Doc is not changed yet.
15. 11a line 10: replace the pointer to the non-existent 08-reference-tables.md.
16. 10 Operating state: log the poller pause as a decision entry and cite it.
17. 07j lines 118 and 476 and 11a line 115: mask the surnames and the Slack member link (optional, privacy).
18. Six "answers of Oct 22" entries: use a spec Source type (optional).
19. 06 first paragraph: say that the 6 proposals come from 4 log entries (optional).
