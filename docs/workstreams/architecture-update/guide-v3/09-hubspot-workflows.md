# HubSpot workflows the integration depends on (sandbox and production)

> Index: 00-start-here.md. Current as of 2026-12-02 (latest decision D-2026-12-02-25).

The integration never reads a "label" or a "trigger" in HubSpot. It reads property values, and HubSpot workflows do two jobs around it: they tell Azure that a record changed (the webhook workflows), and they set the properties the integration reads (status, staffing, credential, coordinator and gate properties). This piece lists those workflows in the sandbox (52311591) and in production (50317927), what each sets, and what was found wrong on 2026-11-25. HubSpot production is read-only for this project: every workflow is built and proven in the sandbox first, then deployed from the sandbox to production.

## Kinds of workflow and what each does

| Kind | What it does | Who reads the result |
|---|---|---|
| Webhook (ongoing refresh) workflow, one per object | When a watched property changes, sends the record ID and object type to the Azure endpoint. | Azure. It fetches the record and compares the full mapped state. |
| Creates workflow, one per object | Ticks `centralreach_creates_only` on a new record that is Entered and has no CentralReach ID. | The integration's gate: a record with no CentralReach ID is created only when the box is true. |
| Promote workflow, one per object | After the integration creates the record and writes its CentralReach ID, ticks `centralreach_updates_only`. | The integration's gate: a record with a CentralReach ID is updated only when the box is true. |
| Coordinator export workflow (Case and BCBA) | Custom code. Reads the record owner, finds the matching Team Member record and fills the four Care Coordinator properties. | The integration reads `care_coordinator_first_name`, `care_coordinator_last_name`, `care_coordinator_email` and `coordinator_export_status`. |
| Label-driving workflows (status, staffing, licence, credential) | Set `case_status`, `staffing_status`, `assign_states`, `lba_licensure__ny`, the three insurance label fields and others. | The integration turns each value into a CentralReach label. |
| Contact creation workflow (BCBA, BT/RBT) | Creates the associated Contact for a new employee record; the Contact then feeds the read-only synced fields on the record. | The integration reads the synced fields on the record, never the Contact. |

No separate Contact workflow is built for the Guardian fields. The Guardian first name, last name, email and phone are Case property-sync fields, so a Guardian edit reaches CentralReach through the Case webhook workflow, the poller or the daily sweep.

## Shared webhook definition (every webhook workflow)

| Setting | Value |
|---|---|
| HTTP method | POST |
| Endpoint | `https://centralreachserverless-hffge8hxdxh6apd9.eastus2-01.azurewebsites.net/api/hubspot-webhook` |
| Query parameters | None |
| Request body key 1 | `recordId`: the enrolled record's Record ID (`hs_object_id`) |
| Request body key 2 | `objectTypeId`: a fixed value per workflow, the object type of the portal the workflow runs in |
| Body scope | IDs only. No patient or staff field value is in the body. |
| Outputs available to the workflow | Execution state, server response, HTTP status code |
| Signature | HubSpot signs the request; the integration verifies it with the client secret of the portal's private app. The workflow definition does not show the signature settings. The secret for sandbox 52311591 was updated on 2026-11-16. |

`objectTypeId` to send, by portal:

| Workflow object | Production | Sandbox 52311591 |
|---|---|---|
| Case | `0-3` | `0-3` |
| BCBA | `2-48354212` | `2-72890322` |
| BT/RBT | `2-48354559` | `2-72890325` |

The body carries no marker of which workflow sent it. A creates-path notice and an ongoing-refresh notice for the same record look the same. Azure decides what to do from the record's current state: the gate checkboxes, the CentralReach ID and the Entered property.

## Trigger rules for the webhook workflows

1. **Each watched property is two triggers.** "Property value changed, new value is known" and "Property value changed, new value is unknown", joined by OR. The second one is what tells Azure about a cleared field.
2. **A trigger watches a change; it does not check a value.** A workflow that watches `enter_in_central_reach` fires on any change to it, not only on Yes. The integration enforces the Yes rule and the gate.
3. **Use triggers, not segment membership, for repeat signals.** A record can stay in a segment through many edits without a new entry event.
4. **Keep the CentralReach ID and link properties out of every trigger list**, so the integration's own write-back does not start another sync.
5. **A workflow cannot trigger on an association label.** Staffing changes are signalled by the five name properties that change with them: `supervising_bcba_name`, `ia_bcba_name`, `reassessment_bcba_name`, `current_primary_bt`, `current_primary_bt_2`. The roles SUB BCBA, Outgoing SUB BCBA, Outgoing Supervising BCBA and Outgoing BT 1 / 2 have no signal of their own; a change to one of them reaches CentralReach with the Case's next sync or at the daily sweep, so up to about 24 hours later (accepted for go-live).
6. **The Case trigger list must hold the Guardian sync properties and the state**: `guardian_first_name`, `guardian_last_name`, `email`, `phone` and `location`.
7. **The Case and BCBA workflows trigger on the Care Coordinator properties, not on the record owner.** The coordinator export workflow is the one that watches the owner.
8. **The Workday ID check needs a trigger on `workday_id` and on the checklist property** (`btrbt_in_cr_checklist`, `bcba_in_cr_checklist`). The guide records this trigger as still to be set up.
9. **The trigger lists are kept in HubSpot by Zeke.** The integration does not check them. A mapped property that is missing from a trigger list is still caught by the poller and the daily sweep.
10. **Two workflows can send a notice for one change.** A change of `entered_in_centralreach` on a linked BT/RBT can fire both the entry trigger and the refresh trigger. Azure must handle the duplicate safely; this is to be proven in sandbox testing.

Whether a change to a Contact-synced field on a BCBA or BT/RBT fires that employee's webhook workflow is still to be proven in sandbox testing. Until then the poller and the daily sweep cover it.

## Sandbox 52311591: workflows and lists in place

State on 2026-11-25. Names, IDs and on/off come from read-only reads of the sandbox workflow definitions made that day in the testing chat; they were not re-read for this guide.

| Workflow name | ID | Object | On / off | What it does |
|---|---|---|---|---|
| CR - Case Ongoing Refresh | 1931927833 | Case | on | Webhook workflow. Enrolment filter holds `sandbox_test_field` = yes. |
| CR - BCBA Ongoing Refresh | 1929929369 | BCBA | on | Webhook workflow. Enrolment filter holds `sandbox_test_field` = yes. |
| CR - BT-RBT Ongoing Refresh | 1931820080 | BT/RBT | on | Webhook workflow. Enrolment filter holds `sandbox_test_field` = yes. |
| CR creates after cutover - Case | 1936103707 | Case | on | Ticks `centralreach_creates_only`: Entered = Yes, no CentralReach ID, create-date filter. |
| CR creates after cutover - BCBA | 1936137336 | BCBA | on | Same, for the BCBA. |
| CR creates after cutover - BT/RBT | 1936103012 | BT/RBT | on | Same, for the BT/RBT. |
| CR promote after create - Case | 1935391552 | Case | on, event-triggered | Ticks `centralreach_updates_only` after the integration writes the CentralReach ID. |
| CR promote after create - BCBA | 1935383679 | BCBA | on, event-triggered | Same, for the BCBA. |
| CR promote after create - BT/RBT | 1935391616 | BT/RBT | on, event-triggered | Same, for the BT/RBT. |
| [Sandbox] Case - Record owner coordinator export v2 (Cloned on 11/23/2026) | 1933886108 | Case | on, re-enrolment on | Coordinator export. Triggers on any change of the Case owner. |
| [Sandbox] BCBA - Record owner coordinator export v2 | 1932723082 | BCBA | on, re-enrolment off | Coordinator export for the BCBA. |
| BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO) | 1925724481 | BCBA | on | Custom code. Ticks the insurance label options when a payor status is Credentialed. Add-only. |
| (name not recorded) BT/RBT Contact creation workflow | 1925735491 | BT/RBT | on | Creates the associated Contact for a new BT/RBT record. |
| BCBA - Work Email Becomes Primary (UCABA Email Address -> Email, personal to backup, Contact primary) | 1925711000 | BCBA | on | Copies `ucaba_email_address` to `email`. From 2026-12-02 the integration is to read `ucaba_email_address` as the BCBA primary email (BCBA-F-005, D-2026-12-02-03); the code reads `email` until that change is built. |
| Case - Board View - Stage Detail - Daily Counter Refresh | 1925725367 | Case | on | Carries the name of production staffing workflow 1894072613. The read found no `staffing_status` write in its actions. |
| Sandbox - CentralReach - Case Ongoing Refresh | 1928203542 | Case | off | Earlier webhook workflow. No `sandbox_test_field` filter. |
| Sandbox - CentralReach - BCBA Ongoing Refresh | 1928027550 | BCBA | off | Earlier webhook workflow. No `sandbox_test_field` filter. |
| Sandbox - CentralReach - BT-RBT Ongoing Refresh | 1928031349 | BT/RBT | off | Earlier webhook workflow. No `sandbox_test_field` filter. |
| Sandbox - CentralReach - BT-RBT Ongoing Refresh v2 - List Gated | 1929808985 | BT/RBT | off | Earlier webhook workflow. |

Sandbox test lists (set up 2026-11-17): "Sandbox Test - Deals" (list 1463), "Sandbox Test - BCBAs" (list 1464) and "Sandbox Test - BT/RBTs" (list 1465). A record enters its list when `sandbox_test_field` is true. Every sandbox workflow that sends a webhook is limited to these test records, and the integration enforces the same checkbox itself (the gate rules are in 01-rules-all-entities.md).

How the creates and promote workflows are meant to work:

- **Creates workflow.** Triggers on Entered = Yes, on a record with no CentralReach ID, created on or after the cutover date (records created on the cutover day count). It is never ticked on a person who is already in CentralReach. The sandbox cutover date is the day of the sandbox deploy.
- **Promote workflow.** Fires only when the integration wrote the CentralReach ID: the ID changes to known, `centralreach_creates_only` is true and the CentralReach link property is known. It does not fire when staff type a CentralReach ID by hand.
- Nothing unticks a gate checkbox automatically. A person unticks it to stop a record.

## Sandbox workflow findings of 2026-11-25

Each finding carries its verification state: **verified by live read** (a read-only read of the sandbox workflow definition, made on the date shown) or **from the testing chat, not independently verified**.

| # | Finding | What it means | Verification state | Fix and status |
|---|---|---|---|---|
| 1 | The three creates workflows (Case 1936103707, BCBA 1936137336, BT/RBT 1936103012) enrol only a record whose create date is today, US Eastern time: "between today and today + 1 day". | It is a rolling filter, not a fixed cutover date. A record created one day and Entered the next is never enrolled. The rule ("created on or after the cutover date") stands; the workflows do not match it yet. | Verified by live read (sandbox definitions, 2026-11-25). | Change the filter to a fixed date before the production deploy. Not done. |
| 2 | The Case webhook workflow (1931927833) had no trigger on `enter_in_central_reach` or on `centralreach_creates_only`. | The first test Case of 2026-11-25 was created by the poller, not by the webhook. A webhook sent on Entered alone arrives before the creates workflow ticks the box and is skipped at the gate, so the workflow needs a trigger on Entered and one on `centralreach_creates_only`. | Case workflow: verified by live read (2026-11-24: no `enter_in_central_reach` trigger); the result on the test Case is from the testing chat. | Add the two triggers in HubSpot (Zeke). Not confirmed done. |
| 3 | The BCBA webhook workflow (1929929369) has the same trigger gap. The BT/RBT workflow (1931820080) does trigger on `entered_in_centralreach`. | Same as finding 2 for the BCBA. The three employee creates of 2026-11-25 did arrive by webhook. | From the testing chat, not independently verified. | Check the BCBA workflow and add the two triggers (Zeke). The check is owed. |
| 4 | The Case webhook workflow's trigger list did not match the mapped properties: it still held the retired `client_service_hours_total` and `full_home_address`, and lacked `bt_rbt_2_work_schedule`, `service__stateregion_2`, `referral_other` and the three coordinator properties. | A change to a missing property waits for the poller or the daily sweep. | Verified by live read (2026-11-24). Whether it was corrected since is not verified. | Correct the list in HubSpot (Zeke). |
| 5 | Case coordinator export (1933886108): the custom code named the BCBA object type instead of the Case object `0-3`, so it wrote nothing and `coordinator_export_status` stayed blank. | The Care Coordinator is sent only when the status is `ready`. | Cause: verified by live read (2026-11-25). Correction: from the testing chat (status `ready` seconds after create on four test Cases), not independently verified. | Corrected by Zeke. |
| 6 | BCBA coordinator export (1932723082): the code must name the BCBA object of its portal (sandbox `2-72890322`). The two records of 2026-11-25 disagree on its state: one read shows the BCBA object in the code; the later testing note says it then held `0-3` and failed. | Until it is right, the BCBA Care Coordinator (140495) is not sent. | Not verified. The later note is from the testing chat. | Read the workflow and correct the constant if needed (Zeke). Open. |
| 7 | BCBA coordinator export (1932723082) has re-enrolment off. | A later owner change on a BCBA that already ran does not run it again. | Verified by live read (2026-11-25). | Turn re-enrolment on before the owner-change test. Not confirmed done. |
| 8 | Payor label workflow (1925724481): the custom code named the production BCBA object `2-48354212` and had no token secret selected, so it wrote no label. | The BCBA credential labels come only from the three insurance label fields. | Cause: verified by live read (2026-11-25). Correction: from the testing chat (labels set on the test BCBAs), not independently verified. | Corrected by Zeke. |
| 9 | Payor label workflow (1925724481): its trigger list names 10 payor statuses. The sandbox has no `nj_aetna__status` or `nj_cigna__status`. | In the sandbox the New Jersey Aetna and Cigna options cannot be set by the workflow. The two status properties are not read by the integration and are left out for now. | Verified by live read (2026-11-25). | None for now. |
| 10 | The custom-code workflows carry portal-specific values in their code: the coordinator export names its object type, the Team Member object `2-72890324` and the sandbox portal 52311591; the payor workflow names the BCBA object type. | These values must change when the workflows are deployed to production: the BCBA object becomes `2-48354212`; the production Team Member object ID has not been read. | Verified by live read (2026-11-25). | Part of the production deploy. |
| 11 | "BCBA - Work Email Becomes Primary" (1925711000) is on. Its code names the production BCBA object and has no secret selected, so once a BCBA `email` is known it would run, fail and send an internal alert (read from the code, not from run history). | The integration does not depend on it: from 2026-12-02 the BCBA primary email is read from `ucaba_email_address` itself (BCBA-F-005, D-2026-12-02-03). Until that code change is built the integration reads `email`. | Verified by live read (2026-11-25). | Recommended: turn it off in the sandbox (Zeke's call). Not confirmed done. |
| 12 | HubSpot property history does not name the workflow that wrote a value. It shows the source as automation with an enrolment ID. The payor workflow writes through the same private app as the test script. | A test can prove that a workflow wrote a value, not which workflow; and it cannot tell the payor workflow's write from the script's. | From the testing chat, not independently verified. | None. A limit of the test evidence. |

## The six saved workflow definitions of 2026-10-27 (earlier sandbox 50850427)

These six definitions (W1 to W6) were read on 2026-10-27 from the earlier sandbox 50850427. They are the structure the current workflows were built from. Their workflow IDs, object type IDs and trigger lists do not apply to sandbox 52311591 or to production. The read changed nothing: no workflow was switched, no record was enrolled or edited.

### Register of W1 to W6

| Ref | Workflow | ID in 50850427 | Revision | Object type in 50850427 | Enabled | Re-enrollment | Event groups | Actions |
|---|---|---|---|---|---|---|---|---|
| W1 | Sandbox - CentralReach - Case Ongoing Refresh | 1911311388 | 7 | Case `0-3` | Yes | Yes | 26 | 2 |
| W2 | Sandbox - CentralReach - BT-RBT Ongoing Refresh | 1911285915 | 6 | BT/RBT `2-55656309` | Yes | Yes | 32 | 2 |
| W3 | Sandbox - CentralReach - BCBA Ongoing Refresh | 1911308980 | 7 | BCBA `2-55656302` | Yes | Yes | 24 | 2 |
| W4 | [Sandbox][CR sync] Case to CR client | 1909805674 | 9 | Case `0-3` | Yes | Yes | 2 | 1 |
| W5 | [Sandbox][CR sync] BT-RBT to CR employee | 1909826152 | 8 | BT/RBT `2-55656309` | Yes | Yes | 2 | 1 |
| W6 | [Sandbox][CR sync] BCBA to CR employee | 1909831805 | 10 | BCBA `2-55656302` | Yes | Yes | 2 | 1 |

### How to read the enrollment columns

All six workflows allow manual and automatic enrollment and re-enrollment. Every property in the table below stands for two separate "Property value changed" event groups: one where the new value is known and one where it is unknown. The groups are alternatives (OR). The properties are grouped for readability, not in the order the workflow editor shows them. No additional record filter groups were returned for these triggers, and no validation errors or unreachable actions were returned for any of the six. A valid configuration does not prove that a webhook was delivered or that CentralReach was updated.

### Trigger properties and actions of W1 to W6

| Ref | Purpose | Trigger properties (label and internal name) | Actions, in order |
|---|---|---|---|
| W1 | Tell Azure about Case changes when a CentralReach Client ID exists. 13 properties, 26 event groups. | City `location_city`; Home Address `street_address`; Home Apt # `home_apt`; Postal Code `postal_code`; Service - Street Address `service__street_address`; Service - Postal Code `service__postal_code`; Guardian First Name `guardian_first_name`; Guardian Last Name `guardian_last_name`; Insurance Primary `insurance_primary`; Case Status `case_status`; Deal Stage `dealstage`; Deal owner `hubspot_owner_id`; Staffing status `staffing_status` | 1. Branch "Has Client Id": `client_id_number` is known. The other path ends. 2. Send the webhook with `objectTypeId` `0-3`. |
| W2 | Tell Azure about BT/RBT changes when a CentralReach Employee ID exists. 16 properties, 32 event groups. | First Name `first_name`; Last Name `last_name`; Email `email`; Phone Number `employee_phone`; Street (Home) `street_home`; Location City `location_city`; Postal Code (Home) `postal_code_home`; Street Address (Work) `street_address__work_`; Apartment # (Work) `apartment__work`; City (Work) `city__work_`; State (Work) `state__work_`; Postal Code (Work) `postal_code__work_`; BT/RBT Type `bt_rbt_type`; BT/RBT pipeline stage `hs_pipeline_stage`; Entered in Central Reach `entered_in_centralreach`; Work State(s) `location` | 1. Branch "Has Employee ID": `employee_id` is known. The other path ends. 2. Send the webhook with `objectTypeId` `2-55656309`. |
| W3 | Tell Azure about BCBA changes when a CentralReach Employee ID exists. 12 properties, 24 event groups. | Home Address `address`; Phone Number `employee_phone`; Gender New `gender_new`; Medicaid ID # NY `medicaid_id__ny`; Medicaid ID # NJ `medicaid_id__nj`; Medicaid ID # CO `medicaid_id__co`; BCBA pipeline stage `hs_pipeline_stage`; Owner `hubspot_owner_id`; NY insurance labels `ny_insurance_labels`; NJ insurance labels `nj_insurance_labels`; Work State(s) `location`; CentralReach billing hold label `cr_billing_hold_label` | 1. Branch "Has Employee ID": `employee_id` is known. The other path ends. 2. Send the webhook with `objectTypeId` `2-55656302`. |
| W4 | Original entry-property signal for the Case. | Entered Client in CR `enter_in_central_reach` (multiple checkboxes) | 1. Send the webhook with `objectTypeId` `0-3`. No linked-ID branch before it. |
| W5 | Original entry-property signal for the BT/RBT. | Entered in Central Reach `entered_in_centralreach` (single-select) | 1. Send the webhook with `objectTypeId` `2-55656309`. No linked-ID branch before it. |
| W6 | Original entry-property signal for the BCBA. | Enter BCBA in CentralReach `entered_in_centralreach` (single-select; only option Yes) | 1. Send the webhook with `objectTypeId` `2-55656302`. No linked-ID branch before it. |

Notes on the saved definitions:

- W1 to W3 watch a status or stage as a change signal; none uses the original checkbox, a stage, a pipeline or an active status as an eligibility condition. Their only condition is the branch on the CentralReach ID.
- In W2, `entered_in_centralreach` is watched as a change signal and is not required to equal a specific option. The branch checks `employee_id` only.
- In W3 the staff phone trigger is `employee_phone`, not a similarly named phone property.
- W4 to W6 do not require Yes or any specific option; they watch known / unknown changes. Their names do not guarantee that Azure creates a new record: whether a notice leads to a create or an update is decided by Azure.
- The saved option values behind the entry properties are in 08c-reference-option-values-api-rules.md. The W4 snapshot showed the first Case option with a typographic apostrophe in its label and a plain one in its stored value; the 2026-11-25 definition read shows the same text for both.
- The W6 property label carries an icon in HubSpot; it is left out here and the internal name is unchanged.

### What the saved trigger lists do not cover

The saved lists are shorter than the mapped field lists. Properties the guide names as missing from them:

| Ref | Mapped properties not in the saved trigger list |
|---|---|
| W1 (Case) | `phi_first_name__cloned_`, `phi_last_name`, `phi_date_of_birth`, `phi_gender`, the Guardian `email` and `phone`, `location`, and the five staffing-name signals |
| W3 (BCBA) | `first_name`, `last_name`, `workday_id`, `ucaba_email_address` (the BCBA primary email source from 2026-12-02, D-2026-12-02-03; the code reads `email` until the change is built), `co_insurance_labels`, `assign_states`, `lba_licensure__ny` |
| W2 (BT/RBT) | `gender`, `state_home`, `active_cases_count` |

The current sandbox workflows have their own, hand-kept trigger lists (trigger rule 9 above).

### Limits of the saved definitions

| Topic | What the saved configuration shows, and what it does not |
|---|---|
| Six added object / property pairs | Case `staffing_status`; BCBA `ny_insurance_labels`, `nj_insurance_labels`, `location`, `cr_billing_hold_label`; BT/RBT `location` are in the ongoing triggers, each with a known and an unknown group. |
| Ongoing linked-ID requirement | Present in W1 to W3 only. |
| Original entry-property workflows | W4 to W6 have no linked-ID branch. Do not put an existing-ID requirement on the first-create path without reviewing the intended design. |
| Entry-property filtering | W4 to W6 watch known / unknown changes, not "equals Yes". The receiver decides eligibility. |
| Sandbox test segments | Test segments appear in the resource lists of W4 to W6, but no segment-membership condition appears in their enrollment filters. A resource reference is not proof that only test records enrol. |
| Scope | Do not assume the enabled workflows were limited to the three designated test records; their enrollment definitions are object-level property events. |
| Mapping | An ID-only body says nothing about the field mapping. The mapping is in pieces 02 to 05 and in the integration code. |
| Guardian helpers | Case triggers on Guardian properties do not prove that a change on the Guardian Contact reaches the Case. |
| Clears | Unknown-value events are configured. What a clear does in CentralReach has to be proven at run time. |
| Validation | "No errors returned" is evidence about the configuration, not proof of webhook delivery, Azure processing or a CentralReach update. |
| Production | No production workflow was read or changed for this snapshot. Sandbox IDs are not portable. |
| Settings not shown by the read | Execution windows, suppression and unenrollment details, retries and authentication settings are not stated. |

## Production workflows that set label-driving properties

Source: read-only review of the production portal 50317927 automations on 2026-11-25, independently reviewed on 2026-11-26. 847 workflows are listed in production; 843 were read in full; 4 returned an error on every retry (IDs at the end of this section). 208 of the 843 read or set a label-driving property. 34 write a label-driving property other than the Case stage (24 on, 10 off); 37 more only move the Case stage.

"What must change before it runs in the sandbox" is filled only where the review found something. Custom-code workflows use a token secret that belongs to the portal; every one of them needs the sandbox secret selected. A workflow on the BCBA or BT/RBT object runs on a different object type ID in the sandbox.

| Flow ID | Name | On / off | Object | What it sets | What must change before it runs in the sandbox |
|---|---|---|---|---|---|
| 1897621134 | Case - Active / Inactive Status by Stage (Case Status) | on | Case | `case_status` = `Cold` or `Warm`, on every `dealstage` change. `Cold` on Closed Lost, Discharged, Disqualified, Lost in the Shuffle and Paused. | None recorded. |
| 1760628350 | 1. Case Creation - Any Time | on | Case | `case_status` = `Warm` when a Case is created. | None recorded. |
| 1687485365 | Pipeline is "Client Pipeline", stage is "Send Intake Form" | on | Case | `case_status` = `Warm` at stage `1136629065`. | None recorded. |
| 1785081403, 1807925138, 1808049410 | Case Status / Case Tags (Inactive, Active) | off | Case | `case_status` = `Cold` or `Warm`. | Off in production; not needed. |
| 1894002331 | Case - Board View - Stage Detail | on | Case | `staffing_status`, by custom code. Re-runs when stage, BT, BCBA, auth or date fields change. | Token secret only. It hard-codes no object IDs; its 25 hard-coded stage IDs all exist in the sandbox pipeline. |
| 1894072613 | Case - Board View - Stage Detail - Daily Counter Refresh | on | Case | `staffing_status`, by the same code. | Token secret only. |
| 1912980087 | Case - Staffing Status - 1 PM Start Date Switch | on | Case | `staffing_status`, by the same code. | Token secret only. |
| 1752086059 | Insurance 1 = Medicaid | on | Case | `insurance_primary` = `Medicaid FFS`, when `n1_what_type_of_insurance` = `Medicaid FFS`. | None recorded. |
| 1821174130 | Contact - Web Form - Full name to F&L | on | Contact | Contact `location` = New York, New Jersey or Colorado. | None recorded. |
| 1894057529 | BCBA Credentialing/Enrollment - Assign States (NY / NJ / CO, additive) | on | BCBA | Appends Assign NY, Assign NJ or Assign CO to `assign_states`, when `hiring_checkpoints` is Fully Onboarded or Hiring Complete and a state credentialing status is active (or Grad Permit for New York). Never removes an option. | Sandbox BCBA object. |
| 1890376092, 1890376097, 1890376214, 1893055136, 1893056019, 1893056028 | Older assign-state flows | off | BCBA | `assign_states`. The last three would replace the whole value if turned on. | Off in production; not needed. |
| 1904713372 | Grad Permit populate flow | on | BCBA | `lba_licensure__ny` = `Grad Permit`, when `ny_bcba_a_grad_permit_holder` = Yes. | Sandbox BCBA object. |
| 1906889895 | Grad Permit populate flow | on | BCBA | `lba_licensure__ny` = `Grad Permit`, when `grad_permit_status` = Grad Permit. | Sandbox BCBA object. |
| 1901062145 | BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO) | on | BCBA | Ticks options on `ny_insurance_labels`, `nj_insurance_labels` and `co_insurance_labels` when a payor status is Credentialed (NY Medicaid stores `Credentialing`). Custom code in add-only mode: it never unticks an option. | Object ID in the code (`2-48354212` to `2-72890322`) and the token secret. The sandbox copy is 1925724481. |
| 1933965576, 1933964171 | BCBA - NY / CO LBA Complete - Credentialing Task + Date | on | BCBA | Payor statuses = Ready For Enrollment. | Sandbox BCBA object. |
| 1820986522 | BCBA - LBA Complete - Credentialed Started | off | BCBA | Payor statuses = Ready For Enrollment. | Off in production; not needed. |
| 1794987310, 1794987402 | Medicaid - NY - Status 1B / 1A | on | BCBA | `ny_medicaid__status` = Affiliation, New Enrollment. | Sandbox BCBA object. |
| 1880264077 | Location temp | on | BT/RBT | BT/RBT `location` = New York, from the city. | Sandbox BT/RBT object. |
| 1906890637 | Onboarding- NEEDS STATE EDITS assigning BT Status to Expired RBT | on | BT/RBT | `bt_rbt_type` = `BT`, when `rbt_verification` = Expired RBT. | Sandbox BT/RBT object. |
| 1925181512 | Alert to make a Bt into BT to RBT for Colorado add any states that has that requirement | on | BT/RBT | `bt_rbt_type` = `BT to RBT`, for a Colorado BT with `rbt_bacb_verification` = Yes. That value gets no role label. | Sandbox BT/RBT object. |
| 1902264372 | BT/RBT - 365 Days After Last Day as Primary BT - Onboarding Reset | on | BT/RBT | `entered_in_centralreach` = `No- Made Inactive`. | Object IDs in the code and the token secret. |
| 1898463564, 1898464654 | Active Cases Sync (Case and BT) | on | Case, BT/RBT | `active_cases_count`, by custom code. | Object IDs in the code and the token secret. |
| 1901442210 | Recruiting - Apploi BT/RBT Applicant - Create BT/RBT in Apploi from Link | on | Contact-triggered; creates a BT/RBT | `location` = the job state on the new BT/RBT. | Object IDs in the code and the token secret. |
| 1923107146 | Recruiting - Apploi Sync - Run (BT/RBT applicants from Apploi API) | on | Contact-triggered; creates a BT/RBT | `location` = the job state (can be New Mexico or Virginia). | Object IDs in the code and the token secret. |

One reader is worth naming with these: "BCBA Enrollment Medicaid Set Billing Hold date" (1875908387, on, BCBA) reads `cr_billing_hold_label`, stamps `cr_billing_hold_date` and creates an alert and a task asking staff to set the label property back to No after a Medicaid check. It does not set the label property itself.

### Production workflows that only move the Case stage

They drive `case_status` and `staffing_status` through the workflows above. On (28): 1776029481, 1785190179, 1797292545, 1798414204, 1821173665, 1824043929, 1824144297, 1827461139, 1838386068, 1840641351, 1840712537, 1844419340, 1844419864, 1844419867, 1845042843, 1845530904, 1857851396, 1861960885, 1877321879, 1892818197, 1892841352, 1893013430, 1897035302, 1901059373, 1901059374, 1901059761, 1902308103, 1905606726. Off (9): 1760689277, 1764650317, 1830832275, 1844419976, 1845497779, 1852432926, 1890156920, 1915181624, 1915203615.

### Production workflows that only read a label-driving property

80 Case workflows (54 on) trigger only on `dealstage` (alerts, tasks, emails); none sets a label property. Other readers, on unless marked:

- Case location or insurance: 1755139496, 1755145747, 1808044131, 1828016689, 1828045622, 1831205561, 1845885610, 1847858731, 1882664780, 1902338412, 1909854795, 1910820508; off: 1755202095, 1809595827, 1845529528, 1874987602, 1847833471. Workflow 1831205561 triggers on the Case's own `location` and sets the Case properties `s` and `service__stateregion_2`.
- BCBA: 1793775020 (`location`); 1809273637, 1893120925, 1893121714, 1893122929, 1905807220, 1905809181, 1905840805 (`assign_states` and the insurance labels); 1875908387 (`cr_billing_hold_label`); 1834403612, 1834461296, 1794987372, 1794987414 (payor statuses); 1824145691, 1848177573, 1857674278, 1859425176, 1904713339, 1904776868 (`lba_licensure__ny`).
- BT/RBT: 1844347250, 1905354358, 1906477701, 1880193028 (`location`); 1783523645, 1844418380, 1845536521, 1898482284, 1898505285, 1902231054, 1902240922, 1902240930, 1906613898, 1927830156, 1927943074, 1931030695 (`entered_in_centralreach`); 1902113314, 1916451769, 1924978592 (`bt_rbt_type`).

### What no production workflow does

- No production workflow touches `centralreach_creates_only`, `centralreach_updates_only`, `bcba_in_cr_checklist` or `work_status`. The two gate checkboxes do not exist in production yet; their workflows are deployed from the sandbox.
- No production workflow sets `enter_in_central_reach` on a Case or `entered_in_centralreach` on a BCBA. Staff set them.
- No workflow sets the Case `location`. It is calculated and read-only, and the source of the calculation is not visible in the property definition.
- `location`, `lba_licensure__ny`, `cr_billing_hold_label` and `work_status` on the BCBA, and `specific_home_location` on the Case, are typed by staff.

### Workflow behaviour that affects labels

1. The insurance label workflow (1901062145) only adds. A credential that ends stays ticked until staff untick it, so its CentralReach label stays too.
2. `assign_states` is only appended (1894057529). BCBA Colorado and BCBA LBA NJ stay on until staff untick the option.
3. The staffing code writes ten `staffing_status` values or blank. Three send a label; the other seven (`Hot Lead`, `Warm Lead`, `Cold Lead`, `Processing Leads`, `Pending 97151 Services`, `Pending 97153 Services`, `Starting 97153 Services`) send none.
4. Workflow 1897621134 sets `Cold` on the Cleanup stage Lost in the Shuffle and `Warm` on the other three Cleanup stages. The integration skips all four stages, so no label is sent for them.
5. Workflow 1925181512 moves a Colorado BT to `BT to RBT`, which has no role label; a role label the person already holds is left alone.
6. The recruiting workflows can create a BT/RBT with a Work State of New Mexico or Virginia, which gets no state label yet.

### Not verified in the production review

1. Four workflows returned an error on every retry and are unread: 1798910285, 1874505830, 1874505846, 1885300553. All four are Case workflows; whether they touch a label property is not confirmed.
2. The source of the Case `location` calculation.
3. The 5 AM and 1 PM Eastern run times of 1894072613 and 1912980087: the workflow definitions carry no schedule field, so the clock times come from the guide's description, not from the read.
4. Custom-code workflows were searched for property names as text; a property written through a computed key would not show.
5. Whether 1901062145 ticks the New Jersey options Aetna and Cigna (it matches option text to the status property name).
6. The sandbox workflows were not compared with production in this review.

One more production workflow is named in the guide and is not label-driving: "Workday ID + CR External System ID alerts" (1929214033). It is built in production and switched off until United Care answers the open Workday questions. Its alerts are HubSpot's; the integration does not send them.

## Production workflows to turn on or build in the sandbox

Zeke turns these on in the sandbox himself. The stage-mover workflows listed above are needed only to reproduce a Case moving through the pipeline by workflow instead of by hand.

| Flow ID (production) | Name | Object | Sets | What must change before it runs in the sandbox |
|---|---|---|---|---|
| 1897621134 | Case - Active / Inactive Status by Stage (Case Status) | Case | `case_status` | None recorded. |
| 1760628350 | 1. Case Creation - Any Time | Case | `case_status` = `Warm` on create | None recorded. |
| 1894002331 | Case - Board View - Stage Detail | Case | `staffing_status` | Token secret. |
| 1894072613 | Case - Board View - Stage Detail - Daily Counter Refresh | Case | `staffing_status` | Token secret. The sandbox copy (1925725367) is on; the 2026-11-25 read found no `staffing_status` write in its actions. |
| 1912980087 | Case - Staffing Status - 1 PM Start Date Switch | Case | `staffing_status` | Token secret. |
| 1821174130 | Contact - Web Form - Full name to F&L | Contact | Contact `location` | None recorded. |
| 1894057529 | BCBA Credentialing/Enrollment - Assign States (additive) | BCBA | `assign_states` | Sandbox BCBA object. |
| 1901062145 | BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO) | BCBA | `ny_insurance_labels`, `nj_insurance_labels`, `co_insurance_labels` | Object ID in the code and the token secret. In place in the sandbox as 1925724481 (see the findings above). |
| 1904713372, 1906889895 | Grad Permit populate flows | BCBA | `lba_licensure__ny` | Sandbox BCBA object. |
| 1933965576, 1933964171 | BCBA NY / CO LBA Complete | BCBA | Payor statuses = Ready For Enrollment | Sandbox BCBA object. |
| 1880264077 | Location temp | BT/RBT | `location` | Sandbox BT/RBT object. |
| 1906890637 | Onboarding- NEEDS STATE EDITS assigning BT Status to Expired RBT | BT/RBT | `bt_rbt_type` | Sandbox BT/RBT object. |
| 1925181512 | Alert to make a Bt into BT to RBT for Colorado add any states that has that requirement | BT/RBT | `bt_rbt_type` | Sandbox BT/RBT object. |
| 1898463564, 1898464654 | Active Cases Sync | Case, BT/RBT | `active_cases_count` | Object IDs in the code and the token secret. |
| 1901442210, 1923107146 | Recruiting - Apploi BT/RBT creation flows | BT/RBT (created) | `location` | Object IDs in the code and the token secret. |
| 1875908387 | BCBA Enrollment Medicaid Set Billing Hold date | BCBA | `cr_billing_hold_date` (stamp only) | Optional. |
| (build in the sandbox) | Creates and promote workflows | Case, BCBA, BT/RBT | `centralreach_creates_only`, `centralreach_updates_only` | Built in the sandbox (IDs in the sandbox table above). No production counterpart exists; they are deployed from the sandbox. |

## Deploying the workflows to production

- Everything that exists only in the sandbox (properties, workflows, lists, reports) is deployed from the sandbox to production. Nothing is built or tested in production until the full end-to-end test in the sandbox is complete.
- Before the deploy: correct the create-date filter (finding 1), complete the webhook trigger lists (findings 2 to 4), and change the object type, portal and secret in every custom-code workflow (findings 5, 6, 8 and 10).
- Before the first production sync, every coordinator needs an active Team Member record and every in-scope Case has to be enrolled once in the coordinator export, so `coordinator_export_status` is `ready`. This is a go-live checklist item (CASE-R-034; D-2026-11-26-11, Zeke).
- `nj_insurance_labels` stores different values in the two portals (08c-reference-option-values-api-rules.md). Check the production records and the label workflow before the sandbox option values reach production.
- After the production deploy, one final round of testing with test records is run in production.
