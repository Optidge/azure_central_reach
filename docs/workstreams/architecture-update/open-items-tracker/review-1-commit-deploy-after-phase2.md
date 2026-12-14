# Review 1: tracker items blocking "Commit", "Deploy to sandbox", "After cutover (phase one)", "Phase two" (34 items)

Reviewed 2026-11-24 (read-only; no HubSpot, CentralReach, Azure or Google call; no git write). Paths: W = `docs/workstreams/architecture-update/`; N = the side-session-notes folder of local_2ccd8fb8; BP = `W/BUILD-PLAN.md`; PKG = `W/BUILD-PACKAGE-DRAFT-2026-11-23.md`; RS = `W/sandbox-rounds/retest-run-sheet-2026-11-24.md`; HO = `W/SANDBOX-TESTING-HANDOFF.md`.

Facts checked first (they change several items):
- `git rev-parse HEAD origin/architecture-update` both return `fcb300e2fc20...`. The branch is pushed. Build `3a02f26` and testing files `fcb300e` are committed and on origin. `git status -sb` shows no "ahead".
- On the committed tree I ran `npm test` (1412 of 1412 pass, 0 fail, 0 skipped) and `npm run check:requirements` (passed). `src/` and `README.md` have no uncommitted change.
- Item 20 (sweep retry cap) is not in `src/`: `src/lib/queueRetry.mjs:61` uses one `MAX_RETRIES` for every source; `src/lib/retry.mjs:14,225`.
- `README.md:57` still reads `centralreachfunction`; `README.md:99` already names `HUBSPOT_EMPLOYEE_ID_PROPERTY`.

---

## 1 Summary

| Verdict | Count | Ids |
|---|---|---|
| CONFIRMED-OPEN | 11 | AZ-LIST, B38, D-1, P-1b, PT-49, PT-56, PT-58, README-APP, SG-0, SG-3, SG-4 |
| ALREADY-DONE | 5 | PT-18, PT-55, PUSH, V35, X-3 |
| STALE-OR-WRONG | 3 | D-2, PT-05, X-5 |
| DUPLICATE | 1 | PT-11 (of R-41) |
| NOT-NEEDED-FOR-PHASE-ONE | 14 | A-13, BP-11, O-62-P2, OI-1.11, OI-4, PT-09, PT-14, PT-15, PT-57, R-17, R-27, R-4, R-41, SG-5 |

Real phase-one cutover blockers in this group: **5** (AZ-LIST, D-1, PT-49, P-1b, README-APP). Three of them (AZ-LIST, D-1, PT-49) block the sandbox retest, which gates the cutover; P-1b and README-APP are code or doc work. Everything else is closable now, phase two, or housekeeping.

Corrections to the tracker's own labels:
- Items blocking "Commit" are stale. The commit is done (`3a02f26`). P-1b, SG-0 and PT-11 now belong to "before deploy / before cutover" or "next commit".
- PUSH is done.

---

## 2 Table

| id | verdict | blocks cutover? | owner | next action |
|---|---|---|---|---|
| A-13 | NOT-NEEDED-FOR-PHASE-ONE | no | Zeke | One-line "keep BL5"; add label 1107647 check to the phase-two review |
| AZ-LIST | CONFIRMED-OPEN | yes (retest gate) | Zeke | Say "approved; ask me at each step" |
| B38 | CONFIRMED-OPEN | no | United Care (via Danny), builder | Send the credential-label mapping question (cite OPEN-ITEMS row 8, not package Q21) |
| BP-11 | NOT-NEEDED-FOR-PHASE-ONE (already decided) | no | none | Close; Zeke's answer is on record |
| D-1 | CONFIRMED-OPEN | yes (retest gate) | Zeke, builder | Give the deploy word once P-1b is built (or accept deploy-twice) |
| D-2 | STALE-OR-WRONG | no | testing chat | Close the 11/17 list; do SU-3/SU-4 read at S0 |
| O-62-P2 | NOT-NEEDED-FOR-PHASE-ONE | no | builder | Build items 21, 22 before phase two; fix the comment at `mappedState.mjs:3-6` |
| OI-1.11 | NOT-NEEDED-FOR-PHASE-ONE | no | Zeke | None now; decide at phase-two readiness |
| OI-4 | NOT-NEEDED-FOR-PHASE-ONE | no | Zeke | Name an owner and scope (which API) after cutover |
| P-1b | CONFIRMED-OPEN | yes | Zeke (H-Q6), builder | Decide H-Q6; builder builds item 20 + test b2 (with SG-1, SG-2) |
| PT-05 | STALE-OR-WRONG | no | testing chat | Close; use CentralReach's usage page, not App Insights |
| PT-09 | NOT-NEEDED-FOR-PHASE-ONE | no | Zeke | Optional one-line question |
| PT-11 | DUPLICATE (of R-41) | no | none | Close; decided by decision 61 and guide insert E |
| PT-14 | NOT-NEEDED-FOR-PHASE-ONE | no | testing chat | Close, or one App Insights read (needs Zeke's word for az) |
| PT-15 | NOT-NEEDED-FOR-PHASE-ONE | no | builder | Revisit after phase one |
| PT-18 | ALREADY-DONE | no | none | Close; evidence below |
| PT-49 | CONFIRMED-OPEN | yes (retest) | testing chat, Zeke | Refresh rounds 1, 2, 4 after the deploy (run sheet S1) |
| PT-55 | ALREADY-DONE | no | none | Close; exact-list tests cover it |
| PT-56 | CONFIRMED-OPEN | no | Zeke | Accept |
| PT-57 | NOT-NEEDED-FOR-PHASE-ONE | no | Zeke, United Care | Keep on phase-two list |
| PT-58 | CONFIRMED-OPEN | no | testing chat | Copy reusable scripts into `scripts/sandbox/` |
| PUSH | ALREADY-DONE | no | none | Close |
| R-17 | NOT-NEEDED-FOR-PHASE-ONE | no | Zeke | Explain before BUILD-PLAN 9.8 step 3 |
| R-27 | NOT-NEEDED-FOR-PHASE-ONE | no | Zeke | Duplicates search inside 9.4 |
| R-4 | NOT-NEEDED-FOR-PHASE-ONE | no | Zeke, United Care | Per-batch field list before 9.8 step 3 |
| R-41 | NOT-NEEDED-FOR-PHASE-ONE | no | Zeke | Accept; sample read before phase two |
| README-APP | CONFIRMED-OPEN | yes (cutover runbook) | builder | Change `README.md:57` to `centralreachserverless` |
| SG-0 | CONFIRMED-OPEN | no (docs) | builder | Record the verdict in decision 68 and WAVE-2-LOG; fix "uncommitted/pending" text |
| SG-3 | CONFIRMED-OPEN | no | builder | Optional own reason sentence |
| SG-4 | CONFIRMED-OPEN | no | builder | Optional two tests |
| SG-5 | NOT-NEEDED-FOR-PHASE-ONE | no | Zeke, CentralReach support, builder | Send the SSN-read question to CentralReach support |
| V35 | ALREADY-DONE | no | none | Close; `README.md:99` |
| X-3 | ALREADY-DONE | no | builder | Close; two residuals folded into SG-0 and O-21 |
| X-5 | STALE-OR-WRONG | no | builder | Close; the commit already happened |

---

## 3 Per item detail

Format: verdict; requirement accurate?; fix right?; before cutover?; who and exact action; Zeke question; evidence. "Fact" = checked; "Assumption" = not checked.

### A-13 Check the NY Medicaid label held only in CentralReach
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE.
- **Requirement:** accurate. BL5 sends NY Medicaid `1107647` when `ny_insurance_labels` holds "MCD FFS-NY" (`src/mappings/employees/buildEmployeePayload.mjs:188-189`); the label is managed, so an existing BCBA holding it only in CentralReach would lose it on the first update (PKG:921, question 8).
- **Fix right?** Yes, simplest: no build change, add a check to the phase-two review (PKG:921). Fact: production has 0 linked BCBAs (BP O-62, L1059), so a phase-one record cannot lose a label it never had; a BCBA the integration creates starts from the integration's own label set.
- **Before cutover:** no.
- **Who/next:** Zeke one line; testing chat adds label `1107647` to the D19 existing-records review.
- **Zeke question:** in Q-list 5. Recommended: yes keep BL5. PKG line 64 says Q8 is not covered by "apply your recommendation", so it is genuinely undecided, but harmless.
- **Evidence:** PKG:921, PKG:894; BP:1059.

### AZ-LIST Approve the Azure write list for the retest
- **Verdict:** CONFIRMED-OPEN.
- **Requirement:** accurate (standing rule: every Azure write needs Zeke's word; memory "Live calls on test records OK" excludes Azure).
- **Fix right?** Right, with a warning: the list in the tracker matches RS: deploy and email receiver (RS:21, 116), gate settings (RS:147), poller on (RS:165), `INTAKE_POLLER_SCHEDULE` removal for S4 and restore (RS:84), S13 poller back. It does **not** cover production Azure writes (BP 9.7, L998), which are a separate list for the cutover.
- **Before cutover:** yes, as the retest cannot start without it. It is one approval, not work.
- **Who/next:** Zeke replies "approved, ask at each step" (or approves line by line).
- **Evidence:** RS:11, 21, 25, 26, 84, 116, 147, 165.

### B38 Credential labels (Aetna, Cigna, Carelon, CO Medicaid)
- **Verdict:** CONFIRMED-OPEN, not a blocker.
- **Requirement:** accurate: guide L416-417 and L691-692 say the labels exist (Aetna 1107649, Cigna 1107650, Carelon 1132654, CO Medicaid 1107651) but the HubSpot-option-to-label mapping needs confirmation; decision 25 (BP:164) says labels the guide does not document are not built; BL6 (BP:704) "not built".
- **Fix right?** The action is right but the reference is wrong: "package question 21" is the promote-workflow question (PKG:944), closed. The mapping question lives in OPEN-ITEMS row 8 (`W/OPEN-ITEMS.md:127`); no drafted question for United Care exists in the package. A builder or the orchestrator must write it.
- **Before cutover:** no, by decision 25. Effect on phase one: a BCBA the integration creates gets NY Medicaid and LBA labels only; Aetna, Cigna, Carelon and CO Medicaid are added by hand in CentralReach. United Care should be told.
- **Who/next:** orchestrator drafts the question ("for each option in `ny_insurance_labels`, `co_insurance_labels`, `nj_insurance_labels`, which CentralReach label should it send? Aetna-NY, Cigna-NY, Carelon-NY, Aetna-CO, Cigna-CO, Carelon-CO, MCD-NJ, Horizon-NJ"); Danny sends it to Sara.
- **Zeke question:** Q-list 6.
- **Evidence:** guide-extract L416-417, L578, L691-692; BP:164, 704, 1108; `W/OPEN-ITEMS.md:127`; `W/guide-to-code-trace-2026-11-24.md:161, 266`.

### BP-11 New Mexico and Virginia employee labels
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE; the decision is already on record.
- **Requirement:** accurate: guide L234 says to send NM Employee / VA Employee when a BCBA or BT/RBT later uses those states; guide L413 and L439 say "skip for now". Latest dated note wins (L218-234, G19).
- **Decided (verbatim, Zeke 2026-11-23, PKG:707):** "These are pending the client beginning work in these states. Once ready we will include this to the code that handles the labels." PKG:160 lists it as "Deferred ... Not in this package"; PKG:708 "a record whose `location` is New Mexico or Virginia gets no state label and the warning `unmapped_work_state`".
- **Fix right?** Yes. The constants exist (`src/constants/centralReach.mjs:24-25`, per PKG:711).
- **Before cutover:** no. The 8 NM and 2 VA BCBAs are existing production records (phase two). A new NM or VA BCBA created in phase one would get no state label plus a warning, which is the accepted behaviour.
- **Who/next:** none. The tracker field `needs_zeke_decision: true` is wrong; mark decided.
- **Evidence:** PKG:704-711; guide-extract L218, L234, L413, L439; BP:154 (decision list row 15).

### D-1 Deploy word
- **Verdict:** CONFIRMED-OPEN.
- **Requirement:** accurate. Deployed code is `655b385` (HO state section; round-1-log L22). Fact: origin now holds `fcb300e`, so the "deploy from the pushed head" precondition is met (PUSH).
- **Fix right?** Right order (deploy with poller off, SU-1 proves `MAPPING_VERSION` `stage7-2026-11-23` and equal hashes, then refresh records, then poller on): RS:114-117, RS:65 point 4. One catch: **`3a02f26` does not contain item 20, SG-1 or SG-2** (RS:39, RS:278 decision 14). If Zeke deploys now, he must accept a second deploy plus a re-run of S2 and the S10 sweep read after they land. If the builder builds P-1b first (small), one deploy serves the retest and the cutover.
- **Before cutover:** yes (retest gate).
- **Who/next:** Zeke gives the deploy word in chat; testing chat runs `git archive <commit>` then `npm ci --omit=dev` then `func azure functionapp publish centralreachserverless --javascript` (RS:116); not the README's name.
- **Zeke question:** Q-list 3 and 4.
- **Evidence:** RS:39-41, 114-117, 278; HO "Live state and git".

### D-2 Read the Azure sandbox settings before the deploy
- **Verdict:** STALE-OR-WRONG. Most of the 11/17 list was done on 11/23.
- **Fact (round-1-log.md):** portal settings for `52311591` set (L24 area), six unused settings removed (L29), `ALLOW_EMPLOYEE_CREATE` true / `PUT_ONLY_MODE` false confirmed (L28), dead letters purged 406 and 628 and read back 0 (L33), dead-letter alert created (L31; it emails the subscription Owner role only), poller and queue functions left enabled.
- **Still true:** (1) the alert needs a real receiver (Danny or a shared inbox): RS:116 adds it at S0-D. (2) A fresh read of settings before the deploy: SU-3 (`sandbox-test-matrix.md:399`) and RS:97 item 1 already plan it. One gap: RS:97 runs `--query "[].name"` (names only). BR4-C needs the **value** of `ALLOW_EMPLOYEE_CREATE`; `config.mjs:298-306` blocks employee creates unless it is exactly `true` and `PUT_ONLY_MODE` is `false`. SU-3's text says "names / non-secret values", so the command in RS:97 should print those two values.
- **Before cutover:** no as its own item (covered by SU-3 at S0).
- **Who/next:** close D-2; the testing chat widens the RS:97 command to print the two non-secret values.
- **Evidence:** round-1-log.md L22-35; `src/lib/config.mjs:297-306`; RS:97, 116.

### O-62-P2 Label-only retry and the mapping-version bump rule (items 21, 22)
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE.
- **Requirement:** accurate (BR14, BR19). Decided "Yes to all please" with timing "before the existing-records phase" (PKG:1208-1213; BP:1059).
- **Fix right?** Item 21 (smaller variant: save hashes without the `labels` key, then throw) and item 22 (a rule, no code) are the reviewer's simplest versions (PKG:1232-1238). Fact: the comment at `src/lib/mappedState.mjs:3-6` still says "Change this value whenever ... a mapper changes what it sends", which contradicts the decided rule 22; only that comment changes.
- **Before cutover:** no. Phase one cost of not having it: one unconfirmed label POST re-sends the update (about 30 calls per Case, 8 per employee, PKG:1218). Not a correctness issue.
- **Who/next:** builder, before the existing-records phase; comment fix can ride with P-1b.
- **Evidence:** PKG:1208-1238; BP:1059; `mappedState.mjs:3-6`.

### OI-1.11 Checklist ticks on up to 264 existing employees
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE.
- **Requirement:** accurate (`W/OPEN-ITEMS.md:33`; BR3, BR4; D19). The two-box gate keeps existing employees out while both boxes are blank.
- **Fix right?** "Decide at readiness" is right (OPEN-ITEMS L33 says "production gate keeps existing employees out until United Care confirms them").
- **Before cutover:** no.
- **Who/next:** none until phase-two readiness (BP 9.2, 9.4).
- **Evidence:** `W/OPEN-ITEMS.md:33`; BP:993-995.

### OI-4 Name an owner for the API version migration
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE.
- **Requirement:** none stated in the tracker. Source: `W/OPEN-ITEMS.md:177` "Separate workstream. Needs an owner and an endpoint list; target before March 2027." The scope is unclear: BP O-25 (L1046) is about HubSpot API versions, and `grep` of `src/` finds only `/crm/v3` (11 calls) and `/crm/v4` (1). Assumption: this is the HubSpot date-based version change; the record does not say.
- **Fix right?** Naming an owner is fine but incomplete; first state which API and the deadline source. Not verified here (no web access to the HubSpot notice).
- **Before cutover:** no.
- **Who/next:** Zeke names an owner after cutover.
- **Evidence:** `W/OPEN-ITEMS.md:177`; BP:1004, 1046.

### P-1b Build item 20 (sweep retry cap) "before the commit"
- **Verdict:** CONFIRMED-OPEN, but the "Commit" label is stale: P-1 is done (`3a02f26`, RS:39). The real timing is "before the production cutover; ideally before the sandbox deploy".
- **Requirement:** accurate: package item 20 "Before cutover", decided "Yes to all please" (PKG:74, 1208); ledger lines CLB-160 and TRG-297 BLOCKED on it. Fact: not built (`src/lib/queueRetry.mjs:61`; `retry.mjs:14,225`).
- **Fix right?** The build is right and small: `dailySweep` messages only get 1 queue retry; pollers keep 5; `SYNC_IN_PROGRESS` and `CR_CREATE_PENDING` keep the full schedule (PKG:1228-1229). It does not stop the daily full re-send of a permanent error (H-Q6, PKG:1230, 1295-1299).
- **Before cutover:** yes, by Zeke's decision. Honest phase-one note: the sweep queues only gated linked records, and phase one has few. At 6,300 calls a month per stuck Case (PKG:1196), about 24 stuck Cases would use the whole 150,000; so it is a cheap safeguard, not an emergency.
- **H-Q6 recommendation:** No, keep error records in the sweep. Reason: phase one runs unattended and the daily re-queue is the only self-heal after a CentralReach outage; item 20 already cuts the retry cost; the daily call alarm (item 19) catches a storm. An error record re-sent daily costs about 30 calls a Case (PKG:1128-1129).
- **Who/next:** Zeke answers H-Q6; fresh builder chat builds item 20 with offline test b2, SG-1, SG-2 and the README fix in one commit and names the changed files for SU-1 (RS:40).
- **Zeke question:** Q-list 2 and 3.
- **Evidence:** PKG:1196, 1208, 1223-1230, 1295-1299; RS:40, 236, 278; ledger lines CLB-160, TRG-297.

### PT-05 Take the 11/24 CentralReach call count from the logs
- **Verdict:** STALE-OR-WRONG.
- **Fact:** the tracker's fix is wrong. App Insights sees the integration only; research scripts (97 percent of 11/24's calls) and token requests never reach it (PKG:1210 area, item 19 condition 1). CentralReach's own usage page is the only complete count (PKG:1286 H-Q1, 1310). HO now derives 157 calls from the run files and says "about 180" is unsupported.
- **Before cutover:** no. The count that matters is the billing-month figure from CentralReach's usage page (H-Q1).
- **Who/next:** close; Zeke or Danny read the usage page once (H-Q1) for the baseline.
- **Evidence:** HO "CentralReach live findings today"; PKG:1286, 1310.

### PT-09 Ask Zeke whether his cut-off message lost anything
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE; it cannot affect a record.
- **Fact:** the cut-off text is about worker model choice ("Use the best model for the most importance pieces of the build please. I ne"). The memory entry "Worker models to production" holds the complete rule, and later messages gave many further rulings. Assumption: nothing lost.
- **Who/next:** optional one-line question.
- **Zeke question:** Q-list 9 (optional).
- **Evidence:** `N/previous-testing-chat-open-items-2026-11-24.md:19`.

### PT-11 Relay the build chat's "blank supplier sends nothing" point
- **Verdict:** DUPLICATE of R-41 (the consequence), and the rule is decided.
- **Fact:** decision 61 (BP:200) records the rule "a blank typed supplier sends nothing", on Zeke's closing sentence "On the remaining open items, apply your recommendation" (PKG:1084 line 64 scope; BP:200). Guide insert E, approved "Yes, all 7", also says "blank supplier sends nothing" (`GUIDE-INSERT-DRAFT-PRODUCTION-GATING-2026-11-23.md:60`). The consequence the build chat raised is O-66 / R-41 (BP:1063, 1225): a stale name in 131308 is never cleared.
- **Before cutover:** no. Phase one: a new Case with no BCBA and blank supplier gets no 131308 key, so nothing stale exists. Only existing records (186 linked Cases) can hold a stale name.
- **Who/next:** close; handle under R-41.
- **Evidence:** BP:200, 1063, 1225; PKG:1084; `apply-recency-guide-draft-log-2026-11-24.md:22`.

### PT-14 Check logs for the minutes the poller was on
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE.
- **Fact:** the poller run was on sandbox `52311591` with the old code. Every linked sandbox record gets one full re-send after the new deploy anyway (decision 60, BP:199), and the retest refreshes the test records (RS:125). The log read is information only and needs an `az`/App Insights read.
- **Who/next:** close, or the testing chat does one KQL read at S0 on Zeke's word.
- **Evidence:** BP:199; RS:65, 125.

### PT-15 Reassess item 23 (External System ID read) after phase one
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE.
- **Fact:** item 23 was dropped because guide L267 says the CR client read does not return the External System ID (PKG:1210 table, line 23). The live read returns it when set and omits it when blank (tracker state; B21 reads in `centralReachClient.mjs`). Since it is omitted when blank, the lookup still cannot be removed for new records, so the saving is limited to linked clients. Not a correctness matter.
- **Who/next:** revisit after the first month of phase one with real call counts.
- **Evidence:** PKG:1208-1213; BP:196 (decision 57).

### PT-18 Independent run of the tests on the commit tree
- **Verdict:** ALREADY-DONE.
- **Evidence (fact, this review):** on `/Users/zeke/Desktop/projects/client_projects/Optidge/azure_central_reach`, HEAD `fcb300e`, `npm test` printed "tests 1412, pass 1412, fail 0, cancelled 0, skipped 0"; `npm run check:requirements` printed "check:requirements passed." `git diff HEAD -- src README.md` is empty. The run was by this reviewer, not the build chat. `check:triggers` was started, its pass line was not captured.
- **Caveat:** the build commit also ran 1412 per its message.
- **Who/next:** close.

### PT-49 Refresh sandbox test records after the deploy
- **Verdict:** CONFIRMED-OPEN.
- **Requirement:** accurate (B5, T2). The decoy `1980-07-04` sits in `date_of_birth` on BCBAs of rounds 1, 2, 4; the new build reads `date_of_birth` (decision 53) and would send it as a real date (RS:65 fail condition: "1975-03-09 or 1980-07-04 in CR").
- **Fix right?** Yes, and the order is right: after the deploy. The run sheet already includes round 4 ("same for rounds 2 and 4", RS:125), so the "Zeke has not answered" point is moot: round 4 is in the plan.
- **Before cutover:** yes (retest step S1).
- **Who/next:** testing chat after S0-D: `node scripts/sandbox/create-test-records.mjs --round 1 --write --refresh`, then rounds 2 and 4 (RS:125).
- **Zeke question:** none new; folded into Q-list 5.
- **Evidence:** RS:65, 125; BP:192, 204 (decisions 53, 65).

### PT-55 No test for the 34 archived "Prior" Case fields
- **Verdict:** ALREADY-DONE (effectively).
- **Fact:** the exact-list tests pin the entire Case request list, so no archived field can be requested: `src/tests/smoke/stage4and5PropertyLists.test.mjs:97` ("the Case mapped list holds exactly the HubSpot sources of the built Case requirements") and the system/trigger list test. `apply-recheck-log-2026-11-24.md:66` already records this. A named test would need the 34 names, which are recorded nowhere; BP:675 says the fields "are not mapped".
- **Who/next:** close; Zeke accepts.
- **Evidence:** as above.

### PT-56 Lighter review of guide lines 705-1280 and 1616-1754
- **Verdict:** CONFIRMED-OPEN (low).
- **Fact:** `requirements-review-2026-11-24/00-MASTER.md:754, 1183` state 100 lines in those ranges were judged context, not read clause by clause, except L739. Since then the guide-to-code trace accounted for 192 rows incl. L1722 and L1736 (change detection) and found DIFF-U = 0, and the coverage ledger classified 354 lines.
- **Fix right?** "Accept" is right; the residual risk is small and covered by the retest.
- **Before cutover:** no.
- **Zeke question:** Q-list 7.
- **Evidence:** MASTER:754, 1183; `W/guide-to-code-trace-2026-11-24.md:39, 50, 136`; HO "Guide-to-code trace".

### PT-57 Phase-two data findings from 11/24
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE. Every item is existing production data: 4,654 BT/RBTs with no type (decision 35, BP:174: no role label managed, no warning for blank), NM/VA BCBAs (BP-11), 69 hand-entered 138851 values, 6 "None" allergy Cases, 11 Comorbid/Maladaptive-only Cases (K18), 2 Colorado " BCBA" Cases, one employee's flags. A phase-one record starts blank, so none applies.
- **Who/next:** keep on the phase-two list (United Care list). Note the 69 hand-entered values and 6 "None" allergies are overwritten at the first update of those Cases (BP:202, 203), so they need a United Care heads-up before phase two.
- **Evidence:** BP:174, 202-203; PKG:93.

### PT-58 Move reusable check scripts out of the scratchpad
- **Verdict:** CONFIRMED-OPEN (housekeeping).
- **Fact:** the four files still exist, in `/private/tmp/claude-501/-Users-zeke-Desktop-projects-client-projects-Optidge-azure-central-reach/d7770116-42ec-4e62-8286-1ea700ab345a/scratchpad/` (`b21-client-read-shape.mjs`, `item1-employee-read-shape.mjs`, `prod-btrbt-dob.mjs`, `guide2md.py`). `scripts/sandbox/` holds none of them.
- **Fix right?** Yes, but only move those that will be rerun. `prod-btrbt-dob.mjs` is a production read, so it must keep the guarded GET-only pattern (memory: HubSpot production read-only). Do it in the next commit of testing files.
- **Before cutover:** no.
- **Who/next:** testing chat copies the reusable two into `scripts/sandbox/`, commit on Zeke's word.

### PUSH Push architecture-update
- **Verdict:** ALREADY-DONE.
- **Evidence (fact):** `git rev-parse HEAD origin/architecture-update` returns `fcb300e2fc20...` for both; `git status -sb` header is `architecture-update...origin/architecture-update` with no "ahead".
- **Who/next:** close. The deferred "do not merge main now" rule stays (HO).

### R-17 81 of 100 sampled Client IDs do not resolve
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE.
- **Requirement:** accurate (BR8, N4); BP:1210 blocks "9.8 step (3)" (existing-record updates). A phase-one Case gets its Client ID from the integration's own create, so it resolves. A hand-typed ID is trusted (decision 19, BP:158), but a hand-linked record is an existing record and is held out by the gates.
- **Fix right?** The explanation before step 3 is right (BP:996 9.5).
- **Before cutover:** no.
- **Who/next:** Zeke, before phase two.
- **Evidence:** BP:158, 996, 999, 1210.

### R-27 Two HubSpot records holding one CentralReach ID
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE.
- **Fact:** accepted as decision 19 (BP:1195); the read-only search is part of 9.4 (BP:995). A new phase-one record gets a fresh ID, so two records cannot share it. No code check exists.
- **Evidence:** BP:995, 1195.

### R-4 CentralReach values overwritten on pre-go-live records
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE.
- **Fact:** BP:1198: "existing records are a separate phase, reviewed before their updates box is ticked (package D19)". Phase-one records have no pre-go-live CentralReach data. Related risk O-29 (do staff edit mapped fields in CentralReach) is a phase-one cutover item for United Care, not in this group.
- **Who/next:** per-batch list of changing field names before 9.8 step 3 (builder prepares, Danny sends).
- **Evidence:** BP:999, 1049, 1198.

### R-41 Stale Supervising BCBA name never cleared
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE.
- **Fact:** decision 61 (BP:200) and R-41 (BP:1225): 186 linked Cases have no BCBA and a blank supplier; how many hold a name in CentralReach is not verifiable here. All 186 are existing linked Cases, so they are phase two. Accepting is the stated recommendation (PKG, Zeke's closing sentence).
- **Fix right?** Accept; read a sample of 10 before phase two; an optional "clear" rule is a later decision.
- **Zeke question:** Q-list 10.
- **Evidence:** BP:200, 1063, 1225.

### README-APP README deploy command names the wrong Function App
- **Verdict:** CONFIRMED-OPEN.
- **Fact:** `README.md:57` reads `func azure functionapp publish centralreachfunction`; the app is `centralreachserverless` (HO; RS:116, P-15 RS:41). Also missing `--javascript` that RS:116 uses.
- **Priority correction:** the tracker says blocker on "Deploy to sandbox". RS:19 and RS:41 say P-15 "does not block S0-D": the run sheet gives the right command. It does gate the production cutover runbook. One-line edit.
- **Before cutover:** yes (cheap).
- **Who/next:** builder: edit `README.md:57` to `func azure functionapp publish centralreachserverless --javascript`; ride with P-1b commit.
- **Evidence:** `README.md:57`; RS:19, 41, 116.

### SG-0 Record the SSN guard review verdict
- **Verdict:** CONFIRMED-OPEN (docs only).
- **Fact:** the verdict is in `N/build-chat-2-ssn-guard-REVIEW-2026-11-24.md:7, 131-139`: no blockers, 2 should-fix, 4 nits, "Safe to commit: yes". The committed docs still say: BP:207 "Built (uncommitted) ... Independent review of this pass: pending"; BP:206 "Built (uncommitted)"; `WAVE-2-LOG.md:321` "review pending"; `WAVE-2-LOG.md:342` "O-74 (SSN guard review pending ...)". "Uncommitted" is now wrong too (commit `3a02f26`).
- **Fix right?** Yes; add: the two should-fixes are SG-1 and SG-2 (not built). The "Commit" label is stale; do it in the next docs commit.
- **Before cutover:** no, but decision 68's own rule (every pass reviewed and recorded) is met only once it is written.
- **Who/next:** builder; then rerun `npm test` and the two checks; commit on Zeke's word given in the build chat (HO "Hard rules").
- **Evidence:** as above.

### SG-3 Clearer HubSpot message when the SSN guard stops an update
- **Verdict:** CONFIRMED-OPEN, optional.
- **Fact:** `src/lib/centralReachClient.mjs:656-672` throws the generic read-failure error with `reasonField` `contact.ssn`. The review's nit 3 (`REVIEW:46-52`) is accurate. BR21 (no values) is met.
- **Fix right?** Right and small; do it only if it can ride with P-1b. Value: a HubSpot admin sees what to fix.
- **Before cutover:** no.
- **Who/next:** builder: a distinct reason sentence naming `contact.ssn`; no value.

### SG-4 Two SSN guard behaviours not pinned by tests
- **Verdict:** CONFIRMED-OPEN, optional.
- **Fact:** `src/lib/mappedState.mjs:485-491` regex has no `m` flag so `"123456789\n"` is rejected today (JS `$` does not match before a trailing newline); the test gap is real (`REVIEW:55-59`), the library-level guard at `centralReachClient.mjs:683` can be deleted without a failing test.
- **Before cutover:** no.
- **Who/next:** builder adds `"123456789\n"` and `"123-45-6789\nX"` to the stopped cases, plus one direct `createOrUpdateEmployee` test.

### SG-5 SSN guard edge cases: all zeros and other key names
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE as a code change; the CentralReach answer behind it matters before cutover.
- **Fact:** the guard passes blank, 9 digits and `ddd-dd-dddd` (`mappedState.mjs:485-491`); `000-00-0000` passes; only a key named `ssn` (any case) is guarded. L2 found no filled SSN on 15 production employees and no `social` or `taxid` key (`cr-live-checks-L1-L3-2026-11-24.md:23, 136, 139`). So whether a filled SSN reads full or masked is unknown.
- **Why it matters for phase one:** an employee the integration creates has no SSN, but staff may add one in CentralReach later; if the read masks it, the guard turns every later core update of that person into a permanent `error` (safe, no overwrite). That is the cutover check N1-SSN in master 4.10 (RS:243), tracked as NL-d (another group).
- **Fix right?** Yes: wait for the answer, then extend only if a zero mask or other key exists.
- **Who/next:** Zeke sends CentralReach support the question in `cr-live-checks-remaining-2026-11-24.md:87`.
- **Zeke question:** Q-list 8.

### V35 Mention HUBSPOT_EMPLOYEE_ID_PROPERTY in the README
- **Verdict:** ALREADY-DONE.
- **Evidence:** `README.md:99` lists `HUBSPOT_EMPLOYEE_ID_PROPERTY`; `src/lib/config.mjs:410, 451`; `local.settings.example.json` changed in `3a02f26`.

### X-3 Bring BUILD-PLAN and build docs up to date
- **Verdict:** ALREADY-DONE, with two residuals.
- **Fact:** committed BUILD-PLAN no longer shows the stale entries: decision 55 (L194), C10 (L634), C12 (L636), C13 (L637), C25-C28 (L649-652), C36 (L660), B5 (L685), B10 (L690), O-27 and O-52 to O-60 (closed, L1133-1141) all carry the 11/24 outcomes. Residuals: K1 (L739) and the Stage 6 note (L939) still wait on O-21, which needs Zeke's one-line confirmation (HO "Contact workflow O-21"; do not close without his word); and the "uncommitted/pending" text (SG-0).
- **Who/next:** close; track the residuals under SG-0 and O-21.

### X-5 Earlier "hold the commit" instruction is lifted
- **Verdict:** STALE-OR-WRONG. The commit was made (`3a02f26`), so no hold applies. Still true for the next commit: the signal is Zeke's word given in the build chat; a relayed word is not accepted (HO "Hard rules").
- **Who/next:** close; put that rule in the fresh builder's brief (already in `N/build-chat-2-handover-FINAL`).

---

## 4 Questions for Zeke

Group A, starting the retest (answer together)
1. **Approve the Azure write list (AZ-LIST) with "ask me at each step"?** Recommended: yes. Why: it only unlocks the sequence; each Azure write is still asked.
2. **H-Q6: should the daily sweep skip records that are in error?** Recommended: no. Why: phase one runs unattended and the sweep is the only self-heal after a CentralReach outage; item 20 already caps the retry cost.
3. **Build item 20 (plus SG-1, SG-2, the README fix) first, then deploy once?** Recommended: yes. Why: one deploy then serves both the retest and the cutover; deploying `3a02f26` now means a second deploy plus re-running S2 and the S10 sweep read (RS:278, decision 14). If speed matters more, say "deploy now" and accept the repeat.
4. **Your deploy word (D-1): "deploy to sandbox, poller off" once Q3's commit exists.** Recommended: give it then. (Branch is already pushed.)
5. **Refresh sandbox rounds 1, 2 and 4 after the deploy (PT-49)?** Recommended: yes, already in the run sheet. Same breath: **keep BL5 as built and check label 1107647 at phase two (A-13)?** Recommended: yes.

Group B, questions to the client
6. **May Danny send United Care the credential-label mapping question (B38)?** Recommended: yes, any time after cutover; mention that Aetna, Cigna, Carelon and CO Medicaid labels will be added by hand on new BCBAs until answered.
7. **Accept the lighter review of guide lines 705-1280 and 1616-1754 (PT-56) and close PT-55 as covered by the exact-list tests?** Recommended: yes. Why: later passes (trace, ledger, recency audit) covered them.
8. **May we send CentralReach support the SSN question (SG-5/NL-d): does `GET .../contacts/employee/{id}` return a filled SSN in full or masked?** Recommended: yes, before cutover. Why: it decides whether the guard ever stops a phase-one update.

Group C, phase-two and housekeeping (one line each; no cutover impact)
9. **Optional (PT-09): was anything lost after "I ne..."?** Recommended: skip unless you remember something.
10. **Accept R-41 for phase one and read a sample before phase two?** Recommended: yes. Same answer covers R-4, R-17, R-27, OI-1.11: "decide at phase-two readiness".
11. **Who owns the API version migration (OI-4) and which API is it?** Recommended: Optidge builder, ticket after cutover, scope = HubSpot `/crm/v3`/`v4` calls (the only versions in `src/`).

Already decided, no question needed: BP-11 (Zeke 2026-11-23, quoted above); PT-11 (decision 61).

---

## 5 Items that can be closed now

| id | Evidence |
|---|---|
| PUSH | HEAD and `origin/architecture-update` both `fcb300e` (git rev-parse) |
| PT-18 | Reviewer run: `npm test` 1412/1412, `check:requirements` passed, `src/` clean vs HEAD |
| V35 | `README.md:99`; `config.mjs:410,451` |
| X-3 | BUILD-PLAN L194, 634-660, 685, 690, 1133-1141 updated (residuals tracked under SG-0 and O-21) |
| X-5 | commit `3a02f26` exists |
| D-2 | round-1-log.md L22-35 (settings, removal, purge, alert done 11/23); SU-3 re-reads at S0 |
| PT-05 | wrong fix; HO derives 157 calls; usage page is the real count (PKG:1286) |
| PT-11 | decision 61; guide insert E; consequence is R-41 |
| PT-55 | `stage4and5PropertyLists.test.mjs:97`; `apply-recheck-log-2026-11-24.md:66` |
| BP-11 | PKG:707 verbatim Zeke answer |
| PT-14 | information only, sandbox, superseded by the full re-send |

---

## 6 Launch risks not (clearly) on the tracker

1. **The promote-workflow filter on production (HO "Promote workflows").** A linked existing record whose creates box is ticked by mistake would start receiving updates (a phase-two record entering phase one). The recommended filter ("created after the cutover date, or updates not already true") is awaiting Zeke and the lists' IDs and filters are unverified. May sit on the tracker in another group; I did not see it in mine.
2. **No United Care question exists for the credential labels.** B38 cites package question 21, which is the closed promote-workflow question (PKG:944). The mapping question is only a row in `W/OPEN-ITEMS.md:127`.
3. **Production blocker for the deploy: four Case properties answer 404 in production** (`referral_other`, the two coordinator names, `coordinator_export_status`; decision 64, BP:203), so a production deploy before they exist makes every Case run stop with `HUBSPOT_PROPERTY_MISSING` (R-45). Probably tracked elsewhere (BP 9.6, L997); confirm it is.
4. **Production Azure writes have no approval list.** AZ-LIST covers the sandbox retest. The cutover writes in BP 9.7 (L998: portal settings, gate settings, alert with receiver, `INTAKE_POLLER_SCHEDULE` removed, deploy) need their own list and Zeke's word at each step.
5. **A real SSN in CentralReach after creation.** If CentralReach masks a filled SSN, any later core update of a phase-one employee that staff add an SSN to ends as a permanent `error` (safe but visible). Acceptable only with the CentralReach answer (Q8) and a note to United Care.
6. **Item 22's rule contradicts the live comment** at `src/lib/mappedState.mjs:3-6` ("bump whenever a mapper changes what it sends") while decided rule 22 is narrower; a future builder could bump the version and trigger a 16,800-call re-send (BP:1059). One-line comment fix with P-1b.
