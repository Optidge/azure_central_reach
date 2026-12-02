# Independent review: labels, reference tables and HubSpot workflows (guide v3)

Reviewer: independent reviewer, 2026-11-26. I wrote none of these pieces. Read-only; this file is my only write.

Pieces reviewed: 05-labels.md, 05a-case-labels.md, 05b-bcba-labels.md, 05c-btrbt-labels.md, 11c-archive-superseded-row-wording-labels.md, 08a-reference-ids.md, 08b-reference-hubspot-properties.md, 08c-reference-option-values-api-rules.md, 09-hubspot-workflows.md.

Sources checked: old guide `$S/guide.txt` (L382-388, L416-422, L446-447, L477-531, L671-808, L981-1000, L1197-1538, plus L214-226, L321, L360, L371, L423, L449, L2090, L2114 where a piece leaned on them); `$N/final-cards.json` (D1-D10, D19, D22, D28, A14, A16, B3, B11, B12, O4); `org_labels_2026-11-25.json` and `metadata_configuration_2026-11-25.json`; `$S/hs-defs/*.json` (both portals, all four objects, deal pipelines); LABEL-FLOW-PRODUCTION-2026-11-25.md; `$N/worker-D-workbook-draft.md` (label sheets); `_decision-index.json`, `_question-index.json`, 07*.md entries.

## Results

| Check | Result | Count |
|---|---|---|
| A. Nothing lost | FAIL | 1 substantive line, 3 minor qualifiers |
| B. Nothing wrong | FAIL | 2 corrections (09). All script checks against live reads pass. |
| C. Status and latest decision | FAIL (statuses PASS) | 0 status errors in 85 label rows; 2 Latest-decision cells to correct |
| D. Nothing invented | FAIL | 1 wrong pointer |
| E. Form | PASS | 2 notes |
| F. Read test | PASS | 5 of 5 answered in at most two files; 1 partial dead end (same as D-1) |

## Ruling on the label drafter's status choices

All five choices are upheld.

| Rows | Drafter's status | Ruling | Why |
|---|---|---|---|
| Stage-based labels CASE-L-031 to CASE-L-045 | Open (United Care) | CORRECT | Cards D1-D4 are PARTLY, who = United Care. Guide L382 ("Send Active for stored Warm and Inactive for stored Cold") and the workbook (rows CL-06, CL-13, CL-16, CL-22, CL-24) disagree and no dated note settles it. Spec: Open. Latest decision D-2026-11-25-121 to 124 are the newest logged entries (live reads). Q-033 to Q-036 exist in 06b. |
| Home CASE-L-007 | Open (United Care) | CORRECT | Card D28 PARTLY (United Care). Guide L385/L738 (undated) uses `specific_home_location`; workbook CL-26 names "Service Address Home" = `full_home_address` (live read: label "Service Address - Home", textarea, both portals). Two triggers, no dated note. The row rightly also says it is built and sent today (Built = yes, code change only if `full_home_address` is picked). Q-032 exists. |
| Client funding labels CASE-L-019 to CASE-L-029 | Not mapped | CORRECT | A source says not to send: L218 (United Care 11/19, "No payor tags in CentralReach for now"), L386-388 11/24 finding ("not sent"), card D8 ANSWERED. CASE-L-028 keeps the parked L756 question as Q-037: consistent. |
| School / Clinic CASE-L-008, CASE-L-009 | Not mapped (deferred) | CORRECT | Guide L385 and L739 (11/09) defer the HubSpot option ("No HubSpot options added for now"); workbook CL-27/28 says "does not yet exist but we will need for future". Guide and workbook agree it is future, so this is not Open; card D9 ANSWERED ("No change now"). Live read: no School/Clinic option on `specific_home_location` in either portal, labels 1052688 and 1052655 exist. |
| BT/RBT header BT-L-003 (1131825) | Decided, not built | CORRECT | Card D10 ANSWERED ("Yes"; code_change "needed"), logged as D-2026-11-25-065 (current, "Decided (applied from Zeke's 11/25 rulings)"). Spec allows Decided on an ANSWERED card. Built = "code change needed" matches the card. Q-052 is a "Confirm only" item in 06, so the Open question cell is appropriate. Label 1131825 `Behavior Technician/ RBT` under Credentials 1052612 verified. |

## A. Nothing lost

Method: every sentence of the assigned old-guide ranges was normalised and searched verbatim across guide-v3/*.md; every sentence not found verbatim was then traced by hand to its restatement.

Result: everything is carried (restated in a row, quoted in 07, or archived in 11b/11c/11d), except:

1. **L520, second sentence: "Map the plain field unless Sara wants CR to see the next auth early."** Not in 08c API rule 8, not in 07, not archived. It is superseded in substance by L371 ("Exclude upcoming-auth _f fields"), so it belongs in the archive. Correction: add to 11d-archive-unplaced-lines.md a block "Old guide L520, API rule 8 exception" with the verbatim sentence, "Superseded by: 08c API rule 8; old guide L371 (Auth Period row: 'Exclude upcoming-auth _f fields')".
2. Minor, L1522: "do not impose an existing-ID requirement on the initial-create path **without reviewing the intended architecture**". 09 "Limits of the saved definitions", row "Original entry-property workflows", drops the qualifier and makes it absolute ("must not be put on the first-create path"). Correction: "W4 to W6 have no linked-ID branch. Do not put an existing-ID requirement on the first-create path without reviewing the intended design."
3. Minor, L1525: "Do not assume the enabled workflows are limited to the three designated test records". 09 row "Scope" turns this into a fact ("The enabled workflows were not limited to three designated test records"). Correction: "Do not assume the enabled workflows were limited to the three designated test records; their enrollment definitions are object-level property events."
4. Cosmetic, L1277: "Properties are grouped for readability rather than editor display order." Not carried. Correction (optional): add the sentence to 09 "How to read the enrollment columns".

Everything else in the ranges checked out, including: all L382-388/L416-422/L446-447 rules (base and managed labels, removal, Cleanup exclusion, Medicaid FFS state from `location`, nine Carelon options, NM/VA deferral, `credentialed_insurances__ny` not used, Credentialed stores Credentialing); section 7 dated notes (all in 07, including "97155 corrected to 97151", Pessy, 11/09 catalog note, 11/18 constants note); the Oct 22 stage table and stage context list (11b); L739, L754-756 pre-note text (11c); L1205, L1252, L1203 and all agent-context lines (11d); W1-W6 triggers, actions, option tables and webhook definition (09, 08c); the association crosswalk (08a).

## B. Nothing wrong

Script checks, all PASS:
- **CentralReach, 05a/05b/05c**: 147 name/ID/parent/exists/leading-or-trailing-space claims against org_labels_2026-11-25.json: 0 mismatches. Every label ID in prose (05, 05a-c, 11c) resolves to the right name.
- **CentralReach, 08a**: 137 table rows (76 labels, 59 of 59 metadata fields, plus 1156744/1156745 correctly "no"): 0 mismatches on name, parent, exists, contact type, trailing space.
- **HubSpot stages, 08a**: all 32 Case stage IDs and labels match both pipeline reads (icons stripped; order 13 is genuinely unused; "Restaffing- Paused-No BTBT)" is the live label, and 08a says so).
- **08b**: all 227 property rows checked (well over the 60 asked): label (icons stripped), type and portal presence match both portals. The flags my script raised were all correct on inspection (`insurance_id_4`, `sync_to_centralreach`, BT/RBT `personal_email` are correctly "does not exist"; BCBA `date_of_birth` label differs by case between portals, as 08b says).
- **08c**: every option list and every "label stores value" pair matches both portals, including `n1_what_type_of_insurance` ("Medicaid - CO" stores `Medicaid FFS - CO`), `nj_insurance_labels` by portal, `entered_in_workday`, `updated_by_integration`, the gender properties and the state dropdowns.
- **Label-driving properties in 05**: `case_status`, `specific_home_location`, `full_home_address`, `will_services_be_at_the_home_address` (Home, Clinic, Both), `location` (Case calculated and read-only; BCBA/BT five states), `assign_states`, `lba_licensure__ny`, the three insurance label fields, `work_status`, `cr_billing_hold_label`, `hiring_checkpoints`, `bt_rbt_type` (`BT to RBT` hidden), `nj_aetna__status`/`nj_cigna__status` production only, `centralreach_creates_only`/`centralreach_updates_only` absent from production: all match.
- **Workflows**: all 130 flow IDs in LABEL-FLOW-PRODUCTION appear in 09; no 05 or 09 production ID is missing from it (the three extra IDs in 09's production section are the sandbox copies 1925724481, 1925725367 and 1929214033 from old guide L237). Names, on/off, objects and "what it sets" match row by row. All 19 sandbox workflow IDs in 09 trace to repo files (preflight output, E2E fixes, requirements-matrix prompt).
- **Workbook**: all 67 non-blank label-sheet rows (CL-00 to CL-38, BL-01 to BL-18 except blank BL-11, TL-01 to TL-11, BM-15) are cited, each against the right label; all 22 workbook quotes used in 05a-c are verbatim in the workbook draft.
- **Superseded wording**: no superseded text is presented as current in the label rows. "Kept in sync by a live workflow" (L772) is archived and corrected by gap 1; the six-label rule (L383) is archived; "skip for now" (L416/L446) is archived.

Corrections:
1. **09-hubspot-workflows.md, "What the saved trigger lists do not cover", row W3 (BCBA)**: says "the primary email". Source L423: "Examples absent from its saved trigger list include first_name, last_name, workday_id, ucaba_email_address, co_insurance_labels, assign_states and lba_licensure__ny." Correction: replace "the primary email" with "`ucaba_email_address` (no longer read; the integration now reads `email`)".
2. **09-hubspot-workflows.md, "Limits of the saved definitions", rows "Scope" and "Original entry-property workflows"**: see A-2 and A-3 (overstated as facts / qualifier dropped).

Note (no correction): 05-labels.md "Scheduled changes" cites D-2026-11-19-04 for the 1 PM switch "for every Case", while the next bullet says the Restaffing- Service Ready w/Start Date question was never closed (Q-039). Q-039 in 06b explains that the 11/19 note does not name that stage, so the two bullets are consistent; a reader may want the same half-sentence in 05-labels.md.

## C. Status and Latest decision

Statuses: all 85 label rows PASS (counts in 05-labels.md match the tables: Case 12/16/17, BCBA 17/0/8, BT/RBT 13/0/2). No row is Proposed or Open (Zeke), and no source calls any label rule "proposed". Every cited decision ID exists in `_decision-index.json`; none cited is superseded, except D-2026-11-06-01, which is "current (superseded in part)" and is cited only for its surviving part (read `staffing_status` directly), which is fine. Open question cells: every PARTLY/OPEN card (D1-D4 → Q-033 to Q-036, D28 → Q-032, O4 → Q-003) is carried; ANSWERED cards are named in cells as sources only.

Corrections:
1. **05a-case-labels.md, CASE-L-011 (Staffing Status parent), Latest decision**: cites D-2026-11-19-01. D-2026-11-25-125 (current, 2026-11-25, card D5) is newer and lists CASE-L-011 in its Changes; it is the parent-label ruling, as cited for the sibling parent rows CASE-L-010, CASE-L-029, CASE-L-030. Correction: "D-2026-11-25-125, 2026-11-25, requirements review: parent labels and categories need no label flow. The staffing labels beneath it are client labels under Staffing Status 1156741 (D-2026-11-19-01, United Care)."
2. **05b-bcba-labels.md, BCBA-L-024 (Credentials), Latest decision**: "original guide has no row for it; workbook row BL-05 is the only source." The spec allows a decision ID or "original guide". Correction: write "No logged decision; the source is workbook row BL-05 ('does not need to flow')." (or cite a decision if the orchestrator logs one for the BCBA parent categories).

## D. Nothing invented

Decision IDs (54 in 05*), Q IDs (Q-003, Q-032 to Q-039, Q-052), card IDs and cross-file pointers all exist. The added API-rule statements in 08c trace to the old guide: 403 rule (L2114), owners scope no longer needed (L360), "names the property, never the value" (L336, L359), Guardian sync properties read-only (L390), v1/v2 paths (L898 and D-2026-11-25-067), NJ mapping "built and unit-tested, not deployed" (D-2026-11-25-062).

Correction:
1. **05a-case-labels.md, note "Other client labels in CentralReach that no source asks for"**: ends "The full list is in 08a-reference-ids.md." 08a deliberately omits 26 of the 102 labels (coverage 08-09-10, "Not carried on purpose"; three carry people's names). Correction: "08a-reference-ids.md lists the other labels that the workbook names or that sit next to one; 26 more CentralReach labels exist that no source names, and they are not listed."

## E. Form

PASS. Every file is under 50,000 characters (largest 08b, 47,838 bytes); each starts with an entity/topic title, the index line and "Current as of 2026-11-26 (latest decision D-2026-11-26-01)", and real content within the first 10%. Tables are whole. No email address, token, secret, person's record value or agent-only note in the pieces (the archive's verbatim "Agent context" lines are allowed there).

Notes:
1. The label tables use the columns of the approved structure outline (row 05: what adds, what removes, CentralReach ID, exists, what sets the driving property) instead of the pieces 01-04 columns "On create / On update". That matches the outline Zeke approved; no change needed unless the orchestrator wants the two columns added.
2. 08b portal cells for `insurance_id_3` ("sandbox; not confirmed in production ...") and `sandbox_test_field` ("sandbox only (the sandbox test gate ...)") do not use the four legend values. The drafter flagged both. Suggested: `insurance_id_3` → "not readable in production (sensitive)" if the orchestrator accepts that it is sensitive, otherwise keep and add the wording to the 08b legend.

## F. Read test (guide-v3 only)

| # | Question | Path | Answer reached | Dead end |
|---|---|---|---|---|
| 1 | What turns on the CentralReach Home label, and who ruled last? | 05-labels.md → 05a CASE-L-007 | `specific_home_location` = Child's House or More Than One Location (built); Open (United Care) against the workbook's `full_home_address`; D-2026-11-25-148; Q-032 | none (2 files) |
| 2 | Is a BCBA's Aetna label removed when the credential ends? | 05b BCBA-L-017 → 05-labels.md gap 1 | Removed when none of the three options is ticked; but workflow 1901062145 only adds, so staff must untick; D-2026-11-25-062 / D-2026-11-25-156 | none (2 files) |
| 3 | Which `staffing_status` values send a label, and what happens to Pending 97151 Services? | 05a CASE-L-012 to CASE-L-018 | Three values send a label; Pending 97151 Services is remove-only (1156742 still in CentralReach); D-2026-11-24-06 | none (1 file) |
| 4 | What `objectTypeId` does the BT/RBT webhook send in the sandbox? | 09 "Shared webhook definition" | `2-72890325` (production `2-48354559`) | none (1 file) |
| 5 | Which other CentralReach client labels exist that nothing sends? | 05a notes → 08a "Other CentralReach labels" | Diagnosis needed, Inactive Insurance, GHI, Payment Plan and the stage labels | partial: 05a promises "the full list" in 08a, which holds only the named and adjacent labels (D-1) |

## Corrections list (8)

1. A-1: archive old guide L520 second sentence in 11d (superseded by L371).
2. A-2 / B-2: 09 Limits row "Original entry-property workflows": restore "without reviewing the intended design".
3. A-3 / B-2: 09 Limits row "Scope": "Do not assume ... were limited ...".
4. A-4 (optional): 09 "How to read the enrollment columns": add the L1277 grouping sentence.
5. B-1: 09 "What the saved trigger lists do not cover", W3: "the primary email" → `ucaba_email_address`.
6. C-1: 05a CASE-L-011 Latest decision → D-2026-11-25-125 (with D-2026-11-19-01 as second source).
7. C-2: 05b BCBA-L-024 Latest decision → "No logged decision; source workbook row BL-05".
8. D-1: 05a note "The full list is in 08a" → say 08a lists the named and adjacent labels only; 26 unnamed labels are not listed.
