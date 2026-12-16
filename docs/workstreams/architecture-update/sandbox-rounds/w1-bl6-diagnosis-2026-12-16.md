# W1 BL6 "set by INTEGRATION 61797839" FAIL: diagnosis (2026-12-16)

Judge, read-only. HubSpot sandbox 52311591 GETs only (4 BCBA reads with propertiesWithHistory). No workflow definitions read, no writes, no file edits except this note.

## Conclusion: (b) the check misattributes the source. Not a product/workflow FAIL, not a script write.

The 7 BL6 "set by ... = this script's own source" FAILs are false FAILs. The label values were written by the payor workflow 2.7 to 4.6 s after the create. The workflow's writes carry the same source as the script (private app 61797839), so a source comparison cannot tell them apart. All "holds the planned options" lines passed, and the values read back equal CREDENTIAL_PLAN.

Same pattern, same lines, on 11/25 (archive-2026-11-25/e2e-run-round2-creates-output-2026-11-25.md:89, :201, :316, :356). The repo note NEW-CHAT-PROMPT-REQUIREMENTS-MATRIX-2026-11-25.md:60 already says "The payor workflow writes with the same private app as the test script (INTEGRATION 61797839)". The check was never adjusted.

## 1. HubSpot history (BCBA object 2-72890322)

Every entry has sourceType INTEGRATION, sourceId 61797839, no updatedByUserId. T+ is seconds after the record's create time.

| Set (BCBA ID) | Create (UTC 12/16) | Credential status props (script, in create body) | Label props (single history entry each) | Decoy `credentialed_insurances__ny` = "Aetna" |
|---|---|---|---|---|
| NYW 69142448385 | 20:56:15.730 | ny_medicaid/cigna/carelon, nj_medicaid/horizon status, at create time (T+0) | ny_insurance_labels "Carelon-NY;Cigna-NY;MCD FFS-NY" and nj_insurance_labels "Horizon-NJ;MCD-NJ", both 20:56:20.288 (T+4.6 s) | 20:56:25.511 (T+9.8 s) |
| COW 69147402156 | 20:56:28.748 | enrollment_status__ny_aetna, co_medicaid/cigna/carelon, nj_medicaid, at T+0 | ny "Aetna-NY", co "Carelon-CO;Cigna-CO;MCD-CO", nj "MCD-NJ", all 20:56:31.401 (T+2.7 s) | 20:56:38.085 (T+9.3 s) |
| NJW 69150686502 | 20:56:41.241 | nj_medicaid, nj_horizon status, at T+0 | nj "Horizon-NJ;MCD-NJ" 20:56:44.592 (T+3.4 s) | 20:56:50.612 (T+9.4 s) |
| NJB 69152901470 | 20:56:53.809 | nj_medicaid status, at T+0 | nj "MCD-NJ" 20:56:57.175 (T+3.4 s) | 20:57:03.016 (T+9.2 s) |

The values match CREDENTIAL_PLAN create (e2e-plan.mjs:623-633) for all four sets. No label property has more than one history entry.

## 2. Did the script write the labels? No.

- Create body: `createValues(setId).bcba` for NYW, COW, NJW and NJB holds no `*_insurance_labels` key. It has the status triggers and the create signal (e2e-plan.mjs:917). The credential status properties are the script's input (GATE.payorStatusPlan, e2e-plan.mjs:176-186).
- The label properties are WORKFLOW_OWNED (e2e-plan.mjs:651, `bcba: [...CREDENTIAL_PROPERTIES]`). The write door refuses a script write of them unless an edit declares `workflowValue`. Only the W8 / E4.4 edits do that (E4-BL6U2, E4-CREDRM, e2e-plan.mjs:1847-1858), and they are not part of W1.
- Decoys (create-test-records.mjs:588-593, bcba: `credentialed_insurances__ny`, `external_system_id`, `dob`) do not touch any label property. The only decoy history seen is `credentialed_insurances__ny` = "Aetna" (the first enumeration option), at T+9.2 to 9.8 s. The labels were already set 4.6 to 6.5 s before it, so the decoy did not cause them.
- Timing: the script's own writes share the create timestamp (T+0). The label writes land 2.7 to 4.6 s later. That is the payor workflow reacting to the statuses.
- Azure integration: `grep insurance_labels src` finds only mapping reads and tests. src does not write label properties. Whether the Function App token is app 61797839 does not change the conclusion, because src never writes these properties.

## 3. The check that printed BL6

- create-test-records.mjs:664-670 `sourceLine`: FAIL if the latest history entry's `sourceType sourceId` string equals `ownSource`, else PASS. A history entry that is missing is also FAIL.
- create-test-records.mjs:933 `const own = ownSourceOf(bcba.propertiesWithHistory.first_name)` takes the source of the first `first_name` entry. That is the script's create write: "INTEGRATION 61797839".
- create-test-records.mjs:954 calls `sourceLine("BL6", ..., own)` for every label property whose plan is non-empty. That is why exactly the non-empty plans failed: NYW ny and nj, COW ny, co and nj, NJW nj, NJB nj. These are the 7 FAILs. The empty plans (NYW co; NJW ny and co; NJB ny and co) are skipped.
- The comparison fails by construction. A workflow custom-code action authenticates with the same private app token. HubSpot therefore records its writes as INTEGRATION 61797839 instead of AUTOMATION_PLATFORM. The rule it is meant to prove (labels come from the payor workflow, not the script) is not proven by source equality.
- Matrix rows BL-11 to BL-15 (matrix-v2/bcba.json) require the labels to be workflow-maintained from the credential statuses ("from NY AETNA status Credentialed" and so on). The round 1 expectations (Aetna-NY added, Cigna-NY added, Carelon-NY added, MCD-CO added, MCD FFS-NY added) are met by the values read back. BL-16 is `cr_billing_hold_label`, not a payor label.

## 4. Effect on later steps

Same defect, same family, in other checks that compare against the first_name source:

- `judge()` workflowSource branch, create-test-records.mjs:2075-2082: `ok = src !== own && ...`. It is used by `E4-U1W` (e2e-plan.mjs:2795, `H.workflowSource("ny_insurance_labels", "payor")`, run at W7) and `E4-CREDADD` (e2e-plan.mjs:2751, W8). Both check a label property last set by a payor-flow write, which also appears as INTEGRATION 61797839.
  - W7 `CHK E4-U1W`: COW ny_insurance_labels last entry would still be the W1 workflow write (INTEGRATION 61797839) = own, so a false FAIL is predicted for COW. NYW is hand-edited at Z2a (sourceType will be a UI source, not own), so NYW passes trivially.
  - W8 `CHK E4-CREDADD`: NYW ny_insurance_labels gains Aetna-NY from the payor flow, written as INTEGRATION 61797839 = own. False FAIL predicted.
- `checkPrecondition` / `preconditionProblems` (e2e-plan.mjs:3705, create-test-records.mjs:1874): the same "last set by this script's own source" test for "set by a workflow" preconditions (for example `active_cases_count`, LV-31-T). A workflow that writes through custom code and the same app would also misfire there.
- LV-38 History Log (create-test-records.mjs:2040-2057): "none from the integration's app" uses `own` from the NYW Case dealname. It could count workflow-made History Log changes as the script's if they use the same app. Worth reading when LV-38 runs.
- W7 Z2a (hand edit of ny and co labels): not affected by this FAIL. The labels hold the planned W1 values, which is what Z2a expects to edit. The hand edit's source will differ from the app's (UI).
- W8 credential legs `E4-BL6U2`, `E4-BL6U2-RESTORE`, `E4-CREDRM` (script label writes, read back): not affected. They declare `workflowValue` and are judged on the value read back, not on the source.
- W1 itself: the other 88 PASS lines are unaffected. Nothing needs re-creating. The STOP line printed for BL6 (create-test-records.mjs:980-984) is a consequence of the false FAIL; the BL6 value lines show PASS for all seven.

## 5. Smallest fix (CHECK-ONLY, not done here)

Label of the change: CHECK-ONLY for the W1 line; it does not change what a test proves for the BL6 values (PASS on the value), but it replaces a source proof that cannot work with a timing proof.

1. `sourceLine` (create-test-records.mjs:664-670): for a label property the script never wrote at create, judge "a workflow set it" by the write timestamp being later than the record's `hs_createdate` (the T+0 timestamp the script's own props share) and the value equal to the plan. Drop the `src === ownSource` comparison for the workflow-owned properties. Example evidence from today: label writes at T+2.7 to 4.6 s, script writes at T+0.
2. `judge()` workflowSource (create-test-records.mjs:2075-2082): for a WORKFLOW_OWNED property, `ok` = the last write is later than the last script push of that record (e2e-pushes.json) and the property was not in a script edit of that push. Drop `src !== own` for it. Without this, `E4-U1W` (COW) and `E4-CREDADD` (NYW) will false-FAIL at W7 and W8.
3. Not needed before the next step: W1's remaining read-backs can be treated as PASS for BL6 with this note as the reference. Do not rerun W1.

Until the check is changed, read BL6 history lines as "value PASS plus workflow timing, source not distinguishable". A FAIL on the value line (`holds the planned options`) is still a real FAIL.

## Open points (not verified)

- Not proven by a read: that the payor workflow (flow 1925724481 in the repo notes) is the writer. Workflow definitions were not read, by instruction. It is the only mechanism consistent with writes 2.7 to 4.6 s after a status-only create, with the script's create body holding no label keys and the write door blocking label writes.
- Whether the Azure Function App uses private app 61797839: not read. It does not change the conclusion, because src does not write the label properties.
