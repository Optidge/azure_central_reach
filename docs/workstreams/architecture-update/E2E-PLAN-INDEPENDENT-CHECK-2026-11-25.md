# E2E plan: independent check (2026-11-25)

Reviewer: independent agent. I did not write the plan. Read-only, apart from this file. No HubSpot, CentralReach or Azure call, no git write, and no `.env` or `local.settings.json` opened.

Sources:
- The live guide (Drive connector, file `1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk`). I read all 2,148 lines of the extract: the G20 to G17 notes and the business rules in full, the entity, Contact and label sections in full, and the rest by search.
- `E2E-RUN-SHEET-2026-11-25.md`, read in full.
- `sandbox-test-matrix.md`: the "E2E final binding" section and the rows it cites.
- `sandbox-coverage-ledger-2026-11-24.md`, parsed by script: 1,282 lines.
- `E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md`, read in full.
- `requirements-review-2026-11-24/` slices 01 to 07, joined to the ledger.
- `BUILD-PACKAGE-DRAFT-2026-11-23.md`, all of the "Eighth set" sections.
- Code: `src/lib/syncEligibility.mjs`, `src/workflows/clientSyncWorkflow.mjs`, `src/workflows/employeeSyncWorkflow.mjs` and `scripts/sandbox/create-test-records.mjs`, at HEAD `fc61eb8`.

## Verdict: READY AFTER FIXES

The structure is sound:
- Fresh sets: two per state, W and P.
- The production gate is set in E0.2.
- The creates and promote workflows do the ticking.
- The per-state create and U1 checks are driven from one data module.

However, 11 must-fix items stand between this plan and a run that proves what Zeke asked for:
- 9 guide lines have no step at all.
- 1 safety hole could send a pre-cutover record to CentralReach as a create.
- Several rows would fail for reasons that have nothing to do with the build, which would waste CentralReach calls and reviewer time.

The G0 gate (G0-2 scripts, G0-3 commit, G0-11, G0-12, G0-15, G0-19, G0-20) is also still owed.

---

## Must-fix

**M1. Ledger rows that cite steps the run sheet never runs.**
- Files: `sandbox-coverage-ledger-2026-11-24.md`, `E2E-RUN-SHEET-2026-11-25.md`.
- Method: a script listed every row ID cited in a COVERED line's state or path cell that appears nowhere in the run sheet. These rows are not in the matrix binding tables either, so no step runs them.

| Row cited by the ledger | Ledger lines that depend on it | Guide source |
|---|---|---|
| BR12 ("old lines 1-2 (E4), 3-4 (E6)") | BT-056, BT-057, BT-060, OBJ-027, TRG-139 | GER-BT "Linked records keep sending mapped changes, including in Yes - Generic and No- Made Inactive" |
| X04-2, X04-2b | BT-055 (unlinked `Yes - Generic` / `No- Made Inactive` → no create) | GER-BT entry row; "Apploi records without Yes fail the initial create gate" |
| X02-5 | CASE-053, STF-078, OBJ-035 | G19 "If more than one contact has that category, only the first is sent" |
| X07b-1b | TRG-184, TRG-185, TRG-186, TRG-188 (the webhook half of the staffing-signal triggers) | GER-CASE "Staffing change signals" |
| WD-1 | 10 lines, including BCBA-027, BCBA-034, BCBA-035, BCBA-055, TRG-036, TRG-037, TRG-049, TRG-054 | G17 checklist rules |
| SU-5 (dropped in the matrix binding) | 9 lines, including TRG-101 (its webhook cell is SU-5 only), CASE-205, CLB-052, TRG-133, TRG-226, TRG-251, TRG-266 | GBR Requirement 1 |
| SU-4 | 6 lines (API-034, BCBA-072, CASE-027, RD-006, TRG-123a, TRG-123b) | link properties |
| LV-17 | CASE-040, BCBA-079, BT-049 | "Keep CR ID writebacks out of workflow triggers". The binding says "E3.4 / E5.2 reads", but no step or check names it |
| X07a-8 | TRG-016, TRG-091 | G20 "After each round" |
| BR3, CO-24 | old IDs still cited | |

Fix: add each row to a push and a check, or re-point the cell to a step that exists.

**M2. E7.1 hand-sets the NJ-P Case `staffing_status` to "X 97153" for the "no user edit" leg.**
- This breaks decision 2 ("real sandbox workflows replace hand-set values").
- It also contradicts stop rule 15. The Stage Detail workflow re-enrols on property change (G0-15, "property-change re-enrolment"), so it can overwrite the value at once.
- That the 05:00 "Daily Counter Refresh" resets `staffing_status` at all is unverified (§8 assumption 4 says only that it runs at 05:00).
- E8.1 then claims X07b-3b's 05:00 leg, and TRG-161 and TRG-274, on that basis.
- Fix:
  - At G0-15, read what the Daily Counter Refresh actually sets.
  - Drive the NJ-P Case into the state it acts on through a stage move.
  - If neither works, record the 05:00 leg as an exception for Zeke.

**M3. E8.1 ("after 08:00 UTC, any US-morning time") can run before the event it reads.**
- 05:00 America/New_York in late November is 10:00 UTC (EST, UTC−5).
- A read between 08:00 and about 10:15 UTC fails the X07b-3b 05:00 leg.
- Fix: E8.1 runs after 10:15 UTC. Alternatively, split E8.1 into a sweep read after 08:00 and a staffing read after 10:15.

**M4. The E9.1 failure chains run on records that later steps edit at the same time.**
- E9.1 removes every label on the NY-P client and the NJ-P BT/RBT 1 for about 5.5 hours (§7: "with the 5.5-hour S8-3 chains running alongside").
- During that window, day 2 edits the same records:
  - E10.2 U-31: NJ-P BT/RBT 1.
  - E11.2 CO-12: NY-P Case. E11.2 X06-2: NJ-P BT/RBT 1.
  - E11.3 LV-10 (b): NJ-P BT/RBT 1.
  - E11.3 LV-11 also points at NJ-P BT/RBT 1's employee.
- Each of these runs would fail on `CR_LABEL_READ_EMPTY` first. That stacks two failure causes on one record, which stop rule 8 forbids, and the rows prove nothing.
- Fix: move these rows to other records, or schedule them after the E9.1 restores.

**M5. E9.2 (d) unticks `sandbox_test_field` on the CO-W BT/RBT 1 and never re-ticks it.**
- Every later CO-W BT/RBT 1 row is then skipped silently: E10.2 U-34, E11.2 checklist pushes (X04-1, X04-4, CO-14), E12.1 LV-31.
- Fix: add the restore to E9.2 and a read-back of the field.

**M6. LV-11's BCBA leg cannot prove BCBA-047 as the run sheet sets it up.**
- The matrix row LV-11 needs a temporary-ID BCBA with `employee_id` cleared, so that "Record-ID and Workday-ID lookups answer two CR IDs".
- The E2E sets create the NY-P BCBA with Workday 4827153 (run sheet §3; spec `SETS` NYP). Its record-ID lookup therefore finds nothing.
- E11.3 never clears `employee_id`, so the record stays linked and takes the ID-mismatch path (U-24-like), not the two-lookup branch.
- Fix: use a temporary-ID BCBA (NJ-W, NJ-P or CO-P) and add "clear `employee_id` and the link" to E11.3.

**M7. E14.1 typed-ID rows end `skipped`, not `error`, unless someone ticks the updates box.**
- Affected rows: U-44, LV-15, LV-45R.
- A typed CR ID puts the record on the update path. The gate is checked before the digits check:
  - Case: `clientSyncWorkflow.mjs:373` before `:455`.
  - Employee: `employeeSyncWorkflow.mjs:524` before `:661`.
- `syncEligibility.mjs:66-71` returns `record_gate`, `gate: update` when `centralreach_updates_only` is blank.
- In the production configuration no webhook or poll even arrives, because the refresh workflows filter on the updates segment.
- Spec 3.3 creates the hand-made records with "no gate box", and spec rule 4 forbids the script from ticking. E14.1 says "tester runs" and never names who ticks.
- Expected results "U-44 / LV-15 `error`, no CR call" and "LV-45R first run `update`" will not happen.
- Fix: add "Zeke (HS screen) ticks `centralreach_updates_only` on U-44, LV-15, LV-45R" before E14.1.

**M8. Pre-cutover negatives: the creates box is assumed blank, never checked.**
- E3.4 (a) and (b) set Entered = Yes on the old R2 Case, and Zeke hand-ticks its updates box. Only a blank creates box keeps this from becoming a real CentralReach create, and nothing checks it.
- `scripts/sandbox/create-test-records.mjs:226`, `const CREATES_BOX = round >= 5 ? "true" : pick("", "true", "true")`, ticks the round 2 Case, BCBA and BT/RBT 1 on any `--refresh` write.
- `E2E-READINESS-STEPS-2026-11-25.md` step 9.2 still instructs `--round 2 --write --refresh`. It also instructs `--round 3/5/6/7/10 --write`, which would also trip the E1.1 census STOP.
- Spec 3.4 `--e2e-preflight` does not read the negatives' boxes.
- Fix:
  - Mark readiness step 9 superseded.
  - Add a preflight line: each pre-cutover negative has Entered blank, creates blank, updates blank and no CR ID (R1 Case: linked, both blank). Stop otherwise.

**M9. Guide G20 requires Zeke to name and approve every round write.**
- Guide L192: "A round is written only when Zeke names it and says to write."
- E2.1 and E2.2 ("tester runs ... `--write`") have no such gate. G0-19 covers Azure writes and the workflow switch only.
- Fix: add a G0 item where Zeke names rounds 3, 5, 6, 7, 8 and 10 and says write.

**M10. G0-12 (payor workflow) and G0-13 (BCBA email mirror) fall back to the script writing values a workflow should set.**
- G0-12 state is "mapping not read". If `PAYOR_STATUS_PLAN` is null, `--e2e-sets` writes `CREDENTIAL_PLAN` straight into `*_insurance_labels` (spec §2).
- That is exactly the hand-set value Zeke ruled out ("real sandbox workflows instead of hand-set values").
- The workflow exists and is ON (Eighth set, batch 3: "turned on in sandbox to test"), so the fallback is a missing read, not an impossibility.
- BL6, BL6-U1, BL6-U2, U-46 and LBL-082 rest on this.
- Fix: make G0-12 a hard gate. For G0-13, see check 2.

**M11. Three 11/25 guide lines have no row anywhere in the matrix, ledger or spec.**
- Care Coordinator "a blank part is skipped, with no empty line", for both 138851 and 140495 (Zeke 11b; guide GER-BCBA). The test coordinator has all three parts filled.
- Allergies "Not sure", "unknown", "NKA" sent as typed (guide GER-CASE, 11/25).
- Physician name sent as stored, "a suffix such as ', MD' stays" (guide GER-CASE, 11/25).
- All three can run live. The first needs a G0-11 Team Member with one part blank. The other two need a U1 value, for example allergies explanation `NKA` and physician `Dr AzT 6, MD`.

## Should-fix

**S1. Appendix D does not prove entity × state × path.**
- It counts a (state, path) cell as "live" when the line's state cell names any row and its path cell names any row. A row that runs in that state on that path is not required.
- I re-ran the check with the matrix binding (set rows, CO-n, NJ-n, U-n and field rows like `C2 (NY)` = both sets of that state). Result: 42 state- and path-dependent COVERED lines have no row in at least one state × path. Examples:
  - CASE-171, CASE-172: no CO or NJ poller row.
  - TRG-195, TRG-269, TRG-289: no NY or NJ poller row.
  - LBL-010, LBL-070: no NY poller or NJ webhook row.
- Most are probably exercised by the NYP-U1 and NJW-U1 pushes, but the ledger does not cite them, so appendix D's numbers are not evidence.
- 7 lines cite another state's rows as the state proof:
  - BT-118, BT-128, LBL-048: the NY cell cites CO-20 and NJ-7.
  - CLB-063: the NJ cell cites U-48.
  - LBL-057: the CO cell cites U-21b.
  - LBL-027: the NY cell cites COW-B.
  - CLB-064: the NY cell cites "LV-40 (NYW Case)", while the binding and E6.3 d say the NY-P Case.

**S2. G0-1 is stale.** It says the AND gate is "in progress (working tree)". In fact it is committed at HEAD `fc61eb8` ("decision 76"); `src/` is clean and `syncEligibility.mjs:41-71` holds the AND rule.

**S3. In the production configuration, no run reaches the integration's own record-gate check.**
- Affected rows: U-45 (a)/(b), G-6, G-7, BT-032, and the 11/25 AND-gate lines.
- The webhook workflows filter on `sandbox_test_field` and the segments, and the poller and sweep search on the gate properties. So these rows prove only "nothing sent".
- The worker-level `record_gate` skip is tried only in the conditional E9.2 (d).
- A forced window would prove it live: drop the `sandbox_test_field` filter from one BT/RBT webhook workflow, edit a U-45a record, then restore. Forced settings count as live under decision 1.

**S4. LV-29 (BT-030) no longer forces the race.** The creates workflow ticks LV-29a and LV-29b separately, so their webhooks are not simultaneous. The row will probably record "lock not contended" and prove nothing.

**S5. Contradictions between the run sheet, the spec and the ledger.**
- LV-15 pattern: R8 in spec 3.3, R10 in run sheet §3.
- E7.3 cites "spec 5.3", which is `--e2e-workday-check`; `--at` is spec 3.5.
- Steps without a spec push ID: E4.6 (the LV-07 Case edit), E5.3a, E5.3b, E5.3c and E7.3. Their Entered edits have no named command.
- E13.3: `--e2e-status E13-HISTORYLOG` is not defined in spec 3.6, which reads per-record properties, not the History Log object.
- Ledger TRG-161 and TRG-274: the webhook cell says "E4 hand-set step (webhook)" (no such step; the webhook leg is E9.5) and the poller cell says "(E8, `intakePoller`)" (it is E6.4).
- Matrix row LV-19 says "webhook workflows off"; the binding says "webhooks stay ON".

**S6. U1 hand-sets `staffing_status` and `case_status` on all six sets.**
- Both are workflow-driven in production: Stage Detail, and "Updates on every stage change" (guide §7).
- Make the stage move the primary driver of the staffing and Active/Inactive labels, with the hand-set as the named fallback.

**S7. LV-45R is left as a second HubSpot record holding the NJ-W BT/RBT 1's CentralReach employee, with updates ticked.** The sweep keeps writing that employee from two records after the test. E15 should untick LV-45R and clear its `employee_id`.

**S8. Stop rules are missing.**
- No per-step CentralReach call ceiling (for example, stop at twice the estimate).
- No rule for app-wide forced windows (LV-08 scope removal, LV-19 archives, LV-26 `CR_BASE_URL`, LV-35). These hit every record the 5-minute poller or a retry touches in that window. Pause other pushes, and read the window's run list for records outside the step.

**S9. Exclusion and stage coverage.**
- CASE-164 requires all four Cleanup stages skipped on create and update. Create is proven on 1383894301 only (X01-4).
- BCBA "Applied through Hired, Paused, Resigned and Terminated": Paused and Hired are never exercised (OBJ-021, BCBA-003).

**S10. Totals.**
- §7 says "about 46" pushes, but its own breakdown sums to 41; my count from the rows is 39.
- E9.1 estimates 70 CentralReach calls for two 5-retry chains, but matrix S8-3c alone is about 60, so about 120 in total. The overall total stays about 2,200.

## Check 2: exceptions that could run in the sandbox

Accepted as real physical limits or recorded rulings:

| Class | Count | Reason |
|---|---|---|
| PRODUCTION-ONLY | 32 | production IDs, scopes and workflows |
| PHASE-TWO | 14 | Zeke's 11/24 two-phase ruling |
| DEFERRED NM/VA | 12 | Zeke 11/23 |
| DEFERRED item 21 and TRG-322 | | Zeke's rulings |
| OFFLINE-ONLY P1 portal-ID lines | 34 | production association type IDs |
| OFFLINE-ONLY P3 / P4 | | values HubSpot will not store; absence checks |
| BLOCKED on United Care | 9 | |

The following could run, or rest on a judgement rather than an impossibility:

| Lines | Stated reason | Why it can run |
|---|---|---|
| TRG-273 (OFFLINE-ONLY) | "Question 25 closed (accepted untested live)" | The 11/24 acceptance is older than the 11/25 rule. Forceable: a window with the webhook client secret removed (the test "missing client secret fails closed"), one edit, restore, then watch HubSpot's retry arrive. |
| BCBA-150, TRG-301, BT-154 (CentralReach 400/409 on create) | "Needs a CR rejection" | A hand-made test record with a value CentralReach refuses can provoke it. The guide itself notes "#" in a name is untested. Not impossible. |
| CLB-150 (label POST 400), CLB-123 (deleted label) | "cannot be staged safely" / "only if Zeke keeps it" | Safety judgements, not physical limits. Need Zeke's ruling. |
| BLOCKED N6 (BT-153, TRG-168, TRG-169a/b/c, TRG-170) and TRG-298 | views / item 19 not built | Buildable in the sandbox now. G0-17 lets the run proceed without them. |
| B4 email mirror (G0-13 fallback, "P1 production mirror") | mirror absent in sandbox | A sandbox mirror workflow can be built (a forced schema change counts as live). Everything for production is to be deployed from the sandbox (Zeke 11/25). |
| TRG-282 (OFFLINE-ONLY) | "never reads or writes the History Log" | LV-38 (E13.3) reads the History Log live, so the write half is live. |
| TRG-086 (PRODUCTION-ONLY) | link-property history | The same history read works on the fresh sandbox records at E13. |
| CASE-199, BCBA-195, BT-140 (Z3) | "fresh records only" | Runnable on the old R1 records (one hand tick). It conflicts with "15. No we starting with frest test records", so it needs Zeke's word. It is already asked as run-sheet question 3. |
| Z5 (schedule halves of TRG-161, TRG-202, TRG-274, CLB-039) | production 1 PM workflow applies to no stage | Not a recorded ruling yet ("for Zeke's approval"). The 05:00 leg could observe the Eastern-time half of TRG-274 if M2/M3 are fixed. |
| STF-054, STF-056, STF-072, STF-073, STF-079 (DEFERRED "optional, no requirement reads it") | | The guide's "Grad Permit associations" row says "Use the production BCBA-to-BCBA association IDs". These are PRODUCTION-ONLY, not optional. The class is wrong; the run is unaffected. |

## Check 1: sample of 70 guide lines

Traced **44**, weak **18**, missing **8**.

| # | Guide line (section) | Ledger line | Run-sheet step | Result |
|---|---|---|---|---|
| 1 | Every name holds "Azure Test" and the round (G20) | BCBA-166 | E2.1 | traced |
| 2 | `sandbox_test_field` set at create "and not after" (G20) | BT-032 | E2.1; E9.2 (c)/(d) re-tick it after | weak (contradiction) |
| 3 | Round written only when Zeke names it and says write (G20) | — | none | **missing** (M9) |
| 4 | After each round: inactivate and log (G20) | TRG-016 | E15 (X07a-8 not run) | weak |
| 5 | Two sets per state, Contacts associated (G20 11/25) | — | §3, E2.1 | traced |
| 6 | Only three staffing labels sent (G19) | CLB staffing | E6.4, E9.5, U1 | traced |
| 7 | Retired 1156742 not sent, removed (G19) | CLB-104 | E4.3 HAND-L | traced |
| 8 | No funding-source labels (G19) | CL5 | expected() "never" | traced |
| 9 | Hot/Warm/Cold Lead not sent (G19) | X05-1 | E10.1, E10.2, E11.2 | traced |
| 10 | 1 PM change consumed, schedule not rebuilt (G19) | TRG-161 | E6.4, E9.5, E7.1→E8.1 | weak (M2, M3) |
| 11 | Only the first Parent/Guardian sent (G19) | STF-078, CASE-053 | X02-5 not run | **missing** |
| 12 | NM/VA: no state label, warning (G19) | BT-120 behaviour | E6.3 CO-22, NJ-12 | traced |
| 13 | Temporary ESID on create, `waiting` (G17) | BCBA-022 | E3.1, E5.2 | traced |
| 14 | Record URL only in 138703 (GER-BCBA) | BCBA-138 | B12 checks E3/E5 | traced |
| 15 | `waiting` not retried, not dead-lettered (G17) | — | E13.1 KQL | traced |
| 16 | While waiting, updates still sent (G17) | BCBA-033 | E4.4 on temporary-ID W records | traced |
| 17 | Checklist ticked + temporary → error, update sent (G17) | BCBA-034 | E6.3, E11.2 NY-WD | traced |
| 18 | Checklist ticked + `workday_id` blank → error (G17) | BCBA-037 | E10.2 U-25 | traced |
| 19 | CR holds another value → error, no update (G17) | BT-021 | E10.1 U-30 | traced |
| 20 | Case found under a different CR ID → error (G17) | CO-9 | E14.1, "after E13 or after the cutover" | weak |
| 21 | Found by record ID → link, no create (G17) | BCBA-043 | E11.3 LV-10 (a) | traced |
| 22 | Workday-only match held by another record → error (G17) | BCBA-044 | E10.1 U-26 | traced |
| 23 | Workday-only match, no holder → `waiting` (G17) | BT-026 | E11.3 LV-10 (b) | traced |
| 24 | Unclear CR answer never creates (G17) | BCBA-048 | E5.3b | traced |
| 25 | Two CR IDs → error (G17 / BP 5.3) | BCBA-047 | E11.3 LV-11 | weak (M6) |
| 26 | Record gate on every path (G17 11/18) | BT-032 | E3.4, E9.2, E8.1 | weak (S3) |
| 27 | Creates workflow ticks only new records (G17 11/24) | TRG-084 | E3.1, E5.2, E3.4 | traced |
| 28 | Promote fires only when the integration wrote the CR ID, not on a hand-typed one (G17 11/24) | TRG-085 | BR4-P (positive half only) | weak |
| 29 | Cutover day counts (G17 11/25) | — | G0-5 → E3.1 | traced (if G0-5 done) |
| 30 | Create only when `sandbox_test_field` AND creates (G17 11/25) | U-45 | E3.4 (c) | weak (S3) |
| 31 | Update only when `sandbox_test_field` AND updates (G17 11/25) | G-6, G-7 | E9.2 | weak (S3) |
| 32 | Case Entered must contain Yes (GBR R1) | TRG-250 | E3.1, E5.2 | traced |
| 33 | Linked updates whatever Entered says (GBR R2) | BCBA-007 | E6.3, E11.2 | traced |
| 34 | Four Cleanup stages, create and update (GBR) | CASE-164 | E3.3 X01-4, E11.2 CO-12 | weak (S9) |
| 35 | Blank last name: Case not sent (GER-REQ) | — | E3.3 X02-1 | traced |
| 36 | Blank client DOB on create → error (GER-REQ) | — | E3.3 CO-30 | traced |
| 37 | Employee DOB placeholder on create only (GER-REQ) | NJ-9, NJ-19 | E5.2, E6.2 | traced |
| 38 | ContactForm by state, create only (GER-REQ) | BT-111, BT-113, BCBA-093 | E3.3, E9.7 | traced |
| 39 | Total Assigned Hours sum (GER-CASE) | CASE-110 | C20 per state, create and U1 | traced |
| 40 | State falls back to `location` (GER-CASE) | CASE-058 | E12.1 LV-39 | traced |
| 41 | Care Coordinator three lines when `ready` (GER-CASE / GER-BCBA 11/25) | CASE-070, BCBA-137 | E3.1, E3.2, E9.6 | traced |
| 42 | Blank part skipped (11/25) | — | none | **missing** (M11) |
| 43 | Several Supervising BCBAs as holders (GER-CASE) | CASE-089 | E6.3 b LV-05 | traced |
| 44 | Address rules (GER-CASE) | CASE-125 | E4.4 LV-21 | traced |
| 45 | Physician name + NPI form (GER-CASE) | CASE-152 | E4.4 LV-22 | traced |
| 46 | ", MD" kept; "NKA" as typed (GER-CASE 11/25) | — | none | **missing** (M11) |
| 47 | `referral_other` when Other (GER-CASE) | C36 | E3.1, E4.4; G0-9 open | weak |
| 48 | Active/Inactive from `case_status` (§7) | CL rows | U1 Warm↔Cold | traced (hand-set, S6) |
| 49 | State label kept across Active/Inactive (GER-CASE) | CLB-064 | LV-40: NYW (ledger) vs NY-P (sheet) | weak |
| 50 | State swap removes the old label (§7) | CLB-063 | E6.3 d LV-40 | traced |
| 51 | BCBA every stage incl. Paused/Hired (GER-BCBA) | OBJ-021 | U-28, X01-1 | weak (S9) |
| 52 | Linked BT/RBT in Yes - Generic / No- Made Inactive keeps updating (GER-BT) | BT-056, BT-057 | BR12 not run | **missing** |
| 53 | Unlinked Yes - Generic → no create (GER-BT) | BT-055 | X04-2 not run | **missing** |
| 54 | Entry and refresh both signal → one create (GER-BT sandbox) | BT-066 | E3.1 G-1 | traced |
| 55 | Active Case Count via automation (GER-BT) | BT-151 | E6.3 c NJ-8 | traced (G0-14) |
| 56 | Carelon-CO → 1132654 (GER-BCBA 11/25) | LBL-032 | COW-B, BL6-U1 | traced (G0-12) |
| 57 | Payor workflow change reaches CR (§8) | LBL-082 | E4.4 U-46 | weak (M10) |
| 58 | Unmapped labels kept (decision 14) | CLB-111 | E4.3 | traced |
| 59 | Status decoys not read (§8) | LBL-036 | E4.4 LV-23 | traced |
| 60 | Guardian change reaches the Case, phone included (GER-CONTACT) | TRG-143 | K1, GS-1, NJ-20 | traced |
| 61 | Guardian never its own CR record (GER-CONTACT) | CASE-174 | E4.4 LV-24 | traced |
| 62 | Sweep keeps error records (11/25 "13 No") | TRG-323 | E7.1, E8.1 | traced |
| 63 | Sweep retry cap (item 20) | TRG-297 | E7.2, E8.1 | traced |
| 64 | History Log not written (GER) | TRG-333 | E13.3 (read undefined in the spec) | weak |
| 65 | Writebacks never re-trigger (GER-CASE) | CASE-040 | LV-17 not in any step | **missing** |
| 66 | Staffing signal `supervising_bcba_name` triggers the webhook (GER-CASE) | TRG-184 | X07b-1b not run | **missing** |
| 67 | Unlinked, Entered not Yes → no create (GBR R1) | TRG-101 | webhook cell = dropped SU-5; X07a-9 conditional | weak |
| 68 | Typed non-digit CR ID → error (G17) | CASE-029 | E14.1 LV-15 | weak (M7) |
| 69 | First run of a hand-linked record sends everything | TRG-288 | E14.1 LV-45R | weak (M7) |
| 70 | Deliberate E2E may include flagged records (GER) | BCBA-014 | E10.3 LV-25 | traced |

No sampled row tests something the guide does not require. Two rows (2 and 28) set or tick values in ways the guide text limits; they are listed above.

## Check 6: runnability notes not covered above

- The tester runs `--at` (E7.3) overnight. The agent session has to stay alive until 07:59 UTC.
- E5.3a–c need Zeke for an Azure write and a restart inside one poll cycle each.
- Every app-setting change restarts the function app. The "restore before the 5-minute retry" in E5.3b is tight, because the first retry is at 60 s.
- E3.2, E3.3 forms and E9.7 rest on Zeke's screen reads. These are "script" proofs, which is acceptable, and they are named.

## Check 7: totals recounted

| Measure | Sheet | Recount |
|---|---|---|
| Steps | 54 | 54 (E0 2, E1 3, E2 2, E3 4, E4 6, E5 5, E6 5, E7 5, E8 2, E9 7, E10 3, E11 3, E12 1, E13 4, E14 2) |
| Pushes | about 46 | 39 from the rows; 41 from §7's own breakdown |
| New CentralReach records | 21 | 21 (E3: 9 + LV-29 + LV-32a + LV-32b; E5: 9). No hand-made record creates. LV-45R, LV-09 and LV-10 create nothing. |
| CentralReach calls | about 2,200 | 2,181 summed from the step estimates. Raise E9.1 by about 50, giving about 2,230 (1.5 % of 150,000). |

## Questions only Zeke can answer

1. **Re-ticking `sandbox_test_field`.** The guide (G20) says it is set "when the record is created and not after". May E9.2 untick and re-tick it as a forced condition?
2. **Forced failures.** Should these run live as forced windows on test records, or stay offline?
   - CentralReach rejecting a create (BCBA-150, TRG-301, BT-154).
   - A label POST 400 (CLB-150).
   - A deleted CentralReach label (CLB-123: a global catalog change).
   - HubSpot's webhook retry after an Azure 5xx (TRG-273).
3. **N6 views and item 19.** Build the six N6 views and the item 19 alert in the sandbox before the run, or accept the 7 lines as BLOCKED?
4. **BCBA email mirror.** Build the mirror workflow in the sandbox (to be deployed to production later), or accept the B4 mirror leg as an exception?
5. **Z5.** Accept that the 1 PM schedule half cannot be observed, given the production workflow applies to no stage? Also confirm what the 05:00 Daily Counter Refresh changes on a Case.
6. **Z3.** Run the MAPPING_VERSION re-send once on the old R1 records (writes to old test client 5384589), or accept it offline (run-sheet question 3)?
7. **Hand-set values.** U1 hand-sets `case_status` and `staffing_status`, which production workflows maintain. Is a hand-set acceptable wherever a stage move cannot produce the value?
8. **LV-45R.** It leaves a second HubSpot record pointing at the NJ-W BT/RBT employee. Acceptable, given the clean-up in S7?
