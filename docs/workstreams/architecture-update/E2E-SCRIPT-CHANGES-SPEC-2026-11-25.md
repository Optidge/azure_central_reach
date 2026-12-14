# E2E script changes: exact spec for a builder (2026-11-25, Revision 3)

> **Revision 3 (2026-11-25, late): the builder's seven stops settled.** Source: `build-chat-3-e2e-scripts-stops-2026-11-25.md`. Every answer is in section 10, which wins over sections 1 to 9 where they differ.
> - **Stop 1:** the SSN-shape refusal is scoped to properties that can reach CentralReach; `hubspot_owner_id` is exempt by property name.
> - **Stop 2:** a U1 rule per field type, with a worked value per state.
> - **Stops 3 to 6:** closed field lists and values for every push.
> - **Stop 7:** contradicting expectations removed by splitting pushes and pinning the record state between steps.
> - **Sets:** the P sets are removed; the builder replaces `SETS` with section 2's four sets.
> - **Builder's assumptions:** each confirmed or corrected (section 10.8).
>
> Moot stops and replacements: stop 5's "P sets flip type and billing hold" is moot (no P sets); its rows now run on the W sets after U1 (10.5). Stop 7's NJ-P U2-6 conflict is moot (NJ-B gets no U1 push; 10.7). Stop 6's E7 / E9 to E14 push names map to Revision 2 names (10.6).


For `E2E-RUN-SHEET-2026-11-25.md` (Revision 2). Written offline by the test-plan worker. **No script was edited.** Another agent is editing code in this checkout.

What the builder changes:
- `scripts/sandbox/create-test-records.mjs`
- `scripts/sandbox/check-cr-record.mjs`
- `scripts/sandbox/test-cr-label-read-lag.mjs` (one option)

What the builder adds: one data module, one wrapper, one KQL file and three small helpers.

The builder runs only offline checks: `node --check`, and plan modes with a stub `fetch`. No HubSpot write, no CentralReach call and no Azure call while building. Nothing under `src/` changes.

**Revision 2 changes to this spec:**
- **Sets.** Four sets (NYW, COW, NJW, NJB). Each W set also creates its BT/RBT 2 as an RBT.
- **`sandbox_test_field`.** It is never re-ticked by any mode (Zeke "1 NO"). Only one forced untick exists (LV-32a), and it is never undone.
- **Record links.** Every mode that creates a record prints its HubSpot link and appends it to one links file (Zeke: "return the links to each so I can click and review them").
- **No direct value fallbacks.** The fallbacks that wrote the credential labels or the BCBA email directly are removed; G0-12 and G0-13 are hard gates.
- **Hand-made list.** It is rebuilt for fresh-only negatives.
- **New push and check IDs.** The `--e2e-preflight` checks are added for G0-7b and the Daily Counter Refresh 1925725367.
- **New option.** `test-cr-label-read-lag.mjs --cr-id` is new.
- **E14-HISTORYLOG** is defined.
- **Independent check.** S5 contradictions fixed.

## 1. Rules every change keeps

1. **Sandbox only.** Every HubSpot call stays behind the existing check: portal 52311591 and `accountType === "SANDBOX"`. HubSpot production 50317927 is never called by these scripts.
2. **CentralReach is read-only.** `check-cr-record.mjs` keeps `guardedFetch`: GET only, and POST only to the token URL. No new CentralReach write anywhere. `test-cr-label-read-lag.mjs` keeps its declared label POSTs, now aimed at a fresh test employee.
3. **Nothing private in output or files.**
   - Never print a secret, a settings value, an SSN or a real name.
   - Print only property names, record IDs, row IDs, PASS / FAIL / SKIP, call counts, record links, and the expected and actual values of test-record fields, after the existing "Azure Test" check.
   - The coordinator email is printed only as a hash.
   - SSN: the shape line only.
   - Refuse to write any property whose name holds `ssn` or `social`, and any value matching `^\d{3}-?\d{2}-?\d{4}$`. Fail closed, before any call.
4. **No script sets a gate box or re-ticks the record gate.**
   - `centralreach_creates_only` and `centralreach_updates_only` are never written by any mode. A guard in `hs()` refuses a PATCH or POST whose `properties` hold either name. Hand ticks are Zeke's, on the HubSpot screen.
   - `sandbox_test_field` is written only at create (true), and is set to false exactly once: by the push edit flagged `forcedRecordGateUntick: true` (E6-U45U on LV-32a).
   - The guard refuses `sandbox_test_field` = true on any existing record.
5. **Test records only.** `--e2e-push` writes only to record IDs found in `sandbox-rounds/round-{3,6,8,10}.json` or `sandbox-rounds/handmade-e2e.json`. Anything else is refused before any write. No pre-existing record is read for writing.
6. **Batched, self-explaining output.** Every mode ends with `SUMMARY <mode> <id>: PASS n, FAIL n, SKIP n; records [...]; HubSpot calls n; CentralReach calls n; exit <code>`. Each PASS / FAIL line names its matrix row ID. Exit 1 on any FAIL.
7. **Record links (Zeke's standing approval).**
   - Every record a mode creates prints `LINK <set>/<record> https://app.hubspot.com/contacts/52311591/record/<objectTypeId>/<id>`. Object types: Case `0-3`, Contact `0-1`, BCBA `2-72890322`, BT/RBT `2-72890325`.
   - Every link is also appended to `sandbox-rounds/e2e-record-links.md` (a table: time UTC, set, record, link), which the orchestrator gives Zeke.
   - Record IDs and links only; no values.
8. **One source of truth for values.** Create values, U1 values, blank-round values and expectations come from one data module (section 2), imported by both scripts.

## 2. New data module `scripts/sandbox/e2e-plan.mjs` (data and pure functions only, no I/O)

- `SETS`:

  | id | round | state | createdBy | pattern | BT/RBT 1 type | BT/RBT 2 | workday |
  |---|---|---|---|---|---|---|---|
  | NYW | 10 | New York | webhook | A | BT | pushed, RBT | bt1 6029417; bcbaLater 7741953 |
  | COW | 8 | Colorado | webhook | B | BT (Colorado only) | pushed, RBT | bcba 3916582; bt1Later 5729364 |
  | NJW | 6 | New Jersey | webhook | C-full | BT (New Jersey only) | pushed, RBT | — |
  | NJB | 3 | New Jersey | poller (Case, BCBA) / webhook (BT/RBT 1) | C | BT (New Jersey only) | not pushed | bt1 8146275 |

  State follows the round (`(round - 1) % 3`), as today.
- `PATTERN(setId)`: A → 0, B → 1, C and C-full → 2. It replaces `slot` in every value `pick`. State-bound picks keep `slot`: `location`, `assign_states`, `n1_what_type_of_insurance`, `service__stateregion_2`, the area code, city, ZIP prefix and state labels.
- `C_FULL_FILLS` (NJW). These values replace the blanks of the C pattern; everything else stays as C.
  - Guardian Contact: `email` `zeke+swanson_azure_test_6@optidge.com`, `phone` `(973) 555-0601`, `location` / `state_dropdown` `New Jersey`.
  - Case:
    - `stateregion` `NJ`, `postal_code` `07101`;
    - `phi_gender` `male`, `allergies` `Confirmed`;
    - `insurance_2` `Cigna`, `insurance_2__other__summary` `AzT 6 other carrier 2`, `insurance_id_2` `AZT-6-INS2`;
    - `initial_auth_tracks` `Prior Authorization Required`, `bt_rbt_2_work_schedule` `6`;
    - Guardian `how_did_you_hear_about_us_` `Other` with `other___hear_about_us_` `AzT 6 referral other`.
  - BCBA: `date_of_birth` `3/5/1992`, `cr_billing_hold_label` `No`.
  - BT/RBT 1 Contact: `date_of_birth` `4/6/1994`.
- `BT2_PUSHED(setId)`: true for W sets. The W sets' BT/RBT 2 gets `bt_rbt_type` RBT and the set's state in `location`. Its name stays `Jill Swanson Azure Test RN`, and it stays Primary BT 2 of the Case. Its `entered_in_centralreach` is set by E3-ENTER-W.
- `CREDENTIAL_PLAN(setId)`: the option lists the BCBA must end with. NYW gets the NY pattern; COW the old round 2 list; NJW the old round 6 list; NJB the old round 3 list.
- `PAYOR_STATUS_PLAN(setId)`: filled by the tester at G0-12, from the read of the payor-status workflow. It gives the status property and value that make the workflow add each option. **If `null`, `--e2e-sets` stops** ("G0-12 not done"). No direct label write.
- `STAGES`: stage IDs read at G0-15: First Three Days, Service Ready w/Start Date, the four Cleanup stages, BCBA Paused and Hired. A push that needs a null ID refuses.
- `U1(setId)`, `U2(setId)`: see section 4.
- `PUSHES`: every push ID in the run sheet, each an ordered list of edits `{ set | handmade, record, props?, associate?, unassociate?, waitSeconds?, spacingSeconds?, batch?, forcedRecordGateUntick?, row }`. The push IDs:
  - E3: `E3-ENTER-W`, `E3-ENTER-HM`, `E3-CR400`, `E3-LV30`;
  - E4: `E4-META`, `E4-U1W`, `E4-WD`, `E4-LV07`;
  - E5: `E5-BACKUP` (items a to h), `E5-UNTICK`;
  - E6: `E6-G4`, `E6-G3`, `E6-ENY`, `E6-G5`, `E6-X042`, `E6-U45`, `E6-U45U`, `E6-G7`, `E6-LV28`, `E6-LV26`;
  - E7: `E7-RULES` (sub-pushes a to d), `E7-STAGE`, `E7-RELABEL`, `E7-RACE`, `E7-B11`;
  - E8 and E9: `E8-SETUP`, `E8-AT`, `E9-RESTORE`;
  - E10 and E11: `E10-FAIL`, `E11-ERR-A`, `E11-ERR-B`, `E11-FORCED-LV08`, `E11-FORCED-LV16`, `E11-FORCED-LV18`, `E11-FORCED-LV19`, `E11-FORCED-LV25`, `E11-FORCED-LV35`;
  - E12 to E15: `E12-RESTORE`, `E12-LINKED`, `E12-UNLINK`, `E13-BLANK`, `E15-P2`.

  Each push lists exactly the edits of its run-sheet step, with one failure cause per record.
- `CHECKS`: every check ID in the run sheet, each `{ records, step, unmapped?, hubspot: [expectations], kql: { since, expect } }`.
- `expected(setId, record, step)`: the CentralReach expectations, built from the same values as the writes.

## 3. `create-test-records.mjs`

### 3.1 Remove every gate-box write

- Delete `CREATES_BOX` (lines 222-226) and its uses:
  - `bcba.centralreach_creates_only` (line 260);
  - `deal.centralreach_creates_only` (line 427);
  - the `bt1` plan spread (line 674);
  - the hand-made `centralreach_creates_only: "true"` (lines 896, 901);
  - the X02-3 gate values (line 913).
- Add the guards of rule 4.
- **Remove `--refresh`.** The legacy `--round N --write` path refuses rounds 1 to 10 (independent check M8). `E2E-READINESS-STEPS-2026-11-25.md` step 9 is marked superseded.

### 3.2 `--e2e-sets [--write]`

1. **Collision check before any write.** Search for an existing Case, BCBA, BT/RBT or Contact with any name or email of rounds 3, 6, 8 and 10. **Any hit stops the run** (fresh records only).
2. **Names.** As today: `CR Azure Test RN`, `Swanson Azure Test RN`, the Capitalized display names, the plus-alias emails, `Apt NA / NB / NC`, the phone forms rotating by pattern.
3. **Values.** `pick` by `PATTERN`. NJW overlays `C_FULL_FILLS`. `R3_BLANK` = pattern C (NJB only). `bt_rbt_type` follows `SETS`. Each W set's BT/RBT 2 is RBT with the set's state. `workday_id` is written only at create, from `SETS`. The R2-pattern extras (Previous IA 235, Potential BT 2 218) go on COW only.
4. **Workflow-set values are never written:**
   - BCBA `email` (G0-13 mirror; the read-back must equal the Contact email after 60 s, else FAIL B4);
   - the `*_insurance_labels` (the payor statuses are written; the read-back must equal `CREDENTIAL_PLAN`, else FAIL BL6 workflow);
   - `staffing_status`, `case_status` (Stage Detail; `case_status` only if G0-15 found no workflow for it);
   - `active_cases_count`, the coordinator properties.
5. **Read-back.** As today, plus a property-history source check for each workflow-set value.
6. **Output.** `round-N.json` per set (with `set`, `createdBy`, `pattern`, actual `credentialOptions`), the links of rule 7, and the summary.

### 3.3 `--e2e-handmade [--only <key>] [--write]`

All fresh. Entered blank, no gate box, `sandbox_test_field` true unless stated. IDs go to `handmade-e2e.json`; links per rule 7. Name: `<set record name> HM <key>`, with display names `... Round <Word> Hand Made <letter>`.

| Key | Object | Round | Difference |
|---|---|---|---|
| CO-30, X02-1 | Case | 8 | `phi_date_of_birth` blank; `phi_last_name` blank |
| X01-4, X01-4b, X01-4c, X01-4d | Case | 8 | one Cleanup stage each (IDs from `STAGES`) |
| X04-3a, X04-3b | BT/RBT | 8 | `email` blank; `last_name` blank |
| NJ-5, X03-1a, X03-1b | BCBA | 3 | `email` blank; `first_name` blank; `last_name` blank |
| CR-400-B, CR-400-T (and -B2, -T2 only if needed) | BCBA, BT/RBT | 10 | candidate 1: last name `Swanson BCBA Azure Test R10 HM #400` (CentralReach is expected to refuse `#`; HubSpot accepts it in `last_name`, which the plan checks); candidate 2: a first name of 101 characters (`Azure Test ` repeated); never an SSN-like value |
| HM-LV30 | BT/RBT | 8 | none |
| HM-LV28 | BCBA | 10 | none |
| G-4 | BT/RBT | 10 | none (both boxes stay blank) |
| G-3, G-8, X02-3 | BT/RBT, BCBA, Case | 10 | none (Zeke ticks the updates box at E6.2) |
| G-5 | Case, with its own Guardian Contact `Don Azure Test R10 HM G5` | 10 | none |
| X04-2 | BT/RBT | 10 | none |
| U-45a-C, U-45a-B, U-45a-T | Case, BCBA, BT/RBT | 10 | **`sandbox_test_field` not set** |
| LV-29a, LV-29b | BT/RBT | 3 | both `workday_id` 5163947 |
| LV-32a | BT | 6 | `location` New Jersey;New York |
| LV-32b | BT | 10 | `location` blank |
| U-26 | BCBA | 10 | `workday_id` 3916582 |
| U-32 | BT/RBT | 10 | `workday_id` 6029417 |
| U-44 | BT/RBT | 10 | none (`employee_id` typed at E15.1 by the push) |
| LV-15 | Case | 8 | none (`client_id_number` typed at E15.1) |
| LV-45R | BT/RBT | 6 | values copied from the NJ-W BT/RBT 2 by a HubSpot read; created with `--only LV-45R` after E3; `employee_id` typed at E15.1 |

### 3.4 `--e2e-preflight [--cutover-date YYYY-MM-DD] [--workflows-only]` (read-only)

Prints one PASS / FAIL / NOTE line per G0 item:
- **Creates, promote and coordinator workflows (G0-5, G0-6, G0-10).** Read 1936103707, 1936137336, 1936103012, 1935391552, 1935383679, 1935391616, 1933886108 and 1932723082. Print `isEnabled`, the creates workflows' date filter (it must include the given day: Z6 read), and the promote segments with their filters (BCBA 1496; the Case and BT/RBT segments are found and printed).
- **Workflows found by name (G0-7, G0-7b, G0-12 to G0-15):**
  - the webhook workflows: is `sandbox_test_field` in the enrolment filter; do **the entry workflows' trigger lists include `centralreach_creates_only`** (G0-7b; FAIL if not, naming the run sheet's section 2 finding); `sandbox_test_field` and the gate boxes must be in no refresh trigger list;
  - the payor-status workflow, with the status properties it reads;
  - the BCBA email mirror (FAIL if absent);
  - "BT - Active Cases Sync", with its enrolment;
  - "Case - Board View - Stage Detail";
  - **1925725367** "Daily Counter Refresh", with the properties its actions set (does it write `staffing_status`?).
- **Stages (G0-15):** the `STAGES` IDs.
- **Properties:** `referral_other` type and sync; `nj_insurance_labels` options; the P-22 types.
- **Owners (G0-11):** 28317035 has a Team Member record; 167266469 has none.
- **Census:** sections 1 to 3 as today, plus (4) any record named for rounds 3, 6, 8, 10 (STOP before E2) and (5) the U-45a records apart.

### 3.5 `--e2e-push <PUSH> [--write] [--at HH:MM:SSZ]`

- Plan mode prints every edit, its row and the guards passed.
- `--write` applies the edits in order, honouring the waits.
  - It logs each edit's UTC time, property names and record IDs to `sandbox-rounds/e2e-pushes.json`.
  - Edits flagged `batch` (LV-29a / b) go in one `batch/update` call.
  - `--at` is used only by `E8-AT`.
- Guards: rules 3 to 5, and one failure cause per record per push.
- Records created by a push get links (rule 7).

### 3.6 `--e2e-status <CHECK>` (read-only)

Per record of the check, it reads:
- Entered, `sandbox_test_field`, both boxes, CR ID, link, `last_sync_status`, the `last_sync_error` code and `last_sync_at`;
- property history (source type, source ID, timestamp) of the two boxes, `staffing_status`, `case_status`, `coordinator_export_status`, `active_cases_count`, the three `*_insurance_labels` and the BCBA `email`;
- the promote segment membership.

It compares these with the check's expectations, for example:
- LV-41: the creates box was set by the creates workflow after Entered.
- BR4-P: T1 → T2 → T3 within 15 minutes.
- X07b-3b: `staffing_status` was set by the Stage Detail workflow, or by 1925725367 for the E9.2 leg.

Then it writes `$TMPDIR/e2e-<CHECK>.kql` and prints the `az` command.

**`E14-HISTORYLOG`:** lists History Log (`2-72890328`) records created or changed in the run window, with the app or user that changed them. PASS if the integration's private app changed none.

## 4. U1 value rule (`U1(setId)`)

Every mapped Case, BCBA and BT/RBT property, and every Contact field a property sync copies onto them, changes once in E4.4, on the three W sets.

- **Options:** the next pattern's value (A → B, B → C, C → A). If that value is blank, the first other non-blank option.
- **Text:** the create value + ` U1`.
- **Numbers:** + 1.
- **Dates:** + 1 day. The date-of-birth forms stay per pattern.
- **Emails:** the plus-alias with `_u1`.
- **Phones:** suffix `21` / `24` / `23`, with the next input form.
- **Label drivers:**
  - BT/RBT 1 BT → RBT and BT/RBT 2 RBT → BT;
  - work states; licensure; billing hold; `assign_states`;
  - the payor statuses (BL6-U1 on COW removes Carelon-CO; BL6-U2 on NJW replaces Cigna with Aetna);
  - **no `staffing_status` value** (stage moves only, E5.3 g and E7.2);
  - `case_status` Warm ↔ Cold only if G0-15 found no workflow that sets it.
- **Associations:** swap Primary BT 1 / 2; add BCBA 2 as IA BCBA.
- **11/25 guide lines:**
  - allergies explanation `unknown` (NYW), `Not sure` (COW), `NKA` (NJW);
  - physician name `Dr AzT N U1, MD`.
- **NYW additions:** B11-4 owner → 167266469; U2-4 / U2-5 date-of-birth clears with a core `city` edit; the old R1-U1 lines kept as listed in run sheet E4.4.
- No SSN property, ever.

## 5. `check-cr-record.mjs`

- **5.1 `--e2e <CHECK>`.**
  - One token for the whole check.
  - Per record: the test-record check; then a read of the contact, its labels (in the fresh form) and its metadata, compared with `expected(...)`.
  - Prints one line per (row, record) with `hs:<id> cr:<id>`, then a per-row summary, then the rule-6 summary.
  - `unmapped: save | compare` runs per record in the same session.
  - The hard-coded round-1 U1 functions (lines 412-578) are replaced; the `--step u1` restriction (line 77) is lifted.
- **5.2 Per-state expectations.** Labels and state values are computed per set:
  - client state labels;
  - Active / In-Active, and the staffing labels from the `staffing_status` that HubSpot holds (read through `--e2e-status`, since the workflow sets it);
  - employee state and role labels for BT and RBT in NY, CO and NJ;
  - credential labels from `credentialOptions`;
  - External System ID per `SETS`;
  - contact forms print `SCREEN`.
- **5.3 `--e2e-workday-check`.** Lookups for the SU-9 list; prints the contact ID only.
- **5.4 `--fresh-label-read --cr-id <id>`.** The R6-1 GET on the given fresh test employee instead of 5338681.

## 6. `test-cr-label-read-lag.mjs`

Add `--cr-id <id>`:
- The target must be an employee whose last name holds "Azure Test", checked first.
- The script reads the employee's resting labels and uses them as the restore set, instead of the hard-coded four labels of 5338681.
- Everything else is unchanged: the 300 s gap, the `>>> ZEKE, NOW` prompts and the confirmed restore.

## 7. New files

- **`scripts/sandbox/e2e-check.sh <CHECK>`** runs, in order:
  - `check-cr-record.mjs --e2e <CHECK>`;
  - `create-test-records.mjs --e2e-status <CHECK>`;
  - the printed `az monitor app-insights query`. If that is refused, it prints "AZ REFUSED: hand this command to Zeke" and the command.

  It exits 1 on any FAIL and runs with `set -euo pipefail`.
- **`scripts/sandbox/kql/e2e-runs.kql`**: `record-timeline.kql`'s parsing for a list of record IDs. One row per run: `source`, outcome, `gate`, skip reason, crCalls, warnings, retry number, pathProof (with minutes after the record's edit time), and the webhook HTTP status (to read the 503s and the retried 202s of WH-503).
- **`scripts/sandbox/su1-hash.sh <commit>`**: SU-1 over every file of `src/` except `src/tests/`.
- **`scripts/sandbox/hubspot-429-burst.mjs`** (LV-07): about 200 sandbox GETs in 10 s. It uses the function app's private-app token (`HUBSPOT_PRIVATE_APP_TOKEN` from `local.settings.json`; Zeke confirms it is the same app). It prints only the count of 429s and the largest Retry-After.

## 8. Assumptions

1. `propertiesWithHistory` returns the workflow ID as the source of a workflow-made change.
2. `GET /automation/v4/flows` returns enough of a definition to read trigger lists and enrolment filters. Where it does not, the line prints `NOTE: read on the screen`.
3. The label IDs per state and type are those of the catalog snapshot in the repo.
4. HubSpot accepts `#` in BCBA and BT/RBT `last_name` (the 11/20 refusal was on the display name `bcba_name`). The plan mode checks this.

## 9. Acceptance (offline: the builder, then an independent reviewer)

1. `node --check` passes on every changed or new `.mjs`; `bash -n` passes on the wrapper.
2. `npm test` and `npm run check:requirements` give the same results as before (there is no `src/` edit).
3. New test file `scripts/sandbox/e2e-plan.test.mjs`. It must show that:
   - the create values and `expected(...)` agree;
   - `U1` changes every property in the mapped lists exactly once;
   - no value matches the SSN pattern;
   - no props hold a gate box;
   - `sandbox_test_field` is never set true on an existing record;
   - every push edit names a matrix row;
   - no push has two error rows on one record;
   - every creating mode emits a link per record.
4. `grep` for `centralreach_creates_only|centralreach_updates_only` in `create-test-records.mjs` shows only the guards and the read-only uses.
5. Plan modes run with a stub `fetch` that refuses every call.

## 10. Revision 3: exact answers to the builder's stops

Context for every answer:
- **Sets.** Revision 2 sets only: NYW (round 10, pattern A), COW (8, B), NJW (6, C-full), NJB (3, C).
- **`SETS` in `e2e-plan.mjs`.** It becomes these four, with `CREATE_ORDER = ["NYW", "COW", "NJW"]`. NJB is created by `--e2e-sets` like the others, Entered blank.
- **BT/RBT 2 on the W sets.** It is pushed (`bt_rbt_type` RBT, `location` = the set's state, `entered_in_centralreach` set by E3-ENTER-W). Its rows are `<set>-T2`.
- **Removed.** `NYP`, `COP`, `NJP`, `FAMILY_NEXT`, `PRE_CUTOVER`, `BCBA_EMAIL_MODE` and every push that names them. `STAGE_FIRST_THREE_DAYS` becomes `STAGES` (10.8).
- **Never written by any script.** `staffing_status` (the Stage Detail workflow sets it); `case_status` at create when G0-15 shows a workflow sets it (else at create as today); BCBA `email` (the mirror; exceptions only as listed below as forced values); the three `*_insurance_labels` (the payor workflow; the script writes the payor statuses of `PAYOR_STATUS_PLAN`); `active_cases_count` (except the forced LV-31 clear); the coordinator properties.
- **Tagged edits.** Every value marked "tag" below is the property's value at that moment + ` E<step>` (for example `AzT 10 parent note U1 E7a`). A tag never makes an SSN shape.

### 10.1 Stop 1: the SSN-shape rule and the owner IDs

`writeViolations` applies the value-shape check (`^\d{3}-?\d{2}-?\d{4}$` on the trimmed value) to every property it writes, **except the properties named in `SSN_SHAPE_EXEMPT_PROPERTIES = ["hubspot_owner_id"]`**. The exemption is by property name only and never by value.
- `hubspot_owner_id` holds a HubSpot user ID: the integration reads only the coordinator properties and never sends the owner to CentralReach.
- Every other property keeps the check: Case, BCBA, BT/RBT and Contact properties (all can reach CentralReach directly or through a property sync), association edits (labels only, no values), and typed CR IDs.
- The property-name refusal (`ssn` / `social` in the name) stays for all properties.
- `SSN_SHAPE_EXEMPT` (value lists) is deleted.
- Test: `writeViolations({ hubspot_owner_id: "161391908" })` and `{ hubspot_owner_id: "167266469" }` and `{ hubspot_owner_id: "28317035" }` return []; `writeViolations({ important_information: "123-45-6789" })` and `{ phone: "123456789" }` return one problem each.

### 10.2 Stop 2: U1 value rule per field type

Applies to the three W sets in E4-U1W. The worked values use the create values of `buildValues`. Round N: NYW 10, COW 8, NJW 6. Two-digit NN: 10, 08, 06. ZIP prefixes: 1000, 8020, 0710.

| Field type | Rule | NY-W example | CO-W example | NJ-W example |
|---|---|---|---|---|
| ZIP (5 digits: `postal_code`, `service__postal_code`, `postal_code__work_`, Contact `zip`) | the number + 1, padded to 5 digits (`U1_RULES.zip = "plus1"`); blank stays blank | `postal_code` 10001 → 10002 | 80201 → 80202 | 07101 → 07102 |
| Case `stateregion` | the full state name of the same state; CentralReach StateProvince stays the code | `NY` → `New York` (CR `NY`) | `CO` → `Colorado` (CR `CO`) | `NJ` → `New Jersey` (CR `NJ`) |
| BT/RBT `state__work_` (a code) | the next state's code (`U1_RULES.stateCode = "nextState"`; as old U-36) | `NY` → `CO` | `CO` → `NJ` | `NJ` → `NY` |
| Phone (Guardian, BCBA Contact, BT/RBT 1 and 2 Contacts) | the same area code, `555`, NN + the U1 suffix (Guardian 21, BCBA Contact 24, BT/RBT 1 Contact 23, BT/RBT 2 Contact 25), in the next pattern's input form; CentralReach holds the 10 digits | Guardian `(212) 555-1001` → `+1 212.555.1021` (CR 2125551021) | `+1 303.555.0801` → `303-555-0821 x12` (CR 3035550821) | `(973) 555-0601` → `(973) 555-0621` (CR 9735550621) |
| Email | `_u1` inserted before `@` | `zeke+swanson_azure_test_10@optidge.com` → `zeke+swanson_azure_test_10_u1@optidge.com` | `..._8_u1@...` | `..._6_u1@...` |
| ISO date (date pickers: `phi_date_of_birth`, auth dates, diagnosis dates, `phi__policy_holder_dob`) | + 1 day; blank stays blank | `phi_date_of_birth` 2016-01-15 → 2016-01-16 | 2017-02-16 → 2017-02-17 | 2018-03-17 → 2018-03-18 |
| Typed text date (BCBA `date_of_birth`, Contact `date_of_birth`) | + 1 day in the same typed form | BCBA `1/15/1990` → (cleared instead: U2-4, 10.4) | `Feb 16, 1991` → `Feb 17, 1991` | `3/5/1992` → `3/6/1992` |
| Number (hours, `n97153_...`, `ia_hours_...`, `bt_rbt_2_work_schedule`) | + 1; blank stays blank | `hours_bt_work_schedule_1` 10 → 11 | 7 → 8 | 14 → 15 |
| NPI (`npi_number`, `npi_number__commercial`, 10 digits) | the number + 1 (never ` U1`) | 1000000010 → 1000000011 | 1000000008 → 1000000009 | 1000000006 → 1000000007 |
| Enumeration | the next pattern's value (A → B → C → A). If that is blank or equal to the current value: the first option in the property's HubSpot option order that is non-blank and differs, resolved at push time and logged in `e2e-pushes.json` | `severity_level_clinical` Level 2 → Level 1 | Level 1 → Level 3 | Level 3 → Level 2 |
| Free text | + ` U1`; blank stays blank | `important_information` `AzT 10 parent note` → `AzT 10 parent note U1` | `AzT 8 parent note U1` | `AzT 6 parent note U1` |

Fixed overrides of the table, in every W set:
- **`allergies`** = `Confirmed`. **`allergies__yes__explain`** = `unknown` (NYW), `Not sure` (COW), `NKA` (NJW). Rows: G25-ALG; Meta 126214 = that text.
- **`physician_name`** = `Dr AzT N U1, MD` (G25-PHY; Meta = `Dr AzT N U1, MD <npi U1>`).
- **`staffing_status`:** not written.
- **`case_status`:** Warm ↔ Cold (NYW Warm → Cold, COW Cold → Warm, NJW Warm → Cold), only if G0-15 shows no workflow sets it. Otherwise not written; U-17 then rides the E7.2 stage moves.
- **Location and state fields not moved by U1:** the Guardian Contact `location` / `state_dropdown` keep the set's state (except NYW: U-48, 10.4), and the Case `service__stateregion_2` is not moved (except NYW: C24-F). The state moves are U-48 and LV-40, and both are restored (10.5).
- **Moved by U1:**
  - BCBA `location` → the next state (NYW `Colorado;New York`, COW `New Jersey`, NJW `New York`).
  - BT/RBT 1 `location` → the next state (NYW `Colorado`, COW `New Jersey`, NJW `New York`).
  - BT/RBT 2 `location` likewise.
  - `bt_rbt_type`: BT/RBT 1 BT → RBT, BT/RBT 2 RBT → BT.
  - `assign_states` → the next state's value.
  - `cr_billing_hold_label`: Yes → No, No → Yes, blank → Yes.
  - `lba_licensure__ny` → the next pattern's value.
  - The BCBA and BT/RBT Contact `state_dropdown` → the next state.
- **Associations (NYW, COW, NJW alike):**
  - BT/RBT 1 from 238 to 240; BT/RBT 2 from 240 to 238 (its 242 kept).
  - BCBA 2 gains 223 (IA BCBA).
  - The BCBA keeps 247 and 223.

### 10.3 Stop 3: the credential lists after U1 (payor statuses written; labels by the payor workflow)

| Set | Create list (unchanged) | U1 list (the payor workflow's result) | Row | Expected labels change |
|---|---|---|---|---|
| NYW | ny: MCD FFS-NY, Cigna-NY, Carelon-NY; nj: MCD-NJ, Horizon-NJ | ny: Cigna-NY, Carelon-NY; nj: MCD-NJ, Horizon-NJ | U-46 (LBL-082) | NY Medicaid 1107647 removed; nothing else |
| COW | ny: Aetna-NY; co: MCD-CO, Cigna-CO, Carelon-CO; nj: MCD-NJ | ny: Aetna-NY; co: MCD-CO, Cigna-CO; nj: MCD-NJ | BL6-U1 | Carelon 1132654 removed; Aetna 1107649, Cigna 1107650, CO Medicaid 1107651 kept |
| NJW | nj: Cigna, MCD-NJ, Horizon-NJ | nj: Aetna, MCD-NJ, Horizon-NJ | BL6-U2 | Cigna 1107650 removed, Aetna 1107649 added |
| NJB | nj: Aetna, MCD-NJ | no U1 | — | — |

`PAYOR_STATUS_PLAN(set).u1` gives the status writes that produce each U1 list. If G0-12 shows that a list cannot be reached by status writes alone, the run stops at E4.4 and the orchestrator asks Zeke; the scripts never write the label property.

### 10.4 Stop 4: NYW U1, closed list of the additions to the 10.2 rule

These are the only NYW edits in E4-U1W beyond the 10.2 rule. Old R1-U1 line numbers are not used.

| # | Record | Property → value | Row(s) proved | Expected in CentralReach |
|---|---|---|---|---|
| 1 | Case | `hubspot_owner_id` → 167266469 | U-49 | 138851 unchanged (three lines); warning `care_coordinator_not_ready` |
| 2 | BCBA | `hubspot_owner_id` → 167266469 | B11-4 | 140495 unchanged; warning |
| 3 | BCBA | `date_of_birth` → blank, with the BCBA Contact `city` U1 (core edit, same push) | U2-4 | `dateOfBirth` 1990-01-15 unchanged; `update 200` |
| 4 | BT/RBT 1 Contact | `date_of_birth` → blank, with its `city` U1 | U2-5 | `dateOfBirth` 1992-02-20 unchanged |
| 5 | Guardian Contact | `location` and `state_dropdown` → New Jersey | U-48, U-17 (with `case_status` Warm → Cold) | NY Client 1082499 removed, NJ Client 1132647 added; Active 1125427 removed, In-Active 1121488 added |
| 6 | Case | `service__stateregion_2` → blank (with `specific_home_location` U1 = Other Location) | C24-F | Meta 137697 = `200 Service Rd U1 Suite 10 U1` + LF + `New York U1 NY 10003` (state from `stateregion`) |
| 7 | Case | `ongoing_auth_period_start_date` → blank (instead of + 1 day) | X01-3 | C23 = `05/01/2027` (the U1 end date alone) |
| 8 | BT/RBT 1 | `bt_rbt_type` RBT and `location` Colorado in one edit (= the 10.2 rule) | U-21b | labels 1052618, 1052643, CO Employee 1107687, RBT CO 1107692 present; NY Employee 1132655, 1052630, 1052631 absent |
| 9 | BCBA | `assign_states` `Assign NY;Assign NJ` → `Assign CO` (= the 10.2 rule) | U-22 (LBL-019) | BCBA LBA NJ removed; CO label added |
| 10 | Case | `dealstage` → `STAGES.cold` (the "Cold" stage of the Client Pipeline; skipped with a NOTE if the pipeline has none, then U-19 rides E7.1 c) | U-19 | the mapped edits of the same push still reach CR |

The U-33 date-of-birth leg runs on COW and NJW (their Contact dates move by one day); NYW's is U2-5.

### 10.5 Stop 5: E7-RULES (Revision 2 name for the old E6-RULES), closed lists on the W sets after U1

State of the NYW Case before E7.1 (from 10.2):
- BCBA on 247 and 223;
- BCBA 2 on 229, 251, 249 and 223;
- BT/RBT 1 on 240;
- BT/RBT 2 on 238 and 242;
- hand-made U-44 not associated.

Each sub-push ends with one tagged `important_information` edit on every Case it touches.

**E7-RULES a**
- NYW Case:
  - BCBA labels → [253] (U-10: 131308 = BCBA name + ` BCBA LBA`);
  - BT/RBT 1 labels → [244] (U-07: 131313 = BT/RBT 1 name);
  - BT/RBT 2 labels → [236] and U-44 associated with [236] (U-08, U-13: 138092 = the two names, record-ID order, `, `);
  - Case `enter_in_central_reach` → `Insurance Card(s)` (U-20: update, no create).
- NYW BCBA:
  - `entered_in_centralreach` → blank, and `gender_new` → the next option (U-23);
  - `medicaid_id__ny` tag (WD-2, record is `waiting`);
  - `cr_billing_hold_label` No → Yes (WD-3: the billing-hold label added while `waiting`).
- COW BCBA:
  - `lba_licensure__ny` → Grad Permit;
  - then `--grad-permit-link --set COW` (227 to COW BCBA 2);
  - COW Case edit (CO-5: 131308 = BCBA 2 name).
- COW BT/RBT 1: `location` → `Colorado;New York` (CO-20).
- COW Case: `service__street_address` → `200 Service Rd, Unit 80202` (CO-29 no split).
- COW BCBA: `location` → `Colorado;New Mexico` (CO-22: no NM label, warning `unmapped_work_state`).
- NJW BT/RBT 1: `location` → `New Jersey;New York` (NJ-7: RBT NJ and RBT NY labels, NJ and NY Employee; the type is already RBT from U1).
- NJW Case: `hubspot_owner_id` → blank (NJ-16: 138851 cleared).
- NJW BCBA: `hubspot_owner_id` → blank (B11-3: 140495 cleared).

**E7-RULES b**
- NYW Case:
  - BCBA labels → [221] (U-11: 131308 as the matrix row U-11 states for an Outgoing SUB);
  - BT/RBT 1 labels → [238, 244] (U-09: 131313 one name).
- COW BCBA: `lba_licensure__ny` → Yes (CO-7, CO-21: 136052 cleared; GRAD 1092164 → LBA NY 1052629).
- COW Case: COW BCBA 2 added with [247] (CO-4: a non-holder on 247; Zeke has raised the 247 limit).
- LV-05 (CO-W Case):
  - (i) COW BCBA and NJW BCBA both on [247], NJW BCBA `lba_licensure__ny` → Grad Permit with `--grad-permit-link --set NJW` → 136052 both names, 131308 the union;
  - (ii) NJW BCBA `lba_licensure__ny` → Yes → 136052 and 131308 left out, warning `grad_permit_mixed_supervising_bcba`;
  - then NJW BCBA and COW BCBA 2 removed from the COW Case.

**E7-RULES c**
- NYW Case:
  - BCBA labels → [217, 233] (U-11 end, U-12: 131308 = SUB name; On Leave never);
  - then BCBA 2 added with [221] and [253] (X02-4: 131308 = the 217 name), BCBA [217] removed (→ the 221 name), BCBA 2 [221] removed (→ the 253 name).
- NYW Case:
  - `dealstage` → `STAGES.paused` + edit (U-16: In-Active held);
  - then back to its previous stage.
- COW Case:
  - `dealstage` → `STAGES.paused`, then `STAGES.discharged` (CO-13: label follows);
  - then back;
  - `stateregion` → `Brooklyn` (CO-31: StateProvince from `location` = CO), then back to `Colorado`.
- NYW BCBA:
  - stage → `STAGES.bcbaPaused` + tagged `medicaid_id__co`;
  - stage → `STAGES.bcbaHired` + tagged `medicaid_id__co` (OBJ-021, BCBA-003);
  - then back to its stage.
- NYW BT/RBT 1:
  - `entered_in_centralreach` → blank + `home_apt` tag (U-38);
  - `entered_in_centralreach` → `Yes - Generic` + `home_apt` tag;
  - then `No- Made Inactive` + `home_apt` tag (BR12);
  - then `Yes`.
- NJB BCBA Contact `city` tag (NJ-19), and NJB BT/RBT 1 Contact `city` tag (NJ-9): `update 200`, 2000-01-01 unchanged.
- NJB Case `location_city` → `Newark U2-6` (U2-6: `stateregion` and `postal_code` blank on both sides stay blank; no `CR_CLIENT_READ_FAILED`).
- NJW Case: `case_status` → Warm, then Cold (NJ-8: the Active Cases Sync sets NJW BT/RBT 1 `active_cases_count` 1, then 0; skipped if G0-15 says a workflow owns `case_status`, then by the stage moves).

**E7-RULES d**
- NYW Case:
  - BCBA 2 [253] removed (U-14: no 247 / 217 / 221 / 253 left → 131308 = `Azure Test Supervising 10 U1 BCBA LBA`);
  - BT associations back: BT/RBT 1 → [238], BT/RBT 2 → [240, 242], U-44 unassociated;
  - BCBA 2 gains [233], with a tag on `description`, an unmapped standard Deal property (LV-06: a label-only change → an `intakePoller` run, `update`, no mapped value changed);
  - Guardian Contact `location` / `state_dropdown` → New York (U-48 restored);
  - then `case_status` Cold → Warm → Cold (LV-40 NY: NY Client kept).
- COW Guardian Contact: `location` / `state_dropdown` → New York, then → Colorado (LV-40 CO: CO Client removed and NY Client added, then back).
- NJW Case: `case_status` Cold → Warm → Cold (LV-40 NJ: NJ Client kept).
- NYW Case: a second Contact `Ron Azure Test R10 Second` associated as Parent/Guardian (type 3), its `phone` tag (X02-5: only the first Guardian's values sent; 138xxx unchanged).
- COW Case (X07b-1b, three edits five minutes apart, each with one Case tag edit):
  - (1) COW BT/RBT 2 add [236];
  - (2) remove [236];
  - (3) COW BCBA 2 add [253].
  - Each arrives by webhook through the staffing-signal properties.

### 10.6 Stop 6: the pushes not spelled out (Revision 2 names), closed lists

| Push | Edits (record: property → value) | Rows |
|---|---|---|
| E8-SETUP | NYW Case: BCBA 2 label [223] removed (association only, no property edit); NJW BT/RBT 1: `first_name` → blank | U-15 (131314 changes only by the sweep), LV-42 |
| E8-AT (`--at 07:59:30Z`) | COW BT/RBT 1: `home_apt` tag | LV-04 (b) |
| E9-RESTORE | NJW BT/RBT 1: `first_name` → `Jane U1` | restore |
| E7-RELABEL | NYW Case, one tagged Case edit each: (1) BCBA 2 [229] removed (C11: 144602 blank); (2) BCBA relabel [223] → [229] (BR17: 131314 blank, 144602 = BCBA name); (3) back to [223]; (4) BT/RBT 2 unassociated (138092 blank); (5) BT/RBT 2 re-associated [240, 242] | X01-2, BR17, STF-025, STF-052 |
| E11-ERR-A | NYW BCBA `workday_id` → 7354186 (U-24, K2); NYW BT/RBT 1 `workday_id` → 6512374 (U-30, WD-4); NYW Case `ongoing_central_reach_provider_supplier` → `Azure Test Supervising 10 BCBA` (U-14b; the Case has no 247 / 217 / 221 / 253 since E7-RULES d, so the typed value is used: 131308 = `Azure Test Supervising 10 BCBA`); NJW Guardian `phone` → `555-01` (C8 unreadable); NJW BCBA `personal_email` → `azure-test-not-an-email` (B9); NJW BT/RBT 1 Contact `phone` → `12345` (U-39); COW BT/RBT 2 and COW BCBA `test_record` → true (U-29); COW Case `test_record` → true + tag (U-29b); hand-made U-32 Entered → Yes; COW BCBA stage → `STAGES.bcbaTerminated` + `medicaid_id__co` tag (U-28); COW BT/RBT 1 stage → `STAGES.btTerminated` + `home_apt` tag (U-35) | as listed |
| E11-RESTORE-A (new, right after E11-ERR-A's check) | every E11-ERR-A value back to its value before E11-ERR-A; `test_record` → blank; U-32 Entered → blank; then COW BCBA → `STAGES.bcbaResigned` (1344955696) + `medicaid_id__co` tag and COW BT/RBT 1 → `STAGES.btResigned` + `home_apt` tag (X01-1, X07b-2: updates sent) | X01-1, X07b-2 |
| E11-ERR-B | COW BCBA `bcba_in_cr_checklist` → `External System ID` with `workday_id` → blank (U-25); NJW BT/RBT 1 `workday_id` blank (it is) + `btrbt_in_cr_checklist` → `External System ID` (U-31); COW BT/RBT 1 `workday_id` → `651237` (U-34); NYW Case supplier → blank (U-14c: nothing sent); NJW BT/RBT 2 `first_name` → blank (X04-3 update leg) | as listed |
| E11-RESTORE-B (new) | COW BCBA checklist → blank, `workday_id` → 3916582; NJW BT/RBT 1 checklist → blank; COW BT/RBT 1 `workday_id` → 5729364; NYW supplier → `Azure Test Supervising 10 U1`; NJW BT/RBT 2 `first_name` → `Jill U1` | restore |
| E11-FORCED-LV18 | one cause per record, none holding another open cause (E11-RESTORE-A and -B ran first): NYW BCBA `email` → `azure-test-not-an-email` (BCBA-102; forced value on a workflow-set property, restored by E12-RESTORE); COW BCBA `date_of_birth` → `02/30/1990` (BCBA-110); NJW BT/RBT 1 Contact `date_of_birth` → `01/05/90` (BT-084). Conditional on G0-18, each only if HubSpot can hold it: NYW BT/RBT 2 `email` → `azure-test-not-an-email` (BT-078); NJW Case `phi_gender` → the unreadable option G0-18 found (CASE-045); COW BT/RBT 2 Contact `gender` → that option (BT-088); NJW BCBA `gender_new` → that option (BCBA-098); COW Guardian `email` → the value G0-18 found (CASE-050); NYW Case `hours_bt_work_schedule_1` → `abc` (CASE-112) | LV-18 lines |
| E12-RESTORE | every E11-FORCED value back; NYW BCBA re-added to the NYW Case with [247] | X01-2 (247 leg: 131308 = BCBA name + ` BCBA LBA`) |
| E12-LINKED | NYW Case → `STAGES.cleanup1`, COW Case → `STAGES.cleanup2`, NJW Case → `STAGES.cleanup3`, in one cycle, then each back (CO-12; the 4th stage is X01-4d's create); COW BT/RBT 1 `btrbt_in_cr_checklist` → `Medicaid ID Claim Settings` (X04-4), then → `Medicaid ID Claim Settings;External System ID` (X04-1, X07a-3, CO-14 tick), then `apartment__work` tag while ticked, then → `Medicaid ID Claim Settings` (CO-14 untick); NYW BCBA `bcba_in_cr_checklist` → `External System ID`, then `medicaid_id__ny` tag, then → blank (NY-WD, WD-1); COW BCBA `lba_licensure__ny` → Grad Permit, then back to Yes (X06-1); NJW BT/RBT 2 `location` → blank, then back (X06-2); NYW BT/RBT 1 `workday_id` → blank (checklist blank) (U-37), then → 6029417; NYW Case `enter_in_central_reach` → blank + `specific_home_location` → the next option (U-18), then Entered back to `Insurance Card(s)`; NYW Case `severity_level_clinical` → `Level 3` (Meta 133826 `3`) | as listed; U-42 is a read |
| E12-UNLINK | (1) NJW BCBA and NJW BT/RBT 1: `employee_id` and the link property → blank; `workday_id` → 3916582 (BCBA) / 6029417 (BT/RBT) → LV-11 `error`; (2) `workday_id` → blank → LV-10 (a): linked by record ID; (3) COW BCBA and NYW BT/RBT 1: `employee_id` and link → blank → LV-10 (b) `waiting`, no write; (4) COW Case: `client_id_number` and link → blank; Zeke unticks creates; Case tag → `skipped gate: create`; Zeke ticks creates → LV-09; (5) LV-12 (a) Zeke's screen edit, then NJW Case tag; (b) COW BCBA `workday_id` → 5284617 after Zeke clears its ESID | LV-09, LV-10, LV-11, LV-12 |
| E13-BLANK a | NYW Case: `home_apt` → blank, `service__postal_code` → blank (X07b-4) | X07b-4 |
| E13-BLANK b | NYW Case: `phi_gender`, `street_address`, `location_city`, `postal_code` → blank; NYW Guardian Contact `email`, `phone`, `lastname` → blank (U2-1: core client fields kept). NYW Case: `important_information`, `work_schedule_details`, `btrbt_work_schedule_2_details`, `finalized_client_service_hours_post_assessment`, `does_your_child_have_any_other_comorbid_diagnoses_`, `diagnosis_other`, `insurance_1__other__summary`, `insurance_id_1`, `insurance_2__other__summary`, `insurance_id_2`, `referring_provider_medicaid_id`, `physician_name__commercial`, `npi_number__commercial` → blank (U2-2: metadata the integration wrote is cleared). NYW BCBA `email` → blank (U2-3, forced value on a workflow-set property); NYW BT/RBT 1 `email` → blank, Contact untouched (U2-3b); NYW BCBA `personal_email` → blank (U2-7a); NYW BCBA Contact `apartment` → blank (U2-7b) | U2-1, U2-2, U2-3, U2-3b, U2-7a, U2-7b |
| E13-BLANK c | NJW Case `phi_first_name__cloned_` → blank (X02-2 `error`); then (separate cycle) → `Zeke U1` | X02-2 |
| E13-BLANK d | NJW Case `stateregion` → `New Jersey`, `postal_code` → `07103` (X02-6); NJW Case `phi_date_of_birth` → blank (LV-13); NJW Case `case_status` → blank (LV-34); NJW Case `specific_home_location` → `Other Location` and `service__stateregion_2` → `New Jersey` (LV-39 NJ: Meta 137697 ends `NJ <service ZIP>`) | X02-6, LV-13, LV-34, LV-39 |
| E13-BLANK e | NYW Case `stateregion` → blank (Guardian `location` New York → StateProvince NY); COW Case `stateregion` → blank (CO); COW BT/RBT 1 `active_cases_count` → blank (LV-31, conditional) | LV-39 (NY, CO), LV-31 |
| E15-P2 | (Zeke ticks `centralreach_updates_only` on U-44, LV-15, LV-45R first) COW Case `client_id_number` → the NYW Case's CR ID (CO-9: `error` CASE_CLIENT_ID_MISMATCH; the poller's own run for the same change is X07a-4, also `error`); then back to the COW CR ID; U-44 `employee_id` → `<NYW BT/RBT 1 CR ID>x`; LV-15 `client_id_number` → `<NYW Case CR ID>x`; COW BCBA and NYW BT/RBT 1 `employee_id` → their own CR IDs typed (LV-10 c); LV-45R `employee_id` → the NJW BT/RBT 2 CR ID | CO-9, X07a-4, U-44, LV-15, LV-10 (c), LV-45R |


### 10.7 Stop 7: contradicting expected results

- **U2-6.** Moot as written: NJB gets no U1 push. U2-6 runs in E7-RULES c on the NJB Case, whose `stateregion`, `postal_code` and gender stay blank on both sides (10.5).
- **LV-39.** U1 no longer moves the Guardian state (10.2). U-48 moves the NYW Guardian to New Jersey in E4.4 and back to New York in E7-RULES d, before E13. The COW Guardian ends at Colorado (LV-40). So E13-BLANK e expects StateProvince NY (NYW) and CO (COW) from `location`.
- **U-14b.** It runs on the NYW Case after E7-RULES d has removed every 247 / 217 / 221 / 253 association, and before E12-RESTORE re-adds 247. The typed supplier is therefore used: 131308 = `Azure Test Supervising 10 BCBA`.
- **One failure cause per record.** E11-ERR-A and E11-ERR-B are each followed by their own restore push (E11-RESTORE-A, E11-RESTORE-B) before E11-FORCED-LV18. No record holds two causes in one push or across a still-open cause.
- **WD-3 vs U1.** U1 flips the NYW billing hold Yes → No; WD-3 then flips No → Yes while `waiting` (E7-RULES a). This proves labels are sent while waiting.
- **NJ-7 vs U1.** U1 already makes the NJW BT/RBT 1 an RBT; NJ-7 changes only `location` → `New Jersey;New York`.
- **CO-5 vs U1.** U1 moves the COW BCBA licence to No; E7-RULES a sets Grad Permit before the 227 link.
- **NYW allergies vs G25-ALG.** `allergies` = Confirmed in U1 (10.2). Meta 126214 `None` is proven by the COW create (pattern B, Denial).
- **U-33 date-of-birth leg.** It runs on COW and NJW. On NYW the Contact date is cleared (U2-5).

### 10.8 The builder's assumptions

| Assumption | Answer |
|---|---|
| Case Entered by pattern: A `Yes`, B `CDE;Yes`, C `Yes;Insurance Card(s)` | **Confirmed.** Stored option values joined by `;` |
| U1: blank text, number or date stays blank; a blank or equal next option → first other option, chosen at push time and saved in `e2e-pushes.json` | **Confirmed**, except the fixed overrides of 10.2 and 10.4 |
| Dates of birth keep their typed form | **Confirmed** |
| The NJ-P Guardian is filled with an `_u1` email and New Jersey | **Moot.** No NJ-P. NJB gets no U1. NJW is filled at create (`C_FULL_FILLS`) |
| "One mapped edit" steps use test-tagged values | **Confirmed.** Tag = ` E<step>` (10, context) |
| Re-ticks wait 900 s | **Corrected.** No script re-ticks anything. `sandbox_test_field` is never re-ticked; box ticks are Zeke's on the screen, with no wait |
| Manual steps split a push into `--part N` | **Confirmed** |
| Pushes added: E4-429, E5-LV28, E5-LV26, E5-LV30, E7-LV04B | **Corrected to Revision 2 names:** E4-LV07 (part 1 is the burst script), E6-LV28, E6-LV26, E3-LV30, E8-AT. Also add E11-RESTORE-A and E11-RESTORE-B (10.6) |
| SU-9 Workday check: employee lookups only (11 calls) | **Confirmed** (clients hold no Workday ID); 9 values in Revision 2, so about 10 calls |
| Placeholders: `PAYOR_STATUS_PLAN_BY_SET` (G0-12) | **Confirmed** |
| Placeholder `BCBA_EMAIL_MODE` (G0-13) | **Corrected:** removed. The mirror is a hard gate with no "set" mode |
| Placeholder `STAGE_FIRST_THREE_DAYS` (G0-15) | **Corrected:** replaced by `STAGES` = { firstThreeDays, serviceReady, cold, paused, discharged, cleanup1, cleanup2, cleanup3, cleanup4, bcbaPaused, bcbaHired, bcbaTerminated, bcbaResigned (1344955696), btTerminated, btResigned }. A push that needs a null entry refuses |
| Placeholder `PROMOTE_SEGMENTS` (G0-6) | **Confirmed** |

### 10.9 Needs Zeke (not plan choices)

1. **G0-7b:** an entry webhook trigger on `centralreach_creates_only` (or a "Send a webhook" action in each creates workflow). Without it, creates are poller creates (run sheet section 2).

Everything else in this section is decided here or read by the tester at the gate.

## Required fields check (2026-11-25)

Source: Zeke 2026-11-25 ("tell me what fields need to be populated for the records to be created and then have each create round be sure to include those fields in the script that creates our test records. Do the sme for the update records"). Field list: `REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md`, read from the code at HEAD.

**Rule.** Every create round must populate every field in `REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md` section (a) (section 2 there). Every update push must meet section (b) (section 3 there). The script must check this before any write, and must refuse the write with the missing field named.

How the check applies:
- **At `--e2e-sets` and `--e2e-handmade`:** on the planned values, before the collision search.
- **At `--e2e-push`, before an Entered edit:** a read of the record.
  - Names, Case date of birth, employee `email`, and `sandbox_test_field`.
  - The creates box after the workflow tick, waited for.
- **At `--e2e-push`, before any other edit on a pushed record:** a read of the record.
  - `sandbox_test_field` and `centralreach_updates_only` true.
  - The CR ID filled and digits only.
  - Names filled.
- **Deliberate gaps.** An edit whose row tests a missing or bad field on purpose carries `expectsMissing: [<property>]`. Examples: X02-1, CO-30, X03-1, X04-3, NJ-5, X02-2, LV-42, U-45, E12-UNLINK, LV-32a. The guard then allows exactly that property and no other.
- **Blank `workday_id`.** A create with a blank `workday_id` ends `waiting`, not `success`. Allow it only where the row expects `waiting` (the WD rows). Otherwise refuse it as a missing field.

**Gaps in `scripts/sandbox/e2e-plan.mjs` and `create-test-records.mjs` as read on 2026-11-25** (set, entity, field):
1. **NJB, all entities: the set is missing.**
   - `SETS` and `CREATE_ORDER` still hold NYP, COP and NJP (`e2e-plan.mjs:79-88`).
   - NJB's create values exist only as NJP (round 3, pattern C). Those values hold every section (a) field.
2. **NYW, COW, NJW and NJB, BCBA, `email` (B-8).**
   - Today it is written only through the G0-13 fallback (`create-test-records.mjs:285-286`; `e2e-plan.mjs:269`, `633`). Revision 3 forbids that write.
   - Its only source is then the BCBA Contact `email` plus the mirror. The Contact is filled and associated.
   - Nothing stops `E3-ENTER-W` when the BCBA `email` read back blank: the read-back only prints FAIL B4 (`create-test-records.mjs:424-426`).
   - Fix: the guard refuses Entered on a BCBA whose `email` is blank or invalid.
3. **Hand-made BCBAs, `email` (B-8).** This covers U-26 and the Revision 3 keys HM-LV28, G-8, CR-400-B (and -B2), and X03-1a / X03-1b.
   - `--e2e-handmade` creates no BCBA Contact (`create-test-records.mjs:490-494`). With the direct write gone, `email` is blank.
   - Every one of these creates would end `error` "missing email" instead of its own row's cause. HM-LV28 is affected too: validation runs before the create-turned-off check (`src/workflows/employeeSyncWorkflow.mjs:705-716` before `955-974`).
   - Fix: either a BCBA Contact per hand-made BCBA, or a named forced-value exception for `email`.
4. **NYW, COW and NJW, BT/RBT 2, `entered_in_centralreach` (T-3).**
   - `E3-ENTER-W` enters only bt1, bcba and deal (`e2e-plan.mjs:780-784`). Revision 3 says BT/RBT 2 is pushed by E3-ENTER-W.
   - No push in `PUSHES` edits a `bt2`, so BT/RBT 2 never gets a CR ID or the updates box.
   - Every Revision 3 BT/RBT 2 update then fails section (b): U1 type and location, E11-ERR-B X04-3, E12-LINKED X06-2, and E15-P2 LV-45R (which needs the NJW BT/RBT 2 CR ID).
   - Also, `bt_rbt_type` at create is BT (`e2e-plan.mjs:298`, via `BT_TYPE`), not RBT. This is not a required field.
5. **`workday_id` blank at create, so the create ends `waiting` (B-9, T-8).** The affected records:
   - NYW BCBA;
   - COW BT/RBT 1;
   - NJW BCBA and BT/RBT 1;
   - NJB BCBA;
   - every W-set BT/RBT 2;
   - every hand-made employee with no stated `workday_id`.

   This is deliberate for the WD rows. Each must be marked as expected `waiting`, or it is refused under the rule above.
6. **Update pushes, all sets: no section (b) check before a write.** Neither `validatePush` (`e2e-plan.mjs:1131-1151`) nor the push guards of section 3.5 read the updates box, the CR ID or `sandbox_test_field` before writing.
7. **All sets, creation day.**
   - **What creates need:** the creates workflows tick the creates box only for records created inside their date filter (run sheet G0-5: on or after 2026-11-26, America/New_York).
   - **What `--e2e-sets --write` lacks:** it does not check this before creating.
   - **Fix:** it must refuse to run until preflight G0-5 has passed for the current day.
