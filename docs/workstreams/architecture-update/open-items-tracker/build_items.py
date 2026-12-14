"""Builds open-items.json for the Phase 1 Launch Tracker.

Every field traces to a source file (named in `sources`). Where a source
gives no recommendation, the text says "(tracker's suggestion)".
"""
import json, re, sys

OUT = sys.argv[1]

OWN = {
    "Z": "Zeke",
    "UC": "United Care (Danny, Sara)",
    "CR": "CentralReach support",
    "B": "builder chat",
    "T": "testing chat",
}
BLOCKS = ["Commit", "Deploy to sandbox", "Sandbox retest", "Phase one cutover",
          "After cutover (phase one)", "Phase two"]
BK = {"C": BLOCKS[0], "D": BLOCKS[1], "R": BLOCKS[2], "P1": BLOCKS[3],
      "A": BLOCKS[4], "P2": BLOCKS[5]}
PR = {"b": "blocker", "s": "should", "n": "nice"}

items = []


def I(id, title, group, blocks, prio, zeke, owner, req, state, rec, why, src, lines=None):
    assert re.fullmatch(r"[A-Za-z0-9_\-.~:@+]{1,60}", id), id
    assert len(title.split()) <= 12, (id, title)
    it = {
        "id": id,
        "title": title,
        "group": group,
        "requirement_failed": req,
        "state": state,
        "recommendation": rec,
        "why": why,
        "owner": [OWN[o] for o in owner.split(",")],
        "blocks": BK[blocks],
        "needs_zeke_decision": zeke,
        "priority": PR[prio],
        "sources": src,
    }
    if lines:
        it["lines"] = lines
    items.append(it)


BC = "build-chat-2-open-items-2026-11-24.md"
HO = "build-chat-2-handover-FINAL-2026-11-24.md"
SSR = "build-chat-2-ssn-guard-REVIEW-2026-11-24.md"
SSG = "build-chat-2-ssn-guard-2026-11-24.md"
FWR = "build-chat-2-field-wipe-fix-REVIEW-2026-11-24.md"
B2 = "build-chat-2-gate-followup-B2-2026-11-24.md"
PT = "previous-testing-chat-open-items-2026-11-24.md"
RC = "sandbox-coverage-recheck-2026-11-24.md"
AR = "apply-recheck-log-2026-11-24.md"
AC = "apply-C-and-audit-log-2026-11-24.md"
LG = "sandbox-coverage-ledger-2026-11-24.md"
GT = "guide-to-code-trace-2026-11-24.md"
L13 = "cr-live-checks-L1-L3-2026-11-24.md"
CRU = "cr-update-semantics-and-sendback-risks-2026-11-24.md"
CLR = "cr-live-checks-remaining-2026-11-24.md"
PW = "PROMOTE-WORKFLOW-PROMPT-2026-11-24.md"
GD = "apply-recency-guide-draft-log-2026-11-24.md"
GI = "GUIDE-INSERT-DRAFT-PRODUCTION-GATING-2026-11-23.md"
SL = "apply-recency-slices-log-2026-11-24.md"
STH = "SANDBOX-TESTING-HANDOFF.md"
RS = "sandbox-rounds/retest-run-sheet-2026-11-24.md"
CO = "coordinator message 2026-11-24"

REL = "Release steps"
CODE = "Code fixes"
SEND = "CentralReach send-back checks"
TEST = "Test plan and coverage"
SBX = "Sandbox set-up"
LIVE = "Live CentralReach tests"
HSP = "HubSpot production set-up"
AZ = "Azure, budget and monitoring"
GUIDE = "Google Doc (guide)"
DATA = "Data and United Care answers"
RULE = "Rules to decide"
HK = "Housekeeping"

# ---------------------------------------------------------------- Commit
I("X-3", "Bring BUILD-PLAN and build docs up to date", REL, "C", "s", False, "B",
  "Docs are checked by npm test and check:requirements; latest requirement wins (recency audit 2.7).",
  "The build chat wrote decisions 67 to 69 into BUILD-PLAN, OPEN-ITEMS and WAVE-2-LOG (uncommitted). The recency audit (BUILD-PLAN as of 11/24 10:53) listed stale entries: decision 55 text, C10, C12, C13, C25, C26, C28, C36, B5, B10, K1, K5, the Stage 6 note, and O-21, O-27, O-52 to O-60 still shown open. Not re-checked since.",
  "Build chat reviews the doc diff, fixes the stale entries listed in the slices log section 5.5, then commits the docs with the code.",
  "A plan committed out of date would contradict the code it ships with.",
  [f"{BC} X-3", f"{PT} PT-54", f"{SL} section 5.5"])

I("SG-0", "Record the SSN guard review verdict in the build docs", REL, "C", "s", False, "B",
  "Every pass is independently reviewed and recorded before commit (decision 68).",
  "The review is done: safe to commit, no blockers, 2 should-fix items and 4 nits. The verdict is not yet written into BUILD-PLAN decision 68 or WAVE-2-LOG section 14.",
  "Record the verdict in BUILD-PLAN decision 68 and WAVE-2-LOG section 14, rerun npm test and the two checks.",
  "The hand-over lists this as the first step once the review arrives.",
  [f"{HO} section 3 item 1", f"{SSR} verdict", f"{BC} X-2"])

I("X-5", "Earlier 'hold the commit' instruction is lifted", REL, "C", "n", False, "B,T",
  "Commit rule: only Zeke's word starts the commit.",
  "The testing chat once told the build chat to hold the commit until reviews arrived, then lifted it.",
  "State in the new build chat's brief that the hold is lifted; take only Zeke's word as the commit signal.",
  "A fresh chat reading old notes could wait for nothing.",
  [f"{BC} X-5", f"{PT} PT-20"])

I("PT-18", "Independent run of the tests on the commit tree", REL, "C", "s", False, "T,B",
  "Every 'tests pass' figure reported (1,212 to 1,412) comes from the build chat itself.",
  "No one outside the build chat has run the full suite on the tree to be committed. The SSN review ran it on a bare copy (1,366 of 1,375 pass; the 9 failures are repo-root files missing from the copy).",
  "Run npm test and npm run check:requirements once on the exact tree that will be committed.",
  "Confirms the numbers before they are committed and deployed.",
  [f"{PT} PT-18", f"{SSR} test run"])

I("PT-11", "Relay the build chat's 'blank supplier sends nothing' point", REL, "C", "s", True, "T,Z",
  "Supervising BCBA field 131308, typed-supplier fallback (decision 61).",
  "The build chat raised a consequence to confirm with Zeke; its note was cut off and never relayed.",
  "Read the build chat's pass A review report and put the point to Zeke with a recommendation.",
  "It may change a rule that is about to be committed.",
  [f"{PT} PT-11"])

I("P-1b", "Build item 20 (sweep retry cap) before the commit", CODE, "C", "b", True, "Z,B",
  "Build package item 20 is due 'before cutover'; ledger lines CLB-160 and TRG-297 are BLOCKED on it; package question H-Q6 (leave error records out of the daily sweep, TRG-322) is undecided.",
  "Not built. The run sheet now has prerequisite P-1b: the build chat builds item 20 with offline test b2 before the P-1 commit, on Zeke's word, so the tested build equals the cutover build. P-1 = pending build + N1 fix + SSN guard + item 20.",
  "Zeke decides H-Q6 and gives the word; the build chat builds item 20 with test b2 and names its files for the SU-1 deploy proof; the S10 sweep read proves it live.",
  "Avoids a second deploy and a regression round before cutover; affects how long a broken record keeps retrying and the call volume.",
  [f"{AR} O5, X-4, section 7 item 1", f"{RC} check 5, O5", f"{BC} O-62 (item 20)", f"{PT} PT-04", f"{LG} BLOCKED cause 'Item 20'"],
  "CLB-160, TRG-297, TRG-322")

# ---------------------------------------------------------------- Deploy
I("D-1", "Deploy word: put the new build on Azure, poller off", REL, "D", "b", True, "Z,B",
  "Standing rule: no Azure write without Zeke's word; poller stays OFF.",
  "Not deployed. Deployed code is still 655b385, which reads the BCBA date of birth from the old dob property.",
  "Deploy with the poller off, then confirm the deployed MAPPING_VERSION is stage7-2026-11-23 (run sheet SU-1) before any push.",
  "The first run of every linked record after the deploy re-sends every field once (decision 60); order matters: deploy, refresh records, then poller on.",
  [f"{BC} D-1", f"{PT} PT-39", f"{RS} S0-D", f"{STH} next steps"])

I("D-2", "Read the Azure sandbox settings before the deploy", AZ, "D", "s", False, "Z,B,T",
  "Monitoring and gate set-up BR14, BR15; OPEN-ITEMS section 2; gate test BR4-C needs employee creates on.",
  "The set-up list dates from 2026-11-17 and was not re-read: portal settings for 52311591, six unused settings to remove, AzureWebJobs.intakePoller.Disabled, dead letters to purge, one email alert, ALLOW_EMPLOYEE_CREATE and PUT_ONLY_MODE set on purpose, queues empty. The testing chat also promised to read ALLOW_EMPLOYEE_CREATE before the gate test and did not.",
  "One read-only pass of setting names and non-secret values before the deploy; act on each line with Zeke's word.",
  "Some steps were done since the list was written; BR4-C cannot pass if employee creates are off.",
  [f"{BC} D-2", f"{PT} PT-13, PT-41, PT-43"])

I("AZ-LIST", "Approve the Azure write list for the retest", AZ, "D", "b", True, "Z",
  "Standing rule: every Azure write needs Zeke's word.",
  "Writes needed, each taken at its step: deploy, email receiver, gate settings set and removed, poller on, remove INTAKE_POLLER_SCHEDULE for S4 and restore it after (S8-4 is now merged into S4), S13 poller back to hourly or off. The promote workflow ON/OFF switches are HubSpot sandbox steps for Zeke too.",
  "Zeke approves the list; each line is still asked at its step.",
  "The run sheet marks every one of these 'Zeke at step'.",
  [f"{AC} section 6 item 10", f"{AR} efficiency, O8", f"{RC} O8, check 7", f"{RS} approval column"])

I("PT-49", "Refresh sandbox test records after the deploy", SBX, "D", "b", True, "T,Z",
  "BCBA date of birth test rows (B5).",
  "Sandbox BCBAs of rounds 1, 2 and 4 still hold the old decoy date 1980-07-04. The testing chat offered to refresh round 4 with rounds 1 and 2; Zeke has not answered.",
  "Refresh with create-test-records.mjs --round N --write only AFTER the new build is deployed; include round 4 unless Zeke says otherwise.",
  "Refreshing before the deploy would push the decoy through the old code; the new build would send it to CentralReach as a real date.",
  [f"{PT} PT-49, PT-16", f"{STH} next step 4"])

# ---------------------------------------------------------------- Sandbox retest: coverage
I("RECHECK-2", "Second re-check found 2 gaps; fix in progress, third check follows", TEST, "R", "b", False, "T",
  "Zeke's coverage gate: 'our end to end test must test EVERY requirement, for all entities, in each state, the the webhook and the poller on in azure'. No retest until an independent check shows 0 gaps.",
  "The first re-check found 20 gaps and 41 findings; all 41 were applied. The second re-check found 2 true gaps (BCBA-034, BCBA-027, one cause: the poller leg for a Workday ID or checklist change) and other findings (5 expected-value mismatches, 7 run-sheet defects, 3 exception defects, 26 citation fixes). The fix is in progress; a third, short confirming check follows. The coverage gate is not confirmed until it reports 0 gaps.",
  "Finish the fix, run the third confirming check; only then send Zeke the named exceptions list and the BLOCKED list.",
  "The worker's own '0 gaps' was wrong once before; only an independent check counts.",
  [f"{AR} sections 1, 2", f"{RC} verdict", f"{BC} T-2, T-1", f"{PT} PT-24, PT-25, PT-28", CO])

I("P-5b", "Switch the promote workflows OFF and ON at the right steps", SBX, "R", "b", False, "Z",
  "Two-property gate test (decision 52): the 'linked, creates ticked, updates blank' legs.",
  "Applied in the run sheet: the three promote workflows stay OFF from S0 to S3c-0b (confirmed at S0 item 2 and S3-0); after a census showing 0 promotable records, Zeke turns them ON without enrolling existing members for the S3c poller creates (BR4-P measures the delay); OFF again at S3e. Each switch is 'Zeke at step'.",
  "Zeke confirms they are OFF before S0, then switches them at S3c-0b and S3e.",
  "When ON they promote every linked record with creates ticked, which removes the state the skip legs test.",
  [f"{AR} O1, O8, section 7 item 3", f"{RC} G4, O1", f"{PW} consequence 1", f"{PT} PT-23"])

I("AR-10-11", "Two optional test legs: recommend not adding them", TEST, "R", "n", True, "Z",
  "Coverage gate lines TRG-070, TRG-305 (X07a-10) and CASE-162.",
  "X07a-10 is not run live (it would end ANOTHER_HUBSPOT_RECORD_LINKED); TRG-070 and TRG-305 are OFFLINE-ONLY on the [G17] test. CASE-162 stays OFFLINE-ONLY on the existing exact-list tests.",
  "Decision 10: no live X07a-10 leg on 5338681 (it needs the External System ID of a record that is not a test record). Decision 11: no extra named CASE-162 test.",
  "The offline tests already prove both decisions.",
  [f"{AR} G3, X-1, decisions 10 and 11"], "TRG-070, TRG-305, CASE-162")
# ledger BLOCKED causes
I("LG-UC", "Send one consolidated question list to United Care", DATA, "R", "s", True, "Z,UC",
  "Coverage gate: 10 ledger lines BLOCKED on United Care / Sara / Danny answers.",
  "Open. The previous testing chat counted 24 such lines; the current ledger counts 10.",
  "Zeke sends one consolidated list to United Care; each answer unblocks or retires its line.",
  "They block coverage sign-off, not the build.",
  [f"{LG} BLOCKED by cause", f"{RC} check 5", f"{PT} PT-53"],
  "BCBA-058, BCBA-059, BCBA-060, BCBA-112, BCBA-194, BT-086, BT-143, CLB-050, TRG-019, TRG-065")

I("P-12", "Build failure reports and waiting views in the sandbox", SBX, "R", "s", False, "Z",
  "Coverage gate: 6 lines BLOCKED on N6 (BR15 visibility of error and waiting).",
  "Not built in the sandbox; U-40 in S7 needs them.",
  "Zeke builds the N6 failures reports and waiting views in sandbox 52311591 before S7; they then go to production (see OI-2).",
  "A set-up dependency: the lines cannot run until the views exist.",
  [f"{LG} BLOCKED by cause", f"{RS} P-12", f"{RC} check 5"],
  "BT-153, TRG-168, TRG-169a, TRG-169b, TRG-169c, TRG-170")

I("P-11", "Pick the forced-failure method and email receiver (S8-3)", SBX, "R", "s", True, "Z",
  "Coverage gate: 6 lines BLOCKED (dead-letter and alert path).",
  "Open decision 5. Recommended: record-isolated label removal on test record 5385357 on the CentralReach screen, one edit, restore before the next poll; email receiver added at S0-D (Azure write).",
  "Zeke confirms the method and that the screen allows removing its labels.",
  "No app-wide setting is changed; the failure chain can finish on day 1.",
  [f"{LG} BLOCKED by cause", f"{RS} P-11", f"{AC} decision 5"],
  "API-033, CASE-198, BT-138, TRG-171, TRG-295, TRG-296")

I("P-5", "Creates workflow not built in the sandbox: accept production-only check?", SBX, "R", "s", True, "Z",
  "Two-property gate (decision 52, package D18 c); ledger TRG-084.",
  "The promote workflows are built (OFF); no creates workflow (ticks centralreach_creates_only) exists in the sandbox. The apply-recheck worker moved TRG-084 to PRODUCTION-ONLY (master 4.10 enrolment check) and TRG-085 to COVERED by BR4-P. Earlier (apply-C decision 2) the recommendation was to build it in the sandbox.",
  "Latest recommendation (apply-recheck decision 2): accept TRG-084 as PRODUCTION-ONLY; the test script ticks the creates box, so every sandbox create still runs through the gate.",
  "The enrolment that matters is production's; a sandbox-only build adds a step and changes no code path.",
  [f"{AR} X-3, decision 2", f"{AC} decision 2", f"{RS} P-5", f"{PW} section 5 point 9"],
  "TRG-084")

I("P-10", "Name the BT 1 start-date property for the 1 PM flip", SBX, "R", "s", True, "Z",
  "Coverage gate: 4 lines BLOCKED (X07b-3b).",
  "The property name is in no repo source; whether sandbox 52311591 runs the 1 PM workflow is unconfirmed.",
  "Zeke names the property and confirms the sandbox workflow; the CO poller half then runs on day 2.",
  "The step is designed and waits on one fact only Zeke holds.",
  [f"{LG} BLOCKED by cause", f"{RS} P-10", f"{AC} decision 3"],
  "CLB-039, TRG-161, TRG-202, TRG-274")

I("P-7", "Fix the 'BT - Active Cases Sync' enrolment", SBX, "R", "s", True, "Z",
  "Coverage gate: BT-151 BLOCKED; test T7 (active_cases_count) failed twice.",
  "Question 13 open. A hand-set fallback exists (set the count by hand; BT-151 stays BLOCKED). The step now runs at S1 item 0, after the deploy, with the BT/RBT refresh workflows off.",
  "Fix the enrolment (latest recommendation); the hand-set fallback proves the values but not the automation.",
  "Rows R2-15, R3-8 and T7 need a real count; an edit before the deploy would push through the old code.",
  [f"{LG} BLOCKED by cause", f"{RS} P-7", f"{AR} O3, decision 4", f"{AC} decision 4", f"{PT} PT-47"],
  "BT-151")

I("TRG-323", "Open decision O-HS-JOURNAL blocks one ledger line", RULE, "R", "s", True, "Z",
  "Coverage gate: TRG-323 BLOCKED on open decision O-HS-JOURNAL.",
  "BLOCKED. The sources read for this tracker name the decision but do not describe it.",
  "(tracker's suggestion) Zeke reads ledger line TRG-323 and decides, so the line can be classed.",
  "Every BLOCKED line needs its decision before coverage sign-off.",
  [f"{LG} BLOCKED by cause (open decisions)", f"{RC} check 5"], "TRG-323")

I("P-8", "Is the payor-status workflow in the sandbox? (U-46)", SBX, "R", "s", True, "Z",
  "Coverage gate: LBL-082 BLOCKED.",
  "Waiting on Zeke's word.",
  "One word from Zeke. If not present, S4 keeps the old manual line and LBL-082 becomes PRODUCTION-ONLY.",
  "Decides whether the payor label leg can run in the sandbox.",
  [f"{LG} BLOCKED by cause", f"{RS} P-8", f"{AC} decision 6"], "LBL-082")

LEDGER_PATH = sys.argv[2]
_exc = {}
_in = False
for _ln in open(LEDGER_PATH):
    if _ln.startswith("## Named exceptions by class"):
        _in = True
        continue
    if _in and _ln.startswith("## "):
        break
    if _in and _ln.startswith("| ") and not _ln.startswith("| Class") and not _ln.startswith("|---"):
        _c = [x.strip() for x in _ln.strip().strip("|").split("|")]
        if len(_c) >= 3:
            _exc[_c[0]] = (int(_c[1]), _c[2])
EXC_WHY = {
    "OFFLINE-ONLY": "The sandbox cannot set these cases up; each names an offline test. Includes TRG-070, TRG-305 (X07a-10 option b) and GC-102 added by the apply-recheck worker; CASE-162 and BT-113 now cite existing tests.",
    "PRODUCTION-ONLY": "Each names a cutover check (master 4.10 / 6.3 or first-week check). Includes TRG-084 (creates workflow, decision 2) and the new N1-SSN line.",
    "PHASE-TWO": "All concern existing, hand-linked or already-in-CentralReach records.",
    "DEFERRED": "New Mexico / Virginia (13), optional (7), credential labels not built by decision 25 (9), item 21 'before the existing-records phase'.",
    "RETIRED": "Each cites a guide line or a decision that retired it.",
    "DOCUMENTATION": "New class: guide-write lines with no behaviour to test; they close when the guide notes are written (see O-34).",
}
for cls in ["OFFLINE-ONLY", "PRODUCTION-ONLY", "PHASE-TWO", "DEFERRED", "RETIRED", "DOCUMENTATION"]:
    n, lines = _exc[cls]
    assert len(lines.split(", ")) == n, (cls, n)
    I("EXC-" + cls, f"Approve the {cls} exceptions ({n} ledger lines)", TEST, "R", "b", True, "Z",
      "Coverage gate: exceptions go to Zeke as a named list for approval.",
      f"{n} lines classed {cls}. {EXC_WHY[cls]}",
      "Zeke reviews and approves the class (or names lines to move back into the end-to-end test).",
      "The gate counts a line as accounted for only once Zeke accepts its exception.",
      [f"{LG} named exceptions by class", f"{AR} section 2", f"{RC} check 4", f"{STH} next step 2"], lines)
# other retest prerequisites
I("O-21", "Confirm no separate Contact workflow is needed", RULE, "R", "s", True, "Z",
  "Guardian changes must reach the Case ([GER-CONTACT]; 11/09 note: Guardian fields are Case sync properties); guide K1, K6.",
  "Recommended retired; Zeke has not said so. 43 ledger lines and 9 matrix rows carry '[pending Zeke: Contact workflow confirmation]'; 15 lines rest on GS-1 alone; guide inserts X-33a/b, N-8, X-36a, B3-01 to B3-06 and B3-46 depend on it.",
  "One line from Zeke confirming the Contact workflow is not needed for the Guardian fields; then the Case-path Guardian test (GS-1) proves the remaining inferred point.",
  "The code reads only test_record from a Contact; the fan-out queues Cases only.",
  [f"{BC} O-21", f"{PT} PT-10", f"{RS} P-4", f"{AR} decision 1", f"{AC} decision 1", f"{GI} open question 5", f"{GD} inserts needing Zeke", f"{RC} check 2 weak"])

I("O-70", "Sandbox Case workflow triggers are out of date", SBX, "R", "b", False, "Z",
  "Every webhook-path proof; decision 51; C10, C36, service address two-line rule.",
  "Workflow 'CR - Case Ongoing Refresh' (1931927833) triggers on two retired properties (client_service_hours_total, full_home_address) and lacks service__stateregion_2, referral_other, the 3 coordinator properties, enter_in_central_reach; the Guardian first/last name, email, phone, location and referral_source must be on the Case list (SU-6).",
  "Zeke edits the sandbox trigger lists as in run sheet P-3, after the deploy (S1 item 0) with the Case refresh workflows off; the testing chat reads them back and confirms no run in record-timeline.kql.",
  "Without a trigger, an edit waits for the poller or the sweep and the webhook path is never proven.",
  [f"{BC} O-70 (b)", f"{PT} PT-17, PT-31", f"{RS} P-3", f"{AR} O3"])

I("PT-32", "Save the sandbox trigger lists in the repo", SBX, "R", "s", False, "Z",
  "Every webhook-path proof.",
  "Zeke said 'done'; nothing records the lists but his word.",
  "Export or screenshot the trigger lists into the repo.",
  "The plan depends on them and no one else can read them (production workflows answer 403).",
  [f"{PT} PT-32"])

I("O-70-SETUP", "Sandbox Care Coordinator and Referral Other set-up", SBX, "R", "b", False, "Z,T",
  "Care Coordinator C10 and Referral Other C36 (decisions 41, 56, 64).",
  "(a) sandbox referral_other is plain text, needs a property sync; (c) 1 Team Member record, 1 missing_match, 1,278 blank; coordinator workflow 1933886108 re-enrol on; Team Member record for owner 161391908 needed (P-2). (e) create-test-records.mjs set care_coordinator_name; apply-C made it a decoy with a different value.",
  "Zeke fixes (a) and (c) in the sandbox (P-2, P-3); owner re-saves happen after the deploy in S1; testing chat reads back.",
  "Rows C10 and C36 cannot pass without them.",
  [f"{BC} O-70 (a,c,e)", f"{PT} PT-47", f"{RS} P-2, P-3", f"{AC} O6"])

I("PT-50", "Confirm older sandbox clean-ups from 11/23", SBX, "R", "s", False, "Z",
  "Round 4 checklist guard (BR10); round 1 and 4 Cases.",
  "Status unknown: untick the round 4 checklist; re-enrol two round 1/4 Cases in workflow 1933886108; give a round 1 BCBA owner 161391908.",
  "Confirm each is done or fold it into the retest set-up.",
  "They were asked on 11/23 and never closed.",
  [f"{PT} PT-50"])

I("P-6", "Hand edits on CentralReach test records before S0", SBX, "R", "b", False, "Z",
  "Unmapped-field baselines (BR16) and label legs.",
  "On test client 5384589: hand-add School 1052688, Pending 97151 Services 1156742, Aetna NY 1082497; set Chosen Name and Middle Initial. On test employees 5384530 and 5384531: Job Title and Chosen Name. UW-4/UW-5 extras if the screen allows.",
  "Zeke makes the edits on the CentralReach screen (test-record approval).",
  "S0 baselines and S1 compare against these values.",
  [f"{RS} P-6", f"{AC} section 6 item 5"])

I("P-9", "Check the five CentralReach test records are active", SBX, "R", "s", False, "Z",
  "Retest set-up SU-10.",
  "Records 5384589, 5384531, 5384530, 5385360, 5385357 must be active.",
  "Zeke checks on the CentralReach screen.",
  "An inactive record would fail S1 for the wrong reason.",
  [f"{RS} P-9", f"{AC} section 6 item 8"])

I("P-14", "Read-only S0 checks and baselines", SBX, "R", "b", False, "T",
  "Retest pre-flight (SU-3, SU-4, SU-5, SU-8, SU-9, SU-11).",
  "Not run.",
  "Testing chat runs the read-only S0 checks, the UW baselines and the SSN shape lines (absent / blank / sendable / not sendable, never the value).",
  "S1 depends on them; stop rule 14 stops the run if a test record's SSN is not sendable.",
  [f"{RS} P-14", f"{AR} E10, section 7 item 11"])

I("PT-44", "Check test Workday IDs do not match real ones", SBX, "R", "s", False, "T",
  "Test Workday IDs 3581246, 5729364, 8146275 must not match a real employee.",
  "Not done. prod-review-reads.mjs now has a --workday-ids mode (SU-9).",
  "Read-only production HubSpot search before the retest.",
  "A match gives waiting and loses the test (not a wrong write).",
  [f"{PT} PT-44", f"{AC} S3"])

I("PT-40", "Turn the poller on at the retest", AZ, "R", "b", True, "Z",
  "Poller and sweep paths (BR14) must be proven.",
  "OFF (AzureWebJobs.intakePoller.Disabled=true). Zeke: turn it on 'when our changes are implemented and we are ready to test again'.",
  "Set it on at S3c-0, after the webhook creates, on Zeke's word.",
  "While off, the daily sweep is off too.",
  [f"{PT} PT-40", f"{RS} S3"])

I("D-3", "Gate settings: census before the gate test", AZ, "R", "s", True, "T,Z",
  "Two-property gate (decision 52, BR4; package D18 g).",
  "SYNC_CREATE_GATE_PROPERTY and SYNC_UPDATE_GATE_PROPERTY are blank in local.settings.example.json and not set in Azure. With both set, sandbox_test_field is not read at all.",
  "Leave them unset in the sandbox; before setting both for the gate test, run a census of sandbox records with either box ticked and of unlinked test records with Entered = Yes; unset after.",
  "Otherwise the gate window can create records nobody planned.",
  [f"{BC} D-3", f"{PT} PT-41"])

I("T-3", "Prove webhook and poller runs separately", TEST, "R", "s", False, "T",
  "Path proof BR14, BR18: both paths proven for every entity.",
  "Webhooks lag about 9 minutes; the test poll runs every 5. The run sheet now proves the webhook by arrival (record-timeline.kql), uses the source names (employeePoller for employees), turns webhook workflows off during poller pushes, and runs S4 with the hourly poll so webhook runs do the writes (the six weak 'arrival only' cells).",
  "Keep these rules in the retest; confirm the employeePoller name against src/ in the second re-check.",
  "Otherwise a 'webhook create' may really be a poller create.",
  [f"{BC} T-3", f"{PT} PT-26, PT-27", f"{RC} check 2 weak cells", f"{AR} efficiency, section 4"])

I("A-23", "Confirm sandbox label 227 is the Grad Permit Supervisor", TEST, "R", "s", False, "T,Z",
  "Grad Permit supervisor C12, C13.",
  "Open assumption; no sandbox 227 link read.",
  "Read the link from a sandbox test holder; if empty, the sandbox ID is 226 (one line in the portal table).",
  "Else every sandbox Grad Permit Case leaves 131308 out.",
  [f"{BC} A-23"])

I("O-72-MEASURE", "Measure the promote delay in the sandbox (BR4-P)", TEST, "R", "s", False, "T,Z",
  "Gate follow-up after a create (BR4, BR19; D18 c).",
  "Investigation closed: intended and safe, no code change; [BR4][BR19] test built. List enrolment is usually slower than an event trigger. Delay must be under about 160 s for the 150 s retry to pass; otherwise the record finishes at the next poll.",
  "Measure the delay on the S3c creates (CR ID write, list join, tick) and record it; pass mark: any delay up to two poll cycles; stop if no tick within 15 minutes.",
  "Tells Zeke whether a new record finishes in minutes or within the hour.",
  [f"{BC} O-72", f"{B2} section 6", f"{PW} consequence 3, section 4", f"{RC} O2"])

I("PW-LISTS", "Open the promote workflows and check their list filters", TEST, "R", "s", False, "T,Z",
  "Promote fires only on the integration's own CR ID write (package recommendation 4).",
  "Built by another agent from Zeke's paste; nobody has opened them. Each list's filters, object, properties and IDs are unverified; whether the link property is filled only by the integration in the sandbox is unchecked.",
  "Read the three workflows and lists in sandbox 52311591 (read-only) before S3.",
  "A wrong filter would promote records that phase one must not update.",
  [f"{PW} consequence 4, section 5 points 2 to 5", f"{RC} assumption 2"])

I("LC3", "Blank client core fields round trip (R1-U2)", LIVE, "R", "s", False, "T",
  "Client read before every PUT (BR16, C2, C8; decision 57).",
  "Never sent: Gender empty, email, phone, state, ZIP. The client read has 11 keys seen on 3 clients; externalSystemId absent when blank. The run sheet now covers it in S8 (blank round R1-U2) and the R3 Case create.",
  "Create a client with those five null, read, PUT the 11 keys back, read again (about 6 calls).",
  "An absent key ends every update CR_CLIENT_READ_FAILED; a 400 on an empty string means send null.",
  [f"{BC} LC3, A-24, R-38, R-46", f"{RS} S8", f"{LG} late change note"])

I("LC5", "Time of day on hand-entered dates", LIVE, "R", "n", False, "T",
  "Dates B5, C2; rebuild as T00:00:00.000Z.",
  "Not read on the named records. The L3 survey found every filled production date in the 28-character midnight form.",
  "GET two hand-made clients and one hand-made employee; print characters 11 to 28 of dateOfBirth (3 to 4 calls), or accept L3 as the answer.",
  "A non-midnight time would shift a date.",
  [f"{BC} LC5", f"{L13} L3"])

I("LC6", "First live sends of the new metadata fields", LIVE, "R", "s", False, "T",
  "C24, C13, C10, C36: metadata 137697 (with line feed), 136052, 138091, 126222.",
  "Never sent live.",
  "Send on test client 5384589 (about 6 calls); read back equal.",
  "A rejection would end records in error.",
  [f"{BC} LC6"])

I("LC7", "Metadata clear (DELETE) never sent live", LIVE, "R", "s", False, "T",
  "Clearing a value the integration wrote (BR16, rule 5.8; matrix U2-2).",
  "Never sent.",
  "DELETE 126214 on 5384589, read, restore (4 calls).",
  "A 400, 405 or 501 means every clear ends in error.",
  [f"{BC} LC7"])

I("LC8", "Label read lag against the 150 s wait", LIVE, "R", "s", False, "T",
  "Label confirm BR19, L.3; decision 59.",
  "The 150 s wait never ran live (seen 122 s; a Case unconfirmed at 66 s, confirmed by 193 s).",
  "POST the current set plus one label on 5338681; read at 60, 120, 150, 180, 240 s; restore (about 8 calls).",
  "Else a good label POST can end in error, or the retry re-POSTs.",
  [f"{BC} LC8, R-19, V39"])

I("R-6", "Staff label edit just before a POST is undone", LIVE, "R", "n", True, "T,Z",
  "Labels BR19, R-6.",
  "L.2 and the 150 s window are built; read lag remains.",
  "Stage 8 label test; Zeke accepts the remaining risk.",
  "Read lag cannot be removed by code.",
  [f"{BC} R-6"])

I("O-11", "Changed employee email accepted by CentralReach", LIVE, "R", "s", False, "T",
  "Employee email B4, decision 47.",
  "Built; never proven.",
  "First changed-email update on a test employee in Stage 8.",
  "A refusal ends the run in error.",
  [f"{BC} O-11, R-15"])

I("O-26", "Contact mirror changes fire the employee and Case workflows", LIVE, "R", "s", False, "T,Z",
  "Contact mirror K5.",
  "Open: untested HubSpot behaviour.",
  "Stage 8 Contact test; the sweep is the fallback.",
  "Mirror fields reach CentralReach only if a workflow, the poller or the sweep picks them up.",
  [f"{BC} O-26, A-7", f"{GD} B3-14, B3-15"])

I("A-16", "Association change moves the last-modified date", LIVE, "R", "s", False, "T,Z",
  "Poller change detection (row 3.2, BR14).",
  "Open.",
  "HubSpot-only sandbox test.",
  "The poller finds changes by hs_lastmodifieddate.",
  [f"{BC} A-16"])

I("A-14", "Search operator for multi-checkbox 'contains Yes'", LIVE, "R", "n", False, "T,Z",
  "Poller search (row 3.5).",
  "Narrowed: CONTAINS_TOKEN used.",
  "One sandbox Case with two options ticked.",
  "Proves the poller query.",
  [f"{BC} A-14"])

I("A-15", "First scheduled retry delivery count and host timeout", LIVE, "R", "n", False, "B,T",
  "Retries BR14, S2.",
  "Open.",
  "Stage 8 retries test.",
  "The last-attempt guard relies on it.",
  [f"{BC} A-15"])

I("A-21", "Lookup finds a record right after a create", LIVE, "R", "s", False, "T",
  "Duplicate safety BR3, row 3.15.",
  "Wait before a second create is built; timing unmeasured.",
  "Time it in the retest.",
  "Duplicate risk.",
  [f"{BC} A-21, R-24"])

I("A-11", "Client lookup returns the CR ID at contact.contactId", LIVE, "R", "s", False, "T",
  "Client lookup C1.",
  "Open.",
  "Sandbox test.",
  "Else linked Cases stop with a visible error.",
  [f"{BC} A-11"])

I("A-18", "A deleted label ID can be posted back", LIVE, "R", "s", False, "T",
  "Labels BR19, L.1.",
  "Unknown ID ignored (seen); deleted ID untested; an empty list wipes labels.",
  "Stage 8 deleted-label test.",
  "A label wipe risk.",
  [f"{BC} A-18, R-5"])

I("R-33", "Run the 'Wrong Client ID' test by the safe method", LIVE, "R", "s", False, "Z,T",
  "Client ID BR8.",
  "The test writes to a real client if run on a fresh Case; method is in BUILD-PLAN 7.1 (e).",
  "Follow the 7.1 (e) method.",
  "Avoids a write to a real client.",
  [f"{BC} R-33"])

I("OI-5", "CentralReach behaviours still untested (409, RBT CO, External ID)", LIVE, "R", "s", False, "T,Z",
  "Duplicate and identity rules BR3, T1, A-20.",
  "Untested: what a 409 matches on; RBT CO accepted by the API; an update setting the External System ID on an employee that has none; a second employee with an existing External System ID. L3 saw externalSystemId absent on 9 of 15 production employees.",
  "Test in Stage 8 on test records.",
  "Employees without an ID will get one on update; whether CentralReach accepts that is not recorded.",
  [f"{BC} OI-5 (c,f,g,i)", f"{L13} section 5 item 8"])

I("AC-13-14", "Confirm three requirement statuses (CASE-119, BT-145, GC-123)", TEST, "R", "n", True, "Z",
  "Requirement slice statuses behind the ledger.",
  "CASE-119 stays CONFLICT in the slice; the ledger keeps it COVERED by C23 (question 34: keep the code). BT-145 (O-1 answered, 'nothing reads it') left PENDING/BLOCKED; GC-123 split rule decided but left BLOCKED.",
  "Confirm the CASE-119 status change; the guide write closes BT-145; GC-123 becomes OFFLINE-ONLY (apply-C recommendations).",
  "The slices worker could not settle them without a target status.",
  [f"{AC} decisions 13, 14", f"{SL} section 4"])

I("WD-RANGE", "Ask United Care for a Workday number range never issued", DATA, "R", "n", False, "Z,UC",
  "Safe test Workday IDs (review C S3; O-8, D20).",
  "Not added; needs United Care.",
  "Ask United Care for a range Workday never issues, for future test IDs.",
  "Test IDs could otherwise collide with a real employee.",
  [f"{AC} decision 11"])

I("S13", "Inactivate the CentralReach test records after the retest", HK, "R", "n", False, "Z,T",
  "Decision 19 (OPEN-ITEMS): each sandbox round leaves test contacts in production CentralReach.",
  "Accepted. The retest adds 18 new CentralReach records (23 to inactivate in S13); Zeke approved the 18 on 11/24.",
  "Make the test records inactive at S13 clean-up.",
  "Every CentralReach write is production.",
  [f"{BC} R-20", f"{AC} decision 7", f"{RS} S13"])

# ---------------------------------------------------------------- Phase one cutover
I("RUN-RETEST", "Run the sandbox retest S0 to S11 and sign off", TEST, "P1", "b", True, "T,Z",
  "Coverage gate: every requirement, entity, state, webhook and poller.",
  "Run sheet rewritten with the re-check fixes but not yet confirmed by the second re-check: 32 pushes, 18 new CentralReach records, about 1,890 CentralReach calls (about 1.3% of the 150,000 monthly tier), about 12 hands-on hours, 2 calendar days. S12 (phase-two rows) and S13 clean-up are off the critical path.",
  "After the items under 'Sandbox retest' close, run S0 to S11 with each Azure and non-test-record step on Zeke's word; read out the sign-off at S11.",
  "Zeke: 'the most efficient and quickest path to cut to phase 1 of production'.",
  [f"{RS} section 1, section 6", f"{AR} section 5", f"{STH} next step 4"])

I("O-63", "Field-wipe fix: close only after the live checks pass", SEND, "P1", "b", False, "T,Z",
  "Unmapped CentralReach fields blanked by a subset PUT (BR16, C2, B3, T2; decision 67). Zeke: 'The only fields we should be sending over that are updating in CentralReach are the fields that are listed on the Google Doc as requirements.' Ruling: keep the fix with an SSN guard.",
  "Fix built and uncommitted: the update body is the read with mapped keys laid over it; no PUT when nothing mapped differs; SSN guard built and reviewed. L1 to L3 ran (42 calls): employee echo PASS 28 of 28 keys. Zeke's client L1 run: a filled payor PASS. Still unproven: client diagnosis code, additional contact, secondary payor; employee pay lists; latitude/longitude; a filled SSN; new keys.",
  "Keep the fix; close it only after NL-a, NL-c, NL-e, NL-f and L4 pass (the client payor round trip passed in Zeke's client L1 run).",
  "Proven blanking of Job Title and Chosen Name without the fix; the fix is not production-safe until the open shapes are proven.",
  [f"{BC} O-63, R-39, L1, L2, L3", f"{PT} PT-30", f"{FWR} verdict", f"{L13} summary, addendum"])

I("NL-f", "Prove filled pay types and pay codes survive the update", SEND, "P1", "s", True, "Z,T",
  "BR16; decision 67; R-48.",
  "Not testable yet: the API needs a pay type name and a pay code name (free text, no list or lookup in the spec); none of 5 production employees read held any, and no name was invented. Filled on 1 of 15 sampled production employees. They are PUT-model fields, so sending them back could replace or duplicate them. Blocker for the phase one cutover only if phase one employees can hold them.",
  "Option A: Zeke names one existing pay type name and one pay code name (or the production employee who holds them; 6 unread candidates remain), then rerun check-cr-remaining-sendback.mjs --write --entity employee (about 16 calls). Option B (interim): when payTypes or payCodes is non-empty in the read, send no core PUT and fail the record with a named reason, as the SSN guard does.",
  "Payroll data.",
  [f"{BC} NL-f", f"{AR} decision 7", f"{L13} section 5 item 4", f"{CRU} section 5", f"{CLR} sections 1, 3, 4"])

I("NL-e", "Prove the 12 newly seen CentralReach keys survive", SEND, "P1", "s", False, "T",
  "BR16; decision 67.",
  "Employee hireDate (echo passed), phoneHome, latitude, longitude, medicaidId, g2Number, department, payrollCompany, payrollEmployeeNumber; client phoneHome, latitude, longitude. Plain strings named in the PUT model except the numbers.",
  "One echo round trip per key on a test record (fill phoneHome first); exclude any key that fails.",
  "Same class as Job Title, expected safe, but never echoed live.",
  [f"{BC} NL-e, L3", f"{L13} section 5 item 6"])

I("L4", "End-to-end smoke after the live checks", SEND, "P1", "b", False, "T",
  "BR16.",
  "Not started.",
  "One update per type with mapped changes and a deep-equal re-read of every unmapped key (on records holding NL-a, NL-c, NL-e, NL-f keys), then a metadata-only run (no update call).",
  "Proves the final build end to end.",
  [f"{BC} L4", f"{FWR} live checks"])

I("O-73", "Change the code if the live checks fail", CODE, "P1", "s", False, "B",
  "BR16; decisions 67, 68.",
  "Not built (depends on NL-a to NL-f).",
  "Lists not exact: exclude lists from the echo. latitude/longitude or another key rejected: exclude it. Masked SSN: the guard already stops it; ask CentralReach.",
  "Decided in advance so the next builder acts fast.",
  [f"{BC} O-73"])

I("NL-d", "Find out how CentralReach returns a filled SSN", SEND, "P1", "s", True, "Z,UC,CR",
  "BR16; decision 68 (SSN guard: send back only blank or a full 9 digits); R-49.",
  "Still open after the 11/24 remaining checks (not testable by API write under the safety rule). L2 read 15 production employees: 12 blank, 3 key absent, none filled, so the masked-or-full question is open. The guard is fail-safe. The build chat lists this as phase two; the SSN review and the re-check say it must be known before cutover, because a masked SSN would make every core update of that employee fail.",
  "Ask CentralReach support whether the GET masks ssn (O-75 question 3; apply-recheck decision 9). A read cannot settle it without naming a real person's record; if Zeke prefers, he names one employee with an SSN on file for a shape-only read (never the value). The ledger now has a PRODUCTION-ONLY line N1-SSN for this.",
  "Prevents overwriting a real SSN and avoids surprise failures at launch.",
  [f"{BC} NL-d, L2, R-49", f"{AR} decision 9", f"{SSR} before production", f"{L13} section 6", f"{CRU} section 5", f"{RC} check 8", f"{CLR} section 2 point 4"])

I("O-74", "npiNumber and other masked keys are not guarded", SEND, "P1", "s", True, "Z,B",
  "BR16.",
  "Only ssn is guarded. npiNumber is 10 digits on 6 of 15 reads; other key names (social, taxid) not guarded.",
  "Settle with the L2 shape-only read; add a guard only if a mask is seen; add key names only if the key survey finds one.",
  "Same masking question at lower risk.",
  [f"{BC} O-74", f"{SSG} section 7", f"{SSR} finding 6"])

I("O-75", "Ask CentralReach support four update questions", SEND, "P1", "b", False, "Z,UC,CR",
  "BR16; decision 67.",
  "Not asked.",
  "Ask: (1) does the profile PUT replace every field and which are exceptions; (2) is a profile PATCH planned; (3) is ssn masked on the GET (and is it blanked when left out); (4) do PayTypes, PayCodes, PrimaryPayor, AdditionalContact, ClientDiagnosisCode omissions remove records.",
  "The public spec is silent; this is the only proof for lists and SSN.",
  [f"{BC} O-75", f"{CRU} section 5"])

I("CRU-RATE", "Provider hourly rate key names differ between read and update", SEND, "P1", "n", False, "Z,UC",
  "BR16 (unmapped fields kept unchanged).",
  "The read returns providerHourlyRate; the PUT names ProviderDriveTimeHourlyRate. If filled, the build cannot send it back under the PUT name.",
  "Ask United Care whether the field is used; if so, test a filled value on a test record (as for other keys).",
  "A filled value could be lost on update.",
  [f"{CRU} section 5"])

I("SG-1", "Restore after a failed client read misses some failures", CODE, "P1", "s", False, "B",
  "BR16, rule 5.8 (a failed read is never a clear).",
  "Not built; an older gap narrowed by the SSN pass. A client read that fails without a code (GET 5xx, timeout, 401/408/429, token failure) leaves this run's hashes counted as written; reproduced on fakes as a later metadata DELETE of a value never written.",
  "In createOrUpdateClient mark any error before the first PUT/POST with crWriteNotSent = true and restore on that flag in clientSyncWorkflow; add the test (client GET 503 three times, field blanked, next run sends no DELETE). Best model plus independent review.",
  "If staff set that field in CentralReach, it would be wiped.",
  [f"{BC} SG-1", f"{SSR} finding 1", CO])

I("SG-2", "Half of the client restore has no test", CODE, "P1", "s", False, "B",
  "BR16.",
  "Not built (tests only). Four mutations survive the full suite.",
  "Add two tests: the lookup codes CR_LOOKUP_UNKNOWN / CR_LOOKUP_UNREADABLE on the creating path; a prior with in-progress hashes and contact ID must come back unchanged (inProgressAsBefore).",
  "A regression would forget an earlier run's possible writes and skip a later clear.",
  [f"{BC} SG-2", f"{SSR} finding 2", CO])

I("BP-B2", "Employee worker keeps the old omitted-field behaviour", CODE, "P1", "s", False, "B",
  "Decision 66 (C10 pattern); BR16.",
  "Not built (client only was changed); the employee call passes no in-progress hashes to keepOmittedFieldHashes.",
  "Pass the in-progress hashes for employees too, with a test (best model).",
  "A failed run's omitted metadata field could send a stale clear later.",
  [f"{BC} BP-B2, R-11", f"{HO} section 3 item 3", f"{FWR} out of scope note"])

I("NL-b", "Employee date of birth missing from most CentralReach reads", RULE, "P1", "s", True, "Z,B",
  "Employee date of birth B5, T2; decision 65; O-64 (a read with no dateOfBirth key fails).",
  "Present on only 1 of 15 production employee reads. With HubSpot's date blank, the update stops CR_EMPLOYEE_READ_FAILED. A phase one create always sends a date (real or placeholder), so phase one records carry the key; existing staff (phase two) would never update. LC4 (read of a blank-date employee) not run.",
  "Phase one: verify with one read of an integration-created employee. Keep the error (safe). Phase two: count in-scope BCBA and BT/RBT records with a blank date, then Zeke decides the rule; sending no date needs CentralReach's answer on whether a left-out date is cleared.",
  "No wrong write, but it should not be a surprise at launch. Apply-recheck decision 13: production count before phase two; phase one is not hit.",
  [f"{BC} NL-b, O-64, LC4, R-40", f"{AR} decision 13", f"{L13} section 5 item 2", f"{HO} section 6"])

I("X-7", "Accept the short stale-echo window", SEND, "P1", "n", True, "Z",
  "BR16 (review nit 9).",
  "A staff edit made between the read and the PUT (up to about 10 s with retries) is reverted, including isActive.",
  "Accept.",
  "Strictly better than the old subset PUT that blanked those keys.",
  [f"{BC} X-7", f"{FWR} finding 9"])

# HubSpot production
I("PD1", "Create four Case properties in HubSpot production", HSP, "P1", "b", False, "Z",
  "Care Coordinator C10/C25 and Referral Other C36/C60; decision 64; Ruling A.",
  "404 in production: referral_other, care_coordinator_first_name, care_coordinator_last_name, coordinator_export_status (8 lowercase options). coordinator_export_source_snapshot is also 404 (not read by the code).",
  "Zeke creates them before the production deploy (sandbox to production), then backfill before the poller runs on Cases.",
  "Else every Case run stops HUBSPOT_PROPERTY_MISSING; after creation, at least 369 coordinator warnings a day until the backfill.",
  [f"{BC} PD1, R-45", f"{PT} PT-19", f"{GT} section 3.3 C25, C60"])

I("PD2", "Create the gate properties, segments and workflows in production", HSP, "P1", "b", False, "Z,UC",
  "Two-property gate BR4; decision 52.",
  "Code and production guard built (uncommitted). Not created: centralreach_creates_only, centralreach_updates_only on Case, BCBA, BT/RBT (404 in production), their segments, the creates workflow (Entered = Yes and created after the cutover date) and the promote-after-create workflow.",
  "Create them, then set the two app settings to the exact names (BUILD-PLAN 9.7).",
  "The production guard refuses anything else; every run fails by design with a wrong gate name.",
  [f"{BC} PD2, O-9, R-28", f"{GT} C06/S19"])

I("PW-FILTER", "Production promote workflow needs a safer list filter", HSP, "P1", "b", True, "Z",
  "Phase one updates only records the integration created; promote fires only on the integration's own CR ID write.",
  "The sandbox promote workflows enrol from a list (ID known AND creates = Yes AND link known). In production, an existing linked record whose creates box is ticked by mistake would start receiving updates (a phase two record).",
  "Add 'updates not already true' and 'created after the cutover date' to the list filter before the production build. Check that turning it on does not enrol records that already meet the conditions.",
  "Would open updates on records phase one must not touch.",
  [f"{PW} consequence 2", f"{AR} decision 8", f"{PT} PT-23"])

I("PT-46", "Link-property history check at cutover", HSP, "P1", "s", False, "T",
  "Promote fires only on the integration's own CR ID write (decided 'Yes, all 7').",
  "Not run.",
  "Read-only production property-history check at cutover, before the promote workflow is turned on.",
  "If anything else fills the link properties, promote fires wrongly.",
  [f"{PT} PT-46", f"{B2} section 8"])

I("R-1", "Census so no existing person gets a duplicate", HSP, "P1", "b", False, "Z,T,UC",
  "Duplicate safety BR3, BR4; creates workflow only for records created after cutover (question 24).",
  "181 BT/RBTs and 11 BCBAs are in CentralReach by email or name only; ticking the creates box on any of them makes a duplicate. The workflow filter is the only guard.",
  "Gate only confirmed new hires; read-only census at cutover that no pre-cutover record has centralreach_creates_only ticked.",
  "Duplicate employees in CentralReach.",
  [f"{BC} R-1", f"{PT} PT-22"])

I("R-2", "Duplicate client from a Case without a Client ID", HSP, "P1", "s", False, "Z",
  "Duplicate safety BR3; decisions 18, 20.",
  "Accepted for the sandbox; the production gate applies.",
  "Use the segment and the BUILD-PLAN 9.5 list.",
  "A duplicate client in CentralReach.",
  [f"{BC} R-2"])

I("O-72-VIEW", "Production view for records stuck waiting on promote", HSP, "P1", "s", False, "Z",
  "Gate follow-up after a create (BR4, BR19); R-47.",
  "If the promote workflow never fires, a new record keeps a CR ID with a blank status and nothing alerts.",
  "Build a view per object: CR ID known, creates true, updates not true (or CR ID known and last_sync_status unknown, older than about 2 hours). Check it is empty a few hours after the first creates.",
  "Catches a silent wait.",
  [f"{BC} O-72, R-47", f"{B2} section 6 step 3"])

I("PD3", "Read the sensitive Case properties in production", HSP, "P1", "b", False, "Z,T",
  "Case fields BR1, C2; R-23.",
  "8 mapped Case properties are 'sensitive' in production only; their definitions 404 without dataSensitivity=sensitive.",
  "One read-only production GET of a Case with them.",
  "If the Case read omits them, every Case run ends HUBSPOT_PROPERTY_MISSING.",
  [f"{BC} PD3, R-23"])

I("PD6", "Update production workflow triggers", HSP, "P1", "b", False, "Z",
  "Decision 51; R-36, R-16 (a change with no trigger arrives late).",
  "Zeke's task. Add service__stateregion_2, referral_other, the 3 coordinator properties, BCBA date_of_birth (and the Guardian fields and location on the Case list); remove client_service_hours_total, full_home_address. Production workflows cannot be read (403).",
  "Zeke edits; node scripts/check-triggers.mjs --expected prints the list.",
  "A missing trigger is caught only by the poller within the hour (or the sweep within a day); accepted as a fallback, not a plan.",
  [f"{BC} PD6, R-36, R-16", f"{PT} PT-17"])

I("OI-2", "HubSpot production reports, views and scopes", HSP, "P1", "s", False, "Z,UC",
  "BR15; gates 7, 9, 12.",
  "Sandbox mostly set; production not: failures report per object, waiting view, 24-hour report, test segments, crm.objects.owners.read scope (Danny; BCBA Care Coordinator only), BCBA personal-email sync property. R-18: a temporary ID stays in CentralReach until staff act (accepted; waiting view and Danny's alerts).",
  "Create each in production; confirm.",
  "Visibility of error and waiting records.",
  [f"{BC} OI-2, R-18"])

I("PT-51", "Sandbox-to-production deploy checklist", HSP, "P1", "s", False, "Z",
  "Zeke's ruling: sandbox properties, workflows, lists and reports are deployed to production.",
  "No check exists that sandbox list, gate and object-type IDs are not carried into production; the failure reports do not exist in the sandbox yet.",
  "A cutover checklist line per asset type; build the reports in the sandbox first.",
  "Sandbox IDs differ from production IDs.",
  [f"{PT} PT-51"])

I("PT-45", "Read production association limits and pipelines", HSP, "P1", "s", False, "T",
  "Staffing association reads (C12).",
  "Not read since October; limits never read. The labels endpoint gives no limit.",
  "Read-only check at cutover.",
  "The sandbox allows one Supervising BCBA per Case; production is unknown.",
  [f"{PT} PT-45", f"{BC} V20"])

I("PT-52", "Confirm the CentralReach API user sees new clients", HSP, "P1", "b", False, "UC,Z",
  "Visibility of clients and employees to the integration.",
  "A dedicated API user (owner Danny) with auto-connect to all new clients from the current user's profile; screen totals never compared.",
  "Confirm auto-connect before cutover.",
  "A new client the API user cannot see returns 404 and would be created again.",
  [f"{PT} PT-52"])

# Azure, budget, monitoring
I("PT-42", "Write and approve the cutover Azure settings list", AZ, "P1", "b", True, "Z",
  "Production gate; hourly poll.",
  "At cutover: the two gate settings with the exact production names; remove INTAKE_POLLER_SCHEDULE (5-minute test schedule); HubSpot portal settings to production; remove seven retired settings; leave the two unused queues.",
  "One written cutover list, each line approved by Zeke.",
  "A wrong gate name fails every run by design.",
  [f"{PT} PT-42"])

I("PT-43", "Set up alerts for the unattended phase one", AZ, "P1", "s", True, "Z",
  "Monitoring: a failing poller alerts nobody; the dead-letter alert reaches only the subscription Owner role.",
  "Not configured.",
  "Log alert on 'Intake poller failed'; an email receiver (Danny or a shared inbox) on the dead-letter alert; the daily CentralReach call-count alarm (item 19).",
  "Phase one runs unattended.",
  [f"{PT} PT-43"])

I("O-62", "CentralReach call budget: alarm and missing facts", AZ, "P1", "b", True, "Z,UC,B",
  "Core tier 150,000 calls a month (BR14, BR19); package H-Q1 to H-Q4; rate limit O-30 (R-34).",
  "Item 19 (daily call count and alarm) not built. Budget corrected: 9 linked BT/RBT, 0 BCBA, 491 linked Cases; about 16,800 calls on the first deploy (11.2%), 0 while the gates are closed. Unanswered: calls used this month and reset date, what CentralReach counts, the rate limit; prod-change-rates.mjs never run; Cosmos link records not read (V44).",
  "Build item 19 before cutover; ask Danny / CentralReach H-Q1 to H-Q3; run H-Q4 read-only before cutover.",
  "Phase one volume cannot be projected without them; the 5 AM and 1 PM refreshes depend on the rate limit.",
  [f"{BC} O-62 (item 19), V44, R-44, O-30", f"{PT} PT-03"])

I("O-61", "One JSON line per log call (item 13): decide before cutover", AZ, "P1", "s", True, "Z,B,T",
  "Monitoring and log stitching BR15, BR21; ledger GC-059 is BLOCKED on it (the only new BLOCKED line).",
  "Not built; awaiting Zeke's word. Log lines can interleave; the KQL files stitch lines today. The sources differ on timing: the previous testing chat recommended building it after phase one; the apply-recheck worker says decide before cutover.",
  "Zeke decides before cutover; approve it if the log queries must parse every run reliably, then the build chat builds it and the 4 KQL files follow.",
  "Not a sync rule; it decides how reliably the logs can be read in an unattended phase one.",
  [f"{BC} O-61", f"{PT} PT-02", f"{AR} decision 14, slice 08 GC-059", f"{LG} BLOCKED cause 'Item 13'"], "GC-059")

# Guide
I("O-34", "Guide is behind the code: 29 decision-based differences", GUIDE, "P1", "s", True, "Z,T",
  "BUILD-PLAN 9.9: the guide must match the build. Guide-to-code trace: 29 rows implemented differently by a recorded decision not yet in the Doc; 6 ledger lines (now class DOCUMENTATION) close only when the guide is written.",
  "The latest dated note in the Doc is from 11/20. Nothing written to the Doc. Inserts are drafted in three batches (items GUIDE-B1 to GUIDE-B3).",
  "Re-read the Doc revision, show Zeke the exact text, write on his word; batch 2 indexes after batch 1.",
  "Readers of the guide would find rules the code no longer follows.",
  [f"{BC} O-34", f"{PT} PT-33, PT-38", f"{GT} sections 3.3, 5", f"{AR} DOCUMENTATION class"],
  "RD-002, RD-003, RD-004, BT-145, LBL-009, TRG-001")

I("GUIDE-B1", "Approve and write guide Batch 1 (46 inserts)", GUIDE, "P1", "s", True, "Z,T",
  "Guide currency for the 11/23 and 11/24 decisions.",
  "Final text for approval: 46 inserts in 35 texts (decisions and corrections), independently reviewed, recency audit applied. Seven of them (A to E, C2, E2) were approved on 11/24; A, C and C2 changed since. Revision read 18:34 UTC.",
  "Zeke approves; re-read the Doc revision before the write (the saved index read may be lost); write batch 1 on his word.",
  "No guide edit without his word.",
  [f"{GI} status, how to read, open question 1", f"{GD}", f"{PT} PT-33, PT-38"])

I("GUIDE-B2", "Approve and write guide Batch 2 (34 inserts)", GUIDE, "P1", "s", True, "Z,T",
  "Guide currency: process notes, findings, test plan, history, index lines.",
  "34 inserts in 26 texts; indexes to be recomputed after batch 1 from a fresh read.",
  "Write after batch 1, on Zeke's word.",
  "Same as batch 1.",
  [f"{GI} Batch 2", f"{GD}"])

I("GUIDE-B3", "Approve and write guide Batch 3 (51 inserts)", GUIDE, "P1", "s", True, "Z,T",
  "Stale guide lines corrected by the recency audit (section D).",
  "51 inserts in 23 texts, all new, all tab t.0; not sent. B3-01 to B3-06 and B3-46 depend on the Contact workflow answer (O-21).",
  "Write after batches 1 and 2, on Zeke's word, after O-21 is answered.",
  "Readers still find the old rule (for example the Contact workflow, BCBA personal email, NM/VA).",
  [f"{GI} Batch 3", f"{GD} Batch 3", f"{PT} PT-34"])

I("PT-36", "Care Coordinator status rules labelled 'Proposed'", GUIDE, "P1", "n", True, "Z",
  "Care Coordinator: ready sends the name, no_owner clears, anything else leaves the field alone.",
  "These are the package's rules, not Zeke's words; the code does exactly this.",
  "Zeke confirms; label them '11/24 — Zeke'.",
  "Attribution in the guide.",
  [f"{GI} open question 2", f"{PT} PT-36", f"{GD} left unchanged"])

I("R-10", "'RBT CO' contact form: wording versus what the code does", RULE, "P1", "s", True, "Z",
  "Contact form T1, B1 (decision 17, Q15).",
  "The code gives 'RBT CO' to any BT/RBT with Colorado and not New York (so Colorado plus New Jersey too); the approved wording said Colorado-only. The guide lists only Behavior Technician NY.",
  "Zeke keeps the code's rule (insert N-12 states it) or narrows it to Colorado only.",
  "The text and the code differ.",
  [f"{BC} R-10", f"{PT} PT-35", f"{GI} open question 4", f"{GT} section 4.1"])

I("PT-37", "Guide index fixes and master rows not yet drafted", GUIDE, "P1", "n", False, "T",
  "Agent Context Index L36, L76; master rows N-1 to N-25 (except N-7, N-8) and N-27.",
  "Listed as not drafted; the third pass drafted N-Q12, N-12, N-19 and N-G02.",
  "Draft the rest in batch 2 or drop each with a reason.",
  "Business rules, entity requirements and current sandbox IDs have no index entry.",
  [f"{PT} PT-37", f"{GI} third pass"])

I("GD-LEFT", "Guide lines left without an insert (ambiguous)", GUIDE, "P1", "n", True, "Z",
  "Latest requirement wins in the guide.",
  "Left unchanged on purpose: L1268, L1598, L1608, L832, L1298, L1432, L672 to L679, L1048 to L1194 except W1; X-36a says the trigger list 'must hold' the Guardian fields.",
  "Zeke says whether he wants inserts on any of these.",
  "The draft did not guess where the audit gave no anchor.",
  [f"{GD} left unchanged"])

I("PT-21", "Decided items still need their step-level go-ahead", GUIDE, "P1", "s", True, "Z,T",
  "Master questions 10 to 38 'decided as recommended'.",
  "Closed by 'apply your recommendation', but each still needs a go-ahead: Google Doc write (12, 15, 19, 29 to 35), Azure write (11, 26, 27, 28, 38), commit (20).",
  "Carry the list so none is treated as done; ask at each step.",
  "Decided is not the same as done.",
  [f"{PT} PT-21"])

I("GT-BASE", "Base labels sent but not listed in the guide", RULE, "P1", "s", True, "Z",
  "Zeke: 'The only fields we should be sending over that are updating in CentralReach are the fields that are listed on the Google Doc as requirements.'",
  "The code always sends All Clients 1052619 on every client, and All Employees 1052618 and Clinical 1052643 on every employee (decision 14, 11/20). The guide does not list them.",
  "Add them to the guide, or stop sending. Zeke decides.",
  "Keeps the code inside the guide's list of requirements.",
  [f"{GT} section 4.1"])

I("GT-138702", "Case link field 138702 sent but not in the guide", RULE, "P1", "s", True, "Z",
  "Same rule: only guide-listed fields update CentralReach.",
  "Meta 138702 'HubSpot Link to Case Record' is written on every Case (BUILD-PLAN C37 mirrors the employee rule; no Zeke quote found). The guide lists 138703 for employees only.",
  "Add to the guide or stop sending. Zeke decides.",
  "Same as above.",
  [f"{GT} section 4.1, 4.2"])

I("O-20", "BT/RBT apartment (home_apt) sent as address line 2", RULE, "P1", "s", True, "Z",
  "Same rule; BT/RBT mailing address in the guide (T5) lists no apartment.",
  "Kept until decided; the only change without a decision.",
  "Zeke decides: keep and add to the guide, or stop sending.",
  "One field outside the guide.",
  [f"{BC} O-20", f"{GT} section 4.1"])

I("GT-REMOVALS", "Label removals and the Salaried ID need guide notes", GUIDE, "P1", "n", True, "Z",
  "Guide leaves removal open for state, service location, role, licensure and credentialing labels (L328); retired labels 'do not send' (L222).",
  "The code removes managed labels when their source no longer requires them, removes retired Pending/Starting labels from a client that holds one, and sends Salaried 1132653 (the ID is not in the guide).",
  "Add guide notes (decisions 13, 14; O-27).",
  "Low impact; keeps the guide complete.",
  [f"{GT} section 4.1"])

I("GT-C38", "Guide names a different BT 2 hours property", GUIDE, "P1", "n", False, "T,Z",
  "Total assigned hours C38 (decision 41).",
  "The guide names hours_bt_work_schedule_2; the code reads bt_rbt_2_work_schedule. Whether they are different properties was not verified.",
  "Guide note naming the property the code reads.",
  "Avoids confusion about the source of the total.",
  [f"{GT} section 3.3 C38, section 6"])

# Data and United Care
I("O-65", "Grad Permit data fixes before go-live", DATA, "P1", "b", False, "Z,UC",
  "Grad Permit C12, C13, D15 (marker reads only lba_licensure__ny).",
  "28 holders; 10 have no 151 link; two BCBAs have lba_licensure__ny blank (4 Cases, 3 linked, would send the holder's own name to 131308); 49 holder Cases after the fix. Phase one, because new Cases read existing BCBAs.",
  "Set the two BCBAs to Grad Permit; add the 10 links (United Care).",
  "Otherwise their new Cases are treated as not Grad Permit.",
  [f"{BC} O-65, V21", f"{PT} PT-48", f"{GT} C29"])

I("O-8", "Fix five bad Workday IDs and get Sara's word", DATA, "P1", "b", False, "Z,UC",
  "Workday ID BR2, BR8; decision 58 (7 digits).",
  "7-digit check built (uncommitted), pending Sara's final word. 5 production records fail (4 BT/RBT, 1 BCBA); one linked BT/RBT holds an SSN-shaped value (sensitive); 2 other linked BT/RBTs have blank IDs.",
  "Zeke fixes the 5 and gets Sara's word ('I will handle this.'); a different format is one line in workdayIdIsValid.",
  "Wrong IDs are stored in CentralReach for good.",
  [f"{BC} O-8, V28, R-8", f"{GT} B18, T13"])

I("O-71", "Accept the BT/RBT date of birth placeholder", RULE, "P1", "s", True, "Z,UC",
  "BT/RBT date of birth T2, decision 53; R-9 (decision 23).",
  "BT/RBT date_of_birth is read-only and blank on 6,198 records; every BT/RBT create sends 2000-01-01. Placeholder accepted for now ('A blank date sends 2000-01-01 - this is correct').",
  "Zeke accepts, as for the BCBA.",
  "The property is calculated and comes only from the Contact.",
  [f"{BC} O-71, V27, R-9"])

I("O-17", "Care Coordinator target for the Case email and the BCBA", DATA, "P1", "s", True, "Z,UC",
  "Care Coordinator C10, B11; guide B30 (BCBA Care Coordinator) has no code; 4 ledger lines BLOCKED.",
  "Open; owners scope not needed for the Case; no CentralReach employee field for the BCBA.",
  "United Care names or creates the CentralReach employee field; then map from the BCBA coordinator fields as the Case does (decision 64); Zeke picks the field.",
  "Not built for the BCBA.",
  [f"{BC} O-17", f"{GT} section 3.1 B30", f"{LG} BLOCKED cause O-17"],
  "CASE-070, BCBA-137, BCBA-184, TRG-243")

I("O-18", "Per-BT hours field in CentralReach", DATA, "P1", "s", True, "Z,UC",
  "Per-BT hours C21/C39 (guide L370, L518).",
  "Open; the hours are used only inside the total.",
  "Confirm no CentralReach field is wanted and retire the guide row, or name the field (Sara).",
  "Not built.",
  [f"{BC} O-18", f"{GT} section 3.1 C39"])

I("O-19", "Insurance ID 3 and 4; 'Unsure' insurance type", DATA, "P1", "s", False, "Z,UC",
  "C38, C31; guide C61 (insurance_id_3 'pending').",
  "Open; Medicaid types use the Medicaid pair (decision 32); 'Unsure' gets no pair.",
  "Answer from Sara; until then the guide's 'pending' stands.",
  "Low risk: no CentralReach write is made.",
  [f"{BC} O-19", f"{GT} section 3.1 C61"])

I("O-14", "Location #2 work schedules have no CentralReach field", DATA, "P1", "s", True, "Z",
  "Work schedules C18 / guide C36 (L368, L515-516).",
  "Open; not requested.",
  "Decide: two new CentralReach fields by script, or the Location #2 text into Work Schedule #1 and #2.",
  "A BT working at Location #2 shows the Location #1 schedule only.",
  [f"{BC} O-14", f"{GT} section 3.1 C36"])

I("O-28", "Text formats CentralReach staff expect", DATA, "P1", "s", False, "UC",
  "C26, C27, C31 (Known Allergies, Diagnosis, Auth Period, several names).",
  "Built on assumed formats; address, availability, physician and allergies settled by real values.",
  "Sara's answer (via Danny) or a screen check in Stage 8.",
  "Staff-visible text.",
  [f"{BC} O-28, A-9"])

I("A-10", "Check production insurance-type option values", DATA, "P1", "s", False, "B,Z",
  "Physician pair C31 (decision 32).",
  "Decided: every Medicaid type uses the Medicaid pair.",
  "Check the production option values of n1_what_type_of_insurance (BUILD-PLAN 9.6).",
  "A wrong pair would be sent.",
  [f"{BC} A-10"])

I("V12", "Availability text: read real CentralReach values", DATA, "P1", "s", False, "T,Z",
  "Client Availability (decision 54).",
  "Partly checked: 0 of 104 cached values hold hours; 622 live clients not read.",
  "Read a sample of linked clients.",
  "The premise is only partly checked.",
  [f"{BC} V12"])

I("O-68", "Physician names with a credential", DATA, "P1", "s", True, "Z",
  "C31, decision 54; R-43.",
  "160 of 2,044 Medicaid names end with a comma credential; 128 in-scope outputs hold a comma; CentralReach (107 cached) uses one space. 5 outputs end in a non-10-digit NPI.",
  "Read a few linked pairs first; then Zeke picks: send as stored, or drop the credential.",
  "Wrong text in field 131151.",
  [f"{BC} V11, O-68"])

I("O-69", "Two 'Confirmed' allergy explanations that are not allergens", DATA, "P1", "n", True, "Z",
  "Allergies C26, decision 63; R-43.",
  "2 of 314 ('Not sure', 'unknown') are sent as typed. Also open: whether 'NKA' / 'No known allergies' should count as none (sent as typed today).",
  "Accept (or add them to the none-like list).",
  "2 Cases.",
  [f"{BC} V8, O-69", f"{PT} PT-06"])

I("O-67", "Service address line 1 defects", DATA, "P1", "s", True, "Z",
  "Address C24, C8; R-42.",
  "Partly checked: doubled unit on 201 Cases (93 linked), 'PH' 133 (57), comma in line 1 on 503 (170), repeated state on 11, no ZIP on 28, 326 with no state (6 linked); 8 Cases skip C24 rules; '?' placeholder not caught; what CentralReach holds is not known.",
  "Read the linked clients' line 1 first, then Zeke chooses cleanup rules.",
  "New Cases send these values.",
  [f"{BC} V6, O-67"])

I("O-43", "Confirm the total-hours source with United Care", DATA, "P1", "s", False, "Z,UC",
  "Total Assigned Hours C20 (decision 41).",
  "The build chat lists it open with United Care; the guide draft review says Zeke answered on 11/23 and the package closed O-43 with no code change. Needs a one-line confirmation.",
  "Confirm before go-live.",
  "The two sources disagree on whether it is closed.",
  [f"{BC} O-43", f"{GI} independent review accuracy 2"])

I("O-46", "US territories missing from the state list", DATA, "P1", "n", False, "UC",
  "State C8, B7, T4.",
  "Open.",
  "Ask United Care whether any client or employee has one.",
  "Such a record ends in error.",
  [f"{BC} O-46"])

I("O-48", "26 bad employee emails and about 24 short phones", DATA, "P1", "s", False, "UC,Z",
  "Email and phone B4, B7, T2, T4.",
  "Those records end in error every run.",
  "United Care corrects them or accepts the errors.",
  "Visible errors on every run.",
  [f"{BC} O-48"])

I("O-51", "BT/RBT personal email property (T9)", DATA, "P1", "s", True, "Z,UC",
  "B9, T9, BR16; ledger BT-146 BLOCKED.",
  "The BCBA has personal_email (110 of 374 filled). The BT/RBT has none in production or sandbox; T9 is held and nothing is sent.",
  "Confirm with Danny and the client; create the property before T9 is built.",
  "A requested missing property fails every run.",
  [f"{BC} O-51, BP-T9", f"{LG} BLOCKED cause T9", f"{GT} B26"], "BT-146")

I("O-23", "Two Workday IDs on one person; duplicate checks in CentralReach", DATA, "P1", "s", False, "UC",
  "Duplicate safety BR11, A-22; R-1.",
  "Open with United Care; two pairs.",
  "Answer, and decide per pair.",
  "Duplicate risk.",
  [f"{BC} O-23, A-20"])

I("O-24", "Alternate service-address copy workflow", DATA, "P1", "n", False, "Z,UC",
  "None stated in the source.",
  "Open.",
  "Name the source property.",
  "(tracker's suggestion) Closes an open question before launch.",
  [f"{BC} O-24"])

I("O-25", "Confirm no old HubSpot API versions are called", HSP, "P1", "n", False, "Z",
  "None stated in the source.",
  "Open.",
  "After the deploy, confirm the app overview shows no old-version calls.",
  "(tracker's suggestion) Avoids a surprise deprecation after launch.",
  [f"{BC} O-25"])

I("O-29", "Do staff edit mapped fields in CentralReach?", DATA, "P1", "s", False, "UC",
  "BR16; R-4.",
  "Open.",
  "Record a staff rule (United Care via Danny).",
  "Later HubSpot changes overwrite staff edits to mapped fields.",
  [f"{BC} O-29, A-19"])

I("A-5", "HubSpot record ID never equals an External System ID", DATA, "P1", "n", False, "Z",
  "Identity BR3.",
  "Open, low.",
  "Count CentralReach IDs of 10 or more digits (BUILD-PLAN 9.4).",
  "Wrong link.",
  [f"{BC} A-5"])

I("V24", "Outgoing BT and On Leave: read the BT side", DATA, "P1", "n", False, "T",
  "BR17, C11, decision 55.",
  "Partly: BT side read on 136 of 2,882 Cases.",
  "One focused read, or accept.",
  "2,746 Cases not read.",
  [f"{BC} V24"])

I("OI-1.8", "Which rule governs the production rollout (Ruling B)?", RULE, "P1", "s", True, "Z",
  "Guide conflict: 'No production rollout is authorized' vs Danny's 11/14 'clear to finish' (RG D15, C11, GC-106); ledger TRG-285 BLOCKED.",
  "No answer recorded; recommended: confirm Ruling B settles it.",
  "Zeke states which governs; TRG-285 then leaves BLOCKED.",
  "The guide still says no rollout is authorized.",
  [f"{BC} OI-1.8", f"{AC} decision 12", f"{SL} section 4", f"{LG} BLOCKED cause open decisions"], "TRG-285")

I("OI-3a", "United Care answers: IDs, backfill and the create signal", DATA, "P1", "s", False, "UC,Z",
  "BR3, BR8, BR10; questions Q2, Q3, Q4, Q16, Q18 (Q33, Q35, Q36).",
  "Open: two BT records with mismatched External System IDs; production link backfill (515 employees with Entered = Yes and no employee_id, 'handled at go-live'); Workday alerts follow-up; create signal (Sara).",
  "Danny and Sara reply; BUILD-PLAN 9.4. The create signal is needed before cutover; the backfill is phase two.",
  "Duplicates.",
  [f"{BC} OI-3 (Q2, Q3, Q4, Q16, Q18)"])

I("OI-3b", "United Care answers: funding labels and insurance fields", DATA, "P1", "n", False, "UC",
  "CL, C31, C38; questions Q8, Q11, Q13, Q14.",
  "Open: funding labels for NJ and CO insurers (not sent today); Medicaid or commercial pair property; insurance_id_3; Case History Log.",
  "Answer or drop.",
  "(tracker's suggestion) Closes the questions before launch.",
  [f"{BC} OI-3 (Q8, Q11, Q13, Q14)"])

I("PT-12", "Relay the build chat's pass C points", REL, "P1", "s", False, "T",
  "Care Coordinator 138851; referral_other production precondition.",
  "One point was about the production precondition; the note was cut off and never relayed.",
  "Read the build chat's pass C report and final report; put the points to Zeke.",
  "Same as PT-11.",
  [f"{PT} PT-12"])

# ---------------------------------------------------------------- After cutover (phase one)
I("SG-3", "Clearer HubSpot message when the SSN guard stops an update", CODE, "A", "n", False, "B",
  "BR21 (no values in logs) still met.",
  "Built as is: the reason reads like a technical glitch.",
  "Keep the code; give the SSN case its own reason sentence naming contact.ssn and saying the SSN on file in CentralReach must be corrected (optional).",
  "A HubSpot admin would know what to fix.",
  [f"{BC} SG-3", f"{SSR} finding 3"])

I("SG-4", "Two SSN guard behaviours not pinned by tests", CODE, "A", "n", False, "B",
  "BR16.",
  "Not built (tests only); two mutations survive.",
  "Add '123456789\\n' to the stopped-SSN cases; one direct createOrUpdateEmployee test of the library-level guard (optional).",
  "Test completeness.",
  [f"{BC} SG-4", f"{SSR} finding 4"])

I("V35", "Mention HUBSPOT_EMPLOYEE_ID_PROPERTY in the README", HK, "A", "n", False, "B",
  "Decision 52 (setting names agree across files).",
  "Fixed in local.settings.example.json; HUBSPOT_EMPLOYEE_ID_PROPERTY is in config.mjs only.",
  "Mention it in the README if wanted.",
  "Low.",
  [f"{BC} V35"])

I("OI-4", "Name an owner for the API version migration", HK, "A", "n", True, "Z",
  "None stated in the source.",
  "Separate workstream; no owner; target before March 2027.",
  "Zeke names an owner.",
  "(tracker's suggestion) The deadline is after phase one but needs someone on it.",
  [f"{BC} OI-4"])

I("B38", "Credential labels (Aetna, Cigna, Carelon, CO Medicaid)", DATA, "A", "n", False, "UC,B",
  "Guide asks to 'Confirm how the NY and CO commercial options map' (L416-417, L691-692); decision 25.",
  "Held: labels the guide does not map to an option are not built.",
  "Send the proposed option-to-label mapping (package question 21) to United Care.",
  "Deferred lines in the ledger wait on it.",
  [f"{GT} section 3.2 B38"])

I("PT-05", "Take the 11/24 CentralReach call count from the logs", HK, "A", "n", False, "T",
  "CentralReach call count for 2026-11-24.",
  "The hand-off says 27 calls (30 if a script ran twice); later checks by other chats (for example 42 for L1 to L3) are not in that number.",
  "Take the count from App Insights or CentralReach, not from chat.",
  "The chat total is incomplete. Blocks nothing.",
  [f"{PT} PT-05", f"{STH} live state"])

I("PT-09", "Ask Zeke whether his cut-off message lost anything", HK, "A", "n", True, "Z",
  "Model and usage instruction.",
  "His message ended mid-sentence after 'Use the best model for the most importance pieces of the build please. I ne'.",
  "Ask him if anything was lost.",
  "A further instruction may be missing. Blocks nothing.",
  [f"{PT} PT-09"])

I("PT-14", "Check logs for the minutes the poller was on", HK, "A", "n", False, "T",
  "No unplanned sync.",
  "The poller was on for a few minutes on 11/24 on Zeke's word, then off; nobody checked what ran.",
  "One App Insights query for that window.",
  "It may have run against sandbox records on the old code. Information only.",
  [f"{PT} PT-14"])

I("PT-15", "Reassess item 23 (External System ID read) after phase one", HK, "A", "n", False, "T,B",
  "Change detection and lookup cost.",
  "The client read returns externalSystemId when set and omits it when blank; assessment not done.",
  "Assess after phase one.",
  "Saves one lookup per client update; not a correctness issue.",
  [f"{PT} PT-15"])

I("PT-55", "No test for the 34 archived 'Prior' Case fields", HK, "A", "n", True, "Z",
  "They must never be requested.",
  "The names are recorded nowhere.",
  "Accept, or get the 34 names from HubSpot and add one test.",
  "Low risk.",
  [f"{PT} PT-55"])

I("PT-56", "Lighter review of guide lines 705-1280 and 1616-1754", HK, "A", "n", True, "Z",
  "Workflows, appendix, change detection lines of the guide.",
  "Reviewed with a lighter line-level pass than the requirements.",
  "Accept, or one focused pass.",
  "Stated in the master's limits section.",
  [f"{PT} PT-56"])

I("PT-58", "Move reusable check scripts out of the scratchpad", HK, "A", "n", False, "T",
  "Read-only check scripts.",
  "b21-client-read-shape.mjs, item1-employee-read-shape.mjs, prod-btrbt-dob.mjs and guide2md.py live in the previous chat's scratchpad.",
  "Move any that will be reused into scripts/sandbox/.",
  "A reboot clears the scratchpad.",
  [f"{PT} PT-58"])

# ---------------------------------------------------------------- Phase two
I("O-62-P2", "Label-only retry and the mapping version bump rule", CODE, "P2", "s", True, "Z,B",
  "BR14, BR19 (build package items 21, 22).",
  "Not built.",
  "Build before the existing-records phase.",
  "Call cost.",
  [f"{BC} O-62 (items 21, 22)"])

I("BP-11", "New Mexico and Virginia employee labels", RULE, "P2", "s", True, "Z",
  "BL3, TL2; guide B33/T26 'send NM / VA Employee when a BCBA or BT/RBT uses one of those states' (L234).",
  "Deferred ('do not build these labels now'; 'pending the client beginning work in these states'). The guide's premise is no longer true: production holds 8 NM and 2 VA BCBAs; the code warns and sends no state label.",
  "Build when the client starts there; Zeke confirms the deferral against G19 and a guide note records it.",
  "Ruling B puts them in phase two.",
  [f"{BC} BP-11, O-6", f"{GT} section 3.2 B33, T26", f"{PT} PT-57"])

I("SG-5", "SSN guard edge cases: all zeros and other key names", SEND, "P2", "n", True, "Z,CR,B",
  "Zeke's guard rule ('blank or a full 9 digits').",
  "Built as specified: 000-00-0000 passes; only a top-level key named ssn is guarded.",
  "After CentralReach answers whether its GET masks the SSN (and how): reject all-zero values and guard social / taxid only if such a form or key exists.",
  "A zero mask or another key name would be echoed back.",
  [f"{BC} SG-5", f"{SSR} spec ambiguities"])

I("A-13", "Check the NY Medicaid label held only in CentralReach", RULE, "P2", "n", True, "Z",
  "BCBA label rule BL5 (label 1107647; package question 8).",
  "Open; the testing chat did not assume 'apply your recommendation' covers it. Production has 0 linked BCBAs.",
  "Keep BL5 as built; add a check of label 1107647 to the phase-two review; Zeke confirms in one line.",
  "Nothing can lose the label in phase one.",
  [f"{BC} A-13", f"{PT} PT-01"])

I("OI-1.11", "Checklist ticks on up to 264 existing employees", RULE, "P2", "s", True, "Z",
  "BR3, BR4; D19.",
  "The two-box gate keeps them out while the boxes are blank.",
  "Decide at readiness.",
  "Existing records are phase two.",
  [f"{BC} OI-1.11"])

I("R-27", "Two HubSpot records holding one CentralReach ID", RULE, "P2", "n", False, "Z",
  "BR11.",
  "Accepted; search stays in BUILD-PLAN 9.4.",
  "One read-only duplicates search.",
  "Data would alternate between the two records.",
  [f"{BC} R-27"])

I("R-4", "CentralReach values overwritten on pre-go-live records", RULE, "P2", "s", True, "Z,UC",
  "BR5, BR16.",
  "Open.",
  "A per-batch list of changing field names before go-live step 9.8 (3).",
  "Staff data on existing records.",
  [f"{BC} R-4"])

I("R-17", "81 of 100 sampled Client IDs do not resolve", RULE, "P2", "s", False, "Z",
  "BR8; N4.",
  "Now fails one call earlier (client read).",
  "BUILD-PLAN 9.5 explanation before go-live step 9.8 (3).",
  "A wrong write if an ID belongs to another contact.",
  [f"{BC} R-17, O-1.16"])

I("R-41", "Stale Supervising BCBA name never cleared", RULE, "P2", "n", True, "Z",
  "C12, decision 61.",
  "186 linked Cases have no supervising BCBA and a blank supplier; how many hold a name in CentralReach is not verifiable here.",
  "Accept for phase one (they are existing records); read a sample before phase two; optional clear rule.",
  "Stale value only.",
  [f"{BC} R-41, O-66, V22"])

I("PT-57", "Phase-two data findings from 11/24", DATA, "P2", "n", False, "Z,UC",
  "Existing records.",
  "4,654 BT/RBTs with no type (17 with Entered = Yes, decision 35 applies); 8 NM and 2 VA BCBAs get no state label; 69 hand-entered values in 138851; 6 Confirmed-allergy Cases where CentralReach holds 'None'; 11 Cases with Comorbid / Maladaptive only in clinical fields; 2 Colorado Cases with ' BCBA'; one employee's two leftover flags.",
  "Keep on the phase-two list.",
  "None affects phase one.",
  [f"{PT} PT-57"])

# ---------------------------------------------------------------- added 2026-11-24 ~22:30 UTC
I("PUSH", "Push architecture-update", REL, "D", "b", True, "Z",
  "Standing rule: no push without Zeke's word; the testing chat's push was refused by the app's permission check.",
  "Two commits are local only: 3a02f26 (build) and fcb300e (testing side). Zeke was given the command: git push origin architecture-update. Check git status -sb for whether he has run it.",
  "Zeke runs git push origin architecture-update. Do not merge main now (see NO-MERGE). Deploy from the local checkout at the pushed head.",
  "The deploy to the sandbox must run the pushed, committed head.",
  [f"{STH} state section", "coordinator message 2026-11-24"])

I("README-APP", "README deploy command names the wrong Function App", REL, "D", "b", False, "B",
  "README line 57 reads func azure functionapp publish centralreachfunction; the deployed app is centralreachserverless (Zeke's Azure screenshot).",
  "Not fixed. The command as written fails.",
  "The builder chat changes the README line to centralreachserverless.",
  "A deploy run from the README would fail or hit the wrong app.",
  ["README.md line 57", "coordinator message 2026-11-24"])

I("NO-MERGE", "Do not merge main until the PR after retest (2 conflicts)", REL, "P1", "s", False, "Z,B",
  "Agreed with the build chat and accepted by Zeke ('We will do your recommendation please').",
  "Main has 2 docs-only commits. A merge has 2 add/add conflicts: docs/workstreams/sandbox-integration/START.md and STATE.md.",
  "Do not merge main now. Resolve the two conflicts at the PR to main after the retest.",
  "A merge now would add conflict work and change the tree under test.",
  [f"{STH} state section", "coordinator message 2026-11-24"])

I("NL-g", "Latitude/longitude test values left on test client 5384589", SEND, "P1", "n", True, "Z",
  "Test data hygiene; the API cannot clear them.",
  "The client had neither key; it now holds the test values 40.123456 / -75.654321. A PUT with null and a PUT with an empty string both returned 200 and left them in place.",
  "Zeke accepts them as resting test data, or clears them by hand on the CentralReach screen (client 5384589, address / map location).",
  "Harmless to the build; it only changes the record's baseline.",
  [f"{CLR} box at the top, sections 2 and 4"])

# ---------------------------------------------------------------- closed / recorded
closed_today = [
    {"id": "X-1", "title": "Build committed as 3a02f26 on Zeke's 'Yes, commit' in the build chat (74 files, 1,412 tests pass)", "sources": [f"{STH} state section", "git log 3a02f26"]},
    {"id": "X-4", "title": "Commit holds only the build chat's own files (3a02f26)", "sources": [f"{STH} state section", "git log 3a02f26"]},
    {"id": "COMMIT-TEST", "title": "Testing side committed as fcb300e on Zeke's word in the testing chat (60 files); not pushed", "sources": [f"{STH} state section", "git log fcb300e"]},
    {"id": "NL-a", "title": "Diagnosis code, additional contact and secondary payor survive the full echo and a subset PUT: PASS", "sources": [f"{CLR} section 1, point 1"]},
    {"id": "NL-c", "title": "Latitude and longitude survive the full echo and a subset PUT: PASS (test values left on 5384589, see NL-g)", "sources": [f"{CLR} section 1, point 3"]},
    {"id": "X-2", "title": "SSN guard independent review done: safe to commit, no blockers (should-fixes tracked as SG-1, SG-2)", "sources": [SSR, f"{BC} SSN guard section"]},
    {"id": "ENGLISH", "title": "Test employee 5338681 keeps its 'English' language entry (Zeke: mark completed)", "sources": [f"{BC} finished", f"{L13} record state"]},
    {"id": "BT-LINK", "title": "BT/RBT link property central_reach_link_to_rt_rbt confirmed in the sandbox", "sources": [f"{PW} section 5 point 1"]},
    {"id": "O-52-60", "title": "O-52 to O-60 decided and built (also O-10, O-15, O-16, O-27, O-35, O-38, O-49, O-50 closed)", "sources": [f"{BC} finished"]},
    {"id": "B2", "title": "Gate follow-up after a create (B2): intended and safe, no code change; hand-off test built", "sources": [B2, f"{PT} PT-29"]},
    {"id": "L1-PAYOR", "title": "Client payor round trip: Zeke added a payor to test client 5384589 and ran the client L1 check, PASS (also survives when lists are left out)", "sources": [f"{L13} addendum ~21:20 UTC", CO]},
    {"id": "RECHECK-41", "title": "All 41 coverage re-check findings applied (ledger 1,282 lines, BLOCKED 39, DOCUMENTATION 6); the second re-check then found 2 gaps", "sources": [AR]},
    {"id": "L1-L3", "title": "Live checks L1 to L3 run (42 CentralReach calls); employee echo passed; open results tracked as NL-a to NL-f", "sources": [L13]},
    {"id": "FWR", "title": "Field-wipe fix independently reviewed: no logic bug", "sources": [FWR]},
    {"id": "PROMOTE", "title": "Promote-after-create workflows built in sandbox 52311591 (OFF)", "sources": [f"{PW} built section"]},
    {"id": "AC", "title": "Reviews A, B, C, AB-1 to AB-22 and the recency audit applied to the run sheet, matrix, ledger and scripts", "sources": [AC]},
    {"id": "GD", "title": "Recency audit applied to the guide draft; Batch 3 drafted", "sources": [GD]},
    {"id": "Y3", "title": "Zeke's 'Yes, all three': 138851 not omitted; phase one records get later updates; 'rig' means right", "sources": [f"{GI} status"]},
    {"id": "TRIG", "title": "check-triggers.mjs comment fixed (decision 51 printing script)", "sources": [f"{HO} section 3 item 4"]},
]

recorded = [
    {"id": "X-6", "title": "Field-wipe review should-fixes applied; the coreSkipped flag was declined", "sources": [f"{BC} X-6"]},
    {"id": "R-50", "title": "A skipped PUT shows operation 'update'; read crCalls (cosmetic, declined)", "sources": [f"{BC} R-50"]},
    {"id": "SG-6", "title": "Employee contactId check now runs before the unchanged exit; live reads always carry contactId", "sources": [f"{BC} SG-6", f"{SSR} finding 5"]},
    {"id": "DECLINED", "title": "Not built by decision: allow-list of unmapped keys; leaving out keys the PUT ignores; guard on keys other than ssn", "sources": [f"{BC} state", f"{HO} section 2"]},
    {"id": "O-10", "title": "BCBA date of birth property closed in code; the create sends the placeholder", "sources": [f"{BC} O-10"]},
    {"id": "R-25", "title": "Client lookup full-payload PUT fixed (read-only lookup)", "sources": [f"{BC} R-25"]},
    {"id": "R-26", "title": "Hand-linked client permanently claimed by a Case: create only, closed in code", "sources": [f"{BC} R-26"]},
    {"id": "R-3", "title": "Hand-typed CR ID trusted, digits only: accepted", "sources": [f"{BC} R-3, R-29"]},
    {"id": "R-37", "title": "Employee queue duplicate detection off: accepted (lease and pending create protect)", "sources": [f"{BC} R-37"]},
    {"id": "R-22", "title": "A United Care answer may change a built rule: accepted", "sources": [f"{BC} R-22"]},
    {"id": "V7", "title": "Street abbreviation before a ZIP read as a state: 0 cases in production, accepted", "sources": [f"{BC} V7"]},
    {"id": "V14", "title": "Coordinator claims partly refuted; recorded in O-70", "sources": [f"{BC} V14"]},
    {"id": "V32", "title": "'BT to RBT' is a hidden production option (1 record); comments corrected, behaviour safe", "sources": [f"{BC} V32"]},
    {"id": "V42", "title": "Mutation gap on the client key-presence loop closed by a new test", "sources": [f"{BC} V42"]},
    {"id": "O-31", "title": "Standing rule: each merge or push is asked at the time", "sources": [f"{BC} O-31"]},
    {"id": "PT-07", "title": "Decisions 1 and 3 (state-only Address 2; two Supervising BCBAs) treated as decided unless Zeke objects", "sources": [f"{PT} PT-07"]},
    {"id": "PT-08", "title": "'Distance between targets' read as 'existing records are not updated in phase one'", "sources": [f"{PT} PT-08"]},
    {"id": "C71", "title": "School / Clinic labels: nothing to do until HubSpot options exist", "sources": [f"{GT} section 3.2 C71"]},
]

import apply_reviews
apply_reviews.apply(items, closed_today, recorded)

ids = [i["id"] for i in items]
dup = {x for x in ids if ids.count(x) > 1}
assert not dup, dup

doc = {
    "title": "Phase 1 Launch Tracker",
    "as_of": "2026-11-25",
    "phase_one": "Phase one = new records created by the integration plus later updates of those records. Existing CentralReach records are phase two. HubSpot production is read-only; every CentralReach write is production; Azure writes, commits and guide edits need Zeke's word.",
    "blocks_order": BLOCKS,
    "owners": list(OWN.values()),
    "items": items,
    "closed_today": closed_today,
    "recorded_no_action": recorded,
}
with open(OUT, "w") as f:
    json.dump(doc, f, indent=1, ensure_ascii=False)

from collections import Counter
print(len(items), "items")
print(Counter(i["blocks"] for i in items))
c = Counter()
for i in items:
    for o in i["owner"]:
        c[o] += 1
print(c)
print("zeke", sum(i["needs_zeke_decision"] for i in items))
print("blockers", sum(i["priority"] == "blocker" for i in items))
print(Counter(i["priority"] for i in items))
