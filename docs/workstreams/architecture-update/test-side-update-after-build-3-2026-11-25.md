# Test-side update after build chat 3 (2026-11-25)

## Summary

Build chat 3 (`build-chat-3-handover-2026-11-25.md`, uncommitted, 1483 offline tests) changed what the sandbox retest must expect. This update brings the test scripts, the matrix, the run sheet and the coverage ledger in line with the built code. It was done offline: no HubSpot, CentralReach or Azure call, nothing under `src/` edited, no script run against the network (`node --check` on both scripts; the new `--fresh-label-read` mode was run in its dry-run form only).

Every claim below was checked against the code, not only the handover:
- `src/mappings/employees/buildEmployeePayload.mjs:145-195` (`BCBA_CREDENTIAL_LABELS_BY_PROPERTY`, no location gate, `unmapped_credential_option`). A scratch import confirmed the code table equals the expected table written into `check-cr-record.mjs`.
- `src/mappings/shared/careCoordinator.mjs` (`ready` → three lines; `no_owner` → null; any other or blank status, or `ready` with all three blank → left out, warning `care_coordinator_not_ready`).
- `src/lib/retry.mjs:224-248` (`DAILY_SWEEP_MAX_RETRIES` = 1; exemptions `SYNC_IN_PROGRESS`, `CR_CREATE_PENDING`, `CR_LABEL_POST_UNCONFIRMED`).
- `src/workflows/clientSyncWorkflow.mjs:750-765` (SG-1 `crWriteNotSent`).
- `src/lib/centralReachClient.mjs:905-914` (`FRESH_LABEL_READ_HEADERS` + `_t` on one GET).

## 1. Scripts

### `scripts/sandbox/create-test-records.mjs`

**BL6 credential options.** These are now real values set per round, not decoys. `co_insurance_labels` and `nj_insurance_labels` are out of `DECOYS.bcba`. `ny_insurance_labels` moved out of the `bcba` literal into the per-round plan. Each round's labels come from one option each, so every option is shown on its own:

| Rounds | ny | co | nj | Labels expected (BL6) |
|---|---|---|---|---|
| NY pattern 1, 4, 7, 10 (R1, R4, R1b, R1c) | MCD FFS-NY; Cigna-NY; Carelon-NY | — | MCD-NJ; Horizon-NJ | 1107650, 1132654 (BL5 1107647 separately) |
| 2 (R2, CO, webhook) | Aetna-NY | MCD-CO; Cigna-CO; Carelon-CO | MCD-NJ | 1107649, 1107651, 1107650, 1132654 |
| 5 (R2b, CO, poller) | — | MCD-CO; Aetna-CO; Cigna-CO; Carelon-CO | MCD-NJ | 1107651, 1107649, 1107650, 1132654 |
| 3 (R3, NJ, poller) | — | — | Aetna; MCD-NJ | 1107649 |
| 6 (R3b, NJ, webhook) | — | — | Cigna; MCD-NJ; Horizon-NJ | 1107650 |

How the script handles the options:
- **Option check first.** `applyCredentialPlan()` GETs each property (allowed in plan mode). An option the sandbox lacks is left out, with a `FALLBACK (BL6)` line naming it. For NJ `Aetna` and `Cigna` the line points to run sheet P-20. A missing property stops the run.
- **Blank lists are sent as `""`.** This clears the old decoy values on the `--refresh` re-runs of rounds 1, 2 and 4.
- **The round file records what was set.** `credentialOptions` holds the options actually set (option names only), and `credentialFallbacks` holds the fallback lines when there are any.
- **MCD-NJ is in every round.** This keeps ledger line LBL-034 true.

**B11 owner and read-back.**
- Every round BCBA gets `hubspot_owner_id` 161391908, so the sandbox BCBA coordinator workflow can set `ready` (spec A4.8 B11-1).
- After the read-back, a `NOTE (B11)` line appears when the BCBA coordinator is not ready (run sheet stop rule 10b).

### `scripts/sandbox/check-cr-record.mjs`

- **BL6 expectation.** `credentialRow()` builds BL6 from the round file's `credentialOptions`, using an independent table (`EXPECTED_CREDENTIAL_LABELS`) over the group [1107649, 1107650, 1132654, 1107651]. It returns SKIP when:
  - the round file is older than this change,
  - a credential property `differs` in the read-back, or
  - an option has no expected label.
- **Retest checks after S4 (`--step u1`).**
  - Round 2 drops Carelon-CO (BL6-U1).
  - Round 3 drops NJ `Aetna` (BL6-U2).
  - Round 1 has BL6 `later` (U-46 changes `ny_insurance_labels`).
- **C10 for round 1 at u1 (mismatch fixed).** It expected the old value "Zeke Swanson". After U-49 (`missing_match`, field left out) CR keeps the S1 three-line value, so the row now uses `careCoordinatorRow(roundFile)`. `caseU1` now takes `roundFile`.
- **B11 for round 1 at u1.** The round 1 u1 check gains B11: after B11-4, 140495 keeps the S1 three-line value.
- **New BT/RBT row.** `btCreate` gains "B11-5 (no 140495 on a BT/RBT)".
- **New mode `--fresh-label-read [--run]`** (row R6-1). One GET of `/contacts/5338681/labels?_t=<ms>` with `Cache-Control: no-cache` and `Pragma: no-cache`. It is a dry run unless `--run` is given, and uses 2 CR calls. It goes through the existing GET-only `guardedFetch`.

Offline checks run:
- `node --check` passes on both scripts.
- `--fresh-label-read` dry run prints the plan and sends nothing.
- A scratch harness ran `credentialRow` for rounds 1, 2, 3, 5 and 6, the u1 removals, the fallback and an old round file, and got the expected label sets.

## 2. Matrix (`sandbox-test-matrix.md`)

- **BR14.** It said "poller and sweep" keep the 5-step chain, which is the old behaviour. It now says a `dailySweep` message gets 1 retry and names the three exemptions. Live, S8-3 starts on a webhook run, and the sweep cap is offline-only.
- **B11.** The script now sets the BCBA owner. The row lists B11-4 (R1, S4) and B11-3 (R3, S5a). B11-2 is not run. BCBA-184 is now RETIRED.
- **BL5.** The R1 column adds Cigna-NY and Carelon-NY; round 5 holds a blank `ny_insurance_labels`.
- **BL6.** Rewritten from "not built, no label" to the per-round options and labels, with a re-prove list.
- **Exclusions.** `co_insurance_labels` and `nj_insurance_labels` are struck from the exclusions, and BL6 is out of the decoy line.
- **SU-1.** Notes that build chat 3 built item 20, SG-1 and SG-2, and names the extra files to hash.
- **U-49.** Expects the S1 three-line value.
- **Offline-only table.** Added item 20 (CLB-160, TRG-297), SG-1 / SG-2, and the R-6 screen-edit case (unproven, flagged).
- **New section "Rows added after build chat 3".** Rows B11-1, B11-3, B11-4, B11-5, BL6-U1, BL6-U2 and R6-1, each naming the requirement it proves.

**Care Coordinator check (task 4).** The C10, R3-16, B11 and P-3 / SU-6 wording already matched the build: not ready leaves the field out, `no_owner` clears, and `care_coordinator_email` is in the Case trigger list. The only mismatches found were in the scripts (C10 at u1, above) and the empty B11 retest rows.

**Rows that are offline-only.** Item 20 (sweep cap and its exemptions), SG-1, SG-2 and SG-4 are offline-only, along with the R-6 screen-edit case. No matrix or run-sheet row expected the old SG behaviour. U2-6, the R3 go/no-go and UW-3 expect the error outcomes, which are unchanged; SG-1 changes only the internal in-progress restore.

## 3. Run sheet (`sandbox-rounds/retest-run-sheet-2026-11-24.md`)

**Prerequisites:**
- P-1b is marked built (uncommitted); CLB-160 and TRG-297 are offline-only.
- P-15 is done (uncommitted).

**New prerequisite rows:**

| # | Owner | What |
|---|---|---|
| P-18 | Zeke, by hand or by script, at S1 item 0 | BCBA webhook workflow (W3) triggers on `co_insurance_labels`, `nj_insurance_labels` and the four coordinator properties |
| P-19 | Zeke, by hand or by script, at S1 item 0 | Case webhook workflow triggers on `care_coordinator_email` (already inside P-3's list; named because the email is now sent) |
| P-20 | Zeke, before S1 item 2 | Sandbox options `Aetna`, `Cigna` on `nj_insurance_labels`; otherwise the script falls back |
| P-21 | Zeke | Sandbox BCBA coordinator workflow 1932723082 on and enrolling the test BCBAs |

**Steps:**
- **Stop rule 10b (BCBA coordinator).** The BCBA push does not wait. If the BCBA coordinator is not ready, that round proves nothing for BCBA-137.
- **S0 item 9.** R6-1, only when label testing resumes.
- **S0-D.** Hashes the build chat 3 files too.
- **S1.** Item 0 makes P-18 and P-19 and confirms P-20 and P-21. S1 expects B11-1 and the BL6 labels on R1 and R4.
- **S3a and S3c.** Each BCBA create checks B11-1 and BL6.
- **S4.** B11-4 (R1 BCBA, NY), BL6-U1 (R2 BCBA, CO) and BL6-U2 (R3 BCBA, NJ).
- **S5a.** B11-3 (R3 BCBA, NJ, poller).
- **S10.** The item 20 read becomes an observation only.
- **S11.** Adds the cutover review of CR holders of the four labels (handover question 4).
- **Totals.** R6-1 adds 2 CR calls; the new rows ride existing pushes and reads.
- **Open decision 14.** Settled once the build chat 3 commit is deployed.

## 4. Ledger (`sandbox-coverage-ledger-2026-11-24.md`)

Only lines whose class changes because of the build were edited. Each carries `[build-3]` and "Was …".

| Line | Before | After | Proving rows |
|---|---|---|---|
| CASE-070 | BLOCKED (O-17) | COVERED | C10 (R1/R2/R3), R1F-1, R2-1, R3-1, U-49, R3-16, R3b-1, R1b-1, R2b-1 |
| BCBA-137 | BLOCKED (D8 / O-17) | COVERED | B11 (R1/R2/R3), R1F-1, R2-2, R2b-2, R3-3, R3b-2, R1c-2, R1b-2, B11-3, B11-4 |
| BCBA-140b | DEFERRED (d25) | COVERED | BL6 (R1/R2/R3), the six BCBA creates, BL6-U1, BL6-U2 |
| BCBA-184 | BLOCKED | RETIRED | No owners scope needed (same basis as CASE-071) |
| CLB-160 | BLOCKED (item 20) | OFFLINE-ONLY | `item20SweepRetryCap.test.mjs` |
| LBL-027 | DEFERRED | COVERED | BL6 (R2), R2-2; generic R2b-2 |
| LBL-028 | DEFERRED | COVERED | BL6 (R1), R1F-1, R1c-2, R1b-2 |
| LBL-029 | DEFERRED | COVERED | BL6 (R1), R1F-1, R1c-2, R1b-2 |
| LBL-030 | DEFERRED | COVERED | BL6 (R2b), R2b-2; generic R2-2, BL6-U1 |
| LBL-031 | DEFERRED | COVERED | BL6 (R2), R2-2, R2b-2, BL6-U1 |
| LBL-032 | DEFERRED | COVERED | BL6 (R2), R2-2, R2b-2, BL6-U1 |
| LBL-033 | DEFERRED | COVERED | BL6 (R2), R2-2, R2b-2, BL6-U1 |
| LBL-035 | OFFLINE-ONLY | COVERED | BL6 (R3b), R3b-2, R1c-2, R1b-2 |
| TRG-243 | BLOCKED (D8) | COVERED (restated) | B11-4 (webhook), B11-3 (poller) |
| TRG-245 | DEFERRED (d25) | COVERED | BL6-U2; generic U-23 |
| TRG-297 | BLOCKED (item 20) | OFFLINE-ONLY | `item20SweepRetryCap.test.mjs` |

**Class totals (recomputed from the 1282 lines by script; 1282 distinct IDs):**

| Class | Before | After |
|---|---|---|
| COVERED | 887 | 900 |
| OFFLINE-ONLY | 155 | 156 |
| PRODUCTION-ONLY | 33 | 33 |
| PHASE-TWO | 20 | 20 |
| DEFERRED | 32 | 23 |
| RETIRED | 107 | 108 |
| ACCEPTED-UNTESTED | 0 | 0 |
| DOCUMENTATION | 7 | 7 |
| BLOCKED | 41 | 35 |
| GAP-OPEN | 0 | 0 |

Other ledger changes:
- The BLOCKED table loses two causes: O-17 / D8 (4 lines) and item 20 (2 lines).
- The named-exception lists and the per-slice totals (slices 02, 03, 05, 06 and 07b) are updated.

**Not edited (class unchanged), with a stale word:**
- LBL-034 says "MCD-NJ decoy in every round". MCD-NJ is still in every round, now as a real value, so the note still holds in substance.
- TRG-264 says "`nj_insurance_labels` is a BL6 decoy". It is now sent, and BL6-U2 proves its trigger through TRG-245.

## 5. Assumptions

1. **Sandbox CO options.** The sandbox `co_insurance_labels` holds MCD-CO, Aetna-CO, Cigna-CO and Carelon-CO, as production does. The old decoy took MCD-CO as the first option, but the full list was not read here. A missing one falls back with a FALLBACK line.
2. **BCBA owner property.** The sandbox BCBA object has `hubspot_owner_id`. If not, the plan prints NOT FOUND and B11 then expects blank.
3. **BCBA coordinator workflow.** It reacts to an owner set at create, to owner 167266469 (`missing_match`) and to an owner removed (`no_owner`) the same way the Case workflow does (spec A4.8). P-21 asks Zeke to confirm it.
4. **BCBA-184 retired.** It is RETIRED rather than COVERED because its requirement is a production owners scope the built design never uses. The spec's A4.8 table maps it to B11-3 and B11-4.
5. **TRG-243 restated.** It is restated to the coordinator-property trigger (owner change → workflow → properties → webhook), not RETIRED like TRG-222, because the spec maps B11-2 / B11-4 to it.
6. **Live proof of item 20.** The sweep cap cannot be forced live in the two-day retest, so CLB-160 and TRG-297 are OFFLINE-ONLY rather than the "COVERED by b2 + S10" the earlier plan expected.

## 6. Open questions (for Zeke)

1. **B11-2.** Is there a second sandbox owner with a Team Member record? It would prove "owner → another Team Member → new three-line value" on a BCBA. Without one, B11-2 is not run, and TRG-243 rests on B11-4 / B11-3.
2. **R1 BCBA labels.** The NY-pattern BCBAs now also get Cigna and Carelon labels, the R1 BCBA (CR 5384531) included. Accept these test labels on the existing CR test records until S13?
3. **Carried from the handover, not settled here:**
   - the third sweep exemption,
   - CC-2 (`no_owner` clear),
   - the test coordinator's email in the committed round file,
   - CC-1 / the combined read live,
   - the cutover review of the four label holders.
