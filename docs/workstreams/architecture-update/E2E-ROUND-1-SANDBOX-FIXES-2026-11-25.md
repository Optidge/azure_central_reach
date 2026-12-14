# E2E round 1: sandbox fixes before the records go into CentralReach (2026-11-25)

Sandbox 52311591 only. Everything below was read from the live sandbox definitions with GET calls on 2026-11-25 (about 23:00 UTC). Nothing was written to HubSpot, CentralReach or Azure. Statements I could not check are marked **not verified**.

## Summary

| # | Symptom | Verified cause | Fix (who) |
|---|---|---|---|
| 1 | Case `coordinator_export_status` blank | Workflow 1933886108, action 1: the code reads and writes object `2-72890322` (BCBA), but the enrolled record is a Case (`0-3`). Reading Case 68722016142 as a BCBA returns 404, so the code stops before it writes anything. | Change one constant in the code (Zeke, HubSpot UI) |
| 2 | BCBA and BT/RBT `email` blank | No enabled sandbox workflow copies the Contact `email` to the BCBA or BT/RBT `email`. The only enabled email workflow (1925711000) copies `ucaba_email_address`, which is not used (decision 49). | Build two Contact workflows (Zeke, HubSpot UI) |
| 3 | BCBA `*_insurance_labels` blank | Workflow 1925724481, action 1: the code targets the **production** BCBA object `2-48354212`, and it reads `process.env.masterAppToken`, but the action has no secret selected (`secretNames: []`). | Change one constant and add one secret (Zeke, HubSpot UI) |
| 4 | NJ-W / NJ-B held | The sandbox has no `nj_aetna__status` or `nj_cigna__status`. The `nj_insurance_labels` options are stored as `Aetna-NJ` / `Cigna-NJ`, but production and the integration use `Aetna` / `Cigna`. | Add 2 properties, fix 2 options, add 2 triggers (Zeke, HubSpot UI). The tester then fills the NJ payor plan in the repo |

**Deadline.** The three creates workflows (BCBA 1936137336, BT/RBT 1936103012, Case 1936103707) only enrol a record whose create date is **today in US/Eastern**: the filter is "between TODAY and TODAY + 1 day, zone US/Eastern" (verified). Tonight's NY-W and CO-W records must be fixed and entered before **midnight Eastern on 2026-11-25 (05:00 UTC on 11-26)**. After that they have to be recreated.

Tonight's records (from `sandbox-rounds/round-10.json` and `round-8.json`):

| Set | Case | BCBA | BCBA Contact | BT/RBT 1 / Contact | BT/RBT 2 / Contact |
|---|---|---|---|---|---|
| NY-W | 68722016142 | 67384319625 | 265584880767 | 67383745458 / 265587830699 | 67393689686 / 265586984104 |
| CO-W | 68724886089 | 67383834214 | 265601569614 | 67393595728 / 265591057268 | 67380033708 / 265587890103 |

Recommended order: 3, then 2, then 1. Before 2, read the warning about workflow 1925711000 in item 2.

---

## 1. Case coordinator export (workflow 1933886108)

**What is wrong.** "[Sandbox] Case - Record owner coordinator export v2 (Cloned on 11/23/2026)" is a Case workflow. It is on, re-enrolment is on, and it triggers on any `hubspot_owner_id` change. Action 1 (custom code, secret `case_owner`) is a character-for-character copy of the BCBA version 1932723082 (verified by diff). Line 3 still names the BCBA object:

```js
const TYPE='2-72890322',TEAM='2-72890324',PORTAL='52311591';
```

The code reads `hubspot_owner_id` on record `TYPE`/`<Case id>`. That record does not exist as a BCBA (404, verified for 68722016142), so the code throws at stage `read_bcba` before `recordConfirmed` is set, and it writes nothing. That is why the status stays blank instead of showing `error`.

**The fix.** Workflow 1933886108, action 1, edit the code. Changed lines only:

```diff
-const TYPE='2-72890322',TEAM='2-72890324',PORTAL='52311591';
+const TYPE='0-3',TEAM='2-72890324',PORTAL='52311591';
@@
-  // Confirm the BCBA exists before writing, including any error-cleanup write.
-  stage='read_bcba';const owner=await readOwner();recordConfirmed=true;
+  // Confirm the Case exists before writing, including any error-cleanup write.
+  stage='read_case';const owner=await readOwner();recordConfirmed=true;
```

Only the first line is required. The second only renames a log stage. Save, then publish the workflow.

**How the owner maps to the Team Member.** This works exactly as in the BCBA version, with no change. The code:
- reads the Case `hubspot_owner_id`;
- searches Team Member `2-72890324` for `hubspot_user` = that owner, and requires exactly one match;
- checks that the owner is not archived in the Owners API and that the Team Member's `active` is `true`;
- checks that `first_name`, `last_name` and a valid `email` are filled;
- writes `care_coordinator_first_name`, `care_coordinator_last_name`, `care_coordinator_email`, `coordinator_export_source_snapshot` and `coordinator_export_status` = `ready` on the Case.

All five properties exist on the Case (`0-3`), and the status has the same 8 options as on the BCBA (verified). The owner of both Cases is 161391908, which maps to Team Member 67210242697 (one match, active, names filled; verified). The BCBAs with the same owner already show `ready`.

**Not verified.** Whether the `case_owner` private app has the deal read/write scopes. The BCBA run only proves the custom object scopes. If the status is still blank after the fix, check that scope first: a 403 on the first read also leaves the field blank.

**Re-trigger tonight's Cases.** Re-saving the same owner fires no change event. On each Case (68722016142, 68724886089): clear **Case owner** and save, then set it back to the same user (161391908) and save. The first save gives `no_owner`, the second gives `ready`. Neither Case is Entered, so no CentralReach call follows (expected, not verified).

**Confirm.** About 1 minute later, on both Cases: `coordinator_export_status` = `ready`, the three `care_coordinator_*` fields equal Team Member 67210242697, and `coordinator_export_source_snapshot` is filled. Or run `NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-readback --only NYW,COW` and look for `PASS C10`.

**Side note (verified, not a blocker tonight).** The BCBA version 1932723082 has re-enrolment **off** (`shouldReEnroll: false`). A later owner change on a BCBA that already ran (run sheet E7.5, B11-2) will not re-run it. Turn re-enrolment on before E7.

---

## 2. BCBA and BT/RBT `email` from the Contact

**What is wrong.**
- No enabled sandbox workflow copies the Contact `email` to the BCBA or BT/RBT `email`. I searched every enabled workflow plus all 33 Contact workflows and every BCBA / BT/RBT workflow whose name mentions email, contact, sync or copy (156 definitions read).
- The only enabled email workflow is 1925711000 "BCBA - Work Email Becomes Primary". It copies `ucaba_email_address` to `email`, and `ucaba_email_address` is no longer used (decision 49).
- On both objects, the `email` description reads "This is uneditable - if you need to change the Email please go to the contact record". The field is a plain text property (not calculated), so a workflow can set it.
- The BT/RBT already has a native Contact property sync, `email_contact` (calculated, read-only). It is filled on all four test BT/RBTs. The integration reads `email`, not `email_contact` (`buildEmployeePayload.mjs:283`).
- Tonight's records: BCBA `email` blank (2 of 2), BT/RBT `email` blank (4 of 4), all six Contacts have an email (verified).

**Production.** **Not verified.** I could not read the production workflows. The guarded production script (`scripts/sandbox/prod-review-reads.mjs`) only allows property, association-label, pipeline and account reads, with no `/automation/` path. Running it was also refused by the permission check. BUILD-PLAN decision 42 says a production workflow that fills the BCBA `email` was turned on 2026-11-21. That is after the sandbox copy (11-13), which would explain why the sandbox lacks it. If you would rather copy the production workflows: in production, open Workflows, filter Object = Contact, and search "email" for the 11-21 workflow. Then copy its trigger and action into the steps below.

**Recommendation.** Build two small Contact workflows with the native "Copy property value" action. This is the simplest fix, needs no code, and matches the field description (the Contact is the source). A property sync is not recommended tonight: it creates a separate read-only property (like `email_contact`), so the integration would need a code change to read it.

**Workflow A: "[Sandbox] Contact email -> BCBA email"**
- Object: Contact. Type: filter-based.
- Enrolment: `Email` is known **and** `Email` contains `azure_test`. The second filter is a sandbox-only scope; all eight test Contacts match it (verified). Drop it for production.
- Re-enrolment: on, when `Email` changes (is known).
- Action 1: Copy property value. From Contact `Email`. To: associated **BCBA** (the unlabelled Contact to BCBA association, type 192), property `Email`.
- Turn on: choose **"Yes, enrol existing contacts that meet the criteria"**. Tonight's Contacts then enrol right away.

**Workflow B: "[Sandbox] Contact email -> BT/RBT email"**
- Same as A, except Action 1 copies to the associated **BT/RBT** with the label **"Contact Record"** (type 230 from the Contact side). Both test BT/RBTs carry this label and the unlabelled 166 to the same Contact (verified).

You could build one workflow with both actions. Two keep one job per workflow. **Not verified** in this portal's editor: that "Copy property value" offers the custom objects and the "Contact Record" label as targets, and how it reports a Contact with no BCBA (for example, the Guardian).

**Warning: turn off 1925711000 first (your call).** Once the BCBA `email` is known, 1925711000 enrols the BCBA. Its code has the same faults as item 3: line 24 `const BCBA = '2-48354212';` and line 96 `process.env.masterAppToken` with no secret selected. Its first read fails, the code returns `status: error`, and action 3 sends an internal email to user 82795994 ("Work email sync needs a look"). That user exists and is active in the sandbox (verified). Whether the sandbox delivers it: **not verified**. The workflow does nothing useful while `ucaba_email_address` is unused, so I recommend turning it off in the sandbox before you turn on A and B.

**Re-trigger.** None needed if you enrol existing contacts at turn-on. Otherwise use manual enrolment of the six Contacts from the workflow (**not verified** for this workflow type). Changing a Contact email and back also works, but it changes the script's lookup key, so avoid it.

**Confirm.** About 1 minute later:
- BCBA 67384319625 `email` = Contact 265584880767 `email`, and BCBA 67383834214 `email` = Contact 265601569614 `email`.
- On all four BT/RBTs, `email` = `email_contact`.
- Or run the read-back above: `FAIL B4` goes away.

**Note.** The BCBA 2 records (67393738802, 67393683742) have no Contact and no owner. They stay without an email, so they cannot be entered as they are.

---

## 3. BCBA insurance labels (workflow 1925724481)

**What is wrong.** "BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO)" is on, filter-based, with re-enrolment on any status changing to Credentialed (or NY Medicaid to `Credentialing`). Action 1 is custom code, Node 20, with `secretNames: []`:

- line 34: `const OBJECT_TYPE_ID = '2-48354212'; // BCBA` (the production BCBA object)
- line 131: `accessToken: process.env.masterAppToken` (no secret is selected, so this is undefined)

The first API call (property read on `2-48354212`) fails, and line 282 re-throws the error. The action fails, and no label is written. Tonight's BCBAs hold the statuses but no labels (verified).

**The fix.** Workflow 1925724481, action 1:

```diff
-const OBJECT_TYPE_ID = '2-48354212'; // BCBA
+const OBJECT_TYPE_ID = '2-72890322'; // BCBA (sandbox 52311591)
```

Then, in the same action, under **Secrets**, add the secret **`masterAppToken`**. Its value must be a **sandbox 52311591** private app token with `crm.schemas.custom.read`, `crm.objects.custom.read` and `crm.objects.custom.write`. Leave line 131 as it is. Whether a secret with this name already exists in the sandbox account: **not verified**. If it does not, create it there.

The code has no portal guard, so the token must never be a production token. Save, then publish.

**Re-trigger tonight's BCBAs.** On each BCBA, move one Credentialed status to `Denied`, save, then back to `Credentialed`, and save. One run recomputes every state, and the mode is add-only.
- NY-W 67384319625: `ny_cigna__status`.
- CO-W 67383834214: `co_cigna__status`.

The BCBAs are not Entered, so no CentralReach call follows (expected, not verified).

**Confirm** (values read from the code and tonight's statuses; they match the plan in `e2e-plan.mjs:312-314`):

| BCBA | `ny_insurance_labels` | `co_insurance_labels` | `nj_insurance_labels` |
|---|---|---|---|
| NY-W 67384319625 | MCD FFS-NY;Cigna-NY;Carelon-NY | blank | MCD-NJ;Horizon-NJ |
| CO-W 67383834214 | Aetna-NY | MCD-CO;Cigna-CO;Carelon-CO | MCD-NJ |

---

## 4. NJ sets (NJ-W, NJ-B): missing properties and options

The plan wants:
- NJ-W: `nj_insurance_labels` = Cigna, MCD-NJ, Horizon-NJ.
- NJ-B: `nj_insurance_labels` = Aetna, MCD-NJ (`e2e-plan.mjs:316-318`).

The labels may only come from the payor workflow, never from a direct write (G0-12).

**What is missing (sandbox, verified):**
- No `nj_aetna__status` or `nj_cigna__status` on the BCBA. NJ has only `nj_medicaid__status` and `nj_horizon__status`.
- `nj_insurance_labels` holds `MCD-NJ`, `Horizon-NJ`, `Aetna-NJ`, `Cigna-NJ`. Production holds `MCD-NJ`, `Horizon-NJ`, `Aetna`, `Cigna`: read 2026-11-25, `label-group-and-1pm-verification-2026-11-25.md`; not re-read tonight because the production read was refused.
- The integration maps only `Aetna` and `Cigna` for NJ (`buildEmployeePayload.mjs:158-162`). `Aetna-NJ` / `Cigna-NJ` would send no label and raise `unmapped_credential_option`.
- Workflow 1925724481's trigger list names the 10 existing statuses only, so a new NJ status would not enrol the record.

**Smallest set to add (sandbox UI):**
1. **BCBA properties.** Add `nj_aetna__status` ("NJ Aetna - Status") and `nj_cigna__status` ("NJ Cigna - Status"):
   - type dropdown, group `enrollments`;
   - options exactly as on `nj_horizon__status`: Ready For Enrollment, Application in Process, Closed Network, Denied, Credentialed (label = internal value).
   - The names must follow the code's pattern `<st>_<payor>__status`.
   - Whether production has these two properties, and under which names: **not verified**.
2. **`nj_insurance_labels` options.** Delete `Aetna-NJ` and `Cigna-NJ`, and add options with internal values **`Aetna`** and **`Cigna`**. Deleting matters: the code also reads hidden options and scores `Aetna-NJ` above `Aetna`. Production's display labels for these options: **not verified**; using label = value is safe.
3. **Workflow 1925724481 triggers.** Add two OR filter groups, `nj_aetna__status` is any of Credentialed and `nj_cigna__status` is any of Credentialed. Add the same two as re-enrolment triggers. The code needs no edit for this: it finds new status properties by name.
4. **Repo (tester, not HubSpot).** Fill `GATE.payorStatusPlan` for NJ-W and NJ-B in `scripts/sandbox/e2e-plan.mjs`:
   - NJ-W create: `nj_cigna__status`, `nj_medicaid__status`, `nj_horizon__status` = Credentialed;
   - NJ-B create: `nj_aetna__status`, `nj_medicaid__status` = Credentialed.
   - U1 stays null: the mode is add-only, so a status cannot remove a label.

There are no NJ records yet, so nothing needs re-triggering. Confirm on the first NJ-W BCBA: `nj_insurance_labels` = Cigna;MCD-NJ;Horizon-NJ. On NJ-B: Aetna;MCD-NJ.

---

## Refused or open

- **Refused:** `NODE_USE_ENV_PROXY=1 node scripts/sandbox/prod-review-reads.mjs .env` (permission check). The script also cannot read workflows. To settle items 2 and 4 against production, look in the production UI: the Contact workflows that fill BCBA / BT/RBT `email`, and whether the BCBA properties `nj_aetna__status` / `nj_cigna__status` exist. Or allow a GET on `/automation/v4/flows` and `/crm/v3/properties/2-48354212/nj_aetna__status` in that script.
- **Not verified:** custom code run logs (no API), so the failure modes in items 1 and 3 are read from the code, not from execution history.
