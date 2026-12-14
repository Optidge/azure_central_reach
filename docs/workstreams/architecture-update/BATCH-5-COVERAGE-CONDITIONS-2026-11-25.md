# Batch 5: coverage conditions for the sandbox retest (2026-11-25)

**What this sheet is.** Before the retest starts, you approve which guide requirement lines are proven by a live sandbox test and which are accepted as exceptions. The source is `sandbox-coverage-ledger-2026-11-24.md`: 1,282 lines, one per guide requirement. This sheet turns it into yes/no decisions.

**What was checked.** The class totals below were counted from the ledger rows by script on 2026-11-25. They match the ledger's own Totals table. Nothing was run live. The old summary in `QUESTIONS-FOR-ZEKE-2026-11-25.md` batch 5 ("155 / 33 / 32 / 20 / 7") is out of date. Today's build moved some lines (see section 1).

**Plain terms used here.**
- **Line:** one guide requirement, with an ID such as OBJ-018.
- **Live test:** a real run in the HubSpot sandbox (portal 52311591) that calls CentralReach, with the result checked.
- **Offline test:** an automated test on the code only. No HubSpot or CentralReach call.
- **Webhook / poller:** the two ways a HubSpot change reaches Azure. The webhook fires on the edit. The poller looks for changes on a timer.

---

## 1. The classes, with the approval asked

| Class | Lines | What it means | Two real examples | Approval asked |
|---|---|---|---|---|
| **COVERED** | 900 | A sandbox row proves the line in every state (NY, CO, NJ) and on both paths (webhook and poller), or the cell says why the state or path does not apply (section 3). | OBJ-018: every BCBA run uses the sandbox BCBA object `2-72890322`. BCBA-005: a BCBA with "Entered in CentralReach" not Yes is skipped with no CentralReach call. | Approve the two conventions in section 3 and the old-build cells in section 4. Nothing else for this class. |
| **OFFLINE-ONLY** | 156 | The sandbox cannot set the case up (or it is a production ID). A named offline test proves the code. | OBJ-017: production BCBA object ID `2-48354212`; held per portal, set at cutover, proven by an offline test. CASE-003: the contact form is never sent on a client update; an offline test checks the request body. | "Accept as not live-tested because the sandbox cannot create the situation, and a named offline test proves the code." |
| **PRODUCTION-ONLY** | 33 | Only the production portal or the production CentralReach account can show it. A cutover check is named. | API-002: production uses its own private app token. CASE-047: sensitive Case properties need the sensitive-read scope; the sandbox has no sensitive tier. | "Accept as not live-tested because the sandbox does not hold it, and a cutover-day check proves it." |
| **PHASE-TWO** | 20 | Concerns records that already exist. Production phase one creates records only. Phase two reviews existing records. | CASE-025: the 475 existing production Cases sync on the first run without the box ticked. BCBA-045: an employee already in CentralReach with no HubSpot record. | "Accept as not live-tested because phase one touches no existing record. Phase two readiness decides." |
| **DEFERRED** | 23 | Waits on New Mexico / Virginia work, optional items, or a dated item. No behaviour is built. | BCBA-L03: New Mexico and Virginia labels (not used yet). OBJ-036: production Case History Log (optional, "not part of the map"). | "Accept as not live-tested because the client does not use it yet." |
| **RETIRED** | 108 | The guide line was replaced by a later decision. Nothing to test. | OBJ-016: pipeline stage IDs are reference only, labels read `staffing_status`. CLB-001: "hold label go-live until the vendor confirms the six labels" was overtaken on 11/14 and 11/18. | "Accept as not tested because a later decision replaced the line." |
| **DOCUMENTATION** | 7 | No behaviour to test. Waits only on a guide write. | RD-002: the guide's shaded rows need a decision (shading lost in the text copy). BT-145: does anything read the temporary External System ID (answered "nothing reads it"; guide not updated). | "Accept as not tested because it is a guide edit, not a behaviour." |
| **BLOCKED** | 35 | A test is planned but something stops it. | TRG-168: a HubSpot failures report that is not built yet. CLB-039: the 1 PM staffing-status flip. | Not an exception to accept. See section 2: 15 are now unblocked by your decisions; 20 still need action or a ruling. |
| **ACCEPTED-UNTESTED** | 0 | A closed question that accepts no test. | none | None. |
| **GAP-OPEN** | 0 | A line with no test and no reason. | none | None. |
| **Total** | **1,282** | | | |

**What moved today (build chat 3 and test-side update).** 16 lines changed class: 13 more COVERED (CASE-070, BCBA-137, BCBA-140b, LBL-027 to LBL-033, LBL-035, TRG-243, TRG-245), 2 more OFFLINE-ONLY (CLB-160, TRG-297), 1 more RETIRED (BCBA-184). The BLOCKED count fell from 41 to 35 and DEFERRED from 32 to 23.

---

## 2. The 35 BLOCKED lines, by cause

"Unblocked" here means a decision you made today removes the reason. The ledger lines still read BLOCKED until the testing chat re-points them to the runnable rows. Where I rely on a reading of your words rather than your explicit yes, I say so.

| # | Cause | Lines | What unblocks it | Owner | Unblocked today? |
|---|---|---|---|---|---|
| A | **United Care answers** (9): alert timing and similar questions not answered by the client | BCBA-058, BCBA-059, BCBA-112, BCBA-194, BT-086, BT-143, CLB-050, TRG-019, TRG-065 | United Care answers the nine open questions. The code behaves as built meanwhile; none of them changes a new record. | United Care (you send; question 29) | **No (0 of 9)** |
| B | **HubSpot failures reports and waiting views not built** (6) | BT-153, TRG-168, TRG-169a, TRG-169b, TRG-169c, TRG-170 | You build the reports and views in the HubSpot sandbox (N6, P-12), before the retest step that reads them. | Zeke | **No (0 of 6)**. Today's alert-email decision covers email only, not these reports. |
| C | **Forced-failure test and email receiver** (8) | API-033, CASE-198, BT-138, TRG-171, TRG-295, TRG-296, TRG-321, TRG-330 | A method to force a failure, plus an email receiver set up in Azure (step S0-D, an Azure write on your word at that step). | Zeke (method decided today), testing chat (runs it) | **Yes, 8 of 8, in principle.** You accepted removing all labels on test employee 5385357 (my reading, not an explicit yes) and chose your own address for alert emails in the sandbox. That method is stated for TRG-321 and TRG-330. I assume the other six use the same forced-failure method; confirm. S0-D still needs your word at the step. |
| D | **Item 13 not built** (1): one JSON line per log call | GC-059 | You say yes to build item 13, then the build chat builds it. | Zeke, then build chat | **No.** The recommendation (question 31) is to build it after phase one. That would make this line "after cutover". |
| E | **1 PM flip** (4): staffing status changes to Staffed 97153 at 1 PM | CLB-039, TRG-161, TRG-202, TRG-274 | Either the sandbox 1 PM workflow runs and the start-date property name is known, or the hand-set step is accepted. | Zeke | **Yes, 4 of 4**, by the hand-set step (my reading of your words; step S4 on the CO and NJ Cases: "97151 Services" to "Staffed 97153", expect label 1156746). The test workflow copy is ON. The start-date property name is still not stated. The hand-set step proves the label result, not the 1 PM scheduled run itself. |
| F | **BT/RBT active-case count** (1): the automation leg only | BT-151 | The "BT - Active Cases Sync" workflow enrolment fixed in the sandbox (P-7), or the hand-set fallback approved (the line then stays an exception). | Zeke (HubSpot sandbox) | **Not confirmed.** The questions file lists P-7 as decided, but I found no wording on what was decided. Ledger still BLOCKED. |
| G | **Open decisions** (3) | TRG-285, TRG-322, TRG-323 | TRG-323: whether the daily sweep skips records in error. TRG-322: a research task. TRG-285: who authorises the production rollout. | Zeke | **1 of 3.** TRG-323 is decided ("No, the sweep does not skip records in error"). TRG-322 and TRG-285 are not. |
| H | **Payor-status workflow in the sandbox** (1) | LBL-082 | You say whether the workflow is in sandbox 52311591. | Zeke | **Yes.** You said it is ON. The built code now reads the three per-state label fields. |
| I | **BT/RBT personal email field** (1) | BT-146 | United Care says where the personal email lives. | United Care | **No.** |
| J | **Creates workflow not built in the sandbox** (1) | TRG-084 | You approved building it in the sandbox with a script you run (question 20: yes); the retest step S3c then proves it. | Zeke runs the script; testing chat proves it | **Yes, by decision.** Still open until the workflow exists and its test passes. |
| | **Total** | **35** | | | **15 unblocked by decision (A 0, B 0, C 8, D 0, E 4, F 0, G 1, H 1, I 0, J 1); 20 not.** Of the 15, 9 rest on explicit decisions or a plain reading (E 4, TRG-321, TRG-330, G, H, J) and 6 (the rest of C) rest on my assumption that they share the forced-failure method. |

Not tied to any BLOCKED line: NJ options Aetna and Cigna added, Care Coordinator built, and BL6 built. They are retest set-up. They changed 16 lines to COVERED, OFFLINE-ONLY or RETIRED (section 1).

**What you are asked to approve:** that the 20 still-blocked lines stay open, each with its owner above, and that each one is closed before the final sign-off by either a test or a named exception. Recommended handling for the 20:
- A (9) and I (1): accept as "built behaviour accepted meanwhile; not an end-to-end gap" until United Care answers.
- B (6): you build the views; they are cheap and run in S7.
- D (1): accept as "after phase one".
- F (1): accept as a hand-set fallback if the enrolment cannot be fixed in the sandbox (the ledger already says it then becomes PRODUCTION-ONLY).
- G (2): decide.

---

## 3. The two conventions

### 3a. "Not state-dependent" (607 COVERED lines; 14 more on BLOCKED lines)

**Meaning.** A line shows the sandbox row that proves it once, in the NY column, and writes "not state-dependent: <row>" there. The CO and NJ cells hold "—". The claim: the code runs the same way in New York, Colorado and New Jersey, so one proof stands for all three.

**What you approve.** That one live row is enough for these lines, because the rule does not read the state. If a line did depend on state (a label by state, a state-specific field), it would carry its own CO and NJ rows instead.

Samples:
- **TRG-025.** The final test plan is written and agreed before testing. Cell: `not state-dependent: SU-1`. Both path cells say "path n/a: process step". It is a set-up step, not a run.
- **OBJ-018.** Every BCBA run uses the sandbox BCBA object `2-72890322`. NY cell: `not state-dependent: R1-2` (the 2026-11-23 run). The webhook and poller cells hold creates in every state (R1c-2, R2-2, R3b-2, R2b-2, R1b-2, R3-3).
- **BT-097.** A linked update with a blank core field clears it only if the integration wrote it before, otherwise it sends back CentralReach's value. NY cell: `not state-dependent: R3-19, R3-9, U-02, U2-5`. The rule reads no state.

### 3b. "Path n/a" (119 COVERED lines, 142 cells; 150 cells over all classes)

**Meaning.** Each line has a Webhook cell and a Poller cell. "Path n/a: <reason>" means the requirement applies to only one path (or to neither), so no live test on the other path is possible. The reason is written in the cell.

**What you approve.** That each stated reason is true, so no live test is owed on that path.

Samples:
- **TRG-138.** The sandbox BT/RBT refresh workflow covers the mapped fields. The webhook cell lists rows. The Poller cell says "path n/a: requirement is the webhook trigger list". The poller reads no trigger list.
- **TRG-257.** The webhook endpoint address. The webhook cell is U-01. The Poller cell says "path n/a: webhook endpoint". The poller does not use the endpoint.
- **CASE-193.** A Case update by the Deal webhook. The webhook cell lists U-01, R2-23a, R3-13a. The Poller cell says "path n/a: webhook delivery rule (poller update is CASE-195)". The poller version is a separate line.

Note on count: the ledger text says "about 120 cells". The actual figure is 119 lines (142 cells) among COVERED lines.

---

## 4. Cells that cite 2026-11-23 old-build runs

**What this is.** The retest runs on the new build. Re-check 3 found 45 cells (on 39 lines) that still cite only a 2026-11-23 run (R1-1, R1-2, R1-3, R4-1, R4-2, or a BR rule row). In each, the code those cells rely on was judged **unchanged** between the old build and the build now pending. Every one of these lines also has pending-build rows in its other cells, and each has a pending-build row named in `sandbox-coverage-recheck-3-2026-11-24.md` that could be cited instead.

- **28 cells on 27 lines** cite a real 2026-11-23 run (R1-n, R4-n): BT-062, BT-063, CASE-020, CLB-022, CLB-040, CLB-121, LBL-016, LBL-020, LBL-038 (CO and NJ), LBL-042, LBL-083, OBJ-001, OBJ-003, OBJ-004, OBJ-007, OBJ-018, OBJ-020, OBJ-024, OBJ-026, TRG-003, TRG-012, TRG-013, TRG-150, TRG-249, TRG-252, TRG-255, TRG-265.
- **17 cells on 12 lines** cite a BR rule row that runs again on the pending build, so they are not old-build in practice: BT-002, CLB-114, CLB-116, TRG-005, TRG-006, TRG-007, TRG-116, TRG-234, TRG-253, TRG-256, TRG-311, TRG-319.

Samples:
- **OBJ-001** (NY): "the Deal object type `0-3` is the same in every portal." Cites R1-1. Pending-build rows exist: R1c-1, R2-1, R3b-1 and others.
- **TRG-150** (NY): "the workflow calls the endpoint when Entered = Yes." Cites R1-1. Pending-build rows: R1c-1, R2-1, R3b-1.
- **LBL-016** (CO): "Assign NJ gives the BCBA LBA NJ label 1124245." Cites R1-2. Pending-build rows: BL4, R1c-2, R3b-2.

### Did today's build change code these cells rely on?

Basis: the file list in `build-chat-3-handover-2026-11-25.md` section 5 and what each item changed. I did not re-run a code diff. This is a file-and-function reading.

Today's build changed: the sweep retry cap (retry.mjs, queueRetry.mjs, both workflows), the client create/update error flag (SG-1, centralReachClient.mjs), the Care Coordinator field on the Case and the BCBA (new careCoordinator.mjs; Case and BCBA payload builders), the BCBA credential labels (BL6), and the fresh label read (R-6, `readContactLabelIds`).

| Group | Cells | What it relies on | Verdict |
|---|---|---|---|
| **Label cells** | 11 cells on 10 lines: CLB-022 (NJ), CLB-040 (NJ), CLB-121 (NY), LBL-016 (CO), LBL-020 (NJ), LBL-038 (CO, NJ), LBL-042 (CO), LBL-083 (NY), CLB-114 (NY), CLB-116 (NY). The first nine cells, on eight lines, cite real 2026-11-23 runs. CLB-114 and CLB-116 cite BR19. | The label read and label POST. R-6 changed every label read (headers and a throwaway value). BL6 changed which BCBA labels are sent. | **Can no longer be called "code unchanged".** Re-cite them to pending-build rows. Pending-build rows exist: BL4, BL7, B10, U-01, U-05, U-43, G-2, R1F-5, R3-13d, CL4, R2-10. The new rows B11-x, BL6-U1/U2 and R6-1 also touch labels. |
| **Create-run cells** (IDs, object types, associations, trigger fires, gate) | 19 cells on 19 lines (the real-run cells that are not labels) | Object type IDs, the Deal and BCBA objects, the trigger firing, the gate | **Still "code unchanged" for the point cited.** The create code was edited (SG-1 flag, Care Coordinator field), but none of these lines depends on the edited behaviour. |
| **BR duplicate-signal and skip rows** | 15 cells on 10 lines: BT-002, TRG-005, TRG-006, TRG-007, TRG-116, TRG-234, TRG-253, TRG-256, TRG-311, TRG-319 | Duplicate-signal and skip logic, which today's build did not touch. The two workflow files were edited for the retry cap only. | **Still "code unchanged".** These rows run again on the pending build anyway. |

(11 label cells + 19 create-run cells + 15 BR cells = 45.)

**Lines that can no longer be called "code unchanged": 10** (the label lines above). Those 10 lines already have pending-build rows, so none is a gap. They just must not be approved under the "old build, code unchanged" label.

### The options

| Option | What it does | Extra CentralReach calls and time |
|---|---|---|
| **A. Accept as "previous build, code unchanged"** | Keep the old-run citation. Approve it for the 34 cells where code is unchanged. | None. Not allowed for the 11 label cells. |
| **B. Re-cite to the pending-build rows** (recommended) | An offline edit of the ledger. Each cell names a pending-build row from the re-check 3 per-cell list. The line is then proven only by the retest run. | **None.** The pending-build rows are already in the run sheet. The files give no per-cell figure because none is needed. |
| **C. Re-run the old rows live** | Re-run R1-1, R1-2, R1-3, R4-1, R4-2 as extra creates on the new build. | The files give **no figure for this**. Whole-retest figures for scale: 33 pushes, about 1,935 CentralReach calls, about 12.25 hours, 18 new CentralReach records. Option C adds creates on top. Not recommended: every cell already has a pending-build row. |

---

## 5. Decisions asked

| # | Decision | Recommended | Reason |
|---|---|---|---|
| 1 | Accept OFFLINE-ONLY (156) as not live-tested, each with its named offline test. | Yes | The sandbox cannot create these cases. The code is covered by offline tests. |
| 2 | Accept PRODUCTION-ONLY (33) as not live-tested, each with its cutover check. | Yes | Only the production portal holds these. The checks are written into master 4.10 / 6.3. |
| 3 | Accept PHASE-TWO (20) as not live-tested. | Yes | Phase one creates records only. Existing records are decided at phase two. |
| 4 | Accept DEFERRED (23) as not live-tested. | Yes | The client does not use New Mexico or Virginia yet. The rest are optional items. |
| 5 | Accept RETIRED (108) as not tested. | Yes | A later decision replaced each line. |
| 6 | Accept DOCUMENTATION (7) as not tested. | Yes | They are guide writes, not behaviour. |
| 7 | Approve "not state-dependent" (607 lines): one live row proves all three states. | Yes | The rule does not read the state. A state-dependent line has its own CO and NJ rows. |
| 8 | Approve "path n/a" (119 lines, 142 cells): each stated reason is true. | Yes | Each reason is written in the cell and names a real limit of the path. |
| 9 | Old-build cells (45): choose option B (re-cite to pending-build rows) over A or C. | B | Costs no CentralReach calls. The 11 label cells cannot use A. |
| 10 | Confirm the "forced-failure" method for all 8 lines in group C (remove all labels on test employee 5385357, restore by hand), not only TRG-321 and TRG-330. | Yes | Removes 8 BLOCKED lines. I assumed the other six share the method. |
| 11 | Confirm the hand-set 1 PM step proves group E (4 lines), with the 1 PM scheduled run itself checked in the first production week. | Yes | The label result is proven. The scheduled trigger is not. The sweep catches a missed flip within a day. |
| 12 | Item 13 (one JSON line per log call, GC-059): after phase one. | After | It touches every log line just before cutover. GC-059 then becomes "after cutover". |
| 13 | Confirm what was decided for P-7 (BT-151), or approve the hand-set fallback. | Hand-set fallback | The ledger still reads BLOCKED and the questions file does not say what was decided. |
| 14 | Decide TRG-285 and TRG-322, or say "after cutover". | Decide | They are the only two BLOCKED lines with no owner action other than your ruling. |
| 15 | Send United Care the 9 open questions; accept built behaviour meanwhile (groups A and I, 10 lines). | Yes | None changes a new record. |
| 16 | Approve this class table as the coverage condition of the retest: 900 COVERED lines proven by live rows, every other line named above with its reason, none unexplained (GAP-OPEN 0). | Yes | Every line has a class and, where it is an exception, a named reason. |
