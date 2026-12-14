# Tracker review 2: items that block "Sandbox retest" (51 items)

Read-only review, 2026-11-24. No HubSpot, CentralReach, Azure or Google call; no git write; no existing file edited; `.env` / `local.settings.json` not opened; tracker database not touched.

**Abbreviations.** W = `docs/workstreams/architecture-update/`. N = the side-session notes folder. RS = `W/sandbox-rounds/retest-run-sheet-2026-11-24.md`. AR2 = `W/apply-recheck-2-log-2026-11-24.md`. LED = `W/sandbox-coverage-ledger-2026-11-24.md`. MX = `W/sandbox-test-matrix.md`. MASTER = `W/requirements-review-2026-11-24/00-MASTER.md`. PKG = `W/BUILD-PACKAGE-DRAFT-2026-11-23.md`. BP = `W/BUILD-PLAN.md`. HO = `W/SANDBOX-TESTING-HANDOFF.md`. R1L = `W/sandbox-rounds/round-1-log.md`. BC2 = `N/build-chat-2-open-items-2026-11-24.md`. PTC = `N/previous-testing-chat-open-items-2026-11-24.md`.

**State checked.** `git status -sb` shows `architecture-update...origin/architecture-update` with no "ahead", so `3a02f26` and `fcb300e` are pushed (HO:12 says "NOT pushed"; that line is out of date). `apply-recheck-2-log-2026-11-24.md` exists: the re-check 2 fix is applied and the ledger shows GAP-OPEN 0 (AR2:77-95). No third independent check file exists yet.

---

## 1. Summary

| Verdict | Count | Items |
|---|---|---|
| CONFIRMED-OPEN | 36 | A-14, A-15, A-16, A-21, A-23, EXC-DEFERRED, EXC-OFFLINE-ONLY, EXC-PHASE-TWO, EXC-RETIRED, LC3, LC6, LC7, LC8, LG-UC, O-11, O-21, O-26, O-70, O-70-SETUP, O-72-MEASURE, OI-5, P-10, P-11, P-12, P-14, P-5b, P-6, P-7, P-8, P-9, PT-40, PT-50, PW-LISTS, R-6, RECHECK-2, S13 |
| ALREADY-DONE | 5 | A-11, D-3, LC5, R-33, T-3 |
| STALE-OR-WRONG | 8 | A-18, AC-13-14, AR-10-11, EXC-DOCUMENTATION, EXC-PRODUCTION-ONLY, P-5, PT-32, TRG-323 |
| DUPLICATE | 1 | PT-44 (of P-14) |
| NOT-NEEDED-FOR-PHASE-ONE | 1 | WD-RANGE (a better fix is in section 6) |

**What truly blocks the phase one cutover: 20 items** must be done or decided first: RECHECK-2, the six EXC-* approvals, O-21, O-70, O-70-SETUP, P-5 (TRG-084), P-5b, P-6, P-9, P-11, P-12, P-14, PT-40, PT-50, PW-LISTS. Of these, P-5b, P-9 and PT-40 are only a switch or a check at the step.
**6 more close only when their retest rows pass:** A-14, LC3, LC6, LC7, O-11, OI-5 (f). They need no separate work.
**25 do not block the cutover.** They are already done, stale, covered by a fallback, or observations.

Decisions already made that the tracker still shows as open: P-7 (master question 13 closed "as recommended", MASTER:675), D-3 (question 11 closed, PKG:968), PT-40 (question 38 closed, PKG:968, plus Zeke's own words at PTC:75), A-18 (question 18 closed, MASTER:680).

---

## 2. Table

| id | verdict | blocks cutover? | owner | next action |
|---|---|---|---|---|
| A-11 | ALREADY-DONE | no | — | Close. Proven 11/23 (R1L:133-136); R1F-1 repeats it |
| A-14 | CONFIRMED-OPEN | via retest | testing chat | None separate: rows R2-18 (S3a) and R3-1 (S3c poller) prove it |
| A-15 | CONFIRMED-OPEN | no | testing chat | Proven by the S8-3 chain once P-11 is decided |
| A-16 | CONFIRMED-OPEN | no | testing chat | Proven by BR18 / U-15 / S8-2 (LED TRG-163); sweep fallback |
| A-18 | STALE-OR-WRONG | no | — | Close: decided offline-only 11/24 (MASTER:680) |
| A-21 | CONFIRMED-OPEN | no | testing chat | Note create-to-lookup time on the S3a creates; safety is already built |
| A-23 | CONFIRMED-OPEN | no | testing chat | R2-5 (S5a) reports 227 or 226; sandbox only |
| AC-13-14 | STALE-OR-WRONG | no | testing chat | Close: the ledger already holds the target statuses |
| AR-10-11 | STALE-OR-WRONG | no | Zeke (one word) | Confirm "no extra live legs"; evidence settles decision 10 |
| D-3 | ALREADY-DONE | at step | Zeke at S3-0 / S3e | Close as an item; the run sheet holds the census and the settings |
| EXC-DEFERRED | CONFIRMED-OPEN | yes | Zeke | Approve 32 lines after the third check |
| EXC-DOCUMENTATION | STALE-OR-WRONG (count) | yes | Zeke | Approve **7** lines (BCBA-060 added) |
| EXC-OFFLINE-ONLY | CONFIRMED-OPEN | yes | Zeke | Approve 155 lines |
| EXC-PHASE-TWO | CONFIRMED-OPEN | yes | Zeke | Approve 20 lines (see risk 5) |
| EXC-PRODUCTION-ONLY | STALE-OR-WRONG (count) | yes | Zeke, testing chat | **33** lines (TRG-084 out); first write each cutover check into the cutover list |
| EXC-RETIRED | CONFIRMED-OPEN | yes | Zeke | Approve 107 lines |
| LC3 | CONFIRMED-OPEN | via retest | testing chat | RS stop rule 9 (R3 `--keys`) and U2-1 (S8) |
| LC5 | ALREADY-DONE | no | — | Close: the L3 survey found every date at midnight |
| LC6 | CONFIRMED-OPEN | via retest | testing chat | Rows R2-29, R2-5, R2-27, R2-17 / R3-18 |
| LC7 | CONFIRMED-OPEN | via retest | testing chat | Rows U2-2, R2-7, R2-27 and the MX:323 clear |
| LC8 | CONFIRMED-OPEN | no | testing chat | Drop the separate 8-call test; log the confirm times in S3a / S3c |
| LG-UC | CONFIRMED-OPEN (count 9) | no, if Zeke accepts | Zeke → United Care | Send the list; accept the built behaviour for phase one |
| O-11 | CONFIRMED-OPEN | via retest | testing chat | Rows T2 / U-03 / U-23; stop rule 11 |
| O-21 | CONFIRMED-OPEN | yes | Zeke | One line: "No Contact workflow is needed" |
| O-26 | CONFIRMED-OPEN | no | testing chat | Rows K5, U-27, U-33; sweep fallback |
| O-70 | CONFIRMED-OPEN | yes | Zeke, at S1 item 0 | P-3 trigger edits after the deploy, with refresh workflows off |
| O-70-SETUP | CONFIRMED-OPEN (partly done) | yes | Zeke | (a) `referral_other` property sync; (c) Team Member record (P-2) |
| O-72-MEASURE | CONFIRMED-OPEN | no | testing chat | BR4-P on the S3c creates (stop rule 15) |
| OI-5 | CONFIRMED-OPEN (f); rest phase two or offline | via retest (f) | testing chat | `RBT CO` by R2-3 / R2-26 (S3a) |
| P-10 | CONFIRMED-OPEN | no | Zeke | Name the property, or accept the 4 lines as a cutover first-week check |
| P-11 | CONFIRMED-OPEN | yes | Zeke | Confirm the method and name the inbox |
| P-12 | CONFIRMED-OPEN | yes | Zeke | Build the N6 reports and views in the sandbox before S7 |
| P-14 | CONFIRMED-OPEN | yes | testing chat | Run S0 items 1, 3, 4, 6 (read-only) |
| P-5 | STALE-OR-WRONG | yes | Zeke | Decide TRG-084: build the creates workflow in the sandbox (recommended) |
| P-5b | CONFIRMED-OPEN | at step | Zeke | OFF at S0, ON at S3c-0b, OFF at S3e |
| P-6 | CONFIRMED-OPEN (partly done) | yes | Zeke | Remaining CR-screen hand edits on 5384589, 5384530, 5384531 |
| P-7 | CONFIRMED-OPEN (decided) | no | Zeke, at S1 item 0 | Fix the enrolment; the hand-set fallback exists |
| P-8 | CONFIRMED-OPEN | no | Zeke | One word: is the payor-status workflow in the sandbox? |
| P-9 | CONFIRMED-OPEN | at step | testing chat (better) | 5 test-record GETs of `isActive` instead of a screen check |
| PT-32 | STALE-OR-WRONG | no | — | Close: decision 51 retires the trigger file |
| PT-40 | CONFIRMED-OPEN (decided) | at step | Zeke at S3c-0 | Poller on at S3c-0 |
| PT-44 | DUPLICATE of P-14 | — | — | Close; SU-9 is S0 item 4 |
| PT-50 | CONFIRMED-OPEN (1 of 3 left) | yes (small) | testing chat / Zeke | Untick the R4 BCBA checklist at S1 item 0 |
| PW-LISTS | CONFIRMED-OPEN | yes | testing chat | Read the 3 promote workflows and lists in sandbox 52311591 before S3 |
| R-33 | ALREADY-DONE (method) | no (P2) | — | Close: R2-9 runs on test client 5384589 in S12 |
| R-6 | CONFIRMED-OPEN | no | Zeke | Accept the remaining read-lag risk |
| RECHECK-2 | CONFIRMED-OPEN (state stale) | yes | testing chat | The fix is applied; run the third independent check |
| S13 | CONFIRMED-OPEN | no | Zeke, testing chat | After the retest; add the External System ID rewrite (risk 1) |
| T-3 | ALREADY-DONE | no | — | Close: path rules RS:79-85; `employeePoller` confirmed in `src/` |
| TRG-323 | STALE-OR-WRONG | no | Zeke | It is H-Q6 (sweep skips `error`), not O-HS-JOURNAL |
| WD-RANGE | NOT-NEEDED-FOR-PHASE-ONE | no | — | Replace with the S13 External System ID rewrite |

---

## 3. Per-item detail

### A-11. Client lookup returns the CR ID at `contact.contactId`
- **Verdict: ALREADY-DONE.** Every linked Case update looks the client up and reads `contact.contactId` (`src/lib/centralReachClient.mjs:154-156`). A found lookup with no ID throws, and a different ID ends `CASE_CLIENT_ID_MISMATCH` (`src/workflows/clientSyncWorkflow.mjs:699-707`). The 11/23 R1 Case update ended `success`, operation `update` (R1L:133-136), so the lookup returned the matching `contact.contactId`. The slice records this as the proof (`W/requirements-review-2026-11-24/07-triggers-azure.md:79`, "lookup 200 then update … A-11").
- **Requirement accurate?** Yes: C1, BP:1177.
- **Fix:** none needed. R1F-1 (S1) repeats it on the pending build.
- **Before cutover?** No.
- **Next:** close the item.

### A-14. Search operator for multi-checkbox "contains Yes"
- **Verdict: CONFIRMED-OPEN; it is a retest row, not separate work.** The poller uses `CONTAINS_TOKEN` (`src/workflows/intakePollerWorkflow.mjs:98`). The 11/20 search accepted it (BP:1180). Live proof is planned: R2-18 "CDE;Yes" and R3-1 "Yes; Insurance Card(s)", with R3-1 as a poller create in S3c (LED:1167 TRG-122, LED:1315 TRG-250).
- **Requirement accurate?** Yes: row 3.5, TRG-122.
- **Fix:** the tracker's "one sandbox Case with two options ticked" is already R3-1. No extra Case is needed.
- **Before cutover?** Only as part of the retest.
- **Next:** testing chat, none beyond S3c. Close the tracker item when R3-1 passes.

### A-15. First scheduled retry's delivery count and the host timeout
- **Verdict: CONFIRMED-OPEN.** The last-attempt guard is `attempt >= MAX_RETRIES` plus `deliveryCount > 1` (`src/lib/queueRetry.mjs:61-63`). The only live run of the whole chain is S8-3 (MX:573), which is BLOCKED on P-11.
- **Requirement accurate?** Yes: BR14, BP:1181.
- **Fix:** the right one is S8-3. No separate test.
- **Before cutover?** No. A wrong count costs a missing "Retries used up" status, not a wrong CentralReach write. Offline tests cover the logic (`stage2PortalAndRetries.test.mjs`, cited at LED TRG-295).
- **Next:** follows P-11.

### A-16. Association change moves `hs_lastmodifieddate`
- **Verdict: CONFIRMED-OPEN.** Planned in BR18 (association change with the Case workflow off), U-15 and S8-2 (LED:1210 TRG-163; MX:161).
- **Requirement accurate?** Yes: row 3.2, BR18 (BP:1179).
- **Fix:** right as planned.
- **Before cutover?** No. If the date does not move, the 08:00 UTC daily sweep still sends the change within a day (LED:1210, "Poll or 08:00 sweep").
- **Next:** testing chat, in S5.

### A-18. A deleted label ID can be posted back
- **Verdict: STALE-OR-WRONG.** This was closed on 11/24 "as recommended": accept offline, plus a runbook note for `CR_LABEL_NOT_IN_CATALOG` (MASTER:680 question 18; MASTER:189 F25; PKG:966 q32). The ledger line is OFFLINE-ONLY on `laneLLabelSender.test.mjs` (LED:930 CLB-123). The code holds the POST back and retries it; it does not wipe labels.
- **Before cutover?** No. Only the runbook note remains, and it belongs to the guide or runbook work.
- **Next:** close the item.

### A-21. Lookup finds a record right after a create
- **Verdict: CONFIRMED-OPEN (timing unmeasured), safe.** The 15-minute pending-create window is built: no second create while a pending ID is not yet found (`src/workflows/clientSyncWorkflow.mjs:708-713`; BP row 2.3, row 3.15). The 11/23 "lookup 200" lines are reads by CR ID, not by External System ID (R1L:502), so they measure nothing.
- **Requirement accurate?** Yes: BR3, row 3.15.
- **Fix:** no dedicated test. Record the time from create to the first External System ID lookup that finds the record, using the `check-cr-record.mjs` reads already planned after S3a.
- **Before cutover?** No. The guard exists whatever the lag.
- **Next:** testing chat; one line per create in the round log.

### A-23. Sandbox label 227 is the Grad Permit Supervisor
- **Verdict: CONFIRMED-OPEN; sandbox only.** Production's pairing (151) was checked 11/24. The sandbox direction is unread (BP:1183). Row R2-5 already reports which type the holder side lists, "227, else 226" (MX:444).
- **Requirement accurate?** Yes: C12, C13.
- **Fix:** right. R2-5 settles it during S5a.
- **Before cutover?** No. Production uses 151, so a wrong sandbox ID can only fail a sandbox row.
- **Next:** testing chat at S5a. If R2-5 shows 226, change one line in the sandbox portal table, then re-run R2-5.

### AC-13-14. Three slice statuses (CASE-119, BT-145, GC-123)
- **Verdict: STALE-OR-WRONG.** The ledger, which is the gate, already holds the targets:
  - CASE-119 is COVERED (question 34 closed, LED:391).
  - BT-145 is DOCUMENTATION (AR2:48; LED:813).
  - GC-123 is a slice 08 guide-currency line and is not in the 1,282-line ledger (only GC-059 and GC-102 are, LED:79). Its rule is decided (BP decision 62) and tested live by R2-29 (MX:473).
  What remains is bookkeeping in the slice files, not a Zeke decision.
- **Before cutover?** No.
- **Next:** testing chat, optionally aligning the slice status cells. Close the item. It does **not** need Zeke.

### AR-10-11. Two optional test legs
- **Verdict: STALE-OR-WRONG (reason).** Re-check 2 corrected the reason: 5338681 **is** a test record, and option (a) works only if its External System ID is 7 digits (RS:274; AR2:28). The evidence answers that already: 5338681's `externalSystemId` is `text(11)` (`W/sandbox-rounds/cr-unmapped-fields-run-2026-11-24.txt:27`). That is not 7 digits, so the live X07a-10 leg cannot run, and TRG-070 / TRG-305 stay OFFLINE-ONLY. CASE-162 is covered by the exact-list test (RS:275).
- **Before cutover?** No.
- **Zeke question:** "No extra live legs for X07a-10 or CASE-162?" Recommended: **Yes, none.** Option (a) is impossible on evidence, and the offline tests cover both.

### D-3. Gate settings: census before the gate test
- **Verdict: ALREADY-DONE (as a plan).** The run sheet does exactly this:
  - S3-0: a census, then both settings set at the step (RS:147).
  - S3e: the settings removed, then a census again (RS:185).
  - Stop rule 2 / SU-11 apply at every session end (RS:63).
  The config reads both names (`src/lib/config.mjs:243-270`), and the example file leaves them blank (`local.settings.example.json:17-18`). The decision is closed: question 11, the "D18 g gate settings" Azure write, is decided, and only the step go-ahead remains (PKG:968).
- **Before cutover?** Only at the step. Separately, master 6.3 item 3 sets them permanently in production (MASTER:530).
- **Next:** close as a tracker item. Zeke gives the Azure go-ahead at S3-0 and S3e.

### EXC-DEFERRED (32 lines)
- **Verdict: CONFIRMED-OPEN.** The list equals AR2:122 and LED:38. Basis per line:
  - New Mexico / Virginia: Zeke on 11/23, package item 11.
  - Credential labels: decision 25, Q21.
  - "Optional" lines with no code.
  - Item 21: "before the existing-records phase" (LED CLB-118, LBL-084).
- **Before cutover?** Yes: Zeke's gate rule needs his approval of each exception (HO:37, HO:86).
- **Note:** CLB-118 and LBL-084 rest on item 21, which also applies to **new** records (LED note). Approving them accepts that a phase-one record with an unconfirmed label POST gets the full re-send behaviour, not the label-only retry.
- **Next:** after RECHECK-2, Zeke approves (question 12).

### EXC-DOCUMENTATION (7 lines, not 6)
- **Verdict: STALE-OR-WRONG (count).** Re-check 2 moved BCBA-060 in, making it RD-002, RD-003, RD-004, BCBA-060, BT-145, LBL-009, TRG-001 (AR2:48, :87, :124). RS decision 15 lets Zeke send BCBA-060 and BT-145 back to BLOCKED together.
- **Before cutover?** Yes (gate approval). No behaviour: they close with the guide write.
- **Next:** update the tracker text to 7 lines; Zeke approves (question 12).

### EXC-OFFLINE-ONLY (155 lines)
- **Verdict: CONFIRMED-OPEN.** The list equals AR2:119; every line names an offline test.
- **Before cutover?** Yes (gate approval).
- **Next:** Zeke approves after the third check (question 12). Each line was not re-judged here.

### EXC-PHASE-TWO (20 lines)
- **Verdict: CONFIRMED-OPEN.** All 20 concern existing, hand-linked or already-in-CentralReach records (LED notes, e.g. CASE-025 "475 existing linked Cases", BT-036 "Existing CR people matched by email/name").
- **Before cutover?** Yes (gate approval).
- **Caution:** BT-036, TRG-104 and BCBA-045 describe a person who already exists in CentralReach. That person can also appear in phase one as a **new** HubSpot record, for example a rehire (section 6, risk 5).
- **Next:** Zeke approves (question 12).

### EXC-PRODUCTION-ONLY (33 lines, not 34)
- **Verdict: STALE-OR-WRONG (count).** TRG-084 moved out to BLOCKED (AR2:20, :83, :120), so the tracker text "includes TRG-084 … decision 2" is out of date.
- **Gap found:** several lines point to a "master 4.10" cutover check that is not written there. N1-SSN has no entry in MASTER at all (grep: 0 hits). The AB-20 trigger-list equality check is not named in MASTER:456. Re-check 2 found the same problem for TRG-084 (AR2:20, :219).
- **Before cutover?** Yes.
- **Better fix:** before Zeke approves, the testing chat lists all 33 checks in one cutover checklist (master 4.10 / 6.3). Then the approval approves real checks.
- **Next:** testing chat writes the list; Zeke approves (question 12).

### EXC-RETIRED (107 lines)
- **Verdict: CONFIRMED-OPEN.** The list equals AR2:123; each line cites a guide line or decision.
- **Before cutover?** Yes (gate approval).
- **Next:** Zeke approves (question 12).

### LC3. Blank client core fields round trip
- **Verdict: CONFIRMED-OPEN; inside the retest.** Decision 57 (BP:196) reads the client before every PUT. An absent key is a failed read (`CR_CLIENT_READ_FAILED`). The retest covers it:
  - R3 Case create with blanks, then the go/no-go `--keys` (RS stop rule 9, RS:70).
  - U2-1 in S8: 11 core fields blank are kept (MX:559).
- **Requirement accurate?** Yes: BR16, C2, C8, decision 57.
- **Fix:** the separate 6-call create proposed by the tracker duplicates R3 plus S8. Drop it.
- **Before cutover?** Yes, via the retest. A new Case with a blank email or phone is a normal phase-one record. If CentralReach leaves keys out of the read, every later update of that Case ends `error` (visible; no data loss).
- **Next:** testing chat, S3 stop rule 9 and S8.

### LC5. Time of day on hand-entered dates
- **Verdict: ALREADY-DONE.** The L3 survey found every filled production date, nested ones included, in the 28-character midnight form, with no other time seen (`W/cr-live-checks-L1-L3-2026-11-24.md:24`, `:116`, `:198`). The L1 echo round-tripped the 28-character date unchanged (`:161`).
- **Next:** close. The tracker's own "or accept L3" applies.

### LC6. First live sends of the new metadata fields
- **Verdict: CONFIRMED-OPEN; inside the retest.** Each field has a planned row:
  - 137697 with a line feed: R2-29, C24-F (MX:473, :647).
  - 136052: R2-5 (MX:444).
  - 138091: R2-27 (MX:472).
  - 126222: R2-17 and R3-18 (MX:456, :496).
- **Fix:** the extra 6-call test on 5384589 is not needed.
- **Before cutover?** Yes, via the retest (a rejection would end records in `error`).
- **Next:** none separate.

### LC7. Metadata clear (DELETE) never sent live
- **Verdict: CONFIRMED-OPEN; inside the retest.** Clears are planned: Known Allergies 126214 in the S8 pre-clear (MX:323), U2-2 (MX:560), R2-7 clears 136052 (MX:446), R2-27 clears 138091 (MX:472), U2-7a clears 138069 (MX:657).
- **Fix:** the separate 4-call DELETE is not needed.
- **Before cutover?** Yes, via the retest.
- **Next:** none separate. If the first planned clear returns 400, 405 or 501, stop and tell the build chat.

### LC8. Label read lag against the 150 s wait
- **Verdict: CONFIRMED-OPEN (observation).** Decision 59 is built (BP:198). R2-16 shows `delaySeconds: 150` only when a POST is unconfirmed (MX:455). G-9 and LBL-085 cover the hand-off (AR2:42).
- **Fix:** the separate 8-call timing test adds little. Record the confirm time of every S3a / S3c label POST from the logs instead (no extra calls).
- **Before cutover?** No. The worst case is a visible `error` that later retries clear. The re-POST is idempotent (BC2:106).
- **Next:** testing chat, from the logs.

### LG-UC. One consolidated question list to United Care
- **Verdict: CONFIRMED-OPEN; count is 9, not 10.** BCBA-060 left the list (AR2:101). The lines:
  - BCBA-058, BCBA-059, BCBA-112, BCBA-194, BT-086, BT-143, CLB-050, TRG-019, TRG-065.
  - The same message could also carry BT-146 (O-51) and the four O-17 lines (CASE-070, BCBA-137, BCBA-184, TRG-243).
  Per the ledger, several have no integration effect: CLB-050 "no integration effect"; BCBA-058 and TRG-019 are a HubSpot workflow; BCBA-194 "the build keeps Entered = Yes".
- **Before cutover?** No, if Zeke accepts the built behaviour for phase one. Otherwise these 9 BLOCKED lines keep the gate open.
- **Next:** Zeke sends one message (question 8).

### O-11. Changed employee email accepted by CentralReach
- **Verdict: CONFIRMED-OPEN; inside the retest.** Rows T2 (MX:263), BCBA-103 via U-03 / U-23 (LED:572); stop rule 11 (RS:72).
- **Before cutover?** Yes, via the retest. A phase-one employee whose email changes would otherwise end `error`.
- **Next:** testing chat, S4 and S5.

### O-21. No separate Contact workflow needed
- **Verdict: CONFIRMED-OPEN; needs Zeke's own line.** The guide shows the Guardian first name, last name, email and phone as Case property-sync fields since 11/09 (`W/guide-extract-2026-11-24.md:359`, `:509`, `:891`, `:1314`). The recency audit concludes no Contact workflow is needed (`W/requirements-recency-audit-2026-11-24.md:19-20`). Zeke has not said it in his own words (HO:48).
- **Before cutover?** Yes. It does not block the run (RS:44), but 43 ledger lines and 9 matrix rows carry the pending tag. It also decides whether production needs a Contact workflow at cutover.
- **Question 1.** Recommended: **Yes, not needed.**

### O-26. Contact mirror changes fire the employee and Case workflows
- **Verdict: CONFIRMED-OPEN; inside the retest.** K5 (MX:284), U-27 (LED:600), U-33 / TRG-197 (LED:1251), BT-068 (LED:736). Each records which path delivered the change.
- **Before cutover?** No. The daily sweep is the fallback (LED:459, :736).
- **Next:** testing chat, S4 and S5.

### O-70. Sandbox Case workflow triggers out of date
- **Verdict: CONFIRMED-OPEN.** P-3 lists the exact properties and runs after S0-D, with the refresh workflows off (RS:43, RS:123).
- **Correction:** the build-chat source also names `bt_rbt_2_work_schedule` (BC2:49), which P-3 leaves out. That is right: Location #2 work schedules have no code (HO:41).
- **Before cutover?** Yes. Without it the webhook path stays unproven, and the same lists must be built in production (MASTER:456).
- **Next:** Zeke at S1 item 0. The testing chat confirms with `record-timeline.kql`.

### O-70-SETUP. Care Coordinator and Referral Other set-up
- **Verdict: CONFIRMED-OPEN, partly done.**
  - (e) is done: the script no longer sets `care_coordinator_name` as the source; it is a decoy (`scripts/sandbox/create-test-records.mjs:304-305`, `:409-411`).
  - Still open: (a) sandbox `referral_other` as a property sync (P-3, RS:43) and (c) the Team Member record for owner 161391908 (P-2, RS:42). The owner re-saves come at S1 item 1.
- **Before cutover?** Yes; C10 and C36 cannot pass without it.
- **Related cutover dependency (not this item):** the four Case properties answered 404 in production on 11/24, so the production deploy waits for them (PKG:106, BP decision 64).
- **Next:** Zeke, P-2 now (no record webhook), and `referral_other` at S1 item 0.

### O-72-MEASURE. Measure the promote delay (BR4-P)
- **Verdict: CONFIRMED-OPEN; inside the retest** (S3c, stop rule 15, RS:76).
- **Before cutover?** No. Any delay up to two poll cycles passes.
- **Next:** testing chat, S3c.

### OI-5. 409, `RBT CO`, External System ID behaviours
- **Verdict: mixed.**
  - (f) `RBT CO` accepted by the API: CONFIRMED-OPEN; R2-3 and R2-26 in S3a (MX:442, :471).
  - (c) What a 409 matches on: cannot be forced on test records. Offline only (LED BCBA-150).
  - (g) An update setting an External System ID on an employee that has none, and (i) a second employee with an existing ID: these concern employees that have no integration-written ID. That is phase two. Every phase-one employee is created by the integration with an ID, and the temporary-to-Workday change is R1c-WD.
- **Before cutover?** (f) via the retest; the rest no.
- **Next:** testing chat, S3a.

### P-10. Name the BT 1 start-date property for the 1 PM flip
- **Verdict: CONFIRMED-OPEN.** No repo source names it. The flip is a HubSpot schedule that "the integration does not rebuild" (`W/guide-extract-2026-11-24.md:230`). The integration only has to notice the status change; the poller and the sweep do that.
- **Before cutover?** No. The sweep delivers within a day.
- **Question 9.** If the property cannot be named quickly, accept the 4 lines (CLB-039, TRG-161, TRG-202, TRG-274) as a production first-week check.

### P-11. Forced-failure method and email receiver (S8-3)
- **Verdict: CONFIRMED-OPEN.** Adding a receiver is decided: question 27 "add Danny or a shared inbox now" was closed as recommended (MASTER:689). The method (open decision 5) and the actual inbox are not chosen.
- **Before cutover?** Yes. The dead-letter alert must reach someone in production, and 6 lines are BLOCKED. Fallback: OFFLINE-ONLY with Zeke's approval (LED TRG-295).
- **Question 10.**

### P-12. N6 failures reports and waiting views
- **Verdict: CONFIRMED-OPEN.** Not built; 6 lines BLOCKED (AR2:103).
- **Before cutover?** Yes. BR15 (staff can see errors and waiting records). By Zeke's ruling, reports are built in the sandbox and deployed to production (HO:120).
- **Next:** Zeke builds them in sandbox 52311591 before S7.

### P-14. Read-only S0 checks and baselines
- **Verdict: CONFIRMED-OPEN.** S0 items 1, 3, 4 and 6 (RS:96-108). Includes the SSN shape check (stop rule 14).
- **Before cutover?** Yes (S1 depends on it).
- **Next:** testing chat. The items that do not depend on the deploy (census, SU-9, baselines) can run now.

### P-5. Creates workflow not built in the sandbox
- **Verdict: STALE-OR-WRONG.** The tracker calls "accept TRG-084 as PRODUCTION-ONLY" the latest recommendation. Re-check 2 reversed that: the master 4.10 stand-in check does not exist, so TRG-084 is **BLOCKED** until Zeke picks a sandbox build or a named cutover check (AR2:20, :112, :166; RS:45, RS:266).
- **Better recommendation: build the creates workflow in the sandbox.**
  - Zeke ruled that sandbox workflows are deployed to production (HO:120). The creates workflow (Entered = Yes AND created after the cutover date AND no CR ID) must therefore exist in the sandbox anyway.
  - It is the main phase-one control that keeps existing records out.
  - Let it tick the creates box for one S3c record instead of the script. TRG-084 then becomes COVERED with no new push.
- **Before cutover?** Yes.
- **Question 11.**

### P-5b. Promote workflows OFF / ON / OFF at the right steps
- **Verdict: CONFIRMED-OPEN** (RS:46; S3c-0b RS:167-171; S3e RS:185). Zeke at each step.
- **Before cutover?** Yes; it gates S3a and S3c.
- **Next:** Zeke confirms OFF at S0 item 2.

### P-6. Hand edits on CentralReach test records
- **Verdict: CONFIRMED-OPEN, partly done.** The client lists and coordinates on 5384589 are done. Still open (RS:47):
  - On 5384589: School 1052688, Pending 97151 Services 1156742, Aetna NY 1082497, Chosen Name "AzT Chosen", Middle Initial "Z".
  - On 5384530 and 5384531: Job Title and Chosen Name.
- **Before cutover?** Yes (the S0 UW baselines).
- **Next:** Zeke, on the CentralReach screen (test-record approval).

### P-7. Fix the "BT - Active Cases Sync" enrolment
- **Verdict: CONFIRMED-OPEN, already decided.** Master question 13 ("you check the workflow's enrolment") was closed as recommended (MASTER:675). `needs_zeke_decision` should be false.
- **Before cutover?** No. The hand-set fallback proves the values, and BT-151 can become PRODUCTION-ONLY (LED BT-151 note).
- **Next:** Zeke at S1 item 0, after the deploy, with the BT/RBT refresh workflows off.

### P-8. Payor-status workflow in the sandbox (U-46)
- **Verdict: CONFIRMED-OPEN.** One fact only Zeke holds (RS:49).
- **Before cutover?** No. If it is absent, LBL-082 becomes PRODUCTION-ONLY.
- **Question 2.**

### P-9. Five CentralReach test records are active
- **Verdict: CONFIRMED-OPEN.**
- **Better fix:** the testing chat reads `isActive` with 5 GETs on the test records. Live calls on test records are allowed (HO:17), and the CR read returns `isActive` (`W/cr-live-checks-L1-L3-2026-11-24.md:55`, `:86`). That avoids a screen check by Zeke.
- **Next:** testing chat in S0.

### PT-32. Save the sandbox trigger lists in the repo
- **Verdict: STALE-OR-WRONG.** Decision 51 (BP:190): Zeke maintains the triggers in HubSpot and does "not want to maintain the file". The proof is now the webhook-arrival rows per property (X07b-1, X07b-2, X07b-4, U-21b) plus SU-6. Separately, O-70 shows his earlier "done" was not true for workflow 1931927833.
- **Next:** close (question 4).

### PT-40. Turn the poller on at the retest
- **Verdict: CONFIRMED-OPEN, decided.** Zeke: "when our changes are implemented and we are ready to test again" (PTC:75). Question 38 was also closed (PKG:968). Only the Azure step go-ahead remains, at S3c-0 (RS:165).
- **Next:** Zeke at S3c-0.

### PT-44. Test Workday IDs do not match real ones
- **Verdict: DUPLICATE of P-14** (S0 item 4, SU-9, RS:100).
- **Next:** close.

### PT-50. Older sandbox clean-ups from 11/23
- **Verdict: CONFIRMED-OPEN, 1 of 3 left.**
  - Re-enrolling the R1 / R4 Cases in workflow 1933886108 is S1 item 1 (owner re-saves).
  - The R1 BCBA owner matters only for the BCBA Care Coordinator, which is BLOCKED on O-17 (LED BCBA-184).
  - **Still open:** untick the R4 BCBA 67208227438 checklist ticked on 11/23 (R1L:510-520). It is not in RS S0 or S1, and the script does not touch it (no `bcba_in_cr_checklist` in `create-test-records.mjs`). Otherwise the R4 refresh in S1 ends `error` CHECKLIST_STILL_TEMPORARY.
- **Next:** testing chat at S1 item 0, after the deploy. It is a test record. Add one line to S1.

### PW-LISTS. Open the promote workflows and check their list filters
- **Verdict: CONFIRMED-OPEN.** Nobody has opened them (HO:45).
- **Before cutover?** Yes, before S3. The production version needs RS decision 8's filter, so existing records are not promoted.
- **Next:** testing chat, a read-only read of the three workflows and lists in sandbox 52311591 before S3: object, filters, IDs, and no `sandbox_test_field` dependency in the copy meant for production.

### R-33. "Wrong Client ID" test by the safe method
- **Verdict: ALREADY-DONE (method).** R2-9 now sets the R2 Case `client_id_number` to test client 5384589 (RS:246). No real client is touched. It sits in S12 (P2).
- **Before cutover?** No.

### R-6. Staff label edit just before a POST is undone
- **Verdict: CONFIRMED-OPEN; it needs a risk acceptance.** L.2 and the 150 s window are built (BC2:105). Read lag cannot be removed by code.
- **Before cutover?** No. In phase one this needs a staff label added to a new client within about 150 s of the integration's POST.
- **Question 5.** Recommended: accept.

### RECHECK-2. Second re-check gaps, then a third check
- **Verdict: CONFIRMED-OPEN; the state is stale.** The fix is **applied**: the log exists and shows GAP-OPEN 0 under the re-check's acceptance rule (AR2:95). The tracker's "fix in progress" is out of date. The third independent check has not run (no file).
- **Before cutover?** Yes (Zeke's gate).
- **Next:** testing chat starts the third, short independent check. It must also confirm the 102 "not state-dependent" cells that were not re-cited (AR2:62).

### S13. Inactivate the CentralReach test records
- **Verdict: CONFIRMED-OPEN.** 23 records (RS:249-250).
- **Before cutover?** No.
- **Add:** rewrite the External System IDs of the test CR employees to a value that is not 7 digits (section 6, risk 1).

### T-3. Prove webhook and poller runs separately
- **Verdict: ALREADY-DONE.** The path rules are in RS section 4 (RS:79-85). `employeePoller` is the real source name (`src/workflows/intakePollerWorkflow.mjs:84`, `src/lib/serviceBusClient.mjs:157`, `src/lib/mappedState.mjs:11`).
- **Next:** close.

### TRG-323. The open decision that blocks one ledger line
- **Verdict: STALE-OR-WRONG.** TRG-323 waits on **H-Q6**: "Should the daily sweep leave out records whose `last_sync_status` is `error`?" (LED:1388; PKG:1295; MASTER:117 C16). O-HS-JOURNAL is TRG-322's cause (LED:1387; PKG:1320-1324), a research item with no behaviour.
- **Before cutover?** No for phase one. It is a call-budget trade-off; phase-one volume is new records only, and item 20 (before cutover) already caps sweep retries (PKG:1214-1230).
- **Question 6.** Recommended: **No, keep `error` records in the sweep for phase one** so they heal after a CentralReach outage; revisit before phase two.
- **Note:** TRG-322 (O-HS-JOURNAL) could be reclassed as not phase one too.

### WD-RANGE. Ask United Care for a never-issued Workday range
- **Verdict: NOT-NEEDED-FOR-PHASE-ONE as written.** Future test IDs are a sandbox concern.
- **Real issue:** test IDs already sit as External System IDs on production CentralReach test employees (section 6, risk 1).
- **Better fix:** at S13, rewrite those IDs to a non-7-digit value. The 7-digit rule (BP decision 58) then means they can never match a real Workday ID. No United Care answer is needed.
- **Question 7.**

---

## 4. Questions for Zeke

**Group A: one-word facts and confirmations (answer together).**
1. **O-21:** "No separate Contact workflow is needed for the Guardian fields?" Recommended: **Yes.** The Guardian name, email and phone are Case property-sync fields since 11/09 (guide L359, L509, L1314), and the code reads only `test_record` from a Contact.
2. **P-8:** "Is the payor-status workflow in sandbox 52311591?" Recommended: answer what is true. If no, LBL-082 becomes a production first-week check.
3. **AR-10-11:** "No extra live legs for X07a-10 and CASE-162?" Recommended: **Yes, none.** 5338681's External System ID is 11 characters, so option (a) cannot run, and offline tests cover both.
4. **PT-32:** "Close the 'save trigger lists in the repo' item, per decision 51?" Recommended: **Yes.** The webhook-arrival rows are the proof.
5. **R-6:** "Accept that a staff label added within about 150 s of an integration label POST may be undone?" Recommended: **Yes.** Code cannot remove read lag, and it is rare on new clients.

**Group B: phase-one rules (answer together).**
6. **TRG-323 / H-Q6:** "Should the daily sweep skip records in `error`?" Recommended: **No, not for phase one.** Errors heal on their own after an outage, and item 20 already caps sweep retries.
7. **WD-RANGE:** "At clean-up (S13), change the test employees' External System IDs in CentralReach to a non-7-digit value, instead of asking United Care for a range?" Recommended: **Yes.** That removes any chance of a real Workday ID matching a test record.
8. **LG-UC:** "Send United Care the 9 open questions, and accept today's built behaviour for phase one meanwhile?" Recommended: **Yes.** None changes what the integration writes for a new record.

**Group C: sandbox set-up choices.**
9. **P-10:** "Which BT 1 start-date property does the 1 PM workflow read, and does the sandbox run it?" Recommended: name it. If not available now, accept the 4 lines as a production first-week check, since the sweep catches the flip within a day.
10. **P-11:** "For the forced-failure test, remove labels on test record 5385357 on the CentralReach screen, and send dead-letter emails to which inbox?" Recommended: **Yes**, and a shared inbox, which survives staff changes.
11. **P-5 / TRG-084:** "Build the creates workflow in the sandbox now and test it once (A), or a cutover check only (B)?" Recommended: **A.** Your rule is that sandbox workflows are deployed to production, and this workflow is the phase-one gate that keeps existing records out.

**Group D: gate approval (after the third check).**
12. **EXC-* (354 lines):** "Approve the six exception classes as listed: offline-only 155, production-only 33, phase two 20, deferred 32, retired 107, documentation 7?" Recommended: **Yes.** Approve production-only only once each line's cutover check is written into one cutover checklist (N1-SSN and the trigger-list equality check are missing today).

(12 questions. Decisions the tracker shows as open but that are already made: P-7, D-3, PT-40, A-18.)

---

## 5. Items that can be closed now

| id | Evidence |
|---|---|
| A-11 | `clientSyncWorkflow.mjs:699-707`; R1L:133-136 (11/23 linked Case update `success`); `07-triggers-azure.md:79` |
| A-18 | MASTER:680 (Q18 closed as recommended); LED:930 OFFLINE-ONLY |
| AC-13-14 | LED:391 (CASE-119 COVERED), LED:813 and AR2:48 (BT-145 DOCUMENTATION), BP decision 62 + MX:473 (GC-123 rule decided and tested) |
| D-3 | RS:147 (S3-0), RS:185 (S3e), RS:63; PKG:968 (Q11 closed) |
| LC5 | `cr-live-checks-L1-L3-2026-11-24.md:24`, `:116`, `:198` |
| PT-44 | RS:100 (S0 item 4 = SU-9) |
| R-33 | RS:246 (R2-9 on test client 5384589) |
| T-3 | RS:79-85; `src/workflows/intakePollerWorkflow.mjs:84`; `src/lib/serviceBusClient.mjs:157` |
| PT-32 | BP:190 (decision 51), once Zeke confirms (question 4) |
| AR-10-11 | `cr-unmapped-fields-run-2026-11-24.txt:27`; RS:274-275, once Zeke confirms (question 3) |

Fold into the retest rows and close as tracker items (no separate work): A-14, A-16, A-23, LC3, LC6, LC7, LC8, O-11, O-26, O-72-MEASURE, OI-5.

Corrections the tracker text needs: EXC-DOCUMENTATION (7), EXC-PRODUCTION-ONLY (33, TRG-084 out), LG-UC (9), P-5 (TRG-084 BLOCKED, two options), TRG-323 (H-Q6), RECHECK-2 (fix applied; only the third check remains), P-7 / PT-40 (`needs_zeke_decision` false).

---

## 6. Launch risks not on this group's items

1. **Test Workday IDs left in production CentralReach.** These test CR employees hold 7-digit External System IDs (4465360 on 5385357, R1L:408; R1 values restored as 0498374 / 4837593, MX:529, :535). The retest adds 3581246, 8146275, 6029417 and 7741953. Every CentralReach write is production. After cutover, a real new employee with the same Workday ID would be found by the lookup and linked to the test record. S13 only inactivates them (RS:250).
   - Assumption: whether the lookup returns inactive records is unknown.
   - Fix: question 7.
2. **PRODUCTION-ONLY checks that are not in any cutover list.** MASTER 4.10 / 6.3 (MASTER:454-456, :526-536) has no N1-SSN check, no AB-20 trigger-list equality check, and no creates-workflow check (TRG-084). Approving the class as it stands approves checks nobody will run.
3. **Tested build differs from the cutover build.** Item 20, SG-1 and SG-2 are not in `3a02f26` (RS decision 14, RS:278). `src/lib/queueRetry.mjs:61` still uses one `MAX_RETRIES` for every source, so item 20 is not built. Its 2 lines stay BLOCKED (CLB-160, TRG-297). This is likely on the "Phase one cutover" group; flagged because the retest result depends on which commit S0-D deploys.
4. **Production properties missing.** `referral_other`, `care_coordinator_first_name`, `care_coordinator_last_name` and the coordinator status property answered 404 in production on 11/24 (PKG:106). The production deploy must wait for them (BP decision 64). If the code is deployed first, every Case run would fail on a missing property.
5. **A phase-one record for a person already in CentralReach.** For example, a rehired BT or a returning client entered as a new HubSpot record. The creates-workflow criteria (no CR ID, created after the cutover) do not stop it. What CentralReach's 409 matches on is unknown (OI-5 c), so a duplicate CR person is possible. The ledger classes these lines PHASE-TWO (BT-036, TRG-104, BCBA-045), but the event can happen in phase one.
   - Recommendation: when approving EXC-PHASE-TWO, add one runbook rule for staff (search CentralReach before ticking Entered on a person who may already exist), or accept the risk explicitly.
6. **The hand-off file is out of date on the push.** HO:12 says the branch is not pushed; `git status -sb` shows it is in sync with origin. Fix it the next time the hand-off is edited, so no one re-pushes or reasons from the wrong state.
