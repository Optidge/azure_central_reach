# Required fields for sandbox test records: create and update (2026-11-25)

**Why this exists.** Zeke asked, 2026-11-25: "For the test records we create in sandbox, just tell me what fields need to be populated for the records to be created and then have each create round be sure to include those fields in the script that creates our test records. Do the sme for the update records pleae."

**Ruling that overrides this note (Zeke, 2026-11-25, later the same day):** "Do not create any employees with the Workday IDs. That is not how it will work in production." and "You must create a contact for the bcba and bt/rbt first ... the contact in hubspot will trigger the workflow." So `workday_id` is NOT a create field: every test employee is created with it blank, the employee is created in CentralReach with the HubSpot record ID as the External System ID, and HubSpot shows the status the code gives for a blank Workday ID. Where this note says a Workday ID is "needed for a clean create" (rows B-9, T-8), read it as the later UPDATE test (adding the Workday ID and replacing the temporary ID). The Contact is created first; Contact-fed fields are filled by HubSpot workflows, never by a script.

**Source.** The code at HEAD (`ab9fddf`), read only. Every "if missing" line cites the file and line where the code decides. No HubSpot, CentralReach or Azure call was made for this note. Sandbox portal 52311591, with the E2E app settings of run sheet E0.2 (`SYNC_RECORD_GATE_PROPERTY=sandbox_test_field`, `SYNC_CREATE_GATE_PROPERTY=centralreach_creates_only`, `SYNC_UPDATE_GATE_PROPERTY=centralreach_updates_only`).

## 1. Summary

The integration decides **create or update from one field**: the CentralReach ID on the HubSpot record (`client_id_number` on the Case, `employee_id` on the BCBA and BT/RBT). Blank means the create path; filled means the update path (`src/lib/syncEligibility.mjs:55-66`).

**What a result word means in the tables below:**
- **Skipped:** no CentralReach call and no HubSpot write. Only the log shows it.
- **Error:** HubSpot shows `last_sync_status = error`. Nothing is sent to CentralReach unless the row says otherwise.
- **Waiting:** HubSpot shows `waiting` with a reason.
- **Retried:** the HubSpot read is treated as failed, nothing is decided, and the queue tries again.

**What a test record needs, in short:**
- **Create, all three objects:**
  - `sandbox_test_field` = true;
  - `centralreach_creates_only` = true, ticked by the creates workflow;
  - the Entered property = Yes;
  - a first and last name;
  - for a Case, a date of birth;
  - for a BCBA or BT/RBT, a valid primary email;
  - `test_record` not true;
  - for a Case, a stage outside the four Cleanup / Lost stages.
- **Clean create on an employee:** the create ends `success` only when `workday_id` holds a 7-digit Workday ID that CentralReach does not already have. Without one, the employee is still created in CentralReach, but HubSpot shows `waiting`.
- **Update, all three objects:**
  - `sandbox_test_field` = true;
  - `centralreach_updates_only` = true, ticked by the promote workflow;
  - a digits-only CentralReach ID;
  - first and last name still filled;
  - `test_record` not true;
  - for a Case, a stage outside the excluded four.
- **Clean update on an employee:** the update ends `success` only when `workday_id` equals the External System ID CentralReach holds.

Everything else the integration maps is optional. A blank optional field never stops a create or an update. A filled optional field with a value the code cannot read (a bad phone, email, state, gender or date) does stop the run as `error`; see the "must be readable if filled" rows.

## 2. Create: what must be filled

### 2.1 Case (HubSpot Deal) → CentralReach client

| # | Field (internal name) | Object | Value accepted | If missing or wrong | Code |
|---|---|---|---|---|---|
| C-1 | `sandbox_test_field` | Case | true | Skipped (`record_gate`, gate `create`) | `src/lib/syncEligibility.mjs:67-71`; `src/lib/config.mjs:274-288` |
| C-2 | `centralreach_creates_only` | Case | true. Set by the creates workflow 1936103707 when the Case is created after the workflow's date filter, `enter_in_central_reach` contains Yes and `client_id_number` is unknown (`creates-workflow-script-note-2026-11-25.md:152`). **Scripts never write it.** | Skipped (`record_gate`, gate `create`); the poller does not even queue it (`src/workflows/intakePollerWorkflow.mjs:122-131`) | same as C-1 |
| C-3 | `enter_in_central_reach` | Case | Multi-checkbox that **contains** the option `Yes` (for example `Yes`, `CDE;Yes`, `Yes;Insurance Card(s)`) | Skipped (`entry_not_yes`) | `src/lib/syncEligibility.mjs:18-23`, `78-80`; `src/constants/hubspot.mjs:36` |
| C-4 | `client_id_number` | Case | **Blank** (that is what makes it a create) | Filled → update path (section 3) | `src/lib/syncEligibility.mjs:66` |
| C-5 | `dealstage` | Case | Any stage except Prior Service Cleanup 1383894301, Prior In Process Cleanup 1383894303, Contact Only Cleanup 1383894302, Lost in the Shuffle 1332962645 | Skipped (`excluded_stage`) | `src/constants/hubspot.mjs:27-32`; `src/lib/syncEligibility.mjs:75-77` |
| C-6 | `test_record` | Case | Blank or false (`INCLUDE_TEST_RECORDS` is not set for the E2E) | Skipped (`test_record`) | `src/lib/syncEligibility.mjs:72-74` |
| C-7 | `phi_first_name__cloned_` | Case | Any non-blank text | Error: missing required field | `src/mappings/client/validateClientPayload.mjs:14-16`; `src/workflows/clientSyncWorkflow.mjs:479-486` |
| C-8 | `phi_last_name` | Case | Any non-blank text | Error: missing required field | `validateClientPayload.mjs:17-19` |
| C-9 | `phi_date_of_birth` | Case | A real date (HubSpot date picker) | Blank → error (missing, create only); a filled unreadable date → error | `validateClientPayload.mjs:21-31`; `src/mappings/client/buildClientPayload.mjs:10-22` |

**Must be readable if filled (blank is fine).** A filled but unreadable value ends the run as `error`, and nothing is sent to CentralReach:
- `phone`, `email`, `phi_gender`: `clientSyncWorkflow.mjs:490-495`.
- Any mapped date: `clientSyncWorkflow.mjs:602-607`.
- The two C20 hours inputs, `hours_bt_work_schedule_1` and `bt_rbt_2_work_schedule`: `clientSyncWorkflow.mjs:609-614`.

An unreadable `stateregion` is not an error: it falls back to `location` and logs a warning (`src/lib/fieldFormats.mjs:133-144`).

**Not required for a create:**
- **Staff associations.** BCBA and BT/RBT associations, with their role labels, only fill the staff metadata fields. With none, those fields are sent blank (`src/workflows/clientSyncWorkflow.mjs:510-572`).
- **Guardian Contact.** It feeds optional fields only (section 4).
- **Care Coordinator fields.** When they are not `ready`, field 138851 is left out with a warning (`src/workflows/clientSyncInputs.mjs:214-220`).
- **Pipeline.** There is no pipeline condition (`src/lib/config.mjs:85-87`).

**Optional but mapped:**
- **Count:** 64 Case properties.
- **Full list:** `CASE_PROPERTIES.mapped` in `src/mappings/client/clientProperties.mjs:18-93`.
- **They must exist in the portal.** A mapped property missing from HubSpot's answer ends the run as `HUBSPOT_PROPERTY_MISSING` (`clientSyncWorkflow.mjs:463-466`). They all exist in the sandbox.

**Other things that stop a Case create (not fields the script sets):**
- An earlier create of the same Case less than 15 minutes ago that CentralReach does not show yet: `waiting` and retried (`clientSyncWorkflow.mjs:704-725`).
- CentralReach refusing the create: `error`.

### 2.2 BCBA → CentralReach employee

| # | Field (internal name) | Object | Value accepted | If missing or wrong | Code |
|---|---|---|---|---|---|
| B-1 | `sandbox_test_field` | BCBA | true | Skipped (`record_gate`, gate `create`) | `src/lib/syncEligibility.mjs:67-71` |
| B-2 | `centralreach_creates_only` | BCBA | true. Set by the creates workflow 1936137336 (`hs_createdate` after the date filter, Entered = Yes, `employee_id` unknown). **Scripts never write it.** | Skipped (`record_gate`, gate `create`) | same |
| B-3 | `entered_in_centralreach` | BCBA | Exactly `Yes` | Skipped (`entry_not_yes`) | `syncEligibility.mjs:25-27`; `src/constants/hubspot.mjs:37` |
| B-4 | `employee_id` | BCBA | **Blank** | Filled → update path | `src/workflows/employeeSyncWorkflow.mjs:518-521` |
| B-5 | `test_record` | BCBA | Blank or false | Skipped (`test_record`) | `syncEligibility.mjs:72-74` |
| B-6 | `first_name` | BCBA | Non-blank | Error: missing required field | `src/mappings/employees/validateEmployeePayload.mjs:19-21`; `employeeSyncWorkflow.mjs:705-716` |
| B-7 | `last_name` | BCBA | Non-blank | Error | `validateEmployeePayload.mjs:22-24` |
| B-8 | `email` (the BCBA record's own; filled from the BCBA Contact `email` by the mirror workflow, G0-13) | BCBA | A valid email (`x@y.z`, no spaces) | Blank → error, missing `email` (create only); a filled bad value → error, unreadable | `validateEmployeePayload.mjs:25-30`; `employeeSyncWorkflow.mjs:684-691` |
| B-9 | `workday_id` (**needed for a clean create**) | BCBA | 7 digits that CentralReach does not already hold as an External System ID | **Blank:** the employee **is created** with the HubSpot record ID as a temporary External System ID, and HubSpot shows `waiting` ("Waiting for the Workday ID"). **Not 7 digits:** error, nothing sent. **Already in CentralReach:** `waiting` with no create, or `error` if another HubSpot record holds that employee. | `employeeSyncWorkflow.mjs:695-703`, `893-927`, `1221-1228`; `src/lib/syncDecisions.mjs:13-15`, `60-73` |

**Must be readable if filled (blank is fine):**
- These values, when filled but unreadable, end the run as `error` with nothing sent:
  - `date_of_birth` (typed text): `employeeSyncWorkflow.mjs:671-678`.
  - `gender_new`, `employee_phone`, `state_home`, `email`, `personal_email`: `employeeSyncWorkflow.mjs:684-691`.
- A blank `date_of_birth` on a create sends the placeholder 2000-01-01 (`src/lib/centralReachClient.mjs:736-740`; `src/constants/centralReach.mjs:9`).

**Not required:**
- **`location` (Work States).** It picks the state labels; a BCBA always gets contact form "Admin" (`centralReachClient.mjs:48-59`).
- **Credentials, licensure, `assign_states`, billing hold, `work_status`.** These are labels only.
- **Care Coordinator.** When not ready, field 140495 is left out.
- **`bcba_in_cr_checklist`.** It is not read on a create, but the property must exist (`employeeSyncWorkflow.mjs:622-641`).

**Optional but mapped:** 28 BCBA properties, listed in `BCBA_PROPERTIES.mapped`, `src/mappings/employees/employeeProperties.mjs:75-111`.

### 2.3 BT/RBT → CentralReach employee

Same rules as the BCBA, with these differences:

| # | Field (internal name) | Object | Value accepted | If missing or wrong | Code |
|---|---|---|---|---|---|
| T-1 | `sandbox_test_field` | BT/RBT | true | Skipped (`record_gate`, gate `create`) | as B-1 |
| T-2 | `centralreach_creates_only` | BT/RBT | true, set by the creates workflow 1936103012. **Scripts never write it.** | Skipped | as B-2 |
| T-3 | `entered_in_centralreach` | BT/RBT | Exactly `Yes`. `Yes - Generic` and `No- Made Inactive` do **not** count. | Skipped (`entry_not_yes`) | `syncEligibility.mjs:25-27` |
| T-4 | `employee_id` | BT/RBT | **Blank** | Filled → update path | as B-4 |
| T-5 | `test_record` | BT/RBT | Blank or false | Skipped | as B-5 |
| T-6 | `first_name`, `last_name` | BT/RBT | Non-blank | Error | as B-6, B-7 |
| T-7 | `email` (the BT/RBT record's own; production mirrors the Contact `email`, the sandbox lets it be set on the record) | BT/RBT | A valid email | Blank → error (create only); bad → error | as B-8 |
| T-8 | `workday_id` (**needed for a clean create**) | BT/RBT | 7 digits that CentralReach does not already hold | as B-9 | as B-9 |

**Must be readable if filled:**
- These values, when filled but unreadable, end the run as `error`:
  - `date_of_birth` (property-synced from the Contact);
  - `gender`;
  - `employee_phone`;
  - `state_home`;
  - `email`.
- A blank `date_of_birth` sends the placeholder 2000-01-01.

**Not required:**
- `location`: it picks the labels and the contact form. A BT/RBT whose Work States are Colorado without New York gets "RBT CO"; every other BT/RBT, including one with a blank `location`, gets "Behavior Technician NY" (`centralReachClient.mjs:48-59`).
- `bt_rbt_type`: it picks the role labels. Blank or any other value gives no role label.
- `active_cases_count` and the work address.

**Optional but mapped:** 20 BT/RBT properties, listed in `BT_RBT_PROPERTIES.mapped`, `employeeProperties.mjs:31-57`.

### 2.4 Settings and workflows a create also needs (not record fields)

| What | Needed value | If not | Where |
|---|---|---|---|
| `ALLOW_EMPLOYEE_CREATE` | `true` | Employee create ends `waiting` "Employee create is turned off" | `src/lib/config.mjs:338-345`; `centralReachClient.mjs:1328-1334` |
| `PUT_ONLY_MODE` | `false` | Same | same |
| Creates workflows 1936103707, 1936137336 and 1936103012 | ON. The date filter must include the day the records are created (run sheet G0-5: "on or after 2026-11-26" unless Zeke moves it). | The creates box is never ticked, so the record is skipped | `creates-workflow-script-note-2026-11-25.md:152-158`; `E2E-RUN-SHEET-2026-11-25.md:3`, `:98` |
| Webhook workflows | Enrolment filter on `sandbox_test_field`; G0-7b: a trigger on `centralreach_creates_only` | Without the G0-7b trigger, creates arrive by the 5-minute poller, not the webhook | `E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md` 10.9 |
| BCBA email mirror (G0-13) | Running | The BCBA `email` stays blank and every BCBA create ends `error` (B-8) | `sandbox-test-matrix.md:102` (the 11/20 and 11/23 read-backs found it did not run) |

## 3. Update: what must be true

An update happens when the HubSpot CentralReach ID is filled. The integration writes the ID and the link together right after a create (`clientSyncWorkflow.mjs:809-838`; `employeeSyncWorkflow.mjs:734-779`). The promote workflow then ticks the updates box. The promote workflow fires when the CentralReach ID changes, with the creates box true and the link property known (`PROMOTE-WORKFLOW-PROMPT-2026-11-24.md:25-59`).

### 3.1 Case update

| # | Field | Value needed | If not | Code |
|---|---|---|---|---|
| CU-1 | `sandbox_test_field` | true | Skipped (`record_gate`, gate `update`) | `syncEligibility.mjs:67-71` |
| CU-2 | `centralreach_updates_only` | true (promote workflow 1935391552; never written by a script) | Skipped (`record_gate`, gate `update`) | same |
| CU-3 | `client_id_number` | Filled, **digits only** | Blank → create path. Not digits → error (`CR_ID_NOT_DIGITS`), nothing sent. | `clientSyncWorkflow.mjs:445-458` |
| CU-4 | `central_reach_link_to_client` | Filled by the integration in the same write as CU-3 | The integration does not read it. Without it, the promote workflow does not tick CU-2. | `PROMOTE-WORKFLOW-PROMPT-2026-11-24.md:31-34` |
| CU-5 | `dealstage` | Not one of the four excluded stages | Skipped (`excluded_stage`) | `syncEligibility.mjs:75-77` |
| CU-6 | `test_record` | Blank or false | Skipped | `syncEligibility.mjs:72-74` |
| CU-7 | `phi_first_name__cloned_`, `phi_last_name` | Non-blank | Error (missing required field) | `validateClientPayload.mjs:14-19` |
| CU-8 | `phi_date_of_birth` | May be blank on an update | A filled unreadable date → error | `validateClientPayload.mjs:21-31` |
| CU-9 | CentralReach side | The client found by External System ID (the Case record ID) must be the same client as `client_id_number` | Error `CASE_CLIENT_ID_MISMATCH` | `clientSyncWorkflow.mjs:694-703` |

`enter_in_central_reach` does **not** need to be Yes on an update: a linked Case keeps syncing (`syncEligibility.mjs:78`, `84-85`). The same "readable if filled" rules as the create apply.

### 3.2 BCBA and BT/RBT update

| # | Field | Value needed | If not | Code |
|---|---|---|---|---|
| EU-1 | `sandbox_test_field` | true | Skipped (`record_gate`, gate `update`) | `syncEligibility.mjs:67-71` |
| EU-2 | `centralreach_updates_only` | true (promote workflows 1935383679 BCBA, 1935391616 BT/RBT) | Skipped | same |
| EU-3 | `employee_id` | Filled, digits only | Not digits → error, nothing sent | `employeeSyncWorkflow.mjs:661-669` |
| EU-4 | `central_reach_record_link` (BCBA) / `central_reach_link_to_rt_rbt` (BT/RBT) | Filled by the integration with EU-3 | Not read by the integration; needed by the promote workflow | `PROMOTE-WORKFLOW-PROMPT-2026-11-24.md:42-56` |
| EU-5 | `test_record` | Blank or false | Skipped | `syncEligibility.mjs:72-74` |
| EU-6 | `first_name`, `last_name` | Non-blank | Error | `validateEmployeePayload.mjs:19-24` |
| EU-7 | `email` | May be blank on an update | A filled bad email → error | `validateEmployeePayload.mjs:25`; `employeeSyncWorkflow.mjs:684-691` |
| EU-8 | `workday_id` with `bcba_in_cr_checklist` / `btrbt_in_cr_checklist` (**needed for a clean update**) | `workday_id` = the External System ID CentralReach holds | See the list under this table | `src/lib/syncDecisions.mjs:25-57`; `employeeSyncWorkflow.mjs:695-703`, `1116-1139` |
| EU-9 | CentralReach side | The employee read returns a `contact`; its date of birth is blank or readable; its SSN is blank or 9 digits | Error, no update | `employeeSyncWorkflow.mjs:1086-1102`, `1147-1163` |

**EU-8 outcomes, from rule 5.4.** The first case that matches decides:
- **`workday_id` equals the External System ID CentralReach holds:** the update is sent and ends `success`.
- **CentralReach holds the temporary ID (the HubSpot record ID) and the checklist is not ticked:** the update is sent and ends `waiting`. The reason is "Waiting for the Workday ID", or "replace temporary ID" when `workday_id` is filled.
- **CentralReach holds the temporary ID and the checklist is ticked:** the update is sent and ends `error`.
- **The checklist is ticked and `workday_id` is blank:** the update is sent and ends `error`.
- **`workday_id` is filled and differs from the ID CentralReach holds:** `error`, **no update** (`WORKDAY_ID_MISMATCH`).
- **`workday_id` is filled but not 7 digits:** `error`, nothing is sent.

`entered_in_centralreach` does not need to be Yes on an update.

## 4. Contacts: what each Contact must hold for its fields to reach the object

These Contact values reach the Case, BCBA or BT/RBT only through HubSpot property syncs or mirror workflows. The integration reads the object, never the Contact.

**Sources:**
- `sandbox-test-matrix.md:90-126` (production read 2026-11-20, counts only);
- `guide-extract-2026-11-24.md:508-509`, `891`, `1314`;
- `DECISIONS-EVIDENCE-CASES-2026-11-23.md:268`;
- `E2E-RUN-SHEET-2026-11-25.md` G0-9.

| Contact (association) | Contact property | Fills (object.property) | Required for create? |
|---|---|---|---|
| Guardian Contact (Case ↔ Contact default association, type 3, Parent/Guardian) | `firstname` | Case `guardian_first_name` | No (optional, mapped) |
| | `lastname` | Case `guardian_last_name` | No |
| | `email` | Case `email` | No (must be a valid email if filled) |
| | `phone` | Case `phone` | No (must be a readable phone if filled) |
| | `location`, `state_dropdown` | Case `location` (the state fallback and the client state label) | No |
| | `how_did_you_hear_about_us_` | Case `referral_source` | No |
| | `other___hear_about_us_` | Case `referral_other` (property sync, G0-9) | No |
| BCBA Contact (BCBA ↔ Contact default association) | `email` | BCBA `email` (mirror workflow, G0-13) | **Yes**: B-8 |
| | `address`, `apartment`, `city`, `zip` | BCBA `address`, `apartment__home`, `city_home`, `postal_code_home` | No |
| | `state_dropdown` | BCBA `state_home` | No (must be a state name or code) |
| | `phone` | BCBA `employee_phone` | No (readable if filled) |
| BT/RBT Contact (label "Contact Record") | `email` | BT/RBT `email` (production mirror; the sandbox sets it on the record) | **Yes** in production; in the sandbox the record's own `email` satisfies T-7 |
| | `address`, `city`, `zip` | BT/RBT `street_home`, `location_city`, `postal_code_home` | No |
| | `state_dropdown` | BT/RBT `state_home` | No (readable if filled) |
| | `phone` | BT/RBT `employee_phone` | No (readable if filled) |
| | `gender`, `gender_employee` | BT/RBT `gender` | No (readable if filled) |
| | `date_of_birth` (text) | BT/RBT `date_of_birth` (property sync) | No (blank → placeholder on a create; readable if filled) |

## 5. Assumptions and what the code does not settle

1. **Gate settings.**
   - **Assumed:** the sandbox runs with all three gate settings, as run sheet E0.2 sets them.
   - **If not:** with only `SYNC_RECORD_GATE_PROPERTY`, rows C-2, B-2, T-2, CU-2 and EU-2 do not apply.
2. **Pipeline and stage.**
   - **The code has no pipeline rule.** The script creates Cases in the `default` pipeline at its first stage (`scripts/sandbox/create-test-records.mjs:331-336`).
   - **Assumed:** that stage is not one of the four excluded ones. Not checked by the script.
3. **BCBA email (G0-13) decides every BCBA create.**
   - **Status:** the 11/20 and 11/23 read-backs showed the mirror not running in the sandbox.
   - **Spec Revision 3 forbids the script to write the BCBA `email`.** So the mirror must be proven before any BCBA Entered push.
   - **Hand-made BCBAs have no Contact**, so they need a named exception or a Contact.
4. **The Workday ID decides "success" versus "waiting".**
   - **On a create:** a blank Workday ID still creates the employee in CentralReach.
   - **In the plan:** blank Workday IDs on some sets are deliberate (WD rows).
   - **Decision for Zeke:** whether "be sure the record is created" means the CentralReach record exists or the status is `success`. This note treats `workday_id` as "needed for a clean create" and not as "required or nothing happens".
5. **Creates-workflow date filter.** The records must be created inside the window the workflow accepts (G0-5). This is a HubSpot setting, not a code rule.
6. **The webhook path for creates (G0-7b)** is a HubSpot workflow setting. Without it, creates still happen, through the poller.
7. **The CentralReach-side conditions are outside HubSpot fields.** These are CU-9, EU-9, and an External System ID already in CentralReach. The script can only check them read-only, with `check-cr-record.mjs`.
8. **"Readable if filled" is the code's own format check** (`src/lib/fieldFormats.mjs`). Whether CentralReach accepts every value the code sends (for example a 101-character name, or `#` in a name) is not settled by the code; CR-400 tests it.
