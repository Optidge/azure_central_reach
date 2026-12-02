# Archive of the old guide, part D: old guide lines that no other piece carried

> Index: 00-start-here.md. Current as of 2026-12-02 (latest decision D-2026-12-02-25).

Lines of the old guide (Version 2.0) that the drafters of the rewritten guide reported as not placed anywhere, 27 lines in all, and two more found by the review of 2026-11-26 (L520, second sentence, and L660). They are kept verbatim here so that nothing of the old guide is lost. Nothing on this page is a requirement: where a line still says something current, the block names the piece that holds the current statement. Rules of the archive are in 11-archive.md.

Text is from the old guide text pull (2,148 lines); each line keeps its old line number. Only export escape characters were removed. A line of the old guide that held an email address, a record ID of a person, a Workday ID value or a street address would show "[removed]" in its place; none of the lines below held one.

## Archived blocks

| Block | Old location | Superseded by |
|---|---|---|
| Old "Agent context" lines of sections 1 and 2, the appendix, the sandbox and saved-workflow sections and the repository tab | old guide lines L479, L494, L983, L1199, L1203, L1248, L1256, L1270, L1281, L1316, L1354, L1388, L1421, L1454, L1483, L1515 (main tab) and L2138, L2145 (Github Repo & Azure tab) [G01], [G02], [GAPP], [S00], [SCURRENT], [S01], [SREG], [SENR], [W1] to [W6], [SWEB], [SBOUND], [R01], [R02] | 00-start-here.md (index of the pieces); the content each line pointed to is in 08a-reference-ids.md, 08c-reference-option-values-api-rules.md, 09-hubspot-workflows.md and 10-architecture-operations.md |
| Old API rule 6: the Care Coordinator read from the record owner | old guide line L516 (main tab, section 2 "API rules", rule 6), the rule text before the 11/23 note at L518 | 08c-reference-option-values-api-rules.md, HubSpot API rule 6 (the Care Coordinator is read from workflow-kept properties, not from the record owner); decision D-2026-11-23-14 |
| Old introduction of the sandbox ID crosswalk and the format note of the saved workflow section | old guide lines L1205 (main tab, "Current sandbox configuration and ID crosswalk") and L1252 (main tab, saved sandbox workflows) | 08a-reference-ids.md (object type and association tables, production and sandbox columns, checked against the live reads of 2026-11-25); 09-hubspot-workflows.md, "The six saved workflow definitions of 2026-10-27" |
| Old Change detection tab and Lucid tab: statements about the state of the design at the time | old guide lines L1989, L1994, L2096, L2099, L2126 (Change detection Architecture tab) and L2130 (Lucid tab) | 10-architecture-operations.md ("Operating state", "How a change in HubSpot reaches CentralReach", "Tests the design requires before production"); 09-hubspot-workflows.md (the sandbox workflows that exist); 01-rules-all-entities.md (Contact changes and synced fields) |
| Old API rule 8: the exception for the "F" twins | old guide line L520 (main tab, section 2 "API rules", rule 8), second sentence | 08c-reference-option-values-api-rules.md, HubSpot API rule 8; old guide L371 (Auth Period row: "Exclude upcoming-auth _f fields") |
| Old section 6 count on the BT/RBT Employee ID | old guide line L660 (main tab, section 6, row "Employee ID") | 04-btrbt-requirements.md, BT-F-017 (the rule); the count of filled values is not carried |

## Old "Agent context" lines of sections 1 and 2, the appendix, the sandbox and saved-workflow sections and the repository tab

Old location: old guide lines L479, L494, L983, L1199, L1203, L1248, L1256, L1270, L1281, L1316, L1354, L1388, L1421, L1454, L1483, L1515 (main tab) and L2138, L2145 (Github Repo & Azure tab) [G01], [G02], [GAPP], [S00], [SCURRENT], [S01], [SREG], [SENR], [W1] to [W6], [SWEB], [SBOUND], [R01], [R02]  
Superseded by: 00-start-here.md (index of the pieces); the content each line pointed to is in 08a-reference-ids.md, 08c-reference-option-values-api-rules.md, 09-hubspot-workflows.md and 10-architecture-operations.md

These lines were routing notes for automated readers and carry no requirement. In L1203 the sentence "Zeke is currently creating the workflows in this account" is no longer current: the sandbox workflows that exist are listed in 09-hubspot-workflows.md. The other eight context lines of these sections were already archived: L582 in 11c-archive-superseded-row-wording-case.md, and L687, L814, L818, L843, L870, L923 and L931 in 11b-archive-retired-tables-and-old-open-items.md.

```text
L479: *Agent context [G01] · Use for production object type IDs and CRM API paths. Use* [*[SCURRENT]*](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.0#heading=h.i6i3hcu2x8z2) *for sandbox 52311591 object and association IDs.*
L494: *Agent context [G02] · Use for permissions, sensitive fields, API write constraints, internal option values, and owner lookup.*
L983: *Agent context [GAPP] · Use for exact HubSpot stored values where labels differ, including Warm/Cold and the entry-property options.*
L1199: *Agent context [S00] · Use for the October 27 saved sandbox workflow snapshot. Start with the register and check the implementation boundaries.*
L1203: *Agent context [SCURRENT] · HubSpot sandbox 52311591 is the active integration sandbox. Zeke is currently creating the workflows in this account. Use its values for sandbox configuration and test the entity requirements here first. The sandbox private app token and webhook signing client secret have been updated.*
L1248: *Agent context [S01] · Use to identify the snapshot date, sandbox account, and scope of the saved workflow definitions. These six saved definitions are historical evidence from 50850427. Current workflow creation is in 52311591.*
L1256: *Agent context [SREG] · Use to locate W1–W6 by object, workflow ID, revision, enabled state, and re-enrollment settings. The register below belongs to historical sandbox 50850427. Zeke is creating the current workflows in 52311591.*
L1270: *Agent context [SENR] · Use for known/unknown event groups and manual, automatic, and repeat enrollment behavior.*
L1281: *Agent context [W1] · Use for Case refresh triggers and the branch requiring an existing CR Client ID before webhook delivery. Historical workflow in 50850427. For current sandbox 52311591, see* [*[SCURRENT]*](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.0#heading=h.i6i3hcu2x8z2)*.*
L1316: *Agent context [W2] · Use for BT/RBT refresh triggers, the CR Employee ID branch, and overlap with W5. Historical workflow in 50850427. For current sandbox 52311591, see* [*[SCURRENT]*](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.0#heading=h.i6i3hcu2x8z2)*.*
L1354: *Agent context [W3] · Use for BCBA refresh triggers and the branch requiring an existing CR Employee ID. Historical workflow in 50850427. For current sandbox 52311591, see* [*[SCURRENT]*](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.0#heading=h.i6i3hcu2x8z2)*.*
L1388: *Agent context [W4] · Use for the Case entry-property event and direct sandbox webhook. Check G11 for intended eligibility. Historical workflow in 50850427. For current sandbox 52311591, see* [*[SCURRENT]*](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.0#heading=h.i6i3hcu2x8z2)*.*
L1421: *Agent context [W5] · Use for the BT/RBT entry-property event, direct webhook, and duplicate-notification scenario with W2. Historical workflow in 50850427. For current sandbox 52311591, see* [*[SCURRENT]*](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.0#heading=h.i6i3hcu2x8z2)*.*
L1454: *Agent context [W6] · Use for the BCBA entry-property event and direct sandbox webhook. Check G11 for intended eligibility. Historical workflow in 50850427. For current sandbox 52311591, see* [*[SCURRENT]*](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.0#heading=h.i6i3hcu2x8z2)*.*
L1483: *Agent context [SWEB] · Use for the configured endpoint, ID-only request body, and sandbox object type IDs. The endpoint and payload below are a snapshot of 50850427. For new workflows in 52311591, use the current sandbox object types in [SCURRENT]. The sandbox private app token and webhook signing client secret have been updated. Test webhook delivery to the sandbox receiver and verify signature acceptance during the sandbox run.*
L1515: *Agent context [SBOUND] · Use for the distinction between saved workflow configuration and runtime evidence, including test segments and duplicate events. This evidence covers 50850427. Verify the workflows and runtime behavior separately in current sandbox 52311591.*
L2138: [*Agent context*](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.yt4axx5fffdf) *[R01] · Use the link above to inspect implementation, configuration, and tests. Identify the branch or commit relevant to the question.*
L2145: *Agent context [R02] · Use the link above to inspect deployed configuration, monitoring, or execution evidence in the relevant Azure environment.*
```

## Old API rule 6: the Care Coordinator read from the record owner

Old location: old guide line L516 (main tab, section 2 "API rules", rule 6), the rule text before the 11/23 note at L518  
Superseded by: 08c-reference-option-values-api-rules.md, HubSpot API rule 6 (the Care Coordinator is read from workflow-kept properties, not from the record owner); decision D-2026-11-23-14

The 11/23 note that replaced this rule (L518) is quoted in the decision log.

```text
L516: 6.  **Care Coordinator is the Case owner.** hubspot_owner_id holds an owner ID. Resolve it to a name and email with GET /crm/v3/owners/{id}
```

## Old introduction of the sandbox ID crosswalk and the format note of the saved workflow section

Old location: old guide lines L1205 (main tab, "Current sandbox configuration and ID crosswalk") and L1252 (main tab, saved sandbox workflows)  
Superseded by: 08a-reference-ids.md (object type and association tables, production and sandbox columns, checked against the live reads of 2026-11-25); 09-hubspot-workflows.md, "The six saved workflow definitions of 2026-10-27"

L1205: the sandbox values and the statement that they differ from production are restated in 08a. The caveats of the old crosswalk (production not queried live, not a complete audit, no proof of workflow deployment) describe the read of November 16 and are not restated. L1252 describes the format of the old document.

```text
L1205: This table lists confirmed differences from production account 50317927 as documented in this guide. Sandbox values were retrieved on November 16, 2026. The comparison used documented production values. It covers object types and directional associations with confirmed differences. Pipeline and stage IDs have been verified in sandbox 52311591. Use the verified sandbox values for configuration and testing. Production was not queried live. Matching values and values without a documented production counterpart are omitted; this is not a complete property or CentralReach metadata audit. This crosswalk does not certify workflow deployment or runtime processing.
L1252: Markdown with consistent CSV-style row/column tables for inclusion in a Google Doc. These are readable saved workflow definitions, not an executable import file. All six definitions were freshly retrieved; no workflow or record was changed.
```

## Old Change detection tab and Lucid tab: statements about the state of the design at the time

Old location: old guide lines L1989, L1994, L2096, L2099, L2126 (Change detection Architecture tab) and L2130 (Lucid tab)  
Superseded by: 10-architecture-operations.md ("Operating state", "How a change in HubSpot reaches CentralReach", "Tests the design requires before production"); 09-hubspot-workflows.md (the sandbox workflows that exist); 01-rules-all-entities.md (Contact changes and synced fields)

These lines describe the design as planned and not yet built ("remain to be tested", "inactive drafts", "have not been created or deployed"). The dated notes of the same tab (L2098 and L2100 to L2108) are quoted in the decision log.

```text
L1989: 11/01 UPDATE TO THE CURRENT VERSION OF THE INTEGRATION
L1994: **One Azure comparison process, two ways to start it.** Agreed design direction for Cases, BCBAs, and BT/RBTs; implementation and coverage remain to be tested.
L2096:   - **Sandbox first.** Create three ongoing-update workflows as inactive drafts, then test. No production rollout is authorized. Zeke is currently creating the workflows in HubSpot sandbox 52311591. Use [[SCURRENT]](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.0#heading=h.i6i3hcu2x8z2) for its object and directional association IDs.
L2099:   - **Contact-derived data:** intended end state is Guardian and BCBA personal-contact values exposed through Case Property sync fields. Their existence, source associations, and event behavior still need verification. Read them only; do not write synced destinations. Retain direct related-record retrieval where those fields do not supply the required data.
L2126: *Only documentation has been updated. These workflows and Azure changes have not been created or deployed by Breeze.*
L2130:  11/01 UPDATE TO THE CURRENT VERSION OF THE INTEGRATION
```

## Old API rule 8: the exception for the "F" twins

Old location: old guide line L520 (main tab, section 2 "API rules", rule 8), second sentence  
Superseded by: 08c-reference-option-values-api-rules.md, HubSpot API rule 8; old guide L371 (Auth Period row: "Exclude upcoming-auth _f fields")

The first two sentences of the rule are carried in 08c. Only the sentence below was not carried.

```text
L520: Map the plain field unless Sara wants CR to see the next auth early.
```

## Old section 6 count on the BT/RBT Employee ID

Old location: old guide line L660 (main tab, section 6, row "Employee ID")  
Superseded by: 04-btrbt-requirements.md, BT-F-017 (the rule). The count "(6 filled)" was a count at the time and is not carried as a current fact.

```text
L660: | Employee ID | CR to HS | BT/RBT | employee_id "Employee ID (from CR)" (6 filled). | string |
```
