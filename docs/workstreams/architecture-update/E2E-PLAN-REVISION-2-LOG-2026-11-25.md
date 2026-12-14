# E2E plan, Revision 2: change log (2026-11-25)

Written offline by the test-plan worker. No HubSpot, CentralReach or Azure call was made, no git write, no edit under `src/` or `scripts/`. `.env` and `local.settings.json` were not opened.

Inputs:
- Zeke's answers of 2026-11-25 (evening), relayed by the coordinator.
- The independent check `E2E-PLAN-INDEPENDENT-CHECK-2026-11-25.md` (verdict READY AFTER FIXES).
- Zeke's rulings on that check's questions.

Files changed:
- `E2E-RUN-SHEET-2026-11-25.md`: rewritten; Revision 2 block at the top.
- `sandbox-test-matrix.md`: the "E2E final binding" section replaced; its header note updated.
- `sandbox-coverage-ledger-2026-11-24.md`: cells re-pointed by script from the 11/24 original; header, totals and three new lines.
- `E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md`: rewritten.
- `E2E-READINESS-STEPS-2026-11-25.md`: superseded notes at the top and at step 9.

## 1. Finding (first): the production create path is the poller, not the webhook

The evidence and the fix are in run sheet section 2. In short:
- The entry webhook workflows trigger only on Entered (guide W4-W6).
- Production filters them on the creates segment (guide 11/23).
- The creates box is ticked later by a separate, list-based workflow (`creates-workflow-script-note-2026-11-25.md`), and that tick triggers no webhook.
- A webhook that does arrive before the tick ends `skipped record_gate gate: create`, and a skip is final.
- So the record is created by the poller: up to 60 minutes later in production, and most likely by the poller in the sandbox too (5-minute poll; the webhook arrived about 9 minutes after the edit on 11/23).

Fix for Zeke: add `centralreach_creates_only` (known) as a trigger of each entry webhook workflow (recommended), or end each creates workflow with "Send a webhook". The run sheet makes this a hard gate (G0-7b) and stop rule 19.

## 2. Zeke's answers applied

| Answer (verbatim) | Applied |
|---|---|
| "The only crate should come from the webhook. The Poller is there for a backup check." / "Not webhook workflows should not ever be off ..." / "... a 1-hour poller does a check for any misfields." | Creates by webhook only (E3), with poller off from the deploy until E5 so each create's path is unambiguous. No workflow is switched off anywhere. The poller is proven as a backup only: inside one forced window, WH-503 (webhook secret setting removed, so webhooks answer 503 and the poller does the work; retried webhooks are read after the restore), plus the promote tick (G-9), the label-only change (LV-06) and the sweep. The P sets are gone. One webhook set per state plus the NJ-B backup set (its Case and BCBA are created by the poller inside WH-503). Each set's BT/RBT 2 is created as an RBT, so the RBT labels are still created in every state |
| Poller 5 minutes | `INTAKE_POLLER_SCHEDULE` = 5 minutes, set at E0.2 and in force from E5 (poller on) to the end. Waits recomputed; S8-4 (the hourly default) is observed only on Zeke's ruling (E8.4) |
| "fresh records only for today. Any records, any test records created before our test today, disregard." | No pre-existing record is used or touched. Negatives use fresh hand-made records. R6-2 moves to the NY-W BT/RBT 1 after its create (spec 6). The three mapping-version lines stay OFFLINE-ONLY (Z3). The date-filter negative of TRG-084 / LV-41 becomes line half Z6 (read from the workflow definition). Cutover-date box at the top of the run sheet |
| "Leave this open for a cutover." (production webhook segment filters) | G0-7 lists the segment filters as a cutover item, not a question |
| Daily Counter Refresh ID 1925725367 | G0-15 reads what it sets; E9.2 (after 10:15 UTC) only if it changes `staffing_status` |
| Team Member for 28317035 being made by another worker | G0-11 "in progress, verify at E7.5" |
| "1. Tes" (forced failures: yes) | New rows: WH-503 (TRG-273), CR-400 (BCBA-150, BT-154, TRG-301). Both are listed under "Zeke-at-step" because WH-503 needs an Azure change |
| "2. Yes" (email mirror) | G0-13 is a hard gate: the real sandbox workflow; if missing, Zeke copies the production workflow into the sandbox (set-up) |
| "3. after phase one" (N6 views, item 19) | BT-153, TRG-168, TRG-169a, TRG-169b, TRG-169c, TRG-170 and TRG-298 move BLOCKED → DEFERRED (Z2 "not built in phase one") |
| "1 NO" (no re-tick of `sandbox_test_field`) | Never re-ticked. The untick case uses LV-32a once (E6.7); the U-45 create half uses fresh U-45a records without the field. The spec refuses any re-tick |
| "2. I've approved. Just write them and return the links ..." | No per-round stop. Every creating mode prints `LINK ...` and appends to `sandbox-rounds/e2e-record-links.md` (spec rule 7) |
| "3. except as an exception" (Z5) | Z5 accepted: "the workflow no longer performs a date flip" |
| CLB-150, CLB-123: "give the specifics" | Two-line notes in run sheet section 10 question 3 |

## 3. Independent check: must-fix items

| Item | Fixed or disputed | How |
|---|---|---|
| M1 rows cited but never run | **Fixed** | Every row ID cited in a COVERED ledger cell now appears in a run-sheet step. A script checks it, and the run is clean. BR12, X02-5, X07b-1b: E7.1. X04-2 / X04-2b: E6.5. WD-1: E5.5 and E12.2. SU-5 re-pointed to X07a-9 (E6.3). SU-4, LV-17, BR3: E3.1. X07a-8: E16. CO-24: X07b-3b. K4 and X07a-1 removed from the cells: K4 is not run; X07a-1's poller leg is U-26 inside WH-503 |
| M2 hand-set "X 97153" | **Fixed** | No hand-set `staffing_status` anywhere. The X07b-3b legs are stage moves on the real Stage Detail workflow. The 05:00 leg runs only if G0-15 shows 1925725367 changes `staffing_status`; otherwise it is an exception for Zeke |
| M3 05:00 Eastern = 10:00 UTC | **Fixed** | E9.1 sweep read after 08:00 UTC; E9.2 staffing read after 10:15 UTC |
| M4 failure chains on records edited later | **Fixed** | S8-3 / S8-3c run on the NJ-B BT/RBT 1 and Case (E10). No E11-E13 step edits NJ-B. NJ-9 / NJ-19 run on NJ-B before E10 |
| M5 untick never restored | **Fixed by Zeke's ruling** | No re-tick ever. The untick is on LV-32a, which no later step uses |
| M6 LV-11 BCBA leg | **Fixed** | LV-11 on the NJ-W BCBA and BT/RBT 1 (temporary IDs), with `employee_id` and the link cleared first, then LV-10 (a) on the same records (E12.3) |
| M7 typed-ID rows | **Fixed** | E15.1: Zeke ticks the updates box on U-44, LV-15, LV-45R first. The tick is not a trigger, so the poller runs them. Expectations follow the code: gate before digits |
| M8 pre-cutover negatives / `--refresh` | **Fixed** | No pre-cutover record is used. Readiness step 9 marked superseded. The spec removes `--refresh` and refuses legacy writes on rounds 1-10. The preflight STOPs if any record named for rounds 3, 6, 8, 10 exists |
| M9 round-write approval | **Fixed by Zeke's ruling** | Standing approval (G0-21); links returned |
| M10 workflow-set values | **Fixed** | G0-12 and G0-13 are hard gates with no fallback that writes the value. U1 writes no `staffing_status`; `case_status` only if no workflow sets it (S6) |
| M11 three 11/25 guide lines | **Fixed** | Ledger lines G25-CC (row CC-BLANK, E7.5), G25-ALG and G25-PHY (U1 values in E4.4) added, COVERED |

## 4. Independent check: should-fix items

| Item | Done |
|---|---|
| S1 appendix D | Rebuilt: a cell is live only when the line's path cell names a row bound to that state. Remaining 19 cells (13 lines) are listed and explained. Ledger fixes: webhook cells now name each state's W create and U1 rows for field and label lines, and the state rows a line cites. 18 lines whose state cell cited only another state's rows got that state's U1 row. `BT-118`, `BT-128`, `LBL-048`, `CLB-063`, `LBL-057`, `LBL-027` are among them |
| S2 G0-1 stale | G0-1 "done" at `fc61eb8` |
| S3 worker-level record gate never reached | Live now in E6.2: G-3, G-8, X02-3 with the updates box ticked by Zeke, Entered blank; the refresh webhook arrives and the worker ends `skipped record_gate gate: create`. Also in the E6.7 race leg |
| S4 LV-29 race not forced | Both records are entered inside WH-503, so one poll queues both together |
| S5 contradictions | LV-15 is R8 in both; E8.3 cites spec 3.5; every step has a push ID; E14-HISTORYLOG defined (spec 3.6); the ledger TRG-161 / TRG-274 notes rewritten; LV-19 "webhooks stay ON" in the binding |
| S6 hand-set `staffing_status` / `case_status` | Removed (M10) |
| S7 LV-45R second holder | E16 unticks it and clears `employee_id` |
| S8 missing stop rules | Stop rule 18 (call ceiling at twice the estimate; app-wide forced windows pause other pushes and read the window's runs) and 19 (create path) |
| S9 Cleanup stages, BCBA Paused / Hired | X01-4b/c/d (create leg, three more stages), CO-12 on the three W Cases (update leg); NY-W BCBA Paused and Hired in E7.1 c |
| S10 totals | Recounted for Revision 2: 52 steps, about 44 pushes, about 2,150 CentralReach calls; E10 raised to about 120 |
| Check 2 class fix | STF-054, STF-056, STF-072, STF-073, STF-079 DEFERRED → PRODUCTION-ONLY (P1) |

## 5. Exceptions left for Zeke's ruling (not decided here)

- **TRG-282:** History Log reuse, optional.
- **TRG-086:** link-property history; it could be read on the fresh records at E14.
- **S8-4:** the hourly default; observed only if the schedule is removed overnight.
- **The E9.2 05:00 leg:** only if the Daily Counter Refresh changes nothing on the test Cases.
- **CLB-150 and CLB-123:** two-line notes in run sheet question 3.
- **CR-400:** if CentralReach accepts every candidate value, BCBA-150, BT-154 and TRG-301 fall back to P2.
- **WH-503:** if HubSpot sends no retry within a day, TRG-273 falls back.

## 6. Class totals (Revision 2)

1,285 lines (1,282 + 3).

| Class | Lines |
|---|---|
| COVERED | 1,017 |
| OFFLINE-ONLY | 58 |
| PRODUCTION-ONLY | 37 |
| PHASE-TWO | 14 |
| DEFERRED | 27 |
| RETIRED | 116 |
| DOCUMENTATION | 7 |
| BLOCKED | 9 |
| GAP-OPEN | 0 |

Unexplained: 0.

## 7. What a second check needs to re-verify (only these)

1. Run sheet: the Revision 2 block, sections 2 to 4, E3 to E7, E9 to E12, E15 and E16, stop rules 18 and 19, section 8, appendix D.
2. The matrix section "E2E final binding (2026-11-25, Revision 2)".
3. The ledger:
   - the header paragraph "E2E final, Revision 2";
   - the lines tagged "Revision 2";
   - the three G25 lines;
   - TRG-273, BCBA-150, BT-154, TRG-301, the seven Z2 lines and the five STF reclasses.
4. The spec: all of it (rewritten).
5. The citation check: every row ID in a COVERED ledger cell appears in the run sheet.
