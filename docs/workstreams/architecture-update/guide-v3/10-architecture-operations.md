# Architecture and operations: change detection, the poller, Azure and the repository

> Index: 00-start-here.md. Current as of 2026-12-02 (latest decision D-2026-12-02-25).

How a change in HubSpot reaches CentralReach, what is running today, where the code and the Azure resources are, and the status of every hand-off item the original guide listed in its sections 10 and 11. The field and label rules themselves are in pieces 01 to 05; open questions are in piece 06.

## Operating state on 2026-11-26

| Item | State | Detail |
|---|---|---|
| Intake poller | Paused | Paused on the night of 2026-11-25 (US time) at Zeke's request (D-2026-11-25-164) by app setting `AzureWebJobs.intakePoller.Disabled` = `true`; it read `false` immediately before. The daily sweep runs inside the poller function, so it is paused with it. |
| Webhook and queue functions | Enabled | Left enabled when the poller was paused (D-2026-11-25-164). A HubSpot webhook is still received and processed. |
| Sandbox testing | Paused | Paused until the requirements and test matrix is rebuilt from this guide and approved. A fresh test round follows; the test sets of 2026-11-25 that were never entered are abandoned. |
| HubSpot production (50317927) | Read-only | Nothing is built, written or tested in production until the full end-to-end test in the sandbox is complete. |
| HubSpot sandbox (52311591) | Active | Every HubSpot write and test happens here. Only records with `sandbox_test_field` = true are processed. |
| CentralReach | No sandbox | Every create or update, including one caused by a sandbox test record, changes the real CentralReach account. |
| Production rollout | Not authorized | Production runs on the same Function App as the sandbox, with a settings switch at cutover. |

## How a change in HubSpot reaches CentralReach

One comparison process in Azure, and two ways to start it.

```
+-------------------------------------------+     +-------------------------------------------+
|                 FAST PATH                 |     |                BACKUP PATH                |
| HubSpot workflow sees a property change   |     | Scheduled poller reads linked records     |
| Sends an ID-only webhook                  |     | Daily sweep of every linked record        |
+-------------------------------------------+     +-------------------------------------------+
                      |                                               |
                      +-----------------------+-----------------------+
                                              |
                                              v
                      +-----------------------------------------------+
                      |             SHARED AZURE PROCESS              |
                      | Check the gate checkboxes                     |
                      | Fetch the current mapped data from HubSpot    |
                      | (Case sync properties, associations, labels)  |
                      +-----------------------------------------------+
                                              |
                                              v
                      +-----------------------------------------------+
                      | Compare the complete mapped state with the    |
                      | last successfully synced state (blanks,       |
                      | metadata, statuses and relationships)         |
                      +-----------------------------------------------+
                                              |
                              +---------------+---------------+
                              |                               |
                          [Changed]                      [Unchanged]
                              |                               |
                              v                               v
              +-------------------------------+   +---------------------------+
              | Read the CentralReach record  |   | Write nothing             |
              | Update CentralReach           |   +---------------------------+
              | Save the synced state only    |
              | after the updates succeed     |
              +-------------------------------+
                              |
                              v
              +-------------------------------+
              | Write the sync status back to |
              | HubSpot; sanitized log in     |
              | Azure                         |
              +-------------------------------+
```

In plain words:

- **Webhooks give speed.** One webhook workflow per object sends the record ID and the object type when a watched property changes (09-hubspot-workflows.md). The three initial enrollment (create) workflows are kept separate from them.
- **Polling is the backup.** An hourly, checkpointed poller is a safety check for anything a webhook missed, and a daily sweep goes over every linked record. The poller never creates a Case; a Case is created only by the webhook (CASE-R-014).
- **Azure owns the comparison.** Mapped values, metadata, labels, explicit blanks and staffing relationships are compared in one place. A workflow signal only wakes that process; it does not repeat the comparison.
- **A record with no change writes nothing.** The benefit is faster updates with one comparison process to maintain. The trade-off: fewer CentralReach writes do not mean fewer HubSpot reads, because the comparison needs the HubSpot read.
- **The synced state is saved only after the required writes succeed**, so a retry never skips a change and never creates a record twice.

## Design rules in force

| Topic | Current rule |
|---|---|
| Order of paths | Webhook first; an hourly, checkpointed poller as a safety check; a daily sweep of linked records. |
| Who creates | Webhooks do the creates; the poller is a backup check. The poller never creates a Case: a Case is created only by the webhook (CASE-R-014, D-2026-11-26-13). The poller's Case create branch is still in the code and is to be removed (src/workflows/intakePollerWorkflow.mjs). In the end-to-end test a Case that the poller creates instead of the webhook is a failure. |
| Poller schedule | Every 5 minutes during sandbox testing, set by the poller's schedule setting; that setting is removed at cutover, so production polls hourly. Coverage is tested before polling is turned on or made less frequent. |
| Gate | Checked on every path: webhook, Contact changes, the poller, the daily sweep and retries. A record with no CentralReach ID is created only when `centralreach_creates_only` is true; a record with a CentralReach ID is updated only when `centralreach_updates_only` is true. In the sandbox `sandbox_test_field` must be true as well. Apart from the gate and the four Cleanup stages, a linked record is synced in any pipeline stage, inactive ones included. The full gate rules are in 01-rules-all-entities.md. |
| Sync state | Durable sync state is kept in Cosmos DB. |
| Retries | 1 minute, 5 minutes, 15 minutes, 1 hour and 4 hours, then the dead-letter queue. |
| Retries on a daily-sweep run | A daily-sweep run gets one retry, not five; this is required before cutover. Three waiting reasons keep the full schedule so a waiting record does not go to the dead-letter queue: a sync already in progress (`SYNC_IN_PROGRESS`), a CentralReach create still pending (`CR_CREATE_PENDING`) and a label POST that CentralReach has not yet confirmed (`CR_LABEL_POST_UNCONFIRMED`). |
| Waiting records | A record in `waiting` is held on purpose. It is not put on the retry schedule and never goes to the dead-letter queue. It is checked again when `workday_id` or the checklist changes, by the poller and by the daily sweep. |
| Records in error | The daily sweep does not skip them. A record in `error` stays in the sweep. |
| Read before write | Before every client and employee update the integration reads the CentralReach record and sends it back whole with only the mapped fields changed, so CentralReach does not blank the fields the integration does not send. An edit made in CentralReach in the few seconds between that read and the update is overwritten (accepted). |
| Labels | The integration reads the record's labels immediately before every label write. A label POST replaces the whole set, so a mapped label is removed by leaving it out and labels the integration does not map are kept. CentralReach can take a while to show a label change: in the current build, the first retry after an unconfirmed label POST waits about 150 seconds (behaviour of the build, not a requirement). |
| Checks before a create | A read-only lookup in CentralReach comes before every create. A create that CentralReach rejects is an error. An ID mismatch stops the update. A blank Workday ID does not block the create: the employee is created with the HubSpot record ID as a temporary External System ID and the record is `waiting`. An unclear answer from CentralReach never leads to a create. Details are in 01-rules-all-entities.md. |
| Contact data | No Contact value is sent to CentralReach directly. Guardian values come from the Case property-sync fields; the BCBA personal email is the BCBA's own `personal_email`. A Contact change queues the Cases associated with it. |
| Staffing | Compared by record ID and association role, not by name or email. |
| Failed reads | An intentional blank is different from a failed or unauthorized read. A failed read never clears anything in CentralReach. |
| SSN | Not a mapped field. The integration maps no SSN. |
| Logging | Outcome logs are sanitized: a reason names the property, never the value. |

## CentralReach API facts the design depends on

| Fact | Detail |
|---|---|
| Lookup by External System ID | `GET /contacts/employee/byExternalSystemId?ExternalSystemId={id}` returns the employee, active or inactive, and 404 NotFound when nobody holds the ID. Read-only; verified 2026-11-17. |
| External System ID on create | An employee create with an empty External System ID is rejected (400). Tested 2026-11-17. |
| External System ID after create | The API cannot change it; an update that sends a different value is rejected (400; tested 2026-11-16, D-2026-11-16-10). A person can change it on the CentralReach profile. |
| API user | The CentralReach API acts as one user, which is one production employee record. It is connected to clients and employees. A 404 on a contact can mean the API user is not connected to it. |
| API tier | Core: 150,000 calls a month, $0.003 a call over that. Sandbox testing writes to the same CentralReach, so it uses the same allowance. |
| Employee case load | The public API has no documented Employee Case Load endpoint; the assignment data is documented in Data Warehouse 2.0, which this project is not believed to have access to. The integration fills the display-only field Active Case Count instead. |

## Failures and monitoring

| What | Where | Status |
|---|---|---|
| Records that need a person | One HubSpot report per object on `last_sync_status` = `error`. | Defined 2026-11-17. Whether the reports are built is not recorded. |
| Records held on purpose | A second view lists records with `last_sync_status` = `waiting`. | Defined 2026-11-17. Whether it is built is not recorded. |
| Dead-letter queue not empty | One Azure email alert. | The dead-letter and poller-failure alert emails go to Zeke (Optidge) for now. |
| CentralReach call volume | A daily CentralReach call count with an alert. | Cutover task. Not built. |
| "Sync is alive" report | A small HubSpot report of records the integration wrote in the last 24 hours, using `integration_last_write`. | Offered by Optidge in the original guide. Not recorded as built. |
| Audit trail | The Case History Log object (production `2-52798305`, sandbox `2-72890328`) can associate to all three entities. | Not used. It may be reused for meaningful updates and failures only after its sandbox associations and category choices are verified. It is never a change detector and never holds raw patient or staff values. |

## Tests the design requires before production

These come from the design note and are proven in the sandbox end-to-end test, which is paused.

- Repeated edits, clears and inactive transitions.
- Calculated and sync-property updates, and edits on a related Contact.
- Staffing changes: association removals, replacements and relabeling, each tested on its own.
- Duplicate and reordered notices, and a webhook run and a poller run at the same time.
- Partial failures: the comparison baseline is saved only after the required writes succeed, and a retry creates no duplicate record.
- A sensitive-data read without the required scope (it can return 403) is never turned into a clear in CentralReach.
- Webhook delivery to the receiver and signature acceptance for the active sandbox.
- A label changed by hand on the CentralReach screen is kept after the next label write. Not yet proven: label testing was paused on 2026-11-25.

## Tasks before cutover

| Task | Owner | Status |
|---|---|---|
| Measure the real monthly CentralReach call cost and keep the code under the cap, before existing records are added | not recorded | Open |
| Check whether HubSpot's webhooks journal reduces calls | not recorded | Open |
| Daily CentralReach call count with an alert | not recorded | Open |
| One retry (not five) for daily-sweep runs | not recorded | The build's commit notes name a sweep retry cap; to be proven in the sandbox test |
| Auto-connect from the API user's employee record to all new clients | not recorded | Open |
| A dedicated CentralReach API user | Optidge (HubSpot admin) | Open |
| Go-live check of which employees are already in CentralReach, before employee creates are turned on in production | the project team | Open |
| Go-live checklist item: every coordinator has an active Team Member record and every in-scope Case is enrolled once in the coordinator workflow, so `coordinator_export_status` is `ready` (CASE-R-034, D-2026-11-26-11) | not recorded | Before the first production sync |
| Remove the poller's 5-minute schedule setting so production polls hourly | not recorded | At cutover |
| Code changes the design note lists: extend the comparisons to the complete mapped state, and address poller stage restrictions, employee timestamp shortcuts, skipped blank metadata and the loss of rapid notifications | not recorded | Not recorded as built |
| Confirm on the production app's overview page that no old HubSpot API version is called once the rebuilt code is the only caller | not recorded | At cutover |
| Choose the additional production gate property | Zeke | After the sandbox end-to-end test |
| Deploy the sandbox-only properties, workflows, lists and reports to production | Zeke | After the sandbox end-to-end test (09-hubspot-workflows.md) |

Production is pushed in two phases. Phase I creates only records that are new in CentralReach. Phase II reviews the existing HubSpot records against the existing CentralReach records before any of them is ticked into the updates gate.

## Repository and Azure

| What | Where | Use |
|---|---|---|
| Code repository | `https://github.com/Optidge/azure_central_reach` | Implementation, configuration and tests. Name the branch or commit when you cite it. The main branch is `main`; the architecture update is on the branch `architecture-update`. |
| Azure portal | `https://portal.azure.com/` | Deployed configuration, monitoring and execution evidence. |
| Webhook receiver | `https://centralreachserverless-hffge8hxdxh6apd9.eastus2-01.azurewebsites.net/api/hubspot-webhook` | The endpoint every HubSpot webhook workflow posts to. |
| HubSpot private app, production | App 30888870 in portal 50317927 | The integration's own app ("Central Reach Integration"). |
| HubSpot private app, sandbox | App 61797839 in portal 52311591 | Token and webhook signing secret were updated for this sandbox on 2026-11-16. |

Azure Functions in the app (from the repository's `src/functions` folder):

| Function | Trigger | Job |
|---|---|---|
| `hubspotWebhook` | HTTP, route `hubspot-webhook` | Receives the ID-only webhook, verifies the signature and queues the record. |
| `processClientQueue` | Service Bus queue | Syncs one Case to a CentralReach client. Also handles Contact changes. |
| `processEmployeeQueue` | Service Bus queue | Syncs one BCBA or BT/RBT to a CentralReach employee. |
| `intakePoller` | Timer | The poller. The daily sweep runs inside it, once a day. It is the only timer function, so disabling it pauses both. |

Secrets, tokens and app-setting values are not kept in this guide. They are in Azure and in the HubSpot private app settings.

The Lucid tab of the original guide holds only a dated heading ("11/01 update to the current version of the integration") for a diagram of the 2026-11-01 design; the text export carries no link and no diagram. The design it pointed to is the one described in this piece.

## Hand-off items from the original guide, with their current status

The original guide listed these in its sections 10 ("Open items") and 11 ("What we can set up for you"). Each is restated as its current state. Where an item is still open, the question itself is in piece 06.

### "Optidge will do"

| # | Item | Current state | Status |
|---|---|---|---|
| 1 | CentralReach ID fields on the BCBA | `employee_id` ("Employee ID (from CR)") and `external_system_id` exist on the BCBA. On a Case, `client_id_number` stores the CentralReach client ID. On a BCBA and a BT/RBT, `employee_id` stores the CentralReach employee ID, written by the integration. The CentralReach External System ID is sent from HubSpot: `workday_id`, or the HubSpot record ID as a temporary value until United Care replaces it; HubSpot `external_system_id` is not read or written (ALL-R-009). | Closed |
| 2 | Keep or remove five Case properties | All five are kept: `updated_by_integration`, `integration_last_write`, `employee_id`, `supervising_bcba`, `create_record`. `updated_by_integration` on the Case stays a Yes / No checkbox for now and will be tested. | Closed |
| 3 | Comorbid and Maladaptive fields | Only the main fields are mapped. The clinical versions still exist; United Care is to finish merging them into the main fields. | Closed for the mapping; the merge is with United Care |
| 4 | How the Grad Permit marker travels with the BCBA on a Case | Decided. A Case's Supervising BCBA is a Grad Permit holder when that BCBA's `lba_licensure__ny` is `Grad Permit`. The rules for Grad Permit Holder (136052) and Supervising BCBA (131308) are in the Case requirements. | Closed |
| 5 | Collect the remaining answers and send an updated copy of the document | This rewritten guide. The remaining questions are in piece 06. | In progress |

### "Still open with United Care"

| # | Item | Current state | Status |
|---|---|---|---|
| 1 | Funding source labels: Anthem BCBS, UHC and payors with no CentralReach label | Anthem BCBS and UHC exist as `insurance_primary` options and as CentralReach labels. Since United Care's note of 2026-11-19, no client funding-source label is sent at all. | Closed for now (no payor labels are sent) |
| 2 | Staffing labels | Read `staffing_status` directly. Only three labels are sent: 97151 Services, Staffed 97153 and X 97153. Cases in the four Cleanup stages are skipped entirely. | Closed |
| 3 | Guardian | Use the Parent/Guardian Contact on the Case; if more than one Contact has that category, only the first is sent. | Closed |
| 4 | Comorbid and Maladaptive | Main fields only. | Closed |
| 5 | New Mexico and Virginia | The labels NM Employee and VA Employee exist in CentralReach. They are not sent until United Care begins work in those states; until then such a Work State gets no state label and a warning is logged. | Deferred |
| 6 | Workday ID timing | Answered for both: the BT/RBT and the BCBA are created in CentralReach before Workday, so the Workday ID comes later and no HubSpot check is needed (BT/RBT: D-2026-11-18-14; BCBA: D-2026-12-02-09, Zeke). Whether BCBAs get the same Workday ID alerts is open with Zeke (Q-022). | Closed for the order; the BCBA alerts are open (Zeke) |
| 7 | Workday ID format | The integration requires a filled `workday_id` to be exactly 7 digits; any other value ends the run as error with no CentralReach call. 645 of 650 production values are 7 digits (read 2026-11-23); the other 5 end as error until they are fixed. United Care's final word on the format is pending. | Open (United Care) for the format; the 5 values are Zeke's to fix |
| 8 | One Workday ID on two records | Two Workday IDs are each on a BT/RBT record and a BCBA record. For one of them CentralReach holds a single employee (the existing record was kept); the other is not found in CentralReach. Which record is current, and what happens when a BT becomes a BCBA, is unanswered. Until United Care confirms, assume the build: one Workday ID, one CentralReach employee (D-2026-12-02-12). | Open (United Care) |
| 9 | `external_system_id` clean-up | Two BT/RBT records hold a value that does not match `workday_id`. The integration does not use the property. | Open (United Care); no effect on the integration |
| 10 | Employees already in CentralReach | Existing employees are not created and not touched. Of the employees with Entered in CentralReach = Yes, 210 BT/RBT and 99 BCBA are found in CentralReach by Workday ID (they end `waiting`, no create); 181 BT/RBT and 11 BCBA are in CentralReach only by email or name, and would be created a second time if their creates box were ticked. Their `employee_id` is written first, in Phase II. | Phase II |
| 11 | Follow-up questions on the Workday ID alerts and the date of birth | How often the Workday ID checks repeat after the third escalation and whether in business hours only (a recommendation waits for Zeke's acceptance, Q-028); whether the alerts cover only BTs entered in Workday from now on; where the date of birth is entered (no Workday connection exists today); which value is right on the two records of item 9. | Open (United Care) |
| 12 | Temporary External System ID | Whether anything reads the External System ID in CentralReach before the Workday ID is entered (a payroll export or a report). BCBAs follow the same order as BTs (D-2026-12-02-09). | Open (United Care) |
| 13 | The seven questions sent to United Care on 2026-11-18 | Questions 1, 2, 4, 5, 6 and 7 repeat items 11 and 12. Question 2: the order is settled for BCBAs (D-2026-12-02-09); whether BCBAs get the same alerts is open with Zeke (Q-022). Question 3 asked whether Entered in CentralReach = Yes is still the right create signal now that staff no longer create employees by hand: Zeke, 2026-12-02, yes for now (D-2026-12-02-10); a return to the original trigger stages of each entity is to be confirmed with United Care (Q-061). Question 4: a recommendation waits for Zeke's acceptance (Q-028). | Open (United Care) for questions 1, 5, 6 and 7; question 3 settled for now; questions 2 (the alerts part) and 4 wait on Zeke |

Record IDs and Workday IDs of the affected production records are not repeated in this guide.

### "For you to confirm"

| # | Item | Current state | Status |
|---|---|---|---|
| 1 | What "Active Staffed" is in CentralReach | The CentralReach employee field Active Case Count (147882). The integration fills it from the BT/RBT `active_cases_count` ("# of Active Cases"). Display only: it does not change CentralReach's native case load. | Closed; built and sent |
| 2 | The private app's scopes | The production app has read and write on deals, contacts and custom objects, including sensitive and highly sensitive, so the sensitive Case fields are covered. `crm.objects.owners.read` is not needed, because the Care Coordinator is read from workflow-kept properties. `crm.schemas.deals.read`, `crm.schemas.custom.read` and `crm.schemas.contacts.read` are needed only if the code reads property definitions or pipelines. The scope table in the original guide was never filled in. The sandbox has no sensitive-property function, but the fields can still be tested there. | Answered; the schema scopes are to confirm |
| 3 | Every HubSpot property the integration writes | Case: `client_id_number`, `central_reach_link_to_client`. BT/RBT: `employee_id`, `central_reach_link_to_rt_rbt`. BCBA: `employee_id`, `central_reach_record_link`. All three: `updated_by_integration`, `integration_last_write`, `last_sync_at`, `last_sync_status`, `last_sync_error`, `last_sync_hash`. | Closed |
| 4 | How the integration is told about changes | By the webhook workflows, backed by the poller and the daily sweep. | Closed |
| 5 | Old HubSpot API versions | The app overview showed calls to API versions HubSpot stops supporting in September 2027. No v1 or v2 path remains in the integration code or its scripts; every call uses v3 or v4. | Closed in the code; check the app overview at cutover |

### Dated feedback follow-ups

| Item | Current state | Status |
|---|---|---|
| Guardian first name, last name, email and phone sync fields | In production since 2026-11-09 as Case property-sync fields: `guardian_first_name`, `guardian_last_name`, `email`, `phone`. | Closed |
| BCBA personal email sync | Not needed. The integration reads the BCBA's own `personal_email`. | Closed |
| Staff phone sync destination | `employee_phone` on the BT/RBT and the BCBA, already read. | Closed |
| Alternate service-address copy workflow | Not needed. The integration reads the structured service address properties directly. | Closed |
| `current_primary_bt` workflow or custom-code handling | The property is a change signal only; names come from the associations. | Closed |
| A fourth workflow, for Contacts | Not built and not needed (see the Guardian row above). | Closed |
| Staffing follow-up | The three staffing labels exist in CentralReach and are sent from `staffing_status`. | Closed |

### "What we can set up for you"

| Offer | Current state | Status |
|---|---|---|
| A change signal, so the integration does not have to poll: when Entered turns Yes, when the Case stage changes, when staffing associations change, and when any mapped field changes | Built in the sandbox as webhook workflows (09-hubspot-workflows.md). Trigger gaps found on 2026-11-25 are listed there. | In the sandbox; production after the end-to-end test |
| The gate | Originally the gate was only "Entered in CR", with no pipeline or stage restriction and a one-way latch. Now the two gate checkboxes are checked first on every path: unticking `centralreach_updates_only` stops updates. Entered stays the create signal: Case `enter_in_central_reach` contains `Yes` (a multi-checkbox, so "contains", not "equals"); BCBA `entered_in_centralreach` = `Yes`; BT/RBT `entered_in_centralreach` = `Yes` (shown as "Yes - Active"). | Decided |
| BT/RBT in "Yes - Generic" or "No- Made Inactive" | Linked BT/RBTs keep receiving field updates in both values. The integration never deactivates anyone in CentralReach; staff do that. | Decided |
| Contacts as a fourth object | Covered by the Case property-sync fields; no Contact workflow. | Closed |
| Values that change without an edit (Case Status, Staffing Status, the BCBA and BT name rollups, association changes) | Caught by the triggers on those properties, and by the poller and the daily sweep. | Decided; to be proven in the sandbox test |
| Records already in CentralReach that were never ticked Entered | Existing records are a separate phase. At cutover they stay out of both gates (both checkboxes blank): no create and no update, until the Phase II review. | Phase II |
| Test records | `test_record` exists on the Case, the BCBA, the BT/RBT and the Contact. A record with `true` is skipped in normal processing. Sandbox test records leave it blank and use `sandbox_test_field`. | In place |
| A sandbox pass on the label logic | The CentralReach label test of 2026-11-20 showed that a label POST replaces the whole set. The full sandbox end-to-end test is paused. | Paused |
| Monitoring report on `integration_last_write` | See "Failures and monitoring" above. | Not recorded as built |
