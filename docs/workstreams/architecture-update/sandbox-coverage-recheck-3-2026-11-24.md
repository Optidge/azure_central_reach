# Sandbox coverage re-check 3 (2026-11-24, independent, read-only)

The third independent check of the sandbox end-to-end test plan, run after the apply-recheck-2 pass (`apply-recheck-2-log-2026-11-24.md`). It checks the plan against the client's gate: "our end to end test must test EVERY requirement, for all entities, in each state, the the webhook and the poller on in azure".

How it was done:
- No live calls and no git writes. No existing file was edited, and `.env` and `local.settings.json` were not opened. This file is the only file written.
- Ledger lines, slice rows, cited rows, run-sheet tokens, totals and lists were checked by Python scripts in the session scratchpad. Judgement calls were read by hand.
- The code compared is `git diff 655b385 3a02f26 -- src/`: 67 files, 26 of them outside `src/tests`. The working-tree `src/` equals `3a02f26`.

## Verdict: GATE MET, with conditions. True gaps: 0

There are no (b) lines: no requirement depends on a code path that the pending build changed without also having a pending-build row that can prove it. The ledger's own claims need correcting before the client signs, though. None of the fixes adds a push.

1. **Re-citation fixes (no new push).** These lines cite rows run on 2026-11-23, or a step that is BLOCKED, while a pending-build row already proves the requirement:
   - **13 lines whose code changed** but whose only proof in one cell is a 2026-11-23 run (class (c), check 3): BCBA-008, BCBA-162, BT-006, BT-008, BT-015, TRG-026, TRG-028, TRG-041, TRG-042, TRG-046, TRG-052, TRG-053, TRG-066.
   - **10 lines resting on a BLOCKED step** (new in this check). Their only proof in a cell is S8-3, X07b-3b / R2-24 / "BR18 (status flip)", U-46 or BR15:
     - TRG-042 and TRG-052, Webhook cell;
     - TRG-279, NY and Webhook cells;
     - TRG-191, TRG-200, TRG-201 and TRG-223, Poller cell;
     - CLB-013, NJ cell;
     - CLB-040, CO and Poller cells;
     - LBL-026, Poller cell;
     - TRG-120, NY cell.
2. **2 lines reclassed COVERED → BLOCKED.** TRG-321 and TRG-330 rest only on S8-3 in their NY and Webhook cells (TRG-330's Poller cell is "path n/a"). The ledger itself classes S8-3 as BLOCKED (P-11). The true counts become **COVERED 887** and **BLOCKED 41**: the S8-3 cause goes from 6 to 8. If Zeke decides P-11 before the run, both lines, and the 6 S8-3 lines, go back to COVERED.
3. **The named exception classes** (check 4): OFFLINE-ONLY 155, PRODUCTION-ONLY 33, PHASE-TWO 20, DEFERRED 32, RETIRED 107 and DOCUMENTATION 7.
4. **The BLOCKED list**: 41 lines once item 2 is applied (check 4).
5. **Two conventions the client should approve explicitly, because the gate's wording ("each state", "the webhook and the poller") does not cover them by itself:**
   - **"Not state-dependent".** 607 COVERED lines cite one state cell for state-independent logic. By a heuristic count, about 400 of them cite pending-build rows in fewer than three states.
   - **"Path n/a".** 120 COVERED cells mark a requirement that has only one path (for example a webhook-only trigger rule, or a poller-only sweep rule).
6. **The old-build class.**
   - As written, **106 lines** rely, in at least one cell, only on rows that are dated 2026-11-23 or that the worker treated as old.
   - Of those, **40** cite a real 2026-11-23 run (R1-n, R4-n or BR10). The other **66** cite business-rule rows (BR1-BR21) that the run sheet runs again on the pending build.
   - **After the re-citation in item 1, 0 lines rely on the old build.**
   - If the ledger is left as written, the client must approve **27 lines** as "proven on the previous build, code unchanged". These are the 27 class (a) lines that cite a real 2026-11-23 run. The 13 class (c) lines with real 2026-11-23 runs cannot go in that class (their code changed) and must be re-cited.

| Class | Ledger (apply-recheck-2) | True (this check) |
|---|---|---|
| COVERED | 889 | **887** (TRG-321, TRG-330 → BLOCKED) |
| OFFLINE-ONLY | 155 | 155 |
| PRODUCTION-ONLY | 33 | 33 |
| PHASE-TWO | 20 | 20 |
| DEFERRED | 32 | 32 |
| RETIRED | 107 | 107 |
| DOCUMENTATION | 7 | 7 |
| BLOCKED | 39 | **41** |
| GAP-OPEN | 0 | 0 |
| **All** | 1,282 | 1,282 |

---

## Check 1. Re-check 2 findings and the 7 "partly fixed" carry-overs

**The gap fix, traced for BCBA-027 and BCBA-034. Result: PASS.**

| Step | Evidence |
|---|---|
| Requirement | BCBA-027: re-check when `workday_id` **or** `bcba_in_cr_checklist` changes (`03-bcba.md:74`). BCBA-034: checklist guard; CR still holds the temporary ID → `error` CHECKLIST_STILL_TEMPORARY, and "the update is still sent" (`03-bcba.md:81`). |
| Matrix row | R1c-WD (matrix L637) holds the S7 poller leg and the S7 webhook leg. |
| Run-sheet step | S7 (a) poller leg: Zeke turns the BCBA entry and refresh workflows **off**; tick alone; then `medicaid_id__ny` → "AZTNY010C" while ticked; then untick + "AZTNY010U"; workflows back on. Approval line: "Zeke at step (workflow switches)". The R1c BCBA is linked, its updates box was ticked at S3c-0b, and the poller is back on `0 */5 * * * *` after S4. |
| Ledger | Poller cells: BCBA-027 = "R1c-WD (S7 poller leg: checklist tick alone, webhooks off), R1c-WD (S5a), BR10". BCBA-034 = "R1c-WD (S7 poller leg: `medicaid_id__ny` edit while ticked …), BR10". |
| Code: poller finds a tick | `intakePollerWorkflow.mjs:198-214` searches linked records by `hs_lastmodifieddate`. A checklist tick moves it, so it is queued as `employeePoller`. |
| Code: tick alone | The checklist is not in the compared state, so `unchanged` is true (`employeeSyncWorkflow.mjs:1014-1015`). The last status is `waiting`, not `success`, so the CR GET runs (`:1071`). `linkedEmployeeIdentity` returns `holdsTemporary && checklistIsTicked` → `error` CHECKLIST_STILL_TEMPORARY with `sendUpdate: true` (`syncDecisions.mjs:47-48`). The run then reaches `finishUnchanged` (`:1127`): outcome `noop`, the GET only, and the HubSpot status written because it is not yet shown. **Matches** the expected "noop, CR GET only, HS `error`". |
| Code: edit while ticked | `medicaid_id__ny` is BCBA metadata (`buildEmployeePayload.mjs:328-330`), so `changedFields` > 0 and the run goes to `upsertEmployee`. The status is the identity status, `error` (`:1206-1212`). **Matches** "metadata 200, HS `error` kept, External System ID unchanged" ("the update is still sent"). |
| Code: untick + edit | `waiting` REPLACE_TEMPORARY_ID (`syncDecisions.mjs:40-45`), metadata 200. **Matches.** |

Strict observation (not a gap): BCBA-027's `workday_id` half has no pending-build run with the webhooks off. The S4 change is a webhook run, and U-24 in S6a runs with the workflows on. The poller detects any change by `hs_lastmodifieddate`, so the checklist leg proves the same poller mechanism.

**The other findings, checked in the files:**

| Finding | Status | Where checked |
|---|---|---|
| G2 | Fixed | Above |
| E1 (build note L86) | **Not applied.** The side note is outside the edit list. Cosmetic; carry it over. | Apply log section 10 |
| E10 | Fixed: UW-1 and UW-3 read "absent, blank or sendable go on; stop only on NOT SENDABLE"; stop rule 14 matches | Matrix UW-1, UW-3; run sheet L75 |
| C-1 | Fixed: the N1 header reads "Build pending (SU-1): N1 fix + SSN guard" | Matrix L675 |
| C-6 | Fixed: LBL-083 Webhook = R1F-5; Poller = G-2, R3-13d | Ledger |
| X-3 | Handled differently: TRG-084 is BLOCKED (decision 2) instead of writing the master 4.10 check. **Valid as BLOCKED.** | Ledger BLOCKED table; run sheet decision 2 |
| Slice 08 (a) and (b) | Fixed: GC-102 Status is `PLANNED` (equals slice 08). S0 says SU-5 does not prove GC-059 (L97, L109). | Ledger; run sheet |
| Decision 10 wording | Fixed (run sheet section 7 item 10) | Run sheet |
| CASE-162 `signalOnly` citation; BT-041 / TRG-273 / TRG-301 test citations | Fixed (`duplicateSafety.test.mjs:410`, `hubspotWebhook.test.mjs:155`, `stage1CreateIdentity.test.mjs:374`) | Ledger |
| 19 NY cells | Fixed: by script, 0 state-dependent cells cite only old rows | Check 3 script |
| CASE-194, BT-024, BT-066 Webhook cells (G-1); TRG-048 (R1c-WD, R2-14) | Fixed | Ledger |
| TRG-018, TRG-033 Poller cells + R1c-WD (S5a) | Fixed | Ledger |
| S3c-0 daily sweep; S4 edit window; P-5b blocks S3a | Fixed | Run sheet L46, L83, L162-165, S4 |
| EV1 (a checklist tick alone is `noop`) | Fixed: stop rule 16; R2-14 push 2 pairs the tick with `apartment__work`; X04-4 expects `noop` with no write (status already shown). Code-confirmed above. | Run sheet L77, S7 |
| EV2 (S8-4) | Fixed: U-43 is written by the hh:00 `intakePoller` run, and the R1c BCBA is re-checked at hh:00 | Matrix S8-4; run sheet S4 |
| R1c-WD S4 warning | Fixed. The code logs it only when the IDs differ **and** `identity.sendUpdate` is true (`employeeSyncWorkflow.mjs:1106-1114`), and both hold here. | Matrix; run sheet S4 |
| BCBA-060 / BT-145 | Both DOCUMENTATION (decision 15) | Ledger |
| Six "receiver S9" notes | Fixed: 0 left; S8-3 says S0-D | Ledger; matrix |
| R5 (L1 runs), R6 (Approval lines S5-S8, S10), R7 (latitude / longitude), O-a, O-b (TRG-279 Poller), O-c (N1 Poller cells name rows), O-d | Fixed | Run sheet; ledger |

**Tally.** Every re-check 2 finding is fixed in the files, except E1 (a side note outside the edit list). X-3 is resolved as BLOCKED rather than by writing the check. Of the 7 carry-overs: 5 are fixed, E1 is open (cosmetic), and X-3 is resolved as BLOCKED.

## Check 2. Mechanical integrity (all by script)

| Check | Result |
|---|---|
| Slice IDs | All **1,277** slice 01-07 requirement rows (01: 181, 02: 209, 03: 177, 04: 156, 05: 118 after its 9 section-header rows are removed, 06: 85, 07: 351) appear **exactly once**, in slice order. There are no duplicates. |
| IDs not in a slice | 5: N1-EMP, N1-CLI, N1-SSN (declared as added) and GC-059, GC-102 (real slice 08 rows). **None invented.** |
| Status vs slice | 0 mismatches over 1,282 lines (qualifiers stripped; GC rows against slice 08). |
| Totals | Class counts recomputed from the lines: 889 / 155 / 33 / 20 / 32 / 107 / 0 / 7 / 39 / 0. These equal the Totals table, every per-slice row and the gap statement. |
| Lists | The BLOCKED-by-cause table holds 39 distinct IDs, equal to the BLOCKED lines, and each cause count equals its list. Each "Named exceptions" list equals its class column. |
| COVERED lines | All 889 have both path cells filled. 120 of those cells are "path n/a". |
| Cited rows exist | All 304 distinct row tokens in the NY, CO, NJ, Webhook and Poller cells exist in `sandbox-test-matrix.md`. |
| Cited rows run by a step | 80 cited tokens are not named in a run-sheet step. They fall into four groups: field rows (B, BL, C, CL, T, TL), run by `check-cr-record.mjs` at each create and U1 step (accepted); U-02 and U-03, which are inside "U-01 to U-04"; BR rows, run through `round-1-log.md` line numbers in S4, S5 and S7 (mapped in check 3); and the old-build rows R1-1, R1-2, R1-3, R4-1, R4-2, R-WD and R1-WD, which **are not run**. The last group is check 3. |
| Run-sheet totals | Pushes 2+1+1+7+4+6+2+4+2+1+2+1 = **33**. CR calls by step sum to **1,935**. Hours sum to **12.25**. New CR records **18**. All equal the claims. Nit: S7 counts the R1c-WD poller leg as 1 push, but it needs three poll cycles (tick, edit, untick). Counted by cycle, S7 is 6. The CR calls and hours already allow for this. |
| `node --check` | **10 of 10 pass:** the 9 `scripts/sandbox/*.mjs` (check-cr-l1-l3, check-cr-record, check-cr-remaining-sendback, check-cr-sendback-risks, check-cr-unmapped-fields, create-test-records, prod-review-reads, purge-dead-letters, read-case-associations) and `scripts/check-triggers.mjs`. `create-test-records.mjs:132` holds `10: { bt1: "6029417", bcbaLater: "7741953" }`. |

## Check 3. The 123 cells that cite only 2026-11-23-era rows

**Reproduced.**
- With old rows = R1-1, R1-2, R1-3, R4-1, R4-2, R-WD, R1-WD and every BR row, the script finds **102 state cells** (NY 95, CO 3, NJ 4; all "not state-dependent") and **21 path cells** (Webhook 11, Poller 10).
- Those 123 cells sit on **106 distinct lines**. The worker's counts are right.
- One cell is not old: TRG-085's NY cell is BR4-P, a pending-build row run in S3c.

**What the pending build changes (by file and function).** This key is used in the table below.
- **K-CREATE.** Every create:
  - the two-gate eligibility (`syncEligibility.mjs` `decide`, `gateProperties`; both workers);
  - the 7-digit Workday ID check (`employeeSyncWorkflow.mjs` + `syncDecisions.mjs` `workdayIdIsValid`);
  - the employee date of birth, now `readTextDate` on `date_of_birth` for the BCBA and the BT/RBT (`buildEmployeePayload.mjs`);
  - the Case state fallback (`fieldFormats.mjs` `readCaseStateCode`; `buildClientPayload.mjs`);
  - the client metadata (`buildClientMetadata.mjs`, 478 lines).
- **K-UPD.** Every linked update:
  - the update body built from the CR read, with no PUT when CR already holds every mapped value (`centralReachClient.mjs` `updateEmployeeByContactId`, `createOrUpdateClient`; `mappedState.mjs` `updateBodyFromRead`, `mappedKeysMatchRead`);
  - a new client GET before every client update;
  - the SSN guard and the date-of-birth guard;
  - `heldEmployeeContact`;
  - the client failure path `inProgressAsBefore`;
  - omitted-field hashes (`UNSETTLED_FIELD_HASH`);
  - the eligibility change above.
- **K-STAFF.** The Case staff roles are extended to Supervising, Sub and Outgoing roles plus the Grad Permit holder (`clientSyncInputs.mjs` `BCBA_ROLES`, `BT_RBT_ROLES`, `readGradPermitSupervisors`; `buildClientMetadata.mjs`).
- **K-LBLRETRY.** The first retry of an unconfirmed label POST now waits 150 s (`retry.mjs` `labelPostUnconfirmedError`, item 12).
- **K-POLL.** The poller and daily-sweep search groups now carry a gate per path (`intakePollerWorkflow.mjs` `buildFilterGroups`).

**Unchanged (class (a) reasons):**
- **A-OBJ.** Object type IDs, API paths and the pipeline: the `config.mjs` diff touches only association IDs and gate settings, and `hubspotClient.mjs` is unchanged.
- **A-HS.** The HubSpot workflow triggers and the webhook intake: `src/functions/*` and `src/lib/hubspotWebhook.mjs` are unchanged.
- **A-LBL.** Label mapping and the label sender: the `buildClientMetadata.mjs` and `buildEmployeePayload.mjs` diffs change no label line, and `LABEL_POST_WINDOW` is still 150 s.
- **A-DATA.** Test-data and process rules: no `src/` code is involved.

**Result.**

| Class | Cells | Lines | Meaning |
|---|---|---|---|
| (a) proof still valid, code untouched | 45 | 39 | 27 of these lines cite a real 2026-11-23 run. The other 12 cite BR rows that run again anyway. Every (a) line also has a pending-build row, so even these need no exception once re-cited. |
| (b) not valid, true gap | **0** | **0** | — |
| (c) code changed, covered by a pending-build row | 78 | 67 | Re-cite the named row. 13 lines cite a real 2026-11-23 run (list in the verdict). 54 cite a BR rule row that runs again on the pending build: BR12 in S4 old lines 1-2 and S5a old lines 3-4; BR5 in S4 lines 19-20 and S7 lines 75-76; BR3 and BR14 in S4 line 1, G-1 and U-43; BR17 in S5e and S5f lines 60-62; BR18 in U-15, S8-1 and S8-2. |

**Corrections to the worker's framing.**
- 66 of the 106 lines cite BR rows, not 2026-11-23 runs. Most BR rows have no 2026-11-23 result in the matrix (BR5, BR12, BR17 and BR18 are empty), and the run sheet runs them on the pending build.
- Four Poller cells ("BR18 (status flip)": TRG-191, TRG-200, TRG-201, TRG-223) rest on X07b-3b, which is **BLOCKED** (P-10). Re-cite them to R2-13 (S5c: `staffing_status` blank → Staffed 1156746 removed, by `intakePoller`, webhooks off) and R3-8 (S5c: Warm → Cold, by the poller).
- CASE-104's Poller cell (BR17, BR18) runs in S5e, where the Case refresh workflow is **on**, so it is a webhook leg. Re-cite it to U-10 (S5a: 247 → 253 on the same BCBA, poller) and U-11 (S5b).

**The same scan, widened to BLOCKED steps** (cells whose only rows are old and/or blocked):

| Line, cell | Rests on | Fix (no new push) |
|---|---|---|
| TRG-042, TRG-052, Webhook | R4-2 (old) + S8-3 (BLOCKED) | Add R1c-2, R1c-3, R3b-2, R3b-3 (S3a webhook temporary-ID creates end `waiting`; `errors-retries-deadletters.kql` shows no retry and no dead-letter) |
| TRG-279, NY and Webhook | S8-3 | Add R1F-1 (S1, webhook, poller off: full update, then `noop`) |
| TRG-321, TRG-330, NY and Webhook | S8-3 only | **Reclass to BLOCKED** (S8-3 cause, P-11), or decide P-11 |
| TRG-191, TRG-200, TRG-201, TRG-223, Poller | BR18 status flip = X07b-3b | R2-13, R3-8 (S5c) |
| CLB-013, NJ | R2-24 (= X07b-3b) | U-16 (S5c), R2-13 (not state-dependent) |
| CLB-040, CO and Poller | R2-24, BR18 | R2-13 (S5c) |
| LBL-026, Poller | U-46 (P-8) | "generic: WD-3 (S5a, BCBA label removal by `employeePoller`)", or BLOCKED with LBL-082 |
| TRG-120, NY | BR15 | U-42 |

**The number for the client.**
- 106 lines rely on a 2026-11-23-era row for at least one state or path as written. 40 of them cite a real 2026-11-23 run.
- After the re-citation above, **0** lines rely on the old build.
- If the ledger is not re-cited, the class "proven on the previous build, code unchanged" holds **27 lines** for the client to approve or reject. The 13 class (c) lines with real 2026-11-23 runs cannot be approved under that class.

**Per-cell list (123 cells).** Codes refer to the key above.

| Line | Cell | Cites | Class | Code path, 655b385 → 3a02f26 | Pending-build row(s) to cite |
|---|---|---|---|---|---|
| BCBA-008 | NY | not state-dependent: BR1, R1-2 | (c) | K-CREATE | R1b-2, R1c-2, R2b-2, R3-3, R3b-2 |
| BCBA-162 | NY | not state-dependent: BR1, R1-2 | (c) | K-CREATE | R1b-2, R1c-2, R2b-2, R3-3, R3b-2 |
| BT-002 | NY | not state-dependent: BR20 | (a) | A-DATA | R1b-3, R1c-3, R2b-3, R3-6, R3b-3 |
| BT-006 | NY | not state-dependent: R1-3 | (c) | K-CREATE | R1b-3, R1c-3, R2b-3, R3b-3 |
| BT-008 | NY | not state-dependent: R1-3 | (c) | K-CREATE | R1b-3, R1c-3, R2b-3, R3b-3 |
| BT-015 | NY | not state-dependent: R1-3 | (c) | K-CREATE | R1b-3, R1c-3, R2-23f, R2b-3, R3b-3 |
| BT-038 | NY | not state-dependent: BR9 | (c) | K-UPD | R1b-3, R1c-3, R2b-3, R3-6, R3b-3 |
| BT-040 | NY | not state-dependent: BR13 | (c) | K-UPD | R1c-3, R3b-3, U-42 |
| BT-042 | NY | not state-dependent: BR13 | (c) | K-UPD | R1b-3, R1c-3, R2b-3, R3-6, R3b-3 |
| BT-043 | NY | not state-dependent: BR21 | (c) | K-UPD | U-30, U-31 |
| BT-054 | NY | not state-dependent: BR1 | (c) | K-CREATE | R1b-3, R1c-3, R2b-3, R3-6, R3b-3 |
| BT-056 | NY | not state-dependent: BR12 | (c) | K-UPD | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); U-02 |
| BT-056 | Poller | BR12 | (c) | K-UPD | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); U-02 |
| BT-057 | NY | not state-dependent: BR12 | (c) | K-UPD | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); U-02 |
| BT-057 | Poller | BR12 | (c) | K-UPD | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); U-02 |
| BT-060 | NY | not state-dependent: BR12 | (c) | K-UPD | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); U-02, U-35 |
| BT-062 | NY | not state-dependent: R1-3 | (a) | A-OBJ | R1b-3, R1c-3, R2b-3, R3-6, R3b-3 |
| BT-063 | NY | not state-dependent: R1-3 | (a) | A-HS | R1c-3, R3b-3, U-02 |
| BT-067 | NY | not state-dependent: BR3 | (c) | K-UPD | BR3/BR14 re-run: old line 1 (S4); G-1 (S3a); U-02, U-43 |
| BT-097 | NY | not state-dependent: BR16 | (c) | K-UPD | R3-19, R3-9, U-02, U2-5 |
| CASE-020 | NY | not state-dependent: R1-1 | (a) | A-OBJ | R1b-1, R1c-1, R2-1, R2b-1, R3-1, R3b-1 |
| CASE-033 | NY | not state-dependent: BR9 | (c) | K-UPD | R1b-1, R1c-1, R2b-1, R3-1, R3b-1, U-01, U-05 |
| CASE-036 | NY | not state-dependent: BR13, BR15 | (c) | K-UPD | R1b-1, R1c-1, R2b-1, R3-1, R3b-1, U-01, U-05 |
| CASE-038 | NY | not state-dependent: BR13 | (c) | K-UPD | R1b-1, R1c-1, R2b-1, R3-1, R3b-1, U-01, U-05 |
| CASE-104 | NY | not state-dependent: BR17 (relabel) | (c) | K-STAFF | BR17 relabel re-run S5e (lines 60-61); U-10 (S5a) |
| CASE-104 | Poller | BR17, BR18 | (c) | K-STAFF | U-10 (S5a), U-11 (S5b) |
| CLB-022 | NJ | not state-dependent: R1-1 | (a) | A-LBL | CL4, R1c-1, R2-10, R2-5, R3b-1 |
| CLB-040 | NJ | not state-dependent: R1-1 | (a) | A-LBL | CL4, R1c-1, R2-24, R3b-1 |
| CLB-114 | NY | not state-dependent: BR19 | (a) | A-LBL | U-01, U-05 |
| CLB-115 | NY | not state-dependent: BR19 | (c) | K-LBLRETRY | R1b-1, R1c-1, R2b-1, R3-1, R3b-1 |
| CLB-116 | NY | not state-dependent: BR19 | (a) | A-LBL | R1c-1, R3b-1, U-43 |
| CLB-121 | NY | not state-dependent: R1-1 | (a) | A-LBL | R1b-1, R1c-1, R2b-1, R3-1, R3b-1 |
| CLB-134 | NY | not state-dependent: BR14 (webhook and p | (c) | K-UPD | BR14 re-run: old line 1 (S4); U-43 (S4); U-43 |
| LBL-016 | CO | not state-dependent: R1-2 | (a) | A-LBL | BL4, R1b-2, R1c-2, R2b-2, R3-3, R3b-2 |
| LBL-020 | NJ | not state-dependent: R1-2 | (a) | A-LBL | BL4, R1c-2, R2-21, R3b-2 |
| LBL-038 | CO | not state-dependent: R1-2 | (a) | A-LBL | BL7, R1c-2, R3b-2, WD-3 |
| LBL-038 | NJ | not state-dependent: R1-2 | (a) | A-LBL | BL7, R1c-2, R3b-2, WD-3 |
| LBL-042 | CO | not state-dependent: R1-2 | (a) | A-LBL | B10, R1b-2, R1c-2, R2b-2, R3-3, R3b-2 |
| LBL-073 | NY | not state-dependent: BR19 | (c) | K-LBLRETRY | R1b-2, R1c-2, R2b-2, R3-3, R3b-2 |
| LBL-076 | NY | not state-dependent: BR3 | (c) | K-UPD | BR3/BR14 re-run: old line 1 (S4); G-1 (S3a); G-1, U-43 |
| LBL-083 | NY | not state-dependent: R4-1 | (a) | A-LBL | G-2, R1F-5, R3-13d |
| OBJ-001 | NY | not state-dependent: R1-1 | (a) | A-OBJ | R1b-1, R1c-1, R2-1, R2b-1, R3-1, R3b-1, U-05 |
| OBJ-003 | NY | not state-dependent: R1-1 | (a) | A-OBJ | R1b-1, R1c-1, R2-1, R2b-1, R3-1, R3b-1, U-01, U-05 |
| OBJ-004 | NY | not state-dependent: R1-1 | (a) | A-OBJ | R1b-1, R1c-1, R2-1, R2b-1, R3-1, R3b-1, U-01, U-05 |
| OBJ-007 | NY | not state-dependent: R1-1 | (a) | A-OBJ | R1b-1, R1c-1, R2-1, R2b-1, R3-1, R3b-1 |
| OBJ-018 | NY | not state-dependent: R1-2 | (a) | A-OBJ | R1b-2, R1c-2, R2-2, R2b-2, R3-3, R3b-2, U-03, U-23 |
| OBJ-020 | NY | not state-dependent: R1-2 | (a) | A-OBJ | R1b-2, R1c-2, R2-2, R2b-2, R3-3, R3b-2, U-03, U-23 |
| OBJ-024 | NY | not state-dependent: R1-3 | (a) | A-OBJ | R1b-3, R1c-3, R2-3, R2b-3, R3-6, R3b-3, U-02, U-36 |
| OBJ-026 | NY | not state-dependent: R1-3 | (a) | A-OBJ | R1b-3, R1c-3, R2-3, R2b-3, R3-6, R3b-3, U-02, U-36 |
| STF-002 | NY | not state-dependent: BR17 | (c) | K-STAFF | BR17 re-run: old lines 60-62 (S5e/S5f); U-43, X01-2 |
| STF-003 | NY | not state-dependent: BR17 | (c) | K-STAFF | BR17 re-run: old lines 60-62 (S5e/S5f); U-43, X01-2 |
| STF-005 | NY | not state-dependent: BR17 | (c) | K-STAFF | BR17 re-run: old lines 60-62 (S5e/S5f); U-43, X01-2 |
| STF-080 | NY | not state-dependent: BR17 | (c) | K-STAFF | BR17 re-run: old lines 60-62 (S5e/S5f); U-06, U-43, X01-2 |
| STF-081 | NY | not state-dependent: BR17 | (c) | K-STAFF | BR17 re-run: old lines 60-62 (S5e/S5f); U-43, X01-2 |
| TRG-003 | NY | not state-dependent: R1-1 | (a) | A-DATA | R1b-1, R2-1, R2b-1, R3-1, R3b-1 |
| TRG-005 | NY | not state-dependent: BR20 | (a) | A-DATA | R1b-1, R2-1, R2b-1, R3-1, R3b-1 |
| TRG-006 | NY | not state-dependent: BR20 | (a) | A-DATA | S3a / S3c creates (rounds 5-10 names hold "Azure Test" + round) |
| TRG-007 | NY | not state-dependent: BR20 | (a) | A-DATA | S3a / S3c creates (rounds 5-10) |
| TRG-012 | NY | not state-dependent: R4-1 | (a) | A-DATA | SU-9 (S0) |
| TRG-013 | NY | not state-dependent: R4-2 | (a) | A-DATA | R1b-2, R1c-2, R1c-3, R2b-2, R3-3, R3b-2, R3b-3 |
| TRG-026 | NY | not state-dependent: R4-1 | (c) | K-CREATE | R2-2, X07a-2 |
| TRG-028 | NY | not state-dependent: R4-1 | (c) | K-CREATE | R2-2, X07a-2 |
| TRG-029 | NY | not state-dependent: BR2 | (c) | K-CREATE | R1b-2, R1c-2, R1c-3, R2b-2, R3-3, R3b-2, R3b-3 |
| TRG-032 | NY | not state-dependent: BR2 | (c) | K-CREATE | R1b-2, R1c-2, R1c-3, R2b-2, R3-3, R3b-2, R3b-3 |
| TRG-041 | NY | not state-dependent: R4-2 | (c) | K-CREATE | R1b-2, R1c-2, R2b-2, R3-3, R3b-2 |
| TRG-042 | NY | not state-dependent: R4-2 | (c) | K-CREATE | R1b-2, R2b-2, R3-3, S8-3 |
| TRG-043 | NY | not state-dependent: BR9 | (c) | K-UPD | R1b-1, R2-1, R2b-1, R3-1, R3b-1 |
| TRG-046 | NY | not state-dependent: R4-2 | (c) | K-CREATE | R1b-2, R1c-2, R2b-2, R3-3, R3b-2, X07a-2 |
| TRG-052 | NY | not state-dependent: R4-2 | (c) | K-CREATE | R1b-2, R2b-2, R3-3, S8-3 |
| TRG-053 | NY | not state-dependent: BR10 | (c) | K-UPD | R2-2, R2-23d |
| TRG-066 | NY | not state-dependent: R4-1 | (c) | K-CREATE | R1b-2, R2-2, R2b-2, R3-3, X07a-2 |
| TRG-067 | NY | not state-dependent: BR1 | (c) | K-CREATE | R1b-2, R1b-3, R1c-2, R1c-3, R2-3, R2b-2, R2b-3, R3-3, R3-6, R3b-2, R3b-3 |
| TRG-085 | NY | not state-dependent: BR4-P | (c) | not old: BR4-P runs in S3c | BR4-P is itself a pending-build row (S3c); G-2 |
| TRG-105 | NY | not state-dependent: BR2 | (c) | K-CREATE | R1b-2, R1c-2, R1c-3, R2b-2, R3-3, R3b-2, R3b-3 |
| TRG-109 | NY | not state-dependent: BR5 | (c) | K-UPD | BR5 re-run: old lines 19-20 (S4), 75-76 (S7); U-23 (S5a); U-18, U-23, U-38 |
| TRG-116 | NY | not state-dependent: BR20 | (a) | A-DATA | SU-1 (S0-D) |
| TRG-120 | NY | not state-dependent: BR15 | (c) | K-UPD | U-42 |
| TRG-121b | NY | not state-dependent: BR9 | (c) | K-UPD | R1b-2, R2-1, R2b-2, R3-3, R3b-1 |
| TRG-121c | NY | not state-dependent: BR13 | (c) | K-UPD | R2-14, R3-5, U-34, U-39 |
| TRG-130 | NY | not state-dependent: BR12 | (c) | K-UPD | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller) |
| TRG-130 | Poller | BR12 | (c) | K-UPD | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller) |
| TRG-130 | Webhook | BR12 | (c) | K-UPD | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller) |
| TRG-131 | NY | not state-dependent: BR12 | (c) | K-UPD | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); U-28, U-35 |
| TRG-131 | Webhook | BR12 | (c) | K-UPD | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); U-28, U-35 |
| TRG-139 | NY | not state-dependent: BR3 | (c) | K-UPD | BR3/BR14 re-run: old line 1 (S4); G-1 (S3a); U-43 |
| TRG-139 | Webhook | BR3, BR12 | (c) | K-UPD | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); BR3/BR14 re-run: old line 1 (S4); G-1 (S3a); U-43 |
| TRG-150 | NY | not state-dependent: R1-1 | (a) | A-HS | R1c-1, R2-1, R3b-1 |
| TRG-154 | NY | not state-dependent: BR5 | (c) | K-UPD | BR5 re-run: old lines 19-20 (S4), 75-76 (S7); U-23 (S5a); R2-13, U-19 |
| TRG-157 | NY | not state-dependent: BR5 | (c) | K-UPD | BR5 re-run: old lines 19-20 (S4), 75-76 (S7); U-23 (S5a); U-18, U-23, U-38 |
| TRG-158 | NY | not state-dependent: BR12 | (c) | K-UPD | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); U-35 |
| TRG-158 | Webhook | BR12 | (c) | K-UPD | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); U-35 |
| TRG-160 | NY | not state-dependent: BR18 | (c) | K-STAFF | BR18: U-15 (S10 sweep), S8-1/S8-2; R2-24 |
| TRG-162 | NY | not state-dependent: BR18 | (c) | K-STAFF | BR18: U-15 (S10 sweep), S8-1/S8-2; S8-1 |
| TRG-163 | NY | not state-dependent: BR18 | (c) | K-STAFF | BR18: U-15 (S10 sweep), S8-1/S8-2; S8-2, U-15 |
| TRG-166 | NY | not state-dependent: BR7 | (c) | K-UPD | K4, U-29 |
| TRG-191 | Poller | BR18 (status flip) | (c) | K-POLL (and X07b-3b is BLOCKED, P-10) | R2-13 (S5c), R3-8 (S5c) |
| TRG-200 | Poller | BR18 (status flip) | (c) | K-POLL (and X07b-3b is BLOCKED, P-10) | R2-13 (S5c), R3-8 (S5c) |
| TRG-201 | Poller | BR18 (status flip) | (c) | K-POLL (and X07b-3b is BLOCKED, P-10) | R2-13 (S5c), R3-8 (S5c) |
| TRG-223 | Poller | BR18 (status flip) | (c) | K-POLL (and X07b-3b is BLOCKED, P-10) | R3-8 (S5c), R2-13 (S5c) |
| TRG-234 | NY | not state-dependent: BR12 | (a) | A-HS | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); U-38 |
| TRG-234 | Webhook | BR14 (duplicate signals), BR12 | (a) | A-HS | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); BR14 re-run: old line 1 (S4); U-43 (S4); U-38 |
| TRG-249 | NY | not state-dependent: R1-1 | (a) | A-HS | R1c-1, R2-1, R3-1, R3b-1 |
| TRG-252 | NY | not state-dependent: R1-3 | (a) | A-HS | R1c-3, R2-3, R3-6, R3b-3 |
| TRG-253 | NY | not state-dependent: BR12 | (a) | A-HS | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); U-38 |
| TRG-253 | Webhook | BR12 | (a) | A-HS | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); U-38 |
| TRG-254 | NY | not state-dependent: BR3 | (c) | K-UPD | BR3/BR14 re-run: old line 1 (S4); G-1 (S3a) |
| TRG-254 | Webhook | BR14 (duplicate signals) | (c) | K-UPD | BR14 re-run: old line 1 (S4); U-43 (S4) |
| TRG-255 | NY | not state-dependent: R1-2 | (a) | A-HS | R1c-2, R2-2, R3-3, R3b-2 |
| TRG-256 | NY | not state-dependent: BR5 | (a) | A-HS | BR5 re-run: old lines 19-20 (S4), 75-76 (S7); U-23 (S5a); U-23 |
| TRG-256 | Webhook | BR5 | (a) | A-HS | BR5 re-run: old lines 19-20 (S4), 75-76 (S7); U-23 (S5a); U-23 |
| TRG-262 | NY | not state-dependent: BR3 | (c) | K-UPD | BR3/BR14 re-run: old line 1 (S4); G-1 (S3a) |
| TRG-262 | Poller | BR14 (webhook and poller at once) | (c) | K-UPD | BR14 re-run: old line 1 (S4); U-43 (S4) |
| TRG-262 | Webhook | BR14 (duplicate signals) | (c) | K-UPD | BR14 re-run: old line 1 (S4); U-43 (S4) |
| TRG-265 | NY | not state-dependent: R1-1 | (a) | A-HS | R1c-1, R3b-1 |
| TRG-278 | NY | not state-dependent: BR17 | (c) | K-STAFF | BR17 re-run: old lines 60-62 (S5e/S5f); U-06, U-11 |
| TRG-290 | NY | not state-dependent: BR17, BR17 (relabel | (c) | K-STAFF | BR17 re-run: old lines 60-62 (S5e/S5f); U-06, U-11 |
| TRG-302 | NY | not state-dependent: BR2 | (c) | K-CREATE | R1b-2, R1c-2, R2b-2, R3-3, R3b-2 |
| TRG-311 | NY | not state-dependent: BR3 | (a) | A-HS | BR3/BR14 re-run: old line 1 (S4); G-1 (S3a) |
| TRG-311 | Webhook | BR14 (duplicate signals) | (a) | A-HS | BR14 re-run: old line 1 (S4); U-43 (S4) |
| TRG-319 | NY | not state-dependent: BR3 | (a) | A-HS | BR3/BR14 re-run: old line 1 (S4); G-1 (S3a) |
| TRG-319 | Webhook | BR14 (duplicate signals) | (a) | A-HS | BR14 re-run: old line 1 (S4); U-43 (S4) |
| TRG-320 | NY | not state-dependent: BR14 (webhook and p | (c) | K-UPD | BR14 re-run: old line 1 (S4); U-43 (S4); U-43 |
| TRG-321 | Poller | BR14 (webhook and poller at once) | (c) | K-UPD | BR14 re-run: old line 1 (S4); U-43 (S4); S8-3 |

## Check 4. BLOCKED lines and the exception classes

**BLOCKED: 39 in the ledger, 41 true (TRG-321 and TRG-330 added).**

| Cause | Count | Waits on | Who unblocks | Decided already, or a gap? |
|---|---|---|---|---|
| United Care / Sara / Danny answers | 9 | Client answers (BCBA-058, -059, -112, -194, BT-086, BT-143, CLB-050, TRG-019, TRG-065) | Danny, United Care | Not decided. External. Not a gap. |
| O-17 / D8 Care Coordinator target in CR | 4 | The CR employee field and target (`BUILD-PLAN.md:1039`, still open) | Zeke with United Care | Not decided. Not a gap. |
| N6 failures reports and waiting views (P-12) | 6 | Zeke builds the HubSpot views before S7 | Zeke | **Not a decision: set-up work Zeke can do now.** Not a gap. |
| S8-3 method and the email receiver (P-11; receiver at S0-D) | 6 → **8** | Zeke picks the forced-failure method (a recommended one exists, matrix S8-3) | Zeke | **Decidable now.** Not a gap. Unblocking it also returns TRG-321 and TRG-330 to COVERED. |
| Item 20 not built (sweep retry cap; P-1b) | 2 | A build (CLB-160, TRG-297); not in `3a02f26` | Build chat, on Zeke's word | A **build** gap in the tested commit, not a test-plan gap (decision 14) |
| Item 13 not built (GC-059) | 1 | Zeke's word (O-61, `BUILD-PLAN.md:1058`), then a build | Zeke, then the build chat | A build gap, not a test gap |
| 1 PM flip property and workflow (P-10) | 4 | Zeke names the BT 1 start-date property | Zeke | Decidable now. It also unblocks X07b-3b, which 4 COVERED Poller cells cited (re-cited above). |
| BT-151 Active Cases Sync (P-7) | 1 | Enrolment in the sandbox | Zeke | Decidable now |
| Open decisions RG D15 / H-Q6 / O-HS-JOURNAL | 3 | Zeke's rulings (TRG-285, TRG-322, TRG-323) | Zeke | Not decided |
| U-46 payor workflow present (P-8) | 1 | Zeke's word (LBL-082) | Zeke | Decidable now. If absent, LBL-082 becomes PRODUCTION-ONLY (matrix U-46). |
| O-51 / T9 BT/RBT personal email | 1 | Client answer (BT-146) | Danny | Not decided |
| Creates workflow not built; no stand-in check (TRG-084) | 1 | Zeke's decision 2: build it in the sandbox (then COVERED by S3c) or write the cutover check into master 4.10 | Zeke | Decidable now. Not a gap. |

None of the BLOCKED lines is really decided. The only one that was (BCBA-060) moved to DOCUMENTATION in apply-recheck-2. None is a test-plan gap. Two causes (item 20, item 13) are build gaps in the commit under test.

**Exception classes** (counts recomputed from the lines; membership not re-judged this pass, as in re-check 2):

| Class | Count | What it rests on | Who approves |
|---|---|---|---|
| OFFLINE-ONLY | 155 | A named offline test (the sandbox cannot set the case up) | Client, as a class |
| PRODUCTION-ONLY | 33 | A named cutover check (incl. N1-SSN; TRG-084 left for BLOCKED) | Client, as a class |
| PHASE-TWO | 20 | Zeke 2026-11-24: phase one is creates plus their updates | Decided (Zeke) |
| DEFERRED | 32 | NM / VA, master section 8 optional items, dated item 21 | Decided (Zeke) |
| RETIRED | 107 | A guide line or decision | Decided |
| DOCUMENTATION | 7 | A guide write only; BCBA-060 and BT-145 via O-1 (decision 15) | Zeke (guide) |
| "Proven on the previous build, code unchanged" | 27 if not re-cited; **0 after re-citation** | Check 3 class (a) | Client: approve or reject |
| "Not state-dependent" (convention) | 607 COVERED lines | One state cell for state-independent logic | Client: approve explicitly |
| "Path n/a" (convention) | 120 COVERED cells | A requirement with one path only | Client: approve explicitly |

## Findings (exact fixes; none adds a push)

1. **Re-cite the 13 code-changed old-run lines** (check 3, class (c)) to the pending-build rows already in their own path cells. For example: TRG-026, TRG-028, TRG-066 → R2-2 (S3a, Workday 3581246), X07a-2 / R3-6 (S3c, Workday 8146275), R1c-3 (S3a, Workday 6029417); BT-006 / BT-008 → R1c-3, R1b-3, R2b-3, R3b-3; TRG-053 → R2-2, R2-23d.
2. **Re-cite the 10 lines resting on a BLOCKED step** as listed in check 3.
3. **Reclass TRG-321 and TRG-330 to BLOCKED** (S8-3 cause: 6 → 8; COVERED 887; BLOCKED 41), or have Zeke decide P-11 first.
4. **Optional clarity re-cite of the 54 BR-cited class (c) lines and the 12 BR-cited class (a) lines.** Name the run-sheet step where each BR row runs again (S4 old lines 1-2 and 19-20; S5a lines 3-4; S5e/S5f lines 60-62; S7 lines 75-76; G-1; U-43). This is not a gap, because the rows do run on the pending build.
5. **BT-056 / TRG-130 Poller cell (strict observation).** S5a runs old lines 3 and 4 in one push. The poller run therefore sees `No- Made Inactive`, and no poller run sees `Yes - Generic`. The code takes one branch for any Entered value on a linked record (`syncEligibility.mjs` `decide`: `!linked && !entryIsYes` only), so this is not a gap. Exact fix at no cost: run old line 4 in S5a and old line 3 (plus one BT/RBT field) in S5b.
6. **Push count nit.** S7's R1c-WD poller leg is three poll cycles. Write "S7 4 pushes (6 poll cycles)", or count 35 pushes. The CR calls (1,935) and hours (12.25) already allow for it.
7. **E1 carry-over.** Correct `build-chat-2-field-wipe-fix-2026-11-24.md` L86 when that note is next touched (cosmetic).

## Assumptions

1. A BR row counts as run on the pending build when a run-sheet step runs its `round-1-log.md` line numbers or a retest row named in the BR row (S4: "old 1-2, 5-8, 10, 12, 15, 19-29, 31-55"; S5a: "old lines 3, 4, 9, 16"; S5e/S5f: 60-63; S7: 75-76). This is the re-check 1 and 2 rule.
2. "Code path untouched" (class (a)) is judged at file and function level from `git diff 655b385 3a02f26 -- src/`. A shared step that changed (eligibility, the update write) moves a line to (c) whenever that line's behaviour runs through it.
3. The "not state-dependent" reach count (about 400 of 607) is a heuristic: a row's state comes from the matrix State column, else from its prefix (R1 / U = NY, R2 = CO, R3 = NJ). Rows such as G-n, SU-n and X-n without a parsed state count as none.
4. OFFLINE-ONLY, PRODUCTION-ONLY, PHASE-TWO, DEFERRED and RETIRED membership was not re-judged here; only the counts and lists were checked.
