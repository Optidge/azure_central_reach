# How CentralReach labels get their values in production (read-only review, 2026-11-25)

Independently reviewed 2026-11-26; corrections applied.

Scope: design only, for all labels of Case, BCBA and BT/RBT. Source: the HubSpot production portal 50317927 automations (read with GET only, no records read), the guide text, the property definitions of both portals, and the CentralReach label list read on 2026-11-25 (102 labels). Nothing was written anywhere.

## Summary

1. 847 production workflows are listed. 843 were read in full. 4 returned HTTP 500 on every retry (IDs in "Not verified").
2. 208 of the 843 read a label-driving property in their trigger or set it with a Set-property action. 34 of them write a label-driving property other than the deal stage (24 on, 10 off). 37 more only move the Case stage (`dealstage`).
3. The integration never reads a "label". It reads HubSpot property values, so the real flow is: a person or a workflow sets the property, and the integration turns that value into a label.
4. Case Active / In-Active: staff move the Case stage (or the Case is created); workflow 1897621134 (on) then sets `case_status` to Warm or Cold. Nobody types `case_status`.
5. Case staffing: custom-code workflows 1894002331, 1894072613 and 1912980087 (all on) write `staffing_status`. Nobody types it. The code writes ten values (Hot Lead, Warm Lead, Cold Lead, Processing Leads, Pending 97151 Services, 97151 Services, Pending 97153 Services, Starting 97153 Services, Staffed 97153, X 97153) or blank; the integration sends only three labels, so seven values produce no label (the guide keeps the four lead values in HubSpot, L383).
6. Case state: `location` on the Case is calculated and read-only. No workflow sets it. Staff set the Guardian Contact's `location` (or a web form does, workflow 1821174130).
7. BCBA credential labels: the code workflow 1901062145 (on) fills `ny_insurance_labels`, `nj_insurance_labels` and `co_insurance_labels` when a payor status is Credentialed. It runs in add-only mode, so it never removes a label option. The guide says the labels are "kept in sync" (L772).
8. BCBA state, licence, billing hold and Salaried are typed by staff (`location`, `lba_licensure__ny`, `cr_billing_hold_label`, `work_status`). `assign_states` is appended by workflow 1894057529 and is never removed by a workflow.
9. BT/RBT: `location` and `bt_rbt_type` are typed by staff; three workflows also change them (1880264077, 1906890637, 1925181512). 1925181512 changes a Colorado BT to "BT to RBT", which gets no role label.
10. No production workflow touches `centralreach_creates_only`, `centralreach_updates_only`, `bcba_in_cr_checklist` or `work_status`, and none sets `enter_in_central_reach` or `entered_in_centralreach` on a Case or BCBA. Pending 97153 Services and Starting 97153 Services are not in CentralReach on 2026-11-25 (FAIL for the old guide claim of six staffing labels, see "Labels marked not in CR yet").

## Label table

"In CentralReach?" is checked against org_labels_2026-11-25.json (IDs exact from that file; names compared after trimming spaces, because ten labels carry a trailing space in CentralReach: NJ Client, Cigna Colorado, Medicaid NJ, Medicaid Colorado, Carelon 1107648, BCBA, GRAD Student- LBA NY, Salaried, Behavior Technician CO, RBT NJ). Guide lines are lines of guide.txt. "Mimic" is how a sandbox test should start: the first human or workflow step, not a direct write of the final property.

### Case (HubSpot Deal 0-3)

| CR label (ID) | In CentralReach? | Property and value that adds it | What removes it | How the property gets its value in production | Guide line | Sandbox test should mimic | Gaps |
|---|---|---|---|---|---|---|---|
| All Clients (1052619) | yes, 1052619 | none, always sent | never removed | not a HubSpot value | L321 | nothing to do | none |
| Active Client (1125427) | yes, 1125427 | `case_status` = Warm | `case_status` = Cold (label replaced by In-Active Client) | Workflow 1897621134 (on) re-runs on every `dealstage` change. Stages closedlost, 1315313037, 1136629070, 1332962645, 1344955718 set Cold; the listed active stages set Warm. 1760628350 (on) sets Warm when a Case is created. 1687485365 (on) sets Warm at stage 1136629065. Older flows 1785081403, 1807925138, 1808049410 are off. Property is not calculated and not read-only, but no staff step is needed | L382, L680 | Create the Case, then move the Case stage; let the workflow set `case_status`. Do not type `case_status` | Guide L726 skips the four Cleanup stages; the workflow sets Cold on one of them (1332962645) and Warm on 1383894301, 1383894302 and 1383894303. The integration skips them, so no label is sent |
| In-Active Client (1121488) | yes, 1121488 | `case_status` = Cold | `case_status` = Warm | same as above | L382, L680 | move the Case to Paused, Disqualified, Discharged or Closed Lost | same as above |
| 97151 Services (1156743) | yes, 1156743 | `staffing_status` = 97151 Services | value changes or goes blank | Custom-code workflows 1894002331 (on; re-runs when stage, BT, BCBA, auth or date fields change), 1894072613 (on; "Daily Counter Refresh"), 1912980087 (on; "1 PM Start Date Switch"). Code writes the value from the stage. Staff do not type it | L383, L681 | Move the Case to the stage and fill the fields the code reads (Primary BT, start dates, auth status). Do not type `staffing_status` | see staffing gap below |
| Staffed 97153 (1156746) | yes, 1156746 | `staffing_status` = Staffed 97153 | value changes or goes blank | same three workflows | L383, L681 | same; for the 1 PM switch the start date must be set and the 1912980087 run waited for | none beyond staffing gap |
| X 97153 (1156747) | yes, 1156747 | `staffing_status` = X 97153 | value changes or goes blank | same three workflows | L383, L681 | same | none beyond staffing gap |
| Pending 97151 Services (1156742) | yes, 1156742 (guide L214: being removed; not sent) | `staffing_status` = Pending 97151 Services | not sent | same three workflows write this value | L214, L681 | same | Workflows still write it (Intake Complete stage); the integration sends no label for it |
| Pending 97153 Services, Starting 97153 Services | NOT IN CR YET (absent from the 2026-11-25 read; IDs 1156744 and 1156745 in the guide do not exist) | `staffing_status` = Pending 97153 Services or Starting 97153 Services | not sent | same three workflows write these values | L214, L383, L681 | same | Workflows and the property options still carry them; guide says they are retired |
| CO Client (1132648), NJ Client (1132647), NY Client (1082499) | yes, all three | Case `location` = Colorado, New Jersey, New York | value changes | `location` on the Case is calculated and read-only. No workflow sets it. Workflow 1831205561 (on) triggers on the Case's own `location` being known and sets the Case properties `s` and `service__stateregion_2`. The Contact `location` is staff-typed or set by web-form workflow 1821174130 (on), but nothing links it to the Case calculation | L384, L737 | Create the Case with its Guardian Contact (set the Contact `location` as staff do), then read the Case `location` back; never write the Case `location`. The calculation source is unknown, so confirm it before relying on the Contact | The calculation source is not in the property definition (see Not verified) |
| Home (1052656) | yes, 1052656 | `specific_home_location` = Child's House or More Than One Location | value changes | Typed by staff on the Case. 31 workflows read it; none set it | L385, L738 | Type the value on the Case as staff do | none |
| School (1052688), Clinic (1052655) | yes, both | no HubSpot option exists | n/a | n/a | L385, L739 | none | Workbook asks for them; nothing sets them (no option on `specific_home_location`) |
| Funding labels (Aetna NY 1082497, Cigna NY 1082498, Cigna Colorado 1124249, Medicaid NY 1052532, Medicaid NJ 1124247, Medicaid Colorado 1124248, Carelon 1107648, Anthem BCBS 1052620, UHC 1052534) | yes, all nine | `insurance_primary` plus Case `location` | not sent | `insurance_primary` is staff-typed. 1752086059 (on) sets Medicaid FFS when `n1_what_type_of_insurance` is Medicaid | L386-388, L745-756 | none, the integration sends no payor label (guide G19) | Aetna or Cigna in NJ, Aetna in CO and Other have no CR label |

### BCBA (production 2-48354212)

| CR label (ID) | In CentralReach? | Property and value that adds it | What removes it | How the property gets its value in production | Guide line | Sandbox test should mimic | Gaps |
|---|---|---|---|---|---|---|---|
| All Employees (1052618), Clinical (1052643) | yes, both | none, always sent | never | not a HubSpot value | L321 | nothing to do | none |
| BCBA (1130668) | yes, 1130668 | every BCBA record | never | not a HubSpot value | L416, L768 | create the BCBA record | none |
| CO Employee (1107687), NY Employee (1132655), NJ Employee (1107686) | yes, all three | `location` (checkbox) contains Colorado, New York, New Jersey | option unticked | Typed by staff on the BCBA record. 1793775020 (on) reads it. No workflow sets it | L416, L767 | tick the Work State(s) boxes by hand | NM Employee 1157030 and VA Employee 1157031 exist in CR; not sent |
| BCBA Colorado (1124246), BCBA LBA NJ (1124245) | yes, both (names carry a trailing space in CR) | `assign_states` contains Assign CO or Assign NJ | option removed | Appended by 1894057529 (on) when `hiring_checkpoints` is Fully Onboarded or Hiring Complete and a state credentialing status is active (or Grad Permit for NY). Six older flows (1890376092, 1890376097, 1890376214, 1893055136, 1893056019, 1893056028) are off. Staff can tick the box. Nothing removes an option. If the off flows 1893055136, 1893056019 or 1893056028 were turned on they would replace the whole `assign_states` value (static value, not append) | L417, L769 | set `hiring_checkpoints` and the credentialing status and let 1894057529 append; or tick the box | The workflow only appends. Assign NY has no label by design |
| BCBA LBA NY (1052629) | yes, 1052629 | `lba_licensure__ny` = Yes | value changes | Typed by staff | L417, L770 | type the value | none |
| GRAD Student- LBA NY (1092164) | yes, 1092164 | `lba_licensure__ny` = Grad Permit | value changes | Typed by staff, or set by 1904713372 (on; when `ny_bcba_a_grad_permit_holder` = Yes) or 1906889895 (on; when `grad_permit_status` = Grad Permit) | L417, L771 | set `ny_bcba_a_grad_permit_holder` = Yes and let 1904713372 set the licence | none |
| Aetna (1107649), Cigna (1107650), Carelon (1132654), NY Medicaid (1107647), CO Medicaid (1107651) | yes, all five | `ny_insurance_labels`, `nj_insurance_labels`, `co_insurance_labels` option (for example Aetna-NY, MCD FFS-NY, Cigna-CO, NJ option Aetna) | option unticked | Code workflow 1901062145 (on) ticks the option when the payor status (`enrollment_status__ny_aetna`, `ny_cigna__status`, `ny_carelon__status`, `ny_medicaid__status`, `co_medicaid__status` and the nj/co payor statuses) is Credentialed (NY Medicaid stores Credentialing). Constant `MODE = 'add_only'`: it never unticks. Statuses are typed by staff except Ready For Enrollment (1933965576, 1933964171 on; 1820986522 off), Affiliation and New Enrollment on `ny_medicaid__status` (1794987310, 1794987402 on) | L419-L420, L772-773 | set the payor status to Credentialed on the BCBA and let 1901062145 tick the option; do not tick the label field | Guide says "kept in sync"; the code only adds. Whether the code ticks the NJ options Aetna and Cigna is not verified (it matches option text to the status name) |
| Billing Hold Medicaid affiliation (1103437) | yes, 1103437 (parent of NY Medicaid and CO Medicaid) | `cr_billing_hold_label` = Yes | value set to No | Typed by staff. 1875908387 (on) stamps `cr_billing_hold_date` and creates an alert and task asking staff to set No after a Medicaid check | L421, L774 | type Yes, later No | none |
| Salaried (1132653) | yes, 1132653 | `work_status` = Salaried | value changes to Hourly | Typed by staff. No workflow reads or sets it | L415, L640 | type the value | none |

### BT/RBT (production 2-48354559)

| CR label (ID) | In CentralReach? | Property and value that adds it | What removes it | How the property gets its value in production | Guide line | Sandbox test should mimic | Gaps |
|---|---|---|---|---|---|---|---|
| All Employees (1052618), Clinical (1052643) | yes, both | none, always sent | never | not a HubSpot value | L321 | nothing to do | none |
| Behavior Technician/ RBT header (1131825) | yes, 1131825 (parent of the six role labels) | not a HubSpot value | never | not a HubSpot value | none found in L446-447 | none | The guide table does not list the header |
| CO Employee (1107687), NY Employee (1132655), NJ Employee (1107686) | yes, all three | `location` (checkbox) contains Colorado, New York, New Jersey | option unticked | Typed by staff. 1880264077 (on) sets New York from the city. Recruiting flows 1901442210 and 1923107146 create the BT/RBT record with `location` set to the job state (New York, New Jersey, Colorado, New Mexico or Virginia). 1844347250 and 1905354358 (on) read it | L446, L785 | tick the boxes by hand, or fill the city and let 1880264077 set New York | NM Employee 1157030 and VA Employee 1157031 exist; not sent |
| Behavior Technician CO (1132650), NY (1052630), NJ (1132652) | yes, all three | `bt_rbt_type` = BT and `location` contains the state | type or state changes | `bt_rbt_type` is typed by staff. 1906890637 (on) sets BT when `rbt_verification` = Expired RBT | L447, L786 | type BT and the Work State | none |
| RBT CO (1107692), NY (1052631), NJ (1132651) | yes, all three | `bt_rbt_type` = RBT and `location` contains the state | type or state changes | Typed by staff | L447, L786 | type RBT and the Work State | none |
| (no label) | n/a | `bt_rbt_type` = BT to RBT | n/a | 1925181512 (on) changes a Colorado BT with `rbt_bacb_verification` = Yes to BT to RBT | L447 | none | That value gets no role label; the Colorado BT loses nothing but gains no label (guide decision 16) |

## Production workflows involved

Only workflows that set a label-driving property are listed in full; "reads" means the property is in the enrollment trigger.

### Set a label-driving property (non-stage)

| ID | Name | On/off | Object | Sets |
|---|---|---|---|---|
| 1897621134 | Case - Active / Inactive Status by Stage (Case Status) | on | Case | `case_status` Cold or Warm, on `dealstage` change |
| 1760628350 | 1. Case Creation - Any Time | on | Case | `case_status` Warm on Case created |
| 1687485365 | Pipeline is "Client Pipeline", stage is "Send Intake Form" | on | Case | `case_status` Warm |
| 1785081403, 1807925138, 1808049410 | Case Status / Case Tags (Inactive, Active) | off | Case | `case_status` Cold or Warm |
| 1894002331 | Case - Board View - Stage Detail | on | Case | `staffing_status` by code |
| 1894072613 | Case - Board View - Stage Detail - Daily Counter Refresh | on | Case | `staffing_status` by code |
| 1912980087 | Case - Staffing Status - 1 PM Start Date Switch | on | Case | `staffing_status` by code |
| 1752086059 | Insurance 1 = Medicaid (triggers when `n1_what_type_of_insurance` = Medicaid FFS) | on | Case | `insurance_primary` Medicaid FFS |
| 1821174130 | Contact - Web Form - Full name to F&L | on | Contact | `location` New York, New Jersey, Colorado |
| 1894057529 | BCBA Credentialing/Enrollment - Assign States (NY / NJ / CO, additive) | on | BCBA | `assign_states` append Assign NY, NJ, CO |
| 1890376092, 1890376097, 1890376214, 1893055136, 1893056019, 1893056028 | older assign-state flows | off | BCBA | `assign_states` |
| 1904713372, 1906889895 | Grad Permit populate flows | on | BCBA | `lba_licensure__ny` Grad Permit |
| 1901062145 | BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO) | on | BCBA | `ny_insurance_labels`, `nj_insurance_labels`, `co_insurance_labels` by code, add-only |
| 1933965576, 1933964171 | BCBA - NY / CO LBA Complete - Credentialing Task + Date | on | BCBA | payor statuses = Ready For Enrollment |
| 1820986522 | BCBA - LBA Complete - Credentialed Started | off | BCBA | payor statuses = Ready For Enrollment |
| 1794987310, 1794987402 | Medicaid - NY - Status 1B / 1A | on | BCBA | `ny_medicaid__status` Affiliation, New Enrollment |
| 1880264077 | Location temp | on | BT/RBT | `location` New York |
| 1906890637 | Onboarding- NEEDS STATE EDITS  assigning BT Status to Expired RBT | on | BT/RBT | `bt_rbt_type` BT |
| 1925181512 | Alert to make a Bt into BT to RBT for Colorado add any states that has that requirement | on | BT/RBT | `bt_rbt_type` BT to RBT |
| 1902264372 | BT/RBT - 365 Days After Last Day as Primary BT - Onboarding Reset | on | BT/RBT | `entered_in_centralreach` No- Made Inactive |
| 1898463564, 1898464654 | Active Cases Sync (Case and BT) | on | Case, BT/RBT | `active_cases_count` by code |
| 1901442210 | Recruiting - Apploi BT/RBT Applicant - Create BT/RBT in Apploi from Link | on | Contact-triggered, creates BT/RBT | `location` = job state on the new BT/RBT |
| 1923107146 | Recruiting - Apploi Sync - Run (BT/RBT applicants from Apploi API) | on | Contact-triggered, creates BT/RBT | `location` = job state (can be New Mexico or Virginia) |

### Move the Case stage (drive `case_status` and `staffing_status`)

On: 1776029481, 1785190179, 1797292545, 1798414204, 1821173665, 1824043929, 1824144297, 1827461139, 1838386068, 1840641351, 1840712537, 1844419340, 1844419864, 1844419867, 1845042843, 1845530904, 1857851396, 1861960885, 1877321879, 1892818197, 1892841352, 1893013430, 1897035302, 1901059373, 1901059374, 1901059761, 1902308103, 1905606726. Off: 1760689277, 1764650317, 1830832275, 1844419976, 1845497779, 1852432926, 1890156920, 1915181624, 1915203615.

### Read a label-driving property only

80 Case workflows (54 on) trigger only on `dealstage` (alerts, tasks, emails); none set a label property. Non-stage readers, all on unless marked: Case location/insurance (1755139496, 1755145747, 1808044131, 1828016689, 1828045622, 1831205561, 1845885610, 1847858731, 1882664780, 1902338412, 1909854795, 1910820508; off 1755202095, 1809595827, 1845529528, 1874987602, 1847833471); BCBA (1793775020 `location`; 1809273637, 1893120925, 1893121714, 1893122929, 1905807220, 1905809181, 1905840805 `assign_states` and insurance labels; 1875908387 `cr_billing_hold_label`; 1834403612, 1834461296, 1794987372, 1794987414 payor statuses; 1824145691, 1848177573, 1857674278, 1859425176, 1904713339, 1904776868 `lba_licensure__ny`); BT/RBT (1844347250, 1905354358, 1906477701, 1880193028 `location`; 1783523645, 1844418380, 1845536521, 1898482284, 1898505285, 1902231054, 1902240922, 1902240930, 1906613898, 1927830156, 1927943074, 1931030695 `entered_in_centralreach`; 1902113314, 1916451769, 1924978592 `bt_rbt_type`).

## Gaps

1. Guide L772 says the BCBA insurance label fields are kept in sync by a live workflow. Workflow 1901062145 is add-only; nothing unticks an option, so a removed credential stays unless staff untick it.
2. The staffing workflows write ten `staffing_status` values; the integration sends three labels. Hot Lead, Warm Lead, Cold Lead, Processing Leads, Pending 97151 Services, Pending 97153 Services and Starting 97153 Services produce no label.
3. Workflow 1925181512 moves Colorado BTs to "BT to RBT", which has no role label.
4. `assign_states` is only appended (1894057529); no workflow removes an option, so BCBA Colorado and BCBA LBA NJ stay on until staff untick. The off flows 1893055136, 1893056019 and 1893056028 would replace the whole value if turned on.
5. No production workflow exists for `centralreach_creates_only` or `centralreach_updates_only` (the guide says to deploy them from the sandbox, L268).
6. Case `location` (state label) depends on a calculation not visible in the property definition.
7. School and Clinic labels exist in CentralReach; nothing sets them.
8. BT/RBT header label 1131825 is not in guide L446-447.
9. Custom-code workflows hard-code production object IDs (for example 2-48354212 in 1901062145) and use the production app token secret, so they will not run in the sandbox unchanged.

## Production workflows to turn on (or build) in the sandbox

The client turns these on in the sandbox himself. Each needs the sandbox object IDs. The three staffing code workflows (1894002331, 1894072613, 1912980087) hard-code no object IDs and need only the token secret changed (their 25 hard-coded stage IDs all exist in the sandbox pipeline). Object IDs are hard-coded in 1901062145, 1898463564, 1898464654, 1902264372, 1901442210 and 1923107146, which also need the token secret changed.

| ID | Name | Object | Sets |
|---|---|---|---|
| 1897621134 | Case - Active / Inactive Status by Stage (Case Status) | Case | `case_status` |
| 1760628350 | 1. Case Creation - Any Time | Case | `case_status` Warm on create |
| 1894002331 | Case - Board View - Stage Detail | Case | `staffing_status` |
| 1894072613 | Case - Board View - Stage Detail - Daily Counter Refresh | Case | `staffing_status` |
| 1912980087 | Case - Staffing Status - 1 PM Start Date Switch | Case | `staffing_status` |
| 1821174130 | Contact - Web Form - Full name to F&L | Contact | `location` |
| 1894057529 | BCBA Credentialing/Enrollment - Assign States (additive) | BCBA | `assign_states` |
| 1901062145 | BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO) | BCBA | `ny_`, `nj_`, `co_insurance_labels` |
| 1904713372, 1906889895 | Grad Permit populate flows | BCBA | `lba_licensure__ny` |
| 1933965576, 1933964171 | BCBA NY / CO LBA Complete | BCBA | payor statuses Ready For Enrollment |
| 1880264077 | Location temp | BT/RBT | `location` |
| 1906890637 | Assign BT status to Expired RBT | BT/RBT | `bt_rbt_type` |
| 1925181512 | BT to BT to RBT for Colorado | BT/RBT | `bt_rbt_type` |
| 1898463564, 1898464654 | Active Cases Sync | Case, BT/RBT | `active_cases_count` |
| 1901442210, 1923107146 | Recruiting - Apploi BT/RBT creation flows | BT/RBT (created) | `location` |
| 1875908387 | BCBA Enrollment Medicaid Set Billing Hold date | BCBA | `cr_billing_hold_date` (stamp only, optional) |
| (build) | Case creates and updates gate ticking | Case, BCBA, BT/RBT | `centralreach_creates_only`, `centralreach_updates_only` (exist in the sandbox per guide L268) |

Stage movers (list above) are needed only to reproduce a Case moving through the pipeline by workflow instead of by hand.

## Labels marked not in CR yet

| Source (guide.txt line or workbook row) | Label or stage | Marked | 2026-11-25 CentralReach read |
|---|---|---|---|
| L713 | stages Contact Client, Established Contact, Sent Application, Intake In Process (no label name) | "not in CR yet" (client enters CR at Intake Complete) | no label involved; Case created in CR at Intake Complete |
| L720, L721, L725, L726 | stages Restaffing-BCBA AND BT Needed, Reassessment, Closed Lost, the four Cleanup stages (no label name) | "not in [the client's] list" | no label involved; labels now come from `case_status` and `staffing_status` |
| L739, workbook CL-27 | School | workbook wording "does not yet exist but we will need for future" (guide L739: "Sheet marks these as future") | now exists, ID 1052688 |
| L739, workbook CL-28 | Clinic | same | now exists, ID 1052655 |
| L756 | funding labels for Aetna or Cigna in NJ, Aetna in CO, Other | "no CR label" | still absent (no such label in the 102-label read) |
| L773 | credential labels for MCD-NJ and Horizon-NJ | "no CR label" | still absent (guide L419: MCD-NJ and Horizon-NJ send no label) |
| L773 | Aetna-CO, Cigna-CO, Carelon-CO | "no CR label in the sheet" | resolved: Aetna 1107649, Cigna 1107650, Carelon 1132654 exist |
| L681 | Pending 97153 Services, Starting 97153 Services | "created" (11/18) | still absent; guide L214 says do not create them |
| L214 | Pending 97151 Services | "being removed" | exists, ID 1156742; not sent |
| L416, L446, L767, L785 | NM Employee, VA Employee | "exist but not sent" | exist, IDs 1157030 and 1157031 |

## Not verified

1. Four workflows returned HTTP 500 on every retry and are unread: 1798910285, 1874505830, 1874505846, 1885300553 (all four are Case workflows named as alerts; their actions are not read, so whether they touch a label property is not confirmed).
2. The Case `location` calculation: the property definition does not return a formula, so its source property is not confirmed (workflow 1831205561 reads the Case's own `location`, so it does not show the source).
3. The 5 AM and 1 PM run times: the workflow definitions of 1894072613 and 1912980087 carry no schedule field, so the clock times are not confirmed.
4. Custom-code workflows were searched for property names as text; a property written through a computed key would not show.
5. Whether 1901062145 ticks the NJ options Aetna and Cigna (it matches option text to the status property name).
6. Sandbox workflows were not compared (per the client's instruction).
7. Raw responses are in the scratchpad `prod-flows` folder (they contain staff names); none are copied here. The read script is `scripts/sandbox/prod-workflow-reads.mjs` (GET only; 800 calls; HUBSPOT_SERVICE_KEY; portal 50317927 confirmed by account-info before any flow read).
