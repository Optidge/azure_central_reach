# Archive of the old guide, part B: retired tables, old open-items text and change-log edit records

> Index: 00-start-here.md. Current as of 2026-12-02 (latest decision D-2026-12-02-25).

Old guide text that is neither a current requirement nor a decision, kept verbatim. Part B holds block headings, the retired October 22 stage table, the original text of old sections 10 and 11, the main-tab copies of dated feedback and the old edit records. Text is verbatim from the old guide text pull (2,148 lines); each line keeps its old line number. Export escape characters were removed and email addresses were replaced with "[removed]"; nothing else was changed. Nothing on these pages is a current requirement.

## Headings and "Agent context" lines of the old dated update blocks

Old location: old guide lines L188, L190, L208, L210, L230, L232, L246, L248, L274, L276, L280, L282 (main tab)  
Superseded by: 07-decision-log.md (each dated block is now a set of decision entries); 00-start-here.md

```text
L188: ## 11/20 — Sandbox test record requirements (Zeke)
L190: *Agent context [G20] · Use when creating HubSpot sandbox test records for a test round in portal 52311591. The repo copy is docs/workstreams/architecture-update/SANDBOX-TEST-PLAN.md; keep the two the same. The record gate is in [G17].*
L208: ## 11/19 — Updates from United Care
L210: Agent context [G19] · 11/19 United Care communication, with Zeke's 11/20 check of the CentralReach label list. This wins over the six-label staffing list from 11/14 and 11/18, and over any line that says skip New Mexico and Virginia, where they conflict. The note as received is in the Change Log [C19].
L230: ## 11/18 — Updates from Danny
L232: *Agent context [G18] · Use for the plan Danny sent Sara on 11/18, the Workday ID alert workflow and the questions open with United Care. The build rules stay in [G17]. See Danny's original 11/18 message in the Change Log [C18].*
L246: ## 11/17 — Updates from Danny and Zeke
L248: *Agent context [G17] · Use for the Workday ID rules, the employee ID mapping, the sync status values and the 11/17 decisions. See Danny's original 11/17 message in the Change Log [C17].*
L274: ## 11/14 — Updates from Danny
L276: *Agent context [G14] · Use for the production sweep and latest decisions. See the original 11/14 feedback in the Change Log.*
L280: ## 11/06 — Updates from Danny
L282: *Agent context [G06A] · Use for the November 6 corrections incorporated into the guide. Check the November 14 decisions where they apply.*
```

## Old stage context list and the retired October 22 stage table

Old location: old guide lines L685-L695 and L708-L726 (section 7, "Stage context from 10/30, corrected by 11/06") [G07A]  
Superseded by: 05-labels.md (Case status and staffing labels are read from case_status and staffing_status, not derived from stages); the Cleanup-stage exclusion is in 01-rules-all-entities.md

The old guide marked this table "historical; do not use it to derive current staffing labels". The dated notes between and inside these lines are logged in 07 (D-2026-11-06-05, D-2026-11-06-01, D-2026-10-30-03, D-2026-11-06-06, D-2026-10-29-02, D-2026-11-14-07).

```text
L685: ## Stage context from 10/30, corrected by 11/06 — reference only; sync reads staffing_status
L687: *Agent context [G07A] · Use for stage IDs, historical label context, and refresh timing. The sync reads staffing_status.*
L689:   - Contact Client: Hot Lead (0 to 30 days), Warm Lead (31 to 90), Cold Lead (91+).
L690:   - Established Contact, Sent Application, Intake In Process: Processing Leads.
L691:   - Intake Complete: Pending 97151 Services (97155 corrected to 97151 on 11/06).
L692:   - Initial Assessment, Pending IA Auth, IA in Process, Pending Ongoing Auth: 97151 Services (97155 corrected to 97151 on 11/06).
L693:   - IA Complete, Service Ready w/Start Date: Starting 97153 Services.
L694:   - Service Ready: Pending 97153 Services.
L695:   - Restaffing Service Ready: Staffed 97153 if the case has a Primary BT 1, otherwise X 97153.
L708: Historical reference — October 22 stage table below. Danny’s November 6 staffing_status instructions above supersede its Staffed / X Staffed entries, Paused staffing label, and pending staffing questions answered on 11/06. Preserve this table as history; do not use it to derive current staffing labels.
L710: |  |  |  |  |  |  |
L711: | :-: | :-: | :-: | :-: | :-: | :-: |
L712: | **Stage ID(s)** | **HubSpot stage** | **Sara's CR labels** | **case_status** | **staffing_status** | **Notes** |
L713: | 1136629064, 1284038324, 1136629065, 1136629066 | Contact Client, Established Contact, Sent Application, Intake In Process | not in CR yet | Active |   | The client is entered in CR at Intake Complete. Don't create them before enter_in_central_reach contains Yes. |
L714: | 1213733979 | Intake Complete | Active | Active |   |   |
L715: | 1213681739, 1348616086, 1216864594, 1348616087, 1263094171 | Initial Assessment, Pending IA Auth, IA - in Process, Pending Ongoing Auth, IA Complete | Active | Active |   |   |
L716: | 1136629068, 1342613895 | Service Ready, Service Ready w/Start Date | Active | Active |   |   |
L717: | 1278121498, 1310034488, 1341412767 | First Three Days, Ongoing, Ongoing-2nd BT Needed | Active + Staffed | Active | Staffed |   |
L718: | 1341412154 | Restaffing- Paused-No BT | Active | Active | X Staffed |   |
L719: | 1341581913, 1350979584 | Restaffing-BT to be Replaced, Restaffing-BCBA Needed | Active + Staffed | Active | Staffed |   |
L720: | 1350979585 | Restaffing-BCBA AND BT Needed | not in Sara's list | Active | X Staffed | No BT is billing, so we expect Active only. Confirming with Sara. |
L721: | 1348616088 | Reassessment | not in Sara's list | Active | Staffed or X Staffed | HubSpot works out Staffed from the case's staffing during Reassessment (48 Staffed, 21 X Staffed today). Confirming with Sara. |
L722: | 1410598808, 1438735105 | Restaffing-Service Ready, Restaffing- Service Ready w/Start Date | Active (+ Staffed when BT 2 is starting and BT 1 is still billing) | Active | X Staffed, or Staffed for a second-BT start | HubSpot already handles the BT 2 case. |
L723: | 1438735107, 1438735106 | Restaffing-New BCBA Service Ready, Restaffing- First Three Days | Active + Staffed | Active | Staffed |   |
L724: | 1344955718, 1136629070, 1315313037 | Paused, Disqualified, Discharged | Inactive | Inactive | X Staffed (Paused) or blank |   |
L725: | closedlost | Closed Lost | not in Sara's list (she wrote "Resigned", which is not a case stage) | Inactive |   | Confirming with Sara. |
L726: | 1383894301, 1383894303, 1383894302, 1332962645 | Prior Service Cleanup, Prior In Process Cleanup, Contact Only Cleanup, Lost in the Shuffle | not in Sara's list | Active |   | 127 cases sit in the cleanup stages today and show as Active. Confirming with Sara whether CR should treat them as active. 11/14 — Danny: skip these four stages entirely. 124 cases are still marked Active and 2 have a CR ID; send nothing to CR for them. |
```

## Old section 10 "Open items": original text without the dated notes

Old location: old guide lines L809-L927 (main tab) [G10], [G10A], [G10B], [G10C], [G10D]  
Superseded by: 06-open-questions.md (open items); 07-decision-log.md (every dated note of this section); 04-btrbt-requirements.md (Active Case Count row replaces the "Active Staffed" draft answer)

Only the text that stood before the first dated note on each line is kept here; the dated notes are quoted in full in 07.

```text
L812: ****10. Open items**
L814: *Agent context [G10] · Use for handoffs, open questions, and resolutions added after the original guide. Check each item’s latest dated note.*
L816: ## **Optidge will do**
L818: *Agent context [G10A] · Use for the five-property keep decision, confirmed BCBA ID fields, and Grad Permit and clinical field follow-ups.*
L823:         -For Cases the Client ID number stores the Central reach Client ID
L824:       - For BCBA and BT/RBT, Employee ID stores the CentralReach Employee ID.
L828: 3.  Feedback continuation, under “10/29 — TO CONFIRM IN PROD TESTING”: Comorbid and Maladaptive use only the main fields. Merge clinical data into the main fields and delete the clinical versions; the feedback does not confirm completion.
L829: 4.  Decide how the Grad Permit marker travels with the BCBA on a case (Sara's request) and tell you where it lands.
L831: 5.  Collect the remaining answers and send you an updated copy of this document.
L841: ****Still open with United Care**
L843: *Agent context [G10B] · Use for client-side questions and later closures, including payors, staffing, Guardian, and clinical fields.*
L845: 1.  Funding source labels: Anthem BCBS, UHC, and payors with no CR label (Pessy is answering).
L848: 4.  Comorbid / Maladaptive answer recorded in the feedback continuation under “10/29 — TO CONFIRM IN PROD TESTING”: only the main fields; clinical merge/deletion is planned, not confirmed complete.
L849: 5.  New Mexico / Virginia: skip for now, per the feedback continuation under “10/29 — TO CONFIRM IN PROD TESTING”.
L854: 10.
L855: 11.
L856: 12.
L857: 13.
L865: ## **For you to confirm****
L870: *Agent context [G10C] · Use for Active Case Load, private-app scopes, and the HubSpot writeback property list.*
L874: 1 What "Active Staffed" is on the CR side (section 6).
L875: **For the MVP, we could store HubSpot’s active case count in a CentralReach employee metadata field.**
L877: The blocker is that[ CentralReach’s public API](https://centralreach.com/resources/api/requests/) has no documented Employee Case Load endpoint, while the assignment data is documented in[ Data Warehouse 2.0](https://community.centralreach.com/s/article/data-warehouse-2-0-care-team-overview), which I don’t believe we currently have access to.
L879: We could manually create an employee metadata field called **“HubSpot Active Case Count”** and have the integration update it from HubSpot’s **# of Active Cases** property. This would display the count in CentralReach; it would not create or update native caseload assignments.
L881: **Next:** Confirm HubSpot should own this count, then create the field and test one employee update.
L883: Active case load location in Central Reach
L885: In Central Reach - **Active Case Load****
L887: ****Profile -> Employee Case Load**
L889: Active Case load is added in Central reach on the employees - 11/13. The integration will fill it from the BT/RBT active_cases_count (# of Active Cases). Display only; it does not change CentralReach's native case load. The field's CR metadata ID and the mapping are still to be added to the integration.
L898: Private-app scopes — 11/06: Danny still requests the integration private app’s scopes, including the sensitive deals scope. The earlier 10/29 continuation reported that the Central Reach Integration app had all scopes listed below; treat that as historical reported status until the actual integration app’s current scope list is confirmed. Zeke - Follow Up.
L901: | :-: | :-: |
L902: | Production - [Private App Link](https://app.hubspot.com/private-apps/50317927/30888870/auth)Sandbox - [Private App Link](https://app.hubspot.com/private-apps/52311591/61797839) | Current Scopes |
L903: |   - ****Note: The HubSpot sandbox does not have sensitive property functionality. However, in sandbox testing, we will still be able to test. Test is needed.**** |  |
L910: 3 Every HubSpot property your integration writes to, so we never archive or rename one under you.
L913: 4 How you want to be told about changes (next section)
L921: ## Dated feedback follow-ups
L923: *Agent context [G10D] · Use for Guardian and staff sync properties, the requested Contact workflow, and older staffing follow-ups.*
```

## Old section 11 "What we can set up for you": original text without the dated notes

Old location: old guide lines L929-L979 (main tab) [G11]  
Superseded by: 01-rules-all-entities.md (create and update gates); 09-hubspot-workflows.md (change signals); 10-architecture-operations.md (monitoring)

The "Triggers follow up" reply is also logged as D-2026-10-22-07.

```text
L929: # **11. What we can set up for you**
L931: *Agent context [G11] · Use for initial and ongoing gates, Contact change signals, test_record handling, and monitoring. Check C14B for the Cleanup exception.*
L933:   - **A change signal, so you don't have to poll.** We can build HubSpot workflows that calls a webhook on your Azure endpoint (or stamp a "CR sync needed" date you watch) when "Entered Client in CR" turns Yes.
L934:   - when the Case stage changes
L935:   - when staffing associations change
L936:   - and when any mapped field changes
L946: Triggers follow up
L950: Yes, the gate is only “Entered in CR,” with no pipeline or stage restriction. Once a record passes the gate, push the full mapped set, then push every mapped field change after that, in any stage. That includes cases going Inactive (Paused, Discharged and so on), since that’s how the Inactive label reaches CR. Treat it as a one-way latch: if someone unticks the box later, keep syncing.
L952: Gate per object:
L954: 1.  Case: enter_in_central_reach contains Yes. It’s a multi-checkbox, so use “contains,” not “equals.”
L955: 2.  BCBA: entered_in_centralreach = Yes.
L956: 3.  BT/RBT: entered_in_centralreach = Yes (shown as “Yes - Active”). We’re confirming with Sara how to handle “Yes - Generic” and “No- Made Inactive.”
L958: Two more things:
L960: 1.  It’s actually 4 objects, not 3. Guardian name and email, and the BCBA personal email, live on Contacts, so watch Contact changes for contacts linked to a gated record.
L961: 2.  Some mapped values change without anyone editing the field: Case Status, Staffing Status, the BCBA/BT name rollups, and association changes (IA BCBA, RE BCBA, BTs). Make sure your change detection catches those. If it can’t, we can have a HubSpot workflow call your endpoint whenever they change.
L963: One gap we’re fixing on our side: some records already in CR were never ticked (for example, 74 active cases with a CR Client ID). We’re asking Sara whether to backfill the box on those or to also treat “has a CR Client ID” as passing the gate. I’ll let you know which.
L971:   - ****A sandbox pass on the label logic. Validate the property-to-label mapping using the six current staffing_status values and blank-value removal behavior in section 7. Pessy’s confirmation that the six labels exist in CR is still pending. The October 22 stage table is historical; do not use it as the integration mapping. Run current HubSpot sandbox validation in 52311591 using** [**[SCURRENT]**](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.0#heading=h.i6i3hcu2x8z2)**.
L972:   - **Monitoring.** A small HubSpot report of records your integration wrote in the last 24 hours (using integration_last_write), so both teams can see the sync is alive.
```

## Main-tab copy of the 10/28 feedback and Sara's answers

Old location: old guide lines L1001-L1033 (main tab) [GH28]  
Superseded by: 07-decision-log.md: D-2026-10-28-01, D-2026-10-28-02, D-2026-10-28-03, D-2026-10-28-04, D-2026-10-28-05, D-2026-10-29-05, D-2026-10-29-02, D-2026-10-29-06, D-2026-10-29-03, D-2026-10-29-01, D-2026-10-29-07

The same messages are quoted from the Change Log tab in 07. This copy is kept because its lines are interleaved differently.

```text
L1001: ###
L1002: **10/28 DANNY’S Feedback!**
L1005: **Design:** looks right. Using the CR ID for ongoing updates also solves the backfill gap (the 74 cases that already have a CR Client ID will sync without the box). A few notes:
L1007: *Agent context [GH28] · Use for the original linked-ID backfill decision, staffing change signals, and Contact workflow request.*
L1009: 1.  Staffing changes: workflows can’t trigger on association labels, but they can on the name fields that update with them (supervising_bcba_name, ia_bcba_name, reassessment_bcba_name, current_primary_bt, current_primary_bt_2). We use those as triggers in production today.
L1010: 2.  Add a 4th ongoing workflow for Contacts (guardian name/email, BCBA personal email). 11/25 — Zeke: no separate Contact workflow is built for the Guardian fields. Finding (read 11/24): the Guardian first name, last name, email and phone are Case property-sync fields (created in production 11/09) and the integration reads them from the Case; a Guardian edit reaches CentralReach through the Case workflow, the hourly poller or the daily sweep. The BCBA personal email is the BCBA's own personal_email (11/23). This replaces the fourth Contact workflow requested in this guide.
L1011: 3.  Keep the CR ID fields you write back out of the triggers too.
L1012: 4.  BCBAs now have employee_id “Employee ID (from CR)” and external_system_id “External System ID”, same names as on BTs, on a “CentralReach IDs” card at the top of
L1015:     10/29 - TO CONFIRM IN PROD TESTING
L1016:     BCBA Overview. FYI, CR’s External System ID is the Workday ID: on BTs, 77 of 79 match workday_id exactly, so for BCBAs you can send workday_id.
L1021: **Sara’s latest answers (I’ll fold these into the guide):**
L1023: 1.  Guardian: the Parent/Guardian contact whose email is used for parent communication.
L1024: 2.  Reassessment: Staffed comes from staffing_status, which already works out the underlying stage.
L1025: 3.  Cleanup stages: leave them out of CR. We’re moving them to Inactive in HubSpot.
L1026: 4.  New Mexico / Virginia: skip for now.
L1027: 5.  Comorbid and Maladaptive: only the main fields. We’re merging the clinical versions in and deleting them before Thursday.
L1028: 6.  d
L1033: **Thursday EOD:** works on our side. Still open with United Care: Pessy confirming the Active / Staffed labels exist in CR, and Sara on BT “Yes - Generic” and “No- Made Inactive”.
```

## Headings and "Agent context" lines of the 10/29 and 10/30 main-tab blocks

Old location: old guide lines L1056, L1058, L1085, L1088 (main tab) [GH29], [GH30]  
Superseded by: 07-decision-log.md: D-2026-10-29-04 (10/29 checklist) and D-2026-10-30-04, D-2026-10-30-03, D-2026-10-30-05, D-2026-10-30-02, D-2026-10-30-01, D-2026-10-30-06 (10/30 message)

The 10/30 text at L1092-L1175 is word for word the same as the Change Log tab text at L1817-L1897, which is quoted in 07; it is not repeated here.

```text
L1056: ### 10/29  - Diff Review Pending Leave For Now -  Final confirm
L1058: *Agent context [GH29] · Use for the sandbox-to-production field checklist and dated notes on what was completed. The checklist describes earlier setup. Verify current sandbox configuration in account 52311591.*
L1085: ### 10/30 Updates - From Danny
L1088: *Agent context [GH30] · Use for the original staffing refresh, Case Status, BCBA full_name, and Grad Permit changes. See G07 and C14B for later staffing decisions.*
```

## Old change-log edit records (what was edited into the guide on November 2 and November 7)

Old location: old guide lines L1539-L1567 (main tab) [GHLOG], L1600-L1608 [C02A] and L1936-L1943 [C02B] (Change Log tab)  
Superseded by: 07-decision-log.md (the decision log replaces the edit records)

```text
L1539: ## Change log — Dated Danny feedback consolidated into sections 1–10
L1541: *Agent context [GHLOG] · Use to trace the November 2 edits to their source feedback and affected guide sections.*
L1543: Updated November 2, 2026. Original dated feedback above is preserved. The 10/29 TO CONFIRM IN PROD TESTING continuation is identified separately; pending items remain pending.
L1545:   - Section 3 — Added the CR-ID ongoing-update confirmation. Source: 10/28 Danny’s Feedback.
L1546:   - Section 3 — Added the Guardian answer, explicitly retaining its “10/29 — TO CONFIRM IN PROD TESTING” source status.
L1547:   - Section 3 — Recorded main Comorbid/Maladaptive fields and planned clinical merge/deletion; no completion asserted. Source: feedback continuation under 10/29 TO CONFIRM.
L1548:   - Section 4 — Added Danny’s five staff-name workflow signals. Source: 10/28.
L1549:   - Sections 4–5 — Added Grad Permit label renames with unchanged IDs and automatic full_name refresh. Source: 10/30.
L1550:   - Section 5 — Recorded BCBA ID-field existence from 10/28; left identity mapping pending production confirmation.
L1551:   - Section 7 — Added exact current staffing values and Danny’s stage mapping; marked the old October 22 table historical. Source: 10/30.
L1552:   - Section 7 — Added 5 AM / 1 PM Eastern updates, unchanged Warm / Cold values and pending label go-live. Source: 10/30.
L1553:   - Sections 8–10 — Recorded dated answers and remaining questions; scopes remain Danny-reported, clinical merge and cleanup move are not marked completed. Source: feedback continuation under 10/29 TO CONFIRM and 10/30.
L1554:   - Section 10 — Listed the production sync-field/workflow checklist as pending final confirmation. Source: 10/29 Diff Review Pending / Leave For Now / Final Confirm.
L1555:   - Section 10 — Recorded the requested fourth Contact workflow and exclusion of CR ID writeback fields from triggers. Source: 10/28. No implementation asserted.
L1557: 11/06 feedback incorporated — reviewed November 7, 2026.
L1559: Sections 2 and 11 — Recorded the 34 archived “Prior” fields as no action and added test_record on all four objects, distinguishing normal processing from deliberate end-to-end tests.
L1561: Sections 3 and 10 — Closed the Guardian question: use the Case’s single Parent/Guardian Contact.
L1563: Sections 5 and 10 — Confirmed BCBA employee_id / external_system_id exist and are empty; CR External System ID uses workday_id, superseding the earlier HubSpot record ID note for BCBA.
L1565: Section 7 — Corrected 97155 to 97151; documented all six CR staffing values, lead-only values, blank staffing labels, previous-label removal and direct staffing_status reads. Recorded Sara’s Restaffing-BCBA AND BT Needed answer, Eastern time for every state, unchanged Warm / Cold Active / Inactive values, and Pessy’s pending CR-label confirmation.
L1567: Section 10 — Renewed Zeke follow-ups for Active Staffed, the actual private-app scope list, all integration-written properties and the five Case property keep/remove decisions. No implementation or production validation is asserted.
L1600: ### Change-log entries from Tab 1 — recorded November 2, 2026
L1602: *Agent context [C02A] · Use for the November 2 summary of sections 4–5 and 7–10, especially names and labels.*
L1604:   - Sections 4–5 — Added Grad Permit label renames with unchanged IDs and automatic full_name refresh. Source: 10/30.
L1605:   - Section 7 — Added exact current staffing values and Danny’s stage mapping; marked the old October 22 table historical. Source: 10/30.
L1606:   - Section 7 — Added 5 AM / 1 PM Eastern updates, unchanged Warm / Cold values and pending label go-live. Source: 10/30.
L1607:   - Sections 8–10 — Recorded dated answers and remaining questions; scopes remain Danny-reported, clinical merge and cleanup move are not marked completed. Source: feedback continuation under 10/29 TO CONFIRM and 10/30.
L1608:   - 11/06 added to the top of the doc
L1936: ### Change-log entries from Tab 1 — recorded November 2, 2026
L1938: *Agent context [C02B] · Use for the November 2 summary of sections 3–5 and 10, including linked-ID backfill and workflow requests.*
L1940:   - Section 3 — Added the CR-ID ongoing-update confirmation. Source: 10/28 Danny’s Feedback.
L1941:   - Section 4 — Added Danny’s five staff-name workflow signals. Source: 10/28.
L1942:   - Section 5 — Recorded BCBA ID-field existence from 10/28; left identity mapping pending production confirmation.
L1943:   - Section 10 — Recorded the requested fourth Contact workflow and exclusion of CR ID writeback fields from triggers. Source: 10/28. No implementation asserted.
```

## Old Change Log tab: title, meta description, section headings and "Agent context" lines

Old location: old guide lines L1572-L1581 and the heading and context lines L1610, L1612, L1630, L1632, L1676, L1678, L1698, L1700, L1705, L1707, L1713, L1715, L1725, L1727, L1740, L1742, L1747, L1749, L1763, L1765, L1811, L1813, L1906, L1908, L1951, L1953  
Superseded by: 07-decision-log.md (rules and index)

```text
L1572: # Change Log
L1574: ## Meta description
L1576: [*Agent context*](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.yt4axx5fffdf) *[C00] · Use this tab for dated source feedback and production verification. Start with the most recent applicable entry.*
L1580: Consolidated place where all of the feedback from Danny, Sarah, or the UnitedCare ABA client lives. Most recent updates are appended to the top of this document.
L1581: All New information goes here for storage and then is added in Tab 1 where needed.
L1610: ## 11/19 — Updates from United Care
L1612: Agent context [C19] · The 11/19 United Care communication, recorded 11/20 with Zeke's check of the CentralReach All Employees label list. The summary and the rules that win are in the integration tab [G19].
L1630: ## 11/18 — Updates from Danny
L1632: *Agent context [C18] · Use for Danny's original 11/18 message to Sara: the temporary External System ID plan, the Workday ID alerts and seven open questions. The summary is in the integration tab [G18].*
L1676: ## 11/17 — Updates from Danny
L1678: *Agent context [C17] · Use for Danny's original 11/17 Workday ID answer and the read-only checks made the same day. The decisions are in the integration tab [G17].*
L1698: ## 11/14 — Updates from Danny
L1700: *Agent context [C14] · Use for the latest documented production sweep, decisions, first-run counts, and scope notes.*
L1705: ### 1. Field check: all good
L1707: *Agent context [C14A] · Use for production field existence, option values, and protection of writeback properties.*
L1713: ### 2. Decisions on the open items
L1715: *Agent context [C14B] · Use for six staffing labels, four Cleanup IDs, linked BT updates without deactivation, and main clinical fields.*
L1725: ### 3. What to expect on the first run
L1727: *Agent context [C14C] · Use for the production counts at the time of the sweep, linked records without entry flags, and test-record counts.*
L1740: ### 4. New since 11/06, no impact on you
L1742: *Agent context [C14D] · Use for the Apploi-created BT/RBT records and the new properties discussed in the November 14 sweep.*
L1747: ### 5. Scopes
L1749: *Agent context [C14E] · Use for the production app scope report, owners.read follow-up, and conditional schema reads.*
L1763: ## 11/06 — Updates from Danny
L1765: *Agent context [C06] · Use for the original November 6 staffing, Guardian, BCBA ID, and test-record corrections. Check C14 for later decisions.*
L1811: ## 10/30 — Updates from Danny
L1813: *Agent context [C30] · Use for the original stage mapping and schedule notes. Check C06 and C14B before applying staffing guidance.*
L1906: ### 10/29 - TO CONFIRM IN PROD TESTING
L1908: *Agent context [C29] · Use for the dated production-testing follow-up and Sara’s answers. Check C14 for later production decisions.*
L1951: 10/28 — Danny’s Feedback
L1953: *Agent context [C28] · Use for the original CR-ID backfill, staffing signals, Contact workflow request, and writeback-loop guidance.*
```

## Stray characters in the old guide

Old location: old guide lines L1028 (main tab) and L1926 (Change Log tab)  
Superseded by: nothing; kept so that no line of the old guide is lost

A single letter typed as a sixth list item under "Sara's latest answers".

```text
L1028: 6.  d
L1926: d
```

