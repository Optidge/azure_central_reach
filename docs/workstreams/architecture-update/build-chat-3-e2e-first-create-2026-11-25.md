> **NOT YET REVIEWED (build chat 3, 2026-11-25).** This is the builder's own note. Do not run any `--write` command below until the independent create-path review verdict is added at the end of this file. The `--offline` plan command makes no network call and loads no settings.

# E2E create path, NY-W first: ready (offline checks pass; nothing run live)

The builder ran only offline checks: `node --check`, `npm test` (1544 of 1544 pass), `npm run check:requirements` (passes) and the offline plan modes with a `fetch` that refuses every call (0 calls). Nothing is committed. Run everything from the repo root.

## 1. Before the write: three gate reads the script refuses without

1. **G0-12 (payor statuses).** `--e2e-sets --write` is refused until `GATE.payorStatusPlan.NYW.create` is filled in `scripts/sandbox/e2e-plan.mjs`. Fill it with the payor-status property values that make the payor workflow produce `ny: MCD FFS-NY, Cigna-NY, Carelon-NY; nj: MCD-NJ, Horizon-NJ`. The script never writes the label properties.
2. **G0-15 (case_status).** Set `GATE.caseStatusSetByWorkflow` to `true` or `false`; both are safe.
   - `true`: a workflow sets `case_status`, so it is left out of the Case create.
   - `false`: the Case create carries `case_status` (`Warm` for NY-W). This is the one workflow-owned property the write check allows, and only on the Case create.
   - Before the first record is created, a pre-flight runs every planned write through the same write check (no network). Anything it would refuse stops the run with nothing written.
3. **G0-5 (date filter).** The script reads the three creates workflows (1936103707, 1936137336, 1936103012). It stops with FAIL G0-5 unless each is ON and accepts records created today (America/New_York). On record, the filter is "on or after 2026-11-26". Zeke moves it on the HubSpot screen.

Also check these. They are not script stops, but they decide the result:
- **Function app settings (names only).**
  - `ALLOW_EMPLOYEE_CREATE` must be `true` and `PUT_ONLY_MODE` must be `false` (`src/lib/config.mjs:336-346`). If either setting is missing, every employee create is blocked and ends `waiting` "Employee create is turned off". That looks like a webhook failure but is not one.
  - The run sheet E0.2 gate settings: `SYNC_RECORD_GATE_PROPERTY=sandbox_test_field`, `SYNC_CREATE_GATE_PROPERTY=centralreach_creates_only`, `SYNC_UPDATE_GATE_PROPERTY=centralreach_updates_only`.
- **G0-7b.** Each entry webhook workflow must trigger on `centralreach_creates_only`. Without that trigger no webhook creates the record (run sheet section 2). The poller stays off until E5, so nothing would be created at all.
- **G0-13 (email workflows).** The BCBA email mirror, and a Contact-to-record email workflow for BT/RBTs, must fill the record `email` from its Contact. The E3 push reads `email` before setting Entered and refuses, naming the field, if it is blank.

## 2. Create the NY-W records

- **Plan, no network:** `node scripts/sandbox/create-test-records.mjs --e2e-sets --only NYW --offline`
- **Dry run, HubSpot reads only:** `NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --only NYW`
- **Write:** `NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --only NYW --write`

What the write prints, in order:
1. `Sandbox 52311591 confirmed`, then one `PASS G0-5` line per creates workflow.
2. The collision search. Any existing record with a NY-W name or email stops the run. So does an existing `round-10.json`.
3. The property checks. BAD OPTION or NOT FOUND stops the run. So does a required field that HubSpot reports as read-only; any other read-only property is dropped and listed.
4. `PASS pre-flight`: every planned write passes the write check. A FAIL here means nothing was written.
5. One `LINK NYW/<record> https://app.hubspot.com/contacts/52311591/record/<type>/<id>` line per record, in this order:
   - Guardian Contact;
   - BCBA Contact, BCBA, BCBA 2;
   - BT/RBT 1 Contact, BT/RBT 1;
   - BT/RBT 2 Contact, BT/RBT 2;
   - Case.

   That is nine records. The links are also appended to `docs/workstreams/architecture-update/sandbox-rounds/e2e-record-links.md`. `round-10.json` is saved after every record.

   After the creates come the associations: each employee to its Contact, and the Case to the Guardian Contact, the BCBA, BCBA 2 and both BT/RBTs. Nothing else is written. The "decoy" edits (5 on the Case, 3 on the BCBA, 2 on BT/RBT 1) are not in spec Revision 3, so they are off by default. They run only with `--decoys`, and then the dry run lists every one before anything is written.
6. A 60-second wait, then the read-back:
   - `B4`: the BCBA `email` equals its Contact email (mirror, G0-13). A FAIL here means STOP before E3.
   - `T2`: the same check for BT/RBT 1 and 2.
   - `BL6`: the credential lists, with each history source.
   - `C10` and `B11`: the coordinator status.
   - A `STOP before E3` line if C10 or BL6 failed.
7. The `SUMMARY` line.

The Case, the BCBA, BCBA 2 and both BT/RBTs have `sandbox_test_field` true and Entered blank. The four Contacts do not carry it. That is harmless: a Contact change only queues its linked Cases, and each Case checks its own gate. No gate box is written and no Workday ID. The script makes no CentralReach call.

## 3. Trigger the webhook creates (NY-W only)

- **Dry run:** `NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-push E3-ENTER-W --only NYW`. It verifies each record (Azure Test marker, created this run, record gate true) and reads its required fields.
- **Write:** `NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-push E3-ENTER-W --only NYW --write`

The write sets Entered = Yes on BT/RBT 1, BT/RBT 2, the BCBA, then the Case. After each one it waits up to 3 minutes for the creates workflow to tick the creates box, and prints `LV-41 PASS/FAIL` with the workflow ID.

## 4. Check whether the webhook created them in CentralReach

**Wait at least 15 minutes after the last Entered edit before checking.** Three reasons:
- The run sheet's path-proof window is 15 minutes.
- The sandbox webhook arrived about 9 minutes after an edit on 11/23.
- The promote workflow's updates-box tick (BR4-P) is expected within 15 minutes of the CR ID write.

Command: `NODE_USE_ENV_PROXY=1 bash scripts/sandbox/e2e-check.sh E3-W`. It runs three steps:
1. The HubSpot status of each record: Entered, both boxes, CR ID, `last_sync_status`, the creates-box source (LV-41) and the promote timing (BR4-P).
2. The CentralReach compare, read-only.
3. The App Insights `az` query. If the agent is refused, it prints the command for Zeke.

E3-W also lists the CO-W and NJ-W records; they show SKIP (no ID yet).

Expected results:
- **Case:** one CentralReach client with External System ID = the Case's HubSpot record ID. HubSpot `success`.
- **BCBA, BT/RBT 1 and BT/RBT 2:** one CentralReach employee each with External System ID = the HubSpot record ID. HubSpot `waiting`, reason `WAITING_FOR_WORKDAY_ID` (`src/workflows/employeeSyncWorkflow.mjs:1221-1226`: created this run with a blank Workday ID). The Workday IDs come later, as update pushes in E4-WD.
- **Path proof:** in the KQL output, each create's first run must be a webhook run. A poller create is the section 2 finding; report it to Zeke.
