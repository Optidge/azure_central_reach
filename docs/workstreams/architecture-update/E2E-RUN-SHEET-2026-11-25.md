# E2E run sheet (2026-11-25): full sandbox end-to-end test, production configuration, fresh records

> **CUTOVER-DATE DEPENDENCY (read first).** The three creates workflows (Case 1936103707, BCBA 1936137336, BT/RBT 1936103012) were created to enrol records created **on or after 2026-11-26** (America/New_York). **Update 2026-11-25 (late): Zeke changed the "Create date" filter of all three to include 2026-11-25 ("For the cutover workflowsI've udpated the create date to include today."), so records created today enrol (G0-5 done by him; E1.1 prints the filter to confirm).** If the E2 records are created on any other day, the filter must include that day first.

> **Who runs commands.** Tester agents run every command (Zeke 2026-11-25: "Testers can run the commands"). **If the app refuses a credentialed script for an agent, the tester hands that exact command to Zeke and waits for the pasted output. No workaround.** Every command prints PASS / FAIL per requirement row, the record IDs it touched (and a clickable HubSpot link for every record it creates), and its CentralReach call count. It never prints a token, a settings value, an SSN value, an address or a real person's name.

> **Precedence.** Revision 6 (2026-12-11; items R6-1 to R6-7) wins over Revision 5. Revision 5 (2026-12-04; items R5-B, R5-C and the BT/RBT items) wins over Revision 4. Revision 4 wins over Revision 3, Revision 3 over Revision 2, and Revision 2 over the body. A body line that a revision replaces carries "[superseded by R4-n]".

## Revision 2 (2026-11-25, evening): what changed, for the re-check

Re-check only the parts below. Change log with every reviewer item answered: `E2E-PLAN-REVISION-2-LOG-2026-11-25.md`.

| # | Change | Why (Zeke's words or check item) | Where |
|---|---|---|---|
| R2-1 | **Create-path finding put first.** In the configuration on record, no webhook creates the record: the entry workflows trigger only on Entered, the creates box is ticked later by another workflow, and nothing re-triggers. The poller creates it (hourly in production) [2026-12-04: only as a backup, after the waiting time: R5-C5]. Prerequisite G0-7b added (a webhook trigger on the creates box) | "The only crate should come from the webhook." | section 2 (finding), G0-7b |
| R2-2 | **One webhook set per state** (NY-W 10, CO-W 8, NJ-W 6) [NY-W round 13, CO-W round 11: superseded by R5-C1] plus **NJ-B** (round 3, backup-path set). The P sets are gone. Each set also creates its **BT/RBT 2 as an RBT** | "The Poller is there for a backup check." | section 4 |
| R2-3 | **No workflow is ever switched off.** The poller-path proofs are made inside one forced window, **WH-503**: the webhook secret setting is removed, so every webhook answers 503 (HubSpot retries it later) and the 5-minute poller does the work [the three NJ-B creates only after their 10-minute wait: superseded by R5-C5, R5-B4]. This window carries the NJ-B backup creates, LV-29 [not run: R5-B5], the per-state missed-edit rows NYW-BK / COW-BK / NJW-BK, GS-1 (b), LV-37, the NY-WD checklist poller leg and the X07b-3b poller leg; after the restore, the retried webhooks prove TRG-273 | "Not webhook workflows should not ever be off"; "1. Tes" (forced failures: yes) | E5 |
| R2-4 | **Fresh records only.** No pre-existing record is used or touched. Negatives use fresh hand-made records, each used once. `sandbox_test_field` is never re-ticked after an untick | "fresh records only for today"; "1 NO" (re-tick) | E6 |
| R2-5 | **Poller at 5 minutes** from E5 to the end (off from the deploy until E5, so the E3-E4 creates and updates are unambiguously webhook runs). S8-4 (the hourly default) is observed only on Zeke's ruling | orchestrator, Zeke's 5 minutes | E0, E5, E8.4 |
| R2-6 | **Standing approval for the record writes**; every creation step prints the HubSpot links, collected into one list for Zeke | "I've approved. Just write them and return the links" | E2, E3, E5, E6 |
| R2-7 | The **R6-2 label gate** moves to the NY-W BT/RBT 1 after its create | fresh records only | E3.5 |
| R2-8 | New forced rows: **WH-503** (TRG-273) and **CR-400** (BCBA-150, BT-154, TRG-301) | "1. Tes" | E5, E3.4 |
| R2-9 | **B4 email mirror**: the real sandbox workflow; G0-13 is a hard prerequisite with a set-up step if it is missing | "2. Yes" | G0-13 |
| R2-10 | N6 views and item 19 (7 lines) are DEFERRED, "not built in phase one" | "3. after phase one" | ledger |
| R2-11 | Z5 accepted as an exception ("the workflow no longer performs a date flip"); the staffing rows are driven by stage moves only, never a hand-set value; the 05:00 leg is read after 10:15 UTC and only if G0-15 shows the Daily Counter Refresh (1925725367) changes `staffing_status` | "3. except as an exception"; check M2, M3, S6 | E5, E7, E9 |
| R2-12 | Independent check M1 to M11 and S1 to S10 applied (log has each) | `E2E-PLAN-INDEPENDENT-CHECK-2026-11-25.md` | throughout |

## Revision 3 (2026-11-25, late): step corrections from the script spec

The builder's seven stops are settled in `E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md` section 10. Where these lines differ from a step below, these lines win.

- **E4.4 (U1).** The value rules per field type are in spec 10.2.
  - `allergies` = Confirmed in every W set, with the explanation `unknown` / `Not sure` / `NKA`.
  - The Guardian state is not moved by U1, except NY-W (U-48).
  - The NY-W additions are the closed list of spec 10.4: owners → 167266469, the date-of-birth clears, U-48 with U-17, C24-F, X01-3 start date cleared, U-21b, U-22, U-19 stage move.
  - The credential lists after U1 are in spec 10.3.
  - U-33's date-of-birth leg runs on CO-W and NJ-W. [on the BT/RBT record since 2026-12-04; the Contact part is manual: superseded by R5-T3, R5-T4]
- **E7.1.** The four sub-pushes are exactly spec 10.5:
  - WD-3 flips the NY-W billing hold No → Yes while `waiting`. [`waiting` REMOVED 2026-12-04: superseded by R5-B8]
  - NJ-7 changes only the NJ-W BT/RBT 1 `location`.
  - CO-5 first sets Grad Permit.
  - U2-6 runs on the NJ-B Case.
  - U-48 is restored, then LV-40 NY.
- **E11.** E11.1 and E11.2 are each followed by a restore push (`E11-RESTORE-A`, `E11-RESTORE-B`) before E11.3. X01-1's Resigned moves are in E11-RESTORE-A.
- **U-14b.** [NY-W is round 13, so the 131308 value carries 13 where this line says 10: superseded by R5-C1] It expects 131308 = `Azure Test Supervising 10 BCBA`: the NY-W Case holds no 247 / 217 / 221 / 253 from E7.1 d until E12.1.
- **E12.2 and E12.3.** Their field lists are spec 10.6.
- **E13.** Five sub-pushes, a to e (spec 10.6):
  - X02-6 uses ZIP `07103`.
  - LV-39 expects StateProvince NY (NY-W) and CO (CO-W) from `location`.
- **E15.1.** Its field list is spec 10.6.
- **Pushes.** About 50, adding the two restore pushes and the E13 split.

## Revision 4 (2026-11-25, late): Zeke's late rulings and the second plan check

This block closes `E2E-PLAN-INDEPENDENT-CHECK-2-2026-11-25.md` items N1 to N10 and the should-fixes that are plan items. It matches the step names and command table of `build-chat-3-e2e-scripts-stops-2026-11-25.md`, section "E2E scripts: second build (Revision 3 + rulings)". **Where these lines differ from Revision 3, Revision 2 or a step below, these lines win.** Body lines they replace carry "[superseded by R4-n]".

Zeke is the client in this sheet. Only the sentences in quotation marks are his words. Lines marked "orchestrator's reading" or "orchestrator's ruling" are not his words.

**R4-1 (closes N1). No employee is created with a Workday ID.** [the `waiting` WAITING_FOR_WORKDAY_ID results and the Workday values: superseded by R5-B1, R5-B3]
- Zeke: "Do not create any employees with the Workday IDs. That is not how it will work in production."
- **What a create should produce:**
  - Every BCBA and BT/RBT create (set records and hand-made records): the employee exists in CentralReach with External System ID = the HubSpot record ID. HubSpot shows `waiting`, reason WAITING_FOR_WORKDAY_ID.
  - Every Case create: `success`.
- **Rows corrected** (each keeps the requirement rows it proves):
  - Section 4, Workday column:
    - NY-W: none at create; the BCBA gets 7741953 and BT/RBT 1 gets 6029417 by update at E4.5.
    - CO-W: none at create; the BCBA gets 3916582 and BT/RBT 1 gets 5729364 by update at E4.5.
    - NJ-W: none.
    - NJ-B: none. 8146275 is set by no step; the script's SU-9 list (E1.2) holds 8 values.
  - E3.1 (NYW-, COW-, NJW-B/T/T2; G-1, BR1, BR2): all nine employees end `waiting` WAITING_FOR_WORKDAY_ID under their HubSpot IDs. The three Cases end `success`.
  - E5.3 (a) NJB-B: `waiting` under the HubSpot ID. NJB-C: `success`.
  - E6.9 (LV-26, NJB-T): `waiting`, External System ID = the HubSpot ID. Not "8146275, `success`".
  - E9.3 (restore of the NJ-W `first_name`): `waiting`, because NJ-W employees stay temporary.
  - Any E7 or later employee row that expects `success` before that employee's temporary ID is replaced (R4-4 c) expects `waiting` instead.
- **Ledger, not this sheet** (owed, with Zeke's word): BCBA-023, TRG-046, BT-009 and BT-023 ("a create with `workday_id` ends `success`") are reclassified as an exception or retired.

**R4-2 (closes N4). Contact first.** [employees: superseded by R5-B2 (record first, manual Contact step); BT/RBT: R5-T3 (manual Contact step MC-T)]
- Zeke: "You must create a contact for the bcba and bt/rbt first ... the contact in hubspot will trigger the workflow."
- **E2 order per set** (`create-test-records.mjs`):
  1. Guardian Contact (first, for the Case).
  2. BCBA Contact, then the BCBA, associated to it.
  3. BCBA 2.
  4. BT/RBT 1 Contact, then BT/RBT 1.
  5. BT/RBT 2 Contact, then BT/RBT 2.
  6. The Case.
  Hand-made employees follow the same rule.
- **Contact-fed fields are filled by the sandbox workflows and property syncs, never written by a script.** These include the BCBA email mirror (G0-13), the BT/RBT Contact-to-record workflow and the Contact property syncs.
- **E2.1 read-back** (`--e2e-readback`; rows BR20, TRG-006, TRG-007, SU-7, MIR-1) shows each value and that its history source is the workflow or sync.
- **Blank field stop.** If a required Contact-fed field is blank, the step stops before Entered = Yes. The dry run of the Entered push FAILs and names the workflow that should have filled it.

**R4-3 (closes N3). NY-W smoke before anything else in E3.** [the W-set employees carry ~~Send to Credentialing = Yes~~ **`send_to_onboarding` = "true"** (12/11) in their create body at E2.1; the Case is entered at E3.1a: superseded by R5-B1, R5-C2]
- **Order of the smoke:**

  | # | Step | Command |
  |---|---|---|
  | 1 | Preflight | E1.1, with the gate values of R4-8 filled |
  | 2 | E2.1a: create NY-W only | `--e2e-sets --only NYW` (dry run, then `--write`) |
  | 3 | Read-back | `--e2e-readback --only NYW` |
  | 4 | E3.1a: Entered on NY-W | `--e2e-push E3-ENTER-W --part 1` (dry run, then `--write`) |
  | 5 | Check | `e2e-check.sh E3-NYW` |

- **What E3-NYW must prove.** The webhook made the NY-W records: the Case, the BCBA and both BT/RBTs, so all three entities. Proof comes from the logs and the CentralReach read-back. The chain for each record:
  1. Entered = Yes.
  2. The creates workflow ticks `centralreach_creates_only` (history source = its ID).
  3. The entry webhook fires (WEBHOOK ARRIVAL).
  4. Azure makes one create.

  This also proves G0-7b. Rows: NYW-C, NYW-B, NYW-T, NYW-T2, G-1, BR1, BR2, BR4-P.
- **Then STOP for Zeke's word.** The tester sends him the HubSpot and CentralReach links.
- **After his word:**
  - Part 2 runs: E2.1b creates the rest (`--e2e-sets --only COW,NJW,NJB`, then `--e2e-readback --only COW,NJW,NJB`), and E2.2 makes the hand-made records.
  - E3.1b: `--e2e-push E3-ENTER-W --part 2` (CO-W, then NJ-W 3 minutes later). Check: `e2e-check.sh E3-W`.
- **Poller on (E5.1, an Azure change)** happens only on Zeke's word given after the smoke.
- **Same-day rule.** Every E2 record is created on the smoke's New York day. The script stops on a run file from an earlier day. If Zeke's word comes on a later day, the orchestrator rules before any further create.

**R4-4 (closes N2). The Workday chain: three proven steps on the same records.** [superseded by R5-B3: no temporary ID, no `waiting`, no E4.7; mismatch rows: R5-B6]
Settled by the guide [G17] and BUILD-PLAN decisions 3 and 4 and rule 5.4. The API cannot change the External System ID: CentralReach answers 400 (tested 2026-11-16). The integration keeps the ID CentralReach holds.
- **(a) Create with a blank Workday ID.** E3.1 creates the employee and HubSpot shows `waiting` WAITING_FOR_WORKDAY_ID. Rows as in R4-1.
- **(b) Workday ID added in HubSpot as an UPDATE** (E4.5, `E4-WD --part 1`, then `--part 2`). Four records:
  - NY-W BCBA 7741953 (NY-WD);
  - NY-W BT/RBT 1 6029417;
  - CO-W BCBA 3916582;
  - CO-W BT/RBT 1: `home_apt` first (CO-14a), then 5729364 in part 2 (CO-14).

  Expected: an update is sent with the ID CentralReach already holds. HubSpot shows `waiting`, reason REPLACE_TEMPORARY_ID. Check `e2e-check.sh E4-WD` covers all four. Needs R4-5.
- **(c) New step E4.7: Zeke replaces the temporary ID.** Script push `E4-WD-ESID`, held in the script on N2 until the orchestrator lifts it.
  - **CLIENT-AT-STEP:** on the CentralReach profile (test records only), Zeke replaces the temporary ID with the Workday ID on the NY-W BT/RBT 1 (6029417) and the CO-W BCBA (3916582). These are the script's `ESID_SWAP` records. He then ticks the checklist "External System ID" on each record in HubSpot.
  - The tester runs part 2 (one mapped edit each).
  - **Expected:** `success`, with External System ID = the Workday ID; the next update keeps it.
  - Check: `e2e-check.sh E4-WD-ESID`.
  - Rows: BCBA-031 (BCBA updates end `success` once CentralReach holds the Workday ID) and the guide G17 / G18 replace step (BT/RBT leg).
  - **Awaiting the client's (Zeke's) confirmation that he performs it.**
- **Where (c) sits (orchestrator's reading):** after E4.5 and before E5.
  - **Kept temporary on purpose:**
    - NY-W BCBA, for WD-2 and WD-3 (E7.1 a, while `waiting`), the NY-WD poller leg (E5.3 f), WD-1 (E5.5) and the NY-WD webhook leg (E12.2).
    - CO-W BT/RBT 1, for the CO-14 checklist pushes, X04-1, X04-4 and X07a-3 (E12.2).
  - **Rows that need (c) first:**
    - U-30 (E11.1): NY-W BT/RBT 1 → 6512374 while CentralReach holds 6029417, so `error` (ID mismatch) and no update.
    - LV-10 (b) and LV-11 (E12.3): CentralReach holds 3916582 and 6029417.
    - BCBA-031.
    - The E5.3 (c) missed edits on these two records then end `success`.
- **OPEN, U-24 (E11.1).** It stays on the NY-W BCBA, which is still temporary, so it now ends `waiting` REPLACE_TEMPORARY_ID, not `error`. Moving it to the CO-W BCBA would put a second failure cause on a record that already carries U-29 in E11-ERR-A (stop rule 8). The orchestrator's ruling is needed: keep U-24 as the temporary-ID leg, or give it its own push on the CO-W BCBA.

**R4-5 (closes N9). Hard gate: `workday_id` must be a trigger on both employee update workflows (new G0-8b).** [no longer a gate: superseded by R5-B3 (Zeke 12/04, Messages F and G)]
- The preflight must show `workday_id` (and the checklist) as a trigger on BOTH employee update (refresh) webhook workflows, BCBA and BT/RBT.
- Recorded for the BCBA only (round 1 log). The BT/RBT is unconfirmed.
- This is a hard gate for E4.5 while the poller is off. Without the trigger, the BT/RBT Workday updates send no webhook and get no run. If the preflight does not show it, E4.5 stops and Zeke adds the trigger on the HubSpot screen.

**R4-6 (N5, OPEN). BT/RBT poller-backup create: no runnable row.** [settled: superseded by R5-B4]
- **Proposed by the check, awaiting the orchestrator's ruling:**
  - Enter NJB-T inside the WH-503 window (E5.3 a), with no Workday ID. Expected: a poller create, `waiting`.
  - Move LV-26 (E6.9) to a fresh hand-made BT/RBT (NJ values, Contact first, no Workday ID, `waiting`).
- **Today:** the script holds the proposal (not built), and NJ-B BT/RBT 1 is still created by webhook in `E6-LV26`.
- **Until the ruling:** the BT/RBT poller-create cells of appendix D and the X07a-6 BT/RBT leg are not live.

**R4-7 (closes N6 as a question). Duplicate-Workday-at-create rows: awaiting Zeke's ruling.** [ruled: OFFLINE-ONLY, superseded by R5-B5]
- **Rows:**
  - LV-29a / b (BT-030);
  - U-26 (TRG-015, TRG-064, TRG-069, BCBA-044, BCBA-050);
  - U-32 (BT-025);
  - X07a-2.
- **Why they cannot run:** they cannot run under the no-Workday-at-create ruling. They also cannot be rewritten as updates: the update path does not check whether another record holds the same Workday ID. They prove the create-path lookup only.
- **Ruling needed:** an exception, or permission for these negative-test records to hold a Workday ID.
- **Script holds:** `E5-BACKUP-WD` (E5.3 b, h) and `E11-ERR-A-U32` (E11.1 U-32) stay held. `--e2e-handmade` skips the four records.

**R4-8 (closes N7, N8, N10). Held rows, gate values, and alignment with the script.** [its step, push and total lists are the 11/25 state: E4.7 REMOVED (R5-B3), E7.2b added (R5-C6), held and not-run pushes per R5-B5 and R5-B6; totals: step lines and new CentralReach records recounted 2026-12-04 in section 8, the rest per R5-C9]
- **Held until settled.** Each script hold names what unblocks it.
  - E7.3 `E7-RELABEL` (X01-2, BR17, STF-025, STF-052): which record is relabelled. **(12/09 label rules) 12/09: dropped from this run (new test records only).**
  - E11.3 LV-19 (CASE-091, BCBA-111, BCBA-120, BCBA-145, BT-085, BT-155): the five properties and the records. **(12/09 label rules) 12/09: dropped from this run (new test records only).**
  - E11.3 LV-25 (BCBA-014, BT-133, TRG-129): which records hold `test_record` and when. **(12/09 label rules) 12/09: dropped from this run (new test records only).**
  - E5.3 (d) GS-1 (b): the test phone value.
  - `E12-UNLINK`: the review 2b F1 hold is removed (12/09): no E12-UNLINK edit unlinks the CO-W BCBA any more, and LV-12 (b) is ruled in R5-B3. ~~Part 5 (LV-12 b) is run only if the CentralReach screen allows a blank External System ID.~~ **(12/11 R6-9: LV-12 (a), (b) removed; `E12-UNLINK` is 2 parts, no CentralReach screen step.)**
- **Gate values.** A tester reads G0-6 (promote segments), G0-12 (payor status plan), G0-15 (whether a workflow sets `case_status`, and the stage IDs) and G0-18 (the six P-22 values) at E1.1, before E2.
  - The tester fills them into the script's `GATE` constants in `e2e-plan.mjs` and re-runs `node --test scripts/sandbox/e2e-plan.test.mjs`.
  - E2 cannot start until G0-12 and G0-15 are in. Entered pushes also need G0-6.
- **LV-40 (E7.1 d) and LV-34 (E13.1)** run only if the G0-15 read shows `case_status` is not owned by a workflow. Otherwise they are driven by a stage move or named as an exception.
- **Step names follow the script's command table:**
  - E2.1a / E2.1b (`--only`);
  - E3.1a / E3.1b (`E3-ENTER-W --part 1 / 2`);
  - E4.5 (`E4-WD`, four records);
  - E4.7 (`E4-WD-ESID`);
  - E5.3 (`E5-BACKUP`, held `E5-BACKUP-WD`);
  - E7.1 (`E7-RULES-a` to `-d`);
  - E11.1 (`E11-ERR-A`, `E11-RESTORE-A`, then E11.1b of R4-9, held `E11-ERR-A-U32`);
  - E11.2 (`E11-ERR-B`, `E11-RESTORE-B`);
  - E11.3 (`E11-FORCED-*`);
  - E13.1 (`E13-BLANK-a` to `-e`).
- **Totals:**
  - **63 step lines.** The body's own breakdown sums to 59; this revision adds E2.1b, E3.1b, E4.7 and E11.1b.
  - **About 54 pushes.**
  - **17 new CentralReach records runnable now:** 12 W-set records, 3 NJ-B records, LV-32a and LV-32b. Add 1 if LV-29 is allowed (R4-7), 1 if R4-6's hand-made LV-26 BT/RBT is adopted, 1 for LV-30, and 0 to 4 for CR-400.

**R4-9 (orchestrator's ruling). U-28 moves out of E11-ERR-A.**
- U-28 (CO-W BCBA → Terminated + one field) leaves `E11-ERR-A`. It runs after `E11-RESTORE-A` as its own push, E11.1b.
- **Why:** in the same push as U-29 (`test_record` = true on the CO-W BCBA), its run is skipped by the `test_record` gate and proves nothing (stop rule 8).
- **Owed:**
  - The script still lists U-28 in `E11-ERR-A` and needs the change.
  - The X01-1 BCBA Resigned move, which Revision 3 puts in `E11-RESTORE-A`, needs placing after E11.1b.

**R4-10. State corrections** (the G0 table reads as below; body cells marked).

| # | State 2026-11-25 (late) |
|---|---|
| G0-1 | Done; offline suite **1,553 pass** (1,527 `src` + 26 e2e). The app settings are read back by name with the poller schedule at 5 minutes, so the E0.2 "set" is superseded: E0.2 becomes a read-back only, with no set |
| G0-2 | Second build of the e2e scripts done offline. **Second safety review in progress**; no `--write` of the e2e scripts until it passes |
| G0-3 | Build commits f213e02, fc61eb8 and ab9fddf are **pushed** (git shows 0 ahead of origin). The e2e script changes are not committed yet; that commit still needs Zeke's word |
| G0-8b | New: R4-5 [no longer a gate: superseded by R5-B3, R5-C2] |
| G0-22 | New: R4-11 (SF4) |
| Plan check | Second independent check done: NOT READY → **READY AFTER FIXES** with this revision plus G0-2 |

**R4-11. Should-fixes that are plan items.**
- **(SF1) Pin E7.1 c before E10.1.** NJ-9 and NJ-19 edit the NJ-B Contacts. [NJ-9 and NJ-19 are REMOVED since 2026-12-04 (no employee holds a placeholder date) and are not run: superseded by R5-T8; the pin is no longer needed for them] If E7 slips to day 2, E10.1 waits until E7.1 c is done.
- **(SF4) Preflight stop on older records.** The preflight (census section 5) STOPs on any record outside this run that holds `sandbox_test_field` and a gate box. Zeke unticks it by hand. **New gate box G0-22: clean before poller on (E5.1).**
- **(SF5) Guide note owed for the late rulings:** Contact first, no Workday ID at create, one webhook set per state plus NJ-B, the creates-box trigger, and the Workday chain. **No guide edit without Zeke's word.**
- **(SF6) Re-enrolment check on the G0-7b trigger at E1.1.** In the sandbox, a first `skipped record_gate gate: create` run from the Entered event may come before the creating run. This is not a FAIL.

## Revision 5 (2026-12-04): requirement changes since 11/25, BCBA and employee-shared part

**Where these lines differ from Revision 4 or a step below, these lines win.** Body lines they replace carry "[superseded by R5-Bn]". Sets follow the script: NY-W round 13, CO-W round 11, NJ-W round 6, NJ-B round 3.

**R5-B1. Employee create signal and result (replaces the results of R4-1).**
- An employee is created when ~~`send_to_credentialing` is exactly Yes~~ **`send_to_onboarding` = "true"** (12/11, D-2026-12-11-04; label Yes) (D-2026-12-04-17). The W-set BCBAs and BT/RBTs carry Yes in their create body at E2.1 (not the NY-W BT/RBT 2), so E2 is no longer "no CentralReach call": the webhook create follows the creates-box tick.
- Every employee create ends `success` with a blank `last_sync_error`; External System ID = the HubSpot record ID; field 148668 not sent. No `waiting` WAITING_FOR_WORKDAY_ID anywhere (D-2026-12-04-33). This holds for E3.1 (the nine employees), E5.3 a (NJB-B, NJB-T) and every later employee row.
- E3.1a also carries row REENROL on the NY-W BCBA: after `e2e-check.sh E3-NYW`, read the App Insights rows of the record and report "re-enrollment exercised: yes / no" (YES only when a `hubspotWorkflow` run skipped by the creates gate comes before the `hubspotWorkflow` run that creates). Repeat the read on the CO-W and NJ-W BCBAs at E3.1b. No extra record.
- E3.3 also carries DOB-B (hand-made BCBA, `date_of_birth` blank): `error` "Missing required field: date_of_birth", no create. NJ-5 blanks `ucaba_email_address`, not `email`.

- **E4.4, manual step U-46 / BL6-U1 (tester; right after the `E4-U1W` part that writes the BCBA U1 edit of the set, before `e2e-check.sh E4-U1W`; orchestrator default 12/09, owner may overrule: the payor workflow only adds options; 12/09 label rules: also row BL6-U3).** Edit 1: object BCBA (NY-W BCBA), property `ny_insurance_labels`, remove the option `MCD FFS-NY` ~~(keep `Cigna-NY`, `Carelon-NY`)~~ **(12/09 label rules, row BL6-U3): and, in the same edit, the option `Carelon-NY`; keep `Cigna-NY` only (the plan's U1 list, `CREDENTIALS.NYW.u1` = [`Cigna-NY`])**. Edit 2: object BCBA (CO-W BCBA), property `co_insurance_labels`, remove the option `Carelon-CO` (keep `MCD-CO`, `Cigna-CO`). No status property is changed. Wait 15 minutes. Three reads per record: HubSpot record GET (the property holds the options left: ~~the two~~ **NY-W `Cigna-NY` only; CO-W `MCD-CO`, `Cigna-CO` (12/09 label rules)**; its history shows the tester's edit and no later write by the workflow); Azure log by source (`record-timeline.kql`: one update run, its `source`; the label call without the removed ID); CentralReach GET labels (NY-W: NY Medicaid 1107647 gone **(12/09 label rules, BL6-U3): and Carelon 1132654 gone; Cigna 1107650 stays; Aetna 1107649 and CO Medicaid 1107651 absent before and after; `e2e-check.sh E4-U1W` judges it: NY-W BCBA BL6 = [1107650], BL5 = []**; CO-W: ~~Carelon 1132654 gone~~ **(12/09 label rules; Zeke 12/09 C4): no label change: Carelon-CO and Cigna-CO send no label, so the CO-W BCBA holds Aetna 1107649 (Aetna-NY) + CO Medicaid 1107651 before and after; 1132654 and 1107650 absent throughout**; every other label as read before the edit). **PASS** = the label is gone and the others stay **(12/09 label rules: CO-W leg: PASS = the update run arrives and the labels are unchanged; it proves the `co_insurance_labels` webhook only)**. **FAIL** = the label stays. If the workflow puts the option back: STOP and report (the add-only reading is wrong). No restore: the script's later compares expect the U1 lists.

**R5-B2. Record first; manual Contact step E4.5c (replaces R4-2 for the BCBA).**
- The test BCBA record is made first; the HubSpot flow makes its Contact. No script sets a Contact value, and the script's compare skips row B7.
- E4.5c is ONE manual Contact step for both employee types: MAN-B7 here for the BCBA, and MC-T leg 1 of the BT/RBT change set for the BT/RBT 1. It runs after E4.5 is read (not after E4.4): the poller is off until E5.1, and an E4.5 `workday_id` edit made after the Contact edit would carry the Contact values and hide the `source` of the Contact change.
- **E4.5c, manual step MAN-B7 (tester; after E4.5 is read, before E4.6; poller off).** For each of the NY-W, CO-W and NJ-W BCBAs:
  1. Pre-check (HubSpot GET of the BCBA with its associations): one associated Contact exists, made by the workflow. If not: STOP; B7, NJ-14, U-27, MIR-1 (BCBA leg), U2-7b and the X07b-2 phone leg are NOT PROVEN and go on the exceptions list.
  2. Leg 1, edit (object Contact, one save per Contact): `address`, `apartment`, `city`, `state_dropdown`, `zip`, `phone` = the B7 values of the state (matrix row B7).
  3. Wait 15 minutes, then the three reads of step 4.
  3a. If no run came: that is the answer "no webhook for a Contact-synced change" (the poller is off). Do not stop. Repeat the reads of step 4 after the first two poll cycles of E5.1, before E5.2; the run is then expected with `source` `employeePoller`.
  3b. For a BCBA whose E4.5 `workday_id` edit has had no run (NY-W, CO-W), leg 1 is done after the re-read of E5.1 (before E5.2), not at E4.5c, so the first `source` of the `workday_id` edit is not lost.
  3c. Legs 2 and 3, only once leg 1 is read in CentralReach (at E4.5c if a run came; otherwise after the E5.1 re-read, before E5.2): NY-W `address` + " U1" (U-27), then `phone` → "(212) 555-0144" (X07b-2); CO-W `address` + " U1" (MIR-1). Wait 15 minutes after each edit, then the three reads.
  4. Three reads: HubSpot record GET (the BCBA's `address`, `apartment__home`, `city_home`, `state_home`, `postal_code_home`, `employee_phone` and their history source); Azure log by source (`record-timeline.kql` for the BCBA: webhook arrival yes / no, first `source`); CentralReach GET of the employee (address 1, address 2, city, state, ZIP, cell phone).
  5. Leg 4, after E13.1 (NY-W only): Contact `apartment` cleared → CentralReach address line 2 blank (U2-7b); same three reads.
- This step is also the sandbox confirmation D-2026-12-02-26 asks for (BCBA part).

**R5-B3. Workday ID by update; no temporary ID (replaces R4-4 and R4-5; E4.7 REMOVED).**
- Values (script): NY-W BCBA `1774195`, NY-W BT/RBT 1 `2602941`, CO-W BCBA `1391658`, CO-W BT/RBT 1 `2572936`. The 11/25 values (6029417, 7741953, 3916582, 5729364, 8146275, 5163947) are REMOVED. SU-9 (E1.2) checks the four values and the two NJ-WD values typed by hand at E12.4, NJ-W BCBA `1938204` and NJ-W BT/RBT 1 `2847316`: the BT/RBT change set adds NJ-WD (BT/RBT 1) on NJW-T at E12.4, the same step as the BCBA row NJ-WD.
- E4.5 (`E4-WD`): each `workday_id` update ends `success`; field 148668 = the value; External System ID still the HubSpot record ID. Rows NY-WD, CO-WD (BCBA). The first `source` is recorded; `workday_id` as a workflow trigger is not a gate any more (R4-5 leaves; Zeke Messages F and G).
- E4.7 (Zeke swaps the External System ID in CentralReach) is REMOVED (D-2026-12-04-27): no step changes an External System ID.
- E5.3 f, E5.5, E12.2 (NY-W BCBA checklist legs): tick → `success` with one info log line; untick → `success`; never `error`, never `waiting` (D-2026-12-04-34).
- E11.2 U-25 (CO-W BCBA, checklist ticked, `workday_id` blank): `success`; 148668 still `1391658`; then restored.
- **E12.4, manual step NJ-WD (tester; after E12.3 is read).** Edit: object BCBA (NJ-W BCBA), property `workday_id`, value `1938204` (or the value recorded at E1.2 in its place if SU-9 found a holder). Wait 15 minutes. Three reads: HubSpot record GET (`workday_id`, `last_sync_status` `success`, `last_sync_error` blank); Azure log by source (`record-timeline.kql`: one update run, its `source`); CentralReach GET (metadata 148668 = the value; External System ID = the HubSpot record ID). From this step on the script's row "B2 (Workday ID 148668)" on the NJ-W BCBA shows a mismatch (the script expects blank; a blank never clears 148668): judge that row by hand.
- **[REMOVED 12/11 by R6-9: LV-12]** E12.3 LV-12 (b) (script part 5, run only if the CentralReach screen allows a blank External System ID; otherwise not run and listed as an exception): after the blank External System ID, `workday_id` `5284617` → `success`, External System ID stays blank, 148668 = `5284617`. After the read Zeke types the HubSpot record ID back into the External System ID on the CentralReach screen (read back by GET), so the script row B2 of the CO-W BCBA holds at E15.1. `workday_id` stays `5284617`: the script expects it from part 5 on.

**R5-B4. Employee backup create (settles R4-6).**
- Zeke: "The workflow in hubspot that contains a webhook sending the event is what handles the creates. The pollers are for back ups only."
- E5.3 a: ~~`send_to_credentialing` = Yes~~ **`send_to_onboarding` = "true"** (12/11, D-2026-12-11-04; label Yes) on the NJ-B BCBA and BT/RBT 1 inside WH-503. Read `hs_lastmodifieddate` on both after the creates-box tick (the clock). `e2e-check.sh E5-BACKUP-EARLY` before the wait: nothing written on either record (rows NJB-B-ND / NJB-T-ND). Keep WH-503 open until 15 minutes after the later clock; `e2e-check.sh E5-BACKUP-CLOCK` just before closing; then `e2e-check.sh E5-BACKUP`: one create each, `source` `employeePoller` or `dailySweep`, at least 10 minutes after the clock, `success`, real dates of birth (no 2000-01-01).
- Settings read back at E0.2: `EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES` = 10 (with `CASE_BACKUP_CREATE_WAIT_MINUTES` = 10).
- NJB-T is created here, not in the LV-26 window (E6.9 uses the hand-made HM-LV26).

**R5-B5. Duplicate Workday ID: OFFLINE-ONLY (closes R4-7).**
- U-26, U-32, LV-29, DUPWD-B, DUPWD-T are not run and their records are not made (Doc BCBA row 1.22, Zeke 11/26; Zeke 11/25; Zeke 12/04, Message I, on the live test: "pause until Sara answers" (Q-025)). Proof is by the unit tests named in the matrix "Offline only" table.
- Live leg exists in the script (HM-DUPWD-B / -T, E4-DUPWD); runs only on Zeke's word. E4.5b is not a step of this sheet.
- Zeke 12/04 (Messages K and L): the code stays as it is. The duplicate check runs at create only, not on an update; a HubSpot list or report of records sharing a `workday_id` is a production-prep item, not a test step.

**R5-B6. Mismatch rows HELD.**
- U-24, U-30 (E11.1), LV-11, LV-10 (b) (E12.3) and LV-10 (c) (E15.1) stay HELD (Zeke 12/09: no existing CentralReach employee is used; only test records the run creates; every test employee holds its HubSpot record ID as External System ID). They are reported NOT PROVEN end-to-end (unit tests only: U-24 / U-30 `src/tests/smoke/q070RecordIdIdentity.test.mjs:64`, `src/tests/smoke/stage3WorkerReviewFixes.test.mjs:335`; LV-10 (b) `src/tests/smoke/stage1CreateIdentity.test.mjs:895`; LV-11 and LV-10 (c): no unit test found by the 12/09 search, so NOT PROVEN offline too). Script push `HELD-WORKDAY-ESID` is not run; its fill-in `MISMATCH_TEST_CR_EMPLOYEE_ID` stays null. No step asks Zeke to name an employee.
- E15.1: while (b) is held the script skips the two LV-10 (c) edits of `E15-P2` part 3 with a NOTE ("nothing to restore"); the other part 3 edits (CO-9 restore, U-44, LV-15, LV-45R) are written. The script row LV-10 (c) is not judged.

**R5-B7. Care Coordinator on the BCBA (field 140495) mirrors the owner.**
- E2.1 read-back: no `coordinator_export_status`; the read-back reads the planned owners from the owners API. G0-10, G0-11 and stop rules 10 / 10b no longer apply to the BCBA.
- E3.2: 140495 on the NY-W BCBA shows the three lines of owner 161391908.
- E4.4 B11-4: NY-W BCBA owner → 167266469 → 140495 = that owner's three lines (no warning, no `missing_match`).
- E7.1 a B11-3: NJ-W BCBA owner removed → 140495 cleared.
- E7.5 (`E7-OWNER`): part 1 B11-2: NY-W BCBA owner → 28317035 → three lines. Part 2: owner → 53599323 → three lines. **Zeke at step:** deactivates owner 53599323 in the sandbox; the tester reads back that the record still holds the owner ID. Part 3: one `medicaid_id__ny` edit → 140495 still that owner's three lines. Zeke reactivates the owner. CC-BLANK and the Team Member email step are REMOVED.

**R5-B8. New manual rows.**
- **E4.4 read, B4-DIFF (tester; 10 minutes after the U1 push).** No edit: U1 already changed `ucaba_email_address` and left `email`. Three reads per W BCBA: HubSpot record GET with property history of `email`, `personal_email`, `ucaba_email_address` (did workflow 1925711000 fire, and what did it change); Azure log by source; CentralReach GET (`primaryEmail` = the `ucaba_email_address` U1 value; 138069 = the `personal_email` U1 value).
- **E5.6, manual step LOOP-B (tester; after E5.5 is read; poller on).** Edit: object BCBA (NY-W BCBA), property `medicaid_id__co`, value "AZTCO0013 LOOP" (note the value it held first). No other edit on this record and no forced window (E6.9) until the read is done; E6.1 to E6.8 may run meanwhile. Wait 30 minutes from the run that writes the edit to CentralReach. Three reads: HubSpot record GET (`medicaid_id__co`, `last_sync_at`, `integration_last_write`, `hs_lastmodifieddate`); Azure log by source (`record-timeline.kql`, `since` 1h: every run of the record with time, `source`, outcome, CentralReach calls, HubSpot write); CentralReach GET (metadata 138113 = the value). **PASS** = both hold: (1) after that first writing run, no run in the window writes to CentralReach or to HubSpot (each ends `noop`, or `SYNC_IN_PROGRESS` and its retry `noop`); (2) the record's `hs_lastmodifieddate` is the same at minute 15 and minute 30, so endless `noop` runs cannot pass (read it right after the first writing run, at minute 15 and at minute 30). **FAIL** = any later run in the window writes to CentralReach or to HubSpot, or `hs_lastmodifieddate` still moves between minute 15 and minute 30 with no tester edit. Follow-up runs that write nothing are expected and are not a FAIL: the edit's duplicate webhook, an `employeePoller` run, a webhook sent by the write-back, HubSpot's retries of the WH-503 webhooks, a `dailySweep` run. After the read: set `medicaid_id__co` back to the noted value (the script's B8 compare expects it).
- **E7.1e, manual step UNF-B (tester; after E7.1 d; poller on).** Edit: object BCBA (CO-W BCBA), property `personal_email` ONLY, value `zeke+bcba_personal_11_unf@optidge.com`. Wait 15 minutes; if 138069 is unchanged, read again after the next 08:00 UTC sweep (E9.1). Three reads: HubSpot record GET (`personal_email`, `last_sync_at`); Azure log by source (webhook arrival yes / no; `source` of the run that sent it: `hubspotWorkflow`, `employeePoller` or `dailySweep`); CentralReach GET (metadata 138069 = the new address). The step does not stop on "no webhook run". After the read: set `personal_email` back to the value it held (one more `personal_email`-only edit; record its source too); without the restore every later scripted compare of the CO-W BCBA prints FAIL on B9 (Meta 138069).
- E9.1: WD-5 is not read (REMOVED as a live row: the sweep has no `waiting` search). The `e2e-check.sh E9-SWEEP` line for the NY-W BCBA is its S8-1 run, not WD-5.
- E7.1 a WD-3 is No → Yes (label 1103437 added); WD-2 ends `success`.
- E13.1 U2-7a: `personal_email` blank → 138069 unchanged.
- **E13.1 b, manual step U2-3 (tester; after U2-7a is read).** On the NY-W BCBA, object BCBA: (1) `ucaba_email_address` → blank; (2) `medicaid_id__nj` → its value + " E13s"; wait 15 minutes; three reads: HubSpot record GET (`ucaba_email_address` blank, `last_sync_status` `success`, property history of `email` / `ucaba_email_address`); Azure log by source (`record-timeline.kql`: one update run, its `source`); CentralReach GET (`primaryEmail` unchanged; metadata 138112 = the new value). (3) Both values put back. No extra CentralReach employee is created.
- **Records never made.** Never name U2-3-B, HM-REENROL-B, HM-DUPWD-B or HM-DUPWD-T in `--e2e-handmade --only`: the script creates a hand-made record only when it is named there.
- Each manual step proves the requirement named on its matrix row and has a line in the matrix table "Rule for every test record".

**R5-B9. Clean-up (E16).** No External System ID is rewritten (they are HubSpot record IDs). The test Workday IDs stay in field 148668 of the test employees unless Zeke wants them cleared on the CentralReach screen; no lookup reads 148668 (D-2026-12-04-35), so they do not affect the integration.

**R5-B10. Zeke-at-step, BCBA part.** Deactivate and reactivate owner 53599323 (E7.5); his word before any live duplicate-Workday leg. The held mismatch rows use no existing CentralReach employee (R5-B6, Zeke 12/09). E4.7 and the Team Member email step leave his list.

**Revision 5 (2026-12-04): requirement changes since 11/25, BT/RBT part**

**Where these lines differ from Revision 4 or a step below, these lines win.** Body lines they replace carry "[superseded by R5-Tn]". Sets follow the script: NY-W round 13, CO-W round 11, NJ-W round 6, NJ-B round 3. BT/RBT 1 of every set is a BT; BT/RBT 2 of each W set is an RBT.

**R5-T1. BT/RBT creates: what each record must show (adds to R5-B1 and R5-B4).**
- Create body (E2.1): every W-set BT/RBT carries `email`, a real `date_of_birth` and ~~`send_to_credentialing` = Yes~~ **`send_to_onboarding` = "true"** (12/11, D-2026-12-11-04; label Yes). So NYW-T is created right after E2.1a writes it, and COW-T, COW-T2, NJW-T and NJW-T2 right after E2.1b writes them; E3.1a and E3.1b are where they are read. The NY-W BT/RBT 2 gets Yes at E3.1b. The NJ-B BT/RBT 1 gets Yes inside WH-503 (E5.3 a). No BT/RBT is created with a Workday ID. No script makes or edits a BT/RBT Contact.
- Each create: one create; first run `hubspotWorkflow` (NJB-T: `employeePoller` or `dailySweep`, at least 10 minutes after its clock); `success`, blank `last_sync_error`; External System ID = the HubSpot record ID; field 148668 not sent; field 140495 blank (B11-5: a BT/RBT has no Care Coordinator).
- Dates of birth sent: NYW-T 1992-02-20, COW-T 1993-03-21, NJW-T and NJB-T 1994-04-06; NYW-T2 1995-05-12, COW-T2 1996-06-13, NJW-T2 1997-07-14.
- Labels after the integration's label run. Every record holds All Employees 1052618, the header label Behavior Technician/ RBT 1131825 (row TL-HDR) and Clinical 1052643, plus:

  | Record | Read at | `bt_rbt_type` | `location` | State label | Type label | Never |
  |---|---|---|---|---|---|---|
  | NYW-T | E3.1a | BT | New York | NY Employee 1132655 | Behavior Technician NY 1052630 | RBT NY 1052631 |
  | NYW-T2 | E3.1b | RBT | New York | NY Employee 1132655 | RBT NY 1052631 | Behavior Technician NY 1052630 |
  | COW-T | E3.1b | BT | Colorado | CO Employee 1107687 | Behavior Technician CO 1132650 | RBT CO 1107692 |
  | COW-T2 | E3.1b | RBT | Colorado | CO Employee 1107687 | RBT CO 1107692 | Behavior Technician CO 1132650 |
  | NJW-T | E3.1b | BT | New Jersey | NJ Employee 1107686 | Behavior Technician NJ 1132652 | RBT NJ 1132651 |
  | NJW-T2 | E3.1b | RBT | New Jersey | NJ Employee 1107686 | RBT NJ 1132651 | Behavior Technician NJ 1132652 |
  | NJB-T | E5.3 a | BT | New Jersey | NJ Employee 1107686 | Behavior Technician NJ 1132652 | RBT NJ 1132651 |

- New Jersey (Zeke 12/04: "New Jersey needs a State label based on the state and the employee type from Hubspot"): the three NJ rows above are read by name at the step; a missing NJ Employee label, a missing type label or the other type's label is a FAIL.
- The header label is read first on NYW-T at the NY-W smoke (E3.1a), before part 2.
- The hand-made LV-32a and LV-32b carry Yes in their create body, so they are created in CentralReach when they are made. The script makes them only after E3-NYW is PASS (`--e2e-handmade --only LV-32a,LV-32b --write`, after E3.1a); E3.3 reads them.

**R5-T2. E3.3, E3.6, E6.5, E6.9 on the BT/RBT hand-made records.**
- E3.3 also carries DOB-T (hand-made BT/RBT, NJ-B values, `date_of_birth` blank): ~~`send_to_credentialing` = Yes~~ **`send_to_onboarding` = "true"** (12/11, D-2026-12-11-04; label Yes) set last → `error` "Missing required field: date_of_birth", no create; cleared in part 2. X04-3a and X04-3b: ~~`send_to_credentialing` = Yes~~ **`send_to_onboarding` = "true"** (12/11, D-2026-12-11-04; label Yes) set last.
- E3.6 LV-30: the tester sets ~~`send_to_credentialing` = Yes~~ **`send_to_onboarding` = "true"** (12/11, D-2026-12-11-04; label Yes) on HM-LV30.
- **[REMOVED 12/11 by R6-9: E6.5]** E6.5 X04-2 / X04-2b (hand-made X04-2): `entered_in_centralreach` = Yes alone → no create; a minute later ~~`send_to_credentialing` = No~~ **`send_to_onboarding` = NA (12/11: "No" is not an option of the new trigger; NA → no create)** → no create; then both cleared.
- E6.9 LV-26 runs on the hand-made HM-LV26 (NJ-B values, record first, a real date of birth, no Workday ID), not on the NJ-B BT/RBT 1: after the restore one create, `success`, External System ID = the HubSpot record ID. This is the one CentralReach record R4-8 already counts for LV-26.

**R5-T3. Record first; manual Contact step MC-T (replaces R4-2 for the BT/RBT).**
- The BT/RBT record is made first; the HubSpot flow "New BT/RBT to Contact" 1925735491 makes its Contact. No script sets a Contact value. The script's compare skips rows T3 and T4, and its BT/RBT Contact legs are held (`HELD-RECORD-FIRST`).
- **E4.5c, MC-T leg 1 (tester; after E4.5 is read, before E4.6; poller off).** For the NY-W, CO-W and NJ-W BT/RBT 1:
  1. Pre-check (HubSpot GET of the BT/RBT with its associations): one associated Contact exists, made by the workflow. Note what its seven properties below hold. If there is no Contact: STOP; T3, T4, NJ-14 (BT/RBT leg), K5, U-33 (Contact part), U-39, MIR-1 (BT/RBT leg) and BT-088 are NOT PROVEN and go on the exceptions list.
  2. Edit (object Contact, one save per Contact):
     - NY-W: `address` "1303 Azure BT St", `city` "New York", `state_dropdown` "New York", `zip` "10004", `phone` "212-555-1303 x12", `gender_employee` and `gender` female.
     - CO-W: `address` "1103 Azure BT St", `city` "Denver", `state_dropdown` "Colorado", `zip` "80204", `phone` "(303) 555-1103", `gender_employee` and `gender` male.
     - NJ-W: `address` "603 Azure BT St", `city` "Newark", `state_dropdown` "New Jersey", `zip` "07104", `phone` "001 973 555 0603", `gender_employee` and `gender` female.
  3. Wait 15 minutes.
  4. Three reads: HubSpot record GET (the BT/RBT `street_home`, `location_city`, `state_home`, `postal_code_home`, `employee_phone`, `gender` and the history source of each); Azure log by source (`record-timeline.kql` for the BT/RBT: webhook arrival yes / no, first `source`); CentralReach GET of the employee (address 1, city, state NY / CO / NJ, ZIP with NJ `07104`, cell phone 2125551303 / 3035551103 / 9735550603, gender).
  5. If no run came: that is the answer "no webhook for a Contact-synced change" (the poller is off). Do not stop. Repeat reads 4 after the first two poll cycles of E5.1, before E5.2; the run is then expected with `source` `employeePoller`.
  6. For a BT/RBT whose E4.5 `workday_id` edit has had no run (R5-T5), leg 1 is done after the re-read of E5.1 (before E5.2), not at E4.5c. Otherwise the run the Contact edit brings would also carry the Workday ID, and WD-4's first `source` of the `workday_id` edit would be lost.
- **E7.1e, MC-T leg 2 (tester; after E7.1 d; poller on).** Edit (object Contact): NY-W BT/RBT 1 Contact `address` → "1303 Azure BT St U1" (K5); CO-W BT/RBT 1 Contact `phone` → "001 303 555 1123" and `zip` → "80205" (U-33); NJ-W BT/RBT 1 Contact `zip` → "07108" (MIR-1). Wait 15 minutes. The same three reads (CentralReach: address 1 with " U1"; cell phone 3035551123 and ZIP 80205; ZIP 07108). Write down the time of each run: a `hubspotWorkflow` run that comes long after the edit may be a retried WH-503 webhook (E5.4), not this edit's webhook.
- **E11.1, MC-T leg 3 (tester; U-39).** Edit: NJ-W BT/RBT 1 Contact `phone` → "12345". Wait 15 minutes. Three reads: HubSpot record GET (`employee_phone`; `last_sync_status` `error`, `last_sync_error` "Unreadable value: employee_phone"); Azure log by source (the run, no CentralReach write); CentralReach GET (cell phone unchanged). Then `phone` back to "001 973 555 0603" and a read of `success`, before E11.2 (U-31 runs on the same record). **12/11 (R6-5; D-2026-12-09-18): the `error` expectation is withdrawn.** HubSpot `last_sync_status` `success`, `last_sync_error` "Synced; not sent (unreadable value): employee_phone"; Azure log warning `value_unreadable_skipped` (property only); CentralReach cell phone unchanged. Then, with "12345" still on the Contact, one good edit on the NJ-W BT/RBT 1 record (`home_apt` = a new tag) → `success`, the sentence still there, CentralReach address line 2 = the tag (matrix Q8-PAIR); then the restore and its `success` read (blank sentence), before E11.2.
- **E11.3, MC-T leg 4 (tester; BT-088).** Edit: CO-W BT/RBT 2 Contact `gender` → the value G0-18 recorded as one `readGender` cannot read (also `gender_employee` if the pre-check shows that property feeds the BT/RBT `gender`). Wait 15 minutes. Three reads: HubSpot record GET (`gender`; `last_sync_status` `error`); Azure log by source; CentralReach GET (gender unchanged). Restored at E12.1 to the value noted before. **12/11 (R6-5): skip, not `error`:** `success`, `last_sync_error` names `gender`, CentralReach gender unchanged; then one good `home_apt` edit on the CO-W BT/RBT 2 record → reaches CentralReach (Q8-PAIR); restored at E12.1.
- This step is also the sandbox confirmation D-2026-12-02-26 asks for (BT/RBT part).

**R5-T4. E4.4 (U1) on the BT/RBTs.**
- The date of birth is on the BT/RBT record (Zeke 12/04: the sandbox property is editable, no longer a Contact sync). U-33's date leg is the next-day date on the CO-W and NJ-W BT/RBT 1. U2-5 is the NY-W BT/RBT 1 `date_of_birth` blanked on the record: CentralReach keeps 1992-02-20.
- U1 flips `bt_rbt_type` and moves `location` to the next state: NY-W → Colorado, CO-W → New Jersey, NJ-W → New York. Every label read after U1 expects 1052618, 1131825 and 1052643 plus the state and type labels of the new values. U-21b (NY-W BT/RBT 1): CO Employee 1107687 + RBT CO 1107692. After U1 the CO-W BT/RBT 1 (RBT, New Jersey) holds NJ Employee 1107686 + RBT NJ 1132651, and the CO-W BT/RBT 2 (BT, New Jersey) holds NJ Employee 1107686 + Behavior Technician NJ 1132652.
- K5 and the Contact parts of U-33 and MIR-1 are not in this push: R5-T3.

**R5-T5. E4.5 on the BT/RBTs (adds to R5-B3).**
- Row "NY-WD (BT/RBT 1)": NY-W BT/RBT 1 `workday_id` → 2602941 → `success`, field 148668 = 2602941, External System ID unchanged. CO-14 (part 2): CO-W BT/RBT 1 → 2572936, the same result.
- CO-14a (part 1, `home_apt` alone) is leg (a) of row UNF-T: after the edit wait 15 minutes and record "webhook run: yes / no", with the time and the `source`. The poller is off, so "no run" is a result, not a stop. Then part 2.
- If a `workday_id` edit gets no run either (no webhook, poller off): do not stop. `e2e-check.sh E4-WD` is read again after the first two poll cycles of E5.1, before E5.2. WD-4 records the first `source` of the two BT/RBT `workday_id` edits.

**R5-T6. E5.3 on the BT/RBTs (adds to R5-B4).**
- (a) NJB-T: nothing written before the wait (row NJB-T-ND), then one backup create; labels and date as R5-T1.
- (c) The BT/RBT legs of NYW-BK, COW-BK and NJW-BK (`home_apt` edits): one update each, `source` poller, HS `success`. Never `waiting`.
- (b) LV-29a and LV-29b are not made (R5-B5).

**R5-T7. E5.6, manual step LOOP-T (tester; after E5.5 is read; poller on).** Note the value of `apartment__work` on the NY-W BT/RBT 2. Edit: object BT/RBT (NY-W BT/RBT 2), property `apartment__work`, value "Suite 13 LOOP". No other edit on this record and no forced window (E6.9) until the read is done; E6.1 to E6.8 may run meanwhile. Wait 30 minutes from the run that writes the value to CentralReach. Three reads: HubSpot record GET (`apartment__work`, `last_sync_at`, `integration_last_write`; read `hs_lastmodifieddate` three times: right after the first writing run, at minute 15 and at minute 30); Azure log by source (`record-timeline.kql`, `since` 1h: every run of the record with time, `source`, outcome, CentralReach calls, HubSpot write); CentralReach GET (metadata 133819 holds "Suite 13 LOOP" as its second part). **PASS (the runs stop)** = both hold: (1) after the first writing run, no run in the 30 minutes writes to CentralReach or to HubSpot (each ends `noop`, or `SYNC_IN_PROGRESS` and its retry `noop`); (2) the record's `hs_lastmodifieddate` is the same at minute 15 and at minute 30: nothing is still modifying the record, so nothing is left to start another run. **FAIL (runs keep repeating)** = a later run writes to CentralReach or to HubSpot, or `hs_lastmodifieddate` still moves between minute 15 and minute 30 with no tester edit. The number of runs that write nothing does not change the verdict; list each with its cause: the edit's duplicate webhook, the webhook sent by the write-back, an `employeePoller` run, HubSpot's retries of the WH-503 webhooks, a `dailySweep` run. Then set `apartment__work` back to the noted value. Same step as LOOP-B and LOOP-C, on another record.

**R5-T8. E7.1 on the BT/RBTs.**
- a. CO-20 (CO-W BT/RBT 1 `location` → Colorado;New York; an RBT since U1): 1052618, 1131825, 1052643, CO Employee 1107687, NY Employee 1132655, RBT CO 1107692, RBT NY 1052631. NJ-7 (NJ-W BT/RBT 1 `location` → New Jersey;New York; an RBT since U1): 1052618, 1131825, 1052643, NJ Employee 1107686, NY Employee 1132655, RBT NJ 1132651, RBT NY 1052631.
- c. **[12/11 R6-9: U-38 no longer clears `send_to_onboarding`; the `home_apt` update and BR12 stay]** U-38: ~~`send_to_credentialing`~~ **`send_to_onboarding`** (12/11) cleared with a `home_apt` edit on the NY-W BT/RBT 1 → update sent. BR12: `entered_in_centralreach` → Yes - Generic, then No- Made Inactive, each with a `home_apt` edit → update sent both times, employee still active; then `entered_in_centralreach` blank and ~~`send_to_credentialing` back to Yes~~ **`send_to_onboarding` back to "true" (12/11)**. NJ-9 is REMOVED (no employee holds a placeholder date); its held script leg is not run.
- **E7.1e, manual step UNF-T leg (b) (tester; after E7.1 d; poller on).** Edit: object BT/RBT (NJ-W BT/RBT 2), property `home_apt` ONLY, value "Apt 6C UNF". Wait 15 minutes; if address line 2 is unchanged, read again after the next 08:00 UTC sweep (E9.1). Three reads: HubSpot record GET (`home_apt`, `last_sync_at`); Azure log by source (webhook arrival yes / no; `source` of the run that sent it: `hubspotWorkflow`, `employeePoller` or `dailySweep`); CentralReach GET (address line 2 = "Apt 6C UNF"). The step does not stop on "no webhook run". After the read: `home_apt` back to the value it held (one more `home_apt`-only edit; record its source too).
- E7.1e also holds MC-T leg 2 (R5-T3).

**R5-T9. E8.2 and E9.3 (LV-04, LV-42).** The label set Zeke notes on the CO-W BT/RBT 2 before he removes it, and restores at E9.3, includes 1131825. E9.3: the restore of the NJ-W BT/RBT 1 `first_name` ends `success` (R4-1 had changed it to `waiting`; no BT/RBT waits for a Workday ID any more).

**R5-T10. E11 and E12 on the BT/RBTs.**
- E11.1: U-30 is HELD (R5-B6). U-32 is not run (R5-B5). U-39 is MC-T leg 3 (manual, R5-T3).
- E11.2: U-31 (NJ-W BT/RBT 1; the edit is the checklist tick alone, `workday_id` is already blank) → the run ends `noop`, HS `success`, 148668 not sent; the info line "CentralReach holds the HubSpot record ID as External System ID and the checklist is ticked (Q-070)." is logged on every run while the box is ticked. U-34 (CO-W BT/RBT 1 `workday_id` 651237) → `success`, 148668 = 651237, warning `workday_id_unexpected_format`; then 2572936 back.
- E11.3: BT-084 is typed on the NJ-W BT/RBT 1 record (`date_of_birth` "01/05/90" → `error`; restored at E12.1). BT-088 is MC-T leg 4 (manual, R5-T3). **12/11 (R6-5):** BT-084 is a skip (`success`, sentence names `date_of_birth`, CentralReach keeps its date), with its paired good edit in `E11-FORCED-LV18` part 2.
- E12.2: the CO-W BT/RBT 1 checklist pushes (X04-4, X04-1, X07a-3, CO-14) each end `success` (a tick alone: outcome `noop`). U-37 (NY-W BT/RBT 1 `workday_id` cleared) → `success`, 148668 still 2602941, then restored. X06-2 keeps 1052618, 1131825 and 1052643.
- E12.3: LV-10 (a) on the NJ-W BT/RBT 1 → `success`. The NY-W BT/RBT 1 legs of LV-10 (b) and (c) and the NJ-W BT/RBT 1 leg of LV-11 are HELD and in no script push (R5-B6).
- **E12.4, manual step NJ-WD (BT/RBT 1) (tester; after E12.3 is read; with the BCBA step NJ-WD).** Edit: object BT/RBT (NJ-W BT/RBT 1), property `workday_id`, value `2847316` (or the value recorded at E1.2 in its place if SU-9 found a holder). Wait 15 minutes. Three reads: HubSpot record GET (`workday_id`, `last_sync_status` `success`, `last_sync_error` blank); Azure log by source (`record-timeline.kql`: one update run, its `source`); CentralReach GET (metadata 148668 = the value; External System ID = the HubSpot record ID). The script row "T2 (Workday ID 148668)" of this record is judged by hand from here on.

**R5-T11. E13 on the BT/RBTs.**
- **E13.2, manual step T6-BLANK (tester; after E13.1 is read).** Note the five work-address values of the NJ-W BT/RBT 2. Edit: object BT/RBT (NJ-W BT/RBT 2), properties `street_address__work_`, `apartment__work`, `city__work_`, `state__work_`, `postal_code__work_`, all five blank in one save. Wait 15 minutes. Three reads: HubSpot record GET (the five properties blank; `last_sync_status` `success`); Azure log by source (one update run, its `source`, no error); CentralReach GET (metadata 133819). Expected (Zeke 12/09: tested as built): field 133819 is sent blank and CentralReach shows it cleared. **PASS** = 133819 blank in CentralReach and the run `success`; **FAIL** = 133819 still holds the old address text, or the run is not `success`. Then type the five values back and read 133819 again (expected: the joined address is back).
- U2-3b and LV-31 records: this sheet runs them on the NY-W BT/RBT 1 and the CO-W BT/RBT 1, and that stays. The script runs them on its own hand-made records U2-3b-T and LV-31-T, each a new CentralReach employee beyond the planned ones: those two records are not made (`--e2e-handmade --only U2-3b-T` and `--only LV-31-T` are never run). U2-3b by hand at E13.1 b, on the NY-W BT/RBT 1 (object BT/RBT): (1) note `email` and `home_apt`; `email` → blank; (2) `home_apt` → its value + " E13s". Wait 15 minutes. Three reads: HubSpot record GET (`email` still blank: if a workflow or sync refilled it, STOP, BT-077 is NOT PROVEN live; `last_sync_status` `success`); Azure log by source (`record-timeline.kql`: one update run, its `source`); CentralReach GET (`primaryEmail` unchanged; address line 2 = the new value). PASS = `primaryEmail` unchanged and the run ends `success`. (3) Both values put back; read `success`. The script push `E13-BLANK-SRC` and the checks `E13-SRC` and `E13-SRC-BLANK` are NOT run: they need the hand-made records U2-3-B, U2-3b-T and LV-31-T, which are not made. LV-31 as this sheet already says (the tester clears `active_cases_count` on the CO-W BT/RBT 1 by hand; conditional: the workflow may refill it). If the orchestrator rules for the script path instead, each row must say "+1 CentralReach employee, orchestrator's ruling".

**R5-T12. Zeke-at-step, BT/RBT part.** Nothing new for him. MC-T, LOOP-T, UNF-T and T6-BLANK are tester edits on sandbox test records. His word is still needed before any live duplicate-Workday leg (R5-B5). The held mismatch rows use no existing CentralReach employee (R5-B6, Zeke 12/09).

Each manual step proves the requirement named on its matrix row and has a line in the matrix table "Rule for every test record".

**Revision 5 (2026-12-04): requirement changes since 11/25, Case and shared part**

**Where these lines differ from Revision 4 or a step below, these lines win.** Body lines they replace carry "[superseded by R5-Cn]". Every manual step names the matrix row it proves; each row names its requirement and has a line in the matrix table "Rule for every test record". No step here makes a new CentralReach record.

**R5-C1. The record sets (replaces the round, Workday and "Created by" cells of section 4).**
- Sets follow the script: NY-W round 13, CO-W round 11 (the fresh sets of the record-first re-run; rounds 10 and 8 are never entered), NJ-W round 6, NJ-B round 3.
- Case stage and status at create: NY-W Initial Assessment 1213681739, Warm. CO-W Pending IA Auth 1348616086, Cold on purpose. NJ-W First Three Days 1278121498, Warm. NJ-B Service Ready 1136629068, Warm.
- State: the NJ-W Guardian holds `location` and `state_dropdown` New Jersey, so the NJ-W client holds NJ Client 1132647 from its create. The NJ-B Guardian `location` is blank on purpose (the blank-state path): no state label on the NJ-B client until the last step on that record, E10.2 (NJ-20, R5-C10), fills the state. Section 4's sentence "After E5 and E6.9 it is used only by the E10 failure chains" gains that one step after the chains.
- Medicaid ID state (`referring_provider_medicaid_id_state`): NY-W `NY`, CO-W `CO`, NJ-W `NJ`, NJ-B blank.
- Workday column: no employee is created with a Workday ID; values and steps are in R5-B3. NJ-B: none.
- NJ-B "Created by": the Case, the BCBA and the BT/RBT 1 are all backup creates inside WH-503 (E5.3 a), each only after its wait (R5-C5, R5-B4). Every set record carries a real date of birth (no blank employee date in the NJ-B pattern; the blank-date rows are the hand-made DOB-B and DOB-T).
- Hand-made list of section 4: no Case record is added or dropped by Revision 5. Employee changes, as the sibling parts state: LV-29a / b, U-26 and U-32 are not made (R5-B5); DOB-B and DOB-T are added (HubSpot only); LV-26 runs on the hand-made HM-LV26, which is created in CentralReach (BT/RBT part). The line "New CentralReach records: 18" was recounted 2026-12-04: still 18 (LV-29 not made, −1; HM-LV26 made, +1); the Case part of it is unchanged: four clients (NY-W, CO-W, NJ-W, NJ-B).

**R5-C2. Settings and prerequisites (E0.2, E1.1, E2.1; gates G0-8, G0-10, G0-11, G0-13; stop rule 10).**
- E0.2 read-back adds two settings: `CASE_BACKUP_CREATE_WAIT_MINUTES` = 10 and `EMPLOYEE_BACKUP_CREATE_WAIT_MINUTES` = 10 (Zeke: "Backup-create waiting time for the test: 10"), with `INTAKE_POLLER_SCHEDULE` = `0 */5 * * * *`.
- G0-8 is no longer a gate. Zeke: "If the record is modified, it will trigger the workflow, and the code handles the rest." No trigger list is read, kept or asked about. Rows record the first-run `source`.
- G0-10 and G0-11 are REMOVED: no coordinator workflow and no Team Member record is read. In their place, at E1.1: the owners read answers for 161391908, 167266469, 28317035 and 53599323 (`--e2e-readback`); the Case property `referring_provider_medicaid_id_state` exists; `entered_in_centralreach_at` exists on the three objects and its three stamp workflows (1941432124, 1941438327, 1941431463) are on; the Contact-making flows 1925723759 and 1925735491 are on; G0-9 (`referral_other` is a property sync of the Contact's `other___hear_about_us_`) is read, because UNF-C rests on it.
- G0-13 is read and recorded, not a hard gate (orchestrator ruling of 2026-12-04). The Contact → BCBA `email` mirror no longer feeds the BCBA primary email (the source is `ucaba_email_address`; the script writes both on the record). A missing mirror is written in the log and stops no step.
- E2.1 read-back: no `coordinator_export_status`; the read-back lists each planned owner as found. The W-set employees carry ~~Send to Credentialing = Yes~~ **`send_to_onboarding` = "true"** (12/11) in their create body (R5-B1), so E2 is no longer "no CentralReach call" for employees. The Cases are entered at E3.1, as before.
- Stop rule 10 is replaced: a planned owner the read-back cannot find stops that record's Care Coordinator rows (tell Zeke); nothing "waits for ready".

**R5-C3. Case creates in NY, CO and NJ (E3.1, E3.2); matrix row "NYW-C, COW-C, NJW-C (create expectations redefined 2026-12-04)".**
- One webhook create per Case, `success`. Labels at the create, with All Clients 1052619 and the staffing label of the `staffing_status` HubSpot holds:
  - NY-W: NY Client 1082499, Home 1052656, ~~Active Client 1125427,~~ **(12/09 label rules; Zeke 12/09 Q2 a): no main label (IA stage, Warm): neither Active Client 1125427 nor In-Active Client 1121488; no warning;** Active Client IA 1142656 + Initial Assessment 1121491. **12/11 (R6-2; round 5: Zeke C1 a, C2 a, C3 b; D-2026-12-11-01; the (12/09 label rules) text of this line is withdrawn):** NY-W: Active Client 1125427 + Active Client IA 1142656 + Initial Assessment 1121491 (IA stage + Warm); In-Active Client absent; no warning.
  - CO-W: CO Client 1132648, no Home, In-Active Client 1121488, Active Client IA 1142656 + Pending IA Auth 1052657, warning `case_status_stage_mismatch`.
  - NJ-W: **NJ Client 1132647**, Home 1052656, Active Client 1125427, Ongoing 1052646 + First three days 1132637.
- Field 141233: "AZTMCD0013 NY", "AZTMCD0011 CO", "AZTMCD006 NJ". Field 138851: the three lines of owner 161391908 on each (E3.2 screen look on the NY-W client: three lines).
- LV-17 and X07a-7 at E3.1: a webhook that arrives after a run's write-back is recorded per record (yes / no) and must end `noop`; it is not a fail (Zeke: the update workflows fire on any modification). The verdict on looping is made at E5.6 (LOOP-C, LOOP-B, LOOP-T).
- X05-1 leaves E3.1: no set Case is created in the pipeline's first stage (R5-C1), so no lead staffing value shows at the create. Its lead-value leg is read at E7.2b (R5-C6).
- **Manual read at E3.1, repeated at E4.4 and, for NJ-B, at E5.3 (rows RP-NONE, FUT-NONE; tester; no edit).** It is made after `e2e-check.sh E3-NYW` / `E3-W` shows the create's labels confirmed. Three reads per client: HubSpot record GET of the Case (`client_id_number`, `location`, `dealstage`, `case_status`); Azure log by source (`record-timeline.kql` for the Case: the run and its label call); CentralReach GET of the client's full label list. Expected: none of 1158184 to 1158189 on any of the four clients; neither School 1052688 nor Clinic 1052655 on the CO-W, NJ-W and NJ-B clients (NY-W gets School by hand at E4.1).

**R5-C4. Case U1 (E4.4).**
- U-49: the NY-W Case owner → 167266469 → field 138851 = that owner's three lines (no warning, no `missing_match`).
- Field 141233 after U1: "AZTMCD0013 U1 CO", "AZTMCD0011 U1 NJ", "AZTMCD006 U1 NY" (the state moves to the next code).
- `case_status` flips on each W Case (only if G0-15 shows no workflow owns it): ~~the main label swaps,~~ the stage labels of the create stage stay. ~~NY-W and NJ-W become Cold in a Warm stage: In-Active Client with the stage labels and the warning `case_status_stage_mismatch`. CO-W becomes Warm: the warning stops.~~ **(12/09 label rules; Zeke 12/09 Q1 b, Q2 a, C1 b): no W Case swaps one main label for the other. NY-W (Initial Assessment, an IA stage) becomes Cold: In-Active Client 1121488 added (no main label before), warning `case_status_stage_mismatch`. NJ-W (First Three Days, an active stage) becomes Cold: Active Client 1125427 stays, In-Active Client not added, warning `case_status_stage_mismatch`. CO-W (Pending IA Auth, an IA stage) becomes Warm: In-Active Client 1121488 removed, no main label (Active Client not added), the warning stops.** The pipeline has no Cold stage (`GATE.stages.cold` = "none"): the U-19 stage move is skipped with a NOTE, and U-19 is read on U-16, CO-13 and DIS-COLD at E7.1 c. From E4.4 to E5.3 g the script does not know the NY-W Case stage, so its rows BR19 and CL3 for the NY-W Case print SKIP at the E4.4 and E4.5 checks: read them by hand (expected: the Initial Assessment labels stay, In-Active Client, warning `case_status_stage_mismatch`). **12/11 (R6-2; round 5: Zeke C1 a, C2 a, C3 b; D-2026-12-11-01; the (12/09 label rules) text of this line is withdrawn):** the main label swaps with `case_status` on every W Case. NY-W (Initial Assessment) becomes Cold: Active Client 1125427 removed, In-Active Client 1121488 added, warning `case_status_stage_mismatch` (expected_Warm). NJ-W (First Three Days) becomes Cold: the same swap and warning; Ongoing + First three days stay. CO-W (Pending IA Auth) becomes Warm: In-Active Client removed, Active Client added, the warning stops. Hand read of the NY-W Case at E4.4 / E4.5 unchanged (Initial Assessment labels, In-Active Client, the warning).
- The scripted Guardian `other___hear_about_us_` edit of E4.4 is not the UNF-C proof (poller off, a Case edit follows 3 minutes later, and U1 moves the CO-W and NJ-W Guardians' `how_did_you_hear_about_us_` away from Other, so the text is no longer what is sent): UNF-C is the manual step E7.1e, on the NY-W Case.

**R5-C5. WH-503 and the backup creates (E5.2 to E5.6).**
- E5.3 a, the Case: after the Entered edit on the NJ-B Case, read `entered_in_centralreach_at` (T). Date-only: STOP (the Case is due at once). Blank: the Case stamp workflow did not run (SU-6 not met): STOP and record; the code would count the wait from `hs_lastmodifieddate`. `e2e-check.sh E5-BACKUP-EARLY` before T + 10 minutes: creates box ticked, no CR ID, no create run (row NJB-C-ND). Keep WH-503 open until 15 minutes after the later of T and the employee clock TE (R5-B4); the "about 20 minutes" of the old window note no longer holds. Then `e2e-check.sh E5-BACKUP`: one create, `source` `intakePoller` or `dailySweep`, at or after T + 10 minutes (row NJB-C). At the create: no state label, Active Client 1125427 + Service Ready 1132635, Home, field 141233 "AZTMCD003", field 138851 owner 161391908's three lines.
- E5.3 g (X07b-3b poller leg): each W Case is moved to stage **1136629068, "Service Ready"** (not "Service Ready w/Start Date", which is stage 1342613895 and has no stage label). Expected stage label: Service Ready 1132635 alone with the main label; the create stage's labels removed (row ST-06). **(12/09 label rules; Zeke 12/09 Q1 b): the main label is Active Client 1125427 on all three W Cases (an active stage, Cold or Warm); In-Active Client 1121488 absent (removed on NY-W); Active Client added on NY-W and CO-W, kept on NJ-W; warning `case_status_stage_mismatch` on NY-W and NJ-W (Cold).** The `staffing_status` the Stage Detail workflow sets there is read at the step; no value is assumed. **12/11 (R6-2; round 5: Zeke C1 a, C2 a, C3 b; D-2026-12-11-01; the (12/09 label rules) text of this line is withdrawn):** the main label follows `case_status`: NY-W and NJ-W (Cold) In-Active Client 1121488 held, with the warning `case_status_stage_mismatch`; CO-W (Warm) Active Client 1125427 held, no warning. No main label changes on this move.
- **E5.6, manual step LOOP-C (tester; after E5.5 is read; poller on, webhooks on).** Edit: object Case (the NY-W Case), property `important_information`, value "AzT 13 LOOP" (note the value it held first). No other edit on this Case or its Guardian Contact and no forced window (E6.9) until the read is done; E6.1 to E6.8 may run meanwhile. Wait 30 minutes from the run that writes the edit to CentralReach. Three reads: HubSpot record GET (`important_information`, `last_sync_at`, `integration_last_write`; read `hs_lastmodifieddate` three times: right after the first writing run, at minute 15 and at minute 30); Azure log by source (`record-timeline.kql`, the NY-W Case, `since` 1h: every run with time, `source`, outcome, CentralReach calls, HubSpot write); CentralReach GET (client metadata 138378 = the value). **PASS (the runs stop)** = both hold: (1) after the first writing run, no run in the 30 minutes writes to CentralReach or to HubSpot (each ends `noop`, or `SYNC_IN_PROGRESS` and its retry `noop`); (2) the Case's `hs_lastmodifieddate` is the same at minute 15 and at minute 30: nothing is still modifying the record, so nothing is left to start another run. **FAIL (runs keep repeating)** = a later run writes to CentralReach or to HubSpot, or `hs_lastmodifieddate` still moves between minute 15 and minute 30 with no tester edit. The number of runs that write nothing does not change the verdict; list each with its cause: the edit's duplicate webhook, the webhook sent by the write-back, one `intakePoller` pick-up, a `dailySweep` run. Unrelated to this edit: HubSpot's retried WH-503 webhooks (the NY-W Case was edited inside WH-503 at E5.3 c and g). They write nothing and do not move `hs_lastmodifieddate`; list them as "WH-503 retry". After the read: set `important_information` back to the noted value. Same slot as LOOP-B (R5-B8) and LOOP-T, on different records.

**R5-C6. Case rule rows (E7.1, E7.2, E7.5) and four manual steps.**
- E7.1 a, NJ-16: the NJ-W Case owner is removed (`hubspot_owner_id` blank) → field 138851 cleared; no `no_owner` status exists.
- E7.1 c, U-16 (NY-W, Cold) → Paused 1344955718: In-Active Client 1121488 + Paused 1052650, the other stage labels removed, no warning **(12/09 label rules: In-Active Client is added and Active Client 1125427 removed, since the NY-W Case holds Active Client on Service Ready; back on Service Ready: Active Client back, In-Active Client removed, warning `case_status_stage_mismatch`)**. CO-13 (CO-W, Warm) → Paused: ~~In-Active Client + Paused,~~ **(12/09 label rules; Zeke 12/09 C2 a): Paused alone, no main label (In-Active Client NOT added),** Active Client 1125427 removed, warning `case_status_stage_mismatch`; → Discharged 1315313037: In-Active Client **(added)** + Discharged 1052647, the same warning; then back **(Service Ready: Active Client back, In-Active Client removed)**. Paused is tested as built; the main label on Paused is pending Sara (Q-064) **(12/09 label rules: ruled by Zeke 12/09 C2 a: Cold → In-Active Client, Warm → none, never Active Client)**. **12/11 (R6-2; round 5: Zeke C1 a, C2 a, C3 b; D-2026-12-11-01; the (12/09 label rules) text of this line is withdrawn):** U-16: the NY-W Case already holds In-Active Client on Service Ready, so it is held (not added), Active Client absent; back on Service Ready: In-Active Client held, warning `case_status_stage_mismatch`. CO-13 (CO-W, Warm) → Paused: In-Active Client 1121488 added (forced, C3 b) + Paused 1052650, Active Client removed, warning; → Discharged: In-Active Client held + Discharged 1052647, the same warning; back on Service Ready: Active Client back, In-Active Client removed, no warning.
- **E7.1 c2, manual step DIS-COLD (tester; after E7.1 c is read).** Edit: object Case (the NY-W Case), property `dealstage`, value `1315313037`. Wait 5 minutes (15 if no run shows). Three reads: HubSpot record GET (`dealstage`, `case_status` Cold, `staffing_status`, `last_sync_status`); Azure log by source (`record-timeline.kql`: the run, its `source`, no `case_status_stage_mismatch` warning); CentralReach GET labels (In-Active Client 1121488 + Discharged 1052647; Active Client absent; no other stage label) **(12/09 label rules: In-Active Client is added and Active Client 1125427 removed by this move, since the Cold NY-W Case holds Active Client on Service Ready; after the move back: Active Client back, In-Active Client removed, warning `case_status_stage_mismatch`)**. Read the CentralReach labels no sooner than 150 s after the run's label call (BR19: a `CR_LABEL_POST_UNCONFIRMED` label call is retried 150 s later; that retry is not a FAIL). Then edit `dealstage` back to the value read before the step; wait; read the labels again. After the move back run `--e2e-status` for the NY-W Case and read `staffing_status`; if it is not the value held before the step, record it: the later CL4 compares on the NY-W Case follow the new value. **12/11 (R6-2; round 5: Zeke C1 a, C2 a, C3 b; D-2026-12-11-01; the (12/09 label rules) text of this line is withdrawn):** In-Active Client 1121488 is held (the Cold NY-W Case holds it on Service Ready), Discharged 1052647 added, Active Client absent, no warning; after the move back: Discharged removed, In-Active Client held, warning `case_status_stage_mismatch` (expected_Warm).
- **E7.1e, manual step UNF-C (tester; after E7.1 d is read; poller on).** Record: the NY-W Case, through its own Guardian Contact (not the second Guardian X02-5 adds at E7.1 d). After U1 it is the only W Guardian whose `how_did_you_hear_about_us_` is Other. Read first, on that Guardian: `how_did_you_hear_about_us_` (expected Other), `other___hear_about_us_` (expected blank); client metadata 126222 (expected "Other"). If the option is not Other, do not edit this record: use the W Guardian that holds Other; if none does, the row is NOT RUN. Edit: object Contact (the Guardian Contact of the NY-W Case), property `other___hear_about_us_`, value "AzT 13 referral other UNF". It is the only edit: the Case property `referral_other` follows by property sync. E7.2 does not touch the NY-W Case until this read is done. Wait 15 minutes; if field 126222 is unchanged, read again after the next 08:00 UTC sweep (E9.1). Three reads: HubSpot record GET of the Case (`referral_other`, `referral_source`, `hs_lastmodifieddate`, `last_sync_at`); Azure log by source (webhook arrival for the Case yes / no; `source` of the run that sent it: `hubspotWorkflow`, `intakePoller` or `dailySweep`); CentralReach GET (client metadata 126222 = "AzT 13 referral other UNF"). The step does not stop on "no webhook run". After the read: set `other___hear_about_us_` back to the value read first (blank → 126222 = "Other"; that property only; record the source of this second change too). Same slot as UNF-B (R5-B8) and UNF-T leg (b).
- E7.2: each W Case → First Three Days 1278121498: Ongoing 1052646 + First three days 1132637 with the main label; Service Ready 1132635 removed (row ST-09). **(12/09 label rules; Zeke 12/09 Q1 b): the main label is Active Client 1125427 on all three (an active stage, Cold or Warm), In-Active Client absent; warning `case_status_stage_mismatch` on NY-W and NJ-W (Cold).** **12/11 (R6-2; round 5: Zeke C1 a, C2 a, C3 b; D-2026-12-11-01; the (12/09 label rules) text of this line is withdrawn):** the main label follows `case_status`: In-Active Client 1121488 + the warning on NY-W and NJ-W (Cold); Active Client 1125427, no warning, on CO-W (Warm).
- **E7.2b (in the script, not in the 11/25 sheet): `--e2e-push E7-STAGE-NOLABEL --write`, then `e2e-check.sh E7-STAGE-NOLABEL` (row ST-NOLABEL a).** The NJ-W Case → sandbox stage 1136629064: every label of the stage group removed, ~~the main label kept~~ **(12/09 label rules; as built, C3 left blank: a stage with no workbook row follows `case_status`): the NJ-W Case is Cold, so In-Active Client 1121488 is added and Active Client 1125427 (held on First Three Days) removed; no warning**; part 2 moves it back **(Active Client back, In-Active Client removed, warning `case_status_stage_mismatch`)**. Held until the preflight confirms the stage is outside the label table. While the NJ-W Case sits in stage 1136629064, read `staffing_status` and the client's staffing labels (row X05-1): whatever lead value the Stage Detail workflow sets there, no staffing label is sent. If it sets no lead value, X05-1 has no live leg in this run and goes on the exceptions list. **12/11 (R6-2; round 5: Zeke C1 a, C2 a, C3 b; D-2026-12-11-01; the (12/09 label rules) text of this line is withdrawn):** the NJ-W Case (Cold) holds In-Active Client on First Three Days, so on 1136629064 In-Active Client is held, Active Client absent, no warning; part 2 (back): In-Active Client held, warning `case_status_stage_mismatch`.
- **E7.2b-IA, manual step ST-IA-COLD (12/09 label rules; tester; after E7.2b part 2 is read and the NJ-W Case is back on First Three Days; before E7.2d; poller on).** Record: the NJ-W Case (Cold since U1). No other row holds a window on it here: the 30-minute LOOP windows (E5.6) are on NY-W records and closed before E6.9; E7.2c edits the CO-W Case only; E7.2d waits for this step. Read first: HubSpot `dealstage` (expected 1278121498), `case_status` (expected Cold), `staffing_status` (note it); CentralReach GET labels (expected Active Client 1125427 + Ongoing 1052646 + First three days 1132637, In-Active Client 1121488 absent). If `case_status` is not Cold, make no edit: the row is NOT RUN. Edit 1: object Case (the NJ-W Case), property `dealstage`, value `1213681739` (Initial Assessment); nothing else. Wait 5 minutes and until the record shows no new run for 3 minutes (15 minutes if no run shows); read the CentralReach labels no sooner than 150 s after the run's label call (BR19 retry, not a FAIL). Three reads: HubSpot record GET (`dealstage` 1213681739, `case_status` Cold, `staffing_status`, `last_sync_status` `success`, `last_sync_at`); Azure log by source (`record-timeline.kql` for the NJ-W Case: one update run, its `source`, outcome `success`, warning `case_status_stage_mismatch` status expected_Warm); CentralReach GET labels (Active Client IA 1142656 + Initial Assessment 1121491 + In-Active Client 1121488 present; Active Client 1125427, Ongoing 1052646, First three days 1132637 absent; no other label of the 15-ID group; the state label as read first; the staffing label follows `staffing_status` and is not in the verdict). **PASS** = exactly that; **FAIL** = Active Client stays, In-Active Client missing, or an IA label missing. Edit 2 (restore, always, PASS or FAIL): `dealstage` back to the value read first (1278121498); wait the same way; the same three reads (CentralReach: Active Client 1125427 + Ongoing 1052646 + First three days 1132637 back; In-Active Client 1121488, 1142656, 1121491 absent; warning `case_status_stage_mismatch` again). The move back is what keeps the script's later NJ-W compares right (they expect First Three Days with Active Client). After the move back run `--e2e-status` for the NJ-W Case and read `staffing_status`; if it is not the value noted first, record it: the later CL4 compares on the NJ-W Case follow the new value. If a workflow changes `case_status` or moves the stage on its own: stop rule 15, record it (whether a sandbox workflow reacts to a Case entering Initial Assessment is NOT PROVEN). About 6 CentralReach calls; 15 to 30 minutes. **12/11 (R6-2; round 5: Zeke C1 a, C2 a, C3 b; D-2026-12-11-01; the (12/09 label rules) text of this line is withdrawn):** the step stays (matrix ST-IA-COLD, C1 a with Cold). Read first: In-Active Client 1121488 present, Active Client 1125427 absent. Edit 1 expected: Active Client IA 1142656 + Initial Assessment 1121491 added, Ongoing 1052646 + First three days 1132637 removed, In-Active Client held, Active Client absent; warning expected_Warm. **PASS** = exactly that; **FAIL** = Active Client present, In-Active Client missing, or an IA label missing. Edit 2 (restore): Ongoing + First three days back, 1142656 + 1121491 removed, In-Active Client held, warning again. The script's later NJ-W compares expect First Three Days with In-Active Client (Cold).
- **E7.2c, manual step: the stage walk (tester; after E7.2 is read; poller on; rows ST-10, ST-08, ST-11, ST-12, ST-07, ST-03, ST-04, ST-05, ST-NOLABEL b).** Record: the CO-W Case (Warm since U1). Read `dealstage` and `case_status` first (expected 1278121498, Warm). If `case_status` reads Cold the walk still runs: ~~In-Active Client 1121488 in place of Active Client on every move,~~ **(12/09 label rules): Active Client 1125427 on moves 1 to 5 and 10 (active stages), In-Active Client 1121488 in place of Active Client on moves 6 to 8 (IA stages) and 9 (no workbook row, follows `case_status`),** with the warning `case_status_stage_mismatch` on moves 1 to 8 and 10; record it. One edit at a time: object Case, property `dealstage`, values in this order (on EVERY move, read the CentralReach labels no sooner than 150 s, about 2 minutes, after the run's label call): **12/11 (R6-2; round 5: Zeke C1 a, C2 a, C3 b; D-2026-12-11-01; the (12/09 label rules) text of this line is withdrawn):** if `case_status` reads Cold the walk still runs: In-Active Client 1121488 in place of Active Client on every move 1 to 10, with the warning `case_status_stage_mismatch` on moves 1 to 8 and 10 (none on move 9, a no-label stage); record it.
  1. `1341412767` → Active Client 1125427 + Ongoing 1052646 + Ongoing- 2nd BT needed 1132638; First three days 1132637 removed (ST-10). Label read: 150 s or more after the label call.
  2. `1310034488` → Active Client + Ongoing kept; 1132638 removed (ST-08; the workbook's worked example). Label read: 150 s or more after the label call.
  3. `1350979584` → Ongoing + Restaffing-BCBA Needed 1052663 (ST-11). Label read: 150 s or more after the label call.
  4. `1348616088` → Ongoing + Reasessment 1132640; 1052663 removed (ST-12). Label read: 150 s or more after the label call.
  5. `1341412154` → Restaffing- Paused (no BT) 1052664 alone; Ongoing and 1132640 removed (ST-07). Label read: 150 s or more after the label call.
  6. `1216864594` → Active Client IA 1142656 + IA In Process 1082206; 1052664 removed (ST-03). **(12/09 label rules; Zeke 12/09 Q2 a): no main label: Active Client 1125427 removed, In-Active Client not added.** Label read: 150 s or more after the label call. **12/11 (R6-2; round 5: Zeke C1 a, C2 a, C3 b; D-2026-12-11-01; the (12/09 label rules) text of this line is withdrawn):** Active Client 1125427 held (Warm), In-Active Client absent; no warning.
  7. `1263094171` → Active Client IA kept + IA Complete 1132634; 1082206 removed (ST-04). **12/11 (coverage fix, R6-8; matrix CL4 retired values):** read `staffing_status` after the move; if it reads Starting 97153 Services: no staffing label held and the one held before the move removed (PASS / FAIL); another value: the leg waits for move 9. **(12/09 label rules): no main label (Active Client and In-Active Client absent).** Label read: 150 s or more after the label call. **12/11 (R6-2; round 5: Zeke C1 a, C2 a, C3 b; D-2026-12-11-01; the (12/09 label rules) text of this line is withdrawn):** Active Client 1125427 held, In-Active Client absent.
  8. `1348616087` → Active Client IA kept + Pending Ongoing Auth 1121490; 1132634 removed (ST-05). **(12/09 label rules): no main label (Active Client and In-Active Client absent).** Label read: 150 s or more after the label call. **12/11 (R6-2; round 5: Zeke C1 a, C2 a, C3 b; D-2026-12-11-01; the (12/09 label rules) text of this line is withdrawn):** Active Client 1125427 held, In-Active Client absent.
  9. `1342613895` → no stage label; the whole group removed; Active Client ~~kept~~ **(12/09 label rules: added back; the stage has no workbook row, so the main label follows `case_status` Warm)** (ST-NOLABEL b). Label read: 150 s or more after the label call. **12/11 (R6-2; round 5: Zeke C1 a, C2 a, C3 b; D-2026-12-11-01; the (12/09 label rules) text of this line is withdrawn):** Active Client 1125427 held (main label from `case_status` Warm). 12/11 (D-2026-12-11-02): this is the live sample of the eight rule-4 stages (matrix ST-EIGHT): also read `staffing_status` and record the staffing label (one of the four sent values gives its label). **12/11 (coverage fix, R6-8; matrix CL4 retired values):** if it reads Starting 97153 Services: no staffing label held and the one held before the move removed (PASS / FAIL); if neither move 7 nor move 9 gave that value, the Starting 97153 leg is NOT PROVEN live.
  10. `1278121498` (back) → Ongoing + First three days return. Label read: 150 s or more after the label call.
  After each edit wait 5 minutes and until the record shows no new run for 3 minutes (the Stage Detail workflow may write `staffing_status` after the move, which starts a second run). Read the CentralReach labels no sooner than 150 s after the run's label call (BR19: a `CR_LABEL_POST_UNCONFIRMED` label call is retried 150 s later; that retry is not a FAIL). Three reads per move: HubSpot record GET (`dealstage`, `case_status`, `staffing_status`, `last_sync_status`); Azure log by source (`record-timeline.kql`: each run's `source`, outcome, warnings); CentralReach GET labels (exactly the labels named; Active Client 1125427 ~~throughout~~ **(12/09 label rules): on moves 1 to 5, 9 and 10; no main label on moves 6 to 8 (IA stages, Warm)**; the staffing label follows `staffing_status` as read and is not part of the verdict). If a workflow changes `case_status` or moves the stage on its own: stop rule 15, record it. After move 10 run `--e2e-status` for the CO-W Case and read `staffing_status`; if it is not the value held after E7.2, record it: the later CL4 compares on the CO-W Case follow the new value. About 100 to 150 CentralReach calls; 60 to 90 minutes; it can run beside the NY-W and NJ-W steps (no scripted step touches the CO-W Case until E11). **12/11 (R6-2; round 5: Zeke C1 a, C2 a, C3 b; D-2026-12-11-01; the (12/09 label rules) text of this line is withdrawn):** Active Client 1125427 on every move 1 to 10 when `case_status` is Warm.
- **E7.2d, manual step MCD-END, C20-BLANK, C27-MULTI (tester; after E7.2b is read and the NJ-W Case is back in its stage; 12/09 label rules: and after E7.2b-IA's last read).** Read first, on the NJ-W Case: `referring_provider_medicaid_id`, `referring_provider_medicaid_id_state` (expected `NY` after U1), `hours_bt_work_schedule_1`, `bt_rbt_2_work_schedule`, `maladaptive_behaviors__parentguardian`. One edit: object Case, properties `referring_provider_medicaid_id` = "AZTMCD006NY" (if the state read is not `NY`, end the value with the code read instead); `hours_bt_work_schedule_1` = blank and `bt_rbt_2_work_schedule` = blank; `maladaptive_behaviors__parentguardian` = Aggression and Elopement (stored "Aggression;Elopement"; read the property's options first and use two options it lists, expecting them joined by ";" with no space). Wait 5 minutes (15 if no run shows). Three reads: HubSpot record GET (the five properties, `last_sync_status`); Azure log by source (one update run, its `source`, `success`); CentralReach GET (client metadata 141233 = "AZTMCD006NY", not doubled; 134331 blank, not 0; 126207 = "Aggression;Elopement"). Then one edit that puts the four edited properties back to the values read first; wait; read 141233, 134331 and 126207 again. If the first run does not end `success`, repeat the three changes one at a time.
- **E7.2e, manual step ST-DISQ / ST-CLOSEDLOST / CL4-P97151 (12/11, R6-3; tester; after E7.2c move 10 and E7.2d's last read; poller on; rows BR19, CL3, CL4).** No script moves a Case into these stages (`stage-walk.mjs:42` walks only the 14 table stages; `e2e-plan.mjs` GATE.stages has no key for them): every move is a hand edit of `dealstage` only. For every move: wait 5 minutes and until the record shows no new run for 3 minutes; then `--e2e-status` for the Case and **record `case_status` and `staffing_status` as they stand after the move** (a sandbox workflow may set them on entry); read the CentralReach labels no sooner than 150 s after the run's label call. Three reads per move: HubSpot record GET (`dealstage`, `case_status`, `staffing_status`, `last_sync_status`); Azure log by source (`record-timeline.kql`: run, `source`, outcome, warnings); CentralReach GET labels. Stop rule 15 if a workflow moves the stage or rewrites `case_status`.
  1. **ST-DISQ (CO-W Case, Warm, on First Three Days 1278121498 after move 10).** `dealstage` → `1136629070` (Disqualified). Expected with Warm: In-Active Client 1121488 added, Active Client 1125427 removed, Ongoing 1052646 + First three days 1132637 removed, a held staffing label removed, warning `case_status_stage_mismatch` (expected_Cold); state / Home / All Clients kept. Verdicts: L1 (Warm in the stage) PASS / FAIL, or NOT PROVEN live if `case_status` reads Cold after the move; L2 (one of the four sent `staffing_status` values held) PASS / FAIL, or NOT PROVEN live if blank. Never PASS a leg the workflow made unreachable. **Move out:** `dealstage` back to `1278121498` → Active Client back (Warm), In-Active Client removed, Ongoing + First three days back, the staffing label of the value read.
  2. **CL4-P97151 + ST-EIGHT (CO-W Case, after part 1's move out).** `dealstage` → `1213733979` (Intake Complete). Expected: no stage label; the 15-ID group removed; main label by `case_status` (Warm: Active Client); the staffing label of the value read: Pending 97151 Services → 1156742 added (D-2026-12-11-03), any other staffing label removed. If the value read is not Pending 97151 Services, the 1156742 leg is NOT PROVEN live (offline only). **Move out:** back to `1278121498` → Ongoing + First three days back; if `staffing_status` changes, 1156742 removed and the new value's label added. After it run `--e2e-status` for the CO-W Case: the later CL4 compares follow the value read.
  3. **ST-CLOSEDLOST (NJ-W Case, Cold, on First Three Days after E7.2d).** `dealstage` → `closedlost`. Expected with Cold: In-Active Client 1121488 held, Active Client absent, Ongoing + First three days removed, a held staffing label removed, no warning. Verdicts: L2 as in part 1; with Cold and a blank staffing value the labels are judged PASS / FAIL but rule 8 is "not distinguished live" (NOT PROVEN live, offline only); if the Case reads Warm, part 1's L1 applies. **Move out:** back to `1278121498` → In-Active Client held, Ongoing + First three days back, warning `case_status_stage_mismatch` (expected_Warm), the staffing label of the value read. After it run `--e2e-status` for the NJ-W Case.
  About 12 CentralReach calls; 60 to 90 minutes. Records: the CO-W and NJ-W Cases of this run (brand-new test records), no new record.
- E7.5, the Case legs (with R5-B7): part 1, the NY-W Case owner → 28317035 → field 138851 = that owner's three lines (row "C10 owner change"). Part 2: owner → 53599323 → that owner's three lines. **Zeke at step:** deactivates owner 53599323; the tester reads back that the Case still holds the owner ID. Part 3: one `important_information` edit → 138851 still that owner's three lines, never cleared (row "C10 deactivated owner"). Zeke reactivates the owner. CC-BLANK and the Team Member email step are REMOVED.

**R5-C10. NJ-20 on the NJ-B Case (new manual step E10.2; orchestrator ruling of 2026-12-04).**
- **E10.2, manual step NJ-20 (tester; after E10.1 is read, the NJ-B client's labels are restored by Zeke and `e2e-check.sh E10-FAIL` is done). It is the LAST edit on the NJ-B Case in the run.** Read first: the NJ-B Guardian Contact `location` and `state_dropdown` (expected blank); the NJ-B Case `location` (blank); the client's labels (no state label) and state (blank). Edit: object Contact (the Guardian Contact of the NJ-B Case), properties `location` = New Jersey and `state_dropdown` = New Jersey, in one edit; nothing else. Wait 15 minutes (two poll cycles and margin). Three reads: HubSpot record GET of the Case (`location` New Jersey, `hs_lastmodifieddate`, `last_sync_status` `success`); Azure log by source (`record-timeline.kql` for the NJ-B Case: one update run, webhook arrival yes / no, its `source`); CentralReach GET of the client (labels: NJ Client 1132647 added, the others as before; `StateProvince` NJ). Read the labels no sooner than 150 s after the run's label call. Nothing is put back: a core field blanked again is kept in CentralReach (B21). From this step on, any scripted compare of the NJ-B Case (E14, E16 reads) is read by hand: the script still expects no state label and a blank state there. Source: Zeke, "New Jersey needs a State label based on the state and the employee type from Hubspot", and the existing matrix row NJ-20. About 10 CentralReach calls; no new record.

**R5-C7. Blank round (E13.1), the Case legs.**
- LV-34 (NJ-W Case `case_status` cleared; only if G0-15 shows no workflow owns it): the main label and the stage labels the client held STAY; none sent, none removed; warning `case_status_blank_stage_labels_skipped`; state, Home and staffing labels still managed.
- U2-2 (NY-W Case): the cleared list includes `referring_provider_medicaid_id`; field 141233 is cleared and the state is never sent alone.

**R5-C8. Stop rules.**
- Rule 4: "`success` / `waiting`" reads "`success`": no create ends `waiting` for a Workday ID (R5-B1).
- Rule 10 (coordinator not ready) is REMOVED; its replacement is in R5-C2.
- Rule 16: a checklist edit ends `success` (never an error, never `waiting`): R5-B3.

**R5-C9. Assumptions, Zeke-at-step, totals.**
- Assumption 3 (trigger lists): replaced by Zeke's closure of the update workflows; a missing trigger is recorded as a `source`, never a finding.
- Assumption 4 (Stage Detail workflow): the value it sets at stage 1136629068 is read at E5.3 g; the pair "Service Ready w/Start Date → Starting 97153 Services" is not used by any step. **12/11 (R6-4):** Starting 97153 Services no longer exists (Zeke Z4); the Intake Complete value (Pending 97151 Services) is read at E7.2e part 3.
- Assumption 5 (creates workflows, re-enrolment off): the re-enrollment of the employee create workflows is closed by Zeke and reported by row REENROL (R5-B1).
- Zeke-at-step, Case part: deactivate and reactivate owner 53599323 (E7.5, shared with the BCBA leg). The Team Member email step leaves his list.
- Totals: the ledger pass of 2026-12-04 recounted the matrix class totals (1,332 lines; 70 existing lines still owe a class, listed under "Class totals after Revision 2") and, in section 8, the step lines (71) and the new CentralReach records (18). NOT recounted, not current: section 8 pushes, commands, CentralReach calls and hours, and Appendix D (it is computed by script from the ledger's state and path cells, and the ledger file has not been updated for the 12/04 rows). Added by this part: 6 manual steps with an edit (E5.6 LOOP-C, E7.1 c2, E7.1e UNF-C, E7.2c, E7.2d, E10.2 NJ-20), 1 manual read at three points (RP-NONE, FUT-NONE), 1 scripted step the sheet did not list (E7.2b); about 160 to 210 more CentralReach calls (E7.2c about 100 to 150; the others about 60 together); new CentralReach records: 0.

## Revision 6 (2026-12-11): requirement changes D-2026-12-09-18, D-2026-12-11-01 to -06

Source: the Requirements Doc 12/11 notes and the Changelog entries named; Zeke's 12/11 answers (Z2 to Z4, AA4). Matrix rows: `sandbox-test-matrix.md`, section "Rows added 2026-12-11" and the dated 12/11 notes in the rows named below.

**R6-1. Employee create trigger (D-2026-12-11-04).** On a BCBA or BT/RBT, every "Send to Credentialing = Yes" / `send_to_credentialing` = Yes in this sheet now reads `send_to_onboarding` = "true" (label Yes; stored value "true", not "Yes"); the old property no longer creates anyone (lines 91, 222, 254, 294, 314, 315, 316, 355, 395, 488, 578, 590 carry the swap). The code reads no trigger: an unlinked employee is created only when the workflow-ticked box `centralreach_creates_only` (`SYNC_CREATE_GATE_PROPERTY`) is true. Sandbox creates workflows re-pointed to `send_to_onboarding` = "true": Zeke 12/11 (AA4), COMPLETE (not read by an agent); `SYNC_CREATE_GATE_PROPERTY` = `centralreach_creates_only` on the sandbox Function App: PASS (az read, 12/11). So G0-5 / G0-5b (create webhook flows 1928012921 / 1927972219 enrol on `send_to_onboarding`) are expected to PASS; a FAIL stops the run. ~~E6.5 (X04-2) is four edits: `entered_in_centralreach` = Yes alone; `send_to_credentialing` = Yes alone (X04-2c, new: no create); `send_to_onboarding` = NA; all three cleared. TRG-1211 (unticked box, trigger true: no create) is OFFLINE-ONLY (unit tests `employeeCreateSignal.test.mjs`).~~ **(12/11 R6-9: E6.5 (X04-2, X04-2c) and TRG-1211 are removed; the unit tests `employeeCreateSignal.test.mjs` stay.)** Deploy order: the build that removes the code trigger must be deployed before the run, else no test employee is created.

**R6-2. Case main label (D-2026-12-11-01; Zeke C1 a, C2 a, C3 b).** The 12/09 stage-group table is withdrawn; the c121de9 table stands: with `case_status` filled the main label follows `case_status` on every stage (Warm Active Client 1125427, Cold In-Active Client 1121488), sent with the stage's labels; IA stages: main label + Active Client IA 1142656 + the IA label; Paused / Discharged always In-Active Client. Every line of this sheet that carried a "(12/09 label rules)" main-label expectation has a dated 12/11 note (lines 400, 411, 416, 421, 422, 424, 425, 426, 427, 433, 434, 435, 436, 438, 601). E7.2b-IA (ST-IA-COLD) stays, with In-Active Client held throughout. Unchanged: E4.4 line 227 (BCBA payor step, BL6-U3).

**R6-3. Ten no-label Case stages (D-2026-12-11-02).** New manual step E7.2e (after E7.2d): ST-DISQ (CO-W → Disqualified and back), CL4-P97151 (CO-W → Intake Complete and back), ST-CLOSEDLOST (NJ-W → Closed Lost and back). Each move records `case_status` and `staffing_status` after the move; a leg the workflows make unreachable is NOT PROVEN live, never PASS. E7.2c move 9 is the live sample of the eight rule-4 stages (ST-EIGHT). Step count 71 → 72.

**R6-4. Staffing labels (D-2026-12-11-03).** Four sent: 97151 Services 1156743, Pending 97151 Services 1156742, Staffed 97153 1156746, X 97153 1156747. Retired (never sent, removed if held): Pending 97153 Services 1156744, Starting 97153 Services 1156745. E4.1 hand-adds 1156744 (not 1156742) and E4.3 expects 1156744 removed (HAND-L / R1F-5).

**R6-5. Unreadable values (D-2026-12-09-18; Zeke Q8-1 a, Q8-2 a, Q8-3 a, Q8-4 b).** On an update an unreadable value is skipped: `success`, `last_sync_error` "Synced; not sent (unreadable value): <property>", CentralReach keeps its value. E11.1 (C8, B9, U-39) and E11.3 (LV-18 legs, MC-T leg 4) expect that, read part 1, then write one paired good edit per skip record in part 2 while the bad value is held (matrix Q8-PAIR; the CentralReach read of the paired value is manual). A create with a bad value in a CentralReach-required field still fails: E3.3 hand-made `Q8-4b` (malformed `ucaba_email_address`) → `error` "Unreadable value: ucaba_email_address", no POST (matrix Q8-4b-C). ~~The Q8-4 b update legs (BCBA-102, BT-078) stay HELD by `MALFORMED_EMAIL_HOLD` as the script stands (matrix Q8-4b-U): NOT PROVEN in this run unless the script owner lifts the hold and adds the paired good edit.~~ **12/11 (coverage fix, must-fix 7):** the hold is lifted and the paired good edits are in the plan: E11.3 runs `--e2e-push E11-FORCED-LV18-MAL --write` (part 1: BCBA-102 `ucaba_email_address`, BT-078 `email` = the malformed value, skip legs; part 2: the paired good edits, BCBA `medicaid_id__ny`, BT/RBT `home_apt`; then both restores), then `e2e-check.sh E11-FORCED-MAL` (status `success` + the skip sentence on the NY-W BCBA and BT/RBT 2). Matrix Q8-4b-U. The BT/RBT create leg runs at E3.3 on hand-made `Q8-4b-T` (malformed `email` → `error` "Unreadable value: email", no POST).

**R6-6. External System ID (D-2026-12-11-05, -06).** Known result, no new live test: the External System ID sent at create is permanent (11/16 and 12/11 x2, every change refused with 400). Matrix row EXTID-PERM; NY-WD / CO-WD / NJ-WD still prove `148668` by update.

**R6-7. Not changed.** Records: no new record; E7.2e reuses the CO-W and NJ-W Cases. CentralReach calls: about +12.

**R6-8. Coverage fixes (12/11; `coverage-fixes-2026-12-11.md`; independent check `matrix-coverage-check-2026-12-11.md`).** Revision 6 wins; these lines win over the step rows they name.
- E2.2: the hand-made list now names `Q8-4b` and `Q8-4b-T` before E3.3, `Q8-OPT-B` before E3.8, ~~`X04-2-B` before E6.5 (with `X04-2`)~~ (removed by R6-9). `HM-REENROL-B` and push `E3-REENROL` are removed from the plan: row REENROL is read on the set BCBAs at E3.1a / E3.1b (the trigger is in their create body), so no extra CentralReach employee.
- E3.3: `Q8-4b-T` (hand-made BT/RBT, malformed `email`) is Entered with the other error rows and cleared in part 2: `error` "Unreadable value: email", no POST, cr "absent" in `e2e-check.sh E3-HM` (matrix Q8-4b-C).
- **E3.8 (new step, after E3.6; tester):** `--e2e-push E3-Q8OPT --write` on hand-made BCBA `Q8-OPT-B`. Held until G0-18 gives `GATE.g018.bcbaGender`. Part 1: `gender_new` = that value on the unlinked record (nothing sent); read. Part 2: `send_to_onboarding` = "true": one create, `success`, `last_sync_error` "Synced; not sent (unreadable value): gender_new", CentralReach gender blank. `e2e-check.sh E3-Q8OPT`. One CentralReach employee; about 6 CentralReach calls (matrix Q8-OPT).
- E4.4: BL6-U2 runs by hand on the NJ-W BCBA after `e2e-check.sh E4-U1W` is read: add `Aetna-NJ`, `Cigna-NJ` to `nj_insurance_labels`, set `co_insurance_labels` = `Aetna-CO;Cigna-CO;Carelon-CO`; read the CentralReach labels (none of 1107649, 1107650, 1132654, 1107651 = PASS); remove the added options by hand and read again. About 6 CentralReach calls (matrix BL6-U2, BL6).
- **REMOVED by R6-9 (12/11 pruning):** E6.5: the push also writes the BCBA leg on `X04-2-B`: `entered_in_centralreach` = Yes, `send_to_credentialing` = Yes, both cleared: no create, no CR call (`e2e-check.sh E6-NEG`, cr "absent"; matrix X04-2).
- E7.2c moves 7 and 9: the Starting 97153 Services branch (matrix CL4 retired values): if `staffing_status` reads Starting 97153 Services after the move, no staffing label is held and the one held before the move is removed (PASS / FAIL); any other value at both moves = NOT PROVEN live.
- E12.2: CO-12 now covers all four Cleanup stages (NY-W Case moved on to 1332962645 after 1383894301, 300 s later; `skipped` `excluded_stage`, no CR call). The push ends with TL3 U1c / U1d on the NJ-W BT/RBT 1: read its role labels first, `bt_rbt_type` blank, then "BT to RBT" (warning `unmapped_bt_rbt_type`), role labels unchanged each time, then the restore (matrix TL3). About +4 CentralReach calls.
- B13 (every BCBA check): the script now judges Meta 134444, 134445, 134446, 134466 blank.
- Written exceptions with a physical reason (matrix): Case `phi_date_of_birth` unreadable at create (a date property holds no unreadable value; offline `q8SkipBadField.test.mjs:481`); a backup create made by the daily sweep alone (the 5-minute poller reaches a due record first; offline `stage3DailySweep.test.mjs:194`); `CR_EMPLOYEE_READ_FAILED` on a skipped core key with no CentralReach value (row Q8-READFAIL: needs a CentralReach answer without the key, which a brand-new record does not give and no hand change may stage; offline `q8SkipBadField.test.mjs:366`).
- Steps: 72 → 73 (E3.8). Records: +3 hand-made HubSpot records (Q8-4b-T, Q8-OPT-B, X04-2-B; Q8-4b was already in the plan), −1 (HM-REENROL-B); CentralReach employees: +1 (Q8-OPT-B). CentralReach calls: about +16.

**R6-9. Pruning (2026-12-11; Zeke 12/11 BB4 / BB5: "remove any and all unnecessary tests or not-proven items. We are strictly doing this for requirements."; Q1 "leave this"; Q2 "Mark this as you can manually update the external CentralReach system ID"; item 4 "We don't need to test any unticking or ticking. The workflows will handle this."). Every removal, its reason and the text to restore it: NOTES `pruning-2026-12-11.md`.** R6-9 wins over every line it names.
- **E6.2 REMOVED** (G-3, G-8, X02-3 `gate: create` leg: a hand tick of the updates box). Records G-3 and G-8 are no longer made; ~~X02-3 is still made, for E6.3.~~ **(12/11 pruning review) X02-3 is no longer made either: E6.3 is removed (below).**
- **E6.3 REMOVED (12/11 pruning review; NOTES `pruning-review-2026-12-11.md` check 3)** (X07a-9: Zeke ticks the creates box on the X02-3 Case by hand to make a state the creates workflow never makes; a ticking test, Zeke 12/11 BB4 item 4). Record X02-3 and push `E6-ENY` leave the plan; CASE-205 and TRG-251 are OFFLINE-ONLY (unit test `clientSyncWorkflow.test.mjs:169`). The positive side (a Case is created only with Yes) is every Case create.
- **E6.5 REMOVED** (X04-2, X04-2b, X04-2c and the BCBA leg X04-2-B: the old triggers alone, a ticking test). Records X04-2 and X04-2-B are no longer made.
- **E6.7 REMOVED** (U-45 (b), the record-gate untick race leg on LV-32a). LV-32a is still made for LV-32 (two work states, E3.3).
- **E6.8 REMOVED** (G-7 and the G-2 skip leg: the updates-box untick on LV-32b). LV-32b is still made for LV-32 (blank work states, E3.3).
- **E6.9:** the LV-28 window (`ALLOW_EMPLOYEE_CREATE` = false, record HM-LV28, push and check `E6-LV28`) is REMOVED (Q1: nothing tests stopping a create). The LV-26 window (`CR_BASE_URL`, HM-LV26) stays.
- **E7.1 c:** U-38 no longer clears `send_to_onboarding` (it keeps its `home_apt` update); the last BR12 edit only blanks `entered_in_centralreach`. **E7.1 a:** U-23 no longer blanks `send_to_onboarding` (it keeps its `gender_new` update).
- **E12.3:** LV-12 (a) and (b) are REMOVED (Q2: the External System ID can be changed by hand in CentralReach; not a test). LV-09 no longer unticks or ticks the CO-W Case creates box: the script clears `client_id_number` and the link, then makes one edit; expected: found by record ID, update, CR ID and link written back, no create POST. `E12-UNLINK` is 2 parts. Zeke needs no HubSpot or CentralReach screen action at E12.3. `workday_id` 5284617 is no longer written (the CO-W BCBA keeps 1391658).
- **TRG-1211** (offline only) is removed from the matrix; its unit tests stay.
- **Stop rule 2** reads: "Never put `send_to_onboarding` = "true" (BCBA, BT/RBT) or a Case Entered = Yes on a record that is not meant to create. Clearing it afterwards does not stop an employee create (the creates box stays ticked; Q1). The clears after the negative create rows (E3.3, E3.4, E4.x DUPWD) are hygiene only." Census section (2) unchanged.
- **Stop rule 18:** LV-28 leaves the forced-window list.
- **Section 7:** `ALLOW_EMPLOYEE_CREATE` (E6.9) and the hand ticks at E6.2, E6.8, E12.3 leave Zeke's list; ~~the hand tick at E6.3 (X07a-9) and E15.1 stay;~~ the hand tick at E15.1 stays (12/11 pruning review: E6.3 removed); E12.3 leaves the CentralReach screen list.
- **E2.2:** `X04-2`, `X04-2-B`, `G-3`, `G-8`, `HM-LV28` **and (12/11 pruning review) `X02-3`** leave every `--only` list (the plan no longer knows them).
- **Steps:** 73 → 69 (E6.2, E6.5, E6.7, E6.8) **→ 68 (12/11 pruning review: E6.3)**. **Records:** ~~−5~~ **−6** hand-made HubSpot records (G-3, G-8, X04-2, X04-2-B, HM-LV28; **12/11 pruning review: X02-3**); CentralReach employees: no change. **CentralReach calls:** about −25 (LV-28 about 3, LV-12 about 20, the LV-09 untick leg about 2).
- Not removed, listed as KEPT — DOUBT in the pruning file: ~~E6.3 (X07a-9: Zeke ticks the creates box on the X02-3 Case to show the Case entry rule `entry_not_yes`),~~ **(12/11 pruning review: E6.3 removed, above)** E6.6 and the sweep half of U-45 (sandbox-only record gate), U-18 (Case Entered blank, BR5), BR12, LV-41 (read on every fresh create), G-4, G-5, G-9, E15.1 hand ticks (setup for typed CR IDs, not the subject).

---

This sheet **replaces** `sandbox-rounds/retest-run-sheet-2026-11-24.md` (marked superseded) and `E2E-READINESS-STEPS-2026-11-25.md` step 9 (marked superseded). Written offline on 2026-11-25 by the test-plan worker: no HubSpot, CentralReach or Azure call; no script run; nothing under `src/` or `scripts/` edited. Rows: `sandbox-test-matrix.md` (section "E2E final binding (2026-11-25)"). Coverage: `sandbox-coverage-ledger-2026-11-24.md` and appendix D. Script changes: `E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md`.

**Zeke's decisions this sheet implements (2026-11-25):**
1. "I expect every line that can run in the sandbox to be run live, with exceptions only where it is physically impossible." Forced sandbox settings or schema changes count as live.
2. "Run the whole test in the production configuration - yes." Gate = `sandbox_test_field` AND the path box. The creates workflows tick the creates box, the promote workflows tick the updates box. The scripts tick neither box. Real sandbox workflows set every value a workflow sets in production.
3. "The only crate should come from the webhook. The Poller is there for a backup check." / "Not webhook workflows should not ever be off because they will not ever be off in production." / "The end state of the production is that webhooks do the creation, and then a 1-hour poller does a check for any misfields."
4. "fresh records only for today. Any records, any test records created before our test today, disregard."
5. "This needs to be as thorough as possible ... every requirement is handled for each entity in the three states". Every mapped field and label is checked on the create and on an update in NY, CO and NJ. Machinery that never reads the state is proven once.
6. "5. yes": pay types, pay codes and languages are set by Zeke on a pipeline test employee's CentralReach screen.
7. "for now, we will leave the gates in the code" (the AND rule, BUILD-PLAN decision 76, committed at `fc61eb8`).

## 1. How to read this sheet

- **Who:** "Zeke (HS screen)" = Zeke by hand on the HubSpot sandbox screen. "Zeke (CR screen)" = Zeke by hand on the CentralReach screen, test records only. "Tester runs" = a tester agent runs the command. "Zeke's go-ahead" = an Azure change or a schema change: the orchestrator asks Zeke at that step.
- **Reviewer:** after every step a reviewer agent checks the output against "Expected" and "Read-back" and writes PASS / FAIL per row into `sandbox-rounds/e2e-log-2026-11-2x.md` before the next step. A stop-rule FAIL stops the run.
- **Commands** (repo root, `NODE_USE_ENV_PROXY=1`). Each step has at most one "do" and one "check":
  - do: `node scripts/sandbox/create-test-records.mjs --e2e-push <PUSH> --write` (first without `--write`: the plan prints every edit and guard).
  - check: `bash scripts/sandbox/e2e-check.sh <CHECK>`: CentralReach (`check-cr-record.mjs --e2e <CHECK>`), HubSpot (`create-test-records.mjs --e2e-status <CHECK>`), App Insights (`az monitor app-insights query` with the generated `e2e-runs.kql`). If `az` is refused in the agent sandbox, Zeke runs it.
- **Path proof.** Webhook = a WEBHOOK ARRIVAL row within 15 minutes of the edit. Poller = a run with `source` `intakePoller` (Case) or `employeePoller` (BCBA, BT/RBT). E3 and E4 run with the poller still off from the deploy, so every run is a webhook run. From E5 on the poller runs every 5 minutes; in production mode each row records its first run's `source`. Poller proofs are made only where the poller is the backup: inside WH-503, and on the changes that send no webhook (association-only changes, the promote tick, the sweep).
- **One failure cause per record per push.** A record used as a negative is used once and never reused.
- **CentralReach calls** are estimates (package H1 rates plus about 5 calls per record read). The monthly limit is 150,000.

## 2. Finding first: in the configuration on record, the webhook does not create the record

Evidence:
- **Trigger lists.** [11/25 finding, kept as history; 2026-12-04: on a BCBA or BT/RBT the entry property is ~~`send_to_credentialing`~~ **`send_to_onboarding`** (12/11) (R5-B1)] The entry webhook workflows (guide [SREG] W4-W6) trigger only on "Entered in CentralReach" changing (`enter_in_central_reach` / `entered_in_centralreach`, known or unknown). `centralreach_creates_only` is in no trigger list on record: guide extract W1-W6, `PROMOTE-WORKFLOW-PROMPT-2026-11-24.md`, `creates-workflow-script-note-2026-11-25.md`.
- **Production filter.** "In production, each workflow that sends a webhook to Azure is gated by two segments per object" (guide 11/23, `GUIDE-INSERT-DRAFT-PRODUCTION-GATING-2026-11-23.md:795`). So an entry workflow enrols only a record already in the creates segment.
- **Order of events.** The creates workflow ticks the box only after Entered = Yes. It is a separate list-based workflow, so the tick comes after the Entered event: "Fires when Entered becomes Yes; ... Built as filter (list-based) enrolment" (`creates-workflow-script-note-2026-11-25.md` section 2).
- **What follows:**
  - **(a)** At the Entered event the record is not yet in the creates segment, so no webhook is sent.
  - **(b)** The later tick is not a trigger, so still no webhook.
  - **(c)** If a webhook does arrive (the sandbox today filters only on `sandbox_test_field`), the worker reads the record at run time. Box still blank: `skipped record_gate gate: create`. A skip is final; only a failure is retried (`src/workflows/clientSyncWorkflow.mjs:391-392`, `src/lib/syncEligibility.mjs` gate before entry).
  - **(d)** [2026-12-04: a backup create only, after the waiting time: R5-C5, R5-B4] The poller's create branch searches "every gate property of the path true + Entered" (`src/workflows/intakePollerWorkflow.mjs` `buildFilterGroups`). It finds the record and creates it: hourly in production, so up to 60 minutes later. On the 5-minute test schedule, and with the sandbox webhook arriving about 9 minutes after an edit (11/23 run), the poller would make most creates in the sandbox too.
- **Production create path today: the poller.** That contradicts "webhooks do the creation".
- **Fix (Zeke decides; the sheet plans to it):** add `centralreach_creates_only` (new value known) as a trigger of each entry webhook workflow, with re-enrolment on, so the tick itself sends the webhook. Alternative: a "Send a webhook" action at the end of each creates workflow. G0-7b makes this a hard prerequisite. Until it holds, E3 records each create's real path, and any create made by the poller is a FAIL of the design, reported to Zeke.
- **Same pattern on updates.** The promote tick is not a refresh trigger either. A create whose label read-back is unconfirmed is finished by the poller after the tick (G-9). That is the backup working as designed.

## 3. Gate before starting

| # | Prerequisite | Owner | State 2026-11-25 | Check |
|---|---|---|---|---|
| G0-1 | The AND gate committed (decision 76) [superseded by R4-10] | builder | **done**: `fc61eb8`; sandbox guard `ab9fddf` (decision 77); build `ab9fddf` **deployed 2026-11-25**, 1,527 offline tests pass; app settings read back by name (record gate `sandbox_test_field`, create gate `centralreach_creates_only`, update gate `centralreach_updates_only`); poller disabled, schedule 5 minutes; unsigned webhook POST returned 401 (E0.1 SU-1 hash check still runs) | `npm test`, `npm run check:requirements` |
| G0-2 | Script changes per the spec built, reviewed, `node --check` [superseded by R4-10] | builder | **owed**: the builder chat is rebuilding to Revision 3 (disk may still hold Revision 1 sets); second safety review owed; no `--write` of the e2e scripts until it passes; tracker E2E-SCRIPTS | spec section 9 |
| G0-3 | Commit and push of the scripts; Zeke's word [superseded by R4-10] | Zeke | owed (build commits f213e02, fc61eb8, ab9fddf are local, not pushed; check `git status -sb`) | `git rev-parse HEAD` |
| G0-4 | No real address in repo files (Zeke: "remove the email") | Zeke | owed | `git grep` finds none |
| G0-5 | Creates workflows ON; **date filter includes the E2 day** (today if run today) | Zeke (HS screen) | ON; **filter includes 2026-11-25: done by Zeke** (his words in the box above) **12/11 (R6-1):** the BCBA / BT/RBT creates workflows enrol on `send_to_onboarding` = "true" (Zeke AA4: re-pointed, COMPLETE); G0-5 / G0-5b expected PASS; a FAIL is a stop. | `--e2e-preflight --cutover-date <E2 day>` |
| G0-6 | [values: superseded by R4-8] Promote workflows ON (1935391552, 1935383679, 1935391616); trigger "is added to segment CR promote enrollment - <object>" (BCBA segment 1496; Case and BT/RBT segments assumed analogous, read at E1.1) | Zeke | ON; trigger read 2026-11-25: "Segment membership changed / is added to segment CR promote enrollment" (list 1496 for BCBA) | preflight |
| G0-7 | Webhook workflows (entry and refresh, three objects) filter on `sandbox_test_field` = Yes (Zeke: "already set up in the workflows as the gate"). The production segment filters are a **cutover item** (Zeke: "Leave this open for a cutover") | Zeke | sandbox field: done | preflight lists IDs and filters |
| G0-7b | **Each entry webhook workflow also triggers on `centralreach_creates_only` known** (or each creates workflow ends with a "Send a webhook" action), section 2 | Zeke (HS screen) | **done by Zeke 2026-11-25** ("centralreach_creates_on se set on the entry webhook workflows"); verify at the first create (E1.1 prints each trigger list; first create must be a webhook run) [re-enrolment check and smoke: superseded by R4-3, R4-11] | preflight prints each entry workflow's trigger list |
| G0-8 [no longer a gate: superseded by R5-C2 (Zeke 12/04, Messages F and G)] | Trigger lists: Case refresh 1931927833 holds P-3's list and `care_coordinator_email`; BCBA refresh holds `co_insurance_labels`, `nj_insurance_labels` and the four coordinator properties; every refresh workflow triggers on `staffing_status`, `case_status`, `dealstage` and the checklists. `sandbox_test_field` is in no trigger list [`workday_id` trigger on both employee refresh workflows: superseded by R4-5, G0-8b] | Zeke | **done by Zeke** ("New BCBA and Case properties are accounted for in the workflows"); read at E1.1 | preflight; `npm run check:triggers` |
| G0-9 | `referral_other` is a property sync of the Contact's "Referral - Other" | Zeke | open | preflight |
| G0-10 [REMOVED 2026-12-04, superseded by R5-C2: the owner is read through the owners API] | Coordinator workflows ON (Case 1933886108, BCBA 1932723082); Team Member 67210242697 (owner 161391908) active | Zeke | ON (not re-read) | preflight |
| G0-11 [REMOVED 2026-12-04, superseded by R5-C2: no Team Member record is read] | Team Member record for owner 28317035 (test-safe values) | another worker | **done**: Team Member 67339527758 exists for owner 28317035 with test-safe values; 167266469 has none on purpose; verify at E7.5 | preflight; 167266469 keeps none |
| G0-12 | **Hard gate.** The payor-status workflow "BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO)" is ON; the tester reads which status property and value add each `*_insurance_labels` option and fills `PAYOR_STATUS_PLAN`. No fallback to writing the label properties | tester | ON (Zeke); mapping not read [superseded by R4-8] | preflight; stop if unread |
| G0-13 [2026-12-04, orchestrator ruling: read and recorded, not a hard gate; the mirror no longer feeds the BCBA primary email: R5-C2] | ~~**Hard gate.**~~ BCBA email mirror (Contact email → BCBA `email`): the sandbox workflow exists and is ON. If not, Zeke copies the production workflow into the sandbox (set-up: same trigger "Contact `email` changed" on the associated BCBA Contact, same "copy to BCBA `email`" action, re-enrolment as in production), before E2 | tester; Zeke (set-up) | unknown | preflight |
| G0-14 | "BT - Active Cases Sync" ON and enrols the test BT/RBTs | tester | ON (Zeke, sandbox: "this is on") | preflight; fallback only if it does not enrol (BT-151 back to BLOCKED) |
| G0-15 | "Case - Board View - Stage Detail" ON (Zeke: "2. On") and enrols the test Cases. "Daily Counter Refresh" **1925725367**: read what it sets. Stage IDs read: First Three Days, Service Ready w/Start Date, the four Cleanup stages, and the BCBA stages Paused and Hired | tester | Stage Detail ON in the sandbox (Zeke); Daily Counter Refresh 1925725367 [values: superseded by R4-8] | preflight. Fallback only if Stage Detail does not enrol: X07b-3b by a named exception |
| G0-16 | ~~`nj_insurance_labels` holds `Aetna`, `Cigna`~~ **12/11 (coverage fix, R6-8): `nj_insurance_labels` holds `Aetna-NJ`, `Cigna-NJ` and `co_insurance_labels` holds `Aetna-CO`, `Cigna-CO`, `Carelon-CO` (sandbox GET 12/09, `sandbox-objects-check-2026-12-09.md` G11, G12); used by BL6-U2 by hand at E4.4. The NJ Aetna / Cigna payor status properties are not in the sandbox (Zeke 11/25), so the payor workflow does not set these options** | tester | done (Zeke) | preflight |
| G0-18 | P-22 property reads (LV-18 conditional legs) | tester | owed [superseded by R4-8] | preflight |
| G0-19 | Zeke's go-ahead for every Azure change of section 7, asked at its step | Zeke | owed | log |
| G0-20 | Label testing resumed for R6-2 | Zeke | owed | his word |
| G0-21 | Standing approval of the record writes (rounds 3, 6, 8, 10 and the hand-made records) | Zeke | **given**: "I've approved. Just write them and return the links" | — |

## 4. The record sets

All fresh, made by `create-test-records.mjs --e2e-sets` (spec 3.2). Names follow the guide's 11/20 note "Sandbox test record requirements" as amended on 11/24: SANDBOX-TEST-PLAN.md wins, so names end in "RN", apartments are Apt NA / NB / NC, the BCBA primary email is `email`, the personal email is `personal_email`, Workday test values are 7 digits. Every record gets `sandbox_test_field` = Yes at create (except the U-45a records), `test_record` blank, Entered blank, **both gate boxes blank**. The state follows the round (round mod 3: 1 NY, 2 CO, 0 NJ). Rounds 3, 6, 8, 10 are used; 5, 7 and 9 are not. [Contact-first order and no Workday ID at create: superseded by R4-1, R4-2]

| State | Set | Round | Pattern | Records pushed to CentralReach | Workday | Created by |
|---|---|---|---|---|---|---|
| NY | NY-W | 10 [round 13: superseded by R5-C1] | A (R1 values) | Case `CR Azure Test R10` (client Zeke Swanson Azure Test R10); BCBA Zeke Swanson BCBA Azure Test R10; BT/RBT 1 Jane Swanson Azure Test R10 (**BT**, New York); BT/RBT 2 Jill Swanson Azure Test R10 (**RBT**, New York) | BT/RBT 1 6029417 at create; BCBA temporary, 7741953 later (NY-WD) [superseded by R4-1, R4-4] | webhook (E3) |
| CO | CO-W | 8 [round 11: superseded by R5-C1] | B (R2 values) | Case R8; BCBA R8; BT/RBT 1 R8 (**BT**, Colorado only); BT/RBT 2 R8 (**RBT**, Colorado) | BCBA 3916582 at create; BT/RBT 1 temporary, 5729364 later (CO-14) [superseded by R4-1, R4-4] | webhook (E3) |
| NJ | NJ-W | 6 | C-full (R3 options, every field filled) | Case R6; BCBA R6; BT/RBT 1 R6 (**BT**, New Jersey only); BT/RBT 2 R6 (**RBT**, New Jersey) | all temporary [no temporary ID: superseded by R5-B3; NJ Client 1132647 on the Case from its create: R5-C1] | webhook (E3) |
| NJ | NJ-B | 3 | C (R3 values, with the blank-at-create legs: Guardian email, phone, state blank; Case `stateregion`, `postal_code`, gender, allergies, secondary insurance blank; BCBA and BT/RBT date of birth blank) | Case R3; BCBA R3; BT/RBT 1 R3 (BT, New Jersey only) | BT/RBT 1 8146275 at create [superseded by R4-1] | Case and BCBA: **poller, inside WH-503** (E5); BT/RBT 1: webhook inside the LV-26 window (E6.9) [open: R4-6] [superseded by R5-C1, R5-C5, R5-B4: all three are backup creates after the wait; no blank employee date of birth; the Guardian `location` stays blank on purpose] |

Each set also gets its Contacts (Guardian; BCBA Contact; BT/RBT 1 and 2 Contacts, associated as in the matrix "Every round creates") and BCBA 2 (HubSpot only) [order: superseded by R4-2]. The NJ-B set is the backup-path set. After E5 and E6.9 it is used only by the E10 failure chains (independent check M4).

**Extra and hand-made records** (each used once, never reused; none reaches CentralReach unless marked): [2026-12-04 changes to this list: R5-C1, R5-B5]

| Key | Record | Why it cannot reuse a set record | CR record |
|---|---|---|---|
| LV-29a / b [superseded by R4-7] | two BT/RBTs, Workday 5163947, R3 names `HM 29A / 29B` | the race needs two HubSpot records and one fresh Workday ID; inside WH-503 both are queued by the same poll, so the runs are concurrent (check S4) | 1 |
| LV-32a | BT, New Jersey;New York (R6 `HM 32A`); after its create and form read it ~~is the U-45 update-half record (E6.7)~~ has no further step (12/11 R6-9) | two work states at create; then a separate record for the untick | 1 |
| LV-32b | BT, work states blank (R10 `HM 32B`); after its create and form read it ~~is the G-7 / G-2 record (E6.8)~~ has no further step (12/11 R6-9) | blank work states; then a separate record for the updates untick | 1 |
| CR-400-B, CR-400-T | BCBA and BT/RBT (R10 `HM 400B / 400T`), one value CentralReach is expected to refuse (spec 3.3) | the forced CentralReach rejection | 0 if refused; at most 2 attempts each if accepted (inactivated at E16) |
| CO-30, X02-1, X01-4, X04-3a, X04-3b (R8); NJ-5, X03-1a, X03-1b (R3) | each missing one required field, or the X01-4 Cleanup stage | create errors | 0 |
| X01-4b, X01-4c, X01-4d | Cases in the other three Cleanup stages (check S9) | create skip per stage | 0 |
| G-4, ~~G-3, G-8, X02-3 (+ X07a-9),~~ G-5~~, X04-2~~ (12/11 R6-9: G-3, G-8, X04-2 removed; 12/11 pruning review: X02-3) | fresh negatives (R10), section E6 | fresh records only | 0 |
| U-45a-C / B / T | `sandbox_test_field` **not set**, Entered = Yes | record gate blank on the create path | 0 |
| ~~HM-LV28~~ (REMOVED 12/11, R6-9) | BCBA (R10) for the create-off window | LV-28 must not create | 0 |
| U-26, U-32 [superseded by R4-7], U-44, LV-15, LV-45R | duplicate or typed IDs (R10 / R8 / R6) | E11, E15 | 0 |

**New CentralReach records: 18** [recounted 2026-12-04 after Revision 5: still 18 = 12 W-set records, 3 NJ-B records, LV-32a, LV-32b, HM-LV26; LV-29 is not made (−1), HM-LV26 is (+1); +1 if HubSpot applies the LV-30 rule, +0 to 4 for CR-400: R5-C1, R5-C9] (12 W-set records, 3 NJ-B records, LV-29, LV-32a, LV-32b), **plus 0 to 4** if CentralReach accepts the CR-400 candidate values. The 11/24 plan made 23. [superseded by R4-8]

**Workday values (SU-9, before any write):** [superseded by R5-B3] 6029417, 7741953, 3916582, 5729364, 8146275, 5163947; by-hand values 7354186, 6512374, 5284617.

## 5. Stages in order

### E0. Deploy and configure (day 1)

| Step | Who | Command or click | Rows | Expected | Read-back | CR |
|---|---|---|---|---|---|---|
| E0.1 | Zeke's go-ahead; tester runs | readiness steps 6a-6e (poller disabled, stop, publish the G0-3 commit, dead-letter receiver typed by Zeke, start); `bash scripts/sandbox/su1-hash.sh <commit>` over every file of `src/` except `src/tests/` | SU-1 | Running; every file EQUAL; poller disabled | outputs | 0 |
| E0.2 [two backup-wait settings added to the read-back: R5-C2] | Zeke's go-ahead; tester runs | `az functionapp config appsettings set ... SYNC_RECORD_GATE_PROPERTY=sandbox_test_field SYNC_CREATE_GATE_PROPERTY=centralreach_creates_only SYNC_UPDATE_GATE_PROPERTY=centralreach_updates_only INTAKE_POLLER_SCHEDULE="0 */5 * * * *"`; `INCLUDE_TEST_RECORDS` absent; `ALLOW_EMPLOYEE_CREATE` true; `PUT_ONLY_MODE` false [the set is superseded by R4-10: G0-1 records the settings read back; E0.2 is a read-back only] | SU-3 | read back by name; kept for the whole run | appsettings (names and non-secret values) | 0 |

### E1. Pre-flight (day 1; read-only)

| Step | Who | Command | Rows | Expected | CR |
|---|---|---|---|---|---|
| E1.1 | tester | `node scripts/sandbox/create-test-records.mjs --e2e-preflight --cutover-date <E2 day>` | G0-5 to G0-18 checks, SU-6, SU-8, SU-11, LV-41 date filter (Z6: read from the definition) | every G0 line PASS; no record named for rounds 3, 6, 8, 10 exists; census clean; `sandbox_test_field` in no trigger list | 0 |
| E1.2 [values: superseded by R5-B3] | Zeke (production HubSpot read); tester (CR half) | `node scripts/sandbox/prod-review-reads.mjs .env --workday-ids 1774195,2602941,1391658,2572936,1938204,2847316,7354186,6512374,5284617`; `node scripts/sandbox/check-cr-record.mjs --e2e-workday-check` | SU-9 [Workday list: superseded by R4-1, 8146275 dropped] | 0 holders anywhere | about 20 |

### E2. Make the HubSpot records (day 1; no CentralReach call; standing approval)

| Step | Who | Command | Rows | Expected | Read-back | CR |
|---|---|---|---|---|---|---|
| E2.1 [read-back reads the owners, not `coordinator_export_status`; employees carry ~~Send to Credentialing = Yes~~ **`send_to_onboarding` = "true"** (12/11): superseded by R5-C2, R5-B1] | tester | `--e2e-sets` (plan), then `--e2e-sets --write` [split into E2.1a NY-W and E2.1b the rest, Contact first, gate values first: superseded by R4-2, R4-3, R4-8] | BR20, TRG-006, TRG-007, SU-7 | 4 sets: 15 pushed records, their Contacts, BCBA 2s; Entered blank; boxes blank | 60 s read-back per record: Contact mirrors filled by the property syncs; `coordinator_export_status` ready with the test names (stop rules 10 / 10b); `active_cases_count` set by the workflow (G0-14); the `*_insurance_labels` set by the payor workflow from the statuses (G0-12); BCBA `email` equal to the Contact email via the mirror (G0-13). **Prints one HubSpot link per created record** | 0 |
| E2.2 | tester | `--e2e-handmade --offline` (plan). Then the records are made by name, before the step that uses them, each time `--e2e-handmade --only <keys> --write`: **before E3.3:** `CO-30,X02-1,X01-4,X01-4b,X01-4c,X01-4d,X04-3a,X04-3b,NJ-5,X03-1a,X03-1b,DOB-B,DOB-T` **12/11 (coverage fix, R6-8): plus `Q8-4b,Q8-4b-T`; before E3.8: `Q8-OPT-B`; ~~before E6.5: `X04-2-B` (with `X04-2`)~~ (12/11 R6-9: removed)**; **after E3-NYW is PASS, before E3.3 reads them:** `LV-32a,LV-32b` (Yes in the create body: each is created in CentralReach at once); **before E3.4:** `CR-400-B,CR-400-T`; **before E3.6:** `HM-LV30`; **before E6.1 to E6.9:** `G-4`, then ~~`G-3,G-8,X02-3`~~ ~~`X02-3`~~, `G-5`, ~~`X04-2`,~~ `U-45a-C,U-45a-B,U-45a-T`, ~~`HM-LV28`,~~ `HM-LV26` (12/11 R6-9: G-3, G-8, X04-2, HM-LV28 removed; 12/11 pruning review: X02-3); **before E15.1:** `U-44,LV-15`, and `LV-45R` (after E3). **Never named:** `U2-3-B`, `U2-3b-T`, `LV-31-T`, `LV-31-C`, ~~`HM-REENROL-B`~~ (12/11: removed from the plan), `HM-DUPWD-B`, `HM-DUPWD-T` | (set-up) | hand-made records of section 4; links printed | `handmade-e2e.json` | 0 |

### E3. Webhook creates, every entity in every state (day 1; poller off, all workflows ON)

| Step | Who | Command or click | Rows | Expected | Read-back | CR |
|---|---|---|---|---|---|---|
| E3.1 [smoke split and employee `waiting`: superseded by R4-1, R4-3; employee results, REENROL: superseded by R5-B1; Case label sets per state, LV-17 wording, RP-NONE and FUT-NONE reads, X05-1 read moved to E7.2b: R5-C3; BT/RBT labels, dates, header label 1131825, NJ labels: R5-T1] | tester | `--e2e-push E3-ENTER-W --write`: Entered on NY-W (BT/RBT 1, BT/RBT 2, BCBA `Yes`, Case `Yes`), 3 minutes later CO-W (Case `CDE;Yes`), 3 minutes later NJ-W (Case `Yes; Insurance Card(s)`) | NYW-C/B/T/T2, COW-C/B/T/T2, NJW-C/B/T/T2, G-1, G-1c, BR1, BR2, BR3, BR5, BR6, BR13, BR16, BR19, BR20, LV-41, BR4-P, G-9, SU-4, LV-17, X05-1 (the first-stage staffing value set by the Stage Detail workflow is a lead value: no label sent), CO-6, CO-8, CO-15, CO-16, CO-17, CO-18, CO-19, CO-25, CO-26, X07a-7, B11-1, BL6 | Per record: Entered → the creates workflow ticks the box (history source = its ID) → **WEBHOOK ARRIVAL** (G0-7b) → one create. NY-W BT/RBT 1 ESID 6029417 `success`; CO-W BCBA ESID 3916582 `success`; the others ESID = HubSpot ID, `waiting`. CR ID and link written back (SU-4). The promote workflow ticks the updates box after the segment join (BR4-P: T1, T2, T3 within 15 minutes, stop rule 5). The 150 s label retry runs the update if T3 came first; otherwise `skipped gate: update`, and the poller finishes it after the tick once the poller is on (G-9, read in E5). No second create (BR3; the double send ends `SYNC_IN_PROGRESS` or `skipped gate: update`). No WEBHOOK ARRIVAL within 15 minutes after a writeback (LV-17). **Any create whose first run is not a webhook run: FAIL (finding)** | `e2e-check.sh E3-W`: every field and label of the 12 records against the create values of the set | about 215 |
| E3.2 [138851 and 140495 source: superseded by R5-C3, R5-B7] | Zeke (CR screen) | look at 138851 on the NY-W client and 140495 on the NY-W BCBA | CC-1, C10, B11-1 | three lines | Zeke's line | 0 |
| E3.3 [DOB-B added, NJ-5 property: superseded by R5-B1; DOB-T: R5-T2; Q8-4b, Q8-4b-T, E3.8: R6-5, R6-8] | tester | `--e2e-push E3-ENTER-HM --write`: Entered = Yes set last on CO-30, X02-1, X04-3a, X04-3b, X01-4, X01-4b/c/d, NJ-5, X03-1a, X03-1b; LV-32a, LV-32b | CO-30, X02-1, X04-3, X01-4, NJ-5, X03-1, LV-32, CASE-164 (create leg, four stages) | hand-made: HubSpot `error` naming the field, no create; X01-4 to X01-4d `skipped` `excluded_stage`; LV-32a / b one create each | `e2e-check.sh E3-HM`; Zeke reads the two LV-32 forms | about 40 |
| E3.4 | tester | `--e2e-push E3-CR400 --write`: Entered = Yes on CR-400-B, then CR-400-T (candidate 1); if CentralReach creates it, candidate 2 on a second hand-made record (spec 3.3) | CR-400 (BCBA-150, BT-154, TRG-301) | CentralReach answers 400 / 409 → HubSpot `error`, no CR ID written, no retry loop. If both candidates are accepted, the lines fall back to OFFLINE-ONLY (P2) and the created test employees are inactivated at E16 | `e2e-check.sh E3-CR400` | about 10 to 25 |
| E3.5 | Zeke (go-ahead: test record); tester runs; Zeke (CR screen) | `node scripts/sandbox/test-cr-label-read-lag.mjs --part 2 --run --cr-id <NY-W BT/RBT 1 CR ID>` (spec 7: the script takes the fresh employee and reads its resting labels first): Zeke adds Clinic 1052655, presses Enter, later removes it; then `check-cr-record.mjs --fresh-label-read --run --cr-id <same>` | **R6-2 (gate before E4)**, R6-1 | the fresh read shows 1052655 at the first read after Enter; resting labels restored and confirmed; R6-1 HTTP 200 | verdict lines | about 19 |
| E3.6 [Entered on HM-LV30 is ~~`send_to_credentialing` = Yes~~ **`send_to_onboarding` = "true"** (12/11, D-2026-12-11-04; label Yes): superseded by R5-T2] | Zeke's go-ahead (forced: a sandbox validation rule on BT/RBT `employee_id`, at most 3 characters); tester runs | `--e2e-push E3-LV30 --write`: rule on → Entered on a **separate** hand-made BT/RBT `HM LV30` (R8) → read → rule off → one `home_apt` edit | LV-30 | create 200, writeback rejected, `error`; next run finds the employee by record ID and links it, no second create | `e2e-check.sh E3-LV30` | about 20; **+1 CR record** if HubSpot applies the rule (else P2 fallback, no create) |

Stop: R6-2 FAIL → no E4 step starts.

### E4. Webhook updates, every field and label in every state (day 1; poller still off)

| Step | Who | Command or click | Rows | Expected | Read-back | CR |
|---|---|---|---|---|---|---|
| E4.1 | Zeke (CR screen) | NY-W client: hand-add School 1052688, ~~Pending 97151 Services 1156742~~ **Pending 97153 Services 1156744 (12/11, R6-4: 1156742 is sent again)**, Aetna NY 1082497; Chosen Name `AzT Chosen`, Middle Initial `Z`; a primary payor and a diagnosis code if the screen allows. NY-W BCBA and BT/RBT 1: Job Title `Azure Test Job Title`, Chosen Name. NY-W BT/RBT 1: one pay type, one pay code, one language from the screen's lists | HAND-L, UW-1, UW-2, UW-4, UW-5, PT-3 (set-up) | saved | Zeke's line | 0 |
| E4.2 | tester | `check-cr-record.mjs --e2e E4-BASE` (unmapped save on the three NY-W records) | UW-3 | markers listed; SSN shape absent / blank / sendable (stop rule 7) | block | about 15 |
| E4.3 | tester | `--e2e-push E4-META --write` (one metadata-only edit each on the NY-W records) | UW-1, UW-2 (metadata-only), HAND-L | no `update` in crCalls; ~~1156742~~ **1156744** removed, 1052688 and 1082497 kept; UNMAPPED_KEPT = yes | `e2e-check.sh E4-META` | about 25 |
| E4.4 [BL6-U2 by hand on the NJ-W BCBA: R6-8; B11-4 result, B4-DIFF read: superseded by R5-B7, R5-B8; the BCBA manual Contact step MAN-B7 runs at E4.5c with the BT/RBT step, not at E4.4b: R5-B2; U-49 result, Medicaid state, main label ~~swap~~ **after U1 (12/09 label rules: no W Case swaps; see R5-C4)**, label reads: R5-C4; BT/RBT date of birth on the record; labels after U1: R5-T4] | tester | `--e2e-push E4-U1W --write`: the U1 table (spec 4) on the three W sets: every mapped and Contact-mirrored property changed once; label drivers (type BT ↔ RBT on both BT/RBTs, work states, licensure, billing hold, payor statuses → the workflow moves the credential labels, `assign_states`); association-derived fields (Primary BT 1 ↔ 2 swap; BCBA 2 added as IA); Guardian edits 3 minutes apart; allergies explanation `unknown` (NY), `Not sure` (CO), `NKA` (NJ); physician `Dr AzT N U1, MD`; NY-W: owner → 167266469 (B11-4), date of birth cleared with a core `city` edit (U2-4, U2-5). **No hand-set `staffing_status`** (stage moves only: E5, E7); `case_status` Warm ↔ Cold only if G0-15 shows no workflow sets it, else by its stage move | U-01, U-02, U-03, U-04, U-06, G-6, BR10, U-17, U-19, U-21, U-21b, U-22, U-27, U-33, U-36, U-41, U-46, U-48, U-49, K1, K2, K5, MIR-1, X01-3, X07b-1, X07b-2, C24-F, CO-11, CO-23a, CO-23c, CO-23e, CO-23g, CO-27, CO-29, NJ-13a, NJ-13c, NJ-13e, NJ-13g, NJ-17, NJ-20, BL6-U1, BL6-U2, B11-4, U2-4, U2-5, UW-1 to UW-5, PT-3, LV-14, LV-21, LV-22, LV-23, LV-24, G25-ALG, G25-PHY, NYW-U1, COW-U1, NJW-U1 | one webhook run per edit cycle, each with a WEBHOOK ARRIVAL; every field equals its U1 value; label sets as expected; dates unchanged after a blank; UNMAPPED_KEPT = yes; B11-4 warning, no 140495 write | `e2e-check.sh E4-U1W` (`--step u1` on 12 records, unmapped compare on 3) | about 360 **12/11 (R6-2; round 5: Zeke C1 a, C2 a, C3 b; D-2026-12-11-01; the (12/09 label rules) text of this line is withdrawn):** the main label swaps with `case_status` on every W Case (see R5-C4 line note). |
| E4.5 [four records, trigger gate, then new E4.7: superseded by R4-4, R4-5, R4-8; then manual Contact step E4.5c (MAN-B7): R5-B2; values, `success`, 148668, no E4.7: superseded by R5-B3; BT/RBT values; UNF-T leg (a); then manual step E4.5c (MC-T leg 1): R5-T5, R5-T3] | tester | `--e2e-push E4-WD --write`: NY-W BCBA `workday_id` 7741953; CO-W BT/RBT 1 `home_apt`, then (separate push) `workday_id` 5729364 | NY-WD, CO-14a, CO-14 | `waiting` "Replace the temporary…", ESID still the HubSpot ID | `e2e-check.sh E4-WD` | about 25 |
| E4.6 | tester (forced HubSpot burst) | `node scripts/sandbox/hubspot-429-burst.mjs`, then `--e2e-push E4-LV07 --write` (one CO-W Case edit) | LV-07 | a 429 and a wait of at least Retry-After; `success` | `e2e-check.sh E4-LV07` | about 5 |

### E5. Poller on; the webhook-503 backup window WH-503 (day 1)

| Step | Who | Command or click | Rows | Expected | Read-back | CR |
|---|---|---|---|---|---|---|
| E5.1 [only on Zeke's word after the smoke, and G0-22 clean: superseded by R4-3, R4-11] | Zeke's go-ahead; tester runs | poller on: `AzureWebJobs.intakePoller.Disabled=false` | SU-2, G-9 | first poll line; any E3 create left with labels unconfirmed is finished by an `intakePoller` / `employeePoller` run after its promote tick (G-9) | `e2e-check.sh E5-POLLON` | about 20 |
| E5.2 | **Zeke's go-ahead (Azure change)**; Zeke runs | Zeke keeps the webhook client secret value at hand (the HubSpot app's settings page shows it), then removes the app setting `HUBSPOT_WEBHOOK_CLIENT_SECRET` | WH-503 start | every webhook now answers 503 `MISSING_WEBHOOK_SECRET` (`src/functions/hubspotWebhook.mjs:67-72`); HubSpot keeps it to retry; the poller is unaffected | appsettings names | 0 |
| E5.3 [(a) NJB-B `waiting`: R4-1; (b), (h) held: R4-7; (d) held: R4-8; NJB-T poller create open: R4-6; (a) employee backup creates and the not-due check: R5-B4; (b), (h) not run: R5-B5; (f) `success`: R5-B3; (a) Case backup create after the wait and NJB-C-ND, (g) stage 1136629068 "Service Ready" and its label: R5-C5; NJB-T labels; BT/RBT missed-edit legs `success`: R5-T6] | tester | `--e2e-push E5-BACKUP --write`, all inside the window: (a) Entered on the NJ-B Case (`Yes; Insurance Card(s)`) and BCBA; (b) LV-29a and LV-29b in one batch update; (c) the missed edits: one mapped field on each NY-W, CO-W and NJ-W Case, BCBA and BT/RBT 1 (9 records; NYW-BK, COW-BK, NJW-BK); (d) CO-W Guardian `phone` (GS-1 b); (e) CO-W BT/RBT 1 `integration_last_write` a day ahead, then `home_apt` (LV-37); (f) NY-W BCBA checklist "External System ID" ticked alone (NY-WD poller leg); (g) X07b-3b poller leg: each W Case moved to stage "Service Ready w/Start Date", so the Stage Detail workflow sets `staffing_status`; (h) Entered = Yes on hand-made U-26 (duplicate Workday 3916582) | NJB-C, NJB-B, LV-29, NYW-BK, COW-BK, NJW-BK, GS-1, LV-37, NY-WD (BCBA-027), X07b-3b (poller), U-26 (`error`, lookups only), U2-6 (NJ-B blanks), NJ-8 (first half), NJ-10, NJ-14, NJ-18, X07a-2, X07a-5, X07a-6, B11-1 | webhook arrivals answer 503 (logged); every run's `source` is the poller. NJ-B: one create each, blanks reach CR blank, BCBA date of birth sent as 2000-01-01 with the warning; R3 go / no-go keys (stop rule 9). LV-29: one create POST, the other run `waiting` / `error` (holder) or `SYNC_IN_PROGRESS`, one CR employee, contention recorded. Missed edits: `update` with the edited field only. GS-1 (b): `core.PhoneCell` in `changedFieldNames`. LV-37: queued anyway. NY-WD: `noop`, HubSpot `error` CHECKLIST_STILL_TEMPORARY. X07b-3b: the workflow's value; its staffing label on, the previous off | `e2e-check.sh E5-BACKUP` (after two poll cycles) | about 150 |
| E5.4 | **Zeke's go-ahead**; Zeke runs | set `HUBSPOT_WEBHOOK_CLIENT_SECRET` back; read back the name | WH-503 end, TRG-273 | within HubSpot's retry schedule the retried webhooks arrive and are accepted (202); their runs end `noop`, `skipped gate: update` or a normal update; **no second create** (BR3) | `e2e-check.sh E5-RETRY` (`since` 6 h; run again on day 2 if no retry has arrived) | about 40 |
| E5.5 [`success`, then manual step E5.6 LOOP-B, LOOP-C, LOOP-T: superseded by R5-B3, R5-B8, R5-C5, R5-T7] | tester | `--e2e-push E5-UNTICK --write`: NY-W BCBA checklist unticked (it was ticked in E5.3 f) | NY-WD, WD-1 | `noop`, HubSpot `waiting` "Replace the temporary…" | `e2e-check.sh E5-UNTICK` | about 5 |

The window lasts from E5.2 until two poll cycles after the last E5.3 edit (about 20 minutes) [superseded by R5-C5: until 15 minutes after the later NJ-B backup clock, and not less than two poll cycles after the last E5.3 edit]. Nothing else runs in it (stop rule 13).

### E6. Negatives and the remaining forced creates, on fresh records used once (day 1; production mode)

| Step | Who | Command or click | Rows | Expected | Read-back | CR |
|---|---|---|---|---|---|---|
| E6.1 | tester | `--e2e-push E6-G4 --write`: one mapped edit on hand-made G-4 (both boxes blank, Entered blank) | G-4 | no WEBHOOK ARRIVAL, not queued, no CR call | `e2e-check.sh E6-NEG` (after every E6.1-E6.8 step; 12/11 R6-9: E6.1, E6.4, E6.6 remain) | 0 |
| E6.2 [**REMOVED 12/11 by R6-9 (pruning: hand tick of the updates box)**] | Zeke (HS screen) ticks `centralreach_updates_only` on G-3 (BT/RBT), G-8 (BCBA), X02-3 (Case); tester edits one mapped field each | `--e2e-push E6-G3 --write` | G-3, G-8, X02-3, BR4 | the refresh webhook arrives (updates segment + field); the worker: no CR ID → create path → `skipped` `record_gate` `gate: create`, `crCalls` empty: the worker's own gate check, live | as above | 0 |
| E6.3 [**REMOVED 12/11 by R6-9 (12/11 pruning review: hand tick of the creates box)**] | Zeke (HS screen) ticks the creates box on the X02-3 Case; tester sets its Entered = `CDE` (no Yes) | `--e2e-push E6-ENY --write` | X07a-9 | the entry webhook (Entered changed) arrives; the run ends `skipped` `entry_not_yes`, no CR call; the poller does not queue it (its Entered holds no Yes). Clear Entered | as above | 0 |
| E6.4 | tester | `--e2e-push E6-G5 --write`: `firstname` edit on the Guardian Contact of hand-made Case G-5 (both boxes blank) | G-5 | no CR call on any path | as above | 0 |
| E6.5 [**REMOVED 12/11 by R6-9 (pruning: ticking test)**] [the three X04-2 edits: superseded by R5-T2; the X04-2-B BCBA leg: R6-8] | tester | `--e2e-push E6-X042 --write`: hand-made X04-2 Entered `Yes - Generic`, a minute later `No- Made Inactive`, then blank | X04-2, X04-2b | the creates workflow does not enrol it (Yes only); no create | as above | 0 |
| E6.6 | tester | `--e2e-push E6-U45 --write`: Entered = Yes on U-45a-C / B / T (`sandbox_test_field` never set) | U-45 (create half) | the creates workflow ticks the box; no webhook (field filter), not queued (poller filter), no CR call; never ticked later | as above | 0 |
| E6.7 [**REMOVED 12/11 by R6-9 (pruning: record-gate untick)**] | tester | `--e2e-push E6-U45U --write` on LV-32a (linked): one mapped edit, then `sandbox_test_field` unticked within 30 seconds; 10 minutes later a second edit. **Never re-ticked** (Zeke "1 NO") | U-45 (update half, worker race leg), BT-032 | if the first webhook arrives after the untick: `skipped` `record_gate` `gate: update`, no CR call (else an ordinary update, recorded, and the worker leg stays as G-3's); the second edit: no webhook, not queued, nothing | as above | about 5 |
| E6.8 [**REMOVED 12/11 by R6-9 (pruning: updates-box untick)**] | Zeke (HS screen) unticks `centralreach_updates_only` on LV-32b (linked); tester edits one mapped field. **Never re-ticked** | `--e2e-push E6-G7 --write` | G-7, G-2 (skip leg), BR4-CU legs (CASE-184, BCBA-011, BT-034, TRG-076, TRG-145, LBL-085) | no webhook (updates segment), not queued, no CR call | as above | 0 |
| E6.9 [**12/11 R6-9: the LV-28 window is REMOVED; LV-26 stays**] [LV-26 on the hand-made HM-LV26, `success`; NJB-T is created at E5.3 a: superseded by R5-T2, R5-B4] | Zeke's go-ahead (Azure), one window each; tester | `--e2e-push E6-LV28 --write`: `ALLOW_EMPLOYEE_CREATE=false` → Entered on HM-LV28 → read → setting back to true → Entered cleared (no create ever). Then `--e2e-push E6-LV26 --write`: `CR_BASE_URL` → an unroutable address → Entered on the NJ-B BT/RBT 1 → read the first run → restore within 50 s, before the 60 s retry | LV-28; LV-26, NJB-T | LV-28: `waiting` "Employee create is turned off", no create. LV-26: lookup with no answer → no create, temporary failure; the retry creates it once (ESID 8146275, `success`) [superseded by R4-1: `waiting`, ESID = HubSpot ID; record open: R4-6] | `e2e-check.sh E6-LV28`, `E6-LV26` | about 20 |

Stop rule 3 applies to every E6 step: any CR call on a negative record stops the run.

### E7. Production-mode rows (day 1 evening or day 2; webhooks and the 5-minute poller on; first `source` recorded) [E7.1 c before E10.1: superseded by R4-11]

| Step | Who | Command or click | Rows | Expected | Read-back | CR |
|---|---|---|---|---|---|---|
| E7.1 [NJ-16 cause, U-16 and CO-13 results, manual steps E7.1 c2 (DIS-COLD) and E7.1e (UNF-C): superseded by R5-C6; WD-2, WD-3, B11-3, UNF-B: R5-B7, R5-B8; BT/RBT legs CO-20, NJ-7, U-38, BR12; NJ-9 REMOVED; manual step E7.1e: superseded by R5-T8, R5-T3] | Zeke's go-ahead (forced: the Supervising 247 limit raised); tester | `--e2e-push E7-RULES --write` in sub-pushes, each with one Case property edit: **a** NY-W roles U-07, U-08, U-10, U-13, U-05, U-20; NY-W BCBA Entered blank + `gender_new` (U-23); NY-W BCBA `medicaid_id__ny`, `cr_billing_hold_label` Yes → No (WD-2, WD-3); CO-W `--grad-permit-link` + Case edit (CO-5); CO-W BT/RBT 1 `location` Colorado;New York (CO-20); CO-W service street (CO-29 no split); CO-W BCBA `location` + New Mexico (CO-22); NJ-W BT/RBT 1 BT → RBT + New Jersey;New York (NJ-7); NJ-W Case owner removed (NJ-16); NJ-W BCBA owner removed (B11-3); NJ-W BT/RBT 1 `location` + Virginia (NJ-12); **b** NY-W U-11, U-09; CO-W licence → Yes (CO-7, CO-21) + edit (CO-4); LV-05 (CO-W Case with the CO-W and NJ-W BCBAs as Grad Permit holders, then one not); **c** NY-W U-11 end, U-12, X02-4; NY-W BCBA → Paused + field, → Hired + field (OBJ-021, BCBA-003); NY-W BT/RBT 1 Entered cleared + `home_apt` (U-38); NY-W BT/RBT 1 Entered `Yes - Generic` + field, then `No- Made Inactive` + field (BR12); NY-W Case → Paused + edit, then back (U-16); CO-W Case → Paused, → Discharged, then back (CO-13); CO-W `stateregion` "Brooklyn" then back (CO-31); NJ-B BCBA Contact `city` and NJ-B BT/RBT 1 Contact `city` (core edits on the placeholder-date employees, before E10: NJ-19, NJ-9); **d** NY-W supplier typed (U-14), BT associations back; LV-06 (On Leave 233 + one unmapped property on the NY-W Case, a label-only association change: no webhook, so the poller proves it); LV-40 [only if G0-15 shows `case_status` is not workflow-owned: superseded by R4-8] (CO-W Guardian `location` CO → New York → CO; NJ-W Case Warm → Cold keeps NJ Client; NY-W Case Warm → Cold keeps NY Client); X02-5 (a second Guardian associated to the NY-W Case, its `phone` changed: only the first is sent); X07b-1b (three association edits on the CO-W Case with one Case edit each, a few minutes apart) | U-05, U-07 to U-14, U-16, U-20, U-23, U-38, WD-2, WD-3, CO-4, CO-5, CO-7, CO-13, CO-20, CO-21, CO-22, CO-29, CO-31, NJ-7, NJ-9, NJ-12, NJ-16, NJ-19, B11-3, X02-4, LV-05, LV-06, LV-40, BR12, X02-5, X07b-1b, BT-151 (NJ-8 end: the count by the workflow) | per the matrix rows; `source` recorded per run (LV-06: poller) | `e2e-check.sh E7-RULES` | about 230 |
| E7.2 [stage labels; then E7.2b (script), E7.2c and E7.2d (manual): superseded by R5-C6] | tester | `--e2e-push E7-STAGE --write`: each W Case moved to "First Three Days" | X07b-3b (webhook leg), CO-10, TRG-161, TRG-202, TRG-274, CLB-039, BR18 | the Stage Detail workflow sets "Staffed 97153" (history source = that workflow); the refresh webhook (`staffing_status` trigger) arrives; 1156746 on, the previous staffing label off, in NY, CO and NJ | `e2e-check.sh E7-STAGE` | about 30 |
| E7.3 [held: superseded by R4-8] **(12/09 label rules) 12/09: dropped from this run (new test records only)** | tester | `--e2e-push E7-RELABEL --write` (NY-W Case): swap Primary BT 1 / 2, RE removed + edit; BR17 relabel 223 → 229; BT 2 removed; relabel back | X01-2, BR17, STF-025, STF-052 | per the matrix | `e2e-check.sh E7-RELABEL` | about 40 |
| E7.4 | tester | `--e2e-push E7-RACE --write`: one NY-W Case edit 1-2 minutes before a poll tick (U-43), one NY-W BT/RBT 1 edit beside it (LV-33) | U-43, LV-33, BR14, TRG-234, TRG-253, TRG-311, TRG-319 | one CR write per record; the other run `SYNC_IN_PROGRESS` / `noop` | `e2e-check.sh E7-RACE` | about 25 |
| E7.5 [owner rule, deactivated owner 53599323, CC-BLANK REMOVED: superseded by R5-B7; the Case legs C10 owner change and C10 deactivated owner: R5-C6] | tester; Zeke (HS screen) | B11-2: NY-W BCBA owner → 28317035 (verify G0-11 first). Then CC-BLANK: Zeke clears the email on 28317035's Team Member record; tester re-saves the owner on the NY-W BCBA and sets the NY-W Case owner to 28317035; Zeke puts the email back after the read | B11-2, TRG-243, CC-BLANK, G25-CC | B11-2: the coordinator workflow sets `ready` with the new names; 140495 the new three lines. CC-BLANK: 138851 and 140495 hold two lines, no empty line | `e2e-check.sh E7-B11` | about 25 |
| E7.6 | Zeke (CR screen) | read the forms of the NY-W BT/RBT 1 (after U-21b) and BCBA (after U-23) | LV-27 | unchanged | Zeke's line | 0 |

### E8. Day-1 evening set-ups

| Step | Who | Command or click | Rows | CR |
|---|---|---|---|---|
| E8.1 | tester | `--e2e-push E8-SETUP --write`: one association-only change on the NY-W Case (U-15); NJ-W BT/RBT 1 `first_name` blank (LV-42) | U-15, LV-42 | about 5 |
| E8.2 [the noted BT/RBT label set includes 1131825: R5-T9] | Zeke (CR screen) | remove the NJ state label on the NJ-W client (LV-03); note, then remove every label on the CO-W BT/RBT 2 employee (LV-04 a) | LV-03, LV-04 (a) | 0 |
| E8.3 | tester | `--e2e-push E8-AT --write --at 07:59:30Z` (one `home_apt` edit on the CO-W BT/RBT 1; the session stays open, or Zeke runs it) | LV-04 (b) | 0 |
| E8.4 | **only on Zeke's ruling** (Azure change) | remove `INTAKE_POLLER_SCHEDULE` for the night (production hourly default), put it back on day 2 | S8-4 | 0 |
| E8.5 | tester | census | SU-11 | 0 |

### E9. Day-2 reads

| Step | Who | Command | Rows | Expected | CR |
|---|---|---|---|---|---|
| E9.1 [WD-5 REMOVED as a live row: R5-B8] | tester, **after 08:00 UTC** | `e2e-check.sh E9-SWEEP` (`since` 30 h) | S8-1, S8-2, U-15, WD-5 (NY-W BCBA), U-45 (sweep half: not queued), LV-03, LV-04, LV-42, CLB-132, LBL-079, (S8-4 if E8.4 ran) | `dailySweep` runs for every linked test record; U-15 reached CR by the sweep; LV-03 label posted back; LV-04 (a) exactly 1 retry, "Retries used up", one dead-letter and one email; (b) recorded; LV-42 a `dailySweep` run ending `error`, no CR write | about 130 |
| E9.2 | tester, **after 10:15 UTC** (05:00 Eastern = 10:00 UTC), only if G0-15 showed the Daily Counter Refresh 1925725367 changes `staffing_status` on a Case in one of the test Cases' stages | `e2e-check.sh E9-0500` | X07b-3b (no-user-edit leg) | a `staffing_status` change by 1925725367 at about 05:00 Eastern with no user edit, consumed by the integration (first `source` recorded). If the workflow changes nothing on the test Cases: the leg is an exception for Zeke (named, not hand-set) | about 10 |
| E9.3 | Zeke (CR screen); tester | Zeke restores the CO-W BT/RBT 2 labels; `--e2e-push E9-RESTORE --write` (NJ-W `first_name` back) | restores | `success` [superseded by R4-1: `waiting`] [2026-12-04: `success` again, no BT/RBT waits for a Workday ID: superseded by R5-B1, R5-T9] | about 15 |

### E10. Failure chains on the NJ-B set (day 2, start early; about 5.5 hours; NJ-B is not edited by any other step) [starts only after E7.1 c: superseded by R4-11]

| Step | Who | Command or click | Rows | Expected | CR |
|---|---|---|---|---|---|
| E10.1 [then the manual step E10.2 (NJ-20), the last edit on the NJ-B Case: R5-C10] | Zeke (CR screen); tester | Zeke notes then removes every label on the NJ-B client and on the NJ-B BT/RBT 1; `--e2e-push E10-FAIL --write` (one mapped edit each). Zeke restores both as soon as "Retries used up" shows, before the next poll (stop rule 13) | S8-3c, S8-3, BR14, BR15, CASE-198, API-033, CLB-120, CLB-158, CLB-159, TRG-171, TRG-295, TRG-296, TRG-321, TRG-330 | `CR_LABEL_READ_EMPTY`; retries 60 s / 300 s / 15 min / 1 h / 4 h; "Retries used up"; dead-letter +1 each; one alert email each | about 120 |

### E11. Error pushes and forced windows (day 2; NJ-B excluded)

| Step | Who | Command or click | Rows | Expected | CR |
|---|---|---|---|---|---|
| E11.1 [U-24 / U-30 expectations: R4-4; U-32 held: R4-7; U-24, U-30 HELD: R5-B6; U-32 not run: R5-B5; U-39 manual (MC-T leg 3): R5-T3, R5-T10; U-28 moved to E11.1b after E11-RESTORE-A: superseded by R4-9] | tester | `--e2e-push E11-ERR-A --write`: NY-W BCBA `workday_id` → 7354186 (U-24, K2); NY-W BT/RBT 1 → 6512374 (U-30, WD-4); NY-W supplier → "Azure Test Supervising 10 BCBA" (U-14b); NJ-W Guardian `phone` `555-01` (C8 unreadable); NJ-W BCBA `personal_email` `azure-test-not-an-email` (B9); NJ-W BT/RBT 1 Contact `phone` `12345` (U-39); CO-W BT/RBT 2 and CO-W BCBA `test_record` = true (U-29), CO-W Case `test_record` = true + one edit (U-29b); hand-made U-32 (NY-W BT/RBT 1's 6029417) Entered = Yes (webhook path); CO-W BCBA → Terminated + one field (U-28), CO-W BT/RBT 1 → Terminated + one field (U-35), then both → Resigned + one field (X01-1, X07b-2) | U-14b, U-24, U-28, U-29, U-29b, U-30, U-32, U-35, U-39, X01-1, X07b-2, WD-4, B9 / C8 unreadable, BR7, BR8, BR11 | per the matrix: `error` with no CR write (lookups only for U-32), `skipped` `test_record` (U-29, U-29b), updates sent for X01-1 **12/11 (R6-5; D-2026-12-09-18):** C8 (NJ-W Guardian `phone` `555-01`) and B9 (NJ-W BCBA `personal_email`) are skips: `success`, `last_sync_error` "Synced; not sent (unreadable value): phone" / "... personal_email", CentralReach unchanged (`e2e-check.sh E11-ERR-A` judges the skipNote). Part 1 read first (the manual line in the push); part 2 writes the paired good edits (C8: a Case tag on the NJ-W Case; B9: `medicaid_id__nj`) while the bad values are held; read them in CentralReach by hand (`check-cr-record.mjs`; not read = NOT PROVEN); then `E11-RESTORE-A`. | about 40 |
| E11.2 [U-25 `success`: superseded by R5-B3; U-31 and U-34 `success`: R5-T10] | tester | `--e2e-push E11-ERR-B --write`: CO-W BCBA checklist ticked with `workday_id` blank (U-25); NJ-W BT/RBT 1 `workday_id` blank + checklist (U-31); CO-W BT/RBT 1 `651237`, then 5729364 back (U-34); NY-W supplier blank (U-14c); NJ-W BT/RBT 2 `first_name` blank (X04-3 update leg) | U-14c, U-25, U-31, U-34, X04-3 (update leg) | per the matrix | about 25 |
| E11.3 [LV-19, LV-25 held: superseded by R4-8] | **Zeke's go-ahead for each Azure or schema change** (one window each, restored with a read-back; other pushes paused, the window's run list read for records outside the step: stop rule 18) | `--e2e-push E11-FORCED-<n> --write` with n = LV-08 (custom-object read scope off the sandbox private app; NY-W Case + BT/RBT 1), LV-16 (`HUBSPOT_CR_CONTACT_ID_PROPERTY` = `azt_missing_cr_id`; CO-W Case), LV-18 (unreadable values, one per record across the W sets), LV-25 (`INCLUDE_TEST_RECORDS` = true; the U-29 records), LV-35 (`SYNC_UPDATE_GATE_PROPERTY` = `none`, then `SYNC_RECORD_GATE_PROPERTY` = `azt_missing_gate`; NY-W Case), LV-19 (five property archives one at a time; CO-W records) | LV-08, LV-16, LV-18, LV-19, LV-25, LV-35 | failed reads end `error`, no CR write, nothing cleared; LV-25 runs not skipped `test_record`. **(12/09 label rules) LV-19 and LV-25: 12/09: dropped from this run (new test records only). LV-18 legs BCBA-102 (BCBA primary email) and BT-078 (BT/RBT `email`): 12/09: no normalization change for now; as built an unreadable value fails the record; pending follow-up from United Care; HELD = NOT PROVEN** **12/11 (R6-5; D-2026-12-09-18):** LV-18 legs are skips, not errors: part 1 (BCBA-110, BT-084, CASE-045, BCBA-098, CASE-050, CASE-112) → `success` + skipNote each (`e2e-check.sh E11-FORCED-LV18`); part 2 after that read: one paired good edit per record (Q8-PAIR), read in CentralReach by hand; restores at E12.1. The "as built an unreadable value fails the record" sentence is withdrawn. BCBA-102 / BT-078 (`E11-FORCED-LV18-MAL`) stay HELD by `MALFORMED_EMAIL_HOLD` in the script as it stands: NOT PROVEN in this run unless the script owner removes the hold and adds the paired good edit Q8-4 b asks for (R6-5). | about 90 |

U-26 (the hand-made BCBA holding CO-W BCBA's Workday 3916582) runs inside WH-503 (E5.3 h), so its run is the poller leg of TRG-015, TRG-064 and TRG-069. [superseded by R4-7]

### E12. Restores and linked checks (day 2)

| Step | Who | Command or click | Rows | Expected | CR |
|---|---|---|---|---|---|
| E12.1 | tester | `--e2e-push E12-RESTORE --write`: every E11 value back; NY-W BCBA re-added as Supervising 247 | restores, X01-2 (247 leg) | as before E11 | about 40 |
| E12.2 [checklist legs end `success`, never `waiting` or an error: superseded by R5-B3; BT/RBT checklist legs `success`; U-37 keeps 148668: superseded by R5-T10; Cleanup 1332962645 and TL3 U1c / U1d: R6-8] | tester | `--e2e-push E12-LINKED --write`: CO-12 (one Cleanup stage each on the NY-W, CO-W, NJ-W Cases in one cycle, then back: the update leg of CASE-164 for each stage, X01-4 covers the create leg); CO-W BT/RBT 1 checklist pushes 1-3 (X04-4, X04-1, X07a-3, CO-14 tick / untick; stop rule 16); NY-WD webhook leg (tick alone, edit while ticked, untick → `waiting`: WD-1); X06-1 (CO-W BCBA licence Yes → Grad Permit, back); X06-2 (NJ-W BT/RBT 2 `location` blank, back); U-37 (NY-W BT/RBT 1 `workday_id` cleared + checklist unticked, restore); U-18 (NY-W Case Entered blank + `specific_home_location`); old lines 75-76; U-42 (property history read) | CO-12, CASE-164, CO-14, X04-1, X04-4, X07a-3, NY-WD, WD-1, X06-1, X06-2, U-37, U-18, U-42 | per the matrix | about 60 |
| E12.3 [**12/11 R6-9: LV-12 REMOVED; LV-09 without the creates-box untick / tick**] [LV-10 (b), LV-11 need E4.7 first; LV-12 (b) part 7 held: superseded by R4-4, R4-8; LV-10 (b), LV-11 HELD: R5-B6; LV-12 (b) result, then manual step E12.4 NJ-WD: R5-B3; BT/RBT legs of LV-10 and LV-11; then manual step E12.4 NJ-WD (BT/RBT 1): R5-T10] | tester; Zeke (HS screen) for the LV-09 box; Zeke (CR screen) for LV-12 | `--e2e-push E12-UNLINK --write`: **LV-11** on the NJ-W BCBA and BT/RBT 1 (both temporary): clear `employee_id` and the link, set `workday_id` to 3916582 / 6029417 → two CR IDs → `error`; then `workday_id` blank again → **LV-10 (a)**: found by record ID, linked, `employee_id` written, no create. **LV-10 (b)**: CO-W BCBA (3916582) and NY-W BT/RBT 1 (6029417): clear `employee_id` and the link → found by Workday ID only, no HubSpot holder → `waiting`, no write; then the CR IDs written back by hand (P2 leg LV-10 c at E15). **LV-09**: CO-W Case: the script clears `client_id_number` and the link, Zeke unticks the creates box; edit → `skipped gate: create`; Zeke ticks creates → found by record ID, update, no create. **LV-12**: Zeke changes the NJ-W client ESID to `AZT-HAND-1` and back; clears the CO-W BCBA ESID if the screen allows, then `workday_id` 5284617 | LV-09, LV-10 (a, b), LV-11, LV-12, TRG-062, TRG-068, TRG-070, TRG-072, TRG-077, TRG-104, TRG-305, CASE-203, BCBA-047, BT-027 | per the matrix | about 70 |

### E13. Blank round (day 2)

| Step | Who | Command | Rows | Expected | CR |
|---|---|---|---|---|---|
| E13.1 [LV-34 result; U2-2 includes the Medicaid ID: superseded by R5-C7; U2-7a, U2-3: R5-B8; U2-3b and LV-31 records; then manual step E13.2 T6-BLANK: superseded by R5-T11] | tester | `--e2e-push E13-BLANK --write`: the NY-U2 table on NY-W; X02-2 and X02-6 on the NJ-W Case; X07b-4 on the NY-W Case; LV-13 (NJ-W Case date of birth cleared); LV-31 (CO-W BT/RBT 1 `active_cases_count` cleared; conditional: the workflow may refill it); LV-34 (NJ-W Case `case_status` cleared) [only if G0-15 shows it is not workflow-owned: superseded by R4-8]; LV-39 (`stateregion` cleared on the NY-W and CO-W Cases; NJ-W Case Other Location with `service__stateregion_2` New Jersey) | U2-1, U2-2, U2-3, U2-3b, U2-7a, U2-7b, X02-2, X02-6, X07b-4, LV-13, LV-31, LV-34, LV-39 | core client blanks kept; metadata cleared only where the integration wrote it; employee fields cleared; required fields unchanged | about 110 |

### E14. Sign-off (day 2 evening or day 3)

| Step | Who | Command | Rows | CR |
|---|---|---|---|---|
| E14.1 | tester | `run-summary.kql`, `errors-retries-deadletters.kql` (`since` 48 h); census | SU-11, BR9, BR21 | 0 |
| E14.2 | Zeke (Azure portal, read) | Cosmos link item of the NY-W Case; container TTL | LV-36 | 0 |
| E14.3 | tester | `--e2e-status E14-HISTORYLOG` (spec 3.6: lists History Log `2-72890328` records changed in the window and by which app) | LV-38 | 0 |
| E14.4 | reviewers | sign off the log against the ledger: every COVERED line has a PASS on every row it cites | — | 0 |

### E15. Phase-two rows

| Step | Who | Command | Rows | Expected | CR |
|---|---|---|---|---|---|
| E15.1 [LV-10 (c) HELD: superseded by R5-B6] | Zeke (HS screen) ticks `centralreach_updates_only` on U-44, LV-15 and LV-45R (independent check M7: the gate is checked before the digits check, `clientSyncWorkflow.mjs:373` / `:455`, `employeeSyncWorkflow.mjs:524` / `:661`); tester `--e2e-push E15-P2 --write`: CO-W Case `client_id_number` → the NY-W client's CR ID (CO-9), restore; X07a-4 (one mapped edit, first `source` recorded); U-44 typed `<NY-W BT/RBT 1 CR ID>x`; LV-15 typed `<digits>x`; LV-10 (c) CR IDs typed back; LV-45R typed with the NJ-W BT/RBT 2 CR ID, values copied from it | CO-9, X07a-4, U-44, LV-10 (c), LV-15, LV-45R, TRG-288, BT-031, BCBA-046 | the box tick moves the record into the updates segment; no refresh trigger, so the poller runs them: U-44 / LV-15 `error` (digits), no CR call; LV-45R first run `update` with every mapped field, values unchanged in CR; CO-9 ID mismatch stop | about 40 |

### E16. Clean-up

- **LV-45R:** untick `centralreach_updates_only` and clear `employee_id` (independent check S7), so no second HubSpot record keeps writing the NJ-W BT/RBT 2 employee.
- **E4.1 entries:** Zeke removes the hand entries on the NY-W records or accepts them.
- **CentralReach employees:** ~~Zeke rewrites the test employees' External System IDs to a non-7-digit value, then~~ [superseded by R5-B9] Zeke inactivates the new test records (plus any CR-400 accepted records).
- **Test log:** the `sandbox-test-log.md` rows for rounds 3, 6, 8 and 10 and the extras (X07a-8, SU-7).
- **Poller:** back to hourly or off, on Zeke's word. Dead letters are purged only on Zeke's word.

## 6. Stop rules

1. Wrong or extra CR write; a second CR record for one HubSpot record; a second create POST: stop.
2. Entered = Yes left on an unlinked record that is not meant to create: clear it in its step. Census section (2) is clean at E1, E3, E6, E8.5 and E14. **12/11 R6-9: read as rewritten in R6-9 (clearing does not stop an employee create).**
3. Any CR call on a negative record (E6): stop.
4. A create's retry: `skipped gate: update` until the promote tick, then the poller finishes it (G-9); stop if a record is not `success` ~~/ `waiting`~~ within two poll cycles after the tick [superseded by R5-C8: no create ends `waiting` for a Workday ID].
5. Promote: no updates tick within 15 minutes of the CR ID write: stop that set's updates (segment filter).
6. N1: any unmapped key BLANKED, CHANGED or ABSENT: stop the run.
7. SSN shape NOT SENDABLE: stop before E4.4. No row writes an SSN-like value; no output prints one.
8. One failure cause per record per push. A negative record is used once.
9. NJ-B go / no-go: a missing core key in the NJ-B Case read: stop.
10. ~~Coordinator not ready (Case waits; BCBA proves nothing for BCBA-137 that round).~~ [REMOVED 2026-12-04, superseded by R5-C8 and R5-C2: a planned owner the owners read-back cannot find stops that record's Care Coordinator rows.]
11. CR refuses a changed email: stop before the next push.
12. A Guardian edit with no Case run within two poll cycles: stop the Guardian rows.
13. Forced windows: one at a time; restore as soon as the expected result shows; read back the restored setting.
14. R6-2 FAIL: no E4 step.
15. Workflow fight: a workflow overwrites a value a row set: stop that row, record it, use the workflow-driven form.
16. Checklist edits alone end `noop`: not a fail. [2026-12-04, R5-C8 and R5-B3: the status written with a checklist edit is `success`; never an error, never `waiting`.]
17. Agent refused: hand the exact command to Zeke. No workaround.
18. **CentralReach call ceiling:** a step that uses more than twice its estimate stops; during an app-wide forced window (WH-503, LV-08, LV-16, LV-19, LV-25, LV-26, ~~LV-28,~~ LV-35; 12/11 R6-9) every other push is paused and the window's run list is read for records outside the step.
19. **Create path:** any E3 create whose first run is not a webhook run is reported to Zeke as the section 2 finding (G0-7b not in place).

## 7. Zeke-at-step actions

- **Azure** (each needs his go-ahead at the step):
  - deploy and receiver (E0.1);
  - gate settings (E0.2);
  - poller on (E5.1);
  - **webhook secret removed and restored (E5.2, E5.4)**;
  - ~~`ALLOW_EMPLOYEE_CREATE` and~~ `CR_BASE_URL` (E6.9; 12/11 R6-9);
  - LV-16, LV-25 and LV-35 settings (E11.3);
  - the overnight schedule (E8.4, only on his ruling);
  - the schedule at clean-up.
- **HubSpot sandbox:**
  - G0-5 date and G0-7b triggers;
  - hand ticks of the gate boxes on fresh negative or typed records (~~E6.2, E6.3, E6.8, E12.3,~~ E15.1; 12/11 R6-9);
  - the LV-30 validation rule (E3.6);
  - the 247 limit (E7.1);
  - the scope removal and the five archives (E11.3);
  - ~~the Team Member email (E7.5).~~ [REMOVED 2026-12-04, superseded by R5-C9: owner 53599323 is deactivated and reactivated at E7.5 instead]
- **CentralReach screen (test records):** E3.2, E3.3 forms, E3.5, E4.1, E7.6, E8.2, E9.3, E10.1~~, E12.3~~ (12/11 R6-9).
- **[REMOVED 2026-12-04, superseded by R5-B3 and R5-B10; added by R4-4] E4.7 (c), CLIENT-AT-STEP:** Zeke replaces the temporary External System ID with the Workday ID on the NY-W BT/RBT 1 (6029417) and the CO-W BCBA (3916582) on the CentralReach profile, then ticks the checklist "External System ID" on each in HubSpot. This comes after E4.5 and before E5; it must be done before U-30, LV-10 (b), LV-11 and BCBA-031 run. The NY-W BCBA and CO-W BT/RBT 1 stay temporary for WD-1, WD-2, WD-3, NY-WD and CO-14. **Awaiting the client's (Zeke's) confirmation that he performs it.**
- **[added by R4-3, R4-11] HubSpot sandbox:** the word after the NY-W smoke (E3.1a) before E3.1b and before poller on (E5.1); untick any older record that the census shows outside the run (G0-22).

## 8. Totals

| Measure | Value |
|---|---|
| Steps [superseded by R4-8: 63 step lines; recounted 2026-12-04 after Revision 5: **71** = 63 − E4.7 (REMOVED) + E4.5c, E5.6, E7.1e, E7.2b, E7.2c, E7.2d, E10.2, E12.4, E13.2; E7.1 c2 and E13.1 b are parts of E7.1 and E13.1, as E7.1 a to d and E13.1 a to e are; **12/09 label rules: E7.2b-IA (ST-IA-COLD) is a part of E7.2b in the same way, so the count stays 71**; **12/11: 72 (R6-3, E7.2e), 73 (R6-8, E3.8), 69 (R6-9 pruning: E6.2, E6.5, E6.7, E6.8 removed), 68 (R6-9, 12/11 pruning review: E6.3 removed)**] | **52** (E0 2, E1 2, E2 2, E3 6, E4 6, E5 5, E6 9, E7 6, E8 5, E9 3, E10 1, E11 3, E12 3, E13 1, E14 4, E15 1; E16 is the clean-up list) **12/11 (R6-3): E7.2e (ST-DISQ, ST-CLOSEDLOST, CL4-P97151) is a new manual step: 72.** **12/11 (coverage fix, R6-8): E3.8 (`E3-Q8OPT`) is a new step: 73.** |
| Pushes [superseded by R4-8: about 54] | **about 50** (Revision 3): E3 5, E4 5, E5 3, E6 9, E7 9 (E7.1 has 4 sub-pushes), E8 2, E9 1, E10 1, E11 10 (two restore pushes; E11.3 has 6 windows), E12 3, E13 5, E15 1 |
| Commands run | **about 100** (about 44 do, about 45 checks, about 11 reads and settings), by tester agents unless the app refuses |
| New CentralReach records [superseded by R4-8: 17 runnable] | **18** (+1 if HubSpot applies the LV-30 rule; +0 to 4 if CentralReach accepts the CR-400 values) |
| CentralReach calls | **about 2,150** (range 1,800 to 2,650): E1 20, E3 300, E4 430, E5 215, E6 25, E7 350, E8 5, E9 155, E10 120, E11 155, E12 170, E13 110, E15 40. About **1.4 %** of 150,000 |
| Hands-on hours | **about 21** with the 5-minute poller (day 1 about 10: E0 to E6; day 2 about 9: E7 to E13 with the E10 chains alongside [E10.1 after E7.1 c: superseded by R4-11]; day 3 about 2: E14, E15, E16) |
| Calendar days | **3**: the sweep reads need the night between day 1 and day 2; day 3 holds the sign-off. No 13:00 wait |

## 9. Assumptions

1. **G0-7b** is in place before E3: an entry webhook triggers on the creates box. Without it, the creates are poller creates (section 2).
2. **Webhook retries.** HubSpot retries a workflow webhook that answered 5xx, so the WH-503 webhooks arrive after E5.4. If none arrives within a day, TRG-273 falls back to OFFLINE-ONLY and is recorded.
3. **Trigger lists.** [superseded by R5-C9: a missing trigger is recorded as a `source`, never a finding] `sandbox_test_field` and the gate boxes are not refresh triggers. The poller sees a Guardian edit, an `integration_last_write` edit and a checklist tick through `hs_lastmodifieddate`. A label-only association change sends no webhook.
4. **Stage Detail workflow.** [the E5.3 g stage is 1136629068 "Service Ready"; its value is read at the step: superseded by R5-C9] It sets `staffing_status` on a stage move. The values follow production's rules (Service Ready w/Start Date → "Starting 97153 Services"; First Three Days → "Staffed 97153"). **12/11 (R6-4):** Starting 97153 Services no longer exists (Zeke Z4); Intake Complete → "Pending 97151 Services" (label 1156742, sent again) is read at E7.2e part 3.
5. **Creates workflows.** [re-enrollment of the employee create workflows: closed by Zeke, reported by row REENROL: superseded by R5-C9, R5-B1] They do not read `sandbox_test_field` and have re-enrolment off.
6. **Payor and email workflows.** The payor workflow and the email mirror act within the 60 s read-back.
7. **CR-400 candidates.** At least one candidate value is refused by CentralReach: a `#` in a last name (untested per the guide's 11/20 note), a 101-character first name, or a date of birth in 2099.

## 10. Questions the record does not settle

1. **G0-7b (the finding).** May an entry webhook trigger on `centralreach_creates_only` (recommended), or should each creates workflow send the webhook? Without one of them, production creates come from the hourly poller.
2. **Exceptions that need Zeke's ruling.** For each, say "run it" (with the method given) or "accept as an exception":
   - TRG-282: History Log reuse, optional. The never-writes half is live in LV-38.
   - TRG-086: link-property history. It could be read on the fresh sandbox records at E14.
   - S8-4: the hourly default. It is observed only if the schedule setting is removed overnight (E8.4).
   - The E9.2 05:00 leg, if the Daily Counter Refresh changes nothing on the test Cases.
3. **CLB-150 and CLB-123 (no ruling yet; two-line notes):**
   - **CLB-150:** a 400 on a label POST whose set is valid and in the catalog must end as a temporary failure with no clear. It was held back because no valid set makes CentralReach answer 400. On a fresh test record it could run only by sending a label ID that is not in the catalog, which the code refuses before the POST, so it needs a changed catalog.
   - **CLB-123:** a held or required label missing from the catalog must stop with a named error. It was held back because it needs a label deleted from CentralReach's shared, production-wide catalog. On a fresh record it could run only if United Care creates a throw-away test label, puts it on the record, and deletes it from the catalog.

---

## Appendix D. Coverage proof: entity × state × path × operation (rebuilt, independent check S1)

Computed by script from the ledger after Revision 2 (1,285 lines). A (state, path) cell counts as **live** only when the line's path cell names a row **bound to that state** (bindings: the set prefix NYW / COW / NJW / NJB, NY- / CO- / NJ- rows, U-n on NY-W, the field rows "(NY)" / "(CO)" / "(NJ)", the LV table of the matrix binding, and the shared rows that run in every state: G-1, G-1c, G-9, BR4-P, LV-41, S8-1, S8-2, X07b-3b, the backup rows NYW-BK / COW-BK / NJW-BK). **Once** = COVERED, but no row of that state on that path: the line's rule does not read the state or the path (Zeke: the poller is a backup, proven once by WH-503 and the sweep; "once per line, and per state or per path only where the rule actually reads the state or the path differs"). **Not this operation** = the line's rows are all creates (counted under update) or all updates (counted under create), or the state cell says the line is for another state only. **Exceptions** = the line's class, each named in the ledger.

| Entity | State | Path | Lines | Create: live / once / not this operation | Update: live / once / not this operation | Exceptions (class: lines) | Unexplained |
|---|---|---|---|---|---|---|---|
| Case | NY | webhook | 330 | 141 / 7 / 92 | 183 / 45 / 12 | DEFERRED 5, OFFLINE-ONLY 13, PHASE-TWO 3, PRODUCTION-ONLY 6, RETIRED 63 | 0 |
| Case | NY | poller | 330 | 20 / 128 / 92 | 96 / 132 / 12 | DEFERRED 5, OFFLINE-ONLY 13, PHASE-TWO 3, PRODUCTION-ONLY 6, RETIRED 63 | 0 |
| Case | CO | webhook | 330 | 139 / 8 / 93 | 175 / 52 / 13 | DEFERRED 5, OFFLINE-ONLY 13, PHASE-TWO 3, PRODUCTION-ONLY 6, RETIRED 63 | 0 |
| Case | CO | poller | 330 | 63 / 84 / 93 | 143 / 84 / 13 | DEFERRED 5, OFFLINE-ONLY 13, PHASE-TWO 3, PRODUCTION-ONLY 6, RETIRED 63 | 0 |
| Case | NJ | webhook | 330 | 137 / 10 / 93 | 148 / 79 / 13 | DEFERRED 5, OFFLINE-ONLY 13, PHASE-TWO 3, PRODUCTION-ONLY 6, RETIRED 63 | 0 |
| Case | NJ | poller | 330 | 121 / 26 / 93 | 171 / 56 / 13 | DEFERRED 5, OFFLINE-ONLY 13, PHASE-TWO 3, PRODUCTION-ONLY 6, RETIRED 63 | 0 |
| BCBA | NY | webhook | 244 | 102 / 11 / 82 | 135 / 23 / 37 | BLOCKED 4, DEFERRED 8, DOCUMENTATION 2, OFFLINE-ONLY 10, PHASE-TWO 4, PRODUCTION-ONLY 5, RETIRED 16 | 0 |
| BCBA | NY | poller | 244 | 15 / 98 / 82 | 75 / 83 / 37 | BLOCKED 4, DEFERRED 8, DOCUMENTATION 2, OFFLINE-ONLY 10, PHASE-TWO 4, PRODUCTION-ONLY 5, RETIRED 16 | 0 |
| BCBA | CO | webhook | 244 | 98 / 14 / 83 | 107 / 49 / 39 | BLOCKED 4, DEFERRED 8, DOCUMENTATION 2, OFFLINE-ONLY 10, PHASE-TWO 4, PRODUCTION-ONLY 5, RETIRED 16 | 0 |
| BCBA | CO | poller | 244 | 13 / 99 / 83 | 66 / 90 / 39 | BLOCKED 4, DEFERRED 8, DOCUMENTATION 2, OFFLINE-ONLY 10, PHASE-TWO 4, PRODUCTION-ONLY 5, RETIRED 16 | 0 |
| BCBA | NJ | webhook | 244 | 88 / 20 / 87 | 92 / 60 / 43 | BLOCKED 4, DEFERRED 8, DOCUMENTATION 2, OFFLINE-ONLY 10, PHASE-TWO 4, PRODUCTION-ONLY 5, RETIRED 16 | 0 |
| BCBA | NJ | poller | 244 | 82 / 26 / 87 | 109 / 43 / 43 | BLOCKED 4, DEFERRED 8, DOCUMENTATION 2, OFFLINE-ONLY 10, PHASE-TWO 4, PRODUCTION-ONLY 5, RETIRED 16 | 0 |
| BT/RBT | NY | webhook | 219 | 94 / 8 / 88 | 116 / 30 / 44 | BLOCKED 3, DEFERRED 8, DOCUMENTATION 1, OFFLINE-ONLY 5, PHASE-TWO 4, PRODUCTION-ONLY 2, RETIRED 6 | 0 |
| BT/RBT | NY | poller | 219 | 27 / 75 / 88 | 86 / 60 / 44 | BLOCKED 3, DEFERRED 8, DOCUMENTATION 1, OFFLINE-ONLY 5, PHASE-TWO 4, PRODUCTION-ONLY 2, RETIRED 6 | 0 |
| BT/RBT | CO | webhook | 219 | 91 / 16 / 83 | 96 / 54 / 40 | BLOCKED 3, DEFERRED 8, DOCUMENTATION 1, OFFLINE-ONLY 5, PHASE-TWO 4, PRODUCTION-ONLY 2, RETIRED 6 | 0 |
| BT/RBT | CO | poller | 219 | 20 / 87 / 83 | 91 / 59 / 40 | BLOCKED 3, DEFERRED 8, DOCUMENTATION 1, OFFLINE-ONLY 5, PHASE-TWO 4, PRODUCTION-ONLY 2, RETIRED 6 | 0 |
| BT/RBT | NJ | webhook | 219 | 84 / 18 / 88 | 92 / 55 / 43 | BLOCKED 3, DEFERRED 8, DOCUMENTATION 1, OFFLINE-ONLY 5, PHASE-TWO 4, PRODUCTION-ONLY 2, RETIRED 6 | 0 |
| BT/RBT | NJ | poller | 219 | 65 / 37 / 88 | 112 / 35 / 43 | BLOCKED 3, DEFERRED 8, DOCUMENTATION 1, OFFLINE-ONLY 5, PHASE-TWO 4, PRODUCTION-ONLY 2, RETIRED 6 | 0 |
| Guardian Contact | NY | webhook | 51 | 15 / 0 / 26 | 37 / 4 / 0 | RETIRED 10 | 0 |
| Guardian Contact | NY | poller | 51 | 6 / 9 / 26 | 33 / 8 / 0 | RETIRED 10 | 0 |
| Guardian Contact | CO | webhook | 51 | 11 / 3 / 27 | 25 / 15 / 1 | RETIRED 10 | 0 |
| Guardian Contact | CO | poller | 51 | 5 / 9 / 27 | 36 / 4 / 1 | RETIRED 10 | 0 |
| Guardian Contact | NJ | webhook | 51 | 12 / 3 / 26 | 26 / 15 / 0 | RETIRED 10 | 0 |
| Guardian Contact | NJ | poller | 51 | 8 / 7 / 26 | 40 / 1 / 0 | RETIRED 10 | 0 |
| BCBA Contact | NY | webhook | 4 | 0 / 0 / 4 | 4 / 0 / 0 | none | 0 |
| BCBA Contact | NY | poller | 4 | 0 / 0 / 4 | 4 / 0 / 0 | none | 0 |
| BCBA Contact | CO | webhook | 4 | 0 / 0 / 4 | 0 / 4 / 0 | none | 0 |
| BCBA Contact | CO | poller | 4 | 0 / 0 / 4 | 4 / 0 / 0 | none | 0 |
| BCBA Contact | NJ | webhook | 4 | 0 / 0 / 4 | 0 / 4 / 0 | none | 0 |
| BCBA Contact | NJ | poller | 4 | 0 / 0 / 4 | 4 / 0 / 0 | none | 0 |
| BT/RBT Contact | NY | webhook | 12 | 4 / 0 / 7 | 11 / 0 / 0 | RETIRED 1 | 0 |
| BT/RBT Contact | NY | poller | 12 | 4 / 0 / 7 | 11 / 0 / 0 | RETIRED 1 | 0 |
| BT/RBT Contact | CO | webhook | 12 | 3 / 1 / 7 | 5 / 6 / 0 | RETIRED 1 | 0 |
| BT/RBT Contact | CO | poller | 12 | 3 / 1 / 7 | 11 / 0 / 0 | RETIRED 1 | 0 |
| BT/RBT Contact | NJ | webhook | 12 | 3 / 1 / 7 | 5 / 6 / 0 | RETIRED 1 | 0 |
| BT/RBT Contact | NJ | poller | 12 | 1 / 3 / 7 | 11 / 0 / 0 | RETIRED 1 | 0 |
| Shared (objects, associations, triggers, Azure) | NY | webhook | 537 | 170 / 29 / 230 | 295 / 81 / 53 | BLOCKED 2, DEFERRED 11, DOCUMENTATION 4, OFFLINE-ONLY 32, PHASE-TWO 3, PRODUCTION-ONLY 24, RETIRED 32 | 0 |
| Shared (objects, associations, triggers, Azure) | NY | poller | 537 | 70 / 129 / 230 | 252 / 124 / 53 | BLOCKED 2, DEFERRED 11, DOCUMENTATION 4, OFFLINE-ONLY 32, PHASE-TWO 3, PRODUCTION-ONLY 24, RETIRED 32 | 0 |
| Shared (objects, associations, triggers, Azure) | CO | webhook | 537 | 149 / 47 / 233 | 195 / 178 / 56 | BLOCKED 2, DEFERRED 11, DOCUMENTATION 4, OFFLINE-ONLY 32, PHASE-TWO 3, PRODUCTION-ONLY 24, RETIRED 32 | 0 |
| Shared (objects, associations, triggers, Azure) | CO | poller | 537 | 13 / 183 / 233 | 218 / 155 / 56 | BLOCKED 2, DEFERRED 11, DOCUMENTATION 4, OFFLINE-ONLY 32, PHASE-TWO 3, PRODUCTION-ONLY 24, RETIRED 32 | 0 |
| Shared (objects, associations, triggers, Azure) | NJ | webhook | 537 | 127 / 69 / 233 | 139 / 234 / 56 | BLOCKED 2, DEFERRED 11, DOCUMENTATION 4, OFFLINE-ONLY 32, PHASE-TWO 3, PRODUCTION-ONLY 24, RETIRED 32 | 0 |
| Shared (objects, associations, triggers, Azure) | NJ | poller | 537 | 119 / 77 / 233 | 261 / 112 / 56 | BLOCKED 2, DEFERRED 11, DOCUMENTATION 4, OFFLINE-ONLY 32, PHASE-TWO 3, PRODUCTION-ONLY 24, RETIRED 32 | 0 |

**State-dependent lines with a cell that is "once" on the webhook update path (19 cells, 13 lines), each explained:**
- **BT-118, BT-128, LBL-058, LBL-059, CLB-063.** The NY / CO / NJ label is added or removed on another state's record: a work state or Guardian state moved into that state (CO-20, NJ-7, U-48). The label's own state is the one proven.
- **CLB-012, CLB-013, CLB-014, LBL-019, LBL-081, CLB-104.** The state cell for the missing state says "not state-dependent" (the Active / In-Active, Paused, licence and entry-value label rules do not read the state). The other states' rows run the same code.
- **CLB-064.** State label kept across Warm → Cold. Per state: NJ-W and NY-W Cases in LV-40 (E7.1 d), CO-W in CO-11 (E4.4). The NY cell's row is a poller-or-webhook production-mode run, recorded at the step.
- **CASE-195.** Poller re-check after a lost signal: CO / NJ are proven on the backup rows (COW-BK, NJW-BK) by design.

**Exceptions with reason:**
- **OFFLINE-ONLY 58.**
  - P1, production IDs and guards: 34.
  - P2, a CentralReach failure that cannot be induced: CASE-066, CASE-204, BCBA-049, BT-029, CLB-122, CLB-150, CLB-157.
  - P3 / P4: 11.
  - P5 / P7: 5. CLB-123 needs Zeke's ruling.
  - N1: 3.
  - **Z3, fresh records only: CASE-199, BCBA-195, BT-140.**
- **PRODUCTION-ONLY 37.**
  - P1.
  - STF-054, STF-056, STF-072, STF-073, STF-079 reclassed from DEFERRED: the guide says to use production BCBA-to-BCBA association IDs.
  - TRG-086 needs Zeke's ruling.
- **PHASE-TWO 14.**
- **DEFERRED 27.**
  - Z1, New Mexico / Virginia "not a requirement today": 12.
  - N1: 2 (OBJ-036, OBJ-037).
  - P3: 2.
  - **Z2, not built in phase one** (Zeke 2026-11-25 "3. after phase one"): BT-153, TRG-168, TRG-169a, TRG-169b, TRG-169c, TRG-170, TRG-298, CLB-118, LBL-084, GC-059.
  - Z4: TRG-322 after cutover.
- **RETIRED 116.**
- **DOCUMENTATION 7.**
- **BLOCKED 9.** United Care answers.

**Line halves that stay exceptions inside COVERED lines:**
- The re-audit's 4g list.
- **Z5:** the schedule half of TRG-161, TRG-202, TRG-274 and CLB-039 cannot be observed, because the workflow no longer performs a date flip (accepted, Zeke 2026-11-25).
- **Z6:** the date-filter negative of TRG-084 / LV-41 needs a record created before the cutover date, which the fresh-records-only ruling excludes. The filter is read from the workflow definition at E1.1.

**Unexplained: 0.**
