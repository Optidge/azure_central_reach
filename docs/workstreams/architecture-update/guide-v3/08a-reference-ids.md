# Reference: HubSpot object, stage and association IDs, and CentralReach label and field IDs

> Index: 00-start-here.md. Current as of 2026-12-02 (latest decision D-2026-12-02-25).

Lookup tables for every ID the integration uses: HubSpot object types, Case pipeline stages and association types in production (50317927) and in the sandbox (52311591), and the CentralReach labels and metadata fields with their exact names. This piece holds no requirements; the rules that use these IDs are in pieces 01 to 05. HubSpot properties are in 08b-reference-hubspot-properties.md; stored option values and the API rules are in 08c-reference-option-values-api-rules.md.

## HubSpot portals

| Portal | ID | Use |
|---|---|---|
| Production | `50317927` | United Care's live HubSpot. Read-only for this project until cutover. |
| Sandbox | `52311591` | The active integration sandbox. Every HubSpot write and test happens here first. |
| Earlier sandbox | `50850427` | Not used any more. The six saved workflow definitions of 2026-10-27 came from it (see 09-hubspot-workflows.md). |

CentralReach has no sandbox. A create or update sent during sandbox testing changes the real CentralReach account.

## HubSpot object type IDs

Object type IDs of custom objects differ by portal. A sandbox ID must never be used in production, or the other way round.

| Object | Production `objectTypeId` | Sandbox `objectTypeId` | API path (production) | Notes |
|---|---|---|---|---|
| Case (one per client) | `0-3` | `0-3` | `/crm/v3/objects/deals` | Cases are HubSpot Deals renamed. Every Case read and write goes through the deals endpoints. Pipeline: "Client Pipeline". |
| Contact | `0-1` | `0-1` | `/crm/v3/objects/contacts` | Parents / guardians and staff. `contact_category` says which (Parent/Guardian, BT/RBT, BCBA, Grad Permit, Team Member, and others). |
| BCBA | `2-48354212` | `2-72890322` | `/crm/v3/objects/2-48354212` | Custom object. Pipeline "Pipeline". In the sandbox the path is `/crm/v3/objects/2-72890322`. |
| BT/RBT | `2-48354559` | `2-72890325` | `/crm/v3/objects/2-48354559` | Custom object. Pipeline "Hiring Process". In the sandbox the path is `/crm/v3/objects/2-72890325`. |
| Case History Log | `2-52798305` | `2-72890328` | `/crm/v3/objects/2-52798305` | United Care's audit log object. Outside the field map. See 10-architecture-operations.md for the audit note. |
| Team Member | not read | `2-72890324` | not read | The object the coordinator export workflows search (see 09-hubspot-workflows.md). Its production ID has not been read. |

Sandbox object IDs were read on 2026-11-16; the Team Member ID on 2026-11-25.

## HubSpot pipelines

| Object | Pipeline | Stages | Notes |
|---|---|---|---|
| Case | "Client Pipeline" (pipeline ID `default` in both portals) | 32 stages, listed below | Stage IDs and labels are identical in production and in the sandbox (live read 2026-11-25). |
| BCBA | "Pipeline" | Applied through Hired, Paused, Resigned, Terminated | The guide records no BCBA stage IDs. Sandbox pipeline and stage IDs were verified on 2026-11-16. |
| BT/RBT | "Hiring Process" | Applied through Hired, Paused, Resigned `1299798139`, Terminated `1299798140` (production) | Only these two stage IDs are recorded. Sandbox pipeline and stage IDs were verified on 2026-11-16. |

## Case stage IDs (Client Pipeline)

Live read of both portals on 2026-11-25: the 32 stages below have the same ID, label and order in production and in the sandbox. Stage labels are shown without the icon some of them carry in HubSpot.

The integration does not work out labels from stages. It reads `case_status` and `staffing_status`, which HubSpot workflows keep current (see 05-labels.md and 09-hubspot-workflows.md). The two status columns below are reference only: they show what HubSpot writes at each stage.

| Order | Stage ID | Stage label in HubSpot | `case_status` HubSpot sets | `staffing_status` HubSpot writes (reference only) | Integration |
|---|---|---|---|---|---|
| 0 | `1136629064` | Contact Client | `Warm` | `Hot Lead` (0 to 30 days), `Warm Lead` (31 to 90), `Cold Lead` (91 and over) |  |
| 1 | `1284038324` | Established Contact | `Warm` | `Processing Leads` |  |
| 2 | `1136629065` | Sent Application | `Warm` | `Processing Leads` |  |
| 3 | `1136629066` | Intake In Process | `Warm` | `Processing Leads` |  |
| 4 | `1213733979` | Intake Complete | `Warm` | `Pending 97151 Services` |  |
| 5 | `1213681739` | Initial Assessment | `Warm` | `97151 Services` |  |
| 6 | `1348616086` | Pending IA Auth | `Warm` | `97151 Services` |  |
| 7 | `1216864594` | IA - in Process | `Warm` | `97151 Services` |  |
| 8 | `1348616087` | Pending Ongoing Auth | `Warm` | `97151 Services` |  |
| 9 | `1263094171` | IA Complete | `Warm` | `Starting 97153 Services` |  |
| 10 | `1136629068` | Service Ready | `Warm` | `Pending 97153 Services` |  |
| 11 | `1342613895` | Service Ready w/Start Date | `Warm` | `Starting 97153 Services`; switches to `Staffed 97153` at 1 PM Eastern the day after the BT 1 start date |  |
| 12 | `1278121498` | First Three Days | `Warm` | not listed per stage |  |
| 14 | `1310034488` | Ongoing | `Warm` | not listed per stage |  |
| 15 | `1341412767` | Ongoing-2nd BT Needed | `Warm` | not listed per stage |  |
| 16 | `1341412154` | Restaffing- Paused-No BTBT) | `Warm` | not listed per stage |  |
| 17 | `1341581913` | Restaffing-BT to be Replaced | `Warm` | not listed per stage |  |
| 18 | `1350979584` | Restaffing-BCBA Needed | `Warm` | not listed per stage |  |
| 19 | `1350979585` | Restaffing-BCBA AND BT Needed | `Warm` | `X 97153` |  |
| 20 | `1348616088` | Reassessment | `Warm` | not listed per stage |  |
| 21 | `1410598808` | Restaffing-Service Ready | `Warm` | `Staffed 97153` if the Case has a Primary BT 1, otherwise `X 97153` |  |
| 22 | `1438735105` | Restaffing- Service Ready w/Start Date | `Warm` | switches to `Staffed 97153` at 1 PM Eastern the day after the BT 1 start date |  |
| 23 | `1438735107` | Restaffing-New BCBA Service Ready | `Warm` | not listed per stage |  |
| 24 | `1438735106` | Restaffing- First Three Days | `Warm` | not listed per stage |  |
| 25 | `1344955718` | Paused | `Cold` | blank |  |
| 26 | `1136629070` | Disqualified | `Cold` | blank |  |
| 27 | `1315313037` | Discharged | `Cold` | blank |  |
| 28 | `closedlost` | Closed Lost | `Cold` | blank |  |
| 29 | `1332962645` | Lost in the Shuffle | `Cold` | blank | Skipped for create and update |
| 30 | `1383894301` | Prior Service Cleanup | `Warm` | blank | Skipped for create and update |
| 31 | `1383894303` | Prior In Process Cleanup | `Warm` | blank | Skipped for create and update |
| 32 | `1383894302` | Contact Only Cleanup | `Warm` | blank | Skipped for create and update |

Notes on the stage table:

- `case_status`: production workflow 1897621134 sets `Cold` on Paused, Disqualified, Discharged, Closed Lost and Lost in the Shuffle, and `Warm` on the active stages (workflow read 2026-11-25). `Warm` is shown to staff as "Active" and `Cold` as "Inactive".
- `staffing_status`: the values per stage are the ones the guide records. Where the cell says "not listed per stage", the guide gives no current value for that stage; read the property.
- Only three `staffing_status` values send a CentralReach label: `97151 Services`, `Staffed 97153` and `X 97153`. Every other value, and a blank, sends no staffing label.
- The four Cleanup stages (Lost in the Shuffle, Prior Service Cleanup, Prior In Process Cleanup, Contact Only Cleanup) are skipped for both create and update, whatever the Case status or CentralReach ID.
- The live label of stage `1341412154` reads "Restaffing- Paused-No BTBT)" in both portals; the guide calls it "Restaffing- Paused-No BT".

## HubSpot association type IDs

Staffing lives on associations, not on fields. The integration reads `GET /crm/v4/objects/deals/{caseId}/associations/{toObjectType}` and filters on `associationTypes[].typeId`. Every listed association is `USER_DEFINED`, including the unlabeled custom-object links. Match source object, target object, category and role together: the same number can mean different things in the two portals (production Case to On Leave BCBA is `236`; sandbox Case to Outgoing BT 2 is also `236`).

Production values were read live on 2026-10-21; sandbox values on 2026-11-16; Outgoing SUB BCBA in both portals on 2026-11-23.

| Direction | Role (association label) | Production `typeId` | Sandbox `typeId` | How the integration uses it |
|---|---|---|---|---|
| Case to BCBA | Supervising BCBA | `82` | `247` | First choice for the CentralReach field Supervising BCBA (131308). Also the BCBA checked for a Grad Permit. |
| Case to BCBA | SUB BCBA (sandbox label: "SUB BCBA (Supervising Status)") | `234` | `217` | Second choice for Supervising BCBA (131308), used when no Supervising BCBA is on the Case. |
| Case to BCBA | Outgoing SUB BCBA | `288` (paired `289`) | `221` (paired `220`) | Third choice for Supervising BCBA (131308). |
| Case to BCBA | Outgoing Supervising BCBA | `135` | `253` | Fourth choice for Supervising BCBA (131308). |
| Case to BCBA | On Leave BCBA (sandbox label: "On Leave BCBA (inactive)") | `236` | `233` | Never sent. |
| Case to BCBA | IA BCBA (Initial Assessment) | `86` | `223` | CentralReach field Initial Assessment BCBA (131314). |
| Case to BCBA | RE BCBA (Reassessment) | `145` | `229` | CentralReach field Reassessment BCBA (144602). |
| Case to BCBA | Previous IA BCBA | `286` | `235` | History only. Not sent. |
| Case to BCBA | Potential Supervising BCBA | `80` | `249` | Candidate only. Never sent. |
| Case to BCBA | Potential IA BCBA | `153` | `251` | Candidate only. Never sent. |
| Case to BCBA | Unlabeled Case to BCBA | `20` | `164` | Ignored. Every labeled association also carries this plain one. |
| Case to BT/RBT | Primary BT 1 | `76` | `238` | CentralReach field BT #1 name (131313). |
| Case to BT/RBT | Primary BT 2 | `143` | `240` | CentralReach field BT #2 Name (138092). |
| Case to BT/RBT | Outgoing BT 1 | `131` | `244` | Sent with Primary BT 1 in BT #1 name while the label is on the Case. |
| Case to BT/RBT | Outgoing BT 2 | `166` | `236` | Sent with Primary BT 2 in BT #2 Name while the label is on the Case. |
| Case to BT/RBT | Potential BT 1 | `74` | `242` | Candidate only. Never sent. |
| Case to BT/RBT | Potential BT 2 | `164` | `218` | Candidate only. Never sent. |
| Case to BT/RBT | Unlabeled Case to BT/RBT | `64` | `187` | Ignored. Every labeled association also carries this plain one. |
| BT/RBT to Case | Primary BT 1 (reverse direction) | `75` | `239` | Reverse of Case to BT/RBT Primary BT 1. |
| BT/RBT to Case | Primary BT 2 (reverse direction) | `144` | `241` | Reverse of Case to BT/RBT Primary BT 2. |
| BCBA to BCBA | Grad Permit Supervisor (supervises this BCBA) | `151` | `227` | For a Grad Permit holder, Supervising BCBA (131308) is the BCBA or BCBAs on this link. |
| BCBA to BCBA | Grad Permit Supervisee (this BCBA supervises them) | `150` | `226` | The other side of the same link. |
| BCBA to Contact | Unlabeled link | `17` | `191` | Not read. The BCBA personal email comes from the BCBA record's own `personal_email`. |
| Case to Contact | Unlabeled link to the Parent/Guardian Contact | `3` | not listed in the sandbox crosswalk | The Contact behind the Case's Guardian sync properties. A Contact change queues the Cases associated with it. |

No date logic is applied to any staffing role: the association label is the signal.

## CentralReach label and field IDs

Source: read-only reads of CentralReach on 2026-11-25 (102 labels, 59 metadata fields), checked ID by ID and independently reviewed. Nothing was written. The first four tables below name 94 CentralReach IDs: 92 exist and 2 are retired (the labels `1156744` and `1156745`, which no longer exist in CentralReach). The Google Doc "CentralReach Integration Live Read Artifacts" (file ID `1fbM1ijl4yjBAxFsbxJa49CyBsFKvo0g3nmVl3ld-PE0`) lists each read-only script and its saved output.

How to read the tables:

- **Exact name** is the name as CentralReach stores it. Where the stored name starts or ends with a space, the note says so. A check should compare IDs, or trim the names.
- **Type**: `client metadata` and `employee metadata` are custom fields on the CentralReach profile. `label (client)` and `label (employee)` say how the integration uses a label; CentralReach itself keeps one organization-wide list of labels and does not split it.
- **Exists in CentralReach on 2026-11-25**: yes or no, from the live read.
- **Sent by the integration**: `yes` (the integration writes this field or adds and removes this label), `no`, or `remove-only` (never added; taken off a record that still holds it).
- Every metadata field in the first two tables is a one-line text input except Service Location Address (137697), which is multi-line. None is a dropdown, so CentralReach enforces no option list and no date format on them.

### CentralReach client metadata fields

| ID | Exact name in CentralReach | Type | Parent label, or field type | Exists in CentralReach on 2026-11-25 | Sent by the integration | Note |
|---|---|---|---|---|---|---|
| 138702 | `HubSpot Link to Case Record` | client metadata | one-line text | yes | yes | The URL of the HubSpot Case record. |
| 138851 | `Care Coordinator` | client metadata | one-line text | yes | yes | Client field. An employee field has the same name (140495). Three lines: first name, last name, email. |
| 131314 | `*** Intial Assessment BCBA***` | client metadata | one-line text | yes | yes | CentralReach spells it "Intial". |
| 144602 | `*** Reassessment BCBA***` | client metadata | one-line text | yes | yes |  |
| 131308 | `*** Supervising BCBA ***` | client metadata | one-line text | yes | yes |  |
| 136052 | `***  Grad Permit Holder***` | client metadata | one-line text | yes | yes | Two spaces after the first asterisks. Sent only for a Grad Permit holder. |
| 131313 | `BT #1 name` | client metadata | one-line text | yes | yes | Name ends with a space in CentralReach. |
| 138092 | `BT #2 Name` | client metadata | one-line text | yes | yes |  |
| 132304 | `Work Schedule #1` | client metadata | one-line text | yes | yes |  |
| 138093 | `Work Schedule #2` | client metadata | one-line text | yes | yes |  |
| 126209 | `Client Availability` | client metadata | one-line text | yes | yes | The availability text only. |
| 134331 | `Total Assigned Hours (97153)` | client metadata | one-line text | yes | yes |  |
| 132431 | `Approved Auth Hours` | client metadata | one-line text | yes | yes | Name ends with a space in CentralReach. |
| 134672 | `Auth Period` | client metadata | one-line text | yes | yes | Sent as text, "MM/DD/YYYY - MM/DD/YYYY". |
| 137697 | `Service  Location Address` | client metadata | multi-line text | yes | yes | Two spaces after "Service". The only multi-line field. |
| 138091 | `Service Location Address 2` | client metadata | one-line text | yes | yes |  |
| 126214 | `Known Allergies` | client metadata | one-line text | yes | yes |  |
| 132303 | `Comorbid Diagnosis` | client metadata | one-line text | yes | yes |  |
| 126207 | `Maladaptive Behaviors` | client metadata | one-line text | yes | yes |  |
| 133826 | `Severity Level` | client metadata | one-line text | yes | yes |  |
| 138378 | `Important Information- Parent` | client metadata | one-line text | yes | yes |  |
| 126210 | `Current Primary Insurance` | client metadata | one-line text | yes | yes |  |
| 131316 | `Primary Insurance ID` | client metadata | one-line text | yes | yes | Name ends with a space in CentralReach. |
| 144600 | `Secondary Insurance` | client metadata | one-line text | yes | yes |  |
| 144601 | `Secondary Insurance ID` | client metadata | one-line text | yes | yes |  |
| 131151 | `Referring Physician, Credentials & NPI` | client metadata | one-line text | yes | yes | Name ends with a space in CentralReach. |
| 141233 | `Referring Physician Medicaid ID State and ID #` | client metadata | one-line text | yes | yes | CentralReach description: "Enter state and ID #". |
| 144793 | `Diagnosis` | client metadata | one-line text | yes | yes |  |
| 131195 | `Date of Most Recent ASD Diagnosis` | client metadata | one-line text | yes | yes | Sent as MM/DD/YYYY text. Name ends with a space in CentralReach. |
| 138701 | `Date of Most Recent ASD Diagnosis Medicaid FFS NY` | client metadata | one-line text | yes | yes | Sent as MM/DD/YYYY text. |
| 138090 | `Policy Holder Name` | client metadata | one-line text | yes | yes |  |
| 137667 | `Policy Holder DOB` | client metadata | one-line text | yes | yes | Sent as MM/DD/YYYY text. |
| 126222 | `Referral Source` | client metadata | one-line text | yes | yes |  |

### CentralReach employee metadata fields

| ID | Exact name in CentralReach | Type | Parent label, or field type | Exists in CentralReach on 2026-11-25 | Sent by the integration | Note |
|---|---|---|---|---|---|---|
| 138703 | `HubSpot Link to Record` | employee metadata | one-line text | yes | yes | BCBA and BT/RBT. The URL of the HubSpot record. |
| 138069 | `Personal Email` | employee metadata | one-line text | yes | yes | BCBA only. A BT/RBT personal email is not sent in Phase I (BT-F-025, D-2026-11-26-24). |
| 126216 | `Medicaid ID # NY` | employee metadata | one-line text | yes | yes | BCBA. |
| 138112 | `Medicaid ID # NJ` | employee metadata | one-line text | yes | yes | BCBA. |
| 138113 | `Medicaid ID # CO` | employee metadata | one-line text | yes | yes | BCBA. |
| 140495 | `Care Coordinator` | employee metadata | one-line text | yes | yes | BCBA only. A client field has the same name (138851). Three lines: first name, last name, email. |
| 134444 | `Credentialed with Medicaid NY` | employee metadata | one-line text | yes | no | Credentialing goes out as labels, not in this field. |
| 147882 | `Active Case Count` | employee metadata | one-line text | yes | yes | BT/RBT. Display only; the United Care workbook calls it "Active Staffed". |
| 133819 | `Work address` | employee metadata | one-line text | yes | yes | BT/RBT. One text: "street, apartment, city, state zip". |

### CentralReach labels used on clients

| ID | Exact name in CentralReach | Type | Parent label, or field type | Exists in CentralReach on 2026-11-25 | Sent by the integration | Note |
|---|---|---|---|---|---|---|
| 1052619 | `All Clients` | label (client) | top level | yes | yes | Base label. Always sent on a client. |
| 1125427 | `Active Client` | label (client) | under Case Stage 1052614 | yes | yes | From `case_status` = `Warm`. |
| 1121488 | `In-Active Client` | label (client) | under Case Stage 1052614 | yes | yes | From `case_status` = `Cold`. |
| 1082499 | `NY Client` | label (client) | under All Clients 1052619 | yes | yes | From Case `location` = New York. |
| 1132647 | `NJ Client` | label (client) | under All Clients 1052619 | yes | yes | From Case `location` = New Jersey. Name ends with a space in CentralReach. |
| 1132648 | `CO Client` | label (client) | under All Clients 1052619 | yes | yes | From Case `location` = Colorado. |
| 1052656 | `Home` | label (client) | under Client Service Location 1052616 | yes | yes | From `specific_home_location` = Child's House or More Than One Location. |
| 1052688 | `School` | label (client) | under Client Service Location 1052616 | yes | no | No HubSpot option yet. |
| 1052655 | `Clinic` | label (client) | under Client Service Location 1052616 | yes | no | No HubSpot option yet. |
| 1156741 | `Staffing Status` | label (client) | top level | yes | no | Parent of the staffing labels. Never sent itself. |
| 1156743 | `97151 Services` | label (client) | under Staffing Status 1156741 | yes | yes | From `staffing_status` = `97151 Services`. |
| 1156746 | `Staffed 97153` | label (client) | under Staffing Status 1156741 | yes | yes | From `staffing_status` = `Staffed 97153`. |
| 1156747 | `X 97153` | label (client) | under Staffing Status 1156741 | yes | yes | From `staffing_status` = `X 97153`. |
| 1156742 | `Pending 97151 Services` | label (client) | under Staffing Status 1156741 | yes | remove-only | Retired staffing label. Still in CentralReach on 2026-11-25. |
| 1156744 | `Pending 97153 Services` | label (client) | was under Staffing Status 1156741 | no | remove-only | Retired staffing label. Removed from CentralReach between the 2026-11-18 and 2026-11-25 reads. |
| 1156745 | `Starting 97153 Services` | label (client) | was under Staffing Status 1156741 | no | remove-only | Retired staffing label. Removed from CentralReach between the 2026-11-18 and 2026-11-25 reads. |
| 1082497 | `Aetna NY` | label (client) | under Funding Source 1052531 | yes | no | Client funding label. No payor labels are sent for now. |
| 1082498 | `Cigna NY` | label (client) | under Funding Source 1052531 | yes | no | Client funding label. No payor labels are sent for now. |
| 1124249 | `Cigna Colorado` | label (client) | under Funding Source 1052531 | yes | no | Client funding label. No payor labels are sent for now. Name ends with a space in CentralReach. |
| 1052532 | `Medicaid NY` | label (client) | under Funding Source 1052531 | yes | no | Client funding label. No payor labels are sent for now. |
| 1124247 | `Medicaid NJ` | label (client) | under Funding Source 1052531 | yes | no | Client funding label. No payor labels are sent for now. Name ends with a space in CentralReach. |
| 1124248 | `Medicaid Colorado` | label (client) | under Funding Source 1052531 | yes | no | Client funding label. No payor labels are sent for now. Name ends with a space in CentralReach. |
| 1107648 | `Carelon` | label (client) | under Funding Source 1052531 | yes | no | Client funding label. No payor labels are sent for now. The employee credential label is also named Carelon (1132654). Name ends with a space in CentralReach. |
| 1052620 | `Anthem BCBS` | label (client) | under Funding Source 1052531 | yes | no | Client funding label. No payor labels are sent for now. |
| 1052534 | `UHC` | label (client) | under Funding Source 1052531 | yes | no | Client funding label. No payor labels are sent for now. |

### CentralReach labels used on employees

| ID | Exact name in CentralReach | Type | Parent label, or field type | Exists in CentralReach on 2026-11-25 | Sent by the integration | Note |
|---|---|---|---|---|---|---|
| 1052618 | `All Employees` | label (employee) | top level | yes | yes | Base label. Always sent on a BCBA and a BT/RBT. |
| 1052643 | `Clinical` | label (employee) | under Departments 1052613 | yes | yes | Base label. Always sent on a BCBA and a BT/RBT; not sent on a client. |
| 1130668 | `BCBA` | label (employee) | under Credentials 1052612 | yes | yes | BCBA header label. Sent on every BCBA. Name ends with a space in CentralReach. |
| 1132655 | `NY Employee` | label (employee) | under All Employees 1052618 | yes | yes | From Work State(s) `location` containing New York. |
| 1107687 | `CO Employee` | label (employee) | under All Employees 1052618 | yes | yes | From Work State(s) `location` containing Colorado. |
| 1107686 | `NJ Employee` | label (employee) | under All Employees 1052618 | yes | yes | From Work State(s) `location` containing New Jersey. |
| 1157030 | `NM Employee` | label (employee) | under All Employees 1052618 | yes | no | Not sent yet; added when United Care begins work in New Mexico. |
| 1157031 | `VA Employee` | label (employee) | under All Employees 1052618 | yes | no | Not sent yet; added when United Care begins work in Virginia. |
| 1124246 | `BCBA Colorado` | label (employee) | under BCBA 1130668 | yes | yes | From `assign_states` containing Assign CO. Name ends with a space in CentralReach. |
| 1124245 | `BCBA LBA NJ` | label (employee) | under BCBA 1130668 | yes | yes | From `assign_states` containing Assign NJ. Name ends with a space in CentralReach. |
| 1052629 | `BCBA LBA NY` | label (employee) | under BCBA 1130668 | yes | yes | From `lba_licensure__ny` = `Yes`. |
| 1092164 | `GRAD Student- LBA NY` | label (employee) | under BCBA 1130668 | yes | yes | From `lba_licensure__ny` = `Grad Permit`. Name ends with a space in CentralReach. |
| 1107647 | `NY Medicaid` | label (employee) | under Billing Hold Medicaid affiliation 1103437 | yes | yes | From `ny_insurance_labels` option `MCD FFS-NY`. |
| 1107651 | `CO Medicaid` | label (employee) | under Billing Hold Medicaid affiliation 1103437 | yes | yes | From `co_insurance_labels` option `MCD-CO`. |
| 1107649 | `Aetna` | label (employee) | under New Employee On-boarding 1052545 | yes | yes | Stateless credential label: Aetna in New York, Colorado or New Jersey. |
| 1107650 | `Cigna` | label (employee) | under New Employee On-boarding 1052545 | yes | yes | Stateless credential label: Cigna in New York, Colorado or New Jersey. |
| 1132654 | `Carelon` | label (employee) | under New Employee On-boarding 1052545 | yes | yes | Stateless credential label: Carelon in New York or Colorado. A client funding label is also named Carelon (1107648). |
| 1132653 | `Salaried` | label (employee) | under Active Employee 1052621 | yes | yes | From `work_status` = `Salaried`. Name ends with a space in CentralReach. |
| 1103437 | `Billing Hold Medicaid affiliation` | label (employee) | under New Employee On-boarding 1052545 | yes | yes | From `cr_billing_hold_label` = `Yes`; removed when it returns to `No`. Also the parent of NY Medicaid and CO Medicaid. |
| 1052549 | `Admin` | label (employee) | under All Employees 1052618 | yes | no | Not mapped. Kept when an employee holds it. |
| 1052630 | `Behavior Technician NY` | label (employee) | under Behavior Technician/ RBT 1131825 | yes | yes | BT with Work State New York. |
| 1132650 | `Behavior Technician CO` | label (employee) | under Behavior Technician/ RBT 1131825 | yes | yes | BT with Work State Colorado. Name ends with a space in CentralReach. |
| 1132652 | `Behavior Technician NJ` | label (employee) | under Behavior Technician/ RBT 1131825 | yes | yes | BT with Work State New Jersey. |
| 1052631 | `RBT NY` | label (employee) | under Behavior Technician/ RBT 1131825 | yes | yes | RBT with Work State New York. |
| 1107692 | `RBT CO` | label (employee) | under Behavior Technician/ RBT 1131825 | yes | yes | RBT with Work State Colorado. |
| 1132651 | `RBT NJ` | label (employee) | under Behavior Technician/ RBT 1131825 | yes | yes | RBT with Work State New Jersey. Name ends with a space in CentralReach. |
| 1131825 | `Behavior Technician/ RBT` | label (employee) | under Credentials 1052612 | yes | no | BT/RBT header label. Decided on 2026-11-25 that every BT/RBT gets it; not built yet (code change needed). |

### Other CentralReach labels that exist and are not sent

Existence only. These labels are named in the United Care metadata workbook or sit next to a label that is. Active Client IA, its five Initial Assessment labels and Paused are to be sent (D-2026-11-26-27, D-2026-11-26-29; not built; Q-064). The seven Active Client sub-labels are not sent (D-2026-12-02-17; confirmation asked of United Care, Q-060). Discharged: Q-035.

| ID | Exact name in CentralReach | Type | Parent label | Exists in CentralReach on 2026-11-25 | Sent by the integration | Note |
|---|---|---|---|---|---|---|
| 1052614 | `Case Stage` | label | top level | yes | no | Category in the United Care workbook. |
| 1142656 | `Active Client IA` | label | under Case Stage 1052614 | yes | no | The workbook writes "Active Clients IA". Name ends with a space in CentralReach. |
| 1121491 | `Initial Assessment` | label | under Active Client IA 1142656 | yes | no | Name ends with a space in CentralReach. |
| 1052657 | `Pending IA Auth` | label | under Active Client IA 1142656 | yes | no |  |
| 1082206 | `IA In Process` | label | under Active Client IA 1142656 | yes | no |  |
| 1132634 | `IA Complete` | label | under Active Client IA 1142656 | yes | no |  |
| 1121490 | `Pending Ongoing Auth` | label | under Active Client IA 1142656 | yes | no | Name ends with a space in CentralReach. |
| 1132635 | `Service Ready` | label | under Active Client 1125427 | yes | no |  |
| 1052664 | `Restaffing- Paused (no BT)` | label | under Active Client 1125427 | yes | no |  |
| 1052646 | `Ongoing` | label | under Active Client 1125427 | yes | no | Name starts with a space in CentralReach. Name ends with a space in CentralReach. |
| 1132637 | `First three days` | label | under Ongoing 1052646 | yes | no |  |
| 1132638 | `Ongoing- 2nd BT needed` | label | under Ongoing 1052646 | yes | no |  |
| 1052663 | `Restaffing-BCBA Needed` | label | under Ongoing 1052646 | yes | no |  |
| 1132640 | `Reasessment` | label | under Ongoing 1052646 | yes | no | CentralReach's spelling. |
| 1052647 | `Discharged` | label | under In-Active Client 1121488 | yes | no | Name ends with a space in CentralReach. |
| 1052650 | `Paused` | label | under In-Active Client 1121488 | yes | no |  |
| 1132641 | `Diagnosis needed` | label | under Paused 1052650 | yes | no | On no workbook sheet. |
| 1129264 | `Inactive Insurance` | label | under Paused 1052650 | yes | no | On no workbook sheet. |
| 1052616 | `Client Service Location` | label | top level | yes | no | Category; parent of Home, School and Clinic. |
| 1052531 | `Funding Source` | label | top level | yes | no | Category; parent of the client funding labels. Name ends with a space in CentralReach. |
| 1052533 | `GHI` | label | under Funding Source 1052531 | yes | no | On no workbook row. |
| 1132951 | `Payment Plan` | label | under Funding Source 1052531 | yes | no | On no workbook row. Name ends with a space in CentralReach. |
| 1052612 | `Credentials` | label | top level | yes | no | Parent of BCBA 1130668 and Behavior Technician/ RBT 1131825. |
| 1052613 | `Departments` | label | top level | yes | no | Parent of Clinical 1052643. |
| 1052545 | `New Employee On-boarding` | label | top level | yes | no | Parent of Aetna, Cigna, Carelon and Billing Hold Medicaid affiliation. |
| 1052621 | `Active Employee` | label | under Employment Status 1052541 | yes | no | Parent of Salaried 1132653. |

A further 26 labels exist in CentralReach that neither this guide nor the workbook names (employment status, job title, department, service type, review and case-owner groups). They are not sent and are not listed here; some carry people's names.

### Other CentralReach metadata fields that nothing maps

These fields exist in CentralReach on 2026-11-25. No requirement in this guide and no workbook row asks for them, so nothing is sent.

| ID | Exact name in CentralReach | Type | Field type | Exists in CentralReach on 2026-11-25 | Sent by the integration | Note |
|---|---|---|---|---|---|---|
| 126219 | `Previous Therapy History` | client metadata | multi-line text | yes | no |  |
| 126220 | `Primary Care Physician` | client metadata | one-line text | yes | no |  |
| 140494 | `Supplies Sent` | client metadata | yes / no | yes | no |  |
| 142212 | `Previous Info` | client metadata | one-line text | yes | no |  |
| 126205 | `BCBA Certification #` | employee metadata | one-line text | yes | no |  |
| 126208 | `CAQH #` | employee metadata | number | yes | no |  |
| 126211 | `Employee Availability` | employee metadata | one-line text | yes | no |  |
| 126212 | `Employee Availability EXTRA` | employee metadata | one-line text | yes | no |  |
| 126213 | `Highest Degree Obtained` | employee metadata | single choice | yes | no |  |
| 126215 | `License#` | employee metadata | one-line text | yes | no |  |
| 126218 | `NPI Number` | employee metadata | one-line text | yes | no |  |
| 126221 | `RBT #` | employee metadata | one-line text | yes | no |  |
| 134445 | `Credentialed with Aetna` | employee metadata | one-line text | yes | no | Named in the United Care workbook. Labels only for now (D-2026-12-02-23); whether the fields are needed as well is to be confirmed with Danny (Q-062). Name ends with a space in CentralReach. |
| 134446 | `Credentialed with Medicaid CO` | employee metadata | one-line text | yes | no | Named in the United Care workbook. Labels only for now (D-2026-12-02-23); whether the fields are needed as well is to be confirmed with Danny (Q-062). |
| 134466 | `Credentialed with Cigna` | employee metadata | one-line text | yes | no | Named in the United Care workbook. Labels only for now (D-2026-12-02-23); whether the fields are needed as well is to be confirmed with Danny (Q-062). |
| 126217 | `NPI` | generic metadata | one-line text | yes | no |  |
| 144603 | `Test` | untyped metadata | one-line text | yes | no |  |

Together with the client and employee metadata tables above (33 and 9 fields), these 17 account for all 59 metadata fields: 37 client, 20 employee, 1 generic and 1 untyped.

### CentralReach core profile fields (no metadata ID)

These are standard CentralReach profile fields, addressed by name in the API, not by a metadata ID.

| Record | Field names | Confirmed by a live read |
|---|---|---|
| Client | `FirstName`, `LastName`, `DateOfBirth`, `Gender`, `PrimaryEmail`, `ExternalSystemId`, `GuardianFirstName`, `GuardianLastName`, `PhoneCell`, `AddressLine1`, `AddressLine2`, `City`, `StateProvince`, `ZipPostalCode` | Yes. All appear as keys on the saved client read. The client read returns the External System ID only when CentralReach holds one. |
| Employee | `firstName`, `lastName`, `dateOfBirth`, `gender`, `primaryEmail`, `externalSystemId` | Yes, on the saved employee read. |
| Employee | Address and phone fields | No. The saved employee read returns no address or phone keys, so their field names are not confirmed by a read. |
| Client and employee | `ContactForm` (set on create only) | No. No read returns the contact form, so the form names (Admin, Behavior Technician NY, RBT CO, Public Client Intake Form) are not confirmed by a read. |
| Client and employee | `contactId` (the CentralReach client ID or employee ID) | Yes. It is the value written back to HubSpot `client_id_number` or `employee_id`. |

### Facts about the CentralReach lists

- No client state label exists for New Mexico or Virginia. NM Employee and VA Employee are employee labels.
- No client funding label exists for Aetna or Cigna in New Jersey, Aetna in Colorado, or Other.
- No credential label exists for the New Jersey options `MCD-NJ` and `Horizon-NJ`.
- CentralReach has no field or label named "Active Staffed"; the field is Active Case Count (147882).
- CentralReach has no third or fourth insurance ID field: only Primary Insurance ID (131316) and Secondary Insurance ID (144601).
- CentralReach has one work address field for an employee, Work address (133819); there is no separate work street, city, state or postal code field.
- A label POST replaces the whole label set of a record (CentralReach label test of 2026-11-20), so a label is removed by leaving it out. The integration reads the record's labels immediately before every label write, so labels it does not map are kept.

## Old requirement IDs to new IDs

The alias table (old IDs such as C10, CASE-070, B4, BL6, T2, U-26, LV-41 against the new `ENTITY-TYPE-NNN` IDs) is in 08d-reference-old-ids.md: 365 old IDs, the 16 old IDs that map to no row, the old guide row names given in the ID cells, and the United Care workbook label rows.
