# Review 4b: Phase one cutover items, second half (2026-11-24)

Read-only review of the tracker items whose `blocks` is "Phase one cutover", sorted by id, items 39 to 75 of 75 (O-65 to X-7, 37 items). Checked against the code at HEAD (`fcb300e`; `src/` unchanged since `3a02f26`), BUILD-PLAN decisions 1 to 69, the build package's seventh set, the recency audit table 1c, the guide extract of 2026-11-24 and the notes folder N. No HubSpot, CentralReach, Azure or Google call was made; no existing file was edited.

Short names used below: BP = `BUILD-PLAN.md`; PKG = `BUILD-PACKAGE-DRAFT-2026-11-23.md`; RA = `requirements-recency-audit-2026-11-24.md`; HO = `SANDBOX-TESTING-HANDOFF.md`; RG = `REMAINING-GAPS-2026-11-23.md`; GX = `guide-extract-2026-11-24.md`; LC123 = `cr-live-checks-L1-L3-2026-11-24.md`; LCR = `cr-live-checks-remaining-2026-11-24.md`; BC2 = `N/build-chat-2-open-items-2026-11-24.md`; PTC = `N/previous-testing-chat-open-items-2026-11-24.md`; G3 = `N/build-chat-2-verify-group3-gradpermit-roles-2026-11-24.md`. All files under `docs/workstreams/architecture-update/` unless N.

"Phase one" = records new to CentralReach that the integration creates, plus later updates of those records (Ruling B, PKG:92; Zeke "Yes, all three", RA:465). "Blocks cutover: yes" below means the phase one production switch should not happen until it is done.

One fact corrected on the way: HO:12 says the branch is not pushed. `git status -sb` now shows `architecture-update...origin/architecture-update` with no "ahead", so `3a02f26` and `fcb300e` are pushed (the task statement is right; HO:12 is stale).

## 1. Summary

| Verdict | Count | Items |
|---|---|---|
| CONFIRMED-OPEN | 23 | O-65, O-67, O-68, O-72-VIEW, O-75, OI-2, PD1, PD2, PD3, PD6, PT-37, PT-42, PT-43, PT-46, PT-51, PW-FILTER, R-1, R-2, R-10, RUN-RETEST, SG-1, SG-2, X-7 |
| ALREADY-DONE | 3 | O-71, O-74, PT-36 |
| STALE-OR-WRONG | 6 | O-73, OI-1.8, OI-3a, OI-3b, PT-21, PT-45 |
| DUPLICATE | 1 | PT-12 (of PD1) |
| NOT-NEEDED-FOR-PHASE-ONE | 4 | O-69, PT-52, V12, V24 |

**Truly block the cutover: 15** (O-65, O-72-VIEW, OI-2, PD1, PD2, PD3, PT-42, PT-43, PT-46, PT-51, PW-FILTER, R-1, R-2, RUN-RETEST, SG-1). Three items marked priority "blocker" on the tracker do not block: O-75 (narrowed; the one live risk is NL-f's), PD6 (the hourly poller catches a missing trigger, accepted in decision 51), PT-52 (the API user already sees the records it creates). Most of the 15 are HubSpot production setup that Zeke does by hand in one sitting.

**Questions for Zeke: 9** (section 4). Five of them are "accept as built for phase one" and can be answered together.

## 2. Table

| id | verdict | blocks cutover? | owner | next action |
|---|---|---|---|---|
| O-65 | CONFIRMED-OPEN | yes (the two BCBAs); links: should | United Care; Zeke | Danny sets `lba_licensure__ny` = Grad Permit on BCBAs 45994302542 and 61130820723; adds the 151 link to the 10 holders without one |
| O-67 | CONFIRMED-OPEN (narrowed) | no | Zeke | Answer Q4 (accept as built for phase one) |
| O-68 | CONFIRMED-OPEN (narrowed) | no | Zeke | Answer Q5 (send as stored for phase one) |
| O-69 | NOT-NEEDED-FOR-PHASE-ONE | no | Zeke | Answer Q2 (accept) |
| O-71 | ALREADY-DONE (decided) | no | none | Close; quote Zeke's words |
| O-72-VIEW | CONFIRMED-OPEN | yes (cheap) | Zeke | Build one active list per object in production: CR ID known AND creates true AND updates not true |
| O-73 | STALE-OR-WRONG | no | none | Close; the one open branch (pay lists) is NL-f |
| O-74 | ALREADY-DONE | no | none | Close; L2 read shows `npiNumber` unmasked, no other SSN-like key |
| O-75 | CONFIRMED-OPEN (narrowed) | no | Zeke or Danny; CentralReach support | Send the two narrowed questions in section 3 |
| OI-1.8 | STALE-OR-WRONG (decided by Ruling B) | no | testing chat | Record Ruling B against TRG-285; guide note in the O-34 batch |
| OI-2 | CONFIRMED-OPEN (partly stale) | yes (failures and waiting views) | Zeke | Build failures and waiting views per object in production; drop the owners scope and the personal-email sync rows |
| OI-3a | STALE-OR-WRONG | no | Danny (staff rule, see R-1) | Close; the create signal is decided; rest is phase two |
| OI-3b | STALE-OR-WRONG | no | none | Close; decided or duplicate of O-19 |
| PD1 | CONFIRMED-OPEN | yes | Zeke | Create the 4 Case properties in production (and the coordinator workflow that fills them); answer Q8 on `referral_other` |
| PD2 | CONFIRMED-OPEN | yes | Zeke | Create the two checkboxes on Case, BCBA, BT/RBT, their segments, the creates and promote workflows (promote OFF until PT-46) |
| PD3 | CONFIRMED-OPEN | yes | testing chat | One guarded read-only production GET of a Case with the 8 sensitive properties, with the token the Function will use |
| PD6 | CONFIRMED-OPEN | no (fallback accepted) | Zeke | Fix the sandbox trigger lists (O-70 b) first, then copy to production with PD2 |
| PT-12 | DUPLICATE of PD1 | no | none | Close; WAVE-2-LOG:229 records the pass C point |
| PT-21 | STALE-OR-WRONG | no | none | Close as a tracker item; each step is already its own item or done |
| PT-36 | ALREADY-DONE (decided) | no | testing chat | Close; fix the label in the O-34 guide batch |
| PT-37 | CONFIRMED-OPEN | no | testing chat | Fold into the O-34 guide batch |
| PT-42 | CONFIRMED-OPEN | yes | Zeke (approve); testing chat (write) | Write the cutover settings list from RG section E (RG:260+), add the missing lines below, Zeke approves line by line; answer Q9 |
| PT-43 | CONFIRMED-OPEN | yes (two alerts) | Zeke | Answer Q6, then add the receiver to the dead-letter alert and a log alert on poller failure |
| PT-45 | STALE-OR-WRONG | no | none | Close; read 2026-11-24 |
| PT-46 | CONFIRMED-OPEN | yes (cheap) | testing chat | Read-only property-history check of the link properties, before the promote workflows go on |
| PT-51 | CONFIRMED-OPEN (partly done in code) | yes | Zeke | One checklist line per HubSpot asset copied from the sandbox (filters, segments, webhook URL), merged with PT-42 |
| PT-52 | NOT-NEEDED-FOR-PHASE-ONE | no | none | Close for phase one; re-open for phase two |
| PW-FILTER | CONFIRMED-OPEN | yes | Zeke | Answer Q7; add "create date after the cutover date" to each production promote list |
| R-1 | CONFIRMED-OPEN (fix adjusted) | yes | Zeke; Danny | A standing production list "creates true AND create date before cutover" that must stay empty; Danny tells staff never to tick the creates box by hand |
| R-2 | CONFIRMED-OPEN (fix adjusted) | yes (same action as R-1) | Zeke; Danny | Same staff message: no hand-made CR client for a Case created after cutover |
| R-10 | CONFIRMED-OPEN (narrow) | no | Zeke | Answer Q3 |
| RUN-RETEST | CONFIRMED-OPEN | yes | testing chat; Zeke | Third independent confirmation of the plan, then Zeke's exception approval, then S0 to S11 |
| SG-1 | CONFIRMED-OPEN | yes (sequencing: before the retest deploy) | fresh builder chat | Build the `crWriteNotSent` flag and its test, independent review |
| SG-2 | CONFIRMED-OPEN | no (bundle with SG-1) | fresh builder chat | Add the two tests |
| V12 | NOT-NEEDED-FOR-PHASE-ONE | no | none | Move to phase two |
| V24 | NOT-NEEDED-FOR-PHASE-ONE | no | none | Move to phase two (or accept) |
| X-7 | CONFIRMED-OPEN | no | Zeke | Answer Q1 |

## 3. Per item detail

### O-65 Grad Permit data fixes
- **Verdict:** CONFIRMED-OPEN. G3:39-45 (V21, production read 2026-11-24): 28 holders, 18 with a 151 link, 10 without; BCBAs `45994302542` and `61130820723` have `lba_licensure__ny` blank. BP:1062, before-deploy item 4 (BP:1081).
- **Requirement:** accurate. Decision 55 (BP:194): the holder is the Supervising BCBA whose `lba_licensure__ny` is exactly `Grad Permit`; nothing else is read. P01 (RA:432): "Grad Permit data fix is a pre-go-live task (D15)".
- **Fix:** right and simplest (HubSpot data, no code). Split by harm: the two blank BCBAs cause a **wrong** value (the holder's own name plus " BCBA LBA" in 131308, a blank 136052) on any new Case assigned to them (G3:45); the 10 missing links only leave 131308 **out** with a warning (decision 55), which is safe.
- **Before cutover:** yes for the two BCBAs (a phase one Case can be assigned to an existing BCBA, so phase one is exposed); the 10 links are "should".
- **Who / next:** United Care (Danny). Message: "Please set 'LBA Licensure NY' to Grad Permit on BCBA records 45994302542 and 61130820723, and add a 'Grad Permit Supervisor (supervises this BCBA)' association on each of the 10 Grad Permit holders that have none (list from the 11/24 read)." Then the testing chat re-counts read-only (49 holder Cases expected).
- **Assumption:** the counts are as of 2026-11-24 and move with staffing.

### O-67 Service address line 1 defects
- **Verdict:** CONFIRMED-OPEN, narrowed. BP:1064 and decision 62 (BP:201, "line 1 shows defects the rules do not cover (O-67)").
- **Requirement:** accurate (C24, C8; decision 56, BP:195).
- **Fix:** "Read the linked clients' line 1 first" answers what CentralReach already holds for **existing** clients, which is phase two. For phase one the only question is whether new Cases send the text as built (doubled unit, "PH", commas). The values are what staff typed; no wrong record is written; it is staff-visible text.
- **Before cutover:** no. Recommend accepting as built for phase one and setting cleanup rules with the phase two read.
- **Who / next:** Zeke, Q4.

### O-68 Physician names with a credential
- **Verdict:** CONFIRMED-OPEN, narrowed. BP:1065.
- **Requirement:** accurate. Decision 54 (BP:193): "Match CentralReach", "`<name> <npi>`", one space, trailing commas dropped. A credential after a comma keeps a comma inside the name.
- **Fix:** the "read a few linked pairs" step is about existing clients (phase two). For phase one: send as stored (no build change) or strip the credential (a builder change plus tests and a re-review, late in the cycle). The simplest safe option is send as stored now and decide with the phase two read.
- **Before cutover:** no (text in Meta 131151 only).
- **Who / next:** Zeke, Q5.

### O-69 Non-allergen "Confirmed" explains
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE. BP:1066, decision 63 (BP:202): 2 of 314 Cases. Those are existing Cases created before cutover, so the creates workflow never ticks them (PKG:822, created after the cutover date). NKA as typed: PTC:16 (PT-06), "leave as built unless he says otherwise".
- **Requirement:** accurate (C26, decision 63).
- **Fix:** accept as built; adding words to the none-like list is a code change for 2 records.
- **Before cutover:** no.
- **Who / next:** Zeke, Q2 (one word).

### O-71 BT/RBT date of birth placeholder
- **Verdict:** ALREADY-DONE (decided). Zeke's words are on record: "A blank date sends 2000-01-01 - this is correct" (BP:1055, O-47 closed) and, on phase one, "we will always need these records to contain the placeholder value until it clarifies how they handle this" (PKG:108, seventh set #4, applied to the BCBA and the BT/RBT). Decision 23 (BP:162) covers employees generally.
- **Requirement:** accurate (T2, decision 53).
- **Before cutover:** no. Close; United Care can still change it later (decision 23 "for now").

### O-72-VIEW Production view for records stuck waiting on promote
- **Verdict:** CONFIRMED-OPEN. BP:1069 (O-72): "a record with a CR ID and a blank status is in no failures, waiting or 24-hour view, and stays so silently if the promote workflow never fires"; before-deploy item 7 (BP:1084) lists it for cutover. The promote workflows are list-enrolled and their timing is unproven (HO:45; PROMOTE-WORKFLOW-PROMPT:192-193).
- **Requirement:** accurate (BR4, BR19; R-47).
- **Fix:** right. Use the exact filter already drafted (PROMOTE-WORKFLOW-PROMPT:120: "CR ID known AND creates true AND updates not true", named "CR promote missing - Case / BCBA / BT/RBT"). Build in the sandbox first so Ruling A copies it.
- **Before cutover:** yes. It is the only signal that a phase one record has stopped receiving updates, and it costs three lists.
- **Who / next:** Zeke builds three active lists; check them a few hours after the first creates.

### O-73 Change the code if the live checks fail
- **Verdict:** STALE-OR-WRONG. The checks it waited on have run: client diagnosis code, additional contact, secondary payor all PASS on the build's echo (LCR:21-23, 29: "No build change is needed for clients"); latitude/longitude PASS (LCR:25, 104: "no change"); masked SSN is already stopped by the guard (`src/lib/mappedState.mjs:483-494`, `src/lib/centralReachClient.mjs:431`). Only employee pay types/pay codes remain (LCR:24, 99-103), which is NL-f.
- **Fix:** no code change for clients. The pay-list branch belongs to NL-f (option A: Zeke names a pay type and pay code; option B: no core PUT when the read holds pay lists).
- **Before cutover:** no for this item; NL-f decides the pay-list branch.

### O-74 npiNumber and other masked keys
- **Verdict:** ALREADY-DONE. The settling read it asked for (L2) ran: `npiNumber` filled on 6 production employees, "always 10 characters and 10 digits" (LC123:59, 136), so it is returned unmasked; "No other ssn-like key (`social`, `taxid`) appeared" (LC123:136). Decision 68 (BP:207) declined a guard unless a mask is seen.
- **Before cutover:** no. Close. The zero-mask question (`000-00-0000`) stays as SG-5, phase two (BC2:204).

### O-75 Ask CentralReach support four update questions
- **Verdict:** CONFIRMED-OPEN, narrowed. Two of the four are answered by live tests: (1) a subset PUT blanks text keys left out (BP:206-207; BP:307) and the full echo keeps them (LC123, LCR:29); (4) for clients, omitted lists are not cleared and the singular keys add entries (LCR:65, 97-98). Still open: (3) a filled SSN's read form (LC123:139); pay types/pay codes on the employee PUT (LCR:99-101). (2) PATCH is nice to know only.
- **Requirement:** accurate (BR16, decision 67).
- **Fix:** send a shorter set. Exact text for CentralReach support: "1. When an employee or client has an SSN on file, does GET /contacts/employee/{id} (and /contacts/client/{id}) return it in full, masked, or empty? 2. On PUT /contacts/employee/{id}, if PayTypes and PayCodes are sent with exactly the entries the GET returned, are they kept, duplicated or replaced? If left out, are existing entries kept? 3. Is a PATCH for contact profile fields planned?"
- **Before cutover:** no. The SSN guard is fail-safe (a masked SSN stops the update with a visible error, never overwrites). The pay-list risk is real for phase one employees once payroll adds pay lists, but NL-f's option B closes it without CentralReach's answer.
- **Who / next:** Zeke or Danny sends the three questions now.

### OI-1.8 Which rule governs the production rollout
- **Verdict:** STALE-OR-WRONG (decided by a later statement). The guide line "No production rollout is authorized" (GX:1718) sits in an undated sandbox-first block; Danny's "You're clear to finish this weekend" is 11/14 (GX:1420). Both are older than Ruling B, Zeke's own words of 2026-11-24: "Production will push in two phases: 1. Create records only. 2. Review of existing records ..." (PKG:92), and his request today to "push to production for phase 1". The recency audit already marks TRG-285 "Likely settled by Ruling B (P14)" (00-MASTER:985).
- **Before cutover:** no. Record Ruling B as the answer on TRG-285 and in the O-34 guide batch (so the guide stops saying no rollout is authorized). No further question is needed; the record holds his words.

### OI-2 HubSpot production reports, views and scopes
- **Verdict:** CONFIRMED-OPEN, partly stale. Not needed any more: the `crm.objects.owners.read` scope (decision 39, BP:178, removed it for the Case; the BCBA field B11 is not built, BP:1039); the "BCBA personal-email sync property" (decision 50, BP:189: the BCBA reads its own `personal_email`, which exists in production on 110 of 374, BP:1057). Still needed: failures report/view per object (`last_sync_status` = `error`), waiting view, 24-hour report (BP:997, 9.6; OPEN-ITEMS section 2).
- **Fix:** build them in the sandbox, copy to production (Ruling A, PKG:91). The "test segments" row is PD2 in production.
- **Before cutover:** yes for the failures and waiting views (BP:999, 9.8: "Watch the failures view, the waiting view and the alert daily for the first week"; phase one runs unattended). The 24-hour report: should.

### OI-3a United Care answers: IDs, backfill, create signal
- **Verdict:** STALE-OR-WRONG. Q2 (two BT records, OPEN-ITEMS:121), Q3 (two Workday ID pairs, OPEN-ITEMS:122; same as O-23), Q4 (backfill of 515, OPEN-ITEMS:123) and Q16 (Workday alerts) are all about records already in CentralReach: phase two (Ruling B). The create signal (Q18, OPEN-ITEMS:136) is decided: decision 8 (BP:147) "The create signal stays Entered in CentralReach = Yes", and the creates workflow was closed as Entered = Yes plus "created after the cutover date" (PKG:115, P24 RA:455).
- **What is actually needed before cutover** is not a Sara answer but a staff rule (see R-1 and R-2): from cutover, staff no longer create gated records in CentralReach by hand.
- **Before cutover:** no for the item as written. Close it and carry the staff rule on R-1.

### OI-3b United Care answers: funding labels and insurance fields
- **Verdict:** STALE-OR-WRONG. Funding labels: decided, none sent (decision 15, BP:154, "No client funding labels"). Physician pair property: decided (decision 32, BP:171, `n1_what_type_of_insurance`). `insurance_id_3`: same as O-19. Case History Log: optional (BP:1004).
- **Before cutover:** no. Close; keep `insurance_id_3` only on O-19.

### PD1 Four Case properties in production
- **Verdict:** CONFIRMED-OPEN. 404 in production on 2026-11-24 (decision 64, BP:203; before-deploy item 1, BP:1078). The code requests them: `node scripts/check-triggers.mjs --expected` lists `care_coordinator_first_name`, `care_coordinator_last_name`, `coordinator_export_status`, `referral_other` under Case. A requested property missing from HubSpot's answer stops every Case run with `HUBSPOT_PROPERTY_MISSING` (PKG:128).
- **Requirement:** accurate (C10, C36; decision 64; Ruling A).
- **Fix:** right, with two additions. (a) The production coordinator workflow that fills these three properties must be copied too (the sandbox one is "turned on and functioning", P31 RA:462); without it every Case gets `care_coordinator_not_ready` and 138851 is left out (safe, but the requirement is not met). (b) `referral_other`: the package said it is "recreated as a property sync" (P01, RA:432) but the sandbox one is plain text (WAVE-2-LOG:254; O-70 a). Copying the sandbox as-is would carry the wrong type. Q8.
- **Backfill:** not a phase one blocker (it only removes warnings on existing Cases).
- **Before cutover:** yes (hard: every Case run fails without them).

### PD2 Gate properties, segments and workflows in production
- **Verdict:** CONFIRMED-OPEN. The state text is stale: the code and the production guard are committed in `3a02f26` (`src/lib/config.mjs:151-155`), not uncommitted.
- **Requirement:** accurate (BR4, decision 52, BP:191; 9.3, BP:994).
- **Fix:** right. Order: properties, segments, creates workflow (Entered = Yes, no CR ID, created after the cutover date, PKG:815), promote workflow built but OFF until PT-46 and PW-FILTER are done, then the Azure settings (PT-42). Note TRG-084 is BLOCKED because the creates workflow is not built in the sandbox (apply-recheck-2-log, X-3); building it in the sandbox first also serves Ruling A.
- **Before cutover:** yes (the production guard refuses any other name, so nothing runs without it).

### PD3 Sensitive Case properties
- **Verdict:** CONFIRMED-OPEN. BP:1080 (before-deploy item 3): 8 mapped Case properties are `sensitive` in production only; no record of the Case GET having been run (searched the folder and N).
- **Fix:** right. Two precisions: run it with the **same private-app token the production Function will use** (a sensitive property is returned only if that token holds the sensitive-data read scope; if it does not, the property is left out and every Case run ends `HUBSPOT_PROPERTY_MISSING`); print key presence only, never values.
- **Before cutover:** yes.
- **Who / next:** testing chat, through the guarded GET script. Read-only production reads need no ask since 2026-11-20 (memory "HubSpot production reads allowed"), so this can run now. If the token is not yet the production Function's token, Zeke confirms which token it is.

### PD6 Production workflow triggers
- **Verdict:** CONFIRMED-OPEN; priority overstated. Decision 51 (BP:190): triggers are Zeke's, and R-36 is accepted ("the hourly poller and the daily sweep still queue the record"). The poller searches by `hs_lastmodifieddate` on both gate branches (`src/workflows/intakePollerWorkflow.mjs:198-210`), so a missing trigger means up to one hour of delay, not a lost change.
- **Fix:** because production workflows are copied from the sandbox (Ruling A), fix the sandbox trigger list first (O-70 b: it still triggers on two retired properties and lacks six, BP:1067), then copy. Zeke's "done / Workflow trigger lists (slices 2, 4, 5, 6, 7)" (prod-reads-output:5) does not say which portal; assume sandbox lists, not production.
- **Before cutover:** no (do it in the same sitting as PD2).

### PT-12 Relay the build chat's pass C points
- **Verdict:** DUPLICATE of PD1. The pass C result is on record: "No blocker. The four Case properties are 404 in production, so the production deploy must wait for them (R-45)" (WAVE-2-LOG:229); the other pass C point (`referral_other` not a property sync) is WAVE-2-LOG:254 / O-70 a, carried into PD1 (Q8).
- **Before cutover:** no. Close.

### PT-21 Decided items still need their step-level go-ahead
- **Verdict:** STALE-OR-WRONG as a tracker item. It is a standing rule (memory and HO:68-74), not a deliverable. Its parts are tracked elsewhere: Google Doc writes are O-34; Azure writes are PT-42 / PT-43 and the RUN-RETEST steps; the commit (20) is done (`3a02f26`, `fcb300e`).
- **Needs Zeke's decision:** no (each go-ahead is asked at its step).
- **Before cutover:** no. Close.

### PT-36 Care Coordinator status rules labelled "Proposed"
- **Verdict:** ALREADY-DONE (decided). The rules were applied under Zeke's closing sentence "On the remaining open items, apply your recommendation" (PKG:94) and recorded as P16 (RA:447); decision 64 (BP:203) builds exactly ready / no_owner / anything else. Zeke's "Yes, all three" covers "138851 is not omitted" (RA:465).
- **Before cutover:** no. Only the guide label changes ("11/24, applied under Zeke's closing sentence"), in the O-34 batch.

### PT-37 Guide index fixes and master rows not drafted
- **Verdict:** CONFIRMED-OPEN (documentation only; PTC:67).
- **Before cutover:** no. It changes no record. Fold into the O-34 batch or drop with a reason.

### PT-42 Cutover Azure settings list
- **Verdict:** CONFIRMED-OPEN. A good base already exists: RG section E (RG:260+) lists the production settings, the scope check and the "same Function App" question.
- **Fix:** write one list from RG section E and add what PT-42 leaves out: `HUBSPOT_PORTAL_ID` = 50317927 with the production token (with the sensitive read scope, PD3) and the production app's `HUBSPOT_WEBHOOK_CLIENT_SECRET` and `HUBSPOT_WEBHOOK_URI` (README:86, 102-103); `ALLOW_EMPLOYEE_CREATE` = true and `PUT_ONLY_MODE` = false, without which every employee create is blocked (`src/lib/config.mjs:297-307`; only tracker item D-2 mentions them, for the sandbox); `INCLUDE_TEST_RECORDS` absent; `SYNC_RECORD_GATE_PROPERTY` removed or never `none`; the object-type settings absent or equal to production (`src/lib/config.mjs:142-190`); queues empty and dead letters purged; poller schedule hourly (decision 37, BP:176).
- **Before cutover:** yes (a wrong gate name fails every run by design, BP:191).
- **Who / next:** testing chat writes the list; Zeke approves each line; Q9 settles which Function App.

### PT-43 Alerts for the unattended phase one
- **Verdict:** CONFIRMED-OPEN. BP:998 (9.7) names "the alert with Danny or a shared inbox added"; RG lists the same (action group `uca-sync-deadletter-owners`).
- **Fix:** minimal and right: an email receiver on the dead-letter alert and a log alert on "Intake poller failed". The daily call-count alarm (O-62 item 19) is a separate item.
- **Before cutover:** yes for the two alerts (without them a failing poller or a dead-lettered record alerts nobody).
- **Who / next:** Zeke, Q6; then an Azure write on his word.

### PT-45 Production association limits and pipelines
- **Verdict:** STALE-OR-WRONG. "Not read since October" is out of date: production association labels and pipelines were read on 2026-11-24 (requirements-review-2026-11-24/prod-reads-output-2026-11-24.md:7-48). The data sweep found at most one BCBA per role per Case in production (G3:33-36, V20). The limit itself is not needed: the code reads every association and handles two Supervising BCBAs (rule 7, decision 61, BP:200), so the limit cannot change what is sent.
- **Before cutover:** no. Close.

### PT-46 Link-property history check
- **Verdict:** CONFIRMED-OPEN. Decided (P11, RA:442; BP:994 "run the read-only link-property history check").
- **Fix:** right. Run it after the production promote lists are built and before they are turned on. With PW-FILTER's date filter its importance drops, but it is decided and cheap.
- **Before cutover:** yes (cheap, read-only).

### PT-51 Sandbox-to-production deploy checklist
- **Verdict:** CONFIRMED-OPEN, partly done in code. The code already refuses sandbox object-type IDs on the production portal (`src/lib/config.mjs:119-138`, `160-190`) and any gate name other than the two production names (`:151-155`). What no code checks: HubSpot assets copied from the sandbox can carry sandbox filters (the sandbox webhook workflows filter on `sandbox_test_field`, PROMOTE-WORKFLOW-PROMPT:159), sandbox segment or list IDs, and the sandbox webhook secret.
- **Fix:** one checklist line per copied asset (workflow: trigger list, enrolment filter on the production segments, webhook URL; list: filters; property: type and options), merged with PT-42 into one cutover sheet.
- **Before cutover:** yes.

### PT-52 Confirm the CentralReach API user sees new clients
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE. The integration reads only contacts it created in phase one, and the API user already sees what it creates: "The 36 'Azure Test' clients it created are in the CR list" and no call has answered 403 (CR-API-USER-ACCESS-REQUEST-2026-11-23.md:47); test client 5384589 was created and then read and updated many times today (LCR:47-65). Auto-connect matters for contacts created by staff, which is phase two.
- **Assumption:** production uses the same CentralReach credentials as the retest. If Danny's dedicated API user is new and not yet the one in Azure, the retest S0 to S11 with that user proves it.
- **Before cutover:** no.

### PW-FILTER Safer production promote list filter
- **Verdict:** CONFIRMED-OPEN. PROMOTE-WORKFLOW-PROMPT:187-191 (consequence 2): "Recommended: add a list filter (created after the cutover date, or updates not already true) ... Zeke's decision."
- **Requirement:** accurate (Ruling B; P09 RA:440 "promote after create fires only on the integration's own CR ID and link write").
- **Fix:** the tracker's two filters are not equal. "Updates not already true" does **not** stop the mistake it targets: a phase two record whose creates box is ticked by mistake has updates blank, so it would still enrol. "Create date after the cutover date" does stop it, and it matches the creates workflow (PKG:815; assumption 47, PKG:1052). Recommended: both, with the date filter as the one that matters.
- **Before cutover:** yes.
- **Who / next:** Zeke, Q7; then the sandbox lists get the same filter so Ruling A copies them.

### R-1 Census so no existing person gets a duplicate
- **Verdict:** CONFIRMED-OPEN, fix adjusted. BP:191 (decision 52, known effects): "ticking the creates box on a person already in CentralReach whose HubSpot CR ID is blank makes a duplicate". The code's lookup protects only people whose Workday ID is in CentralReach (decision 5, BP:144); the 181 BT/RBTs and 11 BCBAs found by email or name only are not protected (PTC:42).
- **Fix:** a census "at cutover" finds nothing, because `centralreach_creates_only` is brand new and blank on every record that day. The risk starts after cutover, from a hand tick. Better: (a) a standing production list "creates true AND create date before the cutover date", which must stay empty, checked daily in week one with the failures view; (b) Danny tells staff: the creates box is ticked only by the workflow; never tick it by hand.
- **Before cutover:** yes (the list and the staff message; both cheap).

### R-2 Duplicate client from a Case without a Client ID
- **Verdict:** CONFIRMED-OPEN, fix adjusted. Decisions 18 and 20 (BP:157, 159). The client lookup finds only clients whose External System ID is the Case ID, so a client staff made by hand is not found.
- **Fix:** "the segment and the 9.5 list" is the phase two route (9.5 is about existing clients, BP:996). For phase one the guards are the creates workflow's date filter and a staff rule: from cutover, no CentralReach client is made by hand for a Case created after cutover.
- **Before cutover:** yes, as the same staff message as R-1.

### R-10 "RBT CO" wording
- **Verdict:** CONFIRMED-OPEN, narrow. The Colorado-only form is decided: question 15 "CLOSED 11/24 as recommended" (00-MASTER:677, P25 RA:456). What is left is a person in Colorado and New Jersey but not New York: the code gives `RBT CO` (`src/lib/centralReachClient.mjs:35, 46`), decision 17 says New Jersey uses the New York form (BP:156). The form is create-only.
- **Fix:** keep the code's rule (CentralReach has no New Jersey form; Colorado is the distinguishing state) and state it in guide insert N-12.
- **Before cutover:** no.
- **Who / next:** Zeke, Q3.

### RUN-RETEST Sandbox retest S0 to S11
- **Verdict:** CONFIRMED-OPEN. The second re-check fix is applied (`apply-recheck-2-log-2026-11-24.md` exists, 221 lines), but HO:37 requires a third independent confirmation before "0 gaps" is reported; no such file exists yet.
- **Requirement:** accurate (memory gate "E2E test must cover every requirement"; HO:86).
- **Fix:** right. Order: SG-1/SG-2 built and reviewed, deploy with the poller off, third confirmation, Zeke approves the exceptions list (354 lines by class, HO:37) and the BLOCKED lines, then S0 to S11 with each Azure step on his word.
- **Before cutover:** yes.
- **Needs Zeke:** yes, but per step (deploy, poller on, exceptions approval), not a single question now.

### SG-1 Restore after a failed client read
- **Verdict:** CONFIRMED-OPEN. The restore keys on a code list (`src/workflows/clientSyncWorkflow.mjs:117-123`, used at `:770-773`). A client GET that fails on a 5xx, timeout or token error throws without `CR_CLIENT_READ_FAILED` (that code is set only for an unreadable answer, `src/lib/centralReachClient.mjs:505-506`), so the in-progress hashes are kept as if written. BC2:200.
- **Fix:** right and small (flag `crWriteNotSent` on any error before the first PUT/POST; restore on the flag; the 503 test).
- **Before cutover:** yes, for sequencing: it is a code change, so it must land before the retest deploy, or the retest proves code that then changes. The harm itself is narrow (a metadata DELETE of a value staff typed in CentralReach, after a failed read and a later blank in HubSpot).
- **Who / next:** fresh builder chat, best model, independent review (HO:57, 64).

### SG-2 Half of the client restore has no test
- **Verdict:** CONFIRMED-OPEN. No test references `inProgressAsBefore` (grep of `src/tests`), and BC2:201 records four surviving mutations.
- **Before cutover:** no on its own; bundle with SG-1 (tests only).

### V12 Availability text
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE. Decision 54 (BP:193) is Zeke's ("yes"): send the text of `finalized_client_service_hours_post_assessment`. Reading CentralReach's current values only tells what an update would overwrite on existing clients. A new client has no value to compare.
- **Before cutover:** no. Move to the phase two read list.

### V24 Outgoing BT and On Leave, BT side
- **Verdict:** NOT-NEEDED-FOR-PHASE-ONE. The rules are Zeke's ("these rules are rig", P23 RA:454; decision 55). The read checks existing Cases' data, which is phase two; a new Case is sent from its own associations.
- **Before cutover:** no. Accept, or read with phase two.

### X-7 Short stale-echo window
- **Verdict:** CONFIRMED-OPEN (awaiting acceptance). BC2:45 records it as "Accepted" but names Zeke as the one to accept; no words of his are on record.
- **Fix:** accept. Closing the window would need a re-read and compare right before the PUT (more calls, still racy).
- **Before cutover:** no.
- **Who / next:** Zeke, Q1.

## 4. Questions for Zeke

Shortest first. Group A can be answered in one line ("A: yes to all").

**Group A: accept as built for phase one (no build change)**
1. **X-7:** Accept that a CentralReach edit made in the ~10 seconds between our read and our update is overwritten? **Recommended: yes.** It is far safer than the old update that blanked those fields, and the window is seconds.
2. **O-69:** Send the two allergy texts "Not sure" and "unknown" (and "NKA") as typed? **Recommended: yes.** Two existing Cases, both outside phase one; a code change is not worth it now.
3. **R-10:** A BT/RBT working in Colorado and New Jersey (not New York) is created with the "RBT CO" form. Keep? **Recommended: yes.** New Jersey has no form of its own; the form is set only at create.
4. **O-67:** For phase one, send the service address line 1 as built, and set cleanup rules with the phase two review? **Recommended: yes.** It is staff-typed text, not a wrong record; the CentralReach read needed to choose rules is phase two.
5. **O-68:** For phase one, send the physician name as stored (a ", MD" stays), and decide with the phase two review? **Recommended: yes.** Stripping it is a late code change for display text only.

**Group B: production setup**
6. **PT-43:** Who gets the dead-letter and poller-failure alert emails? **Recommended: Danny plus a shared United Care inbox (and you).** Phase one runs unattended; today the alert reaches only the subscription Owner role.
7. **PW-FILTER:** Add "create date after the cutover date" (same date as the creates workflow) to each production promote list? **Recommended: yes.** "Updates not true" alone does not stop an old record whose creates box is ticked by mistake.
8. **PD1:** Create `referral_other` in production as a property sync (as decided 11/23) rather than plain text like the sandbox? **Recommended: property sync, and fix the sandbox first.** Ruling A copies the sandbox, which currently has the wrong type. (If the Contact has no source property for it, plain text is the fallback; the code reads either.)
9. **PT-42:** Does production run on the same Function App as the sandbox (`centralreachserverless`), switched at cutover? **Recommended: yes, the same app, switched only after the retest sign-off.** One app is simpler; the cost is that sandbox testing stops at the switch, and the RG check that Cosmos keys carry the portal ID must pass first.

## 5. Items that can be closed now

| id | Evidence |
|---|---|
| O-71 | Zeke: "A blank date sends 2000-01-01 - this is correct" (BP:1055); "we will always need these records to contain the placeholder value until it clarifies how they handle this" (PKG:108) |
| O-73 | Client lists and latitude/longitude pass on the build's echo, "No build change is needed for clients" (LCR:21-25, 29); pay lists live on NL-f |
| O-74 | `npiNumber` 10 digits on all 6 filled reads; no `social` / `taxid` key (LC123:59, 136) |
| OI-1.8 | Superseded by Ruling B (PKG:92); TRG-285 "Likely settled by Ruling B" (00-MASTER:985); record it, no question |
| OI-3a | Create signal decided (BP:147 decision 8; PKG:115); the other questions are phase two (OPEN-ITEMS:121-123) |
| OI-3b | Funding labels not sent (BP:154); physician pair decided (BP:171); `insurance_id_3` = O-19; Case History Log optional (BP:1004) |
| PT-12 | Pass C point recorded (WAVE-2-LOG:229) and carried by PD1 |
| PT-21 | Standing rule; parts tracked by O-34, PT-42, PT-43; commit done (`3a02f26`, `fcb300e`) |
| PT-36 | Applied under Zeke's closing sentence (PKG:94, RA:447); code matches decision 64 (BP:203). Guide label only |
| PT-45 | Labels and pipelines read 2026-11-24 (prod-reads-output:7-48); limit does not affect what the code sends (G3:33-36; decision 61) |
| PT-52 (for phase one) | API user sees what it creates (CR-API-USER-ACCESS-REQUEST:47; LCR:47-65); re-open for phase two |
| V12, V24 | Phase two reads only (decisions 54, 55) |

Also: OI-2's owners-scope and personal-email rows can be struck (decisions 39 and 50).

## 6. Launch risks not on the tracker

1. **Records created before the cutover date are never created by the integration.** The creates workflow ticks only records whose HubSpot create date is after cutover (PKG:815, 822; assumption 47, PKG:1052). A Case (a deal) is created at intake, often weeks before Entered in CentralReach = Yes; the same holds for staff records in onboarding. So for the first weeks phase one may create very few records, and every in-flight Case and new hire still has to be made in CentralReach by hand. If someone later ticks the creates box on one of those records after staff made it by hand, it is a duplicate (R-1, R-2). Not on the tracker (searched: "created before", "in-flight", "hand-creat"). Suggested question for Zeke: "For records created in HubSpot before cutover that reach Entered = Yes after it, do staff keep creating them by hand in CentralReach?" Recommended: yes, as D18 c says (PKG:820), and tell United Care in the same message as R-1.
2. **No staff process rule is on the tracker.** Phase one is safe from duplicates only if staff stop hand-creating, in CentralReach, the records the integration now creates (R-1, R-2, OI-3a row 18's premise, "now that staff no longer create employees in CR by hand"). One message from Danny to staff before cutover covers it.
3. **Production employee creates stay blocked unless two settings are set on purpose.** `ALLOW_EMPLOYEE_CREATE` = true and `PUT_ONLY_MODE` = false are required on every portal (`src/lib/config.mjs:297-307`); the tracker has them only on D-2 (sandbox deploy), not in PT-42.
4. **Production HubSpot app credentials and scopes are not a tracker item.** The Function needs the production private-app token with the sensitive-data read scope (PD3), the `account-info` read that the F-3 check calls (RG:271: "without it every run fails"), and the production app's webhook client secret and URI (README:102-103). Only RG section E lists them.
5. **Which Function App serves production, and whether sandbox state can leak into it.** RG E item 6 asks to check "whether production uses the same Function App" and that "Cosmos keys carry the portal ID"; neither is on the tracker (searched "same Function App", "Cosmos"). Q9.
6. **The production coordinator workflow.** PD1 creates the properties, but the workflow that fills `coordinator_export_status` and the two names is also sandbox-only; without it Care Coordinator (C10) is never sent for new Cases (safe, but the requirement is unmet). Covered in principle by Ruling A; worth one checklist line on PT-51.

Assumptions in this review: the production portal has not changed since the reads of 2026-11-24; nothing was built in production HubSpot or Azure since HO's 22:30 snapshot (no record says otherwise); the 2026-11-24 counts are current.
