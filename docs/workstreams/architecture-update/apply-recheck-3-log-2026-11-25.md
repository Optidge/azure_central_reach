# Apply re-check 3 log (2026-11-25, offline)

Edited only `sandbox-coverage-ledger-2026-11-24.md`, from `sandbox-coverage-recheck-3-2026-11-24.md`. No live calls, no git state changes, no other file touched. Row IDs were checked against `sandbox-test-matrix.md` by script (all cited tokens exist). Totals were recomputed from the rows by script (a scratchpad script, not kept in the repo).

## Change groups

| Group | What | Cells | Lines |
|---|---|---|---|
| A | Re-cite the class (c) cells (code changed, cited a 2026-11-23-era row) to the pending-build rows re-check 3 lists, exactly as listed (repeats removed) | 78 (NY 62, Poller 10, Webhook 6) | 67 |
| B | Re-point cells that rested only on a BLOCKED step (S8-3, X07b-3b / R2-24, U-46) to runnable rows | 8 | 6 |
| C | TRG-321 and TRG-330 COVERED to BLOCKED (S8-3 method, P-11; BLOCKED-by-cause table 6 to 8) | 2 class changes | 2 |

Group B in detail (the 4 Poller cells TRG-191, TRG-200, TRG-201, TRG-223 and the NY cells TRG-042, TRG-052, TRG-120 are in group A):

- TRG-042 Webhook: "R4-2, S8-3" to "R1c-2, R1c-3, R3b-2, R3b-3, S8-3"
- TRG-052 Webhook: "R4-2, S8-3" to "R1c-2, R1c-3, R3b-2, R3b-3, S8-3"
- TRG-279 NY: "not state-dependent: S8-3" to "not state-dependent: R1F-1, S8-3"
- TRG-279 Webhook: "S8-3" to "R1F-1, S8-3"
- CLB-013 NJ: "not state-dependent: R2-24" to "not state-dependent: U-16 (S5c), R2-13"
- CLB-040 CO: "R2-24" to "R2-13 (S5c)"
- CLB-040 Poller: "BR18, R2-24" to "R2-13 (S5c)"
- LBL-026 Poller: "U-46" to "generic: WD-3 (S5a, BCBA label removal by `employeePoller`)"

Re-check 3 says "10 lines resting on a BLOCKED step"; its own sub-list names 11 distinct lines (TRG-042, -052, -279, -191, -200, -201, -223, CLB-013, CLB-040, LBL-026, TRG-120). All 11 are handled. TRG-321 / TRG-330 are group C.

Group A cell by cell: the old cell and the new cell are in the ledger diff; each changed line also carries an "[apply-recheck-3]" sentence in its Note column. Where re-check 3 gives a step narrative (for example "BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller)") that text is the cell; no row was added beyond what re-check 3 names. TRG-085 NY: re-check 3 says BR4-P is itself a pending-build row and names G-2; the cell now reads "BR4-P (pending-build row, S3c); G-2".

## Recomputed totals (by script, from the 1,282 rows)

| Slice | Lines | COVERED | OFFLINE-ONLY | PRODUCTION-ONLY | PHASE-TWO | DEFERRED | RETIRED | ACCEPTED-UNTESTED | DOCUMENTATION | BLOCKED | GAP-OPEN |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 01 | 181 | 123 | 32 | 6 | 0 | 7 | 9 | 0 | 3 | 1 | 0 |
| 02 | 209 | 154 | 30 | 5 | 3 | 0 | 15 | 0 | 0 | 2 | 0 |
| 03 | 177 | 114 | 28 | 5 | 6 | 4 | 13 | 0 | 1 | 6 | 0 |
| 04 | 156 | 114 | 21 | 2 | 5 | 2 | 5 | 0 | 1 | 6 | 0 |
| 05 | 118 | 54 | 12 | 1 | 0 | 5 | 43 | 0 | 0 | 3 | 0 |
| 06 | 85 | 62 | 8 | 0 | 0 | 12 | 1 | 0 | 1 | 1 | 0 |
| 07a | 175 | 133 | 14 | 6 | 5 | 0 | 9 | 0 | 1 | 7 | 0 |
| 07b | 176 | 131 | 9 | 7 | 1 | 2 | 12 | 0 | 0 | 14 | 0 |
| added (N1) | 2 | 2 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| added (re-check) | 3 | 0 | 1 | 1 | 0 | 0 | 0 | 0 | 0 | 1 | 0 |
| **All** | **1282** | **887** | **155** | **33** | **20** | **32** | **107** | **0** | **7** | **41** | **0** |

Class totals: COVERED 887, OFFLINE-ONLY 155, PRODUCTION-ONLY 33, PHASE-TWO 20, DEFERRED 32, RETIRED 107, DOCUMENTATION 7, BLOCKED 41, GAP-OPEN 0, ACCEPTED-UNTESTED 0 = 1,282.

**Match with re-check 3: yes.** Re-check 3 gives its true counts as COVERED 887 and BLOCKED 41 and describes them as the result after TRG-321 / TRG-330 move (its table: ledger 889 / 39, true 887 / 41; the S8-3 cause 6 to 8). The rows agree: the ledger started at 889 / 39, and after the move it is 887 / 41. So **41 already includes TRG-321 and TRG-330; it does not become 43.** (The task text read 887 / 41 as the count before the move; re-check 3 and the rows show it is after.) The BLOCKED-by-cause table (41 distinct IDs, each cause count equal to its list) and the named-exceptions lists (equal to their class columns) were also checked by script. Slice 07b went 133 to 131 COVERED and 12 to 14 BLOCKED.

## Cells left unchanged, and why

- **45 class (a) cells** (code untouched, re-check 3 calls the proof still valid; 39 lines): not in the 78. After this pass, ledger cells that still cite only a 2026-11-23 run (R1-n, R4-n, R-WD) in a state or path cell are these 45 (about 27 lines cite a real 2026-11-23 run). So "0 lines depend on the old build" holds for the 78 class (c) cells, but not for these 45; the client must approve them as "proven on the previous build, code unchanged", or a follow-up pass re-cites them to the rows in re-check 3 section "Per-cell list" (it names the pending-build rows for each).
- **TRG-160 NY** keeps R2-24 (re-check 3 lists it), which rests on X07b-3b (BLOCKED, P-10). The cell also cites U-15 and S8-1/S8-2, so it does not rest only on the blocked step. TRG-160 Poller still reads "BR18, R2-24" (not in re-check 3 list); left.
- **TRG-042 / TRG-052** NY and Webhook cells still cite S8-3 next to runnable rows (re-check 3 lists S8-3 in the NY cell).
- **TRG-321 Poller** (BR14 re-cite) was applied although the line is now BLOCKED; the cells are kept like other BLOCKED lines (TRG-171).
- **LBL-026 Poller**: re-check 3 offers "generic: WD-3 ..." or BLOCKED with LBL-082. The first was applied (it names an exact row). It is a generic BCBA label-removal proof for an NY-Medicaid label rule; if the client rejects "generic" here, move LBL-026 to BLOCKED with LBL-082 (U-46, P-8).
- **Optional items** (re-check 3 Findings 4 to 7: BR clarity, the S5a/S5b order for old lines 3 and 4, S7 push-count nit, E1 note) are run-sheet or other-file changes; not applied.
