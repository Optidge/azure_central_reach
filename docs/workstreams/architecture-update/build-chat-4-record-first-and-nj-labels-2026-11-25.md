# Build chat 4: record-first employees and NJ credential labels (2026-11-25)

Builder report. Branch `architecture-update`, main checkout, nothing committed, nothing deployed. No HubSpot write, no
Azure call, no CentralReach call. Sandbox 52311591 was read with GETs only (property definitions, the dry runs).

## Summary

| Change | What | Status |
|---|---|---|
| A | `nj_insurance_labels`: `Aetna` and `Aetna-NJ` map to AETNA, `Cigna` and `Cigna-NJ` map to CIGNA | Done and unit-tested. **Not deployed tonight.** |
| B | Test scripts create the BCBA / BT/RBT record first, with its email; no employee Contact is created or associated | Done. Offline tests pass and the dry run is clean. |

Main finding (settled by sandbox GET): on both employee objects only `email` can be written. Every other field the
script used to write on the employee Contacts maps to a record property that is a **read-only property sync from the
associated Contact** (`calculated: true`, `readOnlyValue: true`). So those values cannot move to the record. The
create leaves them out, the CentralReach rows that depend on them are SKIP ("compare by hand"), and the pushes
that changed them are HELD.

## Change A: NJ credential labels (integration code)

| File | Lines | What and why |
|---|---|---|
| `src/mappings/employees/buildEmployeePayload.mjs` | 145-146 (comment), 162, 164 | Added `"Aetna-NJ": AETNA` and `"Cigna-NJ": CIGNA` next to `Aetna` / `Cigna`. Comment: Zeke 2026-11-25, both spellings are mapped until he confirms the production stored values; this may need to change. |
| `src/tests/smoke/stage5EmployeeMappings.test.mjs` | 253-255, 281-287 | Two new option-table rows (`Aetna-NJ`, `Cigna-NJ`), plus one test: all four NJ options ticked together give AETNA and CIGNA once each, with no warning. |

- **Not deployed tonight.** The deployed function still maps only `Aetna` / `Cigna`.
- **This mapping may need to change** once Zeke confirms production's stored values. If production stores only
  `Aetna-NJ` / `Cigna-NJ`, the bare `Aetna` / `Cigna` keys can be removed.
- Supporting fact from tonight's sandbox GET: the sandbox `nj_insurance_labels` options are now
  `MCD-NJ | Horizon-NJ | Aetna-NJ | Cigna-NJ`. So the `-NJ` spelling is a stored value in the sandbox. Production was
  not read.
- Test run (`npm test` = `node --test`): **1578 tests, 1578 pass, 0 fail.** That covers the whole repo, including
  the sandbox offline tests below. Change A adds 3 tests.

## Change B: record-first employees (test scripts)

### Fields moved (sandbox GET of `/crm/v3/properties/2-72890322` and `/crm/v3/properties/2-72890325`, 2026-11-25)

BCBA Contact (9 properties):

| Contact property | Record property | Exists on record | Writable | Result |
|---|---|---|---|---|
| firstname | first_name | yes | yes | already on the record (same value): no change |
| lastname | last_name | yes | yes | already on the record (same value): no change |
| email | email | yes | yes | **moved**: written on the BCBA at create |
| address | address | yes | no (property sync) | **cannot move** |
| apartment | apartment__home | yes | no (property sync) | **cannot move** |
| city | city_home | yes | no (property sync) | **cannot move** |
| state_dropdown | state_home | yes (same options) | no (property sync) | **cannot move** |
| zip | postal_code_home | yes | no (property sync) | **cannot move** |
| phone | employee_phone | yes | no (property sync) | **cannot move** |

BT/RBT Contact (11 properties):

| Contact property | Record property | Exists on record | Writable | Result |
|---|---|---|---|---|
| firstname | first_name | yes | yes | already on the record: no change |
| lastname | last_name | yes | yes | already on the record: no change |
| email | email | yes | yes | **moved**: written on the BT/RBT at create |
| address | street_home | yes | no (property sync) | **cannot move** |
| city | location_city | yes | no (property sync) | **cannot move** |
| state_dropdown | state_home | yes | no (property sync) | **cannot move** |
| zip | postal_code_home | yes | no (property sync) | **cannot move** |
| phone | employee_phone | yes | no (property sync) | **cannot move** |
| date_of_birth | date_of_birth | yes | no (property sync) | **cannot move** (also removes the NJ-W C-full fill "4/6/1994") |
| gender_employee (male / female) | gender (male / female) | yes | no (property sync) | **cannot move** |
| gender (text) | none | **no** (`gender_employee` does not exist on the BT/RBT) | n/a | left out |

### Files and line ranges

`scripts/sandbox/e2e-plan.mjs` (untracked file, so the ranges are in the current file):

| Lines | What and why |
|---|---|
| 4-6 | Header updated with the ruling: Guardian Contact first, employee record first. |
| 72-82 | `GATE.payorStatusPlan.NJW.create` = `nj_medicaid__status` + `nj_horizon__status` "Credentialed"; `NJB.create` = `nj_medicaid__status` "Credentialed"; `u1: null`. NYW / COW unchanged. Both properties confirmed on the BCBA by GET. |
| 160-167 | Fresh re-run: NYW round 10 -> 13 and COW 8 -> 11, in the same state slots. NJW 6 and NJB 3 are unchanged (never created). |
| 208-220 | `CONTACT_FED.bcba` / `.bt`: `email` removed (the script writes it now). The other fields stay listed, so the write door still refuses them. |
| 317-319 | `C_FULL_FILLS.bt1Contact` (NJ-W BT/RBT 1 date of birth) removed: read-only on the record. |
| 323-333 | NJ credential plans: Cigna removed from NJW create; Aetna removed from NJW u1 and NJB. |
| 341-345 | `WORKFLOW_OWNED.bcba`: `email` removed. |
| 356-532 | `buildValues`: `bcba.email` and `bt.email` are now on the records. The employee Contacts are built only for the legacy rounds (`employeeContacts`, set by `legacyValues` at 543-546). |
| 662-711 | Required fields B-8 / T-7: the email is checked on the record (`createRequirementProblems` no longer takes `contactEmail`). The Entered read names "the email written at create". |
| 730-830 | `HANDMADE`: every `contact: {...}` removed. X04-3a and NJ-5 now blank the email through `extra: { email: "" }`. The U2-3 notes and the hard-coded R10 names now use `NYW_ROUND`. `handmadeProps` gives each hand-made employee its own email. `handmadeContactProps` and `hmContactKey` were removed. |
| 756-774 | `MALFORMED_EMAIL_HOLD` reworded (the email is now script-written, but it is still held). New `recordFirstHold()` text. |
| 874-1010 | `U1`: the employee email U1 is written on the record (`bcba.email`, `bt.email`); the employee Contact U1 objects were removed. In `u1Edits`, the three `*Contact` edits are gone, and `$payorU1` is dropped when the U1 credential list equals the create list (NJW). |
| 1196-1470 | Push edits: the U-14b / restore U-14c values and one note use `NYW_ROUND`. The held legs listed below were removed from their pushes. U2-3 / U2-3b were converted to record writes. |
| 1471-1489 | New push `HELD-RECORD-FIRST` (last in `RUN_ORDER`), with `heldLeg()`. |
| 1513-1520 | `objectOfRecord` / `objectOfEdit`: the employee Contact records were removed. |
| 1614-1616 | Check `E4-U1W`: the `workflowSource("email", "mirror")` check was dropped (the script writes the email now). |
| 1681-1720 | `stateAt`: the records hold their own email; the "mirrored" Contact-to-record email logic was removed. |
| 1759-1764 | `CREDENTIAL_LABELS.nj_insurance_labels`: added `Aetna-NJ` / `Cigna-NJ` (matches Change A and the sandbox options). |
| 1921-2000 | Expectation rows: B4 reads `bcba.email` only. With no plan Contact, B7, T2 dateOfBirth, T3 and T4 are SKIP "compare by hand". The legacy rounds keep their Contact rows. |

`scripts/sandbox/create-test-records.mjs`:

| Lines | What and why |
|---|---|
| 19-21, 28 | Header and mode help updated. |
| 435-476 | `SET_CREATE_ORDER` = guardianContact, bcba, bcba2, bt1, bt2, deal. `setPlan` has no employee Contacts. `EMPLOYEE_CONTACT` and `EMPLOYEE_CONTACT_LABEL` were removed. |
| 488, 520-528 | Plan line. Fresh-record guard: the planned employee emails are searched on the BCBA / BT/RBT `email` **and** on Contacts (a stale Contact with that email would clash with the workflow-made one). The Guardian search is unchanged. |
| 600-624 | `createSet`: no employee Contact create and no association. The Guardian -> Case association is kept. |
| 625-690 | New `workflowContactCheck()`. In `readBackSet`, B4 / T2 now check: (1) the record `email` equals the planned value; (2) a Contact associated to the record holds the same email. If (2) is missing, the run prints a NOTE plus a FAIL saying "the Contact-creating workflow did not act". That FAIL does not block E3-ENTER-W and is not added to the STOP list. The email-history source check was removed (the script is now the source). C10 / Guardian / BL6 are unchanged. |
| 706-770 | Hand-made: no Contact plan, create or association. LV-45R copies `email` from the NJ-W BT/RBT 2 record (no Contact read). |
| 921-926 | `FED_BY_CONTACT`: the Guardian only. |
| 1235-1239 | LV-38 reads the NYW round file by round number (it was a hard-coded `round-10.json`). |
| 1378-1379 | G0-16 preflight is a NOTE (NJ Aetna / Cigna are not tested in the sandbox, per Zeke's ruling). It used to FAIL because the options are now `Aetna-NJ` / `Cigna-NJ`. |

`scripts/sandbox/check-cr-record.mjs` lines 535-539: the "kept" primary email of U2-3 / U2-3b is now
`P.handmadeProps(key).email` (it was the removed `handmadeContactProps`).

`scripts/sandbox/e2e-plan.test.mjs`: the existing tests were updated to the new design (set records, PLANNED,
rounds 13 / 11, required fields, B4 / T2 / B7 / T3 / T4, U1 values, MIRRORS, the M5 / U2-3 source test, the held
lists). Three new tests were added at lines 946-1020: (1) record first plus the held push; (2) the NJ ruling plus the
payor statuses; (3) the fresh rounds, with old round files never a target.

### Pushes changed

| Push | Row | Before | Now |
|---|---|---|---|
| E4-U1W | `<set>-U1`, `<set>-T2-U1` | email U1 on bcbaContact / bt1Contact / bt2Contact | email U1 written on the BCBA / BT/RBT 1 / BT/RBT 2 record edit |
| E4-U1W | NJW BCBA | `$payorU1` | dropped: the NJW U1 credential list equals create (no-op after Aetna was removed) |
| E13-BLANK-SRC part 3 | U2-3, U2-3b | Contact email blanked; the mirror copies the blank | `hm("U2-3-B" / "U2-3b-T", { email: "" })` on the record. The part-4 email preconditions were removed (the script is the source now). LV-31 is unchanged. |
| E13-BLANK-SRC part 5 | restore U2-3, U2-3b | Contact email restored | record email restored (`$before`) |
| E11-FORCED-LV18-MAL | BCBA-102, BT-078 + restores | `workflowValue { email }` | `workflowValue` removed (email is no longer workflow-owned). **Still held** (MALFORMED_EMAIL_HOLD reworded). |

### Pushes held (new push `HELD-RECORD-FIRST`; any hold refuses `--write` of that push only)

Each leg has a no-props edit with the `recordFirstHold` text. UNBLOCKED BY one of: (1) the script edits the
workflow-made Contact found by association; (2) Zeke makes the change on screen at the step; (3) the row becomes an
approved exception.

| From push | Row | Leg |
|---|---|---|
| E4-U1W | NYW-U1, COW-U1, NJW-U1 (BCBA) | U1 address, apartment, city, state, ZIP, phone |
| E4-U1W | NYW-U1 + U2-5, COW-U1 + U-33, NJW-U1 + U-33 (BT/RBT 1) | U1 address, city, state, ZIP, phone, gender, gender_employee, date of birth (NYW: blanked, U2-5) |
| E4-U1W | NYW / COW / NJW-T2-U1 (BT/RBT 2) | the same fields |
| E7-RULES-c | NJ-19, NJ-9 | NJ-B BCBA / BT/RBT 1 city + " E7c" |
| E11-ERR-A + E11-RESTORE-A | U-39 | NJ-W BT/RBT 1 phone "12345" and its restore |
| E11-FORCED-LV18 + E12-RESTORE | BT-084 | NJ-W BT/RBT 1 date of birth "01/05/90" and its restore |
| E11-FORCED-LV18 + E12-RESTORE | BT-088 | CO-W BT/RBT 2 unmappable gender (`GATE.g018.contactGender`, now unused) and its restore |
| E13-BLANK-b | U2-7b | NY-W BCBA apartment blanked |

Because these legs left their original pushes, those pushes are no longer held by them: E7-RULES-c, E11-ERR-A,
E11-RESTORE-A, E12-RESTORE and E13-BLANK-b have no holds with the GATE filled.

### NJ sets (instruction 4)

- NJW create: `nj_insurance_labels` = MCD-NJ, Horizon-NJ. GATE create = `nj_medicaid__status` and
  `nj_horizon__status` "Credentialed".
- NJW u1: MCD-NJ, Horizon-NJ, the same as create. This makes it a **no-op**, so the U1 payor step for NJW was
  dropped. GATE u1 stays null.
- NJB create: MCD-NJ. GATE = `nj_medicaid__status` "Credentialed". NJB has no u1.
- `nj_aetna__status` and `nj_cigna__status` do not exist on the sandbox BCBA (GET 2026-11-25), which matches the ruling.

### Fresh records (instruction 5)

- New rounds, in the same state slots, so the state-bound values do not change: **NYW = round 13**
  ("CR Azure Test R13", "... Round Thirteen", emails `..._13@optidge.com`) and **COW = round 11** ("R11",
  "Round Eleven"). NJW stays round 6 and NJB round 3: neither was created tonight, and the census showed no R6 / R3
  records.
- `round-10.json` and `round-8.json`, `e2e-record-links.md`, `e2e-pushes.json` and `e2e-run.json` are untouched
  (modified times unchanged). The old files are never read as targets: `resolveTarget` and `allowedPushIds` read
  `round-13.json` / `round-11.json`. The push log is keyed by push, part and time, so the new `E2-SETS` entries are
  appended. The fresh-record guards found no hits for any of the four sets (dry run of all four: exit 0).
- The census (4) now looks for R13, R11, R6, R3, so the old R10 / R8 records are not listed there. They are still
  in HubSpot for clean-up, with Entered blank and no gate box.
- Same-day rule: `e2e-run.json` started 2026-11-25 22:13 UTC. The new sets pass only if they are created on
  2026-11-25 New York time. After midnight in New York, the earlier run's files must be moved aside, or a
  continuation ruling recorded.

## Test results

- `node --check`: e2e-plan.mjs, create-test-records.mjs, check-cr-record.mjs, e2e-plan.test.mjs,
  test-cr-label-read-lag.mjs: all OK.
- `node --test scripts/sandbox/e2e-plan.test.mjs`: **48 tests, 48 pass, 0 fail** (45 updated or existing, plus 3 new).
- `npm test`: **1578 / 1578 pass**.
- Also checked: the dry run of all four sets (`--e2e-sets`, no `--write`) passes the pre-flight and the fresh-record
  guards (159 GETs and searches, 0 writes). `--e2e-handmade --offline` has no guard FAIL.

## Dry run output

`NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --only NYW` (no `--write`). Four
identical "failed to copy trust settings of system certificate" proxy lines are left out.

```
(node:6748) [UNDICI-EHPA] Warning: EnvHttpProxyAgent is experimental, expect them to change at any time.
(Use `node --trace-warnings ...` to show where the warning was created)
E2E sets NYW (spec 3.2). Guardian Contact first, then the records; employees record first with their email, no employee Contact (a workflow makes it); Entered blank, no gate box, sandbox_test_field true, no Workday ID.
Expected after E3: every employee create ends waiting WAITING_FOR_WORKDAY_ID (External System ID = the HubSpot record ID).

NYW: round 13, New York, created by webhook, pattern A; records in order: guardianContact, bcba, bcba2, bt1, bt2, deal.
  Case CR Azure Test R13; BCBA Zeke Swanson Bcba Azure Test Round Thirteen; BT/RBT 1 Jane Swanson Azure Test Round Thirteen (BT); BT/RBT 2 Jill Swanson Azure Test Round Thirteen (RBT, pushed).
  Required fields (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md section 2): all present.

Decoys off: no decoy PATCH is written (opt in with --decoys).
Sandbox 52311591 confirmed. Mode: dry run / read-only.
PASS G0-5 creates workflow 1936103707 (deal): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936137336 (bcba): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
PASS G0-5 creates workflow 1936103012 (bt): isEnabled true; accepts records created on or after 2026-11-25; today 2026-11-25 (America/New_York)
NYW/guardianContact: 6 to set
NYW/bcba: 22 to set
NYW/bcba2: 4 to set
NYW/bt1: 13 to set
NYW/bt2: 13 to set
NYW/deal: 58 to set; read-only, not sent: total_hours_btrbt_12
PASS pre-flight: every planned write of NYW passes the write door (creates; no decoys).

Dry run: nothing was written. Re-run with --write.

SUMMARY e2e-sets plan: PASS 4, FAIL 0, SKIP 0; records []; HubSpot calls 117; CentralReach calls 0; exit 0
```

## Commands for the next round (repo root)

```
# NY-W smoke first (creates round 13; writes round-13.json):
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --only NYW --write
# then the other three (round 11, 6, 3):
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --only COW,NJW,NJB --write
# or all four at once:
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-sets --write
# re-read the emails and the workflow-made Contacts later if the workflow is slower than 60 s:
NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs --e2e-readback --only NYW
```

| Set | Round file | Case name | BCBA name | BT/RBT 1 / 2 names |
|---|---|---|---|---|
| NYW | round-13.json | CR Azure Test R13 | Zeke Swanson Bcba Azure Test Round Thirteen | Jane / Jill Swanson Azure Test Round Thirteen |
| COW | round-11.json | CR Azure Test R11 | Zeke Swanson Bcba Azure Test Round Eleven | Jane / Jill Swanson Azure Test Round Eleven |
| NJW | round-6.json | CR Azure Test R6 | Zeke Swanson Bcba Azure Test Round Six | Jane / Jill Swanson Azure Test Round Six |
| NJB | round-3.json | CR Azure Test R3 | Zeke Swanson Bcba Azure Test Round Three | Jane / Jill Swanson Azure Test Round Three |

## Risks, assumptions and open points

1. **The CentralReach address, phone, date of birth and gender are now unplanned** (assumption). The workflow-made
   Contact is filled from the record, which has no address or phone to give, so these fields will probably be blank.
   CentralReach would then get a blank address and phone. The BT/RBT date of birth would probably go out as the
   create default 2000-01-01. The rows are SKIP "compare by hand", not asserted. This needs Zeke's view, because
   rows B7, T3, T4 and the BT/RBT date of birth then prove nothing.
2. **Workflow loop** (not verified): the U1 and U2-3 edits change the record email directly. If a sandbox workflow
   copies the Contact email back to the record (the old G0-13 mirror), or the record email to the Contact, the
   values could flip. Check after the first U1.
3. **The held legs are 15 edits across 8 matrix rows** (above). The rows lose coverage until Zeke rules.
4. **The NJ mapping in `src`** maps both spellings until Zeke confirms the production stored values. It is not
   deployed.
5. `GATE.g018.contactGender` is now unused (BT-088 is held). It is left in place.
6. The run sheet, the spec and the guide still name rounds 10 / 8 and Contact first. They were not updated (out of
   scope).
