"""Applies the four tracker reviews (2026-11-24) to the item list.

Imported by build_items.py (apply(items, closed, recorded)), so open-items.json
and the artifact database come from the same data. The reviews are
review-1-commit-deploy-after-phase2.md to review-4-cutover-b.md in this folder.
Rules kept: every change names its review in `sources`; no real employee names,
no production record IDs, no SSN-shaped values, no settings values.
"""

R1 = "review-1-commit-deploy-after-phase2.md"
R2 = "review-2-sandbox-retest.md"
R3 = "review-3-cutover-a.md"
R4 = "review-4-cutover-b.md"
RV = {1: R1, 2: R2, 3: R3, 4: R4}

P1, P2, AFT = "Phase one cutover", "Phase two", "After cutover (phase one)"
DEP, RET = "Deploy to sandbox", "Sandbox retest"

# id: (review, verdict, evidence). Items removed from the open list.
CLOSE = {
    # review 1
    "PUSH": (1, "ALREADY-DONE", "HEAD and origin/architecture-update both fcb300e (git rev-parse)."),
    "PT-18": (1, "ALREADY-DONE", "Review run on fcb300e: npm test 1412 of 1412 pass, check:requirements passed, src/ clean against HEAD."),
    "V35": (1, "ALREADY-DONE", "README.md:99 lists HUBSPOT_EMPLOYEE_ID_PROPERTY; src/lib/config.mjs:410, 451."),
    "X-3": (1, "ALREADY-DONE", "BUILD-PLAN lines 194, 634-660, 685, 690, 1133-1141 carry the 11/24 outcomes; the two residuals are tracked under SG-0 and O-21."),
    "X-5": (1, "STALE-OR-WRONG", "The commit was made (3a02f26), so no hold applies; the next commit still needs Zeke's word in the build chat."),
    "D-2": (1, "STALE-OR-WRONG", "round-1-log.md L22-35: settings, removal, purge and alert done 11/23; SU-3 re-reads at S0 (the print of the two non-secret values moved to P-14)."),
    "PT-05": (1, "STALE-OR-WRONG", "Wrong fix: App Insights sees the integration only; CentralReach's usage page is the complete count (package H-Q1)."),
    "PT-11": (1, "DUPLICATE of R-41", "Decision 61 (BUILD-PLAN:200) and guide insert E record 'blank supplier sends nothing'; the consequence is R-41."),
    "PT-55": (1, "ALREADY-DONE", "src/tests/smoke/stage4and5PropertyLists.test.mjs:97 pins the exact Case request list; apply-recheck-log-2026-11-24.md:66."),
    "BP-11": (1, "NOT-NEEDED-FOR-PHASE-ONE (decided)", "Zeke 2026-11-23 (package line 707): New Mexico and Virginia labels wait until the client works there; such a record gets no state label and warning unmapped_work_state."),
    "PT-14": (1, "NOT-NEEDED-FOR-PHASE-ONE", "Information only: the poller run was on sandbox and old code, superseded by the full re-send after the deploy (decision 60) and the retest refresh."),
    # review 2
    "A-11": (2, "ALREADY-DONE", "clientSyncWorkflow.mjs:699-707 and centralReachClient.mjs:154-156; the 11/23 R1 Case update ended success (round-1-log.md L133-136)."),
    "A-18": (2, "STALE-OR-WRONG", "Closed 11/24 as recommended: accept offline-only (00-MASTER:680 question 18); ledger CLB-123 is OFFLINE-ONLY."),
    "AC-13-14": (2, "STALE-OR-WRONG", "The ledger holds the targets: CASE-119 COVERED, BT-145 DOCUMENTATION, GC-123 rule decided (decision 62) and tested by R2-29."),
    "D-3": (2, "ALREADY-DONE", "Run sheet S3-0 (RS:147), S3e (RS:185) and stop rule 2 (RS:63); only Zeke's go-ahead at the step remains."),
    "LC5": (2, "ALREADY-DONE", "The L3 survey found every filled production date at midnight (cr-live-checks-L1-L3-2026-11-24.md:24, 116, 198)."),
    "PT-32": (2, "STALE-OR-WRONG", "Decision 51 (BUILD-PLAN:190): Zeke maintains the triggers in HubSpot and does not want the file; the webhook-arrival rows X07b-1, X07b-2, X07b-4, U-21b and SU-6 are the proof."),
    "PT-44": (2, "DUPLICATE of P-14", "Run sheet S0 item 4 (SU-9), RS:100."),
    "R-33": (2, "ALREADY-DONE", "R2-9 sets the R2 Case client_id_number to test client 5384589 (RS:246), in S12."),
    "T-3": (2, "ALREADY-DONE", "Path rules RS:79-85; employeePoller is the real source name (intakePollerWorkflow.mjs:84)."),
    # review 3
    "A-10": (3, "ALREADY-DONE", "BUILD-PLAN:298 (production read 2026-11-20, same six values); buildClientMetadata.mjs:84-88."),
    "NO-MERGE": (3, "ALREADY-DONE", "Decided: Zeke 'We will do your recommendation please' (hand-off, Live state and git); the branch is pushed."),
    "O-25": (3, "ALREADY-DONE", "src/lib/hubspotClient.mjs calls only /crm/v3 and /crm/v4; an optional app-overview look a week after the deploy."),
    "O-43": (3, "ALREADY-DONE", "Zeke answered 11/23 (package line 721): the only usable total equals the code's sum on 20 of 20 Cases."),
    "O-14": (3, "STALE-OR-WRONG", "Package line 725: no code; both Location #2 schedule properties are filled on 0 of 2,882 Cases; guide insert X-44."),
    "O-18": (3, "STALE-OR-WRONG", "Package line 726: not marked required and no CentralReach target (DECISIONS-EVIDENCE-CASES-2026-11-23.md:221)."),
    "O-19": (3, "STALE-OR-WRONG", "Package line 726; CentralReach has only Primary and Secondary insurance ID fields (DECISIONS-EVIDENCE-CASES-2026-11-23.md:228); Unsure sends a blank pair."),
    "GT-BASE": (3, "STALE-OR-WRONG", "Decision 14 (BUILD-PLAN:153); the guide text is drafted as insert N-19 and is written under GUIDE-B2."),
    "GT-C38": (3, "DUPLICATE of GUIDE-B1", "DECISIONS-EVIDENCE-CASES-2026-11-23.md:119 settles it; guide insert X-32+42 names the property the code reads."),
    "GT-REMOVALS": (3, "DUPLICATE of GUIDE-B1 and GUIDE-B2", "Guide inserts N-19 (label removals) and X-43b (Salaried); an optional one-sentence note for the retired labels goes in Batch 2."),
    "L4": (3, "DUPLICATE of run sheet UW-1 to UW-5", "Ledger lines N1-EMP and N1-CLI; the run sheet stops on any blanked, changed or absent key (RS:24, 66)."),
    "O-34": (3, "DUPLICATE of GUIDE-B1 to GUIDE-B3", "The item's own text names the three guide batches."),
    # review 4
    "O-71": (4, "ALREADY-DONE", "Zeke: 'A blank date sends 2000-01-01 - this is correct' (BUILD-PLAN:1055); package line 108."),
    "O-73": (4, "STALE-OR-WRONG", "Client lists and latitude/longitude pass on the build's echo (cr-live-checks-remaining-2026-11-24.md:21-25, 29); the pay-list branch is NL-f."),
    "O-74": (4, "ALREADY-DONE", "L2: npiNumber is 10 digits on all 6 filled reads and no social or taxid key appeared (cr-live-checks-L1-L3-2026-11-24.md:59, 136)."),
    "OI-1.8": (4, "STALE-OR-WRONG", "Superseded by Ruling B (package line 92); TRG-285 is 'likely settled' (00-MASTER:985); record it in the guide batch."),
    "OI-3a": (4, "STALE-OR-WRONG", "Create signal decided (decision 8, BUILD-PLAN:147); the other questions concern existing records (phase two); the staff rule is carried by R-1."),
    "OI-3b": (4, "STALE-OR-WRONG", "Funding labels not sent (decision 15), physician pair decided (decision 32), insurance_id_3 is O-19, Case History Log optional."),
    "PT-12": (4, "DUPLICATE of PD1", "WAVE-2-LOG:229 and :254 record the pass C points; carried into PD1."),
    "PT-21": (4, "STALE-OR-WRONG", "Standing rule, not a deliverable; its parts are O-34, PT-42 and PT-43; the commit is done (3a02f26, fcb300e)."),
    "PT-36": (4, "ALREADY-DONE", "Applied under Zeke's closing sentence (package line 94); the code matches decision 64; only the guide label changes."),
    "PT-45": (4, "STALE-OR-WRONG", "Production labels and pipelines were read 2026-11-24 (prod-reads-output-2026-11-24.md:7-48); the limit does not change what is sent."),
}

# id: (review, new blocks, reason). NOT-NEEDED-FOR-PHASE-ONE items moved out of the cutover path.
MOVE = {
    "A-13": (1, P2, "Production has 0 linked BCBAs, so a phase one record cannot lose a label it never had; add a label 1107647 check to the phase two review."),
    "O-62-P2": (1, P2, "Needed before the existing-records phase only; phase one cost of not having it is one re-send. Fix the comment at mappedState.mjs:3-6 with the P-1b commit."),
    "OI-1.11": (1, P2, "The two-box gate keeps existing employees out while both boxes are blank; decide at phase two readiness."),
    "OI-4": (1, AFT, "Name an owner and say which API after cutover; the code calls only /crm/v3 and /crm/v4."),
    "PT-09": (1, AFT, "The cut-off text was about worker model choice; cannot affect a record. Optional one-line question."),
    "PT-15": (1, AFT, "Item 23 was dropped on the guide's wording; revisit after the first month of phase one. Not a correctness matter."),
    "PT-57": (1, P2, "Every finding concerns existing production data; keep on the phase two list and warn United Care about the 69 hand-entered values and 6 'None' allergies."),
    "R-17": (1, P2, "A phase one Case gets its Client ID from the integration's own create; explain before BUILD-PLAN 9.8 step 3."),
    "R-27": (1, P2, "Accepted as decision 19; the read-only search is part of BUILD-PLAN 9.4. A new record gets a fresh ID."),
    "R-4": (1, P2, "Existing records are a separate phase; prepare the per-batch changing-field list before 9.8 step 3."),
    "R-41": (1, P2, "All 186 linked Cases without a BCBA are existing records; accept, and read a sample of 10 before phase two."),
    "SG-5": (1, P2, "No code change for phase one; the CentralReach answer behind it is tracked as NL-d."),
    "BP-B2": (3, AFT, "The employee omit list is empty in production because HUBSPOT_PORTAL_ID is required (config.mjs:40, 55, 166); keep the one-line change for a tidy-up pass."),
    "NL-b": (3, P2, "An employee create always sends a date (centralReachClient.mjs:708-710); count blank-date in-scope employees at phase two."),
    "O-23": (3, P2, "The two pairs are existing records; the creates workflow ticks only records created after cutover."),
    "O-24": (3, AFT, "The integration does not read that workflow's output (buildClientMetadata.mjs:255-262); HubSpot hygiene, any time."),
    "O-48": (3, P2, "Existing production records; a new hire with a bad email ends as a visible error, which is the decided behaviour."),
    "O-51": (3, P2, "Not a guide requirement; held by Zeke 11/23 (T9 sends nothing); follow up with Danny after cutover."),
    "O-69": (4, P2, "Two existing Cases created before cutover; the creates workflow never ticks them. Accept as built."),
    "PT-52": (4, P2, "The API user already sees the records it creates (no 403; test client read and updated many times); reopen for phase two."),
    "V12": (4, P2, "Decision 54 is Zeke's; a read of CentralReach values only shows what an update would overwrite on existing clients."),
    "V24": (4, P2, "Rules are Zeke's (decision 55); the read checks existing Cases; a new Case is sent from its own associations."),
}

# id: dict(review=n, note=text appended to state, rec=new recommendation, why=, title=, blocks=, priority=, zeke=, owner=[...], add_src=[...])
PATCH = {
    "README-APP": dict(review=1, blocks=P1,
        note="README.md:57 still reads centralreachfunction and lacks --javascript. The run sheet gives the right command (RS:116), so this does not block the sandbox deploy; it gates the production cutover runbook.",
        rec="Builder changes README.md:57 to func azure functionapp publish centralreachserverless --javascript; ride with the P-1b commit."),
    "P-1b": dict(review=1, blocks=DEP, title="Build item 20 (sweep retry cap) before the sandbox deploy",
        note="The commit is done (3a02f26) and does not contain item 20, SG-1 or SG-2 (queueRetry.mjs:61 still has one MAX_RETRIES). Real timing: before the production cutover, ideally before the sandbox deploy so one deploy serves retest and cutover. Phase one exposure is small (the sweep queues only gated linked records); it is a cheap safeguard.",
        rec="Zeke answers H-Q6; review recommendation: no, keep error records in the daily sweep (the sweep is the only self-heal after a CentralReach outage; item 20 already caps the retry cost; the item 19 alarm catches a storm). A fresh builder chat builds item 20 with offline test b2, SG-1, SG-2, the README fix and the comment fix at mappedState.mjs:3-6 in one commit, and names the changed files for SU-1."),
    "D-1": dict(review=1,
        note="3a02f26 does not contain item 20, SG-1 or SG-2. Deploying it now means a second deploy and a re-run of S2 and the S10 sweep read after they land; if P-1b is built first, one deploy serves retest and cutover. The deploy command is in RS:116 (centralreachserverless, --javascript), not the README's. The branch is already pushed."),
    "B38": dict(review=1,
        note="The tracker's reference was wrong: package question 21 is the closed promote-workflow question. The mapping question is only row 8 of OPEN-ITEMS.md; no drafted question exists. Effect on phase one: a BCBA the integration creates gets NY Medicaid and LBA labels only; Aetna, Cigna, Carelon and CO Medicaid are added by hand in CentralReach, and United Care should be told.",
        rec="Orchestrator drafts one question (for each option in the NY, CO and NJ insurance label properties, which CentralReach label should it send?); Danny sends it to United Care. Cite OPEN-ITEMS row 8, not package question 21."),
    "AZ-LIST": dict(review=1,
        note="This list covers the sandbox retest only. The production Azure writes (BUILD-PLAN 9.7) need their own list and Zeke's word at each step; see PT-42."),
    "PT-49": dict(review=1,
        note="Round 4 is already in the run sheet (RS:125), so 'Zeke has not answered' is moot. Run after the deploy: create-test-records.mjs --round 1 --write --refresh, then rounds 2 and 4."),
    "SG-0": dict(review=1, blocks=DEP,
        note="The commit is done (3a02f26), so the 'uncommitted' and 'review pending' text at BUILD-PLAN:206-207 and WAVE-2-LOG:321, :342 is stale. The review's two should-fix items are SG-1 and SG-2 (not built). Docs only; rides with the next commit.",
        rec="Record the verdict in BUILD-PLAN decision 68 and WAVE-2-LOG; replace the 'uncommitted' and 'pending' wording; rerun npm test and the two checks; commit on Zeke's word given in the build chat."),
    "SG-3": dict(review=1, note="Optional; do it only if it can ride with the P-1b commit."),
    "SG-4": dict(review=1, note="Optional; add the two trailing-newline cases to the stopped-SSN tests plus one direct createOrUpdateEmployee test, with the P-1b commit if convenient."),
    "PT-58": dict(review=1, add_src=[R3 + " risk 1"],
        note="The four files still exist only in the scratchpad. Copy only the ones that will be rerun; prod-btrbt-dob.mjs is a production read and must keep the guarded GET-only pattern. The two call-budget files (see O-62) should move before cutover, not after."),
    "S13": dict(review=2, priority="should", add_src=[R2 + " risk 1", R2 + " WD-RANGE"],
        note="Launch risk: test 7-digit Workday IDs sit as External System IDs on production CentralReach test employees (the retest adds more). After cutover a real new hire with the same ID would be found by the lookup and linked to a test record. Inactivating does not remove the ID; whether the lookup skips inactive records is unknown.",
        rec="At S13, make the test records inactive and also rewrite the External System ID of each test employee to a value that is not 7 digits (decision 58: only 7-digit IDs are Workday IDs). Zeke approves the rewrite as a test-record write."),
    "PT-42": dict(review=4, add_src=[R1 + " risk 4", R4 + " risks 3 to 5"],
        note="The list as written omits: ALLOW_EMPLOYEE_CREATE and PUT_ONLY_MODE (both must be set on purpose; otherwise every production employee create is blocked, config.mjs:297-307); the production HubSpot token with the sensitive-data read scope (PD3); HUBSPOT_PORTAL_ID for production; the production app's HUBSPOT_WEBHOOK_CLIENT_SECRET and HUBSPOT_WEBHOOK_URI; INCLUDE_TEST_RECORDS absent; the object-type settings absent or equal to production; queues empty and dead letters purged; poller schedule hourly. It also does not say which Function App serves production. AZ-LIST does not cover these production writes.",
        rec="Write one list from REMAINING-GAPS section E (RG:260+) plus the lines above (names only, never values in the tracker); Zeke approves each line, and answers whether production runs on the same Function App as the sandbox (review recommends yes, switched only after retest sign-off, once the check that Cosmos keys carry the portal ID passes)."),
    "PW-FILTER": dict(review=4, add_src=[R4 + " PW-FILTER"],
        note="Corrected: the two filters are not equal. 'Updates not already true' does not stop the mistake it targets: a phase two record whose creates box is ticked by mistake has updates blank, so it still enrols. Only 'create date after the cutover date' stops it (it matches the creates workflow).",
        rec="Add 'create date after the cutover date' (same date as the creates workflow) to each production promote list; 'updates not already true' may stay but is not the control. Give the sandbox lists the same filter so Ruling A copies it."),
    "R-1": dict(review=4,
        note="A census at cutover finds nothing: centralreach_creates_only is new and blank on every record that day. The risk starts after cutover, from a hand tick.",
        rec="Build a standing production list 'creates true AND create date before the cutover date' that must stay empty, checked daily in week one with the failures view; Danny tells staff the creates box is ticked only by the workflow, never by hand."),
    "R-2": dict(review=4,
        note="The segment and the 9.5 list are the phase two route. For phase one the guards are the creates workflow's date filter and a staff rule.",
        rec="Same staff message as R-1: from cutover, no CentralReach client is made by hand for a Case created after cutover."),
    "PD1": dict(review=4,
        note="Two additions. (a) The production workflow that fills the coordinator properties must be copied too, or every Case gets care_coordinator_not_ready and the coordinator field is left out (safe, but the requirement is unmet). (b) referral_other: the package says property sync but the sandbox one is plain text; copying the sandbox as is carries the wrong type. Open question: create it as a property sync, fixing the sandbox first (plain text is the fallback; the code reads either)."),
    "PD2": dict(review=4,
        note="The code and the production guard are committed in 3a02f26 (config.mjs:151-155), not uncommitted. Order: properties, segments, creates workflow (Entered = Yes, no CR ID, created after the cutover date), promote workflow built but OFF until PT-46 and PW-FILTER are done, then the Azure settings (PT-42). TRG-084 is BLOCKED because the creates workflow is not built in the sandbox (see P-5)."),
    "PD3": dict(review=4,
        rec="One guarded read-only production GET of a Case with the 8 properties, using the same private-app token the production Function will use (a sensitive property is returned only if that token holds the sensitive-data read scope); print key presence only, never values. Read-only production reads need no ask since 2026-11-20."),
    "PD6": dict(review=4, priority="should",
        note="Priority overstated: the poller searches by last-modified date on both gate branches, so a missing trigger means up to an hour of delay, not a lost change (decision 51 accepted this). Fix the sandbox trigger lists first (O-70 b), then copy to production in the same sitting as PD2."),
    "PT-51": dict(review=4,
        rec="One checklist line per HubSpot asset copied from the sandbox (workflow: trigger list, enrolment filter on the production segments, webhook URL; list: filters; property: type and options; the coordinator workflow from PD1), merged with PT-42 into one cutover sheet."),
    "O-62": dict(review=3, zeke=False, add_src=[R3 + " risk 1"],
        note="Decided: Zeke 'Yes to all please' (package line 74), items 19 and 20 before cutover. The call-count query (cr-calls-today.kql) and prod-change-rates.mjs exist only in a scratchpad that a reboot can clear.",
        rec="In order: (1) copy the two scratchpad files into the repo now; (2) run H-Q4 prod-change-rates.mjs read-only; (3) create the daily call-count alert at 3,000 calls on Zeke's Azure word; (4) send H-Q1 to H-Q3 to Danny and CentralReach (facts, not gates)."),
    "O-63": dict(review=3,
        note="State corrected: built and committed in 3a02f26. Client diagnosis code, additional contact, secondary payor and latitude/longitude all PASS (cr-live-checks-remaining-2026-11-24.md:21-31). Still open: NL-f (pay lists) and the run sheet UW-1 to UW-5 legs. NL-d is fail-safe; NL-e is narrowed.",
        rec="Close when NL-f is settled and UW-1 to UW-5 pass."),
    "O-65": dict(review=3, add_src=[R4 + " O-65"],
        note="Split by urgency: the two BCBAs with a blank licensure value cause a wrong value (the holder's own name plus ' BCBA LBA' sent to 131308), so they are fixed before cutover; the 10 missing links only leave 131308 out with a warning, so they can follow. Claude does not write production: a person (Danny or Zeke) sets the value, then the testing chat re-counts read-only (49 holder Cases expected)."),
    "NL-d": dict(review=3, add_src=[R3 + " risk 2"],
        note="Add a sub-question: can the GET return ssn empty for an employee who has one on file? If so the guard treats it as blank and the echo could clear it (inference only, not observed). Track once together with O-75 question 3; ask Danny first whether United Care keeps SSNs in CentralReach."),
    "NL-e": dict(review=3,
        note="Narrowed: hireDate and client latitude/longitude already passed live; the remaining keys have the same name in the CentralReach read and update models (spec check), so the echo sends them under the right name.",
        rec="Accept on the spec evidence; optionally set phoneHome, medicaidId, g2Number, latitude and longitude on test employee 5338681 in the same run as NL-f (about 4 calls). Leave department and payroll keys untouched by test writes."),
    "NL-f": dict(review=3, add_src=[R1 + " risk 5"],
        note="Confirmed: no guard for payTypes or payCodes exists in src/ (nothing handles them), and this is the only send-back still unproven. A phase one employee's pay set-up is entered in CentralReach after the create, so the next HubSpot change sends the lists back. Must be settled before the first phase one employee update.",
        rec="Option A: Zeke names one existing pay type and one pay code; rerun the check on a test employee (about 16 calls). Option B (interim guard, like the SSN guard) stops the record when the lists are filled. Better than B, if A shows 'left out = kept': leave the two lists out of the echo body instead of failing the record."),
    "O-75": dict(review=4, priority="should",
        note="Narrowed: two of the four questions are answered by live tests (subset PUT blanks omitted text keys; the full echo keeps them; for clients omitted lists are not cleared). Still open: the filled SSN's read form, and pay types and pay codes on the employee PUT. Not a blocker: the SSN guard is fail-safe and NL-f option B closes the pay-list risk.",
        rec="Send three questions to CentralReach support: (1) does GET on an employee or client return a filled SSN in full, masked or empty; (2) on the employee PUT, if PayTypes and PayCodes are sent exactly as read, are they kept, duplicated or replaced, and if left out are they kept; (3) is a PATCH for contact profile fields planned."),
    "O-20": dict(review=3,
        note="Blocks cutover only if Zeke says stop. Review recommendation: keep sending and add a guide note (an address without the apartment is incomplete, the BCBA side already sends one, it is live today)."),
    "GT-138702": dict(review=3,
        note="Blocks cutover only if Zeke says stop. Review recommendation: keep sending and add a guide note (the field exists only for this link, it is the Case twin of 138703 which the guide lists, and it is already live)."),
    "O-17": dict(review=3,
        note="Review recommendation: confirm the 'Proposed' guide line that the BCBA Care Coordinator is not sent until Danny or United Care create a CentralReach field; the 4 BLOCKED ledger lines become DEFERRED."),
    "O-61": dict(review=3,
        note="Review recommendation: build after phase one (today's queries work; the change touches every log line just before cutover; the call-count alarm works without it). Ledger GC-059 moves from BLOCKED to DEFERRED."),
    "A-5": dict(review=3, blocks=P2,
        note="Low risk (workday IDs are 7 digits; the HubSpot record ID fallback is 11 digits). The count belongs to the BUILD-PLAN 9.4 phase two check; accept for phase one."),
    "OI-2": dict(review=4,
        note="Partly stale: the owners-read scope (decision 39) and the BCBA personal-email sync property (decision 50) are no longer needed. Still needed: failures report and view per object, waiting view, 24-hour report (should).",
        rec="Build the failures and waiting views in the sandbox and copy them to production (Ruling A); drop the owners-scope and personal-email rows."),
    "O-67": dict(review=4,
        note="Narrowed: reading the linked clients' line 1 is a phase two question. For phase one new Cases send the text as built; it is staff-typed text, not a wrong record.",
        rec="Accept as built for phase one; set cleanup rules with the phase two read."),
    "O-68": dict(review=4,
        note="Narrowed: the read of linked pairs concerns existing clients (phase two). Display text in field 131151 only.",
        rec="Send the physician name as stored for phase one (no build change); decide with the phase two read."),
    "R-10": dict(review=4,
        note="Narrow: the Colorado-only form is decided; what is left is a person in Colorado and New Jersey but not New York. The form is set at create only.",
        rec="Keep the code's rule (CentralReach has no New Jersey form; Colorado is the distinguishing state) and state it in guide insert N-12."),
    "SG-1": dict(review=4,
        note="Sequencing: it is a code change, so it must land before the sandbox retest deploy, or the retest proves code that then changes. The harm itself is narrow."),
    "SG-2": dict(review=4, note="Tests only; bundle with SG-1."),
    "EXC-DEFERRED": dict(review=2,
        note="CLB-118 and LBL-084 rest on item 21, which also applies to new records: approving them accepts that a phase one record with an unconfirmed label POST gets the full re-send, not the label-only retry."),
    "EXC-DOCUMENTATION": dict(review=2, title="Approve the DOCUMENTATION exceptions (7 ledger lines)",
        note="Count corrected: re-check 2 moved BCBA-060 in, so the class is RD-002, RD-003, RD-004, BCBA-060, BT-145, LBL-009 and TRG-001 (7 lines, not 6)."),
    "EXC-PRODUCTION-ONLY": dict(review=2, title="Approve the PRODUCTION-ONLY exceptions (33 ledger lines)", add_src=[R2 + " risk 2"],
        note="Count corrected: TRG-084 moved out to BLOCKED, so 33 lines, not 34. Gap: several lines point to a 'master 4.10' cutover check that is not written there; N1-SSN, the trigger-list equality check and the creates-workflow check have no entry in 00-MASTER 4.10 / 6.3.",
        rec="Before approving, the testing chat writes all 33 checks into one cutover checklist (master 4.10 / 6.3); then Zeke approves the class."),
    "EXC-PHASE-TWO": dict(review=2, add_src=[R2 + " risk 5"],
        note="Caution: BT-036, TRG-104 and BCBA-045 describe a person already in CentralReach, who can also appear in phase one as a new HubSpot record (for example a rehire); see INFLIGHT."),
    "LG-UC": dict(review=2, title="Send one consolidated question list to United Care (9 lines)",
        note="Count corrected: 9 BLOCKED lines, not 10 (BCBA-060 left): BCBA-058, BCBA-059, BCBA-112, BCBA-194, BT-086, BT-143, CLB-050, TRG-019, TRG-065. The same message could carry BT-146 and the four O-17 lines. None changes what the integration writes for a new record, so phase one can proceed on the built behaviour."),
    "P-5": dict(review=2, title="Creates workflow not built in the sandbox: build it or name a cutover check",
        note="Corrected: re-check 2 reversed the earlier recommendation; TRG-084 is BLOCKED (not PRODUCTION-ONLY) because the master 4.10 stand-in check does not exist.",
        rec="Build the creates workflow in the sandbox (Entered = Yes AND created after the cutover date AND no CR ID) and let it tick the creates box for one S3c record; Zeke's ruling is that sandbox workflows are deployed to production, and this is the main phase one control keeping existing records out. TRG-084 then becomes COVERED. Alternative: a named cutover check."),
    "TRG-323": dict(review=2, title="H-Q6: should the daily sweep skip records in error? (blocks TRG-323)",
        note="Corrected: TRG-323 waits on H-Q6, not on O-HS-JOURNAL (that is TRG-322's cause, a research item with no behaviour).",
        rec="Zeke decides H-Q6; review recommendation: no, keep error records in the sweep for phase one so they heal after a CentralReach outage (item 20 already caps sweep retries); revisit before phase two."),
    "P-7": dict(review=2, zeke=False,
        note="Already decided: master question 13 was closed as recommended (00-MASTER:675). The hand-set fallback exists; BT-151 can become PRODUCTION-ONLY."),
    "PT-40": dict(review=2, zeke=False,
        note="Already decided: Zeke 'when our changes are implemented and we are ready to test again' and question 38 closed; only the Azure step go-ahead at S3c-0 remains."),
    "PT-50": dict(review=2,
        note="1 of 3 left: re-enrolling the R1 and R4 Cases is S1 item 1; the R1 BCBA owner matters only for the BLOCKED BCBA Care Coordinator. Still open: untick the checklist on the R4 BCBA test record (ticked 11/23), else the R4 refresh in S1 ends error CHECKLIST_STILL_TEMPORARY. It is not in the run sheet S0 or S1.",
        rec="Testing chat unticks the R4 BCBA checklist at S1 item 0, after the deploy; add one line to S1."),
    "P-9": dict(review=2, zeke=False, owner=["testing chat"],
        rec="The testing chat reads isActive with 5 GETs on the test records at S0 (live calls on test records are allowed) instead of a screen check by Zeke."),
    "O-70-SETUP": dict(review=2,
        note="Partly done: (e) is done (the script no longer sets care_coordinator_name as the source; it is a decoy). Still open: (a) sandbox referral_other as a property sync (P-3) and (c) the Team Member record for the owner (P-2); owner re-saves come at S1 item 1."),
    "AR-10-11": dict(review=2,
        note="Reason corrected by re-check 2: the test client is a test record, but option (a) works only if its External System ID is 7 digits, and it is 11 characters (cr-unmapped-fields-run-2026-11-24.txt:27). The live X07a-10 leg cannot run; TRG-070 and TRG-305 stay OFFLINE-ONLY, CASE-162 is covered by the exact-list test. Needs only Zeke's one word."),
    "LC3": dict(review=2, rec="No separate 6-call create: R3 Case create with blanks plus go/no-go --keys (RS stop rule 9) and U2-1 in S8 cover it."),
    "LC6": dict(review=2, rec="No separate 6-call test: rows R2-29, R2-5, R2-27, R2-17 and R3-18 send each new field live."),
    "LC7": dict(review=2, rec="No separate 4-call DELETE: the planned clears (S8 pre-clear, U2-2, R2-7, R2-27) cover it; if the first returns 400, 405 or 501, stop and tell the build chat."),
    "LC8": dict(review=2, rec="Drop the separate 8-call timing test; record the confirm time of every S3a and S3c label POST from the logs (no extra calls)."),
    "P-14": dict(review=2, add_src=[R1 + " D-2"],
        note="Also print the values of ALLOW_EMPLOYEE_CREATE and PUT_ONLY_MODE (both non-secret) at S0; the run sheet command at RS:97 prints names only, and employee creates are blocked unless both are set correctly (config.mjs:298-306)."),
}

NEW = [
    dict(id="INFLIGHT", title="Cases and new hires in progress at cutover are never created", group="HubSpot production set-up",
         blocks=P1, priority="blocker", zeke=True, owner=["Zeke", "United Care (Danny, Sara)"],
         req="Duplicate safety BR3, BR4; the creates workflow ticks only records created after the cutover date (package lines 815, 822; assumption 47).",
         state="Not on the tracker. A Case is created at intake, often weeks before Entered in CentralReach = Yes, and a new hire is created in HubSpot before onboarding ends. Every record already in progress at cutover is therefore never created by the integration, so for the first weeks phase one may create few records and the rest are still made by hand in CentralReach. If someone later ticks the creates box on one of those, it is a duplicate. The same applies to a person already in CentralReach who appears as a new HubSpot record (a rehire or returning client); CentralReach's 409 behaviour is unknown (OI-5 c).",
         rec="Zeke confirms staff keep creating in-progress records by hand in CentralReach (package line 820), and Danny sends one staff message with R-1 and R-2: never tick the creates box by hand on a record created before cutover, and search CentralReach before ticking Entered on a person who may already exist. Accept the risk explicitly if no rule is wanted.",
         why="Phase one is safe from duplicates only if staff stop and start hand-creating in the right places.",
         src=[R4 + " section 6 risks 1, 2", R2 + " section 6 risk 5", "SANDBOX-TESTING-HANDOFF.md state section, new launch risks (1)"]),
    dict(id="PLAN-SEC15", title="BUILD-PLAN section 15 still lists answered items as open", group="Housekeeping",
         blocks=AFT, priority="nice", zeke=False, owner=["builder chat"],
         req="Docs are checked by npm test and check:requirements; latest requirement wins.",
         state="BUILD-PLAN lines 1038, 1040, 1041, 1053 and 1176 still list A-10, O-14, O-18, O-19 and O-43 as open, although each is answered (closed in this tracker).",
         rec="One doc pass by the builder chat marks the five items closed with their evidence.",
         why="A stale plan misleads the next reader and the tracker inherits it.",
         src=[R3 + " section 6 risk 3"]),
]


# ---------------------------------------------------------------- Zeke's answers, tracker walk batch 1 (2026-11-25)
QZ = "QUESTIONS-FOR-ZEKE-2026-11-25.md"
Z_CLOSE = {
    "O-21": ("\"1 yes\" (question 1, orchestrator's reading: no separate Contact workflow; Guardian fields stay Case sync properties). The Case-path Guardian test GS-1 still proves the inferred point."),
    "NL-g": ("\"2 yes\" (question 2, orchestrator's reading: the test latitude/longitude stay on test client 5384589)."),
    "X-7": ("\"For the rest of the batch 1 questions, yes to all.\" (question 7, orchestrator's reading: the ~10 s stale-echo window is accepted)."),
}
Z_PATCH = {
    "O-20": dict(zeke=False, owner=["Zeke", "builder chat"],
        note="Decided keep: Zeke 2026-11-25, \"For the rest of the batch 1 questions, yes to all.\" (question 3; he also named the client metadata spreadsheet as the reference). Orchestrator's reading: keep home_apt as address line 2. Left open only for the guide note; not drafted in GUIDE-INSERT-DRAFT-PRODUCTION-GATING-2026-11-23.md.",
        rec="Keep sending. Draft one guide note: BT/RBT mailing address = street + home apt # + city + state + postal code (the spreadsheet's Mailing Address row reads that way). Close when the insert is written under a guide batch."),
    "GT-138702": dict(zeke=False, owner=["Zeke", "builder chat"],
        note="Decided keep: Zeke 2026-11-25, \"For the rest of the batch 1 questions, yes to all.\" (question 4). Orchestrator's reading: keep sending the Case link to 138702. Left open only for the guide note; not drafted in the guide insert file.",
        rec="Keep sending. Draft one guide note listing field 138702 beside 138703. Close when the insert is written under a guide batch."),
    "O-69": dict(zeke=False,
        note="Decided: Zeke 2026-11-25, \"For the rest of the batch 1 questions, yes to all.\" (question 8). Orchestrator's reading: send 'Not sure', 'unknown' and 'NKA' as typed. Stays in Phase two; no build change."),
    "R-10": dict(blocks=DEP, owner=["Zeke", "builder chat"],
        note="NEW RULE 2026-11-25 (changes the build). Zeke: \"5. If there cannot be a matched contact form for the state and employee type, use the admin form as a fallback default.\" Orchestrator's reading: \"Admin\" becomes the fallback wherever no form matches the state and employee type. Today src/lib/centralReachClient.mjs:30-59 gives a BT/RBT 'RBT CO' (Colorado and not New York) or 'Behavior Technician NY' otherwise (so New Jersey-only and no-state BT/RBTs get the NY form), a BCBA 'Admin', and an unknown employee type no form. Exact cases (New Jersey only, Colorado + New Jersey, no work state, BT versus RBT in Colorado) are being confirmed with Zeke: OPEN until he confirms. No code changed.",
        rec="After Zeke confirms the cases, the fresh builder chat changes getEmployeeContactForm, its tests and guide insert N-12 in the same commit as item 20, SG-1 and SG-2, before the sandbox deploy.",
        zeke=True),
}


def apply_zeke_answers(items, closed):
    byid = {i["id"]: i for i in items}
    for iid in list(Z_CLOSE) + list(Z_PATCH):
        assert iid in byid, iid
    for iid, ev in Z_CLOSE.items():
        it = byid[iid]
        closed.append({"id": iid, "title": f"{it['title']}. Closed (Zeke 2026-11-25): {ev}",
                       "sources": [f"{QZ} Batch 1, answer"]})
    items[:] = [i for i in items if i["id"] not in Z_CLOSE]
    for iid, p in Z_PATCH.items():
        it = byid[iid]
        it["state"] = f"{it['state']} Answer 2026-11-25 ({QZ}): {p['note']}"
        if "rec" in p:
            it["recommendation"] = p["rec"]
        for k, f in (("blocks", "blocks"), ("zeke", "needs_zeke_decision"), ("owner", "owner")):
            if k in p:
                it[f] = p[k]
        it["sources"] = it["sources"] + [f"{QZ} Batch 1, answer"]


# ---------------------------------------------------------------- Zeke's answers, tracker walk batch 2 (2026-11-25)
Z2_CLOSE = {
    "TRG-323": "\"13 No\" (question 13, H-Q6, orchestrator's reading: the daily sweep does NOT skip records in error; error records stay in the sweep). Settled; the ledger line TRG-323 is now a plain test line.",
    "WD-RANGE": "\"14 Yes\" (question 14, orchestrator's reading: at clean-up, rewrite the test employees' External System IDs in CentralReach to a non-7-digit value). Run sheet S13 carries the step.",
    "AR-10-11": "\"17 Yes, none\" typed as question 17; orchestrator's reading: question 16 (no extra live legs for X07a-10 and CASE-162; offline tests cover both). Question 17 had not been asked yet; the reading is being confirmed with him.",
}
Z2_PATCH = {
    "R-10": dict(blocks=AFT, priority="nice", zeke=False, owner=["Zeke"],
        note="UPDATE 2026-11-25 (batch 1 answer 5 amended). Zeke: \"Question 5  Just leave the code for the form in its current state for now.\" The code at src/lib/centralReachClient.mjs:30-59 stays as built. His earlier sentence, \"If there cannot be a matched contact form for the state and employee type, use the admin form as a fallback default.\", is a stated rule NOT applied for now. No builder work, no longer blocks the deploy, no longer needs Zeke. Guide insert N-12 stays as drafted.",
        rec="No change now. Revisit after cutover with both quotes: decide whether to build the admin-form fallback."),
    "O-67": dict(blocks=P2, zeke=False,
        note="Zeke 2026-11-25: \"Batch 2: phase one rules, accept as built.\" and \"For the remainder, yes.\" (question 9). Accepted as built for phase one; cleanup rules decided at phase two.",
        rec="No build change. Decide cleanup rules with the phase two read."),
    "O-68": dict(blocks=P2, zeke=False,
        note="Zeke 2026-11-25: \"Batch 2: phase one rules, accept as built.\" and \"For the remainder, yes.\" (question 10). Physician name sent as stored; decide at phase two.",
        rec="No build change. Decide with the phase two read."),
    "O-17": dict(zeke=False, owner=["builder chat"],
        note="Zeke 2026-11-25: \"11 I created a care coordinator field in the metadata. Please fetch the field ID so you can map to it.\" Orchestrator's reading: he created a Care Coordinator field in CentralReach metadata; another worker is fetching its field ID. Becomes builder work (map BCBA Care Coordinator to the new field) once the ID and the HubSpot source are confirmed. FIELD ID PENDING. The 'leave unsent' recommendation is withdrawn.",
        rec="Needs builder: when the field ID is confirmed, map the BCBA Care Coordinator coordinator fields to it (as the Case does, decision 64), with tests and a guide note."),
    "R-6": dict(blocks=P1, priority="blocker", zeke=False, owner=["builder chat"],
        note="NOT ACCEPTED. Zeke 2026-11-25: \"12 no, please resolve this so our labels are added correctly.\" He wants the case fixed where a label staff add within about 150 s of an integration label write may be undone. Raised to blocker for phase one cutover; an analysis worker is producing fix options.",
        rec="Builder implements the chosen fix once the analysis worker's options are reviewed."),
    "S13": dict(note="Zeke 2026-11-25: \"14 Yes\" (question 14): the External System ID rewrite to a non-7-digit value is approved at clean-up."),
    "P-1b": dict(rec="H-Q6 is answered: Zeke \"13 No\" (the daily sweep does not skip records in error). A fresh builder chat builds item 20 with offline test b2, SG-1, SG-2, the README fix and the comment fix at mappedState.mjs:3-6 in one commit, and names the changed files for SU-1."),
}


def apply_zeke_answers_2(items, closed):
    byid = {i["id"]: i for i in items}
    for iid in list(Z2_CLOSE) + list(Z2_PATCH):
        assert iid in byid, iid
    for iid, ev in Z2_CLOSE.items():
        it = byid[iid]
        closed.append({"id": iid, "title": f"{it['title']}. Closed (Zeke 2026-11-25): {ev}",
                       "sources": [f"{QZ} Batch 2, answer"]})
    items[:] = [i for i in items if i["id"] not in Z2_CLOSE]
    for iid, p in Z2_PATCH.items():
        it = byid[iid]
        if "note" in p:
            it["state"] = f"{it['state']} Answer 2026-11-25 ({QZ} Batch 2): {p['note']}"
        if "rec" in p:
            it["recommendation"] = p["rec"]
        for k, f in (("blocks", "blocks"), ("priority", "priority"), ("zeke", "needs_zeke_decision"), ("owner", "owner")):
            if k in p:
                it[f] = p[k]
        it["sources"] = it["sources"] + [f"{QZ} Batch 2, answer"]

# ---------------------------------------------------------------- Zeke's answers, tracker walk batch 3 (2026-11-25, third message)
DEFER = ("Zeke 2026-11-25 (third message): \"Anything that needs to be moved over into production will be deployed from the HubSpot sandbox. "
         "Pause here. We don't need to build or test anything in the HubSpot production until the full end-to-end test in the sandbox is completed.\" "
         "Orchestrator's reading: NOT answered; deferred by Zeke until the sandbox end-to-end test is complete; not to be asked again before then.")
Z3_PATCH = {
    "PT-42": dict(note=DEFER + " (question 17)."),
    "PW-FILTER": dict(note=DEFER + " (question 18)."),
    "PD1": dict(note=DEFER + " (question 19)."),
    "P-5": dict(note="Question 20 not answered in Zeke's third message; still open."),
    "PT-43": dict(note="Zeke 2026-11-25: \"21. Zeke's Optidge address for now\" (question 21). Orchestrator's reading: the dead-letter and poller-failure alert emails go to Zeke's Optidge address, for now. Production receivers are still to be set at cutover.",
        rec="Use Zeke's Optidge address as the receiver for the sandbox test; set the production receivers (Danny, a shared United Care inbox) at cutover. Log alert on 'Intake poller failed'; daily call-count alarm (item 19)."),
    "P-11": dict(note="Question 22 (label removal on test record 5385357) not answered; still open. The email-receiver half is settled for the sandbox test: Zeke's Optidge address, for now (see PT-43)."),
    "P-8": dict(note="Zeke 2026-11-25 (question 23): the workflow 'BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO)' is turned on in the sandbox to test. Insurance labels come from the per-state fields ny_insurance_labels (MCD FFS-NY, Aetna-NY, Cigna-NY, Carelon-NY), nj_insurance_labels and co_insurance_labels, kept in step with the payor statuses by that live workflow; credentialed_insurances__ny (1 BCBA filled) is not used. He says NY is built, which answers the three TBD rows and the 'not built for NY' note. PENDING: another worker is checking whether the code already reads all three fields and what this does to B38 and LBL-082; B38 is not closed.",
        rec="Wait for the verification worker, then update LBL-082 and B38; if the code reads only some of the three fields, builder work follows.", owner=["Zeke", "builder chat"], zeke=False),
    "P-10": dict(note="Zeke 2026-11-25 (question 24): the sandbox workflow 'ZZ TEST COPY (delete later) - BT/RBT - Start Date 1 Compliance (CR Review, EVV, E-Verify) - [Custom Code]' is turned on. Half answered: the start-date property name is still not stated; that half stays open."),
    "O-17": dict(note="Zeke 2026-11-25 (third message, question 11): the CentralReach Employee metadata field 'Care Coordinator' is 140495 (found by the read-only script find-cr-new-metadata-fields.mjs; the saved catalog had only 138851 on the Client). HubSpot source on the BCBA: care_coordinator_first_name, care_coordinator_last_name, care_coordinator_email. Field ID now KNOWN. PENDING (another worker is verifying): the exact value format, and whether the email is sent anywhere. Unblocks the 4 BLOCKED 'Care Coordinator target' ledger lines once built.",
        rec="Builder maps the BCBA Care Coordinator (first name, last name, email) to Employee field 140495, with tests and a guide note, once the value format and the email question are settled."),
    "R-6": dict(note="Analysis: r6-label-read-lag-options-2026-11-25.md. The fix depends on a live test of about 20 calls on a test record with hand-added labels; awaiting Zeke's go-ahead to prepare it.",
        add_src=["r6-label-read-lag-options-2026-11-25.md"]),
}


def apply_zeke_answers_3(items, closed):
    byid = {i["id"]: i for i in items}
    for iid in Z3_PATCH:
        assert iid in byid, iid
    for iid, p in Z3_PATCH.items():
        it = byid[iid]
        it["state"] = f"{it['state']} Answer 2026-11-25 ({QZ} Batch 3): {p['note']}"
        if "rec" in p:
            it["recommendation"] = p["rec"]
        for k, f in (("zeke", "needs_zeke_decision"), ("owner", "owner")):
            if k in p:
                it[f] = p[k]
        it["sources"] = it["sources"] + [f"{QZ} Batch 3, answer"] + p.get("add_src", [])


# ---------------------------------------------------------------- Zeke's two further messages (2026-11-25), batch 3 follow-up
Z4_PATCH = {
    "O-17": dict(note="Zeke 2026-11-25 (Message B): \"#11 Insert the care coordinator's first name, last name, and email into the metadata field. Separate each with a line. First Name / Last Name / email\". Orchestrator's reading: the BCBA Care Coordinator value written to CentralReach Employee field 140495 is three lines, first name, last name, email, each on its own line, from care_coordinator_first_name, care_coordinator_last_name, care_coordinator_email. This settles the format and that the email is sent, for the BCBA. STILL UNSETTLED (being put to Zeke): whether the Case field 138851 changes to the same three lines or stays as built; how a blank part is handled. Builder work; guide note owed.",
        rec="Builder writes first name, last name and email on three lines to Employee field 140495, with tests and a guide note; the Case field 138851 and blank-part handling wait for Zeke's answer."),
    "P-5": dict(note="Zeke 2026-11-25 (Message B): \"Question 20 yes create this in the sandbox with a script please\". Orchestrator's reading: yes, the creates workflow is built in the sandbox by a script that Zeke runs (being written, created OFF). No decision is needed from Zeke any more; the item stays open until the workflow exists and its one test passes (TRG-084).",
        rec="Builder writes the script that creates the creates workflow in the sandbox, OFF; Zeke runs it; then the one test (TRG-084).", zeke=False, owner=["builder chat", "Zeke"]),
    "R-6": dict(note="Zeke 2026-11-25 (Messages A and B): \"Why do I need to do this by hand? Do you not have the ability to add and remove the labels and test this with a background worker?\" and \"A worker here can't call CentralReach at al - please give me the scripts to ru and I'll paste the output. So the test splits into two parts: - let's proced with this\". Orchestrator's reading: he approved the two-part label timing test (a scripted part plus one hand click on the CentralReach screen); he runs the script and pastes the output. The script is being written. Standing rule restated: CentralReach scripts are given to him to run and he pastes the output.",
        rec="Builder writes the timing-test script (scripted part plus one hand click); Zeke runs it and pastes the output; the fix is chosen from the result.", zeke=False, owner=["builder chat", "Zeke"]),
    "P-11": dict(note="Zeke 2026-11-25 (Messages A and B): the label timing test for R-6 is approved as two parts (scripted part plus one hand click). Question 22 itself (label removal on test record 5385357 on the screen) is still not answered; still open."),
}


def apply_zeke_answers_4(items, closed):
    byid = {i["id"]: i for i in items}
    for iid in Z4_PATCH:
        assert iid in byid, iid
    for iid, p in Z4_PATCH.items():
        it = byid[iid]
        it["state"] = f"{it['state']} Answer 2026-11-25 ({QZ} Batch 3 follow-up): {p['note']}"
        if "rec" in p:
            it["recommendation"] = p["rec"]
        for k, f in (("zeke", "needs_zeke_decision"), ("owner", "owner")):
            if k in p:
                it[f] = p[k]
        it["sources"] = it["sources"] + [f"{QZ} Batch 3 follow-up, answer"]


# ---------------------------------------------------------------- "Eighth set" sections, later decisions (2026-11-25, evening pass)
BP = "BUILD-PACKAGE-DRAFT-2026-11-23.md Eighth set"
Z5_CLOSE = {
    "P-8": (f"{BP} (question 23, BCBA label group)", "The payor-status workflow is ON in the sandbox (Zeke, question 23); the per-state label fields are named; LBL-082 is runnable (batch3-verification-2026-11-25.md). The remaining label work is B38 / BL6."),
    "GUIDE-B1": ("GUIDE-UPDATE-WRITE-LOG-2026-11-25.md", "Written 2026-11-25T16:41:41Z with the rest of the update (Batch 1: 46 inserts, all written); insert-only, verified."),
    "GUIDE-B2": ("GUIDE-UPDATE-WRITE-LOG-2026-11-25.md", "Written 2026-11-25T16:41:41Z (Batch 2: 34 inserts, all written); insert-only, verified."),
    "GUIDE-B3": ("GUIDE-UPDATE-WRITE-LOG-2026-11-25.md", "Written 2026-11-25T16:41:41Z (Batch 3: 48 of 51 inserts; 3 dropped as wrong after 11/25, replaced by B4-CRED); insert-only, verified."),
    "O-20": ("GUIDE-UPDATE-PREVIEW-2026-11-25.md (B4-HOMEAPT)", "Decided keep on 2026-11-25; the guide note B4-HOMEAPT was written to the Google Doc at 2026-11-25T16:41:41Z."),
    "GT-138702": ("GUIDE-UPDATE-PREVIEW-2026-11-25.md (B4-LINK)", "Decided keep on 2026-11-25; the guide note B4-LINK was written to the Google Doc at 2026-11-25T16:41:41Z."),
}
Z5_PATCH = {
    "O-17": dict(group="Code fixes", blocks=P1, priority="should", zeke=False, owner=["builder chat"],
        note="SETTLED 2026-11-25 (Eighth set, batch 3 follow-up, question 11 follow-up, questions A and B). Value format: three lines, first name, last name, email, each on its own line; a blank part is skipped (no empty line); all three blank follows the existing blank rule. Applies to BOTH fields: Employee field 140495 (BCBA) and Case field 138851 (changes from a name only to the same three lines). Both written only when coordinator_export_status = ready. Builder work before the sandbox deploy, with tests; expected values for 138851 change in the test matrix and run sheet. Guide notes written 2026-11-25 (B4-CC, X-43+16 in the Google Doc). Production gap (cutover item, deferred with the production set-up): the four BCBA Care Coordinator properties are missing in production (HTTP 404), so a production deploy would stop every BCBA run until they exist.",
        rec="Builder writes first name, last name and email on three lines (blank part skipped) to Employee field 140495 and Case field 138851, both gated on coordinator_export_status = ready, with tests and updated expected values. Before the production cutover, create the four BCBA properties in production (from the sandbox, after the end-to-end test).",
        add_src=["batch3-verification-2026-11-25.md", "cr-care-coordinator-field-2026-11-25.md", "GUIDE-UPDATE-WRITE-LOG-2026-11-25.md"]),
    "R-6": dict(zeke=True, owner=["builder chat", "Zeke"],
        note="FIX CHOSEN 2026-11-25 (Eighth set, label read-lag fix chosen): Zeke \"Do a fresh read of the labels, then, please.\" Option 1 of r6-label-read-lag-options-2026-11-25.md: the integration reads the contact's labels fresh immediately before every label write. Builder work. Live test, part 1 ran 2026-11-25 (test-cr-label-read-lag.mjs, 10 CentralReach calls): a plain read showed an API-written label after 3.2 s; the lag was not reproduced; the test record was restored. Part 2 (one label added by hand on the CentralReach screen) is STILL TO RUN; the fix is not proven until it does. If part 2 fails, the item returns to Zeke with Option 2 or 3.",
        rec="Builder adds the fresh label read before every label write, with tests. Zeke runs part 2 of the label test and pastes the output; the fix is proven only then.",
        add_src=["r6-label-test-run-note-2026-11-25.md", "r6-label-test-script-review-2026-11-25.md"]),
    "B38": dict(title="BL6: map insurance options to New Employee On-boarding labels", group="Code fixes", blocks=P1, priority="should", zeke=True, owner=["builder chat", "Zeke"],
        note="SETTLED 2026-11-25 (Eighth set, questions A, B; BCBA label group settled). Zeke: \"B. Confirmed\", \"map to the Aetna and Cigna labels\", and the label group is \"New Employee On-boarding\" (no funding-source labels). Mapping: Aetna-NY, Aetna-CO and New Jersey Aetna to Aetna 1107649; Cigna-NY, Cigna-CO and New Jersey Cigna to Cigna 1107650; Carelon-NY and Carelon-CO to Carelon 1132654; MCD FFS-NY to NY Medicaid 1107647 (built); MCD-CO to CO Medicaid 1107651; MCD-NJ and Horizon-NJ to no label. Sources: ny_insurance_labels, nj_insurance_labels, co_insurance_labels. Builder work before the sandbox deploy; guide note written 2026-11-25 (B4-CRED). The New Jersey Aetna and Cigna options exist in production only, so they can be proven offline only unless Zeke adds them to the sandbox. P-8 closes (workflow on in the sandbox; LBL-082 runnable).",
        rec="Builder implements the mapping (BL6) with tests. Zeke decides whether to add the New Jersey Aetna and Cigna options to the sandbox so they can be tested live.",
        add_src=["label-group-and-1pm-verification-2026-11-25.md", "batch3-verification-2026-11-25.md"]),
    "P-10": dict(zeke=True, owner=["Zeke"],
        note="UPDATED 2026-11-25 (BCBA label group settled and the 1 PM switch). Zeke: the 1 PM switch to Staffed 97153 stays as is; it runs at 1 PM Eastern for every case and the integration does not rebuild that schedule. The integration only consumes the staffing_status change, so the four blocked lines (CLB-039, TRG-161, TRG-202, TRG-274) become runnable by setting staffing_status to Staffed 97153 by hand on the CO and NJ test Cases (poller leg, then webhook leg) and checking the client label Staffed 97153. AWAITING Zeke's confirmation of the hand-set step. The Eastern-time half of TRG-274 is HubSpot's and becomes a listed exception. The ledger was not edited.",
        rec="Zeke confirms the hand-set staffing_status step. Then the run sheet and ledger carry it (BLOCKED to runnable) and TRG-274's Eastern-time half is listed as an exception.",
        add_src=["label-group-and-1pm-verification-2026-11-25.md"]),
    "P-5": dict(zeke=True, owner=["builder chat", "Zeke"],
        note="UPDATED 2026-11-25. Script create-creates-workflow.mjs is written and independently reviewed safe (creates-workflow-script-review-2026-11-25.md). Zeke ran the preflight (28 HubSpot calls); it stopped on an action-shape difference, now fixed in the script. WAITING on: a clean preflight re-run, Zeke's confirmation of the cutover-day boundary (his words \"Day of sandbox deploy. Keep cutover day itself as counting.\", read as: records created on the cutover day are enrolled; the script today enrols only records created after that day, so it changes if confirmed) and the sandbox deploy date. Only then --write (creates the workflows OFF); then TRG-084.",
        rec="Zeke re-runs --preflight and pastes the output, confirms the cutover-day reading and the deploy date; then --write; then the one test (TRG-084).",
        add_src=["creates-workflow-script-note-2026-11-25.md", "creates-workflow-script-review-2026-11-25.md"]),
    "P-5b": dict(note="UPDATED 2026-11-25: the three promote workflows are ON and event-based in the sandbox by Zeke's choice (\"Yes, on purpose\"; preflight read: enabled, event-based enrolment, re-enrolment off). The OFF / ON steps of this item assume list enrolment and need re-checking (see PROMOTE-ON)."),
    "PW-LISTS": dict(note="UPDATED 2026-11-25: the sandbox promote workflows are event-based, not list-based (preflight read). The list-filter check here applies to the production design; see PROMOTE-ON."),
    "RECHECK-2": dict(title="Third coverage check done: 0 gaps, 41 BLOCKED; conditions not yet approved", zeke=True,
        note="UPDATED 2026-11-25. The third check exists (sandbox-coverage-recheck-3-2026-11-24.md) and its corrections were applied to the ledger on 2026-11-25 (apply-recheck-3-log-2026-11-25.md): 0 true gaps; 1,282 lines: COVERED 887, OFFLINE-ONLY 155, RETIRED 107, BLOCKED 41 (includes TRG-321 and TRG-330), PRODUCTION-ONLY 33, DEFERRED 32, PHASE-TWO 20, DOCUMENTATION 7. The gate is met with conditions that Zeke has NOT yet approved (the named exceptions, the BLOCKED list, and 45 cells that still cite 2026-11-23 runs on unchanged code). The earlier wording that the third check did not exist is out of date.",
        rec="Send Zeke the named exceptions list, the 41 BLOCKED lines with their causes and the 45 old-run cells for approval; do not run the retest before he approves.",
        add_src=["apply-recheck-3-log-2026-11-25.md", "sandbox-coverage-recheck-3-2026-11-24.md"]),
    "RUN-RETEST": dict(note="UPDATED 2026-11-25: the third coverage check exists and its corrections are applied (0 gaps, 41 BLOCKED); Zeke has not yet approved the conditions, so the retest still waits. The run sheet's figures predate the builds still owed (O-17, B38 / BL6, R-6 fresh label read, SG-1, SG-2, item 20) and the promote workflows being on.",
        add_src=["apply-recheck-3-log-2026-11-25.md"]),
}
Z5_NEW = [
    dict(id="PROMOTE-ON", title="Re-check test-plan rows that assume promote workflows are off", group="Test plan and coverage",
         blocks=RET, priority="should", zeke=False, owner=["testing chat"],
         req="Coverage gate: gate rows and BR4-P were written for workflows that are OFF with list enrolment.",
         state="Zeke confirmed on 2026-11-25 (\"Yes, on purpose\") that the three sandbox promote workflows are ON and event-based. The hand-off recorded them as built OFF with list enrolment. Not yet known: the event each one fires on (the preflight summary does not show it). Rows to check: the gate rows that need a record linked, creates ticked and updates blank (a promote workflow now acts while the step runs), and the timing row BR4-P.",
         rec="A worker reads each workflow's trigger event (browser or Zeke's paste), then checks every test-plan row, run-sheet step and ledger line that assumes the workflows are off, and lists the changes for Zeke. Update P-5b.",
         why="A test written for a switched-off workflow can pass or fail for the wrong reason when the workflow is on.",
         src=[f"{BP}, promote workflows state", "creates-workflow-script-note-2026-11-25.md"]),
    dict(id="GUIDE-INDEX-LINKS", title="Link the 8 new Agent Context Index codes in the guide", group="Google Doc (guide)",
         blocks=AFT, priority="nice", zeke=True, owner=["Zeke", "testing chat"],
         req="Guide consistency: existing index codes are links to their headings.",
         state="The guide update written 2026-11-25T16:41:41Z added 8 index lines whose codes ([GBR], [GER] to [GER-CONTACT], [SCURRENT]) are plain text; the existing codes are blue underlined links to the heading in the main tab. No link was added because the update was insert-only.",
         rec="With Zeke's go-ahead, one style-only pass adds the 8 links through the Docs connector. Optional.",
         why="Without links the new index lines are harder to follow.",
         src=["GUIDE-UPDATE-WRITE-LOG-2026-11-25.md, follow-ups"]),
]


def apply_zeke_answers_5(items, closed):
    byid = {i["id"]: i for i in items}
    for iid in list(Z5_CLOSE) + list(Z5_PATCH):
        assert iid in byid, iid
    for iid, (src, ev) in Z5_CLOSE.items():
        it = byid[iid]
        closed.append({"id": iid, "title": f"{it['title']}. Closed (2026-11-25): {ev}", "sources": [src]})
    items[:] = [i for i in items if i["id"] not in Z5_CLOSE]
    for iid, p in Z5_PATCH.items():
        it = byid[iid]
        it["state"] = f"{it['state']} {p['note']}"
        if "rec" in p:
            it["recommendation"] = p["rec"]
        for k, f in (("title", "title"), ("group", "group"), ("blocks", "blocks"), ("priority", "priority"), ("zeke", "needs_zeke_decision"), ("owner", "owner")):
            if k in p:
                it[f] = p[k]
        it["sources"] = it["sources"] + [f"{BP} sections, 2026-11-25"] + p.get("add_src", [])
    for n in Z5_NEW:
        assert len(n["title"].split()) <= 12, n["id"]
        items.append({"id": n["id"], "title": n["title"], "group": n["group"], "requirement_failed": n["req"],
                      "state": n["state"], "recommendation": n["rec"], "why": n["why"], "owner": n["owner"],
                      "blocks": n["blocks"], "needs_zeke_decision": n["zeke"], "priority": n["priority"],
                      "sources": n["src"]})


Z6_PATCH = {
    "R-6": dict(note='UPDATED 2026-11-25 (later): Part 1 done, no lag on an API write (plain read showed the change at +3.2 s; test record restored). Part 2 (hand-add on the CentralReach screen) not run: started, no Enter pressed within the 5-minute wait, so the script restored the original labels and stopped; verdict INCONCLUSIVE, no label changed by hand, final list confirmed equal to the resting four. Zeke then said "Pause on the label testing please"; label testing is paused on his word. The screen-edit case is still untested. Fix chosen stands: a fresh label read immediately before every label write (builder item).',
        rec="Builder adds the fresh label read before every label write, with tests. Label testing is paused on Zeke's word; Part 2 runs only when he resumes it.",
        add_src=["r6-label-test-run-note-2026-11-25.md, result of Part 2"]),
}


def apply_zeke_answers_6(items, closed):
    byid = {i["id"]: i for i in items}
    for iid, p in Z6_PATCH.items():
        it = byid[iid]
        it["state"] = f"{it['state']} {p['note']}"
        it["recommendation"] = p["rec"]
        it["sources"] = it["sources"] + [f"{BP} sections, 2026-11-25"] + p.get("add_src", [])


B4 = "batch4-verification-2026-11-25.md"

Z7_CLOSE = {
    "OI-4": (B4 + " question 32", "The build calls only HubSpot /crm/v3 and /crm/v4; HubSpot's legacy versioned URLs stay supported; the guide's date is September 2027 (not March 2027). Nothing owed for phase one; the after-deploy check is BP O-25."),
    "R-41": (B4 + " question 33", "Existing records are phase two in the guide (11/23, 11/24 notes); the typed-supplier rule is Zeke's own 11/24 rule, so a stale name is the accepted result. The sample read of 10 stays a phase two task."),
    "R-4": (B4 + " question 33", "Overwrite on pre-go-live records: existing records are phase two in the guide."),
    "R-17": (B4 + " question 33", "Unresolved Client IDs: a phase one Case gets its ID from the integration's own create; existing records are phase two."),
    "R-27": (B4 + " question 33", "Two records with one CentralReach ID: existing records are phase two; also accepted as BP decision 19."),
    "OI-1.11": (B4 + " question 33", "Checklist ticks on existing employees: the guide marks it 'to be decided for production' and the record gate keeps them out; phase two."),
    "PT-56": (B4 + " question 34", "Covered by later passes: the guide-to-code trace accounts for all 192 requirement rows (DIFF-U 0) and the coverage ledger classified 354 lines; PT-55 is pinned by a smoke test."),
    "GD-LEFT": (B4 + " question 35", "No inserts: the guide's own rule ('apply the latest explicit decision for that item and cite its date and section') covers the left-over history lines; X-36a stays a sandbox test row."),
}

Z7_PATCH = {
    "PROMOTE-ON": dict(note="UPDATED 2026-11-25 (afternoon). Zeke asked what event the three promote workflows trigger on and whether our scripts built them. Answer: built on the HubSpot screen by the previous build chat's agent on 2026-11-24, not by a repo script (the prompt file's 'Built' section says OFF with list enrolment; the 2026-11-25 preflight showed ON and EVENT_BASED; Zeke: on purpose). The exact event is still unread; the next preflight run of create-creates-workflow.mjs prints it.",
        rec="Zeke runs the second preflight and pastes it; the worker reads each event from the output, then checks the rows that assume the workflows are off.",
        add_src=["BUILD-PACKAGE-DRAFT-2026-11-23.md Eighth set, afternoon answers and batch 4 verification"]),
    "P-10": dict(note="UPDATED 2026-11-25 (afternoon). Zeke: \"Tell me exactly what I need to do to test 1 pm sit. Give me the links that I need to hand-set the staffing status on.\" Orchestrator's reading (not an explicit yes): the hand-set step is accepted. Run sheet S4: set staffing_status from '97151 Services' to 'Staffed 97153' on the CO and NJ test Cases; expect label 1156746 on and 1156743 off. Matrix X07b-3b and R2-24 are replaced by this step (not BLOCKED); the Eastern-time schedule half of TRG-274 is an exception. The BT 1 start-date property name is no longer needed unless the 1 PM workflow itself is to be tested.",
        rec="Testing chat gives Zeke the links and the exact step at S4. The ledger edit (BLOCKED to runnable) is owed by the ledger worker; the ledger was not edited here.",
        add_src=["sandbox-rounds/retest-run-sheet-2026-11-24.md S4 and P-10", "sandbox-test-matrix.md X07b-3b"],
        priority="nice", zeke=False, owner=["testing chat"]),
    "P-11": dict(note="UPDATED 2026-11-25 (afternoon). Question 22: Zeke asked 'What labels do I remove on the test record for question 22?' Answer given: all labels on test employee 5385357, noted or screenshotted first, restored by hand as soon as 'Retries used up' shows and before the next poll. Orchestrator's reading (not an explicit yes): the record-isolated method is accepted. Still open: whether the CentralReach screen allows removing those labels (found out at the step).",
        rec="Run S8-3 with the record-isolated method at the step; Zeke notes the labels first and restores them before the next poll.",
        add_src=["QUESTIONS-FOR-ZEKE-2026-11-25.md Batch 3, answer notes added 2026-11-25 (afternoon)"],
        zeke=False),
    "O-17": dict(note="UPDATED 2026-11-25 (afternoon). Spec ready (batch3-verification-2026-11-25.md section A4). Open points are tracked as CC-1, CC-2 and CC-3.",
        add_src=["batch3-verification-2026-11-25.md A4"]),
    "P-5": dict(note="UPDATED 2026-11-25 (afternoon). Zeke: \"Yes to cutover day.\" Read as: records created ON the cutover day are enrolled. create-creates-workflow.mjs was changed to match (--cutover-date is the first enrolled day; the filter is 'after the end of the day before', America/New_York; dry run checked). The preflight now also prints each promote workflow's event type. WAITING on Zeke: the second preflight, pasted, then --write (creates the workflows OFF); then TRG-084.",
        rec="Zeke re-runs --preflight and pastes the output; then --write; then the one test (TRG-084).",
        add_src=["creates-workflow-script-note-2026-11-25.md", "BUILD-PACKAGE-DRAFT-2026-11-23.md Eighth set, afternoon answers and batch 4 verification"]),
}

Z7_NEW = [
    dict(id="CC-1", title="Check CentralReach keeps line breaks in Care Coordinator fields", group="Live CentralReach tests",
         blocks=RET, priority="should", zeke=False, owner=["testing chat"],
         req="Care Coordinator C10, B11: three lines per field (O-17).",
         state="Not knowable from the repo: whether CentralReach keeps an LF in an input field (138851, 140495) and shows three lines. The only multi-line value sent today is a textarea.",
         rec="Settle at the retest: GET the field after the Case or BCBA write (byte compare) plus one look at the CentralReach screen. If the line breaks are lost, go back to Zeke (for example Danny makes both fields textarea).",
         why="Decides whether the three-line format works as built.",
         src=["batch3-verification-2026-11-25.md A4 (CC-1)"]),
    dict(id="CC-2", title="Decide whether the no_owner clear stays Proposed or is confirmed", group="Rules to decide",
         blocks=P1, priority="should", zeke=True, owner=["Zeke"],
         req="Care Coordinator: guide text still says Proposed.",
         state="On no_owner the integration clears a value it wrote (built on the Case, applied to the BCBA field). The guide still carries it as Proposed, for Zeke to confirm; no recorded yes.",
         rec="Confirm keeping the clear (recommended: it removes a stale name), or say send nothing at all.",
         why="Without a decision the built behaviour has no approved rule.",
         src=["batch3-verification-2026-11-25.md A4 (CC-2)", "GUIDE-UPDATE-PREVIEW-2026-11-25.md"]),
    dict(id="CC-3", title="Read the sandbox test coordinator's current name and email", group="Test plan and coverage",
         blocks=RET, priority="nice", zeke=False, owner=["testing chat"],
         req="Care Coordinator C10 and B11 expected values.",
         state="The round-1 log and the test-plan script disagree on the sandbox coordinator's names and email; the expected three-line value follows whichever the record holds now.",
         rec="One sandbox read of the coordinator's name and email, then set the expected value in the run sheet.",
         why="A wrong expected value makes C10 and B11 fail for the wrong reason.",
         src=["batch3-verification-2026-11-25.md A4 (CC-3)"]),
    dict(id="NJ-OPTIONS", title="Add Aetna and Cigna options to sandbox nj_insurance_labels", group="Sandbox set-up",
         blocks=RET, priority="should", zeke=True, owner=["Zeke"],
         req="BL6 NJ label mapping can only be tested if the options exist in the sandbox.",
         state="Zeke: \"Yes, add Aetna and Cigna to the NJ_insurance_labels in the sandbox.\" The options exist in production only; the HubSpot connector here cannot add options to an existing property, so Zeke adds them by hand.",
         rec="Zeke adds the two options `Aetna` and `Cigna` to the sandbox BCBA property nj_insurance_labels and says when done.",
         why="Otherwise the NJ Aetna and Cigna label mapping is proven offline only.",
         src=["BUILD-PACKAGE-DRAFT-2026-11-23.md Eighth set, afternoon answers and batch 4 verification", "label-group-and-1pm-verification-2026-11-25.md"]),
]


def apply_zeke_answers_7(items, closed):
    byid = {i["id"]: i for i in items}
    for iid in list(Z7_CLOSE) + list(Z7_PATCH):
        assert iid in byid, iid
    for iid, (src, ev) in Z7_CLOSE.items():
        it = byid[iid]
        closed.append({"id": iid, "title": f"{it['title']}. Closed (2026-11-25): {ev}", "sources": [src]})
    items[:] = [i for i in items if i["id"] not in Z7_CLOSE]
    for iid, p in Z7_PATCH.items():
        it = byid[iid]
        it["state"] = f"{it['state']} {p['note']}"
        if "rec" in p:
            it["recommendation"] = p["rec"]
        for k, f in (("priority", "priority"), ("zeke", "needs_zeke_decision"), ("owner", "owner")):
            if k in p:
                it[f] = p[k]
        it["sources"] = it["sources"] + p.get("add_src", [])
    # R-6: drop the duplicated source entry
    r6 = byid["R-6"]
    r6["sources"] = list(dict.fromkeys(r6["sources"]))
    for n in Z7_NEW:
        assert len(n["title"].split()) <= 12, n["id"]
        items.append({"id": n["id"], "title": n["title"], "group": n["group"], "requirement_failed": n["req"],
                      "state": n["state"], "recommendation": n["rec"], "why": n["why"], "owner": n["owner"],
                      "blocks": n["blocks"], "needs_zeke_decision": n["zeke"], "priority": n["priority"],
                      "sources": n["src"]})

# ---------------------------------------------------------------- Zeke's builder answers and build complete (2026-11-25, night pass)
BP8 = "BUILD-PACKAGE-DRAFT-2026-11-23.md Eighth set, builder questions and build complete"
B3H = "build-chat-3-handover-2026-11-25.md"
BUILT = "BUILT AND REVIEWED 2026-11-25 (Architecture Build 3, one independent review each, 1,483 offline tests pass), uncommitted (HEAD fcb300e) and not deployed. Awaiting Zeke's word to commit, the one deploy, and the sandbox retest; not closed."

Z8_CLOSE = {
    "CC-2": (BP8 + " (question 2)", "Zeke: \"2. Clear (built)\". The no_owner clear of the Care Coordinator value stays as built; the guide still shows it as Proposed until a guide note says otherwise."),
    "NJ-OPTIONS": (BP8, "Zeke: \"Aetna and Cigna added on the New Jersey insurance labels.\" Added by hand in the sandbox; the testing chat has not re-read the property."),
}

Z8_PATCH = {
    "P-5": dict(note="UPDATED 2026-11-25 (night). The creates-workflow preflight passed with --cutover-date 2026-11-26 (28 HubSpot calls). --write is still owed by Zeke (creates the workflows OFF); then TRG-084.",
                rec="Zeke runs --write and pastes the output; then the one test (TRG-084).",
                add_src=[BP8]),
    "PROMOTE-ON": dict(note="UPDATED 2026-11-25 (night). The preflight could not name the event (the API shows EVENT_BASED with no event detail).",
                       rec="Zeke reads the event of each of the three promote workflows on the HubSpot screen and tells the testing chat; the testing chat then checks the rows that assume the workflows are off.",
                       add_src=[BP8]),
    "O-17": dict(note=f"UPDATED 2026-11-25 (night). {BUILT} CC-2 is closed (kept as built). CC-1 and CC-3 stay open. The test coordinator's email is stored as a hash in the round file, not the address (Zeke, question 3); the builder chat is making that script change.",
                 owner=["Zeke", "testing chat"], add_src=[B3H, BP8]),
    "R-6": dict(note="UPDATED 2026-11-25 (night). Fix built and reviewed: every label read is now fresh (no-cache headers and a throwaway query value), adding 0 calls per label write (build-chat-3-handover section 2, item 4). The screen-edit case (a label changed by hand on the CentralReach screen) is unproven and label testing is paused on Zeke's word; the combined headers-and-query form has not been tried live. Not closed.",
                rec="Commit and deploy on Zeke's word; when label testing resumes, one GET on the test employee confirms the combined form and part 2 proves the screen-edit case. If CentralReach ignores both forms, R-6 returns to Zeke with the other options.",
                owner=["Zeke", "testing chat"], add_src=[B3H, BP8]),
    "P-1b": dict(note=f"UPDATED 2026-11-25 (night). Item 20 {BUILT} Daily-sweep messages get 1 queue retry, other sources keep 5. Zeke kept the third exemption CR_LABEL_POST_UNCONFIRMED as built (\"1. Recommendation: keep.\"); cost up to about 210 CentralReach calls a day for a stuck Case until item 21 (label-only retry) is built.",
                 owner=["Zeke", "testing chat"], add_src=[B3H, BP8]),
    "SG-1": dict(note=f"UPDATED 2026-11-25 (night). {BUILT} Any error before the first write carries crWriteNotSent and restores the in-progress state; a failed read is never a clear.",
                 owner=["Zeke", "testing chat"], add_src=[B3H]),
    "SG-2": dict(note=f"UPDATED 2026-11-25 (night). {BUILT} The two missing tests were added with SG-1.",
                 owner=["Zeke", "testing chat"], add_src=[B3H]),
    "README-APP": dict(note="UPDATED 2026-11-25 (night). README.md:57 now names centralreachserverless with --javascript. Built, uncommitted; closes with the commit.",
                       owner=["Zeke"], add_src=[B3H]),
    "B38": dict(note=f"UPDATED 2026-11-25 (night). BL6 {BUILT} A label is sent once when two states map to it; an unknown option raises warning unmapped_credential_option. Zeke added NJ Aetna and Cigna to the sandbox by hand (not re-read). Owed: update the decoy lines in scripts/sandbox/create-test-records.mjs (co_insurance_labels and nj_insurance_labels are now sent), and make the BCBA webhook workflow trigger on co_insurance_labels and nj_insurance_labels. See PRECUT-LABELS for the pre-cutover comparison.",
                owner=["Zeke", "testing chat"], add_src=[B3H, BP8]),
}

Z8_NEW = [
    dict(id="PRECUT-LABELS", title="Compare CentralReach holders of four labels with HubSpot", group="Release steps", blocks=P1,
         priority="blocker", zeke=False, owner=["Zeke", "testing chat"],
         req="BL6 (B38): labels 1107649, 1107650, 1132654 and 1107651 are now managed by the integration.",
         state="A BCBA who holds one of these labels in CentralReach (added by hand) without the matching HubSpot option loses it on their next label sync. The same comparison was done for 1107647.",
         rec="Before cutover, list the CentralReach holders of the four labels and compare them with the HubSpot ticks (read-only); tick the HubSpot options for any holder who should keep a label.",
         why="Otherwise the first label sync removes labels staff added by hand.",
         src=[B3H + " item 3 (for Zeke before cutover)"]),
    dict(id="DECISIONS-70", title="Write decisions 70 and up in BUILD-PLAN with the commit", group="Release steps", blocks=P1,
         priority="should", zeke=False, owner=["Zeke", "builder chat"],
         req="Build chat 3 wrote no new decision numbers.",
         state="Owed with the commit: item 20 and its third exemption, SG-1, the Care Coordinator format and omit rule, the BL6 mapping and warning, the fresh label read.",
         rec="Write the decisions in BUILD-PLAN when Zeke gives the word to commit.",
         why="The plan should record what was built and why.",
         src=[B3H + " section 3"]),
]


def apply_zeke_answers_8(items, closed):
    byid = {i["id"]: i for i in items}
    for iid in list(Z8_CLOSE) + list(Z8_PATCH):
        assert iid in byid, iid
    for iid, (src, ev) in Z8_CLOSE.items():
        it = byid[iid]
        closed.append({"id": iid, "title": f"{it['title']}. Closed (2026-11-25): {ev}", "sources": [src]})
    items[:] = [i for i in items if i["id"] not in Z8_CLOSE]
    for iid, p in Z8_PATCH.items():
        it = byid[iid]
        it["state"] = f"{it['state']} {p['note']}"
        if "rec" in p:
            it["recommendation"] = p["rec"]
        if "owner" in p:
            it["owner"] = p["owner"]
        it["sources"] = list(dict.fromkeys(it["sources"] + p.get("add_src", [])))
    for n in Z8_NEW:
        assert len(n["title"].split()) <= 12, n["id"]
        items.append({"id": n["id"], "title": n["title"], "group": n["group"], "requirement_failed": n["req"],
                      "state": n["state"], "recommendation": n["rec"], "why": n["why"], "owner": n["owner"],
                      "blocks": n["blocks"], "needs_zeke_decision": n["zeke"], "priority": n["priority"],
                      "sources": n["src"]})


# ---------------------------------------------------------------- Zeke's batch 4 and 5 answers and the end-to-end rule (2026-11-25, late pass)
BP9 = "BUILD-PACKAGE-DRAFT-2026-11-23.md Eighth set, batch 4 and 5 answers and the end-to-end rule"

Z9_CLOSE = {
    "PT-09": (BP9, "Zeke: \"for the rest yes to all\" (batch 4 question 36). Closed; reading is the orchestrator's."),
}

Z9_PATCH = {
    "LG-UC": dict(note="UPDATED 2026-11-25 (late). Zeke: \"for the rest yes to all\" (question 29). Danny chases the 11/18 questions; CLB-050 is retired. Stays open as Danny chasing.",
                  add_src=[BP9]),
    "NL-d": dict(note="UPDATED 2026-11-25 (late). Zeke: \"Unless SSN is marked as a field that we are mapping in google drive don't include it.\" SSN is not a mapped field in the guide, so it is not included: no SSN question to United Care, no SSN mapping. The SSN guard is unchanged. Whether the CentralReach support question (SG-5) is still wanted is being asked.",
                 add_src=[BP9]),
    "RECHECK-2": dict(note="UPDATED 2026-11-25 (late). Superseded by Zeke's rule (see E2E-RULE): the coverage is being re-audited so every line that can run in the sandbox runs live on the new build. Batch 5 is NOT approved.",
                      add_src=[BP9]),
    "RUN-RETEST": dict(note="UPDATED 2026-11-25 (late). Coverage is being re-audited under E2E-RULE (every line that can run in the sandbox is run live on the new build); batch 5 is NOT approved. A second sandbox user exists, so B11-2 can run. The end-to-end test runs in a separate orchestrator chat (E2E-CHAT).",
                       add_src=[BP9]),
}

Z9_NEW = [
    dict(id="E2E-RULE", title="End-to-end test: every line that can run in the sandbox runs live", group="Test plan and coverage", blocks="Sandbox retest",
         priority="blocker", zeke=True, owner=["Zeke", "testing chat"],
         req="Zeke: \"I expect every line that can run in the sandbox to be run live, with exceptions only where it is physically impossible.\"",
         state="The coverage is being re-audited under this rule (coverage-reaudit-run-everything-live-2026-11-25.md, in progress). The draft batch 5 sheet is superseded; batch 5 is NOT approved. Open for his word: re-run all 45 old-build cells on the new build (recommended); the label screen-edit test is part of the gate (recommended).",
         rec="Finish the re-audit, then put the short list of physically impossible exceptions to Zeke for approval.",
         why="Go-live depends on every sandbox-runnable line being proven on the new build.",
         src=[BP9]),
    dict(id="E2E-CHAT", title="Start the end-to-end test in a new orchestrator chat", group="Test plan and coverage", blocks="Sandbox retest",
         priority="should", zeke=False, owner=["testing chat", "Zeke"],
         req="Zeke: the full end-to-end test runs with an orchestrator chat, testers, and then reviewers of the testers.",
         state="Not started. This chat prepares it with background workers; the handoff prompt for the new orchestrator chat is owed.",
         rec="Write the handoff prompt (orchestrator, testers, reviewers of the testers, each with model and effort) once the re-audit is done.",
         why="Separates running the test from preparing it, with an independent check on each tester.",
         src=[BP9]),
]


def apply_zeke_answers_9(items, closed):
    byid = {i["id"]: i for i in items}
    for iid in list(Z9_CLOSE) + list(Z9_PATCH):
        assert iid in byid, iid
    for iid, (src, ev) in Z9_CLOSE.items():
        it = byid[iid]
        closed.append({"id": iid, "title": f"{it['title']}. Closed (2026-11-25): {ev}", "sources": [src]})
    items[:] = [i for i in items if i["id"] not in Z9_CLOSE]
    for iid, p in Z9_PATCH.items():
        it = byid[iid]
        it["state"] = f"{it['state']} {p['note']}"
        it["sources"] = list(dict.fromkeys(it["sources"] + p.get("add_src", [])))
    for n in Z9_NEW:
        assert len(n["title"].split()) <= 12, n["id"]
        items.append({"id": n["id"], "title": n["title"], "group": n["group"], "requirement_failed": n["req"],
                      "state": n["state"], "recommendation": n["rec"], "why": n["why"], "owner": n["owner"],
                      "blocks": n["blocks"], "needs_zeke_decision": n["zeke"], "priority": n["priority"],
                      "sources": n["src"]})


# ---------------------------------------------------------------- Zeke's end-to-end configuration answers (2026-11-25, evening pass)
BP10 = "BUILD-PACKAGE-DRAFT-2026-11-23.md Eighth set, end-to-end configuration answers (2026-11-25, evening)"

Z10_PATCH = {
    "E2E-RULE": dict(note="UPDATED 2026-11-25 (evening). Zeke: \"Run the whole test in the production configuration - yes.\" Creates and promote workflows on throughout; webhook workflows filtered like production plus the sandbox field; real sandbox workflows instead of hand-set values; forced sandbox settings or schema changes count as live; rows needing 'Entered = Yes, creates box blank' use a record created before the cutover date; the label screen-edit test is a gate row; LV-45 is dropped; TRG-322 (research task) runs after cutover.",
                     add_src=[BP10]),
    "E2E-CHAT": dict(note="UPDATED 2026-11-25 (evening). Two fresh record sets per state (one created by webhook, one by poller), each with Case, BCBA, BT/RBT and associated Contacts, made with the test-record script and named per the guide's 11/20 note; creates first, then the same records for the update tests. Still unanswered: question 8 (active-cases workflow), 9 (who runs credentialed scripts), 10 (promote trigger screenshot), 12 (commit go-ahead).",
                     add_src=[BP10]),
    "P-5": dict(note="UPDATED 2026-11-25 (evening). The three creates workflows were created 2026-11-25 (IDs 1936103707, 1936137336, 1936103012) and are now ON by Zeke's choice (\"I'm leaving them on\"; filter date 2026-11-26). They stay on through the end-to-end test; they do not block it.",
                add_src=[BP10]),
    "PT-42": dict(note="ANSWERED 2026-11-25 (evening). Zeke: \"3.same app with a settings switch at cutover,\". Production runs on the same Function App as the sandbox, switched by a settings change at cutover. The settings list itself is still to be written and approved.",
                  add_src=[BP10]),
    "P-10": dict(note="UPDATED 2026-11-25 (evening). Under the production-configuration rule the 1 PM flip is run for real on day 2, not hand-set. The guide does not name the BT 1 start-date property; sandbox candidates found (start_date 'Start Date 1' first; see e2e-lookups-2026-11-25.md). Confirm which one the 1 PM workflow reads.",
                 add_src=[BP10, "e2e-lookups-2026-11-25.md (b1)"]),
}

Z10_NEW = [
    dict(id="GATE-AND", title="Code enforces the record gate AND the path checkbox", group="Code fixes", blocks="Deploy to sandbox",
         priority="blocker", zeke=False, owner=["builder chat"],
         req="Zeke: the sandbox test field must be enforced, otherwise real HubSpot records would be written to CentralReach; gate = sandbox_test_field AND centralreach_creates_only (creates) or centralreach_updates_only (updates). \"I need the simplest possible solution.\"",
         state="Builder item started. BUILD-PLAN decision 76 is owed. Production's additional gate property is a separate item (PROD-GATE-PROP).",
         rec="Enforce both properties in code on every create and update path; test that a record with only one of them is skipped.",
         why="Without the code check, a record outside the test set could be written to production CentralReach.",
         src=[BP10]),
    dict(id="PROD-GATE-PROP", title="Confirm production's additional gate property", group="Code fixes", blocks="Phase one cutover",
         priority="should", zeke=True, owner=["Zeke"],
         req="Zeke: once ready for production he will probably change the record gate field to something else, to avoid overwriting CentralReach values that need no overwrite; confirmed after the sandbox end-to-end test.",
         state="Not started. For the final production deploy, after the end-to-end sandbox test.",
         rec="After the sandbox test, Zeke names the production gate property; the builder wires it into the gate.",
         why="Keeps production writes limited to records meant to be sent.",
         src=[BP10]),
    dict(id="PROD-FINAL-ROUND", title="One final test round with test records in production", group="Release steps", blocks="Phase one cutover",
         priority="blocker", zeke=True, owner=["Zeke", "testing chat"],
         req="Zeke: after the sandbox test is confirmed, push the workflows and fields to production and do one final round with test records in production.",
         state="Not started. Follows the full end-to-end sandbox test.",
         rec="Plan the round with the same record naming; run on Zeke's word at that step.",
         why="Proves the production configuration before real records flow.",
         src=[BP10]),
    dict(id="E2E-CONFIG", title="Rework the test plan to the production configuration", group="Test plan and coverage", blocks="Sandbox retest",
         priority="blocker", zeke=False, owner=["testing chat"],
         req="Zeke: run the whole test in the production configuration; two fresh record sets per state; every requirement handled for each entity in the three states.",
         state="In progress (plan rework).",
         rec="Update the plan, run sheet and ledger to the production configuration before the test starts.",
         why="The test must match what runs in production.",
         src=[BP10]),
    dict(id="GUIDE-E2E", title="Guide update for the end-to-end configuration", group="Google Doc (guide)", blocks="Sandbox retest",
         priority="should", zeke=False, owner=["testing chat"],
         req="Zeke: \"11. Update it before the test starts\" (the guide).",
         state="Authorised, in progress. Edit the live Google Doc only on explicit request and re-read the live revision first.",
         rec="Prepare the insert, show it, write it through the connector.",
         why="The guide must match the test before it runs.",
         src=[BP10]),
]


def apply_zeke_answers_10(items, closed):
    byid = {i["id"]: i for i in items}
    for iid in Z10_PATCH:
        assert iid in byid, iid
    for iid, p in Z10_PATCH.items():
        it = byid[iid]
        it["state"] = f"{it['state']} {p['note']}"
        it["sources"] = list(dict.fromkeys(it["sources"] + p.get("add_src", [])))
    for n in Z10_NEW:
        assert len(n["title"].split()) <= 12, n["id"]
        items.append({"id": n["id"], "title": n["title"], "group": n["group"], "requirement_failed": n["req"],
                      "state": n["state"], "recommendation": n["rec"], "why": n["why"], "owner": n["owner"],
                      "blocks": n["blocks"], "needs_zeke_decision": n["zeke"], "priority": n["priority"],
                      "sources": n["src"]})


# ---------------------------------------------------------------- Deploy of ab9fddf and Zeke's set-up words (2026-11-25, late pass)
BP11 = "BUILD-PACKAGE-DRAFT-2026-11-23.md Eighth set, deploy and set-up state (2026-11-25, late)"
DEPLOYED = ("DEPLOYED 2026-11-25 (build ab9fddf on centralreachserverless; commits f213e02, fc61eb8, ab9fddf are local, not pushed; 1,527 offline tests pass). "
            "Awaiting the end-to-end test; not closed.")

Z11_CLOSE = {
    "GATE-AND": (BP11, "Built (decision 76 gate, decision 77 sandbox guard), committed and deployed 2026-11-25. App settings read back by name: the record gate names sandbox_test_field, the create gate centralreach_creates_only, the update gate centralreach_updates_only. The live gate rows run in the end-to-end test."),
    "PROMOTE-ON": (BP11, "Trigger read: the promote workflows enrol on 'Segment membership changed / is added to segment CR promote enrollment' (Zeke; list 1496 for BCBA). The rows that assumed the workflows were off are already reworked in the end-to-end run sheet."),
    "README-APP": (BP11, "README.md line 57 names centralreachserverless with --javascript; the text says it closes with the commit, and the commit f213e02 holds it."),
}

Z11_PATCH = {
    "P-1b": dict(note=DEPLOYED), "SG-1": dict(note=DEPLOYED), "SG-2": dict(note=DEPLOYED),
    "B38": dict(note=DEPLOYED + " Zeke: the new BCBA properties (co_insurance_labels, nj_insurance_labels) are accounted for in the webhook workflows."),
    "O-17": dict(note=DEPLOYED + " Zeke: the coordinator properties and the Case care_coordinator_email are accounted for in the workflows. Sandbox Team Member 67339527758 exists for owner 28317035 (test-safe values); owner 167266469 has none on purpose."),
    "R-6": dict(note=DEPLOYED + " The screen-edit case is still unproven; it runs as a gate row of the end-to-end test once label testing is resumed."),
    "P-5": dict(note="UPDATED 2026-11-25 (late). Zeke: \"For the cutover workflowsI've udpated the create date to include today.\" The three creates workflows now enrol records created on 2026-11-25. The preflight (E1.1) prints the filter.",
                add_src=[BP11]),
    "E2E-CONFIG": dict(note="UPDATED 2026-11-25 (late). Plan of record: E2E-RUN-SHEET-2026-11-25.md Revision 3: ONE webhook-created set per state (NY-W, CO-W, NJ-W) plus ONE poller-backup set NJ-B; the earlier 'two sets per state' wording is superseded. First independent check: READY AFTER FIXES on Revision 1; M1 to M11 reported fixed in Revision 2. Zeke set `centralreach_creates_only` as a trigger on the three entry webhook workflows (G0-7b, to verify at the first create), and the Case - Board View - Stage Detail and BT - Active Cases Sync sandbox workflows are on. Build ab9fddf is deployed; a real webhook create is not yet tested.",
                       add_src=[BP11], rec="Finish the second independent check of Revisions 2 and 3 (E2E-CHECK-2) and the script rebuild (E2E-SCRIPTS), then run."),
    "E2E-CHAT": dict(note="UPDATED 2026-11-25 (late). The new-chat prompt is written (NEW-CHAT-PROMPT-E2E-TEST-2026-11-25.md): orchestrator Fable 5.2 medium, run in a fresh chat after the deploy. Records per Revision 3 (one webhook set per state plus NJ-B). Zeke: testers may run commands; the poller goes on only after the first webhook create is confirmed and he says so.",
                  add_src=[BP11], rec="Start the fresh chat with the prompt once the second safety review of the e2e scripts and the second plan check pass."),
    "E2E-RULE": dict(note="UPDATED 2026-11-25 (late). Reviewer cadence: one independent reviewer per stage, plus an immediate review of any critical or failed step; where the run sheet says 'after every step', the stage rule wins.",
                     add_src=[BP11]),
}

Z11_NEW = [
    dict(id="CUTOVER-CREATES-TRIGGER", title="Add creates checkbox trigger to production entry webhook workflows", group="Release steps", blocks="Phase one cutover",
         priority="blocker", zeke=True, owner=["Zeke"],
         req="Without a webhook trigger on centralreach_creates_only, the poller (not the webhook) creates the record; Zeke wants only the webhook to create.",
         state="Done by Zeke in the sandbox on the three entry webhook workflows (verify at the first create of the end-to-end test). Not yet in production. Also at cutover: the production webhook workflow filters are opened, and production's additional gate property is confirmed after the sandbox test (PROD-GATE-PROP).",
         rec="Repeat the trigger on the production entry workflows at cutover; check with the first production test record.",
         why="Keeps creates on the webhook path; the poller stays a backup check.",
         src=[BP11]),
    dict(id="POLLER-INTERVAL-PROD", title="Decide the production poller interval", group="Release steps", blocks="Phase one cutover",
         priority="should", zeke=True, owner=["Zeke"],
         req="The sandbox test runs the poller every 5 minutes; production needs its own interval.",
         state="Open. Decide after the sandbox test. The orchestrator suggests 15 minutes; Zeke mentioned 1 hour. The poller goes on in the sandbox only after the first webhook create is confirmed and Zeke says so.",
         rec="Pick the interval from the poller-backup results (set NJ-B) of the end-to-end test.",
         why="The poller is a backup check; its interval sets how late a missed webhook is caught and how many CentralReach calls it costs.",
         src=[BP11]),
    dict(id="E2E-SCRIPTS", title="Second safety review of the Revision 3 end-to-end scripts", group="Test plan and coverage", blocks="Sandbox retest",
         priority="blocker", zeke=False, owner=["builder chat", "testing chat"],
         req="Run-sheet gate G0-2: the e2e scripts match Revision 3 and have passed a second safety review before any --write.",
         state="Blocked. The builder chat is rebuilding the scripts to Revision 3; the version on disk may still hold the Revision 1 sets. No --write of the e2e scripts until the second review passes. A required-fields check is being added (REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md, in progress).",
         rec="Finish the rebuild, run the second independent safety review, record the result.",
         why="A script that writes the wrong sets could create records outside the plan.",
         src=[BP11]),
    dict(id="E2E-CHECK-2", title="Second independent check of run sheet Revisions 2 and 3", group="Test plan and coverage", blocks="Sandbox retest",
         priority="blocker", zeke=False, owner=["testing chat"],
         req="The first independent check (verdict READY AFTER FIXES on Revision 1) must be repeated on the revised plan.",
         state="Owed. M1 to M11 are reported fixed in Revision 2 by the plan worker; Revision 3 (one webhook set per state plus NJ-B) has not been independently checked.",
         rec="Give a fresh reviewer the run sheet and the first check, not the plan worker's verdict.",
         why="The fixes have not been confirmed by anyone but their author.",
         src=[BP11]),
]


def apply_zeke_answers_11(items, closed):
    byid = {i["id"]: i for i in items}
    for iid in list(Z11_CLOSE) + list(Z11_PATCH):
        assert iid in byid, iid
    for iid, (src, ev) in Z11_CLOSE.items():
        it = byid[iid]
        closed.append({"id": iid, "title": f"{it['title']}. Closed: {ev}", "sources": [src]})
    items[:] = [i for i in items if i["id"] not in Z11_CLOSE]
    for iid, p in Z11_PATCH.items():
        it = byid[iid]
        it["state"] = f"{it['state']} {p['note']}"
        if "rec" in p:
            it["recommendation"] = p["rec"]
        it["sources"] = list(dict.fromkeys(it["sources"] + p.get("add_src", [BP11])))
    for n in Z11_NEW:
        assert len(n["title"].split()) <= 12, n["id"]
        items.append({"id": n["id"], "title": n["title"], "group": n["group"], "requirement_failed": n["req"],
                      "state": n["state"], "recommendation": n["rec"], "why": n["why"], "owner": n["owner"],
                      "blocks": n["blocks"], "needs_zeke_decision": n["zeke"], "priority": n["priority"],
                      "sources": n["src"]})


def apply(items, closed, recorded):
    byid = {i["id"]: i for i in items}
    for iid in list(CLOSE) + list(MOVE) + list(PATCH):
        assert iid in byid, iid
    assert not (set(CLOSE) & set(MOVE)) and not (set(CLOSE) & set(PATCH)) and not (set(MOVE) & set(PATCH))
    for iid, (rv, verdict, ev) in CLOSE.items():
        it = byid[iid]
        closed.append({"id": iid, "title": f"{it['title']}. Closed ({verdict}): {ev}",
                       "sources": [f"{RV[rv]} section 5 / item {iid}"]})
    items[:] = [i for i in items if i["id"] not in CLOSE]
    for iid, (rv, blocks, reason) in MOVE.items():
        it = byid[iid]
        it["blocks"] = blocks
        it["state"] = f"{it['state']} Review 2026-11-25 ({RV[rv]}): not needed for phase one, moved to '{blocks}'. {reason}"
        it["sources"] = it["sources"] + [f"{RV[rv]} item {iid}"]
        if it["priority"] == "blocker":
            it["priority"] = "should"  # a blocker label does not fit an item moved past cutover
    for iid, p in PATCH.items():
        it = byid[iid]
        rv = p["review"]
        if "note" in p:
            it["state"] = f"{it['state']} Review 2026-11-25 ({RV[rv]}): {p['note']}"
        if "rec" in p:
            it["recommendation"] = p["rec"]
        for k, f in (("title", "title"), ("blocks", "blocks"), ("priority", "priority"), ("zeke", "needs_zeke_decision"), ("owner", "owner")):
            if k in p:
                it[f] = p[k]
        it["sources"] = it["sources"] + [f"{RV[rv]} item {iid}"] + p.get("add_src", [])
    for n in NEW:
        assert len(n["title"].split()) <= 12, n["id"]
        items.append({"id": n["id"], "title": n["title"], "group": n["group"], "requirement_failed": n["req"],
                      "state": n["state"], "recommendation": n["rec"], "why": n["why"], "owner": n["owner"],
                      "blocks": n["blocks"], "needs_zeke_decision": n["zeke"], "priority": n["priority"],
                      "sources": n["src"]})
    apply_zeke_answers(items, closed)
    apply_zeke_answers_2(items, closed)
    apply_zeke_answers_3(items, closed)
    apply_zeke_answers_4(items, closed)
    apply_zeke_answers_5(items, closed)
    apply_zeke_answers_6(items, closed)
    apply_zeke_answers_7(items, closed)
    apply_zeke_answers_8(items, closed)
    apply_zeke_answers_9(items, closed)
    apply_zeke_answers_10(items, closed)
    apply_zeke_answers_11(items, closed)
