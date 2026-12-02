# Archive of superseded row wording: BT/RBT requirements and the rules for every entity

> Index: 00-start-here.md. Current as of 2026-12-02 (latest decision D-2026-12-02-25).

Older wording that sat inside requirement rows of the old guide (Version 2.0), in front of the dated notes that replaced it. It is kept here verbatim so that nothing is lost and so that it does not sit beside the current rule. Text is from the old guide text pull (2,148 lines); each block keeps its old line number and names the requirement row it belonged to. Export escape characters and table formatting marks were removed, links to other headings of the old document were reduced to their link text, and one comment link was replaced with "[comment link removed]"; nothing else was changed. A " | " marks the boundary between two cells of the old table row. Nothing on this page is a current requirement: the current rules are in 01-rules-all-entities.md, 04-btrbt-requirements.md and 05-labels.md, and the dated notes are quoted in 07-decision-log.md.

## Archived blocks

| Block | Old location | Current rule |
|---|---|---|
| L321: Entity requirements, introduction | old guide line L321 | 01-rules-all-entities.md: ALL-R-040 |
| L332: CentralReach required create fields, row "Employee · ContactForm" | old guide line L332 | 04-btrbt-requirements.md: BT-F-001 |
| L333: CentralReach required create fields, row "Employee · ExternalSystemId" | old guide line L333 | 04-btrbt-requirements.md: BT-F-002, BT-R-012, BT-R-019 |
| L334: CentralReach required create fields, row "Employee · FirstName" | old guide line L334 | 04-btrbt-requirements.md: BT-F-003 |
| L335: CentralReach required create fields, row "Employee · LastName" | old guide line L335 | 04-btrbt-requirements.md: BT-F-004 |
| L336: CentralReach required create fields, row "Employee · PrimaryEmail" | old guide line L336 | 01-rules-all-entities.md: ALL-R-032 |
| L337: CentralReach required create fields, row "Employee · DateOfBirth" | old guide line L337 | 01-rules-all-entities.md: ALL-R-033, ALL-R-034, ALL-R-035 |
| L341: CentralReach required create fields, row "Client · DateOfBirth" | old guide line L341 | 01-rules-all-entities.md: ALL-R-036 |
| L439: BT/RBT requirements, row "External System ID · HS → CR" | old guide line L439 | 04-btrbt-requirements.md: BT-F-002 |
| L445: BT/RBT requirements, row "Active Case Load" | old guide line L445 | 04-btrbt-requirements.md: BT-F-015 |
| L446: BT/RBT requirements, row "Labels · State" | old guide line L446 | 05c-btrbt-labels.md |
| L449: BT/RBT requirements, row "Production workflows · To create" | old guide line L449 | 04-btrbt-requirements.md: BT-R-003 |
| L450: BT/RBT requirements, row "Sandbox requirements" | old guide line L450 | 04-btrbt-requirements.md: BT-R-002 and BT-F-015 |
| L466: Contact requirements, row "Production workflow · To create" | old guide line L466 | 01-rules-all-entities.md: ALL-R-010 |
| L659: Section 6 BT/RBT, row "Trigger / status" | old guide line L659 | 04-btrbt-requirements.md: BT-R-003, BT-R-004, BT-R-005 |
| L661: Section 6 BT/RBT, row "External System ID" | old guide line L661 | 04-btrbt-requirements.md: BT-F-002 |
| L667: Section 6 BT/RBT, row "Active Staffed" | old guide line L667 | 04-btrbt-requirements.md: BT-F-015 |
| L785: Section 9 BT dashboard labels, row "CO / NY / NJ Employee" | old guide line L785 | 05c-btrbt-labels.md |
| Rewritten-guide wording replaced on 2026-11-26 and 2026-12-02 (rules for every entity, BT/RBT rows, 08a and 08b lines) | guide-v3 as it stood on 2026-11-26 | the row or line named in each block (last section of this file) |
| Section headings, "Agent context" lines and table header rows of the sections restated in pieces 01 and 04 | old guide lines L307, L309, L311-L313, L317, L319, L329-L331, L428, L430, L432-L434, L458-L460, L652, L654, L656-L658, L778, L780, L782-L784 | 01-rules-all-entities.md and 04-btrbt-requirements.md |

## L321: Entity requirements, introduction (text before the 2026-11-24 label removal rule)

Old location: old guide line L321 (main tab, "Entity requirements") [GER]  
Superseded by: 01-rules-all-entities.md: ALL-R-040 (label removal rule, which replaces "Confirm removal rules ... leaves removal after source changes open"); ALL-R-028 (production workflows are deployed from the sandbox, which replaces "The production workflows still need to be created"); ALL-R-012, ALL-R-043, ALL-R-050, ALL-R-054 restate the sentences still in force  
The dated note that follows this text in the old guide is logged as D-2026-11-24-13.

```text
L321: Field and label mappings run from HubSpot to CentralReach unless marked CR → HS. CentralReach target IDs appear where the guide records them. The production workflows still need to be created. See the [Workflow register] and W1–W6 for the documented Case, BCBA and BT/RBT workflow structure. The Case History Log (2-52798305) is outside the mapping. Confirm removal rules where the guide specifies which state, service location, funding, role, licensure, or credentialing labels to apply but leaves removal after source changes open. Test these requirements first in HubSpot sandbox 52311591. Use the same mapped HubSpot property names and stored values, field and label mappings, and business rules and exclusions for each entity. See the Case requirements for the sandbox insurance inventory finding. The production object and association IDs in these tables apply to production account 50317927. Use each table’s sandbox row and [SCURRENT] for sandbox-specific IDs and workflow checks. W1–W6 document the older 50850427 workflow configuration.
```

## L332: CentralReach required create fields, row "Employee · ContactForm" (text before the 2026-11-24 note)

Old location: old guide line L332 (main tab, "CentralReach required create fields") [GER-REQ]  
Superseded by: 04-btrbt-requirements.md: BT-F-001 (a Colorado-only BT/RBT now gets the form "RBT CO"); the BCBA form is in 03-bcba-requirements.md  
The dated note is logged as D-2026-11-24-14.

```text
L332: Employee · ContactForm | Set by the integration, not a HubSpot property. BCBA: Admin. BT/RBT: Behavior Technician NY. | Covered. Sent on every employee create.
```

## L333: CentralReach required create fields, row "Employee · ExternalSystemId" (text before the 2026-11-17 note of Zeke)

Old location: old guide line L333 (main tab, "CentralReach required create fields") [GER-REQ]  
Superseded by: 04-btrbt-requirements.md: BT-F-002, BT-R-012, BT-R-019 (a blank workday_id is no longer held or failed: the record is created with a temporary ID); the BCBA rows are in 03-bcba-requirements.md  
The dated notes are logged as D-2026-11-17-13 (the hold, superseded), D-2026-11-17-02, D-2026-11-23-09 and D-2026-11-24-07.

```text
L333: Employee · ExternalSystemId | workday_id (BCBA and BT/RBT) | Required. Checked before the create. Planned (11/17 — Danny): a record with a blank workday_id is held, not failed: it is not created, last_sync_status shows waiting, and it syncs once the Workday ID is filled. Code today fails the record with a sync error instead; the hold is not built yet. Set on create only. CR rejects an update that sends a different External System ID (400, tested 11/16 on employee 5324521), so updates send the ID CR already holds.
```

## L334: CentralReach required create fields, row "Employee · FirstName" (text before the 2026-11-24 finding)

Old location: old guide line L334 (main tab, "CentralReach required create fields") [GER-REQ]  
Superseded by: 04-btrbt-requirements.md: BT-F-003; 01-rules-all-entities.md: ALL-R-031 ("Code today splits ..." is history: built)  
The finding is logged as D-2026-11-24-07.

```text
L334: Employee · FirstName | first_name (BCBA and BT/RBT) | Guide source: first_name. Code today splits bcba_name / bt_name on the first space; this changes in the employee mapping slice. A record with a blank name is not sent.
```

## L335: CentralReach required create fields, row "Employee · LastName" (text before the 2026-11-24 finding)

Old location: old guide line L335 (main tab, "CentralReach required create fields") [GER-REQ]  
Superseded by: 04-btrbt-requirements.md: BT-F-004; 01-rules-all-entities.md: ALL-R-031 ("Code today sends ..." is history: built)  
The finding is logged as D-2026-11-24-07.

```text
L335: Employee · LastName | last_name (BCBA and BT/RBT) | Guide source: last_name. Code today sends everything after the first word of bcba_name / bt_name, so a one-word name sends no last name and CR rejects the create. This changes in the employee mapping slice.
```

## L336: CentralReach required create fields, row "Employee · PrimaryEmail" (text before the 2026-11-21 note)

Old location: old guide line L336 (main tab, "CentralReach required create fields") [GER-REQ]  
Superseded by: 01-rules-all-entities.md: ALL-R-032 (blank or malformed email is an error before the create; on an update a filled email is sent and a blank sends back the email CentralReach holds); 04-btrbt-requirements.md: BT-F-005; the BCBA email source is in 03-bcba-requirements.md  
The dated notes are logged as D-2026-11-21-01 and D-2026-11-24-07.

```text
L336: Employee · PrimaryEmail | BCBA: ucaba_email_address. BT/RBT: email. | BT/RBT is mapped. BCBA: code today reads work_email, not ucaba_email_address; this changes in the employee mapping slice. Not checked before the create today: when it is blank, CR rejects the create and the code saves the record as blocked, which the failures report does not list. Planned: a blank email is checked before the create and the record shows a sync error (last_sync_status = error). Updates send the email CR already holds; whether CR accepts a changed email by API is not tested.
```

## L337: CentralReach required create fields, row "Employee · DateOfBirth" (text before the 2026-11-21 note)

Old location: old guide line L337 (main tab, "CentralReach required create fields") [GER-REQ]  
Superseded by: 01-rules-all-entities.md: ALL-R-033, ALL-R-034, ALL-R-035; 04-btrbt-requirements.md: BT-F-006; the BCBA date of birth (its own text field, not a property sync) is in 03-bcba-requirements.md  
The dated notes are logged as D-2026-11-21-02, D-2026-11-23-10, D-2026-11-23-11, D-2026-11-24-15, D-2026-11-24-16, D-2026-11-24-17 and D-2026-11-24-18.

```text
L337: Employee · DateOfBirth | date_of_birth (BCBA and BT/RBT) | Mapped. Open item with Danny. When date_of_birth is blank, the create sends the placeholder 01/01/2000 so the create is not blocked; an update never sends the placeholder. Sandbox: Zeke fills test values. BT/RBT date_of_birth is a property sync from the associated Contact's date of birth. Production: the BCBA object (2-48354212) has no date_of_birth property yet; Zeke will create it as the same property sync.
```

## L341: CentralReach required create fields, row "Client · DateOfBirth" (text before the 2026-11-23 note)

Old location: old guide line L341 (main tab, "CentralReach required create fields") [GER-REQ]  
Superseded by: 01-rules-all-entities.md: ALL-R-036 (core-field send-back on a client update); the client date of birth row is in 02-case-requirements.md (a blank phi_date_of_birth is now checked before the create, which replaces "Not checked before the create")  
The dated notes are logged as D-2026-11-23-12 and D-2026-11-24-19.

```text
L341: Client · DateOfBirth | phi_date_of_birth | Mapped. Not checked before the create: when it is blank, CR rejects the create. No placeholder is used for clients.
```

## L439: BT/RBT requirements, row "External System ID · HS → CR" (text before the 2026-11-16 note)

Old location: old guide line L439 (main tab, "BT/RBT / CentralReach Employee requirements") [GER-BT]  
Superseded by: 04-btrbt-requirements.md: BT-F-002 (workday_id is sent to CentralReach) and BT-F-021 (HubSpot external_system_id is not read)  
The dated notes are logged as D-2026-11-16-05, D-2026-11-17-13, D-2026-11-17-02 and D-2026-11-23-09.

```text
L439: External System ID · HS → CR | workday_id | Section 6 lists BT/RBT external_system_id as CR → HS. The 10/29 feedback also describes CR External System ID as the Workday ID and reports that most BT values match workday_id.
```

## L445: BT/RBT requirements, row "Active Case Load" (text before the 2026-11-16 note)

Old location: old guide line L445 (main tab, "BT/RBT / CentralReach Employee requirements") [GER-BT]  
Superseded by: 04-btrbt-requirements.md: BT-F-015 (the field is Active Case Count, 147882, and the mapping is built)  
The dated note is logged as D-2026-11-16-06.

```text
L445: Active Case Load | active_cases_count | CR Employee metadata field Active Case Load was created on 11/13. Add its CR metadata ID and wire the display-only mapping.
```

## L446: BT/RBT requirements, row "Labels · State" (text before the 2026-11-23 note)

Old location: old guide line L446 (main tab, "BT/RBT / CentralReach Employee requirements") [GER-BT]  
Superseded by: 05c-btrbt-labels.md (BT/RBT state labels; "Skip New Mexico and Virginia for now" is replaced by: NM Employee and VA Employee exist in CentralReach and are not sent yet)  
A label row: the current rule is in 05c-btrbt-labels.md. Archived here so the wording is not lost. The dated note is logged as D-2026-11-23-03.

```text
L446: Labels · State | location | Colorado → CO Employee. New York → NY Employee. New Jersey → NJ Employee. Apply one employee-state label per eligible Work State. Skip New Mexico and Virginia for now.
```

## L449: BT/RBT requirements, row "Production workflows · To create" (text before the 2026-11-23 note)

Old location: old guide line L449 (main tab, "BT/RBT / CentralReach Employee requirements") [GER-BT]  
Superseded by: 04-btrbt-requirements.md: BT-R-003 (the create path enforces Yes), BT-R-024 (duplicate-safe processing), BT-R-025 (triggers kept in HubSpot), BT-R-026 (Contact-synced fields), BT-R-027 (production workflows are deployed from the sandbox); 09-hubspot-workflows.md (W2 and W5)  
The dated notes are logged as D-2026-11-23-28 and D-2026-11-24-39.

```text
L449: Production workflows · To create | BT/RBT initial and ongoing workflows | Create the production BT/RBT entry and linked-record refresh workflows using [W5] and [W2] as structure. Cover all mapped fields and labels under Requirements 1–2. The [W2] sandbox snapshot does not establish complete mapped-field coverage. Examples absent from its saved trigger list include gender, state_home and active_cases_count. [W2] and [W5] can both signal an entry-property change on a linked record. Verify duplicate-safe processing and associated Contact mirror-field propagation. The saved entry workflow watches known/unknown changes and does not enforce Yes itself. Ensure the create path enforces the Yes requirement. W2 and W5 were captured in 50850427. Use [[SCURRENT]] for the BT/RBT object type and association IDs in sandbox 52311591.
```

## L450: BT/RBT requirements, row "Sandbox requirements" (one superseded sentence)

Old location: old guide line L450 (main tab, "BT/RBT / CentralReach Employee requirements") [GER-BT]  
Superseded by: 04-btrbt-requirements.md: BT-R-002 and BT-F-015 (the Active Case Count mapping is built, so it is tested now)  
The rest of the row is restated in BT-R-002.

```text
L450: Include Active Case Load once its pending mapping is wired.
```

## L466: Contact requirements, row "Production workflow · To create" (text before the 2026-11-25 note)

Old location: old guide line L466 (main tab, "Contact requirements for linked records") [GER-CONTACT]  
Superseded by: 01-rules-all-entities.md: ALL-R-010; 04-btrbt-requirements.md: BT-R-026 (no separate Contact workflow is built; Contact-synced staff fields reach CentralReach through the employee workflow, the poller or the daily sweep)  
The dated notes are logged as D-2026-11-25-020 and D-2026-11-24-38. The Guardian and BCBA parts of this row belong to 02-case-requirements.md and 03-bcba-requirements.md.

```text
L466: Production workflow · To create | Contact ongoing workflow | Create the requested production Contact change workflow for Guardian name/email and BCBA personal email. Include Guardian phone and verify propagation of changes to mapped Contact-synced staff fields under Requirement 2. The six documented sandbox workflows cover Case, BCBA and BT/RBT. The Contact workflow and its production routing need to be built and verified. The six-workflow evidence is from 50850427. Current sandbox workflow work is in 52311591.
```

## L659: Section 6 BT/RBT, row "Trigger / status" (text before the 2026-11-14 note)

Old location: old guide line L659 (main tab, "6. BT/RBT") [G06]  
Superseded by: 04-btrbt-requirements.md: BT-R-003, BT-R-004, BT-R-005 (the integration never deactivates anyone in CentralReach, so it never sets No- Made Inactive)  
The dated note is logged as D-2026-11-14-05.

```text
L659: Trigger / status | HS to CR | BT/RBT | entered_in_centralreach "Entered in Central Reach": "Yes - Active" (value Yes), Yes - Generic, No- Made Inactive. Our deactivation alerts watch for staff setting No- Made Inactive after a BT leaves every case; if your sync deactivates BTs in CR, it should set this value so those alerts stop.
```

## L661: Section 6 BT/RBT, row "External System ID" (direction cell and text before the 2026-11-16 note)

Old location: old guide line L661 (main tab, "6. BT/RBT") [G06]  
Superseded by: 04-btrbt-requirements.md: BT-F-002 (workday_id goes from HubSpot to CentralReach) and BT-F-021; 01-rules-all-entities.md: ALL-R-009 (the write-back question). The direction "CR to HS" in this row is stale (D-2026-11-25-066)  
The dated note is logged as D-2026-11-16-07.

```text
L661: External System ID | CR to HS | BT/RBT | external_system_id (79 filled).
```

## L667: Section 6 BT/RBT, row "Active Staffed" (text before the 2026-11-13 note, and the comment link at the end)

Old location: old guide line L667 (main tab, "6. BT/RBT") [G06]  
Superseded by: 04-btrbt-requirements.md: BT-F-015 (the question is answered: the CentralReach field is Active Case Count, 147882)  
The dated notes are logged as D-2026-11-13-01, D-2026-11-16-06 and D-2026-11-24-46. The comment link held a discussion ID and was replaced.

```text
L667: Active Staffed | HS to CR | BT/RBT | The sheet maps this to "Case Count"; the HubSpot field is active_cases_count "# of Active Cases". Question for you, Zeke: what is "Active Staffed" on the CR side (a yes/no field, a number, or a label)? Once we know, we can tell you the exact rule.
L667: Answer [comment link removed]
```

## L785: Section 9 BT dashboard labels, row "CO / NY / NJ Employee" (text before the 2026-11-23 note)

Old location: old guide line L785 (main tab, "9. BT dashboard labels") [G09]  
Superseded by: 05c-btrbt-labels.md (BT/RBT state labels; "skip for now" is replaced by: NM Employee and VA Employee exist in CentralReach and are not sent yet)  
A label row: the current rule is in 05c-btrbt-labels.md. Archived here so the wording is not lost. The dated note is logged as D-2026-11-23-03; the 10/29 answer as D-2026-10-29-03.

```text
L785: CO / NY / NJ Employee | location on BT/RBT (checkbox, multi-value) | Feedback continuation, under “10/29 — TO CONFIRM IN PROD TESTING”: New Mexico / Virginia — skip for now.
```

## Section headings, "Agent context" lines and table header rows of the sections restated in pieces 01 and 04

Old location: old guide lines L307, L309, L311-L313, L317, L319, L329-L331, L428, L430, L432-L434, L458-L460, L652, L654, L656-L658, L778, L780, L782-L784 (main tab) [GBR], [GER], [GER-BT], [G06], [G09]  
Superseded by: 01-rules-all-entities.md and 04-btrbt-requirements.md (new headings and the ten-column requirement tables); 00-start-here.md (index of the pieces)  
These lines carry no requirement. The headings and context lines L323, L325, L454 and L456 are in 11c-archive-superseded-row-wording-bcba.md; L286-L296 are in 11a-archive-old-index-and-reading-conventions.md.

```text
L307: # Business rules
L309: Agent context [GBR] · Use for the HubSpot-to-CentralReach create and update rules, including the four Case Cleanup-stage exclusions.
L311: | | |
L312: | :-: | :-: |
L313: | Requirement | Business rule |
L317: ## Entity requirements
L319: Agent context [GER] · Use for field mappings, association IDs, dashboard labels, exclusions and pending production setup by entity.
L329: | | | |
L330: | :-: | :-: | :-: |
L331: | CentralReach required field | HubSpot property, value or ID | Coverage and status |
L428: ### BT/RBT / CentralReach Employee requirements
L430: Agent context [GER-BT] · Read [G01], [G04], [G06], [G09], [G10], [G11], [GAPP] and the 11/14 decisions [C14B] for source details. For sandbox object and association IDs, use [[SCURRENT]].
L432: | | | |
L433: | :-: | :-: | :-: |
L434: | Requirement | HubSpot property, value or ID | Mapping rule and status |
L458: | | | |
L459: | :-: | :-: | :-: |
L460: | Requirement | HubSpot property, value or ID | Mapping rule and status |
L652: # 6. BT/RBT
L654: Agent context [G06] · Use for the BT/RBT field map, linked employee behavior, and the Active Case Load metadata field.
L656: | | | | | |
L657: | :-: | :-: | :-: | :-: | :-: |
L658: | CR field | Direction | Object | HubSpot internal name and notes | Type |
L778: # 9. BT dashboard labels
L780: Agent context [G09] · Use for BT versus RBT, state labels, and the multi-state rule.
L782: | | | |
L783: | :-: | :-: | :-: |
L784: | CR label | HubSpot source | Notes |
```

## Rewritten-guide wording replaced by Zeke's answers (2026-11-26) and rulings (2026-12-02)

Wording of the rewritten guide as it stood on 2026-11-26 that Zeke's answers saved on the questions page on 2026-11-26, or his rulings of 2026-12-02, replaced. Each block keeps the old row or line word for word. The decision that replaced it is quoted in 07-decision-log.md; the current rule is in the row named under "Current rule".

### ALL-R-009 (01-rules-all-entities.md) · Replaced by D-2026-12-02-02

Old wording (the whole row as it stood on 2026-11-26):

> | ALL-R-009 | Whether the External System ID that CentralReach holds is also written back into HubSpot `external_system_id` on the BCBA and the BT/RBT. Today the integration does not read or write that property; `workday_id` is the source of the CentralReach External System ID. United Care's workbook draws External System ID from CentralReach to HubSpot. | Open (United Care) | D-2026-11-17-03 (2026-11-17, Danny): HubSpot `external_system_id` is not a source; the integration does not read it. The write-back is not decided (finding D-2026-11-25-077). | BCBA and BT/RBT · `external_system_id` · typed by staff; production and sandbox | External System ID (core field, no ID) · yes | Nothing written to `external_system_id` | Nothing written to `external_system_id` | no; code change needed only if United Care wants the write-back: add `external_system_id` to the employee write-back list | Q-019 |

Current rule: 01-rules-all-entities.md, ALL-R-009.

### ALL-R-032 (01-rules-all-entities.md) · Replaced by D-2026-12-02-03

Old wording (the whole row as it stood on 2026-11-26):

> | ALL-R-032 (was BR21 in part, BR16 in part) | Employee primary email. On a create, a blank or malformed email ends the run as `error` before any CentralReach call. On an update, the HubSpot email is sent when it is filled; when it is blank, the email CentralReach holds is sent back. The source property for each employee type is in the entity pieces. | Decided | D-2026-11-21-01 (2026-11-21, Zeke): on an update the HubSpot email is sent when filled; a blank sends back the email CentralReach holds; a malformed email ends the run as error. | BCBA and BT/RBT · `email`; production and sandbox | `PrimaryEmail` (core field, no ID) · yes | Blank or malformed: `error`, no create | Filled: sent. Blank: CentralReach's email sent back | yes | |

Current rule: 01-rules-all-entities.md, ALL-R-032.

### ALL-R-038 (01-rules-all-entities.md) · Replaced by D-2026-11-26-26

Old wording (the whole row as it stood on 2026-11-26):

> | ALL-R-038 | Date of birth text that cannot be read as a date. As built, the run ends as `error` before any CentralReach call, like ALL-R-037. No guide line or workbook line decides it: the 2026-11-21 rule names phone, email, state and gender, not date of birth. The other choice is to treat it as blank (placeholder on a create, CentralReach's date kept on an update). | Open (Zeke) | none logged; finding D-2026-11-25-120 (2026-11-25, requirements review, live read) records the gap. | BCBA and BT/RBT · `date_of_birth` · text that is not a date | `DateOfBirth` · no ID · yes | As built: `error`, no create | As built: `error`, no update | yes (as `error`); code change needed only if unreadable text is to be treated as blank | Q-005 |

Current rule: 01-rules-all-entities.md, ALL-R-038.

### ALL-R-042 (01-rules-all-entities.md) · Replaced by D-2026-11-26-06

Old wording (the whole row as it stood on 2026-11-26):

> | ALL-R-042 | A label that this guide or United Care's workbook names and that does not exist in CentralReach is Zeke's call, label by label: create it in CentralReach, or send a clarifying message. No CentralReach change happens without his word for that label. | Decided | D-2026-11-25-049 (2026-11-25, Zeke approved the recommendation): a label missing in CentralReach is Zeke's call, label by label. | all | labels not in CentralReach (listed in 05-labels.md) | Not sent until the label exists | Not sent until the label exists | n/a | |

Current rule: 01-rules-all-entities.md, ALL-R-042.

### ALL-R-047 (01-rules-all-entities.md) · Replaced by D-2026-11-26-03

Old wording (the whole row as it stood on 2026-11-26):

> | ALL-R-047 | Which rows go into the requirements and test matrix. Decided so far: the matrix is rebuilt from this guide, and everything not marked "don't map" is included, with its labels. Not decided: whether every guide and workbook row goes in, flagged with its status, unless it is explicitly excluded, and whether "Do not send", "Don't use", "not mapped" and "outside the mapping" all count as explicit exclusions. | Open (Zeke) | D-2026-11-25-072 (2026-11-25, Zeke): rebuild the matrix from the guide; everything not marked "don't map" is included. | all | all | n/a | n/a | n/a | Q-001 |

Current rule: 01-rules-all-entities.md, ALL-R-047.

### ALL-R-049 (01-rules-all-entities.md) · Replaced by D-2026-11-26-06

Old wording (the whole row as it stood on 2026-11-26):

> | ALL-R-049 | Where the CentralReach IDs that the old guide did not hold are kept. The read-only check is done: 94 CentralReach label and field IDs are named in this guide; 92 exist in the 2026-11-25 CentralReach read and 2 are retired and gone (Pending 97153 Services 1156744 and Starting 97153 Services 1156745). 66 of the 93 IDs checked on 2026-11-25 were not written anywhere in the old guide (card O4); the BT/RBT header label 1131825, named only in United Care's workbook and also not in the old guide, was added afterwards, giving 94 named, 92 existing. Not decided: whether those IDs are written into the guide or kept in the matrix only. The checked IDs are listed in 08a-reference-ids.md. | Open (Zeke) | none logged; findings D-2026-11-25-035 (2026-11-25, Optidge integration team, live read: 94 IDs checked, 92 exist) and D-2026-11-25-078 (2026-11-25, requirements review, live read). | none | 94 label and field IDs · 92 exist, 2 retired (1156744, 1156745) | n/a | n/a | n/a | Q-003 |

Current rule: 01-rules-all-entities.md, ALL-R-049.

### ALL-R-051 (01-rules-all-entities.md) · Replaced by D-2026-11-26-05

Old wording (the whole row as it stood on 2026-11-26):

> | ALL-R-051 | The newest dated decision wins. The decision log is read newest first and a newer entry replaces an older one on the same point. Where this guide and the deployed code disagree, the guide wins and the code goes on a fix list. | Decided | D-2026-11-25-028 (2026-11-25, Zeke approved the recommendation): newest note wins; the guide wins over the deployed code. | all | all | n/a | n/a | n/a | |

Current rule: 01-rules-all-entities.md, ALL-R-051.

### ALL-R-052 (01-rules-all-entities.md) · Replaced by D-2026-11-26-05

Old wording (the whole row as it stood on 2026-11-26):

> | ALL-R-052 | Whether the repository decision files win over the guide. The old guide says that where it and two repository decision files differ, "the repository files win until this document is updated", and a 2026-11-24 note says the repository copy of the sandbox test plan "now wins where they differ". Zeke said on 2026-11-25 that the guide wins. No line settles which stands. Options: drop both lines so the guide wins everywhere; keep the first for build decisions made after the guide's last edit; keep it as written. | Open (Zeke) | D-2026-11-24-01 and D-2026-11-24-04 (2026-11-24, Zeke, notes in the guide): the repository files win until the document is updated. Against D-2026-11-25-028. | all | all | n/a | n/a | n/a | Q-002 |

Current rule: 01-rules-all-entities.md, ALL-R-052.

### BT-F-011 (04-btrbt-requirements.md) · Replaced by D-2026-11-26-34

Old wording (the whole row as it stood on 2026-11-26):

> | BT-F-011 (was T4) | Mailing address, state. The guide and the build read `state_home` and send the 2-letter code; an unreadable value ends the run as `error` (ALL-R-037). United Care's workbook says "Location" in its mailing address row; that word matches the Contact's "Location" dropdown (mirrored on the BT/RBT as `location_home`, three options), not `state_home` (50 states). No dated note settles which is meant. The Work State(s) in `location` drive only labels and the contact form. | Open (Zeke) | D-2026-11-25-118 (2026-11-25, requirements review): an unreadable mailing state ends the run as error. Finding D-2026-11-25-147 on "Location". | BT/RBT · `state_home` (dropdown "State (Home)", Contact sync, read-only) · full state name, shown as the 2-letter code (`New York` shown as NY); production and sandbox | Employee · state (`stateProvince`, core field) · no ID · field name not confirmed by a read | 2-letter code sent when filled | 2-letter code sent when filled | yes (`state_home`); code change needed only if `location_home` is chosen | Q-017 |

Current rule: 04-btrbt-requirements.md, BT-F-011.

### BT-F-014 (04-btrbt-requirements.md) · Replaced by D-2026-11-26-33

Old wording (the whole row as it stood on 2026-11-26):

> | BT-F-014 (was T6) | Work address. The target is the one CentralReach employee field "Work address", a single line of text. As built, all five HubSpot parts are joined as "street, apartment, city, state zip", blank parts are left out, and nothing is sent when all five are blank. The guide maps all five parts; United Care's workbook says "street address + City". No dated note settles how much of the address is sent. | Open (United Care) | D-2026-11-25-063 (2026-11-25, Optidge integration team, finding): the target is the employee field Work address (133819). Content: finding D-2026-11-25-140. | BT/RBT · `street_address__work_`, `apartment__work`, `city__work_`, `state__work_` (free text), `postal_code__work_` (single-line text, typed by staff); production and sandbox | Employee metadata · Work address · 133819 · yes | Joined text sent when any part is filled | Joined text sent when any part is filled | yes (all five parts); code change needed only if United Care wants street and city only | Q-044 |

Current rule: 04-btrbt-requirements.md, BT-F-014.

### BT-F-021 (04-btrbt-requirements.md) · Replaced by D-2026-12-02-02

Old wording (the whole row as it stood on 2026-11-26):

> | BT-F-021 | HubSpot `external_system_id` is not the integration's source and is not read or written. Its production values were typed in HubSpot, not synced from CentralReach. `workday_id` is what goes to CentralReach (BT-F-002). Whether the ID CentralReach holds should also be shown back in HubSpot, by a write-back or only by placing a property on the BT/RBT overview card, is open with United Care (ALL-R-009). | Not mapped | D-2026-11-17-03 (2026-11-17, Danny): HubSpot `external_system_id` is not a source; the integration does not read it. BT/RBT: D-2026-11-16-07. | BT/RBT · `external_system_id` (single-line text, typed by staff); production and sandbox | Employee · External System ID · no ID · yes | Not read, not written | Not read, not written | yes (not read); code change needed only if United Care wants the write-back | Q-019; Q-026 |

Current rule: 04-btrbt-requirements.md, BT-F-021.

### BT-F-025 (04-btrbt-requirements.md) · Replaced by D-2026-11-26-24

Old wording (the whole row as it stood on 2026-11-26):

> | BT-F-025 | BT/RBT personal email. Left out until the field is confirmed with Danny and United Care. No HubSpot property holds it: `personal_email` does not exist on the BT/RBT or on the Contact, and United Care's BT/RBT sheet has no Personal Email row. | Not mapped | D-2026-11-23-30 (2026-11-23, Zeke): the BT/RBT personal email is left out until the field is confirmed. | BT/RBT · `personal_email` · does not exist in either portal | Employee metadata · Personal Email · 138069 · yes | Not sent | Not sent | yes (nothing sent); code change needed only if United Care wants it: a new BT/RBT property in both portals and a mapping to 138069 | Q-043 |

Current rule: 04-btrbt-requirements.md, BT-F-025.

### BT-F-026 (04-btrbt-requirements.md) · Replaced by D-2026-11-26-34

Old wording (the whole row as it stood on 2026-11-26):

> | BT-F-026 | `location_home` is not read. It mirrors the Contact's "Location" dropdown. The mailing state is read from `state_home` (BT-F-011, where the open question sits). | Not mapped | none logged; finding D-2026-11-25-147 (2026-11-25, requirements review, live read). | BT/RBT · `location_home` (dropdown "Location (Home)", read-only) · `New York`, `New Jersey`, `Colorado`; production and sandbox | none | Not read | Not read | yes (not read) | Q-017 |

Current rule: 04-btrbt-requirements.md, BT-F-026.

### 08a-reference-ids.md, CentralReach field 138069 Personal Email · Replaced by D-2026-11-26-24

Old wording (as it stood on 2026-11-26):

> BCBA only. Whether a BT/RBT personal email is sent is open with United Care. |

Current rule: 08a-reference-ids.md, same place.

### 08b-reference-hubspot-properties.md, BT/RBT `personal_email` · Replaced by D-2026-11-26-24

Old wording (as it stood on 2026-11-26):

> No such property. Whether a BT/RBT personal email is sent is open with United Care. |

Current rule: 08b-reference-hubspot-properties.md, same place.

### 08b-reference-hubspot-properties.md, workbook wording "External System ID" (drawn CentralReach to HubSpot) · Replaced by D-2026-12-02-02

Old wording (as it stood on 2026-11-26):

> | Not read and not written. The integration sends `workday_id` to CentralReach as the External System ID. | open (United Care): write it back or not |

Current rule: 08b-reference-hubspot-properties.md, same place.

### 08b-reference-hubspot-properties.md, workbook wording "Location" in the BT/RBT mailing address · Replaced by D-2026-11-26-34

Old wording (as it stood on 2026-11-26):

> | "Location" in the BT/RBT mailing address | Contact / BT/RBT | Contact `location`; BT/RBT `location_home` | Location; Location (Home) | Neither. The mailing state is read from BT/RBT `state_home`. | open (Zeke) |

Current rule: 08b-reference-hubspot-properties.md, same place.

### ALL-R-036 (01-rules-all-entities.md), requirement cell, as it stood on 2026-11-26 · Replaced by D-2026-11-26-20 and D-2026-11-26-21

Old wording (as it stood before this change):

> | ALL-R-036 (was BR16 in part) | Core-field send-back. On a client update, a core field that is blank in HubSpot never clears CentralReach: the integration reads the client first and sends back the value CentralReach holds. A read that is missing one of the eleven core fields stops the update, with no change in CentralReach. For employees the send-back rule is decided for the primary email (ALL-R-032) and the date of birth (ALL-R-034) only; a blank Personal Email or Medicaid ID is open (BCBA-F-008, BCBA-F-018). | Decided | D-2026-11-23-12 (2026-11-23, Zeke approved the recommendation): on a client update a core field blank in HubSpot never clears CentralReach. | Case · the core client fields (see 02-case-requirements.md) | Client core fields (no ID) · yes | n/a | Blank in HubSpot: CentralReach's value sent back. Incomplete read: update stopped | yes | |

Current rule: 01-rules-all-entities.md, same place.

### ALL-R-037 (01-rules-all-entities.md), last sentence of the requirement cell, first-pass wording · Replaced by D-2026-11-26-22

Old wording (first-pass wording of 2026-12-02, corrected after the independent review of the same day):

> Zeke has also asked for values to be normalised before this check so that more of them can be sent; the normalisation rules are not defined yet (D-2026-11-26-22). |

Current rule: 01-rules-all-entities.md, same place.

### ALL-R-042 (01-rules-all-entities.md), requirement cell, first-pass wording · Replaced by D-2026-11-26-06

Old wording (first-pass wording of 2026-12-02, corrected after the independent review of the same day):

> | ALL-R-042 | A label that this guide or United Care's workbook names and that does not exist in CentralReach: where the guide or the workbook maps it as to be added and United Care has not said to hold it, it is a requirement (Zeke, 2026-11-26). Every other such label is Zeke's call, label by label: create it in CentralReach, or send a clarifying message. No CentralReach change happens without his word for that label. | Decided | D-2026-11-26-06 (2026-11-26, Zeke): a label marked "not in CentralReach yet" that the map shows as to be added is required. Label by label: D-2026-11-25-049. | all | labels not in CentralReach (listed in 05-labels.md) | Not sent until the label exists | Not sent until the label exists | n/a | |

Current rule: 01-rules-all-entities.md, same place.

### 08b-reference-hubspot-properties.md, `external_system_id` rows of the BCBA and the BT/RBT (two identical rows) · Replaced by D-2026-12-02-02

Old wording (as it stood before this change):

> | `external_system_id` | External System ID | single-line text | production and sandbox | Not read and not written. `workday_id` is the source of the CentralReach External System ID. |

Current rule: 08b-reference-hubspot-properties.md, same places.

### 10-architecture-operations.md, "Optidge will do", item 1 · Replaced by D-2026-12-02-02

Old wording (as it stood before this change):

> The CentralReach External System ID is the Workday ID, sent from `workday_id`; HubSpot `external_system_id` is not used.

Current rule: 10-architecture-operations.md, same place.

## Rewritten-guide wording replaced by Zeke's follow-up answers (2026-12-02)

Wording of the rewritten guide as it stood after the first round of answers of 2026-12-02 that Zeke's follow-up answers of the same day, or the format check of 2026-12-02, replaced. Each block keeps the old row or line word for word. The decision that replaced it is quoted in 07-decision-log.md (D-2026-12-02-04 to D-2026-12-02-25, part file 07a); the current rule is in the piece named under each block.

### ALL-R-037 (01-rules-all-entities.md) · Replaced by D-2026-12-02-06 and D-2026-12-02-25

Old wording (the whole row as it stood before this change):

> | ALL-R-037 (was BR21 in part) | Unreadable values. On the Case, the BCBA and the BT/RBT, a filled phone, email, state or gender that cannot be converted to the CentralReach format ends the run as `error` and nothing is sent. It is never sent as a blank or as it is. Phones are sent as the 10 digits CentralReach stores; any US form is accepted and an extension is dropped. The one exception, the Case `stateregion`, is CASE-R-023 in 02b-case-staffing-and-rules.md. For the BCBA, Zeke has also asked for values to be normalised before this check so that they can be pushed into CentralReach (card B14); the normalisation rules, and whether they apply to the Case and the BT/RBT, are not defined yet (D-2026-11-26-22; Q-059). | Decided | D-2026-11-26-22 (2026-11-26, Zeke): an unreadable gender, phone, state or birth date ends the run as error with no CentralReach write, as built. Rule first set by D-2026-11-21-03. | Case, BCBA, BT/RBT · the phone, email, state and gender properties (see the entity pieces) | Phone, email, state and gender core fields (no ID) | `error`, no create | `error`, no update | yes; code change needed for the BCBA once normalisation rules are defined (D-2026-11-26-22) | Q-059 |

Current rule: 01-rules-all-entities.md, ALL-R-037.

### BT-R-003 (04-btrbt-requirements.md) · Replaced by D-2026-12-02-10

Old wording (the whole row as it stood before this change):

> | BT-R-003 (was T-3, BR1) | Create signal. A BT/RBT with no `employee_id` is created in CentralReach when `entered_in_centralreach` is stored `Yes` (shown as "Yes - Active"). `Yes - Generic` and `No- Made Inactive` do not create. The integration enforces `Yes` itself, because the entry workflow watches any change of the property and does not check the value. Records made by Apploi without `Yes` do not pass. Shared rule: ALL-R-001. | Decided | D-2026-11-24-05 (2026-11-24, Optidge integration team, finding): the create signal stays Entered in CentralReach = Yes. | BT/RBT · `entered_in_centralreach` (radio select) · `Yes`; other options `Yes - Generic`, `No- Made Inactive`; `employee_id` blank; production and sandbox | Employee · no ID · yes | One create when `Yes`, unlinked and the gate allows (BT-R-006) | n/a | yes | Q-023 |

Current rule: 04-btrbt-requirements.md, BT-R-003.

### BT-R-011 (04-btrbt-requirements.md) · Replaced by D-2026-12-02-12

Old wording (the whole row as it stood before this change):

> | BT-R-011 | Each HubSpot employee record has its own Workday ID, and it is the unique identifier. Open with United Care: two Workday IDs sit on two records each (a BT/RBT and a BCBA), and whether CentralReach can hold two employees with the same Workday ID is not confirmed. | Decided | D-2026-11-17-07 (2026-11-17, Zeke): one Workday ID per HubSpot employee record. Its "proposed, not decided" part was replaced by D-2026-11-18-10 (2026-11-18, Zeke; see BT-R-009). | BT/RBT · `workday_id` (single-line text); production and sandbox | External System ID · no ID · yes | See BT-R-009 | See BT-R-018 | yes | Q-025 |

Current rule: 04-btrbt-requirements.md, BT-R-011.

### BT-R-022 (04-btrbt-requirements.md) · Replaced by D-2026-12-02-09

Old wording (the whole row as it stood before this change):

> | BT-R-022 | Until United Care answers the open Workday ID items (timing for BCBAs, format, records with a wrong `workday_id`, the two Workday IDs on two records, the two `external_system_id` values, employees already in CentralReach), nothing is built for them, and `workday_id`, `external_system_id` and `employee_id` on existing production records are left as they are. | Decided | D-2026-11-17-12 (2026-11-17, Zeke): the Workday ID open items wait; existing production values are left as they are. | BT/RBT · `workday_id`, `external_system_id`, `employee_id`; production | External System ID · no ID · yes | n/a | n/a | n/a | Q-021; Q-022; Q-024; Q-025; Q-026; Q-027; Q-028; Q-029 |

Current rule: 04-btrbt-requirements.md, BT-R-022.

### BT-F-005 (04-btrbt-requirements.md) · Replaced by D-2026-12-02-24

Old wording (the whole row as it stood before this change):

> | BT-F-005 (was T2) | Primary email. The guide and the build use `email` on the BT/RBT record, its own editable field. United Care's workbook places Primary Email on the contact card; the Contact email is a separate value, mirrored on the BT/RBT as `email_contact`, and the two can differ. No dated note settles which one CentralReach should get. Blank and malformed values follow ALL-R-032. | Open (United Care) | original guide ("Use email on the BT/RBT record"); finding D-2026-11-25-151 (2026-11-25, requirements review, live read). | BT/RBT · `email` (single-line text, typed by staff, not synced); production and sandbox | Employee · primary email (`primaryEmail`, core field) · no ID · yes | Sent (required). Blank or malformed: `error`, no create | Filled: sent. Blank: the email CentralReach holds is sent back | yes (record `email`); code change needed only if United Care chooses the contact card email | Q-045 |

Current rule: 04-btrbt-requirements.md, BT-F-005.

### BT-F-027 (04-btrbt-requirements.md) · Replaced by D-2026-12-02-24

Old wording (the whole row as it stood before this change):

> | BT-F-027 | `email_contact` is not read. It mirrors the Contact email. The primary email is read from the record's own `email` (BT-F-005, where the open question sits). | Not mapped | none logged; finding D-2026-11-25-151 (2026-11-25, requirements review, live read). | BT/RBT · `email_contact` (single-line text "Email.", read-only); production and sandbox | none | Not read | Not read | yes (not read) | Q-045 |

Current rule: 04-btrbt-requirements.md, BT-F-027.

### 08b-reference-hubspot-properties.md, workbook wording "Email Address" (BT/RBT) · Replaced by D-2026-12-02-24

Old wording (as it stood before this change):

> | "Email Address" (BT/RBT) | BT/RBT | `email` | Email | Read: the BT/RBT record's own `email`. `email_contact` (label "Email.") is the read-only mirror of the Contact email and is not read. | open (United Care): record email or contact card email |

Current rule: 08b-reference-hubspot-properties.md, same place.

### 10-architecture-operations.md, "Still open with United Care", item 6 · Replaced by D-2026-12-02-09

Old wording (as it stood before this change):

> | 6 | Workday ID timing | Answered for the BT/RBT: the BT/RBT is created in CentralReach before Workday, so the Workday ID comes later and no HubSpot check is needed. Open for the BCBA. | Open (United Care), BCBA only |

Current rule: 10-architecture-operations.md, same place.

### 10-architecture-operations.md, "Still open with United Care", item 8 · Replaced by D-2026-12-02-12

Old wording (as it stood before this change):

> | 8 | One Workday ID on two records | Two Workday IDs are each on a BT/RBT record and a BCBA record. For one of them CentralReach holds a single employee (the existing record was kept); the other is not found in CentralReach. Which record is current, and what happens when a BT becomes a BCBA, is unanswered. | Open (United Care) |

Current rule: 10-architecture-operations.md, same place.

### 10-architecture-operations.md, "Still open with United Care", item 11 · Replaced by D-2026-12-02-15

Old wording (as it stood before this change):

> | 11 | Follow-up questions on the Workday ID alerts and the date of birth | How often the Workday ID checks repeat after the third escalation and whether in business hours only; whether the alerts cover only BTs entered in Workday from now on; where the date of birth is entered (no Workday connection exists today); which value is right on the two records of item 9. | Open (United Care) |

Current rule: 10-architecture-operations.md, same place.

### 10-architecture-operations.md, "Still open with United Care", item 12 · Replaced by D-2026-12-02-09

Old wording (as it stood before this change):

> | 12 | Temporary External System ID | Whether anything reads the External System ID in CentralReach before the Workday ID is entered (a payroll export or a report), and whether BCBAs follow the same order as BTs. | Open (United Care) |

Current rule: 10-architecture-operations.md, same place.

### 10-architecture-operations.md, "Still open with United Care", item 13 · Replaced by D-2026-12-02-09, D-2026-12-02-10 and D-2026-12-02-15

Old wording (as it stood before this change):

> | 13 | The seven questions sent to United Care on 2026-11-18 | Questions 1, 2, 4, 5, 6 and 7 repeat items 11 and 12. Question 3 asked whether Entered in CentralReach = Yes is still the right create signal now that staff no longer create employees by hand: the create signal stays Entered in CentralReach = Yes. | Open (United Care), except question 3, which is settled for now |

Current rule: 10-architecture-operations.md, same place.

### Corrections after the independent review of 2026-12-02

First-pass wording of 2026-12-02 that the review corrections replaced, kept word for word (review-answers-applied-2026-12-02.md in _review).

#### BT-R-022 (04-btrbt-requirements.md) · Replaced by the review correction (D-2026-12-02-09)

Old wording (the whole row as it stood before this change):

> | BT-R-022 | Until United Care answers the open Workday ID items (format, records with a wrong `workday_id`, the two Workday IDs on two records, the two `external_system_id` values, employees already in CentralReach), nothing is built for them, and `workday_id`, `external_system_id` and `employee_id` on existing production records are left as they are. The order for BCBAs is settled: created in CentralReach first, the Workday ID later (D-2026-12-02-09). | Decided | D-2026-11-17-12 (2026-11-17, Zeke): the Workday ID open items wait; existing production values are left as they are. | BT/RBT · `workday_id`, `external_system_id`, `employee_id`; production | External System ID · no ID · yes | n/a | n/a | n/a | Q-021; Q-024; Q-025; Q-026; Q-027; Q-028; Q-029 |

Current rule: 04-btrbt-requirements.md, BT-R-022.
