# Apply re-check 2 log (2026-11-24)

Applies every finding of `sandbox-coverage-recheck-2-2026-11-24.md` (the second independent re-check), including the 7 "partly fixed" items of the first re-check, plus the coordinator's additions (commit state, Function App name, L1 evidence, latitude / longitude). Offline: no live call, nothing run with `--write` (`node --check` only: all 9 sandbox scripts and `scripts/check-triggers.mjs` pass), no git write, `.env` and `local.settings.json` not opened.

Files changed: `sandbox-rounds/retest-run-sheet-2026-11-24.md`, `sandbox-test-matrix.md`, `sandbox-coverage-ledger-2026-11-24.md`, `SANDBOX-TEST-PLAN.md`. Changed lines carry "[apply-recheck-2]" (ledger, matrix) or "re-check 2" (run sheet). No script, KQL or round file needed a change (reason in section 1, "Scripts").

`cr-live-checks-remaining-2026-11-24.md` appeared while this pass ran; the run sheet, matrix, plan and ledger are aligned with it (section 1, "Coordinator additions").

## 1. Finding → change

### First re-check, the 7 partly fixed items (re-check 2 check 1)

| Finding | Change | Where |
|---|---|---|
| G2 (BCBA-034, BCBA-027 Poller cells) | Gap fix: R1c-WD **S7 poller leg** with the BCBA entry and refresh workflows off: tick alone → `employeePoller`, `noop`, HS `error` CHECKLIST_STILL_TEMPORARY (BCBA-027: the poller re-checks on a checklist change); then `medicaid_id__ny` → "AZTNY010C" while ticked → metadata 200 (BCBA-034: update still sent); untick + "AZTNY010U" → `waiting`. Webhook leg (b) gets the edit-while-ticked too ("AZTNY010W"). Both Poller cells cite "R1c-WD (S7 poller leg)". +1 push, about 15 CR calls (the re-check said about 10; three poll cycles at about 3 calls plus one `check-cr-record` read) | run sheet S7 (a)/(b), Rows, CR calls, Approval; matrix R1c-WD; ledger BCBA-027, BCBA-034 |
| E1 (build note L86) | **Not applied**: `build-chat-2-field-wipe-fix-2026-11-24.md` is a side-session note outside this pass's edit list. Correct L86 to `lookup 200, labelRead 200, metadata 200` when that note is next touched | — |
| E10 (SSN wording) | UW-1 and UW-3 now read "absent, blank or sendable go on; stop only on NOT SENDABLE (stop rule 14)"; run sheet stop rule 14 and S0 item 6 match | matrix UW-1, UW-3; run sheet stop rule 14, S0 item 6 |
| C-1 (matrix L675 header) | "BLOCKED until … deployed" → "Build pending (SU-1): N1 fix + SSN guard" (committed in `3a02f26`, not deployed) | matrix N1 section header |
| C-6 (LBL-083) | G-2 (S3c-0b) moved from the Webhook cell to the Poller cell; R1F-5 stays the webhook proof | ledger LBL-083 |
| X-3 (TRG-084 stand-in) | Per the coordinator: TRG-084 **BLOCKED** on "creates workflow not built; Zeke decides sandbox build vs a named cutover check" (not PRODUCTION-ONLY, and the check is not written into master 4.10: master is outside the edit list and the decision is Zeke's) | ledger TRG-084, BLOCKED table (new cause row); run sheet P-5, S11, decision 2; matrix BR4-P; plan |
| Slice 08 (a) GC-102 Status | Status cell → `PLANNED` | ledger GC-102 |
| Slice 08 (b) S0 claims GC-059 | S0 item 1 now says SU-5 does **not** prove GC-059; GC-059 removed from S0 Rows; "GC-059 only once item 13 is built: SU-5 re-run after S0-D" | run sheet S0; matrix GC-059 row |

### First re-check, other items re-judged in re-check 2

| Finding | Change | Where |
|---|---|---|
| Decision 10 wrong reason | Re-worded: "option (a) works only if test employee 5338681's External System ID is 7 digits (one shape-only GET tells); otherwise the offline test stands"; states that 5338681 **is** a test record. The wrong sentence also sits in `apply-recheck-log-2026-11-24.md` L203, outside the edit list: **not edited there** | run sheet decision 10; matrix X07a-10 |
| CASE-162 | Note also cites `stageP1PropertyLists.test.mjs:85` (`signalOnly`) | ledger CASE-162 |
| BT-113, TRG-070 / TRG-305 OFFLINE-ONLY, GC-059 BLOCKED | Judged valid; no change beyond decision 10 | — |
| Paraphrased test titles (BT-041, TRG-273, TRG-301) | Notes now cite file:line with the exact title (`duplicateSafety.test.mjs:410`; `hubspotWebhook.test.mjs:155`, the nearest 503 test; `stage1CreateIdentity.test.mjs:374`, `:393`) | ledger |

### Re-check 2 checks 2-7 and the strict observations

| Finding | Change | Where |
|---|---|---|
| Check 2: 19 NY cells citing only old-build rows | Added the pending-build NY creates to each NY cell: API-015, CASE-021, CLB-052, CLB-119, TRG-008, TRG-098, TRG-173, TRG-250 (+R1c-1, R1b-1); BCBA-004, BCBA-166, BCBA-168, TRG-099 (+R1c-2, R1b-2); API-017, BT-001, BT-003, TRG-100, TRG-181 (+R1c-3, R1b-3); TRG-002 (+R1c-1..3, R1b-1..3); TRG-097 (+R1c-1..3 only: webhook-sender rule). BT-003 Webhook cell + R1c-3 | ledger |
| Check 2: CASE-194, BT-024, BT-066 Webhook cells (BR3 only) | + G-1 (S3a). G-1 row and run sheet S3a now state the second webhook of a create ends `SYNC_IN_PROGRESS` while the lease is held, or `skipped gate: update` after the link is written; never a second create (the re-check's "ends SYNC_IN_PROGRESS" alone is not guaranteed by timing). BT-024 / BT-066 state cells + G-1 | ledger; matrix G-1; run sheet S3a |
| Check 2: TRG-048 Webhook cell (BR10 only) | + R1c-WD (S4), R2-14a, R2-14 (S4); state cell + R1c-WD | ledger TRG-048 |
| Check 3: TRG-018, TRG-033 Poller cells | + R1c-WD (S5a) | ledger |
| Check 3: S3c-0 "not queued" vs the daily sweep | S3c-0 now expects `dailySweep` runs of the S3a-2 records (and the linked R1 Case) to end `skipped gate: update`; "not queued" applies to `intakePoller` / `employeePoller` only | run sheet S3c-0 |
| Check 3: LBL-085 fallback | Note names the fallback: OFFLINE-ONLY on `stage7TwoGates.test.mjs:435`, `:464` and `stage7RecordGateEveryPath.test.mjs` if no label POST is unconfirmed; recorded in S11 | ledger LBL-085 |
| Check 3: S4 timing risk | Path rule and S4: every S4 edit between hh:00 and hh:45, only U-43 near hh:00; an edit written by a poller run is repeated in the next window | run sheet path rules, S4; matrix S8-4 |
| Check 4 EV1 (checklist tick alone) | Code read: the checklist is not in the compared state; with no other change the run reaches `finishUnchanged` (`src/workflows/employeeSyncWorkflow.mjs:1020-1063`, called at `:1126` after the CR GET at `:1071` because the last status is not `success`): outcome `noop`, HubSpot status written (`error` CHECKLIST_STILL_TEMPORARY via `linkedEmployeeIdentity`, `src/lib/syncDecisions.mjs:47-48`; `waiting` on an untick). Rows that tick alone and must prove a write now pair the tick with a field edit **made after** the tick run (so the tick's own webhook / poll proof is not confounded): R1c-WD S7 (both legs), R2-14 S7 push 2 (`apartment__work` → "Suite 2 S7T"; BT-019). Untick and Medicaid-only legs stay alone (they prove a status, not a write) and now expect `noop`. New stop rule 16. U-25, U-31, U-37 unchanged: each also changes `workday_id`, a compared field | run sheet stop rule 16, S7; matrix R1c-WD, R2-14, X04-1, X04-4, X07a-3, WD-1; ledger BCBA-034, BT-019, TRG-055, BT-152, TRG-182, BT-013, TRG-058 |
| Check 4 EV2 (S8-4 timing only) | S8-4 expects U-43 written by the hh:00 `intakePoller` run and the R1c BCBA re-checked at hh:00 (`employeePoller`, `waiting`, `noop`); BCBA-028 Poller cell cites it plus R1c-WD (S5a) | matrix S8-4; run sheet S4 Expected; ledger BCBA-028 |
| Check 4 EV3-EV5 | = E10, C-1, slice 08 (b) above | — |
| Check 4: R1c-WD S4 warning | S4 expected adds "HubSpot workday_id differs from the Central Reach External System ID." (`employeeSyncWorkflow.mjs:1107-1114`; `centralReachClient.mjs:598-601`) | run sheet S4; matrix R1c-WD |
| Check 5 / 6: BCBA-060 vs BT-145 | One answer: both **DOCUMENTATION**. Reason: the same question ("does anything read the temporary External System ID?") is answered by O-1, closed by Zeke ("the temporary ID is the HubSpot record ID and nothing reads it", decision 22, BUILD-PLAN closed-items table); no behaviour to test, only the guide write remains. Decision 15 lets Zeke send both back to BLOCKED together | ledger BCBA-060, BT-145, BLOCKED table (United Care 10 → 9), DOCUMENTATION 6 → 7 |
| Check 6: six stale "email receiver S9" notes | → "S0-D" on API-033, CASE-198, BT-138, TRG-171, TRG-295, TRG-296; matrix S8-3 row too | ledger; matrix S8-3 |
| Check 7 R1 | = slice 08 (b) | — |
| Check 7 R2 (P-5b Blocks) | "S3a, S3a-2, S3c-0b" | run sheet P-5b |
| Check 7 R3 | = S4 timing | — |
| Check 7 R4 | = S3c-0 sweep clarity | — |
| Check 7 R5 (`check-cr-l1-l3.mjs --write` has no step) | S0 item 6 records the runs already done as evidence (employee 5338681 PASS; client 5384589 with a primary payor PASS; then the remaining-checks client run PASS) and schedules only what remains: the employee pay-list run, which cannot run until Zeke names a pay type / pay code (P-17, decision 16) | run sheet S0 item 6, P-6, P-17, decision 7, 16; matrix UW-5 |
| Check 7 R6 (Approval lines) | "Zeke at step (workflow switches)" added to S5, S6, S8, S10, and S7 (new switch) | run sheet |
| Check 7 R7 (latitude / longitude) | Scheduled: S0 item 8 records the PASS from `cr-live-checks-remaining-2026-11-24.md`; 5384589 now holds both keys, so the R1 Case UW-2 save / compare (S0, S1, S2) proves the pipeline echo; S3a `--keys` + `--unmapped save` on the new R2 client, compare after S4 and S5a | run sheet S0, S3a, S4, S5, P-16, decision 12; matrix UW-2 |
| O-a (poller proofs in webhooks-on windows) | Path rule amended (run sheet section 4 and matrix "Path"): a poller `source` in a webhooks-on window counts; record the first-run `source`; if the webhook ran first, repeat the edit with the webhooks off. TRG-125 / TRG-127 notes point to it | run sheet; matrix; ledger |
| O-b (TRG-279) | Poller cell → R2-23b, R2-23d, R2-23f (S3c-0b), R1F-1 | ledger |
| O-c (N1 Poller cells were reasons) | N1-EMP: `--unmapped compare` on R1 BT/RBT 1 after S5c (U-38) and R1 BCBA after S8b (U2-7b); N1-CLI: R2 Case after S5a (GS-1 b). Markers now stay until S13 (S2 text changed) | ledger N1-EMP, N1-CLI; matrix UW-1, UW-2; run sheet S2, S5, S8 |
| O-d (N1-CLI depends on P-6 / R7) | Settled by the L1 addendum and the remaining-checks file (every client list and both coordinates PASS); N1-EMP gets the new stop-before-launch condition (pay lists, decision 16) | ledger N1-CLI, N1-EMP |
| Extra (same rule as check 2) | State cells "not state-dependent: BR10" on BCBA-025, BCBA-028, TRG-034, TRG-045, TRG-054 + R1c-WD; BCBA-025 path cells + R1c-WD (S4 / S5a) | ledger |
| Not re-cited | 102 state cells (95 NY, 3 CO, 4 NJ; all "not state-dependent") and 21 path cells (BR5, BR12, BR14, BR17, BR18: R1-U1 rows that the S4 / S5 old lines re-run) still name only 2026-11-23 rows (script count). Re-check 2 accepted them by its rule (a line fails only where an old-build row is the only proof in a path cell or a state-dependent NY cell, and BR rows count when a round-1-log line in S4 / S5 re-runs them). Mechanical re-citing was not done: R1-3 → R1c-3 is not equivalent (R1c-3 is a Workday-filled create), so it needs judgement per line | ledger header paragraph |

### Coordinator additions

| Item | Change | Where |
|---|---|---|
| Build committed (`3a02f26`, `fcb300e`), not pushed or deployed | P-1 marked done with that wording; P-1b now "item 20, SG-1, SG-2 to build before the production cutover"; SU-1 row; critical path step 1; ledger caveat and item 20 cause; decision 14 (tested vs cutover build) | run sheet; matrix SU-1; ledger; plan |
| Function App `centralreachserverless` | P-15 "README deploy command corrected" (`README.md:57` says `centralreachfunction`), owner builder chat; S0-D notes the right name | run sheet P-15, S0-D; plan |
| L1 already run today | Recorded as done evidence in S0 item 6, P-6, decision 7, UW-5 | run sheet; matrix |
| Latitude / longitude worker | `cr-live-checks-remaining-2026-11-24.md` exists: PASS; aligned (P-16 done, decision 12 = Zeke's call on the resting test values, clear by hand only after S13) | run sheet; matrix; plan; ledger N1-CLI |

### Scripts, KQL, round files

No change needed. `check-cr-record.mjs --keys` and `--unmapped save | compare` already work on any round and CR ID (baseline per CR ID in the OS temp folder), so the R7 and O-c legs need no code. `create-test-records.mjs` already holds `WORKDAY_ROUNDS[10]` (6029417, 7741953). The KQL files already give `source`, `pathProof` and the `gate` column the new expectations read. The round JSON files hold HubSpot IDs only.

## 2. Final counts by class (recomputed from the 1,282 ledger lines)

| Class | Before (apply-recheck) | Re-check 2 "true" | Now |
|---|---|---|---|
| COVERED | 889 | 887 | **889** (BCBA-027, BCBA-034 closed by the S7 poller leg) |
| OFFLINE-ONLY | 155 | 155 | **155** |
| PRODUCTION-ONLY | 34 | 34 | **33** (TRG-084 out) |
| PHASE-TWO | 20 | 20 | **20** |
| DEFERRED | 32 | 32 | **32** |
| RETIRED | 107 | 107 | **107** |
| DOCUMENTATION | 6 | 6 | **7** (BCBA-060 in) |
| ACCEPTED-UNTESTED | 0 | 0 | **0** |
| BLOCKED | 39 | 39 | **39** (BCBA-060 out, TRG-084 in) |
| GAP-OPEN | 0 | 2 | **0** |
| **All** | 1,282 | 1,282 | **1,282** |

Per slice (COVERED / OFFLINE / PROD / PHASE-TWO / DEFERRED / RETIRED / ACC / DOC / BLOCKED / GAP): 01 123/32/6/0/7/9/0/3/1/0; 02 154/30/5/3/0/15/0/0/2/0; 03 114/28/5/6/4/13/0/1/6/0; 04 114/21/2/5/2/5/0/1/6/0; 05 54/12/1/0/5/43/0/0/3/0; 06 62/8/0/0/12/1/0/1/1/0; 07a 133/14/6/5/0/9/0/1/7/0; 07b 133/9/7/1/2/12/0/0/12/0; added N1 2/0/0/0/0/0/0/0/0/0; added re-check 0/1/1/0/0/0/0/0/1/0. Checked by script: 1,282 distinct IDs; every COVERED line has both path cells filled; the BLOCKED-by-cause table lists exactly the 39 BLOCKED lines; each "Named exceptions" list equals its class column; every row ID in a changed cell exists in the matrix.

**GAP-OPEN: 0, and none listed.** It is 0 honestly only under the re-check's own acceptance rule for "not state-dependent" cells and BR rows (section 1, "Not re-cited"), and on the run of the new S7 poller leg.

## 3. BLOCKED (39) by cause, with who unblocks

| Cause | Lines | Who unblocks |
|---|---|---|
| United Care / Sara / Danny answers (9) | BCBA-058, BCBA-059, BCBA-112, BCBA-194, BT-086, BT-143, CLB-050, TRG-019, TRG-065 | Danny, United Care (Sara) |
| O-17 / D8 Care Coordinator target in CR (4) | CASE-070, BCBA-137, BCBA-184, TRG-243 | Zeke with United Care |
| N6 failures reports and waiting views (6) | BT-153, TRG-168, TRG-169a, TRG-169b, TRG-169c, TRG-170 | Zeke (HubSpot sandbox, P-12), before S7 |
| S8-3 method and the email receiver at S0-D (6) | API-033, CASE-198, BT-138, TRG-171, TRG-295, TRG-296 | Zeke (P-11; receiver at S0-D) |
| Item 20 not built (2) | CLB-160, TRG-297 | build chat on Zeke's word (P-1b) |
| Item 13 not built (1) | GC-059 | Zeke's word, then the build chat |
| 1 PM flip property and workflow (4) | CLB-039, TRG-161, TRG-202, TRG-274 | Zeke (P-10) |
| Active Cases Sync enrolment (1) | BT-151 | Zeke (P-7) |
| Open decisions RG D15 / H-Q6 / O-HS-JOURNAL (3) | TRG-285, TRG-322, TRG-323 | Zeke |
| Payor-status workflow in the sandbox (1) | LBL-082 | Zeke (P-8) |
| O-51 / T9 BT/RBT personal email (1) | BT-146 | Danny, United Care |
| **New:** creates workflow not built; stand-in check does not exist (1) | TRG-084 | Zeke (decision 2: sandbox build or a named cutover check) |

## 4. Exceptions by class (354)


| Class | Count | Lines |
|---|---|---|
| OFFLINE-ONLY | 155 | OBJ-017, OBJ-019, OBJ-023, OBJ-025, OBJ-033, OBJ-035, API-003, API-035, STF-007, STF-010, STF-018, STF-020, STF-023, STF-026, STF-029, STF-032, STF-033, STF-036, STF-039, STF-041, STF-043, STF-045, STF-047, STF-050, STF-058, STF-061, STF-064, STF-066, STF-068, STF-070, STF-084, STF-085, CASE-003, CASE-005, CASE-012, CASE-013, CASE-028, CASE-029, CASE-030, CASE-040, CASE-045, CASE-050, CASE-066, CASE-089, CASE-090, CASE-091, CASE-112, CASE-121, CASE-125, CASE-126, CASE-135, CASE-141, CASE-152, CASE-162, CASE-174, CASE-175, CASE-176, CASE-182, CASE-183, CASE-185, CASE-203, CASE-204, BCBA-012, BCBA-014, BCBA-024, BCBA-039, BCBA-040, BCBA-043, BCBA-047, BCBA-048, BCBA-049, BCBA-056, BCBA-057, BCBA-071, BCBA-079, BCBA-093, BCBA-096, BCBA-098, BCBA-102, BCBA-110, BCBA-111, BCBA-120, BCBA-142, BCBA-143, BCBA-144, BCBA-145, BCBA-150, BCBA-151, BCBA-152, BCBA-185, BT-026, BT-027, BT-028, BT-029, BT-030, BT-041, BT-049, BT-052, BT-078, BT-084, BT-085, BT-088, BT-106, BT-111, BT-112, BT-113, BT-133, BT-137, BT-139, BT-154, BT-155, CLB-015, CLB-028, CLB-112, CLB-113, CLB-120, CLB-122, CLB-123, CLB-132, CLB-150, CLB-157, CLB-158, CLB-159, LBL-035, LBL-036, LBL-044, LBL-069, LBL-071, LBL-072, LBL-079, LBL-080, TRG-020, TRG-038, TRG-062, TRG-068, TRG-070, TRG-071, TRG-077, TRG-079, TRG-080, TRG-081, TRG-082, TRG-128, TRG-129, TRG-146, TRG-263, TRG-273, TRG-282, TRG-294, TRG-301, TRG-305, TRG-309, TRG-312, TRG-333, GC-102 |
| PRODUCTION-ONLY | 33 | API-002, API-012, SBX-002, API-036, SBX-004, STF-087, CASE-047, CASE-072, CASE-092, CASE-169, CASE-170, BCBA-001, BCBA-081, BCBA-160, BCBA-163, BCBA-181, BT-064, BT-156, CLB-051, TRG-086, TRG-094, TRG-117, TRG-132, TRG-135, TRG-137, TRG-210, TRG-224, TRG-236, TRG-272, TRG-284, TRG-298, TRG-307, N1-SSN |
| PHASE-TWO | 20 | CASE-025, CASE-032, CASE-208, BCBA-045, BCBA-046, BCBA-051, BCBA-053, BCBA-063, BCBA-178, BT-031, BT-035, BT-036, BT-142, BT-144, TRG-063, TRG-072, TRG-087, TRG-104, TRG-165, TRG-288 |
| DEFERRED | 32 | OBJ-036, OBJ-037, STF-054, STF-056, STF-072, STF-073, STF-079, BCBA-140b, BCBA-L03, BCBA-L07, BCBA-196, BT-120, BT-121, CLB-067, CLB-068, CLB-073, CLB-074, CLB-118, LBL-006, LBL-007, LBL-027, LBL-028, LBL-029, LBL-030, LBL-031, LBL-032, LBL-033, LBL-050, LBL-051, LBL-084, TRG-192, TRG-245 |
| RETIRED | 107 | OBJ-016, API-016, API-029, STF-006, STF-012, STF-074, STF-075, WF-001, WF-002, CASE-064, CASE-067, CASE-068, CASE-071, CASE-077, CASE-103, CASE-107, CASE-109, CASE-113, CASE-129, CASE-147, CASE-148, CASE-181, CASE-186, CASE-201, BCBA-099, BCBA-113, BCBA-115, BCBA-121, BCBA-170, BCBA-174, BCBA-176, BCBA-179, BCBA-180, BCBA-190, BCBA-191, BCBA-192, BCBA-193, BT-005, BT-007, BT-061, BT-107, BT-149, CLB-001, CLB-002, CLB-004, CLB-005, CLB-006, CLB-007, CLB-024, CLB-025, CLB-026, CLB-036, CLB-041, CLB-042, CLB-043, CLB-044, CLB-045, CLB-046, CLB-047, CLB-048, CLB-049, CLB-081, CLB-082, CLB-083, CLB-084, CLB-085, CLB-086, CLB-087, CLB-088, CLB-089, CLB-090, CLB-091, CLB-092, CLB-093, CLB-094, CLB-095, CLB-096, CLB-097, CLB-098, CLB-099, CLB-100, CLB-101, CLB-102, CLB-103, CLB-133, LBL-041, TRG-014, TRG-017, TRG-074, TRG-092, TRG-103, TRG-141, TRG-142, TRG-144, TRG-159, TRG-179, TRG-183, TRG-194, TRG-196, TRG-198, TRG-199, TRG-204, TRG-206, TRG-207, TRG-222, TRG-299, TRG-306 |
| DOCUMENTATION | 7 | RD-002, RD-003, RD-004, BCBA-060, BT-145, LBL-009, TRG-001 |

Changes this pass: PRODUCTION-ONLY loses TRG-084 (now BLOCKED); DOCUMENTATION gains BCBA-060. OFFLINE-ONLY, PHASE-TWO, DEFERRED and RETIRED are unchanged and were not re-judged.

## 5. Entity × state × path × create / update (pending build; run-sheet step in brackets)

| Entity | State | Create, webhook | Create, poller | Update, webhook | Update, poller |
|---|---|---|---|---|---|
| Case | NY | R1c-1 (S3a) | R1b-1 (S3c) | R1F-1 (S1), UW-2 core (S2), U-01 (S4) | U-05 (S5a), R1b first edit (S3d) |
| Case | CO | R2-1 (S3a) | R2b-1 (S3c) | R2-23a, R2-10 (S4, poller hourly) | R2-23b (S3c-0b), R2-5, GS-1 b (S5a) |
| Case | NJ | R3b-1 (S3a) | R3-1 (S3c) | R3-13a (S4) | R3-13b, U2-6 (S3d, webhooks off), R3-16 (S5a), R3-8 (S5c) |
| BCBA | NY | R1c-2 (S3a) | R1b-2 (S3c) | R1F-1 (S1), U2-4 (S2), R1c-WD (S4; S7 webhook leg) | U-23, R1c-WD (S5a); **R1c-WD (S7 poller leg)**; U2-7b (S8b) |
| BCBA | CO | R2-2 (S3a; Workday 3581246) | R2b-2 (S3c) | R2-23c, MIR-1 (S4) | R2-23d (S3c-0b), R2-22 (S5a), R2-21 (S5b) |
| BCBA | NJ | R3b-2 (S3a) | R3-3 (S3c) | R3-13c (S4) | R3-13d, R3-19 (S3d, webhooks off) |
| BT/RBT | NY | R1c-3 (S3a; Workday 6029417) | R1b-3 (S3c) | R1F-1 (S1), U2-5 (S2), U-36 (S4) | U-38 (S5c), U2-3b (S8b) |
| BT/RBT | CO | R2-3 (S3a) | R2b-3 (S3c) | R2-23e, R2-14a, R2-14 (S4); R2-14 push 2 edit (S7) | R2-23f (S3c-0b), R2-20 (S5a) |
| BT/RBT | NJ | R3b-3 (S3a) | R3-6 (S3c; Workday 8146275) | R3-13e, MIR-1 (S4) | R3-13f, R3-9 (S3d), R3-7, R3-12 (S5a) |

No cell is empty. Thinnest: NJ BCBA webhook update (R3-13c only).

| Sub-path | Webhook | Poller |
|---|---|---|
| BCBA temporary ID → Workday ID, and the checklist on it | R1c-WD (S4; S7 webhook leg), NY | R1c-WD (S5a; **S7 poller leg**: checklist tick alone, then an edit while ticked), NY |
| BT/RBT temporary ID → Workday ID | R2-14 (S4), CO | R2-20 (S5a), CO |
| Workday-filled create | BCBA R2-2; BT/RBT R1c-3 | BT/RBT R3-6 |
| Unmapped CR keys kept (N1) | UW-1 / UW-2 (S1, S1u, S2) | UW-1 (S5c, S8b compares), UW-2 (S5a R2 Case compare) |

## 6. Run-sheet totals

| Measure | Before | Now |
|---|---|---|
| Pushes | 32 | **33** (S7 + the R1c-WD poller leg) |
| CR calls | about 1,890 | **about 1,935** (S0 25, S1 175, S1u 25, S2 45, S3 810, S4 315, S5 165, S6 50, S7 90, S8 85, S9 60, S10 80, S12 10); +16 only if the optional pay-list run happens. Outside the total, already spent today on test records: L1-L3 42, L1 client 8, remaining checks 40 |
| New CR records | 18 | **18** |
| Hands-on hours | about 12 | **about 12.25** |
| Calendar days | 2 | **2** |

## 7. Decisions for Zeke (run sheet section 7)

| # | Decision | Owner | Changed this pass |
|---|---|---|---|
| 1 | Contact workflow not needed (P-4) | Zeke | — |
| 2 | TRG-084: build the creates workflow in the sandbox before S3 (COVERED by S3c), or a named cutover check written into master 4.10 (PRODUCTION-ONLY); BLOCKED until then | Zeke | re-worded (BLOCKED) |
| 3 | 1 PM flip property and sandbox workflow (P-10) | Zeke | — |
| 4 | Active Cases Sync enrolment or the hand-set fallback (P-7) | Zeke | — |
| 5 | S8-3 method (P-11) | Zeke | — |
| 6 | Payor-status workflow present (P-8) | Zeke | — |
| 7 | Client lists: settled (all PASS 2026-11-24); pay lists moved to 16 | — | re-worded |
| 8 | Production promote list filter | Zeke | — |
| 9 | N1-SSN filled read form (CR support or a named employee) | Zeke | — |
| 10 | Optional X07a-10 live leg on test employee 5338681: only if its External System ID is 7 digits | Zeke | re-worded (wrong reason removed) |
| 11 | Optional named CASE-162 test | Zeke | — |
| 12 | Latitude / longitude: PASS; accept the resting test values on 5384589 or clear them by hand after S13 | Zeke | re-worded |
| 13 | Employee date of birth missing in production | Zeke (build chat counts) | — |
| 14 | **New:** tested build vs cutover build: build item 20, SG-1, SG-2 before S0-D, or retest `3a02f26` and accept a re-deploy + SU-1 + S2 / S10 re-runs later | Zeke | new |
| 15 | **New:** BCBA-060 / BT-145 both DOCUMENTATION via O-1, or both back to BLOCKED if Zeke wants United Care's confirmation | Zeke | new |
| 16 | **New:** employee pay types / pay codes: name one (option A) or a build guard (option B); stop-before-launch condition | Zeke | new |

## 8. Prerequisites (run sheet section 2)

| # | Owner | Status |
|---|---|---|
| P-1 | Zeke → build chat | **Done**: `3a02f26` + `fcb300e` committed; not pushed, not deployed |
| P-1b | build chat (item 20 on Zeke's word); builder chat (SG-1, SG-2) | Open: before the production cutover (decision 14) |
| P-2 | Zeke | Open (Team Member record) |
| P-3 | Zeke, S1 item 0 | Open |
| P-4 | Zeke | Open (does not block the run) |
| P-5 | builder | Done (promote workflows built, OFF) |
| P-5b | Zeke, at step | Blocks S3a, S3a-2, S3c-0b (corrected) |
| P-6 | Zeke (CR screen) | Partly done: client lists and coordinates on 5384589; markers, hand-adds and employee fields still to set |
| P-7 | Zeke, S1 item 0 | Open |
| P-8 | Zeke | Open |
| P-9 | Zeke | Open |
| P-10 | Zeke | Open |
| P-11 | Zeke | Open |
| P-12 | Zeke | Open |
| P-14 | testing chat | Open (S0 reads) |
| **P-15** | builder chat | **New**: README deploy command corrected (`centralreachserverless`, not `centralreachfunction`); before the cutover runbook |
| **P-16** | remaining-checks worker | **New, done**: latitude / longitude and client lists PASS |
| **P-17** | Zeke | **New**: pay type / pay code name or a build guard (decision 16); before the cutover |

## 9. Assumptions

1. A checklist edit alone takes the `unchanged` path because the record's last run saved clean hashes (`clean: true`, `employeeSyncWorkflow.mjs:1364`). If a run shows an update instead of `noop`, nothing is sent that differs from CR, so it is recorded, not stopped; the paired edit still proves "update still sent".
2. The poller finds a checklist-only change (it reads the record's last-modified time). If it does not, the S7 poller leg stops and BCBA-027 fails (stop line added to S7 (a)).
3. The hourly poll in S4 re-checks the R1c BCBA edited in that hour (EV2), as the re-check states; not traced in the poller's query code this pass.
4. `apartment__work` on a BT/RBT is a metadata-only field (S1u already expects metadata 200 and no core PUT for it).
5. The test values on 5384589 (two payors, diagnosis code, additional contact, latitude / longitude) and the UW markers stay until S13; the UW-2 baselines depend on them.
6. S0-D deploys `3a02f26` (or a later commit that contains it); item 20, SG-1 and SG-2 land only if the build chat builds them first.
7. The re-check's acceptance rule for "not state-dependent" cells and BR rows stands (section 1); its 19-cell and 4-cell lists were taken as complete for state-dependent NY and path cells, and confirmed by a script scan.

## 10. Not applied, and why

- **E1** side note `build-chat-2-field-wipe-fix-2026-11-24.md` L86: outside the edit list.
- **Decision 10's wrong sentence in `apply-recheck-log-2026-11-24.md` L203:** outside the edit list; corrected in the run sheet and matrix.
- **The master 4.10 creates-workflow check** (re-check X-3's own fix): not written; the coordinator asked for TRG-084 BLOCKED pending Zeke's choice, and master is outside the edit list.
- **README deploy command:** not edited (outside the edit list); listed as P-15 for the builder chat.
- **Mechanical re-citing of the 102 "not state-dependent" state cells and 21 BR path cells:** not done (accepted by the re-check; R1-3 → R1c-3 is not an exact swap).
