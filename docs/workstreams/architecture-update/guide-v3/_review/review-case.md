# Independent review: Case pieces of guide v3

Reviewer: independent (wrote none of the pieces). Date: 2026-11-26.

Pieces reviewed: 02-case-requirements.md, 02a-case-fields.md, 02b-case-staffing-and-rules.md, 02c-case-fields-not-mapped.md, 11c-archive-superseded-row-wording-case.md.

Sources checked directly: old guide $S/guide.txt L323-344 (client rows), L345-396, L454-476 (Guardian rows), L532-579, L580-622, plus L264, L315, L500, L523, L713, L755, L845 and L1205-1240 where a row leaned on them; final-cards.json cards A1-A23, S5, S9, O2, D11, D12, D13, D23, D24, D28, D30; _decision-index.json and the decision-log entries it points to; _question-index.json; live definitions $S/hs-defs/{production,sandbox}-{case,contact,bcba,btrbt}.json; CentralReach metadata_fields_client_2026-11-25.json, metadata_fields_employee_2026-11-25.json, client_5391079.json (keys only). I used the coverage file only to find where something was put.

## Results

| Check | Result | Count |
|---|---|---|
| A. Nothing lost | PASS | 0 old lines unplaced (all lines of the assigned ranges walked) |
| B. Nothing wrong | FAIL | 4 corrections (108 of 108 rows checked) |
| C. Status and latest decision | FAIL | 1 correction (108 rows; 10 Open/Proposed rows all right) |
| D. Nothing invented | PASS | 0 (all 81 decision IDs, 11 Q IDs, 22 ALL-R IDs and every file pointer exist); 1 note |
| E. Form | PASS | 0 |
| F. Read test | PASS | 5 of 5 questions answered within two files |

## A. Nothing lost: PASS

Walked line by line. Every requirement, rule, exception, value, ID and dated note is in a row, the decision log (verbatim), or an archive.

- L327 (client ExternalSystemId / PrimaryEmail optional): CASE-F-002, CASE-F-007; the spec-file reference is verbatim in D-2026-11-16-01 (07i).
- L338-L341 (client ContactForm, FirstName, LastName, DateOfBirth): CASE-F-001, F-003, F-004, F-005; L341 older wording archived once in 11c-archive-superseded-row-wording-btrbt-and-rules.md ("## L341"); the Case archive's pointer resolves.
- L352-L381, L389-L393: CASE-F-001 to F-073 and CASE-R-001 to R-035 (mapping confirmed row by row); superseded pre-note wording in 11c-archive-superseded-row-wording-case.md; dated notes verbatim in 07*.
- L382-L388 (label rows): 05a-case-labels.md (statuses in the 02 label list match 05a for all 45 CASE-L rows); L383 older wording in the Case archive; "Preserve the state label", School/Clinic IDs, Carelon options, "No payor tags" all present in 05a.
- L461-L467 (Guardian rows): CASE-R-026 to R-029, R-035, ALL-R-010; pre-note wording of L461/L465/L467 in the BCBA archive, L466 in the BT/RBT-and-rules archive (pointers resolve).
- L539-L576: rows above; counts and older answers (74 cases, 122 of them, 274 cases, 445/298 cases, rows 45 and 78, "automatic Grad Permit marker", Danny 11/06 and 11/14 notes, the 10/29 "TO CONFIRM IN PROD TESTING" notes) verbatim in 07j/07k; 429 and 2,617/59/20 counts in the Case archive.
- L584, L586, L588, L593-L603: CASE-R-001 to R-009, F-045 to F-050; association IDs match the old table (production) and the L1213-L1240 sandbox table (all 22 sandbox IDs checked, including 288/221 and 289/220).
- Headings, agent-context lines, table headers and blank lines (L323, L325, L345, L347, L349-351, L394-396, L454, L456, L458-460, L468-476, L532-538, L577-582, L590-592, L604-622): archived or structure only.

## B. Nothing wrong: FAIL (4)

All 108 rows checked (44 in 02a, 45 in 02b, 19 in 02c). Internal names, stored values and portals checked against hs-defs (all 120 backticked names; option values of `phi_gender`, `allergies`, `severity_level_clinical`, `maladaptive_behaviors__parentguardian`, `n1_what_type_of_insurance`, `specific_home_location`, `phi_diagnosis`, `coordinator_export_status`, `enter_in_central_reach`, `initial_auth_tracks`, `location`, `insurance_primary`/`insurance_2`, `lba_licensure__ny`, `contact_category`). All 31 CentralReach metadata ID/name pairs match the 2026-11-25 read (the 8 with a trailing space are flagged in the rows). Core field names match the client read keys.

1. **02a-case-fields.md · CASE-F-007 · On create cell.** Row says "Sent when it is a valid email." That is the 11/16 wording of L327 ("the Case email when it is valid"). The newer rule, L359 (11/21, Zeke, D-2026-11-21-03): "on the Case, the BCBA and the BT/RBT, any other filled phone, email, state or gender that cannot be converted ends the run as error ... and nothing is sent"; ALL-R-037: "It is never sent as a blank or as it is." Correction: On create = "Sent when filled. A filled email that cannot be converted ends the run as error (rule CASE-R-023). CentralReach does not require it."
2. **02c-case-fields-not-mapped.md · CASE-F-068 · HubSpot cell (portals).** Row says "in the sandbox; not confirmed in production (the production read leaves out sensitive properties)". Card A3 portals: "not readable in production (sensitive property)"; spec portal value: "not readable in production (sensitive)". Correction: "Case · `insurance_id_3` (label "Insurance ID 3") · text; not readable in production (sensitive); exists in the sandbox".
3. **02c-case-fields-not-mapped.md · CASE-F-069 · HubSpot cell (portals).** Same issue. Card A4 portals: "not readable in production (sensitive property)"; facts: not among the 1,296 sandbox Case properties. Correction: "Case · `insurance_id_4` · not readable in production (sensitive); not in the sandbox (1,296 Case properties read)".
4. **02b-case-staffing-and-rules.md · CASE-R-034 · HubSpot cell (portals missing).** Card A6 gives `coordinator_export_status` "sandbox only, to be deployed to production" and `hubspot_owner_id` and `contact_category` "production and sandbox". Correction: "Case · `hubspot_owner_id` (label "Case owner"); production and sandbox · Case · `coordinator_export_status` · `ready`; sandbox only, to be deployed to production · Contact · `contact_category` · `Team Member`; production and sandbox · Team Member object `2-72890324` in the sandbox (production ID not read)".

No superseded wording is presented as current anywhere else. The archive blocks match the old text word for word where I spot-checked them (L358, L360, L362, L363, L365, L367, L369, L371, L372, L391, L547, L555, L558, L593, L596, L597, L602).

## C. Status and latest decision: FAIL (1)

Statuses are right for all 108 rows. Open (United Care): F-028 (A15 OPEN), F-039 (A7 OPEN). Open (Zeke): F-054 (A13), R-014 (A10). Proposed: F-036 (A5), F-063 (A2/A21), F-068 (A3/A22), F-069 (A4/A23), R-031 (A1), R-034 (A6), each matching a "Proposed, for Zeke to confirm" note. Not mapped rows all rest on a "do not send / not used / never sync / not read" source. Q IDs match _question-index.json card by card. ANSWERED cards A8, A9, A11, A12, A17, A20, D11, D12, D13, D23, D24, S5 and S9 are reflected as Decided or Not mapped.

1. **02c-case-fields-not-mapped.md · CASE-F-060 · Latest decision.** Row cites "original guide". Its only old-guide basis is L369's pre-note text "Exclude older totals total_hours_bt_12_work_schedule and total_hours_btrbt_12" (also L555 "ignore them"), which the 11/21 note replaced ("This replaces the note above"). After that came 11/23 Zeke: "use a HubSpot total when there is one" (D-2026-11-23-21) and the 11/23 finding "the only usable total, total_hours_btrbt_12, is a formula of the same two hours" (D-2026-11-23-22). Correction: Latest decision = "`D-2026-11-23-22` · 2026-11-23 · Optidge integration team (read-only check) · The only usable HubSpot total is `total_hours_btrbt_12`, so no other total is read (rule: `D-2026-11-23-21`)."

Not FAILs, noted for the linking pass:
- CASE-R-009 cites D-2026-11-23-32, a decision about the Outgoing SUB BCBA ID. The row's own rule (use each portal's IDs, read 2026-10-21; labels renamed 10/30) would stand better on "original guide" plus D-2026-10-30-01.
- CASE-F-047 and CASE-F-048 cite the decision that set the rule and list the newer review entries (D-2026-11-25-131, -132, -143) in brackets. That is acceptable.

## D. Nothing invented: PASS

- All 81 distinct decision IDs cited in the five files exist in _decision-index.json. None is superseded. The three "proposed" ones (D-2026-11-24-22, -24, -28, -36) are cited only on Proposed rows, or as the history of a Decided half.
- All Q IDs (Q-006, -007, -008, -030, -031, -046 to -051) exist in 06/06a/06b. All 22 ALL-R IDs exist in 01. CASE-L-001 to -045 match 05a. File pointers (05-labels, 05a, 06*, 07*, 08a-08c, 09, 11c siblings) exist.
- Statements I traced past the old guide all have sources:
  - "No pipeline condition" (L315 via the worker-A extraction)
  - Anthem BCBS/UHC added 11/09 (L755, L845)
  - Intake Complete (L713)
  - Team Member object 2-72890324 (D-2026-11-25-069)
  - `care_coordinator_not_ready` (card A1)
  - "triggers on the coordinator properties, not the owner" (L264)
  - External System ID returned only when held (D-2026-11-24-08)
  - "_f twins staff fill before a new auth" (08c rule 8, from the old API rules)
- Note: 02a "Notes on the Case core fields" item 3 says the client date of birth is "sent as that date at midnight UTC (code read of 2026-11-25)". The only trace is the worker-A row extraction (buildClientPayload.mjs) and old-guide L523's general date rule. No logged live read backs it. Suggest citing "old guide API rule L523 / 08c rule 9; worker-A extraction" instead of "code read of 2026-11-25".

## E. Form: PASS

- Sizes: 02 9,736; 02a 34,621; 02b 38,431; 02c 13,485; 11c 16,808 characters. All are under 50,000.
- Every file starts with a title naming the entity, then the index pointer and the "Current as of 2026-11-26 (latest decision D-2026-11-26-01)" line, then a summary.
- Real content starts at 5.9-8.8 % of each file.
- All five requirement table headers match the spec columns exactly. All 108 rows have 10 cells. No requirement is split across rows. IDs run CASE-F-001 to -073 and CASE-R-001 to -035 with no gaps or duplicates.
- No agent-only notes. The "Agent context" text appears only as verbatim archive quotes.
- No email address, test-record value, record ID of a person, or secret.

## F. Read test: PASS

1. "What is sent for the Care Coordinator and who decided it last?" Path: 02 (parts table) to 02a CASE-F-019. Answer: three lines (first, last, email), only when `coordinator_export_status` is `ready`; D-2026-11-25-010, Zeke, 2026-11-25. The other statuses are reached from the row (CASE-R-030/031 in 02b). 2 files.
2. "Does a blank Guardian phone on an update clear CentralReach?" Path: 02 to 02a CASE-F-010. Answer: no; the held value is sent back (CASE-R-021, D-2026-11-23-12). 2 files.
3. "Who goes into Supervising BCBA when the supervising BCBA is on leave?" Path: 02 to 02b CASE-F-047 / R-005. Answer: SUB BCBA (role order); On Leave BCBA never sent; D-2026-11-24-26 and D-2026-11-24-45, Zeke. 2 files.
4. "Is insurance_id_3 sent?" Path: 02 to 02c CASE-F-068. Answer: Proposed not to map, as built; D-2026-11-24-36; Q-049. 2 files.
5. "Can the hourly poller create a Case?" Path: 02 to 02b CASE-R-013 / R-014. Answer: the create must come from the webhook (D-2026-11-25-039); whether the poller's create branch stays is Open (Zeke), Q-006 (D-2026-11-25-071). 2 files.

No dead ends.

## Corrections list (5)

1. 02a CASE-F-007, On create: replace with "Sent when filled. A filled email that cannot be converted ends the run as error (rule CASE-R-023). CentralReach does not require it."
2. 02c CASE-F-068, HubSpot cell: use the portal value "not readable in production (sensitive); exists in the sandbox".
3. 02c CASE-F-069, HubSpot cell: use "not readable in production (sensitive); not in the sandbox (1,296 Case properties read)".
4. 02b CASE-R-034, HubSpot cell: add portals (`hubspot_owner_id`, `contact_category`: production and sandbox; `coordinator_export_status`: sandbox only, to be deployed to production; Team Member object production ID not read).
5. 02c CASE-F-060, Latest decision: replace "original guide" with `D-2026-11-23-22` · 2026-11-23 · Optidge integration team (read-only check) · the only usable HubSpot total is `total_hours_btrbt_12`, so no other total is read (rule `D-2026-11-23-21`).

Optional (not FAILs): 02a core note 3 source wording; CASE-R-009 latest-decision citation.
