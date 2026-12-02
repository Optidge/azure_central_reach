# Linking pass 2: alias table, decision log links, archive, whole-guide coverage check, masking

Linker 2, 2026-11-26. Line numbers are lines of the old guide text pull (2,148 lines). This file is written by script from the final state of the folder; every count below was computed, not typed.

## Files changed or created

| File | What was done |
|---|---|
| 08d-reference-old-ids.md (new) | The alias table: old requirement IDs to new IDs, the old IDs that map to nothing, old guide row names, workbook rows |
| 08a-reference-ids.md | Pointer to 08d in "Old requirement IDs to new IDs"; one sentence giving the count 94 named, 92 exist, 2 retired |
| 07a to 07k (11 part files; they replace the 10 files 07a to 07j of the first draft) | New requirement IDs in every Changes line that could be matched; record values masked; re-packed so that no part is over 45,000 characters |
| 07-decision-log.md | Part file table and File column rebuilt; the "Changes" explanation, rule 2 and rule 7 reworded; the one-line cell of the index table cut at about 60 characters instead of 68 to leave room under the limit |
| _decision-index.json | New field `requirement_ids` on every entry (empty list where nothing matched); `file` updated to the new part files; record values masked |
| 10-architecture-operations.md | Poller state reworded |
| 11-archive.md | Index rows for the four 11c files and the four blocks of 11d; rule 1 reworded; rule 5 added (old text is kept once) |
| 11c-archive-superseded-row-wording-*.md (4 files) | Duplicate copies of the same old wording replaced by a pointer to the copy that is kept |
| 11d-archive-unplaced-lines.md (new) | 27 old guide lines that no piece carried, verbatim (the 25 lines of section 4 below, and L1989 and L2130) |
| 08b, 08c, 09, 11a, 11b | Not changed (header line and counts checked) |

## 1. Alias table (08d-reference-old-ids.md)

- 365 old IDs map to at least one new ID. 74 of them map to more than one new ID. 16 old IDs map to nothing.
- Source and order of trust: the "(was ...)" text in the ID cell of the 364 requirement rows of pieces 01 to 05 is taken as written. The old-to-new tables in `_coverage/01-04.md` (worker C rows), `_coverage/03.md` (worker B rows) and the prose of `_coverage/02.md` ("Earlier extraction rows") were used only for an old ID that no ID cell names; that added three old IDs (X07a-7, BR4-P, NEW-A-03). Where a coverage table pairs several old IDs with several new IDs in one row, the ID cells are more exact, so the table was not used to widen them.
- Ranges in the ID cells ("CASE-078 to CASE-082") were expanded. "in part" and "first source of" are carried into the Note column.
- 139 of the 364 new rows are named by no old ID; 40 rows carry an old guide row name in their ID cell, with or without an old ID (third table of 08d), and 6 are marked new.
- Not treated as old IDs: the draft-internal row numbers of the working drafts (L-1 to L-n in the Case draft, LB-1 to LB-21 in the BCBA draft), the workbook rows (CL-01, BL-01, TL-01, BM-15: own table in 08d), and "BCBA-139?" for the seven-digit rule, which the BCBA drafter did not confirm (BCBA-139 is therefore in the unmapped list).
- BR2: the BT/RBT piece uses it for the temporary-ID rule (BT-R-012); the decision log also carries BR2 on D-2026-11-17-08 (employees already in CentralReach). The alias follows the ID cell. Flagged in the Note column.

Old IDs that map to more than one new ID (74): B3 (2), B4 (2), B7 (6), B8 (3), B9 (2), BL2 (3), BL3 (2), BL4 (6), BL6 (5), BL8 (2), BR1 (3), BR3 (2), BR4 (3), BR4-P (2), BR5 (3), BR6 (2), BR7 (4), BR8 (2), BR9 (2), BR10 (2), BR13 (3), BR14 (2), BR16 (5), BR19 (2), BR21 (4), C2 (2), C7 (2), C8 (7), C11 (2), C14 (2), C15 (2), C16 (3), C17 (2), C27 (2), C28 (2), C29 (2), C30 (2), C34 (2), C35 (2), CASE-009 (2), CASE-095 (2), CASE-096 (2), CASE-164 (2), CASE-166 (2), CASE-167 (2), CASE-177 (2), CASE-178 (2), CASE-179 (2), CASE-180 (2), CL1 (3), CL2 (2), CL3 (2), CL4 (6), CL5 (10), EU-1 (3), EU-2 (3), EU-3 (2), EU-4 (4), EU-5 (2), EU-8 (2), NEW-A-03 (2), R3-16 (2), RF:B-5 (2), T2 (6), T4 (5), T-1 (2), T-2 (2), T-4 (2), T-5 (2), TL1 (3), TL2 (2), TL3 (7), TL4 (2), U-49 (2).

Old IDs that map to nothing (16); nothing was guessed:

| Old ID | Found in | What is known |
|---|---|---|
| BCBA-139 | BCBA draft, decision log | No ID cell and no coverage table names it. |
| BR18 | Case draft, decision log | coverage 02 points to "label piece 05 and piece 10" without a row ID |
| CLB-038 | Case draft | No ID cell and no coverage table names it. |
| CLB-156 | Case draft | No ID cell and no coverage table names it. |
| G-4 | Case draft | No ID cell and no coverage table names it. |
| NEW-A-14 | Case draft | coverage 02 points to pieces 01, 09 and 10 without a row ID |
| NEW-A-15 | Case draft | coverage 02 points to pieces 01, 09 and 10 without a row ID |
| NEW-A-17 | Case draft | No ID cell and no coverage table names it. |
| NEW-A-18 | Case draft | No ID cell and no coverage table names it. |
| NEW-A-19 | Case draft | No ID cell and no coverage table names it. |
| NEW-A-20 | Case draft | No ID cell and no coverage table names it. |
| R2-9 | Case draft, decision log | No ID cell and no coverage table names it. |
| SU-9 | Case draft | No ID cell and no coverage table names it. |
| X07a-4 | Case draft, decision log | No ID cell and no coverage table names it. |
| X07a-8 | Case draft, decision log | No ID cell and no coverage table names it. |
| X07b-3b | Case draft, decision log | No ID cell and no coverage table names it. |

## 2. Decision log

### Changes lines and `requirement_ids`

- 331 of the 390 entries now carry new requirement IDs; 59 could not be matched and keep their old Changes text unchanged (listed below).
- Form of a linked line: `Changes: <new IDs> (was: <the old text, unchanged>)`. Runs of three or more consecutive IDs are written "X-001 to X-005". The JSON field `requirement_ids` holds the same IDs as a full list.
- An ID was added when any of these held (entries per source; one entry can have several): by old ID through the alias table (209 entries); by old guide line, using the lines in `old_guide_lines` and `related_old_guide_lines` and the line-to-row tables of `_coverage/01-04.md`, `02.md`, `03.md` and `05.md` (277); by the old row name in the Changes text, where the name is one row of an old requirement table and so gives a line (73); and because a requirement row of pieces 01 to 05 cites the decision ID (215).
- Old IDs came from the brackets of the Changes line and from the `topics` of the index entry. An old ID that maps to more than two new rows (for example T2, C8, BR4) was used only when no other source had already given one of its rows, so that a wide old ID does not swamp an exact line match.
- A match by old line names every row that restates that line, so some entries are wider than the decision itself. Entries with more than 20 IDs: D-2026-11-17-01 (37), D-2026-11-25-162 (31), D-2026-11-17-02 (28), D-2026-11-25-112 (27), D-2026-11-24-07 (27), D-2026-11-25-124 (26), D-2026-11-25-123 (26), D-2026-11-25-122 (26), D-2026-11-25-121 (26), D-2026-11-25-077 (24), D-2026-10-29-04 (23), D-2026-11-14-07 (21). These are entries whose notes sat on several old lines, or on a line that many rows restate (for example the introduction line L321 and the lines of the 11/17 Workday block).
- Six mappings that the drafters give in prose, not in a table, were also used: L415 and L640 to BCBA-L-022, L332 to BCBA-L-023, L448 to BT-L-007, BT-L-008 and BT-L-015 (`_coverage/05.md`); L202 and L204 to ALL-R-045 and ALL-R-028, L237 to BT-R-029, L359 to ALL-R-037 (`_coverage/01-04.md`).

Entries not linked (59), by their Changes text (IDs without the leading "D-"):

| Changes text (unchanged) | Entries |
|---|---|
| (no single requirement row; see the note text) | 2026-11-25-070, 2026-11-25-034, 2026-11-25-033, 2026-11-25-032, 2026-11-25-031, 2026-11-25-029, 2026-11-24-02, 2026-11-18-19, 2026-11-18-18, 2026-11-17-27, 2026-11-17-26, 2026-11-17-25, 2026-11-17-24, 2026-11-17-23, 2026-11-17-22, 2026-11-16-09, 2026-11-14-09 |
| Change detection Architecture tab | 2026-11-25-027, 2026-11-25-026, 2026-11-25-025, 2026-11-25-024, 2026-11-25-023, 2026-11-25-022, 2026-11-24-49, 2026-11-24-48, 2026-11-23-40, 2026-11-23-39, 2026-11-23-38, 2026-11-23-37, 2026-11-17-32, 2026-11-17-31, 2026-11-17-30, 2026-11-17-29, 2026-11-17-28 |
| 11/20 sandbox test record requirements [G20] | 2026-11-25-076, 2026-11-25-073, 2026-11-25-002, 2026-11-23-02, 2026-11-20-10, 2026-11-20-08, 2026-11-20-07, 2026-11-20-06, 2026-11-20-05, 2026-11-20-04, 2026-11-20-03, 2026-11-20-01 |
| All entities · Labels | 2026-11-25-163, 2026-11-25-152 |
| Section 10 For you to confirm | 2026-11-16-08, 2026-11-13-03 |
| Section 10 Optidge will do | 2026-11-13-02, 2026-11-09-07 |
| All pieces of the rewritten guide | 2026-11-26-01 |
| Sandbox assets; HubSpot workflows | 2026-11-25-161 |
| Sandbox assets | 2026-11-25-069 |
| 11/19 United Care update [G19] | 2026-11-20-11 |
| 11/20 sandbox test record requirements [G20] (X07a-8) | 2026-11-20-09 |
| 11/18 Danny update [G18]; Change detection Architecture tab | 2026-11-18-06 |
| Section 7 Client labels | 2026-11-06-06 |

Why these have no row: their notes sit on old guide lines that no requirement row restates (the 11/20 test-record block, old section 10, the Change detection tab, the sandbox assets), or they name no row at all. Their content is carried by pieces 06, 09 and 10, which have no requirement IDs.

### Reverse check: decisions cited in the "Latest decision" cells

- 364 requirement rows read (10 columns each; the "Latest decision" column was found from each table header, since the label tables put it fifth). 410 citations of 208 different decision IDs.
- Failures: 0. No cited ID is missing from the log and none has status superseded.
- 41 rows cite no decision ID and say "original guide".
- For information, not failures: rows that cite an entry whose status is not plain "current":

| Decision cited | Rows |
|---|---|
| D-2026-11-06-01 [current (superseded in part)] | CASE-L-018 |
| D-2026-11-17-07 [current (superseded in part)] | BT-R-011 |
| D-2026-11-21-04 [current (superseded in part)] | CASE-F-053, CASE-F-059 |
| D-2026-11-23-14 [current (superseded in part)] | CASE-F-072 |
| D-2026-11-24-09 [current (superseded in part)] | ALL-R-022 |
| D-2026-11-24-22 [proposed (not yet confirmed)] | CASE-R-031, BCBA-F-021 |
| D-2026-11-24-24 [proposed (not yet confirmed)] | CASE-R-034 |
| D-2026-11-24-28 [proposed (not yet confirmed)] | CASE-F-063 |
| D-2026-11-24-36 [proposed (not yet confirmed)] | CASE-F-036, CASE-F-068, CASE-F-069 |

### Re-pack of the part files

Adding the IDs pushed six of the ten original part files past 49,000 characters, two of them past the 50,000 limit, so all entries were re-packed, newest first, with a ceiling of 44,000 characters per part. The entries themselves were not reordered or changed. Nothing in pieces 01 to 06 or 08 to 11 names a part file except 00-start-here.md, which already lists the new names.

| File | Entries | Characters |
|---|---|---|
| 07a-decision-log-2026-11-25-137-to-2026-11-26-01.md | 28 | 43,740 |
| 07b-decision-log-2026-11-25-112-to-2026-11-25-136.md | 25 | 43,869 |
| 07c-decision-log-2026-11-25-079-to-2026-11-25-111.md | 33 | 43,808 |
| 07d-decision-log-2026-11-25-044-to-2026-11-25-078.md | 35 | 43,721 |
| 07e-decision-log-2026-11-24-49-to-2026-11-25-043.md | 44 | 44,085 |
| 07f-decision-log-2026-11-23-38-to-2026-11-24-48.md | 51 | 43,835 |
| 07g-decision-log-2026-11-20-04-to-2026-11-23-37.md | 50 | 43,806 |
| 07h-decision-log-2026-11-17-26-to-2026-11-20-03.md | 35 | 43,649 |
| 07i-decision-log-2026-11-14-06-to-2026-11-17-25.md | 39 | 43,232 |
| 07j-decision-log-2026-10-29-05-to-2026-11-14-05.md | 33 | 40,804 |
| 07k-decision-log-2026-10-22-01-to-2026-10-29-04.md | 17 | 20,389 |

## 3. Archive

### Index
11-archive.md now lists the four 11c files (one row each, with the old lines each holds) and the four blocks of 11d.

### Duplicates between the 11c files
27 copies of old wording that a second 11c file also held were replaced by a pointer line ("same wording, kept once: see <file>, old guide L<n>"). A copy was removed only when its text, compared without punctuation and markup, is wholly contained in the copy that is kept; the fuller copy stays. Block headings and the "superseded by" notes of both blocks are unchanged.

| Removed from | Kept in | Old lines |
|---|---|---|
| 11c-archive-superseded-row-wording-bcba.md | 11c-archive-superseded-row-wording-btrbt-and-rules.md | L333, L334, L335, L336, L337, L466 |
| 11c-archive-superseded-row-wording-bcba.md | 11c-archive-superseded-row-wording-labels.md | L420 |
| 11c-archive-superseded-row-wording-case.md | 11c-archive-superseded-row-wording-bcba.md | L325, L456, L461, L467 |
| 11c-archive-superseded-row-wording-case.md | 11c-archive-superseded-row-wording-btrbt-and-rules.md | L341, L466 |
| 11c-archive-superseded-row-wording-labels.md | 11c-archive-superseded-row-wording-bcba.md | L760, L762, L772, L773 |
| 11c-archive-superseded-row-wording-labels.md | 11c-archive-superseded-row-wording-btrbt-and-rules.md | L321, L446, L778, L780, L784 |
| 11c-archive-superseded-row-wording-labels.md | 11c-archive-superseded-row-wording-case.md | L383 |

The brief named L419, L420, L772 and L773. L419 is held only by the BCBA file (the label file never archived it), so there was nothing to remove for it. The empty table-marker lines L782 and L783 are in two files and were left (they have no text to compare).

### 11d-archive-unplaced-lines.md: what went in, and what did not

| Old lines the drafters listed as not placed | Checked by search | Action |
|---|---|---|
| 26 "Agent context" lines (L479, L494, L582, L687, L814, L818, L843, L870, L923, L931, L983, L1199, L1203, L1248, L1256, L1270, L1281, L1316, L1354, L1388, L1421, L1454, L1483, L1515, L2138, L2145) | L582 is verbatim in 11c-archive-superseded-row-wording-case.md; L687, L814, L818, L843, L870, L923, L931 are verbatim in 11b | The other 18 archived in 11d, block 1 |
| Superseded wording in the section 4 cells, L593 to L602 | The superseded sentences of L593, L596, L597 and L602 are in 11c-archive-superseded-row-wording-case.md; the rest of those cells is current and restated in 02b | Nothing added |
| API rule 6, original text, L516 | In no piece | Archived in 11d, block 2 |
| L1203, L1205, L1252 | In no piece (L1203 is one of the 18 context lines) | L1205 and L1252 archived whole in 11d, block 3; the block says which sentences 08a restates |
| L1989, L1994, L2096, L2099, L2126, L2130 | L1989 and L2130 are quoted in lower case in piece 10; the others are in no piece | All six archived in 11d, block 4 |
| L418 | Current rule is BCBA-R-019 in piece 03; the superseded sentence is in 11c-archive-superseded-row-wording-bcba.md | Nothing added |
| L422, non-label parts | Carried by BCBA-R-016 (test record flag, deliberate end-to-end runs), BCBA-F-025 (archived gender) and BCBA-F-037 (read-only Contact fields) in piece 03 | Nothing added: no superseded wording |
| L790, L946 to L963 | L790 is restated in 04 and 05c; L946 to L963 is logged as D-2026-10-22-07 and is in 11b | Nothing added |

## 4. Whole-guide coverage check (lines 175 to 2148)

- Tested: every line with more than 40 characters of text once markup is taken out: 774 lines. (315 shorter non-blank lines were not tested: headings, table markers, short cells.)
- Test 1, verbatim quote: the line's most distinctive 8-word window (the window that fewest other old guide lines share) is searched in every top-level `.md` file of the folder except REWRITE-SPEC.md, with markup, punctuation and capitals ignored. Windows are taken from the line as the new guide holds it, so a window that contains an email address or a masked record value is never the test window.
- Test 2, restated: the line is in a range that a coverage file (`01-04`, `02`, `03`, `05`, `07-11`, `08-09-10`) maps to a requirement row or to a named section of piece 04, 05, 08, 09 or 10. Rows that say "LEFT to", "HAND-OFF", "Not mine", "Structure only", "Nothing to place", "Archive" or only name decision entries do not count. A line that a drafter lists under "Could not place" does not count as restated, whatever range it sits in.
- **Before 11d existed: 25 lines covered by neither** (L479, L494, L516, L983, L1199, L1203, L1205, L1248, L1252, L1256, L1270, L1281, L1316, L1354, L1388, L1421, L1454, L1483, L1515, L1994, L2096, L2099, L2126, L2138, L2145). If the drafters' ranges are taken at face value and their "Could not place" lists are ignored, the count is 1 (L2126).
- **After: 0 lines covered by neither.** All 25 are now verbatim in 11d. 11d also holds L1989 and L2130, which piece 10 already quotes.
- After: 490 lines pass test 1, 490 pass test 2, 206 pass both.
- For a spot check: 284 lines pass only test 2, that is, they rest on a drafter's statement that the range was restated; 183 of them share no 8-word window at all with the new guide (old tables rebuilt in a new layout, for example the W1 to W6 trigger tables L1289 to L1382 and the section 3 field map). The script cannot prove a restatement; it can only show that a drafter claimed one. The lines with no shared window: L338, L352, L353, L355, L356, L357, L361, L370, L374, L377, L378, L380, L404, L405, L407, L410, L413, L414, L417, L435, L436, L438, L441, L442, L444, L488, L496, L541, L542, L543, L548, L551, L553, L557, L564, L565, L566, L568, L569, L570, L571, L572, L573, L575, L595, L599, L600, L603, L636, L638, L660, L662, L663, L664, L666, L737, L750, L751, L753, L769, L1209, L1213, L1216, L1222, L1224, L1250, L1260, L1261, L1274, L1275, L1289, L1290, L1291, L1292, L1293, L1294, L1295, L1296, L1297, L1298, L1299, L1300, L1301, L1302, L1308, L1309, L1310, L1312, L1320, L1324, L1325, L1326, L1327, L1328, L1329, L1330, L1331, L1332, L1333, L1334, L1335, L1336, L1337, L1338, L1339, L1340, L1346, L1347, L1348, L1358, L1362, L1363, L1364, L1365, L1366, L1367, L1368, L1369, L1370, L1371, L1372, L1373, L1374, L1380, L1381, L1382, L1392, L1396, L1397, L1403, L1404, L1406, L1407, L1414, L1415, L1417, L1425, L1429, L1430, L1436, L1439, L1445, L1446, L1448, L1450, L1458, L1462, L1463, L1465, L1469, L1476, L1477, L1479, L1492, L1494, L1495, L1496, L1497, L1503, L1511, L1521, L1522, L1523, L1525, L1526, L1527, L1528, L1530, L1531, L1533, L2003, L2041, L2061, L2087, L2088, L2089, L2090, L2100, L2101, L2112, L2114, L2118, L2122.

## 5. Privacy masking (07*.md, 11*.md, _decision-index.json)

Each value was replaced with "[removed]". Counts are replacements, per file as the files are now named; no value is repeated here.

| File | HubSpot record IDs of people | Workday ID / External System ID values | CentralReach ID of a real person | Street address fragment | Total |
|---|---|---|---|---|---|
| 07g-decision-log-2026-11-20-04-to-2026-11-23-37.md | 0 | 3 | 1 | 0 | 4 |
| 07h-decision-log-2026-11-17-26-to-2026-11-20-03.md | 2 | 3 | 0 | 1 | 6 |
| 07i-decision-log-2026-11-14-06-to-2026-11-17-25.md | 12 | 4 | 0 | 0 | 16 |
| _decision-index.json | 0 | 10 | 1 | 0 | 11 |
| **All** | | | | | **37** |

- 07-decision-log.md, 07a to 07f, 07j, 07k and every 11*.md file: 0. The archive files held none of these values.
- 18 different values were masked: 10 HubSpot record IDs of BT/RBT and BCBA records, 6 Workday ID or External System ID values, 1 CentralReach employee ID, 1 street fragment. One of the six ID values is the made-up example in Zeke's 11/23 note on test values ("any 7 digits (for example ...)"); it was masked with the others because it has the form of a real Workday ID.
- In the JSON the values sat in `topics`; a `topics` list that held several now holds "[removed]" once.
- Kept on purpose: property names; object type, stage, pipeline, association, label and metadata field IDs; workflow IDs; portal IDs; the two private app IDs in an archived link (11b); a Notion page link (07k); and two CentralReach IDs that the old guide itself calls a test client and a test employee of 2026-11-16 (in 07i, in 11c-archive-superseded-row-wording-btrbt-and-rules.md and in the `topics` of the index). They are not on the brief's keep list by number, and they are not real people; say if they should go too. The four test records of 2026-11-25 and test employee 5338681 do not appear in these files.
- Checked after masking: none of the 18 values is left in 07*.md, 11*.md, 08d or the JSON, and no other file of the folder holds any of them. Email addresses: none found in these files.

## 6. Small fixes

- 10-architecture-operations.md, "Operating state", Intake poller: state "Paused"; detail "Paused on the night of 2026-11-25 (US time) by app setting `AzureWebJobs.intakePoller.Disabled` = `true`; it read `false` immediately before." The section heading "Operating state on 2026-11-26" was left.
- CentralReach ID count, 94 named, 92 exist, 2 retired: 08a now states it above the tables (the four tables hold 94 rows, 92 "yes" and 2 "no": counted by script). D-2026-11-25-035 already reads 94 / 92 / 2. The only other count in pieces 07 to 11 is inside the verbatim quote of review card O4 in D-2026-11-25-078 ("93 ... 91 were found"). A quote in the log is not reworded, so the card's numbers stand and a bracketed note follows them: "[Note added 2026-11-26, not part of the card: the checked list ... counts 94 named, 92 exist, 2 retired.]". This is the one place that still shows 93 and 91.
- Header line "Current as of": all 26 files of pieces 07 to 11 read "Current as of 2026-11-26 (latest decision D-2026-11-26-01)", which is the newest entry of the index.

## Not done, or for the orchestrator to decide

1. Pieces 08, 09 and 10 still name requirements by entity and field. Their drafter expected the linking pass to add requirement IDs there; that was not in this brief and was not done.
2. 00-start-here.md lists character counts per file. The counts of my files as they are now are below; 11-archive.md grew when the index rows were added.
3. `_coverage/07-11.md` (drafter 1) still describes the first split of the log (07a to 07j) and the 68-character cut of the index table. It was not edited.
4. Decision log rule 2 ("an old entry is never edited") now names this pass as the one exception.
5. The 16 unmapped old IDs, the 59 unlinked entries and the 183 restated-only lines above are the three lists a reviewer may want to sample.

## Character counts of the files of pieces 07 to 11 (limit 50,000)

| File | Characters | Over 45,000 |
|---|---|---|
| 07-decision-log.md | 47,054 | yes |
| 07a-decision-log-2026-11-25-137-to-2026-11-26-01.md | 43,740 |  |
| 07b-decision-log-2026-11-25-112-to-2026-11-25-136.md | 43,869 |  |
| 07c-decision-log-2026-11-25-079-to-2026-11-25-111.md | 43,808 |  |
| 07d-decision-log-2026-11-25-044-to-2026-11-25-078.md | 43,721 |  |
| 07e-decision-log-2026-11-24-49-to-2026-11-25-043.md | 44,085 |  |
| 07f-decision-log-2026-11-23-38-to-2026-11-24-48.md | 43,835 |  |
| 07g-decision-log-2026-11-20-04-to-2026-11-23-37.md | 43,806 |  |
| 07h-decision-log-2026-11-17-26-to-2026-11-20-03.md | 43,649 |  |
| 07i-decision-log-2026-11-14-06-to-2026-11-17-25.md | 43,232 |  |
| 07j-decision-log-2026-10-29-05-to-2026-11-14-05.md | 40,804 |  |
| 07k-decision-log-2026-10-22-01-to-2026-10-29-04.md | 20,389 |  |
| 08a-reference-ids.md | 34,879 |  |
| 08b-reference-hubspot-properties.md | 47,838 | yes |
| 08c-reference-option-values-api-rules.md | 13,498 |  |
| 08d-reference-old-ids.md | 21,339 |  |
| 09-hubspot-workflows.md | 38,936 |  |
| 10-architecture-operations.md | 26,516 |  |
| 11-archive.md | 8,681 |  |
| 11a-archive-old-index-and-reading-conventions.md | 28,116 |  |
| 11b-archive-retired-tables-and-old-open-items.md | 27,549 |  |
| 11c-archive-superseded-row-wording-bcba.md | 21,233 |  |
| 11c-archive-superseded-row-wording-btrbt-and-rules.md | 21,223 |  |
| 11c-archive-superseded-row-wording-case.md | 16,808 |  |
| 11c-archive-superseded-row-wording-labels.md | 8,637 |  |
| 11d-archive-unplaced-lines.md | 12,979 |  |
| _decision-index.json | 254,054 | n/a (data file) |
