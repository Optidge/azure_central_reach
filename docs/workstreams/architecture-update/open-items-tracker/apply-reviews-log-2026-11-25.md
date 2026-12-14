# Apply the four tracker reviews (2026-11-25)

No live call, no git change, no status document touched. Source of truth: `apply_reviews.py` (called by `build_items.py`), which produced `open-items.json`; the same data was written to the artifact database. Backup before any write: `db-backup-2026-11-25.json` (160 items, meta/page, status/PUSH).

## Result
- Items: 160 -> 120 (42 closed, 2 added). Closed list: 19 -> 61. `as_of` 2026-11-25.
- Open by step: Deploy to sandbox 5, Sandbox retest 42, Phase one cutover 44, After cutover 11, Phase two 18. Needs Zeke's decision: 51.
- Blocker priority: 30 (Deploy 4, Sandbox retest 13, Phase one cutover 13); 91 items sit on the path to cutover (the three steps before "After cutover"). The reviews count about 45 real cutover blockers (5 + 20 + 5 + 15); the tracker's own priority label is stricter.
- Closed by verdict: ALREADY-DONE 17 (all), STALE-OR-WRONG 16 of 21, DUPLICATE 7 (all), NOT-NEEDED-FOR-PHASE-ONE 2 (BP-11 decided, PT-14 information only; the review says close).
- Moved: 22 NOT-NEEDED items (Phase two 17, After cutover 5) plus A-5 (review 3: phase two 9.4 check). PT-52 priority lowered blocker to should on the move.
- Corrected (wrong fix, wording, count, stale state, label): 35 items, listed in `apply_reviews.py` PATCH (21 more carry only a review note). Includes PW-FILTER (only "create date after cutover" stops the mistake case; "updates not true" does not), PT-42 (names added: ALLOW_EMPLOYEE_CREATE, PUT_ONLY_MODE, sensitive-data token scope, webhook secret and URI, portal ID; names only), P-1b (now before the sandbox deploy), README-APP (now Phase one cutover), P-5, TRG-323, EXC counts (7, 33), LG-UC (9), O-62, S13 (rewrite test IDs to a non-7-digit value), NL-f, NL-d, B38.
- Added: INFLIGHT (order 165): Cases and new hires in progress at cutover are never created, plus the rehire case; PLAN-SEC15 (order 166): BUILD-PLAN section 15 lists answered items as open.
- Risks already covered by an existing item, updated instead of duplicated: production settings list omissions -> PT-42; test 7-digit Workday IDs -> S13; pay types/codes -> NL-f; call-count query in a scratchpad -> O-62 (and PT-58); item 20, SG-1, SG-2 not built -> P-1b, SG-1, SG-2, D-1; wrong Function App in README -> README-APP; empty SSN read -> NL-d and O-75; production coordinator workflow and referral_other type -> PD1.

## Left untouched, on purpose
- GD-LEFT (NOT-NEEDED): the review says close only on Zeke's "no extra inserts" (Q4); no move chosen.
- WD-RANGE (NOT-NEEDED): the review says replace it with the S13 rewrite; not closed or moved because that needs Zeke's answer; S13 now carries the rewrite.
- RECHECK-2 and RUN-RETEST: reviews 2 and 4 say the third independent check does not exist yet, but `sandbox-coverage-recheck-3-2026-11-24.md` now exists and the hand-off reports the gate as met with conditions. The reviews and the file disagree, so both items are left as they were.
- AR-10-11 (STALE reason): kept open with the corrected reason; the review closes it only after Zeke confirms.
- Confirmed-open items with no fix change (about 37), for example PT-56, X-7, O-21, O-28, O-29, O-46, GUIDE-B1 to B3, NL-g, RUN-RETEST, O-72-VIEW.

## Not kept in step
- Nothing known. `open-items.json`, `build_items.py` (+ `apply_reviews.py`) and the database were compared by construction (same generator, same writes). The orphan `status/PUSH` tick stays, as asked; the page shows no item for it.
- Review 1 residual closed with D-2: the S0 command at RS:97 should print the values of two non-secret settings; moved to P-14.
- Review 2 risk 6 (hand-off says "not pushed") is already fixed in the hand-off's latest block.

## Zeke's batch 2 answers (2026-11-25, second message)
Applied by `apply_reviews.py` (`Z2_CLOSE`, `Z2_PATCH`); database written by one batch (10 items/meta writes, versions pinned); no status document touched.
- Closed (3): TRG-323 (H-Q6 "13 No"), WD-RANGE ("14 Yes"), AR-10-11 ("17 Yes, none", read as question 16; reading being confirmed). PT-32 was already closed by the review.
- Moved: R-10 to After cutover (code stays as built; no longer needs Zeke); O-67, O-68 to Phase two (accept as built).
- Still open: O-17 (builder work, field ID pending), R-6 (not accepted; blocker, phase one cutover, builder).
- Notes added: S13 (rewrite approved), P-1b (H-Q6 answered).
- Items 117 -> 114; closed list 64 -> 67.


## Zeke's batch 3 answers (2026-11-25, third message)
Applied by `apply_reviews.py` (`Z3_PATCH`); database written by one batch (10 items, versions pinned); no status document touched; no closures; open count stays 114, closed list 67.
- Deferred by Zeke until the sandbox end-to-end test: PT-42, PW-FILTER, PD1 (kept open, not to be asked before then).
- Answered/updated: O-17 (Employee field 140495; format and email pending), PT-43 (alerts to Zeke's Optidge address for now), P-8 (per-state label fields; workflow on; B38/LBL-082 pending), P-10 (workflow on; property name still open), R-6 (live test awaiting go-ahead).
- Not answered, still open: P-5, P-11 (email half settled).


## Zeke's batch 3 follow-up (2026-11-25, two further messages)
Applied by `apply_reviews.py` (`Z4_PATCH`); database written by one batch (4 items, versions pinned); no status document touched; no closures; open count stays 114, closed list 67.
- O-17: three-line value (first name, last name, email) for Employee field 140495; Case field 138851 and blank parts still being put to him; guide note owed.
- P-5: yes, sandbox script that Zeke runs (creates workflow OFF); no longer needs his decision; open until TRG-084 passes.
- R-6: two-part label timing test approved; script being written; he pastes the output.
- P-11: noted; question 22 still unanswered.


## Later "Eighth set" decisions and the guide write (2026-11-25, evening pass)
Applied by `apply_reviews.py` (`Z5_CLOSE`, `Z5_PATCH`, `Z5_NEW`); one database batch (18 writes, versions pinned); no status document touched; no live call, no git change, no republish. Source: the "Eighth set" sections of BUILD-PACKAGE-DRAFT-2026-11-23.md and GUIDE-UPDATE-WRITE-LOG-2026-11-25.md.
- Closed (6): P-8; GUIDE-B1, GUIDE-B2, GUIDE-B3 (written 2026-11-25T16:41:41Z; the preview shows B3 as 48 of 51 inserts, 3 dropped and replaced by B4-CRED); O-20 (note B4-HOMEAPT written); GT-138702 (note B4-LINK written). Closed list 67 -> 73.
- Added (2): PROMOTE-ON (test-plan rows that assume the promote workflows are off); GUIDE-INDEX-LINKS (8 new index codes are plain text; needs Zeke's go-ahead).
- Changed (9): O-17 (three-line format for both fields, gate ready, builder work, four BCBA properties missing in production), R-6 (fix chosen; part 1 run, part 2 pending), B38 (retitled BL6; settled mapping; builder work; New Jersey Aetna / Cigna in production only), P-10 (hand-set step awaiting Zeke; Eastern-time half of TRG-274 an exception), P-5 (script reviewed, preflight stopped and fixed, waiting on clean preflight, cutover-day reading, deploy date), P-5b and PW-LISTS (promote workflows are ON and event-based), RECHECK-2 (retitled; third check exists, 0 gaps, 41 BLOCKED, conditions not approved), RUN-RETEST (text only, not closed).
- No separate BL6, Care Coordinator or fresh-label-read items were added: O-17, B38 and R-6 already are those builder items (O-17 and B38 moved to group "Code fixes", blocks Phase one cutover, like SG-1, SG-2, P-1b and README-APP).
- Open 114 -> 110. By step: Deploy to sandbox 5, Sandbox retest 37, Phase one cutover 36, After cutover 12, Phase two 20. Needs Zeke's decision 38. Blocker priority 31.


## Builder answers and build complete (2026-11-25, night pass)
Applied by `apply_reviews.py` (`Z8_CLOSE`, `Z8_PATCH`, `Z8_NEW`, new section after Z7); one database batch (14 writes, versions pinned); no status document touched; no republish. Source: the "Eighth set, builder questions and build complete" section of BUILD-PACKAGE-DRAFT-2026-11-23.md and `build-chat-3-handover-2026-11-25.md`.
- Closed (2): CC-2 (Zeke: "2. Clear (built)"), NJ-OPTIONS (added by hand; not re-read). Closed list 81 -> 83.
- Updated (9, none closed): P-5 (preflight passed, --write owed), PROMOTE-ON (event still unread; Zeke to read it on the screen), O-17, R-6, P-1b (item 20), SG-1, SG-2, README-APP, B38 (all built and reviewed, awaiting commit, deploy and sandbox retest). CC-1 and CC-3 stay open. No separate BL6 item exists (B38 is it).
- Added (2): PRECUT-LABELS (compare CentralReach holders of labels 1107649, 1107650, 1132654, 1107651 with HubSpot; Phase one cutover), DECISIONS-70 (decision numbers 70 and up owed in BUILD-PLAN with the commit).
- Open 106 -> 106 (-2, +2; the earlier 110 in this log and BUILD-NOTES was a stale count). By step: Deploy to sandbox 5, Sandbox retest 39, Phase one cutover 37, After cutover 10, Phase two 15. Needs Zeke's decision 30. Blocker priority 32.

## Evening pass 2 (end-to-end configuration answers)
Applied by `apply_reviews.py` (`Z10_PATCH`, `Z10_NEW`, new section after Z9); one database batch (11 writes, versions pinned); no status document touched; no republish. Source: "Eighth set, end-to-end configuration answers (2026-11-25, evening)".
- Updated (5): E2E-RULE, E2E-CHAT, P-5 (creates workflows on), PT-42 (answered: same app, settings switch), P-10 (1 PM property candidates). PT-43: personal address replaced by "Zeke's Optidge address". TRG-322 has no tracker item (a ledger research line); noted in E2E-RULE as after cutover.
- Added (5): GATE-AND, PROD-GATE-PROP, PROD-FINAL-ROUND, E2E-CONFIG, GUIDE-E2E.
- Open 107 -> 112. By step: Deploy to sandbox 6, Sandbox retest 43, Phase one cutover 39, After cutover 9, Phase two 15. Needs Zeke's decision 32. Blocker priority 36. Closed list 84.
