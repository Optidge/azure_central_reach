# Case requirements: HubSpot Case to CentralReach client

> Index: 00-start-here.md. Current as of 2026-12-02 (latest decision D-2026-12-02-25).

A Case in HubSpot is one client in CentralReach. This piece holds every requirement for sending a Case to CentralReach: the fields, who is staffed on it, the rules for creating and updating the client, and what is deliberately not sent. Because the requirement tables are long, the piece is split into three parts by meaning; this page lists them and ends with the short list of Case labels.

## Parts of the Case requirements

| Part | File | Tables it holds | Requirement IDs |
|---|---|---|---|
| 1 | 02a-case-fields.md | Case core fields: the standard CentralReach client profile (contact form, External System ID, name, date of birth, gender, guardian, email, phone, address) and the write-backs to the Case | CASE-F-001 to CASE-F-017 |
| 1 | 02a-case-fields.md | Case metadata fields: the custom CentralReach client fields (HubSpot link, Care Coordinator, availability, authorization, service address, clinical, insurance, physician, diagnosis, policy holder, referral) | CASE-F-018 to CASE-F-044 |
| 2 | 02b-case-staffing-and-rules.md | Case staffing: the BCBA and BT name fields read from associations, the work schedules, the total assigned hours, and the staffing rules | CASE-F-045 to CASE-F-054, CASE-R-001 to CASE-R-009 |
| 2 | 02b-case-staffing-and-rules.md | Case rules: create and update, the Cleanup stages, the gate, the client ID check, blanks and unreadable values, Guardian routing, workflow triggers, the Care Coordinator statuses, sandbox test coverage | CASE-R-010 to CASE-R-035 |
| 3 | 02c-case-fields-not-mapped.md | Case fields not mapped: properties and values that are not sent, each with its reason | CASE-F-055 to CASE-F-073 |

Superseded wording of the old Case rows is kept word for word in 11c-archive-superseded-row-wording-case.md. It is not a requirement.

## The Case at a glance

| Fact | Value |
|---|---|
| HubSpot object | Case, a HubSpot Deal: object `0-3`, API path `/crm/v3/objects/deals`, pipeline "Client Pipeline", in production (`50317927`) and in the sandbox (`52311591`) |
| CentralReach record | One client per Case. CentralReach has no sandbox: a create or update sent in testing changes the real CentralReach account. |
| Create signal | `enter_in_central_reach` contains `Yes` and the Case holds no CentralReach client ID (CASE-R-011) |
| Link | `client_id_number` holds the CentralReach client ID; `central_reach_link_to_client` holds the link (CASE-F-016) |
| Always skipped | Cases in the four Cleanup stages (ALL-R-003, CASE-R-017) and Cases with the test flag set (ALL-R-029, CASE-R-018) |
| Guardian | The first Parent/Guardian Contact on the Case, read through four Case sync properties (CASE-R-026, CASE-R-027) |
| Staffing | Read from labelled Case to BCBA and Case to BT/RBT associations, not from fields (02b-case-staffing-and-rules.md) |
| Direction | HubSpot to CentralReach, except the client ID and link written back to the Case |

## How to read a Case requirement row

Every table in the three parts has the same columns, in the same order: ID; Requirement (plain words); Status; Latest decision; HubSpot (object, property, stored value, portals); CentralReach (name, ID, exists); On create; On update; Built; Open question.

- **ID**: `CASE-F-NNN` is a field, `CASE-R-NNN` is a rule. The old IDs follow in brackets as "was ...". Label requirements have IDs `CASE-L-NNN` and live only in the label piece (05-labels.md; the Case rows are in 05a-case-labels.md).
- **Status**: Decided, Proposed (the team proposed it and Zeke has not confirmed), Open (Zeke), Open (United Care), or Not mapped (decided: do not send).
- **Latest decision**: the newest decision that sets the rule, with its ID from 07-decision-log.md, date and author. "original guide" means the rule comes from the first version of the guide and no dated decision changed it.
- **Portals**: where the HubSpot property exists. "Sandbox only, to be deployed to production" means it must be created in production before the deploy that reads it.
- **Built**: whether the integration does this today.
- **Open question**: the ID (Q-NNN) of the question in 06-open-questions.md that is still waiting for an answer, if any.

Rules that hold for the Case, the BCBA and the BT/RBT alike (the two gate checkboxes, sync status values, ID mismatch, write-backs, test records, the phases of the production rollout) are in 01-rules-all-entities.md with IDs `ALL-R-NNN`. The Case parts name them by ID and add only the Case facts. Open questions are collected in 06-open-questions.md and named in each row by their ID. That includes the label questions for the Case (stage labels, the Home label source), whose rows are in 05a-case-labels.md.

## Case labels

The labels of a CentralReach client are requirements of the label piece. This list names every row of the Case label table in 05a-case-labels.md, with its ID, the HubSpot property that drives it and its status; the rule, the CentralReach ID and the removal rule of each label are in that row. A name that starts with "(no" is a HubSpot value that sends no label. The shared label rule is in 05-labels.md.

| Label ID | Label | Driving property (HubSpot) | Status |
|---|---|---|---|
| CASE-L-001 | All Clients | none | Decided |
| CASE-L-002 | Active Client | `case_status` · `Warm` | Decided |
| CASE-L-003 | In-Active Client | `case_status` · `Cold` | Decided |
| CASE-L-004 | NY Client | `location` · `New York` | Decided |
| CASE-L-005 | NJ Client | `location` · `New Jersey` | Decided |
| CASE-L-006 | CO Client | `location` · `Colorado` | Decided |
| CASE-L-007 | Home | `specific_home_location` · `Child's House` or `More Than One Location` | Open (Zeke) |
| CASE-L-008 | School | None. `specific_home_location` has no School option and no property named Service Address School exists | Not mapped |
| CASE-L-009 | Clinic | None. `specific_home_location` has no Clinic option and no property named Service Address Clinic exists | Not mapped |
| CASE-L-010 | Client Service Location | none | Not mapped |
| CASE-L-011 | Staffing Status | none | Not mapped |
| CASE-L-012 | 97151 Services | `staffing_status` · `97151 Services` | Decided |
| CASE-L-013 | Staffed 97153 | `staffing_status` · `Staffed 97153` | Decided |
| CASE-L-014 | X 97153 | `staffing_status` · `X 97153` | Decided |
| CASE-L-015 | Pending 97151 Services | `staffing_status` · `Pending 97151 Services` (sends no label) | Decided |
| CASE-L-016 | Pending 97153 Services | `staffing_status` · `Pending 97153 Services` (sends no label) | Decided |
| CASE-L-017 | Starting 97153 Services | `staffing_status` · `Starting 97153 Services` (sends no label) | Decided |
| CASE-L-018 | (no staffing label) Hot Lead, Warm Lead, Cold Lead, Processing Leads, or blank | `staffing_status` · `Hot Lead`, `Warm Lead`, `Cold Lead`, `Processing Leads` or blank | Not mapped |
| CASE-L-019 | Aetna NY | `insurance_primary` · `Aetna` and `location` · `New York` | Not mapped |
| CASE-L-020 | Cigna NY | `insurance_primary` · `Cigna` and `location` · `New York` | Not mapped |
| CASE-L-021 | Cigna Colorado | `insurance_primary` · `Cigna` and `location` · `Colorado` | Not mapped |
| CASE-L-022 | Medicaid NY | `insurance_primary` · `Medicaid FFS` and `location` · `New York` | Not mapped |
| CASE-L-023 | Medicaid NJ | `insurance_primary` · `Medicaid FFS` and `location` · `New Jersey` | Not mapped |
| CASE-L-024 | Medicaid Colorado | `insurance_primary` · `Medicaid FFS` and `location` · `Colorado` | Not mapped |
| CASE-L-025 | Carelon | `insurance_primary` · any of the nine `-Carelon` options | Not mapped |
| CASE-L-026 | Anthem BCBS | `insurance_primary` · `Anthem BCBS` | Not mapped |
| CASE-L-027 | UHC | `insurance_primary` · `UHC` | Not mapped |
| CASE-L-028 | (no CentralReach label) Aetna in New Jersey, Cigna in New Jersey, Aetna in Colorado, Other | `insurance_primary` · `Aetna` or `Cigna` with `location` · `New Jersey`; `Aetna` with `Colorado`; `Other` | Not mapped |
| CASE-L-029 | Funding Source | none | Not mapped |
| CASE-L-030 | Case Stage | none | Not mapped |
| CASE-L-031 | Active Client IA | `dealstage` · any of `1213681739`, `1348616086`, `1216864594`, `1263094171`, `1348616087` | Decided |
| CASE-L-032 | Initial Assessment | `dealstage` · `1213681739` (Initial Assessment) | Decided |
| CASE-L-033 | Pending IA Auth | `dealstage` · `1348616086` (Pending IA Auth) | Decided |
| CASE-L-034 | IA In Process | `dealstage` · `1216864594` (IA - in Process) | Decided |
| CASE-L-035 | IA Complete | `dealstage` · `1263094171` (IA Complete) | Decided |
| CASE-L-036 | Pending Ongoing Auth | `dealstage` · `1348616087` (Pending Ongoing Auth) | Decided |
| CASE-L-037 | Service Ready | `dealstage` · `1136629068` (Service Ready) | Not mapped |
| CASE-L-038 | Restaffing- Paused (no BT) | `dealstage` · `1341412154` (Restaffing- Paused-No BT) | Not mapped |
| CASE-L-039 | Ongoing | `dealstage` · `1310034488` (Ongoing) | Not mapped |
| CASE-L-040 | First three days | `dealstage` · `1278121498` (First Three Days) | Not mapped |
| CASE-L-041 | Ongoing- 2nd BT needed | `dealstage` · `1341412767` (Ongoing-2nd BT Needed) | Not mapped |
| CASE-L-042 | Restaffing-BCBA Needed | `dealstage` · `1350979584` (Restaffing-BCBA Needed) | Not mapped |
| CASE-L-043 | Reasessment | `dealstage` · `1348616088` (Reassessment) | Not mapped |
| CASE-L-044 | Discharged | `dealstage` · `1315313037` (Discharged) | Open (United Care) |
| CASE-L-045 | Paused | `dealstage` · `1344955718` (Paused) | Decided |
