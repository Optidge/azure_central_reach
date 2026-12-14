# Guide update preview 3, 2026-11-25 (night): testing-chat rulings, tonight's answers, live-read facts

**PREVIEW ONLY. Nothing has been written to the Google Doc.** The write happens only on Zeke's word.

Doc: "United Care ABA - CentralReach-HubSpot Integration Guide for Zeke - V 2.0", file ID `1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk`.

Authority: Zeke, 2026-11-25 (night): "have a background worker update the Google Drive doc with any confirmed, most recent information that needs to be on the Google Drive doc", and his answer on the same night that testing-chat context is written into the Drive guide "with a preview first" (card S4). Insert-only, Docs connector only, as in the two earlier updates of 11/25.

## 1. Summary

1. 31 text inserts and 2 tables are proposed: 29 items in the main tab (`t.0`), 3 in the Agent Context Index tab, 1 in the Change detection Architecture tab. No delete, no rewrite.
2. One new dated block, **[G25] "11/25 — Live read findings and reference IDs"**, at the top of the main tab, with its Agent Context Index entry. Every other insert is a dated note at the end of an existing paragraph or cell.
3. Test rules from the testing chat ([G20]): employees are created record first; contact fields are filled on the workflow-made Contact; no Workday ID at create; the Case is created by the webhook; results are PASS or FAIL only; one matrix plus a separate run ledger; testing paused until the matrix is approved.
4. Gate and workflows ([G17]): the two gate checkboxes stay on a condition; three sandbox workflow findings to correct before production (rolling "created today" filter, missing webhook triggers, object type constants in custom code); which Case properties are sandbox only.
5. NJ insurance labels (3 places): production stores Aetna / Cigna, the sandbox stores Aetna-NJ / Cigna-NJ; all four resolve to the Aetna and Cigna labels (built, not deployed); the NJ status properties are not read.
6. Answers taken from the deployed mapping (12 notes, each says whether code changes): name formats, date formats, allergy "no" / "-", insurance Other, base labels, Admin label, Assign NY / In Process, and the BT/RBT header label 1131825 (the only one that needs a code change). Plus the Work address target field.
7. Reference: one table of 94 CentralReach label and field IDs with exact names (92 exist, 2 retired labels are gone), plus an optional second table of 29 more IDs that exist but are not sent.
8. Process rules (index tab and [G00]): newest note wins; this guide wins over the deployed code; a question may be answered from the deployed mapping; a live read is a citation and its note says whether code changes.
9. Left out: 43 cards that are still open or partly open (listed in section 5), test results and record IDs (they belong in the run ledger), and anything that would delete or rewrite existing text (12 stale lines are listed in section 6, each with the dated note that sits beside it).
10. Three points need Zeke's eye before the write (section 8): the BT/RBT header label, the "guide wins" note beside the "repository files win" sentence, and whether the ID tables go in as real tables.

## Revision read

- Live read 2026-11-25 (night), Docs connector `read_doc`: revision `AHj4eMQJvYdt958BwUUXnMnUDj6Iez5BhvA9Vemwt9Vb43WfKWjXNI7yJaVx3t6EHhb03ztLgtckWobKG8twjBoaNFceIBm7EBALQx8F7F4`, Drive modified 2026-11-26T02:40:40.211Z. Tabs: Agent Context Index 15,708; `t.0` 195,735; Change Log 27,794; Change detection Architecture 13,454 (end indexes).
- **The doc changed after the second update** (its "after" revision ended at 19:53:50Z; `t.0` was 195,614). The difference is +121 characters in `t.0`, two lines that are not in the scratchpad `guide.txt` pull: "11/25 - Can review and update where needed" above the link to Sara's workbook, and a new paragraph "Central reach api documentation link" with the public CentralReach API page address. Both read as Zeke's own edits. Nothing else differs, and every anchor below was found exactly once in the live revision.
- Line numbers ("L186") are lines of the scratchpad `guide.txt` pull (2148 lines). "Index" is the position in the live revision above; the anchor words are the authority. The writer must re-read and recompute before writing.

## Counts

31 text inserts in 30 `insertText` requests (I-G00 and I-G25 are one request), 23040 UTF-16 units of text; plus Table A (95 rows with its header, 5 columns) and the optional Table B (30 rows with its header). By tab: `t.0` 27 text inserts and the 2 tables; `t.yt4axx5fffdf` 3; `t.yjiornmys9tz` 1. One new code, [G25], with one index line. No delete or replace request. Style requests are needed only for the new block (one HEADING_2, one Agent context line, seven bullets) and for the tables.

## 2. Every insert, in document order

A leading space or line break is part of the text. A line break starts a new paragraph; in a bulleted list the new paragraph takes the bullet of the paragraph it splits. "Guide line" is the `guide.txt` line of the anchor.

### Tab: CentralReach to HubSpot Integration (`t.0`)

**1. I-G00** · index 1824 · Newest note wins; this guide wins over the deployed code; two new markers  
Under: [G00] Agent context paragraph at the top of the tab (italic). Same paragraph, at its end.  
Guide line: L186. Follows: "…the repository files win until this document is updated."  
Agent Context code: [G00] (existing)  
Evidence: Card S2 (settled: "You confirmed both"). Markers: this preview's brief ("11/25 — Finding (live read)") and Zeke's answer that a question may be answered from the deployed mapping.

```text
 11/25 — Decided (Zeke approved the recommendation): where two notes in this document disagree, the newer one wins, and the Change Log is read newest first. Where this document and the deployed code disagree, this document wins and the code goes on a fix list. Two markers are added from 11/25: "Finding (live read)" marks what a read-only read of HubSpot or CentralReach found on 11/25, and "Decided (applied from Zeke's 11/25 rulings)" marks an answer taken from the deployed mapping, under his rule that a question may be answered that way where this document already makes the field required.
```

**2. I-G25** · index 1824 · New dated block [G25]: where the reads are, Sara's workbook, internal names, portal differences, stage IDs, CentralReach list facts, lead-in to the ID table  
Under: New block between [G00] and "11/20 — Sandbox test record requirements". Same request as I-G00, straight after its text: line 1 becomes a HEADING_2, line 2 the italic grey "Agent context" line, lines 3 to 9 bullets.  
Guide line: after L186, before L188. Follows: "(the I-G00 text)"  
Agent Context code: [G25] (new)  
Evidence: Pointers: brief item D; Drive metadata read of both files on 2026-11-25 (titles confirmed; the artifacts doc was not opened beyond its first lines). Internal names: cards D13, D21, D22, D24, D26, D29 (ANSWERED) and the "facts" of D30, C2. Portal differences: S6, D19, D29, and the "facts" of A1, A6, A10. Stage IDs: "facts" of D1, D2, D3, D4. CentralReach list facts: card O4 "facts" (recheck-3.json), A14, A16, D8, D21.

```text

11/25 — Live read findings and reference IDs
Agent context [G25] · Use for what the read-only reads of HubSpot and CentralReach on 11/25 found: where the saved reads are, the exact CentralReach names and IDs of labels and fields, the HubSpot internal names behind the labels in Sara's workbook, and what differs between production and the sandbox. This block is reference; the rules stay in the dated notes and in the entity tables.
Where the saved reads are: the Google Doc "CentralReach Integration Live Read Artifacts" (file ID 1fbM1ijl4yjBAxFsbxJa49CyBsFKvo0g3nmVl3ld-PE0) lists each read-only script and its saved output, among them all 102 CentralReach labels and the metadata field definitions. The reads were made on 11/25; nothing was written.
Sara's workbook ("United Care ABA - Client Metadata Flow - HubSpot to Central Reach", linked at the top of this tab): its "HubSpot field name" column holds the label staff see in HubSpot, not the internal name. The labels below were resolved to internal names from the property definitions in production and in the sandbox. The workbook gives CentralReach names only, no IDs.
Internal names behind Sara's labels (11/25 — Finding (live read); the same in both portals): "Finalized Client Schedule - Post Assessment" is the Case property finalized_client_service_hours_post_assessment, and "Total Finalized Hrs of Child Avail Post Assessment" is client_service_hours_total. "Hours/Units - Approved CPT Codes - Ongoing" is hoursunits__approved_cpt_codes__ongoing, a multi-line text field the integration does not read (see the Approved Auth Hours row). "Medicaid ID + State Referring Provider #" is referring_provider_medicaid_id. "Hourly or Salary?" is the BCBA property work_status; its options are Salaried and Hourly, and there is no option named Salary. The five BCBA status fields are enrollment_status__ny_aetna ("NY Aetna - Status"), ny_cigna__status, ny_carelon__status, co_medicaid__status and ny_medicaid__status; the integration reads the label fields, not these. "Case Count" is the BT/RBT property active_cases_count ("# of Active Cases"). No Contact or BT/RBT property is labelled "Personal Email Address" or "Personal Email"; the only personal email the integration reads is the BCBA's own personal_email.
What differs between the portals (11/25 — Finding (live read)): BCBA nj_insurance_labels shows the options Aetna-NJ and Cigna-NJ in both portals, but production stores Aetna and Cigna and the sandbox stores Aetna-NJ and Cigna-NJ (see the credential label rows). nj_aetna__status and nj_cigna__status exist in production only. On the Case, coordinator_export_status, care_coordinator_first_name, care_coordinator_last_name and the two gate checkboxes exist in the sandbox only (see [G17]). ny_insurance_labels and co_insurance_labels have the same options and stored values in both portals. Object type IDs differ by portal and are in [SCURRENT].
Client Pipeline stage IDs (11/25 — Finding (live read)): the 16 stages checked have the same ID in production and in the sandbox: Initial Assessment 1213681739, Pending IA Auth 1348616086, IA - in Process 1216864594, Pending Ongoing Auth 1348616087, IA Complete 1263094171, Service Ready 1136629068, Restaffing- Paused-No BT 1341412154, Ongoing 1310034488, First Three Days 1278121498, Ongoing-2nd BT Needed 1341412767, Restaffing-BCBA Needed 1350979584, Reassessment 1348616088, Paused 1344955718, Discharged 1315313037, Disqualified 1136629070 and Closed Lost closedlost.
CentralReach lists (11/25 — Finding (live read)): the labels are one organization list of 102 labels; CentralReach does not split it into client labels and employee labels. There are 59 metadata fields: 37 client, 20 employee, 1 generic and 1 untyped. Every metadata field in the table below is a one-line text input except Service Location Address (137697), which is multi-line; none is a dropdown, so CentralReach enforces no option list and no date format on them. Several names differ from how this guide writes them or end with a space, so a check compares IDs, or trims the names. No client state label exists for New Mexico or Virginia, and no client funding label for Aetna or Cigna in New Jersey, Aetna in Colorado, or Other. Not confirmed by a read: the employee phone and address field names (the employee read returns none) and the contact form names (no read returns them).
CentralReach label and field IDs (live read 2026-11-25): 94 IDs. 92 exist in CentralReach under the exact names in the table below; 2 no longer exist (1156744 and 1156745).
```

**3. I-TABLE-A** · directly after the last line of I-G25 · CentralReach label and field IDs (live read 2026-11-25)  
Under: the new [G25] block, after its last bullet and before the heading "11/20 — Sandbox test record requirements (Zeke)".  
Agent Context code: [G25] (new)  
Evidence: recheck-3.json, card O4, "facts" (94 lines: 93 IDs named by the three drafts plus 1131825 from Sara's workbook), read against the saved CentralReach reads of 2026-11-25 (102 labels, 59 metadata fields) and passed by the independent reviewer. The full table is in section 3.

**4. I-TABLE-B (optional)** · directly after Table A · Other CentralReach labels and fields that exist and are not sent  
Under: the new [G25] block, after Table A, with one lead-in line: "Other CentralReach labels and fields read on 11/25 that exist and are not sent. Existence only: whether any of them is sent is open with United Care."  
Agent Context code: [G25] (new)  
Evidence: "facts" and "centralreach" entries of cards D1, D2, D3, D4, D18 (PARTLY; existence only) and D5, D8, D9, D10, D22 (ANSWERED). It can be dropped without touching any other insert. The full table is in section 3.

**5. I-E2E2** · index 7601 · Test rules from the testing chat: record first, Contact route, no Workday ID at create, Case by webhook, PASS / FAIL and the two documents, property history limit, testing paused  
Under: [G20] "11/20 — Sandbox test record requirements (Zeke)", seven new bullets after the last bullet.  
Guide line: L204. Follows: "…one final round of testing with test records in production as well.""  
Agent Context code: [G20] (existing)  
Evidence: NEW-CHAT-PROMPT-REQUIREMENTS-MATRIX-2026-11-25.md, "Rulings by Zeke" and "Facts found" (his words quoted there); E2E-RUN-SHEET-2026-11-25.md:224 ("The Poller is there for a backup check."); build-chat-4-record-first-and-nj-labels-2026-11-25.md (sandbox GET of both employee objects); cards B1, B2 (BCBA date of birth and gender are its own fields), S1 (deliverable shape); sandbox-rounds/e2e-run-round2-enter-nyw-output-2026-11-25.md (property history shows AUTOMATION_PLATFORM and an enrolment ID).

```text

11/25 (night) — Zeke: BCBA and BT/RBT test records are created record first. "Production: the BCBA is created first, and then there's a workflow that creates an associated contact record that is populated by a workflow. We actually don't need to create the contacts first. We need to create the BCBA, populate its email. Same for the BT/RBT." The email goes in email on both objects. A Case is still created Guardian Contact first. For the BCBA and the BT/RBT this replaces "plus the Contacts whose associations are needed" in the note above: their Contacts are made by the workflow.
11/25 — Finding (live read): on the BCBA and the BT/RBT, email is the only one of the contact fields that can be written on the record. These are read-only property syncs from the associated Contact: on the BCBA address, apartment__home, city_home, state_home, postal_code_home and employee_phone; on the BT/RBT street_home, location_city, state_home, postal_code_home, employee_phone, date_of_birth and gender. The BCBA's date_of_birth and gender_new are its own editable fields. So the test script creates the record with its email, the sandbox workflow creates the Contact (for the BT/RBT, sandbox workflow 1925735491), the script fills the synced fields on that Contact, and a field passes only when its value is read back on the BCBA or BT/RBT record itself. Where a line above sets one of these synced fields on the record, it is set on the Contact instead.
11/25 (night) — Zeke (recorded in the team's wording): no Workday ID at create. Every BCBA and BT/RBT test record is created with workday_id blank. Expected result of the create: the employee is in CentralReach with the HubSpot record ID as its External System ID, and the HubSpot record shows last_sync_status = waiting with the reason "Waiting for the Workday ID". Entering the Workday ID is tested as an update. This narrows the Workday ID line above: a 7-digit test value is entered only after the create.
11/25 (night) — Zeke: "The case needs to be created by the webhook, not the Poller." "The Poller is there for a backup check." In the end-to-end test, a Case that the poller creates instead of the webhook is a FAIL. For the Case this replaces the team's reading of "Two sets" above (one set created through the poller); the set plan is rebuilt with the new requirements and test matrix. Still open: whether the poller's own create path stays in the production code (see the 11/25 note in the Change detection Architecture tab).
11/25 (night) — Zeke: results are PASS or FAIL only ("No appears. It's a pass or failed."), each backed by a check in the sandbox portal, in Azure and in CentralReach. "Make this clean. Separate the test matrix from the ledger runs." Decided (Zeke approved the recommendation): one combined requirements and test matrix with a table per entity, built from this guide, and a separate run ledger that holds results only and shows each object, each state run and every required field. The earlier matrix and required-fields files are kept and marked superseded.
11/25 — Finding (live read): HubSpot property history does not name the workflow that wrote a value; it shows the source as automation, with an enrolment ID. A test can prove that a workflow wrote a value, not which workflow. Where a workflow writes through the same private app as the test script, the history cannot tell the two apart.
11/25 (night) — Zeke (recorded in the team's wording): sandbox end-to-end testing is paused until the requirements and test matrix is rebuilt from this guide and he approves it. A fresh test round follows once the open items are confirmed; the 11/25 test sets that were never entered are abandoned.
```

**6. I-RET** · index 8545 · Two retired staffing labels are gone from CentralReach  
Under: [G19] "11/19 — Updates from United Care", paragraph "Labels Zeke is removing, per Sara".  
Guide line: L214. Follows: "…Do not create them, do not send them, and do not require them."  
Agent Context code: [G19] (existing)  
Evidence: Card O4 "facts" (recheck-3.json): 1156744 and 1156745 NOT FOUND in the 102 labels read 2026-11-25; 1156742 found; the 11/18 saved read still held both.

```text
 11/25 — Finding (live read): Pending 97153 Services (1156744) and Starting 97153 Services (1156745) are no longer in CentralReach; they were removed between the 11/18 and the 11/25 label reads. Pending 97151 Services (1156742) is still in CentralReach. The rule does not change: none of the three is sent.
```

**7. I-PROPS** · index 27803 · Which Case properties are sandbox only; how such a property is recorded  
Under: [G17] "11/17 — Updates from Danny and Zeke", bullet "11/23 — Zeke: new production properties".  
Guide line: L264. Follows: "…trigger on those properties, not on the record owner."  
Agent Context code: [G17] (existing)  
Evidence: "facts" of cards A1, A6, A10 (HubSpot production and sandbox Case definitions); Zeke's answer of 11/25 ("sandbox only, to be deployed to production").

```text
 11/25 — Finding (live read): on the Case, coordinator_export_status, care_coordinator_first_name, care_coordinator_last_name, centralreach_creates_only and centralreach_updates_only exist in the sandbox only; care_coordinator_email exists in both portals. 11/25 — Zeke: a property that exists in the sandbox and not in production is recorded as "sandbox only, to be deployed to production", and it is deployed from the sandbox as the notes above say. No code change.
```

**8. I-GATE** · index 32039 · Gate checkboxes stay on a condition; three sandbox workflow findings (rolling create-date filter, webhook triggers, object type constants)  
Under: [G17], end of the 11/25 gate bullet; the findings start a new bullet in the same list.  
Guide line: L269. Follows: "…is confirmed after the sandbox end-to-end test, for the final production deploy."  
Agent Context code: [G17] (existing)  
Evidence: Card S8 (settled); NEW-CHAT-PROMPT "Rulings by Zeke" (gate) and "Facts found"; E2E-ROUND-1-SANDBOX-FIXES-2026-11-25.md (live sandbox GETs: the "TODAY" filter, zone US/Eastern; the object type constants); BUILD-PACKAGE-DRAFT-2026-11-23.md:347 (portal named in the code).

```text
 11/25 (night) — Zeke: the two gate checkboxes and the workflows that tick them stay as deployed, on a condition: they stay while they are the quickest path and do not block webhook creates ("if these ... continue to block the integration, then we're going to remove them"). The test script does not judge who ticked a box. Evidence on 11/25: three employee creates by webhook passed with the creates box ticked.
11/25 — Finding (live read of the sandbox workflows): three things to correct before the production deploy. (1) The three creates workflows (Case 1936103707, BCBA 1936137336, BT/RBT 1936103012) enrol only a record whose create date is today, US Eastern time: a rolling filter, not a fixed cutover date. A record created one day and entered the next is not enrolled. The rule above stands ("created on or after the cutover date"); the workflows do not match it yet. (2) The Case webhook workflow (1931927833) had no trigger on enter_in_central_reach or on centralreach_creates_only, so the first 11/25 test Case was created by the poller, not by the webhook. A webhook sent on Entered alone arrives before the creates workflow ticks the box and is skipped at the gate, so the fix is a trigger on Entered and one on centralreach_creates_only. Adding them is Zeke's step in HubSpot; status 11/25: not confirmed done, and the same check is owed on the BCBA webhook workflow (1929929369). (3) The custom-code workflows name an object type and a portal in their code: the Case coordinator export (1933886108) must use the Case object 0-3; the BCBA coordinator export (1932723082) and the payor label workflow (1925724481) must use the BCBA object of their portal (sandbox 2-72890322, production 2-48354212); and the code names sandbox portal 52311591. These values change when the workflows are deployed to production. Status 11/25: the Case coordinator export and the payor label workflow were corrected by Zeke and passed; the BCBA coordinator export was still to be corrected.
```

**9. I-LBL** · index 40270 · Base labels by record type; labels not in CentralReach are Zeke's call per label  
Under: "Entity requirements", the italic paragraph under the [GER] Agent context line, at its end.  
Guide line: L321. Follows: "…The base labels All Clients, All Employees and Clinical are always sent. Already in place."  
Agent Context code: [GER] (existing)  
Evidence: Card A14 (ANSWERED; live label read: Clinical 1052643 sits under Departments); card S3 (settled).

```text
 11/25 — Decided (applied from Zeke's 11/25 rulings): the base labels by record type: a client gets All Clients (1052619); a BCBA or a BT/RBT gets All Employees (1052618) and Clinical (1052643). Clinical is not sent on a client. This is what the integration already sends; no code change. 11/25 — Decided (Zeke approved the recommendation): a label that this guide or Sara's workbook names and that is not in CentralReach is listed for Zeke with a drafted clarifying message. He decides label by label whether it is created in CentralReach or the question goes to United Care. After a label is created, the label list is fetched again with the read-only script and the new ID is added to this guide. No label is created in CentralReach without his word. Exact CentralReach names and IDs: see [G25].
```

**10. I-DOB** · index 46145 · Blank date of birth: placeholder is acceptable on create  
Under: "CentralReach required create fields" table, row "Employee · DateOfBirth" (status cell).  
Guide line: L337. Follows: "…nothing is sent and nothing changes in CentralReach."  
Agent Context code: [GER-REQ] (existing)  
Evidence: Card S7 (settled; Zeke: "acceptable on create").

```text
 11/25 — Zeke: a blank date of birth sent as the placeholder is "acceptable on create". The create goes ahead with January 1, 2000 and is not a test failure; the real date replaces the placeholder on a later update, once HubSpot holds it. How United Care fills the date stays open with them. No code change.
```

**11. I-IARE** · index 51927 · Name format for the IA and Reassessment BCBA fields  
Under: "Case / CentralReach Client requirements" table, row "IA and Reassessment BCBA".  
Guide line: L361. Follows: "…Resolve assigned staff from Case → BCBA associations."  
Agent Context code: [GER-CASE] (existing)  
Evidence: Card A11 (ANSWERED): deployed mapping, CentralReach metadata read (131314, 144602) and the read of the 11/25 test client.

```text
 11/25 — Decided (applied from Zeke's 11/25 rulings): each name is sent as "First Last" with no suffix. Several BCBAs in one field are joined with a comma and a space, in record-ID order. The CentralReach fields are *** Intial Assessment BCBA*** (131314; CentralReach's spelling) and *** Reassessment BCBA*** (144602). Read back on the 11/25 test client. No code change.
```

**12. I-BTN** · index 54156 · Name format for the BT #1 / BT #2 name fields  
Under: Same table, row "Primary BT names".  
Guide line: L364. Follows: "…This replaces the removal-date note above."  
Agent Context code: [GER-CASE] (existing)  
Evidence: Card A11 (ANSWERED): deployed mapping, CentralReach metadata read (131313, 138092) and the read of the 11/25 test client.

```text
 11/25 — Decided (applied from Zeke's 11/25 rulings): each name is sent as "First Last" with no suffix. A Primary BT and an Outgoing BT in the same field are joined with a comma and a space, in record-ID order, and one BT who holds both labels is named once. The CentralReach fields are BT #1 name (131313) and BT #2 Name (138092). Read back on the 11/25 test client. No code change.
```

**13. I-ALG** · index 60212 · Allergy explanation "no" or "-"  
Under: Same table, row "Known Allergies".  
Guide line: L373. Follows: "…any clean-up is decided in the phase two review."  
Agent Context code: [GER-CASE] (existing)  
Evidence: Card A12 (ANSWERED): deployed mapping; CentralReach field 126214 read.

```text
 11/25 — Decided (applied from Zeke's 11/25 rulings): with Confirmed, an explanation of "no", or of dashes only ("-"), counts like "NA", "N/A" and "none", so "Yes" is sent. The CentralReach field is Known Allergies (126214). No code change.
```

**14. I-INS1** · index 61167 · Primary insurance Other with a blank summary  
Under: Same table, row "Primary Insurance and ID".  
Guide line: L377. Follows: "…insurance_id_1 is sensitive."  
Agent Context code: [GER-CASE] (existing)  
Evidence: Card A8 (ANSWERED): deployed mapping; CentralReach field 126210 read.

```text
 11/25 — Decided (applied from Zeke's 11/25 rulings): when insurance_primary is Other and insurance_1__other__summary is blank, the word "Other" is sent to Current Primary Insurance (126210). No code change.
```

**15. I-INS2** · index 61405 · Secondary insurance Other with a blank summary  
Under: Same table, row "Secondary Insurance and ID".  
Guide line: L378. Follows: "…insurance_id_2 is sensitive."  
Agent Context code: [GER-CASE] (existing)  
Evidence: Card A8 (ANSWERED): deployed mapping; CentralReach field 144600 read.

```text
 11/25 — Decided (applied from Zeke's 11/25 rulings): when insurance_2 is Other and insurance_2__other__summary is blank, the word "Other" is sent to Secondary Insurance (144600). No code change.
```

**16. I-ASD** · index 62324 · Date form for the two ASD diagnosis dates  
Under: Same table, row "Diagnosis and ASD dates".  
Guide line: L380. Follows: "…general and Medicaid FFS NY targets."  
Agent Context code: [GER-CASE] (existing)  
Evidence: Card A9 (ANSWERED): deployed mapping; CentralReach fields 131195, 138701 read; read of the 11/25 test client.

```text
 11/25 — Decided (applied from Zeke's 11/25 rulings): both ASD diagnosis dates are sent as MM/DD/YYYY text, the same form as the Auth Period: Date of Most Recent ASD Diagnosis (131195) and Date of Most Recent ASD Diagnosis Medicaid FFS NY (138701). Both CentralReach fields are free text. Read back on the 11/25 test client. No code change.
```

**17. I-PHDOB** · index 62935 · Date form for the Policy Holder DOB  
Under: Same table, row "Policyholder and Referral Source".  
Guide line: L381. Follows: "…referral_other is deployed from the sandbox to production."  
Agent Context code: [GER-CASE] (existing)  
Evidence: Card A9 (ANSWERED): deployed mapping; CentralReach field 137667 read; read of the 11/25 test client.

```text
 11/25 — Decided (applied from Zeke's 11/25 rulings): the Policy Holder DOB (137667) is sent as MM/DD/YYYY text. Read back on the 11/25 test client. No code change.
```

**18. I-ADMIN** · index 78263 · Admin label 1052549 is unmapped and kept  
Under: "BCBA / CentralReach Employee requirements" table, row "Labels · State and BCBA header".  
Guide line: L416. Follows: "…gets no state label (logged as a warning)."  
Agent Context code: [GER-BCBA] (existing)  
Evidence: Card B3 (ANSWERED): CentralReach label read (Admin 1052549 under All Employees 1052618; BCBA 1130668).

```text
 11/25 — Finding (live read): CentralReach label 1052549 is Admin, a label under All Employees (1052618). No row of this guide or of Sara's workbook maps it. 11/25 — Decided (applied from Zeke's 11/25 rulings): under the 11/24 removal rule it is an unmapped label, so the integration does not send it and does not remove it. The BCBA header label is BCBA (1130668). No code change.
```

**19. I-LIC** · index 78525 · Assign NY and In Process send no label  
Under: Same table, row "Labels · Assignment and licensure".  
Guide line: L417. Follows: "…Will Apply stores No."  
Agent Context code: [GER-BCBA] (existing)  
Evidence: Cards B11 and B12 (ANSWERED): deployed mapping; CentralReach label read (four labels under BCBA 1130668); HubSpot option lists in both portals.

```text
 11/25 — Decided (applied from Zeke's 11/25 rulings): Assign NY sends no label; CentralReach has no label for it, and BCBA LBA NY (1052629) comes only from lba_licensure__ny = Yes. In Process sends no licence label, and a BCBA LBA NY or GRAD Student- LBA NY label the BCBA holds is removed when the value moves to In Process, No or blank. IDs: BCBA Colorado 1124246, BCBA LBA NJ 1124245. No code change.
```

**20. I-NJ-A** · index 79938 · NJ insurance labels: stored values differ by portal; all four resolve  
Under: Same table, row "Labels · Credentialed insurers".  
Guide line: L419. Follows: "…This answers the open mapping questions above."  
Agent Context code: [GER-BCBA] (existing)  
Evidence: Cards S6 (settled) and D19 (ANSWERED): read-only production and sandbox reads of nj_insurance_labels; Zeke's words in NEW-CHAT-PROMPT "Rulings by Zeke"; build-chat-4-record-first-and-nj-labels-2026-11-25.md (built, not deployed).

```text
 11/25 (night) — Finding (live read): nj_insurance_labels shows the options Aetna-NJ and Cigna-NJ in both portals, but production stores Aetna and Cigna and the sandbox stores Aetna-NJ and Cigna-NJ. This corrects the sandbox note above: the sandbox values are Aetna-NJ and Cigna-NJ. 11/25 (night) — Zeke: "Make these resolve to Cigna-NJ -> Cigna in central reach and Aetna-NJ -> Aetna in central reach." All four stored values send the stateless label: Aetna and Aetna-NJ send Aetna (1107649); Cigna and Cigna-NJ send Cigna (1107650). Status 11/25: built and unit-tested, not deployed. The properties nj_aetna__status and nj_cigna__status exist in production only and are not read: "these aren't noted in the drive we won't include them for now." Before the sandbox is deployed to production, check the records and the label workflow that use production's stored values Aetna and Cigna, so that the sandbox option values do not replace them unchecked.
```

**21. I-NJ-B** · index 81307 · Same NJ note  
Under: Same table, row "Label targets · Credentialing".  
Guide line: L420. Follows: "…This answers the open mapping questions above."  
Agent Context code: [GER-BCBA] (existing)  
Evidence: As I-NJ-A.

```text
 11/25 (night) — Finding (live read): nj_insurance_labels shows the options Aetna-NJ and Cigna-NJ in both portals, but production stores Aetna and Cigna and the sandbox stores Aetna-NJ and Cigna-NJ. This corrects the sandbox note above: the sandbox values are Aetna-NJ and Cigna-NJ. 11/25 (night) — Zeke: "Make these resolve to Cigna-NJ -> Cigna in central reach and Aetna-NJ -> Aetna in central reach." All four stored values send the stateless label: Aetna and Aetna-NJ send Aetna (1107649); Cigna and Cigna-NJ send Cigna (1107650). Status 11/25: built and unit-tested, not deployed. The properties nj_aetna__status and nj_cigna__status exist in production only and are not read: "these aren't noted in the drive we won't include them for now." Before the sandbox is deployed to production, check the records and the label workflow that use production's stored values Aetna and Cigna, so that the sandbox option values do not replace them unchecked.
```

**22. I-WORK** · index 88463 · BT/RBT Work Address target field  
Under: "BT/RBT / CentralReach Employee requirements" table, row "Work Address".  
Guide line: L444. Follows: "…Map the work address components."  
Agent Context code: [GER-BT] (existing)  
Evidence: Card C4 (ANSWERED): CentralReach employee metadata read (Work address 133819); "facts" of D20 for the open content question.

```text
 11/25 — Finding (live read): the CentralReach target is the employee metadata field Work address (133819), one line of text; CentralReach has no separate work street, city, state or postal code field. As built, the five parts are sent as one text, "street, apartment, city, state zip", with blank parts left out. Sara's workbook names street and city only; which parts United Care wants is open with them. No code change for now.
```

**23. I-BTHDR-A** · index 89820 · BT/RBT header label 1131825 (new requirement, not built)  
Under: Same table, row "Labels · Role by state".  
Guide line: L447. Follows: "…(BUILD-PLAN decisions 16 and 35, 11/20)."  
Agent Context code: [GER-BT] (existing)  
Evidence: Card D10 (ANSWERED): Sara's workbook, BT dashboard labels row TL-05; CentralReach label read (1131825 under Credentials 1052612).

```text
 11/25 — Finding (live read): CentralReach has a header label for BT/RBTs, Behavior Technician/ RBT (1131825), the parent of the six role-by-state labels, as BCBA (1130668) is for BCBAs. Sara's workbook says every BT needs this one overall label. 11/25 — Decided (applied from Zeke's 11/25 rulings): every BT/RBT gets the header label. Not built: a code change is needed to send 1131825. The workbook does not say whether a BT/RBT whose bt_rbt_type is blank or BT to RBT also gets it; it reads as every BT/RBT record.
```

**24. I-ESID** · index 123605 · Section 6 External System ID row: Direction cell is stale  
Under: Section 6 "BT/RBT" table, row "External System ID", notes cell (its last paragraph).  
Guide line: L661. Follows: "…as the External System ID (HS to CR). See [GER-BT]."  
Agent Context code: [G06] (existing)  
Evidence: Cards O2 and D15 (PARTLY): their "facts" only (the cell reads CR to HS; the 11/16 rule at L439); the write-back question itself is left open.

```text
 11/25 — Note: the Direction cell of this row still reads CR to HS. The 11/16 rule stands: the integration sends workday_id to CentralReach as the External System ID (HS to CR), and it neither reads nor writes the HubSpot property external_system_id. Whether CentralReach's External System ID is also written back to HubSpot is an open question for United Care.
```

**25. I-NJ-C** · index 139580 · Same NJ note  
Under: Section 8 "BCBA dashboard labels", the "(no CR label)" credential row.  
Guide line: L773. Follows: "…This answers the open mapping questions above."  
Agent Context code: [G08] (existing)  
Evidence: As I-NJ-A.

```text
 11/25 (night) — Finding (live read): nj_insurance_labels shows the options Aetna-NJ and Cigna-NJ in both portals, but production stores Aetna and Cigna and the sandbox stores Aetna-NJ and Cigna-NJ. This corrects the sandbox note above: the sandbox values are Aetna-NJ and Cigna-NJ. 11/25 (night) — Zeke: "Make these resolve to Cigna-NJ -> Cigna in central reach and Aetna-NJ -> Aetna in central reach." All four stored values send the stateless label: Aetna and Aetna-NJ send Aetna (1107649); Cigna and Cigna-NJ send Cigna (1107650). Status 11/25: built and unit-tested, not deployed. The properties nj_aetna__status and nj_cigna__status exist in production only and are not read: "these aren't noted in the drive we won't include them for now." Before the sandbox is deployed to production, check the records and the label workflow that use production's stored values Aetna and Cigna, so that the sandbox option values do not replace them unchecked.
```

**26. I-BTHDR-B** · index 141116 · BT/RBT header label 1131825 (new requirement, not built)  
Under: Section 9 "BT dashboard labels", row "Behavior Technician CO / NY / NJ, RBT CO / NY / NJ".  
Guide line: L786. Follows: "…A BT with two states gets two labels."  
Agent Context code: [G09] (existing)  
Evidence: As I-BTHDR-A.

```text
 11/25 — Finding (live read): CentralReach has a header label for BT/RBTs, Behavior Technician/ RBT (1131825), the parent of the six role-by-state labels, as BCBA (1130668) is for BCBAs. Sara's workbook says every BT needs this one overall label. 11/25 — Decided (applied from Zeke's 11/25 rulings): every BT/RBT gets the header label. Not built: a code change is needed to send 1131825. The workbook does not say whether a BT/RBT whose bt_rbt_type is blank or BT to RBT also gets it; it reads as every BT/RBT record.
```

**27. I-API** · index 156322 · No HubSpot v1 / v2 calls left in the code  
Under: Section 10 "For you to confirm", paragraph "Private-app scopes — 11/06", at its end.  
Guide line: L898. Follows: "…so crm.objects.owners.read is not needed for the Case."  
Agent Context code: [G10C] (existing)  
Evidence: Card C9 (ANSWERED): search of src and scripts (paths found: v3 and v4 only).

```text
 11/25 — Finding (code read), on the API versions HubSpot stops supporting in September 2027 (noted above): no HubSpot v1 or v2 path remains in the integration code or its scripts; every HubSpot call uses a v3 or v4 path. Still to check at cutover: the production app's overview page should show no old-version calls once the rebuilt code is the only caller. No code change.
```

**28. I-GAPP** · index 164229 · More stored values that differ from the label  
Under: "Appendix: dropdown options whose stored value differs from the label", first paragraph, at its end.  
Guide line: L985. Follows: "…BT/RBT entered_in_workday: "Yes- Active" stores true."  
Agent Context code: [GAPP] (existing)  
Evidence: Cards S6, D19, C6, C7, B2 (settled / ANSWERED) and the "facts" of A1, A5, A15, B14 (HubSpot production and sandbox definitions).

```text
 11/25 — Finding (live read): more differences between the label shown and the value stored. BCBA nj_insurance_labels: "Aetna-NJ" stores Aetna in production and Aetna-NJ in the sandbox; "Cigna-NJ" stores Cigna in production and Cigna-NJ in the sandbox. BCBA and BT/RBT state_home and Contact state_dropdown: the 2-letter code is shown and the full state name is stored ("NY" stores New York). BT/RBT gender and Contact gender_employee store male and female in lower case; BCBA gender_new stores Male and Female. Case n1_what_type_of_insurance: "Medicaid - CO" stores Medicaid FFS - CO. Case maladaptive_behaviors__parentguardian has an eighth stored option, Other. Case coordinator_export_status (sandbox only for now) stores one of refreshing, ready, no_owner, missing_match, duplicate_match, inactive, incomplete, error.
```

**29. I-TM** · index 176327 · Sandbox Team Member object type  
Under: "Current sandbox configuration and ID crosswalk", the 11/23 note under the table.  
Guide line: L1240. Follows: "…sandbox 221 (paired 220)."  
Agent Context code: [SCURRENT] (existing)  
Evidence: E2E-ROUND-1-SANDBOX-FIXES-2026-11-25.md (live sandbox GET of the coordinator workflow code: it searches 2-72890324).

```text
 11/25 — Finding (live read): the sandbox Team Member object, which the coordinator export workflows search, is 2-72890324. Its production ID was not read.
```

### Tab: Agent Context Index (`t.yt4axx5fffdf`)

**30. I-IDX-INTRO** · index 1408 · Same note as I-G00, beside the same sentence in the index tab  
Under: First paragraph of the tab ("Use this index to find the relevant section…"), at its end.  
Guide line: L5. Follows: "…the repository files win until this document is updated."  
Agent Context code: none (index tab)  
Evidence: As I-G00.

```text
 11/25 — Decided (Zeke approved the recommendation): where two notes in this document disagree, the newer one wins, and the Change Log is read newest first. Where this document and the deployed code disagree, this document wins and the code goes on a fix list. Two markers are added from 11/25: "Finding (live read)" marks what a read-only read of HubSpot or CentralReach found on 11/25, and "Decided (applied from Zeke's 11/25 rulings)" marks an answer taken from the deployed mapping, under his rule that a question may be answered that way where this document already makes the field required.
```

**31. I-IDX-EVID** · index 3576 · How a question is answered; what counts as a citation  
Under: "How to use dated evidence", first paragraph, at its end.  
Guide line: L21. Follows: "…then CentralReach, and the sandbox last."  
Agent Context code: none (index tab)  
Evidence: Zeke's answers of 11/25 (brief item B; not verbatim).

```text
 11/25 — Zeke (recorded in the team's wording): a question may be answered from the deployed mapping where this document already makes the field required. A live read of HubSpot or CentralReach counts as a citation, and the note that cites it must say whether a code change is needed. The saved 11/25 reads and the checked CentralReach IDs are in [G25].
```

**32. I-IDX-G25** · index 4405 · Index entry for the new [G25] block  
Under: "Tab 1 · Guide and field maps", new paragraph after the [G00] entry and before the [G20] entry.  
Guide line: L29. Follows: "…Workbook link, guide scope, and the portal used for the mappings."  
Agent Context code: [G25] (new)  
Evidence: Doc convention: a new code gets an entry in the Agent Context Index tab.

```text

[G25] 11/25 — Live read findings and reference IDs · Where the saved 11/25 reads are, the CentralReach label and field ID table with exact names, the HubSpot internal names behind the labels in Sara's workbook, and what differs between production and the sandbox.
```

### Tab: Change detection Architecture (`t.yjiornmys9tz`)

**33. I-POLLER** · index 7449 · Webhooks create; the poller is a backup check (his words); code question open  
Under: Bullet "11/17 — Approved design (Zeke, 11/16)", at its end.  
Guide line: L2102. Follows: "…also keeps the full schedule: "1. Recommendation: keep.""  
Agent Context code: none (this tab has no codes)  
Evidence: E2E-RUN-SHEET-2026-11-25.md:224 and E2E-PLAN-REVISION-2-LOG-2026-11-25.md:32 (his words); NEW-CHAT-PROMPT "Rulings by Zeke"; card A10 (PARTLY) for the open code question, which is not decided here.

```text
 11/25 (night) — Zeke: "The Poller is there for a backup check." "The end state of the production is that webhooks do the creation, and then a 1-hour poller does a check for any misfields." "The case needs to be created by the webhook, not the Poller." Still open, not decided: whether the poller's create path for an unlinked Case is removed from the code, or kept as a backup behind centralreach_creates_only, as built.
```

## 3. Proposed ID reference tables, in full

### Table A: CentralReach label and field IDs (live read 2026-11-25)

94 IDs: 33 client fields, 9 employee fields, 25 labels used on clients, 27 labels used on employees. 92 exist under the exact names below; 2 no longer exist. 67 of the 94 IDs are not in the guide today. "Kind" says how the integration uses the ID; CentralReach itself keeps one label list. Names are shown trimmed; where CentralReach's own name ends with a space, the note says so.

| Kind | ID | Exact name in CentralReach | Parent label, or field type | Note |
|---|---|---|---|---|
| Client field | 138702 | `HubSpot Link to Case Record` | one-line text |  |
| Client field | 138851 | `Care Coordinator` | one-line text | Client field. An employee field has the same name (140495). |
| Client field | 131314 | `*** Intial Assessment BCBA***` | one-line text | CentralReach spells it "Intial". |
| Client field | 144602 | `*** Reassessment BCBA***` | one-line text |  |
| Client field | 131308 | `*** Supervising BCBA ***` | one-line text |  |
| Client field | 136052 | `***  Grad Permit Holder***` | one-line text | Two spaces after the first asterisks. |
| Client field | 131313 | `BT #1 name` | one-line text | Name ends with a space in CentralReach. |
| Client field | 138092 | `BT #2 Name` | one-line text |  |
| Client field | 132304 | `Work Schedule #1` | one-line text |  |
| Client field | 138093 | `Work Schedule #2` | one-line text |  |
| Client field | 126209 | `Client Availability` | one-line text |  |
| Client field | 134331 | `Total Assigned Hours (97153)` | one-line text |  |
| Client field | 132431 | `Approved Auth Hours` | one-line text | Name ends with a space in CentralReach. |
| Client field | 134672 | `Auth Period` | one-line text |  |
| Client field | 137697 | `Service  Location Address` | multi-line text | Two spaces after "Service". The only multi-line field. |
| Client field | 138091 | `Service Location Address 2` | one-line text |  |
| Client field | 126214 | `Known Allergies` | one-line text |  |
| Client field | 132303 | `Comorbid Diagnosis` | one-line text |  |
| Client field | 126207 | `Maladaptive Behaviors` | one-line text |  |
| Client field | 133826 | `Severity Level` | one-line text |  |
| Client field | 138378 | `Important Information- Parent` | one-line text |  |
| Client field | 126210 | `Current Primary Insurance` | one-line text |  |
| Client field | 131316 | `Primary Insurance ID` | one-line text | Name ends with a space in CentralReach. |
| Client field | 144600 | `Secondary Insurance` | one-line text |  |
| Client field | 144601 | `Secondary Insurance ID` | one-line text |  |
| Client field | 131151 | `Referring Physician, Credentials & NPI` | one-line text | Name ends with a space in CentralReach. |
| Client field | 141233 | `Referring Physician Medicaid ID State and ID #` | one-line text |  |
| Client field | 144793 | `Diagnosis` | one-line text |  |
| Client field | 131195 | `Date of Most Recent ASD Diagnosis` | one-line text | Name ends with a space in CentralReach. |
| Client field | 138701 | `Date of Most Recent ASD Diagnosis Medicaid FFS NY` | one-line text |  |
| Client field | 138090 | `Policy Holder Name` | one-line text |  |
| Client field | 137667 | `Policy Holder DOB` | one-line text |  |
| Client field | 126222 | `Referral Source` | one-line text |  |
| Employee field | 138703 | `HubSpot Link to Record` | one-line text |  |
| Employee field | 138069 | `Personal Email` | one-line text |  |
| Employee field | 126216 | `Medicaid ID # NY` | one-line text |  |
| Employee field | 138112 | `Medicaid ID # NJ` | one-line text |  |
| Employee field | 138113 | `Medicaid ID # CO` | one-line text |  |
| Employee field | 140495 | `Care Coordinator` | one-line text | Employee field (BCBA). A client field has the same name (138851). |
| Employee field | 134444 | `Credentialed with Medicaid NY` | one-line text | Exists; not sent. Credentialing goes out as labels. |
| Employee field | 147882 | `Active Case Count` | one-line text |  |
| Employee field | 133819 | `Work address` | one-line text |  |
| Label (client) | 1052619 | `All Clients` | top level |  |
| Label (client) | 1125427 | `Active Client` | under Case Stage 1052614 |  |
| Label (client) | 1121488 | `In-Active Client` | under Case Stage 1052614 |  |
| Label (client) | 1082499 | `NY Client` | under All Clients 1052619 |  |
| Label (client) | 1132647 | `NJ Client` | under All Clients 1052619 | Name ends with a space in CentralReach. |
| Label (client) | 1132648 | `CO Client` | under All Clients 1052619 |  |
| Label (client) | 1052656 | `Home` | under Client Service Location 1052616 |  |
| Label (client) | 1052688 | `School` | under Client Service Location 1052616 | Exists; not sent: no HubSpot option yet. |
| Label (client) | 1052655 | `Clinic` | under Client Service Location 1052616 | Exists; not sent: no HubSpot option yet. |
| Label (client) | 1156741 | `Staffing Status` | top level | Parent of the staffing labels. |
| Label (client) | 1156743 | `97151 Services` | under Staffing Status 1156741 | Sent from staffing_status ([G19]). |
| Label (client) | 1156746 | `Staffed 97153` | under Staffing Status 1156741 | Sent from staffing_status ([G19]). |
| Label (client) | 1156747 | `X 97153` | under Staffing Status 1156741 | Sent from staffing_status ([G19]). |
| Label (client) | 1156742 | `Pending 97151 Services` | under Staffing Status 1156741 | Retired by [G19]; still in CentralReach on 11/25. Not sent. |
| Label (client) | 1156744 | `Pending 97153 Services (no longer exists)` | was under Staffing Status 1156741 | Retired by [G19]. NOT in CentralReach on 11/25. |
| Label (client) | 1156745 | `Starting 97153 Services (no longer exists)` | was under Staffing Status 1156741 | Retired by [G19]. NOT in CentralReach on 11/25. |
| Label (client) | 1082497 | `Aetna NY` | under Funding Source 1052531 | Client funding label; not sent ([G19]). |
| Label (client) | 1082498 | `Cigna NY` | under Funding Source 1052531 | Client funding label; not sent ([G19]). |
| Label (client) | 1124249 | `Cigna Colorado` | under Funding Source 1052531 | Client funding label; not sent ([G19]). Name ends with a space in CentralReach. |
| Label (client) | 1052532 | `Medicaid NY` | under Funding Source 1052531 | Client funding label; not sent ([G19]). |
| Label (client) | 1124247 | `Medicaid NJ` | under Funding Source 1052531 | Client funding label; not sent ([G19]). Name ends with a space in CentralReach. |
| Label (client) | 1124248 | `Medicaid Colorado` | under Funding Source 1052531 | Client funding label; not sent ([G19]). Name ends with a space in CentralReach. |
| Label (client) | 1107648 | `Carelon` | under Funding Source 1052531 | Client funding label; not sent ([G19]). The employee credential label is also named Carelon (1132654). Name ends with a space in CentralReach. |
| Label (client) | 1052620 | `Anthem BCBS` | under Funding Source 1052531 | Client funding label; not sent ([G19]). |
| Label (client) | 1052534 | `UHC` | under Funding Source 1052531 | Client funding label; not sent ([G19]). |
| Label (employee) | 1052618 | `All Employees` | top level |  |
| Label (employee) | 1052643 | `Clinical` | under Departments 1052613 |  |
| Label (employee) | 1130668 | `BCBA` | under Credentials 1052612 | BCBA header label. Name ends with a space in CentralReach. |
| Label (employee) | 1132655 | `NY Employee` | under All Employees 1052618 |  |
| Label (employee) | 1107687 | `CO Employee` | under All Employees 1052618 |  |
| Label (employee) | 1107686 | `NJ Employee` | under All Employees 1052618 |  |
| Label (employee) | 1157030 | `NM Employee` | under All Employees 1052618 | Exists; not sent yet ([G19]). |
| Label (employee) | 1157031 | `VA Employee` | under All Employees 1052618 | Exists; not sent yet ([G19]). |
| Label (employee) | 1124246 | `BCBA Colorado` | under BCBA 1130668 | Name ends with a space in CentralReach. |
| Label (employee) | 1124245 | `BCBA LBA NJ` | under BCBA 1130668 | Name ends with a space in CentralReach. |
| Label (employee) | 1052629 | `BCBA LBA NY` | under BCBA 1130668 |  |
| Label (employee) | 1092164 | `GRAD Student- LBA NY` | under BCBA 1130668 | Name ends with a space in CentralReach. |
| Label (employee) | 1107647 | `NY Medicaid` | under Billing Hold Medicaid affiliation 1103437 |  |
| Label (employee) | 1107651 | `CO Medicaid` | under Billing Hold Medicaid affiliation 1103437 |  |
| Label (employee) | 1107649 | `Aetna` | under New Employee On-boarding 1052545 |  |
| Label (employee) | 1107650 | `Cigna` | under New Employee On-boarding 1052545 |  |
| Label (employee) | 1132654 | `Carelon` | under New Employee On-boarding 1052545 | Employee credential label. A client funding label is also named Carelon (1107648). |
| Label (employee) | 1132653 | `Salaried` | under Active Employee 1052621 | Name ends with a space in CentralReach. |
| Label (employee) | 1103437 | `Billing Hold Medicaid affiliation` | under New Employee On-boarding 1052545 | Also the parent of NY Medicaid and CO Medicaid. |
| Label (employee) | 1052549 | `Admin` | under All Employees 1052618 | Not mapped; kept when an employee holds it. |
| Label (employee) | 1052630 | `Behavior Technician NY` | under Behavior Technician/ RBT 1131825 |  |
| Label (employee) | 1132650 | `Behavior Technician CO` | under Behavior Technician/ RBT 1131825 | Name ends with a space in CentralReach. |
| Label (employee) | 1132652 | `Behavior Technician NJ` | under Behavior Technician/ RBT 1131825 |  |
| Label (employee) | 1052631 | `RBT NY` | under Behavior Technician/ RBT 1131825 |  |
| Label (employee) | 1107692 | `RBT CO` | under Behavior Technician/ RBT 1131825 |  |
| Label (employee) | 1132651 | `RBT NJ` | under Behavior Technician/ RBT 1131825 | Name ends with a space in CentralReach. |
| Label (employee) | 1131825 | `Behavior Technician/ RBT` | under Credentials 1052612 | BT/RBT header label, named in Sara's workbook. Not sent yet (code change needed). |

### Table B (optional): other CentralReach labels and fields that exist and are not sent

Existence only. These IDs come from the same 2026-11-25 reads and are named in Sara's workbook or sit next to a label that is. Whether any of them is sent is open with United Care (cards D1 to D4, D18).

| Kind | ID | Exact name in CentralReach | Parent label, or field type | Note |
|---|---|---|---|---|
| Label | 1052614 | `Case Stage` | top level | Category in Sara's workbook. Not sent. |
| Label | 1142656 | `Active Client IA` | under Case Stage 1052614 | The workbook writes "Active Clients IA". Not sent. |
| Label | 1121491 | `Initial Assessment` | under Active Client IA 1142656 | Not sent. |
| Label | 1052657 | `Pending IA Auth` | under Active Client IA 1142656 | Not sent. |
| Label | 1082206 | `IA In Process` | under Active Client IA 1142656 | Not sent. |
| Label | 1132634 | `IA Complete` | under Active Client IA 1142656 | Not sent. |
| Label | 1121490 | `Pending Ongoing Auth` | under Active Client IA 1142656 | Not sent. |
| Label | 1132635 | `Service Ready` | under Active Client 1125427 | Not sent. |
| Label | 1052664 | `Restaffing- Paused (no BT)` | under Active Client 1125427 | Not sent. |
| Label | 1052646 | `Ongoing` | under Active Client 1125427 | Not sent. |
| Label | 1132637 | `First three days` | under Ongoing 1052646 | Not sent. |
| Label | 1132638 | `Ongoing- 2nd BT needed` | under Ongoing 1052646 | Not sent. |
| Label | 1052663 | `Restaffing-BCBA Needed` | under Ongoing 1052646 | Not sent. |
| Label | 1132640 | `Reasessment` | under Ongoing 1052646 | CentralReach's spelling. Not sent. |
| Label | 1052647 | `Discharged` | under In-Active Client 1121488 | Not sent. |
| Label | 1052650 | `Paused` | under In-Active Client 1121488 | Not sent. |
| Label | 1132641 | `Diagnosis needed` | under Paused 1052650 | On no workbook sheet. Not sent. |
| Label | 1129264 | `Inactive Insurance` | under Paused 1052650 | On no workbook sheet. Not sent. |
| Label | 1052616 | `Client Service Location` | top level | Category; parent of Home, School and Clinic. Not sent. |
| Label | 1052531 | `Funding Source` | top level | Category; parent of the client funding labels. Not sent. |
| Label | 1052533 | `GHI` | under Funding Source 1052531 | On no workbook row. Not sent. |
| Label | 1132951 | `Payment Plan` | under Funding Source 1052531 | On no workbook row. Not sent. |
| Label | 1052612 | `Credentials` | its own parent was not recorded | Parent of BCBA 1130668 and Behavior Technician/ RBT 1131825. Not sent. |
| Label | 1052613 | `Departments` | its own parent was not recorded | Parent of Clinical 1052643. Not sent. |
| Label | 1052545 | `New Employee On-boarding` | its own parent was not recorded | Parent of Aetna, Cigna, Carelon and Billing Hold Medicaid affiliation. Not sent. |
| Label | 1052621 | `Active Employee` | under Employment Status 1052541 | Parent of Salaried 1132653. Not sent. |
| Employee field | 134445 | `Credentialed with Aetna` | one-line text | Not sent. Name ends with a space in CentralReach. |
| Employee field | 134446 | `Credentialed with Medicaid CO` | one-line text | Not sent. |
| Employee field | 134466 | `Credentialed with Cigna` | one-line text | Not sent. |

### How the tables would be written

- Recommended: real Google Docs tables with the five columns above, written in their own batch after the text inserts and the re-read (one `insertTable`, then the cell texts from the highest index down), then verified by a second re-read.
- Simpler fallback, if Zeke prefers no table request: one paragraph per row, "ID · kind · exact name · parent or type · note", written with `insertText` like every other insert. Same content.

## 4. Already in the guide (left out, with the line)

- Care Coordinator email is sent as the third line (card S5): L360, L518, L547. The "never sent" wording (CASE-070) is in a repo requirements-review file of 11/24, not in the guide.
- Second phone `phone_number__second_` is not used (card S9): L196, L201.
- Location #2 work schedules are not mapped for now (cards A17, A20): L367.
- BCBA date of birth is the BCBA's own text field, read from `date_of_birth`, not `dob` (card B1): L337. BCBA gender comes from `gender_new` (card B2): L410, L634.
- A filled phone, email, state or gender that cannot be converted ends the run as error (cards C5, C6, C7): L359.
- The base labels are always sent (cards D6, D7): L321. The by-record-type detail is new and is in I-LBL.
- Client funding-source labels are not sent (card D8): L218, L386 to L388. School and Clinic options are deferred (card D9): L385, L739.
- Supervising BCBA: associated BCBA first, typed supplier only as a fallback (card D11): L362, L365, L593. Grad Permit Holder: name plus suffix, trigger `lba_licensure__ny` = Grad Permit (cards D12, D23): L363.
- Client Availability is the text only (card D13): L368. Approved Auth Hours source properties (card D24): L370.
- Credential labels also for Colorado and New Jersey credentialing (card D19): L419, L773. Only the stored-value finding is new (I-NJ).
- Active Case Count 147882 is the field Sara calls Active Staffed (card D21): L445, L667. Salaried is the stored value and a label, 1132653 (card D22): L415, L640.
- BCBA Personal Email is read from the BCBA's own `personal_email` (card D26): L412, L464, L639. `ny_medicaid__status` "Credentialed" stores Credentialing (card D29): L422, L772, L997.
- Sandbox object types for the Case, Contact, BCBA and BT/RBT: L393, L424, L450, L1214, L1215. Only the Team Member object is new (I-TM).
- Employee address and phone fields are read-only mirrors of the Contact: L413, L636, L663, L665; BT/RBT date of birth is a property sync: L337. The consequence for test records is new (I-E2E2).
- Blank date of birth sends the placeholder on a create, never on an update: L337. Only Zeke's "acceptable on create" is added (I-DOB).
- Everything that exists only in the sandbox is deployed from the sandbox to production: L266, L360.
- The two gate checkboxes and the sandbox gate (record gate property and path checkbox): L262, L269.
- NM Employee and VA Employee exist and are not sent yet: L226, L416, L446, L767, L785.
- The three retired staffing labels are not sent: L214, L243. Only the fact that two are gone is new (I-RET).
- "When notes disagree, apply the latest explicit decision": L21. "Run every line live": L202.
- Replace the old HubSpot API version calls during the refactor: L898. Only the code-read result is new (I-API).

## 5. Left out: still open (PARTLY or OPEN cards; nothing from them is written as a decision)

| Card | Status | Entity | Title | Who answers |
|---|---|---|---|---|
| O1 | OPEN | All entities | Inclusion rule for the matrix | Zeke |
| O2 | PARTLY | All entities | Workbook rows that flow CentralReach to HubSpot | United Care |
| O3 | OPEN | All entities | Guide line L186: repo build files win over the guide | Zeke |
| O4 | PARTLY | All entities | CentralReach IDs that exist only in code | Zeke |
| A1 | PARTLY | Case | Care Coordinator when the status is not ready or no_owner | Zeke |
| A2 | PARTLY | Case | Per-BT hours as their own CentralReach fields | Zeke |
| A3 | PARTLY | Case | insurance_id_3 mapping | Zeke |
| A4 | PARTLY | Case | insurance_id_4 mapping | Zeke |
| A5 | PARTLY | Case | Physician field when the insurance type is Unsure or blank | Zeke |
| A6 | PARTLY | Case | Coordinator Team Member records before the first production sync | Zeke |
| A7 | OPEN | Case | Diagnosis text sent for the Yes-F84.0 option | United Care |
| A10 | PARTLY | Case | Can the poller create a Case in production | Zeke |
| A13 | PARTLY | Case | Total Assigned Hours when both hours are blank | Zeke |
| A15 | OPEN | Case | Separator for several Maladaptive Behaviors | United Care |
| A21 | PARTLY | Case | Ledger CASE-113: per-BT hours | Zeke |
| A22 | PARTLY | Case | Ledger CASE-147: insurance_id_3 | Zeke |
| A23 | PARTLY | Case | Ledger CASE-148: insurance_id_4 | Zeke |
| B4 | PARTLY | BCBA | Test the error when another record holds the Workday employee | Zeke |
| B5 | PARTLY | BCBA | Test the waiting result for an employee already in CentralReach | Zeke |
| B6 | PARTLY | BCBA | Test the 7-digit Workday ID error on a create | Zeke |
| B7 | PARTLY | BCBA | Hand edit in CentralReach for the Workday success test | Zeke |
| B9 | OPEN | BCBA | Blank personal email: clear CentralReach or keep it | Zeke |
| B10 | OPEN | BCBA | Blank Medicaid ID: clear CentralReach or keep it | Zeke |
| B14 | PARTLY | BCBA | Unreadable gender, phone, state or birth date ends the run | Zeke |
| C1 | OPEN | BT/RBT | Who enters the real date of birth, and where | United Care |
| C2 | OPEN | BT/RBT | Should a BT/RBT personal email go to CentralReach | United Care |
| C3 | OPEN | BT/RBT | Is every Workday ID exactly 7 digits | United Care |
| C8 | PARTLY | BT/RBT | What happens when date of birth text cannot be read | Zeke |
| D1 | PARTLY | Case | Send the Initial Assessment stage labels to CentralReach? | United Care |
| D2 | PARTLY | Case | Send the Active Client stage sub-labels to CentralReach? | United Care |
| D3 | PARTLY | Case | Send a Discharged label under Inactive Client? | United Care |
| D4 | PARTLY | Case | Send a Paused label when the Case is paused? | United Care |
| D14 | PARTLY | BCBA | Show the CentralReach External System ID back in HubSpot? | United Care |
| D15 | PARTLY | BT/RBT | Show the CentralReach External System ID back in HubSpot? | United Care |
| D16 | PARTLY | BCBA | Which field holds the BCBA's United Care work email? | United Care |
| D17 | PARTLY | BCBA | Are BCBA record fields the contact card values staff see? | United Care |
| D18 | PARTLY | BCBA | Fill the CentralReach 'Credentialed with' fields, or labels only? | United Care |
| D20 | PARTLY | BT/RBT | BT/RBT Work Address: street and city only, or full? | United Care |
| D25 | PARTLY | BCBA | Which property is 'United Care Work Email'? | United Care |
| D27 | PARTLY | BT/RBT | What does 'Location' mean in the BT/RBT mailing address? | Zeke |
| D28 | PARTLY | Case | Which properties are 'Service Address Home / School / Clinic'? | United Care |
| D30 | PARTLY | Case | Does CentralReach need the state with the referring physician Medicaid ID? | Zeke |
| D31 | PARTLY | BT/RBT | Is the BT/RBT record email the contact card email? | United Care |

43 cards. From these cards only facts of existence were used (exact names and IDs, internal names, stored option values, which portal holds a property), as the brief allows. Card O4's own open question is whether the checked IDs go into the guide: approving Table A answers it.

### Left out for other reasons

- **Test results and record IDs** (the first live creates of 11/25, the HubSpot and CentralReach IDs of the test records, PASS / FAIL per row, "not proven" lists): results belong in the run ledger, and record IDs stay out of the guide.
- **The sandbox Team Member record ID, the owner ID and the private app ID** named in the testing-chat notes: IDs of a user and of an app; not needed for any rule.
- **"He is deploying the sandbox workflows and fields to production" as a statement of timing:** not written. L268 holds his "Pause here. We don't need to build or test anything in the HubSpot production until the full end-to-end test in the sandbox is completed." The insert only repeats that such items are deployed from the sandbox.
- **Card D5's rule for parent labels** (keep Active Client IA and Ongoing while a label beneath them applies): it only takes effect if United Care confirms the stage labels (D1, D2 open). The IDs are in Table B.
- **Card B8** (run the Workday mismatch test live, with a hand edit on the CentralReach profile): a test step; it goes in the matrix.
- **Test-script gaps** (the Entered push blocks on a blank email but not on a blank coordinator status or a wrong label list): for the testing chat's fix list.
- **CentralReach fields that exist and nothing maps** (for example Previous Therapy History, NPI Number, RBT #): they are in the saved reads; no row of the guide or the workbook asks for them.
- **Production reads that could not see sensitive properties** (`insurance_id_3`, `insurance_id_4`, `phi_diagnosis`, `phi__policy_holder_dob`): the read neither confirms nor denies them, so nothing is stated.

## 6. Stale lines noted, not edited

Each line stays as it is. The dated note named beside it is what a reader finds at the same place.

| Guide line | What is stale | Note beside it |
|---|---|---|
| L186 (t.0) and L5 (index tab) | "Where this document and those files differ, the repository files win until this document is updated." | I-G00, I-IDX-INTRO. The note does not say "this replaces": whether the sentence is dropped is card O3, still open. |
| L201 | "the repo copy (SANDBOX-TEST-PLAN.md) … now wins where they differ" | None proposed (same open card O3). The new test rules are in I-E2E2. |
| L197, L198 | Test record lines that set a phone, an address state or a BT/RBT date of birth on the BCBA or BT/RBT record itself | I-E2E2, second bullet. |
| L199 | Workday ID test values set when the record is created | I-E2E2, third bullet. |
| L203 | "Two sets" read as one set created through the poller; "plus the Contacts whose associations are needed" | I-E2E2, first and fourth bullets. |
| L263, L267 | The creates workflow filter "created on or after the cutover date": the rule stands, but the sandbox workflows use a rolling "created today" filter | I-GATE, finding (1). |
| L419, L420, L773 | "The New Jersey options Aetna and Cigna exist in production only" and "The two options now also exist on nj_insurance_labels in the sandbox" | I-NJ-A, I-NJ-B, I-NJ-C. |
| L661 | Direction cell "CR to HS" on the BT/RBT External System ID row | I-ESID. |
| L212, L214, L243, L383, L681 | Label IDs 1156744 and 1156745 listed as existing CentralReach labels | I-RET (at L214 only); Table A marks both. |
| L375 | Seven stored options listed for maladaptive behaviors; an eighth, Other, exists | I-GAPP. |
| L445, L450, L654 | The field is called "Active Case Load"; its CentralReach name is Active Case Count | None new: the 11/16 note in L445 already says so; Table A carries the exact name. |
| L360 (first sentences), L415, L641 | Care Coordinator resolved through the owners API | None new: the 11/23 and 11/25 notes in the same cells already replace it. |

## 7. Privacy self-check

- No email address, no URL, no secret, no token, no app-setting name or value.
- No real person's record values and no record IDs: the test client is called "the 11/25 test client"; no HubSpot or CentralReach record ID of a test record or a real record is in any insert.
- Names: "Zeke", "Sara" (as "Sara's workbook", the way the guide already names it) and "United Care" only.
- IDs that are in the inserts: CentralReach label and metadata field IDs; HubSpot property internal names and option values; object type IDs and the two portal IDs (already in the guide); Client Pipeline stage IDs; nine sandbox workflow IDs; the Google file ID of the Live Read Artifacts doc (no link, no sharing token).
- Left out on purpose: the private app ID, an owner (user) ID, a Team Member record ID, the name of the workflow secret, and the local file paths that the Live Read Artifacts doc lists.
- Upper-case words are PASS and FAIL, not settings. No insert lands in a linked run: the character before each insert point carries no link in the live revision.

## 8. Conflicts and latest-decision checks

- **BT/RBT header label 1131825 (I-BTHDR-A, I-BTHDR-B): needs Zeke's eye.** The source is Sara's workbook (row TL-05), not his recorded words; the card is ANSWERED and passed review, and it is the only insert that needs a code change. It is written as "Decided (applied from Zeke's 11/25 rulings) … Not built". If he would rather confirm it first, the marker changes to "Proposed, for Zeke to confirm".
- **"This guide wins over the deployed code" beside "the repository files win" (I-G00, I-IDX-INTRO).** Card S2 is settled (guide over code). Card O3 (drop L186 and the L201 note?) is OPEN. The note records S2 and does not claim to replace the L186 sentence, which is about two decision-record files, not the code.
- **Record first against Contact first (same day).** The record-first ruling is the later one (testing chat, night); the insert says what it replaces in L203.
- **Case created by the webhook against "Two sets … one through the poller" (L203) and against L262.** His words are recorded as a test rule. L262 only says the gate applies on every path, the poller included; it does not say the poller should create. Whether the poller's create path is removed from the code is card A10, still open, and both inserts say so.
- **NJ labels.** The earlier 11/25 note ("Aetna and Cigna added … in the sandbox") is corrected by the live read: the sandbox stores Aetna-NJ / Cigna-NJ. Zeke's later ruling maps all four values; the code is built and not deployed, and the insert says "Status 11/25".
- **Rolling "created today" filter against "created on or after the cutover date" (L267).** The rule stands; the finding says the sandbox workflows do not match it yet. No decision is implied.
- **Employee date of birth and gender "only by property sync from the Contact" (the testing chat's question 8) against the live read.** The read settles it: that is true for the BT/RBT; the BCBA's `date_of_birth` and `gender_new` are its own fields. I-E2E2 follows the read.
- **Gate checkboxes.** Consistent with L269 (sandbox gate is the record gate property and the path checkbox); the insert only adds the condition under which they stay.
- **"Acceptable on create" (date of birth).** Consistent with L337; no earlier answer reads the other way.
- **Card O4 is PARTLY.** Its settled half is the ID check; its open half is "should the IDs go into the guide". Table A is proposed because the brief asks for it; Zeke's approval of this preview is the answer.
- **Markers.** "Zeke:" is used only where his words are quoted; "Zeke (recorded in the team's wording)" where the source gives his ruling without a quotation; "Decided (Zeke approved the recommendation)" for cards S1, S2, S3; "Decided (applied from Zeke's 11/25 rulings)" for ANSWERED cards.
- **The doc moved since the last write** (two short lines by Zeke; see "Revision read"). Neither touches an anchor.

## 9. Could not verify

- The BCBA webhook workflow (1929929369) trigger gap: only the testing-chat notes state it; card S8 confirms the Case workflow only. The insert says the check is "owed" on the BCBA workflow.
- The status of the BCBA coordinator export workflow (1932723082): the two repo sources read differently (E2E-ROUND-1-SANDBOX-FIXES shows it with the BCBA object; the later testing-chat note says it then held 0-3 and failed). The insert follows the later note ("still to be corrected").
- That Zeke corrected the Case coordinator export and the payor label workflow and that both passed: stated by the testing-chat notes only; not re-read.
- Exact wording of five rulings that reached me without a quotation: no Workday ID at create; testing paused / fresh round; the gate condition (only the half sentence in quotes is his); "a question may be answered from the deployed mapping"; "a live read counts as a citation". They are marked "recorded in the team's wording".
- Whether the two gate checkboxes are also sandbox only on the BCBA and the BT/RBT: the cards cite the Case definitions only, so the insert says "on the Case".
- The Live Read Artifacts doc beyond its title and first lines, and Sara's workbook itself: neither was opened. Workbook rows are cited from the reviewed cards.
- No HubSpot, CentralReach or Azure call was made for this preview; every fact is taken from the reviewed cards and the repo files named as evidence.

## Write notes (for the writer, after Zeke's word)

- Re-read the doc and check the Drive modified time twice (the second time right before the first batch). Recompute every index from the anchor words.
- Three revision-guarded text batches, highest index first within a tab: `t.0`, then `t.yt4axx5fffdf`, then `t.yjiornmys9tz`. I-G00 and I-G25 are one `insertText` at the same index.
- After the re-read: set the first new line to HEADING_2, style the "Agent context [G25]" line as the [G20] one (italic, grey, 10 pt), make the next seven lines bullets like the [G20] list, and clear the italic the new lines inherit from the [G00] paragraph. The new [G25] index line is plain text, like the [G20] entry.
- Then the table batch (section 3), then verify: old text with the inserts applied equals the new text; heading IDs unchanged; the NJ note appears 3 times, the header-label note 2 times, the newest-note-wins note once in each of two tabs, every other insert once.
