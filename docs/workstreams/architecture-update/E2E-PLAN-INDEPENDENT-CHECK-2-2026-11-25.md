# E2E plan: independent check 2 (tracker E2E-CHECK-2, 2026-11-25)

Reviewer: independent agent. I did not write the plan, the scripts or the first check. Read-only apart from this file. No HubSpot, CentralReach or Azure call, no script run, no git change, no `.env` or `local.settings.json` opened, the Google Doc not edited.

## Sources read

| Source | How read |
|---|---|
| `E2E-RUN-SHEET-2026-11-25.md` (466 lines) | in full. Precedence applied: Revision 3 block (L26-49) > Revision 2 block (L7-24) > body |
| `E2E-PLAN-INDEPENDENT-CHECK-2026-11-25.md` | in full (M1-M11, S1-S10) |
| `E2E-PLAN-REVISION-2-LOG-2026-11-25.md` | in full |
| `E2E-SCRIPT-CHANGES-SPEC-2026-11-25.md` (557 lines) | in full; section 10 taken over 1-9 |
| `REQUIRED-FIELDS-CREATE-UPDATE-2026-11-25.md` | ruling (L5) and summary; the ruling taken over rows B-9 / T-8 |
| `BUILD-PACKAGE-DRAFT-2026-11-23.md` | every "Eighth set" section, L1347-1776 |
| `sandbox-coverage-ledger-2026-11-24.md` | header, exception tables, and by search for the rows this check touches |
| `sandbox-test-matrix.md` | by search (LV-29, U-26, U-32, X07a-2, X07a-6, LV-16, LV-35, binding L773-916) |
| `scripts/sandbox/e2e-plan.mjs`, `create-test-records.mjs` | read, not run (files dated 2026-11-25 15:25-15:26, untracked / modified) |
| `src/lib/syncDecisions.mjs`, `src/workflows/employeeSyncWorkflow.mjs:1090-1135` | read, to settle what the integration does with a Workday ID |
| **Live guide** (Drive connector `read_file_content`, file `1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk`, 2,148-line extract) | G20, G19, G18, G17 notes read in full (extract L186-275); index, sandbox-workflow register, W2/W3 and the entity tables by search. Not every line of the extract was read |

**Guide comparison: DONE** (at the depth above). The latest dated notes in the guide are 11/25. The guide does **not** yet hold the late 11/25 rulings (Contact first; no employee created with a Workday ID; one webhook set per state plus NJ-B; the creates-box trigger on the entry webhooks). The guide's own rule (extract L5) says the repository files win until the doc is updated, so those rulings are applied here.

---

## Verdict: NOT READY

The structure from Revision 2 holds (fresh sets, production gate, no workflow switched off, WH-503 backup window, hard gates G0-12 / G0-13). Most first-check items are fixed. But the run sheet was written before the client's late 11/25 corrections, and the scripts on disk have moved past it. The result:

- The sheet still creates three employees **with** Workday IDs and expects `success` for them.
- No step **replaces the HubSpot record ID with the Workday ID in CentralReach**, which the client named as part of this test. Six later rows (U-24, U-30, LV-11, LV-10 (b), BCBA-031, U-26 / U-32) depend on that replacement and give the wrong result without it.
- There is no NY-W-only smoke step.
- The BT/RBT has no runnable poller-backup create.
- About 20 script writes are held on gate reads that are still null.

Each of these is a plan or script fix. None needs new code under `src/`.

---

## 1. First-check items (M1-M11, S1-S10) against the run sheet as it stands

| Item | Status | Evidence (file:line) | Note |
|---|---|---|---|
| M1 rows cited but never run | **FIXED** | run sheet L175 (SU-4, LV-17, BR3), L203 / L273 (WD-1), L213 (X07a-9 for SU-5), L215 (X04-2 / X04-2b), L227 (BR12, X02-5, X07b-1b), L302 (X07a-8) | Every row now has a step. Several of those steps are now **held in the scripts** (section 4) |
| M2 hand-set staffing value | **FIXED** | L23, L191 ("No hand-set `staffing_status`"), L201 (g), L228, L249 | Stage moves on the real Stage Detail workflow only |
| M3 05:00 Eastern = 10:00 UTC | **FIXED** | L248 (sweep after 08:00 UTC), L249 (after 10:15 UTC) | |
| M4 failure chains on records edited later | **PARTLY** | L252 ("NJ-B is not edited by any other step"); L227 E7.1 c edits the NJ-B Case and Contacts "before E10"; L223 E7 is "day 1 evening **or day 2**"; L252 E10 is "day 2, start early"; L356 E10 runs "alongside" E7-E13 | The order E7.1 c → E10.1 is not pinned. If E7 runs on day 2 after E10 starts, U2-6, NJ-9 and NJ-19 edit the NJ-B records mid-chain |
| M5 untick never restored | **FIXED** (by ruling) | L16, L217 | LV-32a is the only untick and is not used again |
| M6 LV-11 BCBA leg | **PARTLY** | L274 | The redesign (NJ-W temporary IDs, `employee_id` cleared) is right. But LV-11's "two CR IDs" and LV-10 (b)'s "found by Workday ID only" need CentralReach to hold 3916582 on the CO-W BCBA and 6029417 on the NY-W BT/RBT 1. Under the client's ruling, nothing in the sheet puts them there (must-fix N2) |
| M7 typed-ID rows | **FIXED** | L295 | Zeke ticks the updates box first |
| M8 pre-cutover negatives / `--refresh` | **FIXED** | L16, L53, L161; `create-test-records.mjs:1129-1131` | Legacy writes refused |
| M9 round-write approval | **FIXED** (by ruling) | L114 (G0-21) | |
| M10 workflow-set values | **FIXED** for G0-12 / G0-13 | L106-107; `e2e-plan.mjs:65`, `create-test-records.mjs:374-375` hold the sets while G0-12 is unread | But see must-fix N10: `case_status` writes for LV-40 and LV-34 bypass the G0-15 condition |
| M11 three 11/25 guide lines | **FIXED** | L191 (G25-ALG, G25-PHY), L231 (CC-BLANK, G25-CC) | |
| S1 appendix D | **PARTLY** | L383-466 | Rebuilt, but the BT/RBT poller-create cells rest on LV-29, which is now held (matrix L796: "in Poller cells it reads LV-29"). The numbers predate the Workday ruling |
| S2 G0-1 stale | **FIXED** | L94 | |
| S3 worker-level record gate | **PARTLY** | L212 (E6.2: worker's `gate: create`, live), L217 (E6.7: record gate blank at the worker only "if the first webhook arrives after the untick") | The `sandbox_test_field`-blank worker skip is still conditional |
| S4 LV-29 race not forced | **NOT FIXED** (superseded) | L133, L201 (b); `e2e-plan.mjs:613-615` holds LV-29 under the Workday ruling | The race (BT-030) has no runnable row |
| S5 contradictions | **PARTLY** | Old ones fixed: L142 / spec L150 (LV-15 R8), L240 (E8.3 `--at`), L288 (E14-HISTORYLOG) | New ones listed in section 4: E7.3 (L229), LV-19 and LV-25 (L264), GS-1 (b) value (L201) |
| S6 hand-set `staffing_status` / `case_status` | **FIXED** in the sheet | L191 | |
| S7 LV-45R second holder | **FIXED** | L299 | |
| S8 missing stop rules | **FIXED** | L324-325 (rules 18, 19) | |
| S9 Cleanup stages, BCBA Paused / Hired | **FIXED** | L138, L177, L227 c, L273 | |
| S10 totals | **PARTLY** | L351 says "52" steps; its own breakdown sums to **59**. L354 "18" new CentralReach records changes with N5 / N6 | Pushes (about 50) and CentralReach calls (about 2,100 from the breakdown) check out |

---

## 2. Conflicts with the client's late 11/25 rulings

Confirmed facts:
- **The integration never replaces the External System ID.** It keeps the one CentralReach holds (`employeeSyncWorkflow.mjs:1106-1115`). The status comes from `syncDecisions.mjs:25-56`:
  - CR holds `workday_id` → `success`;
  - CR holds the temporary ID, checklist not ticked → `waiting`;
  - CR holds the temporary ID, checklist ticked → `error` CHECKLIST_STILL_TEMPORARY;
  - CR holds another value → `error`, no update.
- The guide (G17, extract L69 and L72) says a person replaces the temporary ID on the CentralReach profile, because the API cannot change it.

| # | Ruling | Where the sheet (or spec) conflicts | Exact correction |
|---|---|---|---|
| C1 | "Do not create any employees with the Workday IDs." | Run sheet L122 (NY-W "BT/RBT 1 6029417 at create"), L123 (CO-W "BCBA 3916582 at create"), L125 (NJ-B "BT/RBT 1 8146275 at create"), L133 (LV-29a / b with Workday 5163947), L201 (h) and L266 (U-26 with 3916582), L262 (U-32 with 6029417). Spec L64-67 (SETS), spec 3.2 item 3 ("`workday_id` is written only at create, from `SETS`"), spec L144, L147-148. Matrix X07a-2 (L612) | Workday column → "none at create; set by update in E4.5": NY-W BCBA 7741953 and BT/RBT 1 6029417; CO-W BCBA 3916582 and BT/RBT 1 5729364. Delete "at create" for NJ-B. LV-29, U-26, U-32 and X07a-2 go to Zeke (N6). The scripts already do this (`e2e-plan.mjs:97-111`, `:544`, `:613-619`); the sheet and spec must follow |
| C2 | Expected status for employee creates | L175 ("NY-W BT/RBT 1 ESID 6029417 `success`; CO-W BCBA ESID 3916582 `success`"); L219 (LV-26 "ESID 8146275, `success`"); L250 (E9.3 NJ-W BT/RBT 1 restore "`success`": NJ-W employees are temporary, so `waiting`). Ledger lines that expect a Workday-filled create to end `success`: BCBA-023, TRG-046, BT-009, BT-023 | Every employee create: CentralReach ESID = the HubSpot record ID; HubSpot `waiting` WAITING_FOR_WORKDAY_ID (`e2e-plan.mjs:111`). Cases: `success`. Reclassify the "create with `workday_id` → `success`" ledger lines under the ruling, as an exception or retired, with Zeke's word |
| C3 | "...testing updating the workday id and replacing the hubspto record id in central reach" | No step replaces the temporary ID in CentralReach. E4.5 (L192) sets the Workday ID and stops at `waiting` REPLACE_TEMPORARY_ID. E5.3 (f) and E12.2 (L273) only prove the "not yet replaced" legs | Add a step (N2): **Zeke (CR screen)** replaces the HubSpot record ID with the Workday ID on the employees that hold one; tester ticks the checklist "External System ID" plus one edit → `success`, and the next update keeps the Workday ID |
| C4 | "You must create a contact for the bcba and bt/rbt first ... the contact in hubspot will trigger the workflow." | L118, L127 and E2.1 (L168) do not state the order or prove it. Spec 3.2 (L113-124) is silent | State the order the script uses (`create-test-records.mjs:367-368`): Guardian Contact; BCBA Contact, then BCBA; BCBA 2; BT/RBT 1 Contact, then BT/RBT 1; BT/RBT 2 Contact, then BT/RBT 2; Case. Associate each employee to its Contact. In E2.1's read-back, check that each Contact-fed field's history source is the workflow, not the integration app |
| C5 | NY-W-only first webhook create as a smoke test | E3.1 (L175) enters NY-W, then CO-W 3 minutes later, then NJ-W. The script does the same (`e2e-plan.mjs:834-838`) | Split E3.1: **E3.1a** `--e2e-push E3-ENTER-W --only NYW --write` (the `--only` option exists, `create-test-records.mjs:25`), then an NY-W-only check, then **STOP for Zeke's word**; **E3.1b** `--only COW`, then `--only NJW`. Add an `E3-NYW` check in `CHECKS` (`e2e-plan.mjs:1324` covers all W sets only) |
| C6 | The poller goes on only on the client's word after the smoke test | E5.1 (L199) asks for "Zeke's go-ahead" but does not tie it to the smoke result. R2-5 (L17) keeps the poller off until E5 | Compatible as written. Add to E5.1: "only after Zeke has confirmed the E3.1a NY-W smoke". If he turns it on before E3.1b, each later create's first `source` decides its path (stop rule 19) |
| C7 | "fresh records only for today" | Satisfied: section 4 makes every set and hand-made record on day 1, and the script refuses older targets (`create-test-records.mjs:195-210`). Residual: **older test records** may still carry `sandbox_test_field` plus a gate box (the old `--refresh` ticked creates boxes, first check M8). Once the poller is on (E5.1) or the sweep runs (E9.1), those records are polled, swept, or even created | Should-fix SF4: the preflight lists any record outside this run that has `sandbox_test_field` = true and either gate box true. Zeke unticks it by hand before E5.1 |
| C8 | "Not webhook workflows should not ever be off" | None. No step switches a workflow off (L15, section 7) | — |
| C9 | Sets of record (NY-W, CO-W, NJ-W webhook; NJ-B poller backup) | NJ-B's BT/RBT 1 is created **by webhook** in the LV-26 window (L125, L219; matrix L796), so NJ-B is not a full poller-backup set and the BT/RBT has no poller create (N5). The live guide's latest note still says "Two sets" (guide extract L203). The superseding words are in the build package L1757, marked "not his words" | Create the NJ-B BT/RBT 1 inside WH-503 (E5.3 a), without a Workday ID. Run LV-26 on a fresh hand-made BT/RBT. Guide note owed (SF5) |

---

## 3. Coverage: guide requirement → live row (gaps and wrong rows only)

Every entity is created by webhook in NY, CO and NJ (E3.1), and every W set is updated in each state (E4.4). The Case and BCBA are poller-created once (NJ-B, E5.3). Missed edits run on the poller in each state (NYW-BK, COW-BK, NJW-BK). Labels, gates, staffing, retries and dead letters have rows. Only the gaps and the wrong or untestable rows are listed.

| Guide requirement | Entity / state / path | Run-sheet row | Problem |
|---|---|---|---|
| G17 / G18: staff replace the temporary ID with the Workday ID in CR, tick the checklist → `success` | BCBA, BT/RBT (state-independent) / update | **NO ROW** | N2 |
| G17 (1): a create that sends `workday_id` ends `success` | BCBA, BT/RBT / create | E3.1 (L175), X07a-2 (E5.3 L201) | Wrong under the ruling (C1, C2); needs reclassifying |
| G17: create lookups by `workday_id`; "found by workday_id only, another record holds it → error" | BCBA (U-26), BT/RBT (U-32) / webhook and poller | L201 (h), L262 | Held in the script (`e2e-plan.mjs:618-619`): N6 |
| BT-030: two runs with one Workday ID make one employee | BT/RBT | LV-29 (L133, L201 b) | Held (`e2e-plan.mjs:614-615`): N6 |
| Poller-backup create of a BT/RBT; X07a-6 BT/RBT write-back after a poller create | BT/RBT / NJ / poller | **NO RUNNABLE ROW** (LV-29 held; NJB-T is a webhook create) | N5 |
| G17 ID mismatch: CR holds another value → `error`, no update | BCBA (U-24), BT/RBT (U-30) | E11.1 (L262) | Wrong as written. CR still holds the temporary ID, so the runs end `waiting` REPLACE_TEMPORARY_ID, not `error` (`syncDecisions.mjs:40-45`). Needs N2 first |
| G17: two CR IDs → `error` (LV-11); found by Workday ID only, no holder → `waiting` (LV-10 b) | BCBA, BT/RBT | E12.3 (L274) | Untestable until CO-W BCBA and NY-W BT/RBT 1 hold their Workday IDs in CR (N2) |
| BCBA-031: updates end `success` when CR holds the Workday ID | BCBA | ledger L521 cites R2-2 ("holds its Workday ID from the create") | Wrong under the ruling; becomes the N2 step |
| G17 (3): re-checked when `workday_id` or the checklist changes (workflow trigger) | BCBA, BT/RBT / webhook | E4.5 (L192), poller off | G0-8 (L102) names the checklists, not `workday_id`. The guide (extract L72) says the trigger was "still to be set up". If it is missing, E4.5 has no run: N9 |
| Unlinked retry creates once (LV-26) | BT/RBT / NJ | E6.9 (L219) | Expected "ESID 8146275, `success`" is wrong: `waiting`, ESID = HubSpot ID (C2) |
| Association relabel rules (X01-2, BR17, STF-025, STF-052) | Case / NY | E7.3 (L229) | Held: spec 10.6 contradicts 10.5 and E8-SETUP (`e2e-plan.mjs:1025-1027`) |
| LV-19 property archives (CASE-091, BCBA-111, BCBA-120, BCBA-145, BT-085, BT-155) | CO | E11.3 (L264) | Untestable as written: the five properties and edits are not named (`e2e-plan.mjs:1121-1122`) |
| LV-25 `INCLUDE_TEST_RECORDS` (BCBA-014, BT-133, TRG-129) | CO | E11.3 (L264) | Untestable as written: E11-RESTORE-A clears `test_record` first (`e2e-plan.mjs:1123-1124`) |
| GS-1 (b) Guardian phone reaches the Case on the poller path | Case / CO / poller | E5.3 (d) (L201) | The value is not settled (`e2e-plan.mjs:83`): the push is held |
| Record gate blank, refused by the worker (AND gate, G17 11/25) | all | E6.7 (L217) | Conditional only (S3) |

Lines that read the state are covered in each state, apart from the items above. The Workday rules do not read the state, so one entity each is enough (Zeke's "once" rule).

---

## 4. Run sheet against the scripts (`e2e-plan.mjs`, `create-test-records.mjs`)

Confirmed facts. The scripts were edited at 15:25-15:26, after the run sheet's Revision 3.

**Step names.** Every run-sheet push ID exists in `PUSHES` (`e2e-plan.mjs:831-1228`). E7-RULES and E13-BLANK are split into sub-pushes (`:1232-1233`), and E11-RESTORE-A / -B are present.

**Mismatches:**

| # | Run sheet | Script | Fix |
|---|---|---|---|
| R1 | E4.5 (L192): NY-W BCBA 7741953; CO-W BT/RBT 1 `home_apt`, then 5729364 | `E4-WD` (`:869-876`) also sets NY-W BT/RBT 1 6029417 and CO-W BCBA 3916582 | Sheet adds the two records (they set up U-30, U-32, LV-10 b, LV-11, U-26) |
| R2 | E4.5 check covers the four records | `CHECKS["E4-WD"]` (`:1331`) reads only NYW bcba and COW bt1 | Add NYW bt1 and COW bcba |
| R3 | E6.9 LV-26 "ESID 8146275, `success`" | `CHECKS["E6-LV26"]` (`:1340`) expects `success`; the manual text (`:936`) says "ESID 8146275" | `waiting`, ESID = HubSpot ID |
| R4 | E3.1: NY, CO and NJ in one push | `E3-ENTER-W` (`:834-838`) has no stop after NY-W | C5 |
| R5 | E5.3 (b) LV-29, (h) U-26; E11.1 U-32 | held (`:584-585`, `:613-619`); `CHECKS["E5-BACKUP"]` (`:1335`) still expects `workday:5163947` | N6 |
| R6 | E7.3 runs | `E7-RELABEL` is held (`:1025-1027`) | Settle which record is relabelled |
| R7 | E11.3 runs LV-19, LV-25 | held (`:1121-1124`) | Name the properties and records |
| R8 | NJ-B BT/RBT 1 "8146275 at create" | `SETS` NJB `workday: { bt1: "8146275" }` (`:105`), never written | Drop it, or use it in the N2 step |

**Gate values still null** (`e2e-plan.mjs:60-84`). Each holds its writes:
- `payorStatusPlan` (G0-12). Holds `--e2e-sets --write` for all four sets and the E4-U1W BCBA edits.
- `caseStatusSetByWorkflow` (G0-15). Holds `--e2e-sets --write`.
- `stages`:
  - `firstThreeDays` holds E7-STAGE;
  - `serviceReady` holds E5.3 (g);
  - `cold` holds U-19;
  - `paused` and `discharged` hold U-16 and CO-13;
  - `bcbaPaused` and `bcbaHired` hold OBJ-021;
  - `bcbaTerminated` and `btTerminated` hold U-28 and U-35.
- `promoteSegments.deal` and `promoteSegments.bt` (G0-6).
- `g018`, all six values. Holds the conditional LV-18 legs.
- `open["E5-BACKUP.d.phone"]`. Holds GS-1 (b).

The hold mechanism is correct: it refuses the write, it does not fall back. But **E2 cannot start** until G0-12 and G0-15 are read into the module.

**Agree:**
- Contact-first order (`create-test-records.mjs:367-368`).
- No Workday ID at create (`e2e-plan.mjs:544`, `:643`).
- Employee create expects `waiting` (`:111`).
- The forced untick happens once (`:488-503`).
- Gate boxes are refused (`:491`; `create-test-records.mjs:99-102`).

---

## 5. Safety

Confirmed:
- **HubSpot production is never written.**
  - `confirmSandbox` refuses portal 50317927 and anything that is not SANDBOX 52311591 (`create-test-records.mjs:119-127`).
  - Every write is refused before that check, outside the write allow-list, or on a record not created or verified by this run (`:88-103`).
  - The GET before a write checks three things: the "Azure Test" marker, a create time after the run start, and `sandbox_test_field` (`:195-210`).
  - `hubspot-429-burst.mjs:28-29` has the same portal check.
  - E1.2 (L162) is a read-only production read, which is allowed by standing approval.
- **CentralReach:**
  - `check-cr-record.mjs` is GET-only (spec rule 2).
  - `test-cr-label-read-lag.mjs` posts labels only after a read shows "Azure Test" on the `--cr-id` employee (`test-cr-label-read-lag.mjs:20-21`, `:139-141`).
  - The SU-9 check (L162) covers every Workday value.
- **Gate boxes:** no script can tick them (`e2e-plan.mjs:491`). Every tick is Zeke's on the screen (sheet L338-341).
- **No workflow is switched off** (L15).

Risks:
1. **Values a workflow should set, written by script** (decision 2; Zeke: "the contact in hubspot will trigger the workflow"):
   - `case_status` for LV-40 NY / NJ (`e2e-plan.mjs:1010-1015`) and LV-34 (`:1207`). These are written unconditionally (`workflowValue`), unlike NJ-8 (`:998`, which honours G0-15). Must-fix N10.
   - Forced writes on Contact-fed `email`: BCBA-102 (`:1111`), U2-3 (`:1194`), U2-3b (`:1195`), and BT-078 (`:1114`, conditional). These are deliberate forced values with restores. They need Zeke's explicit OK as named exceptions (SF3).
   - `active_cases_count` LV-31 (`:1213`, conditional) and `integration_last_write` LV-37 (`:888`, an integration-owned property). Forced and named; acceptable.
2. **Older test records holding the record gate and a gate box** (C7). The 5-minute poller and the sweep act on them: CentralReach test records are updated, or, for an unlinked record with the creates box ticked, **created**. SF4.
3. **LV-16** (`HUBSPOT_CR_CONTACT_ID_PROPERTY` = `azt_missing_cr_id`) is safe only if the code treats a missing key as a failed read (matrix L744). If HubSpot simply leaves out an unknown property and the code does not catch it, every linked test record touched in the window looks unlinked. Its creates box is still ticked, so the Case path could create a duplicate CentralReach client. Assumption, not verified here: confirm the offline test for this before the window, and keep the window to one edit (stop rule 13).
4. **CR-400 (E3.4).** If CentralReach accepts a candidate, test employees are created in production CentralReach. This is planned, and they are inactivated at E16 (L301).

Nothing found that touches a non-test CentralReach record or HubSpot production by design.

---

## 6. Verdict and fix lists

**NOT READY.** It becomes READY AFTER FIXES once N1-N10 are applied to the run sheet, spec, ledger and module, and G0-2 (the second safety review of the scripts) passes.

### Must-fix

- **N1. Employee creates carry no Workday ID; expect `waiting`.** Run sheet L122-125, L175, L219, L250. Spec L64-67, section 3.2 item 3, L144, L147-148 and L524. Ledger BCBA-023, TRG-046, BT-009, BT-023; matrix X07a-2 (L612). Correction: section 2, C1 / C2.
- **N2. Add the "replace the HubSpot record ID with the Workday ID in CentralReach" step.** Zeke (CR screen), then a checklist tick → `success`. Place it after E5.5 and before E11, on CO-W BCBA, NY-W BT/RBT 1 and CO-W BT/RBT 1. Keep NY-W BCBA temporary until E7.1 a (WD-2, WD-3) and E12.2 (NY-WD) have run, or move U-24 to CO-W BCBA. Without it, U-24 / U-30 (L262), LV-11 / LV-10 (b) (L274) and BCBA-031 give the wrong result.
- **N3. NY-W-only smoke step with a stop for Zeke's word before CO-W and NJ-W.** Run sheet L175 (split E3.1); script `e2e-plan.mjs:834-838` plus a new NY-W check (`:1324`). Tie poller-on E5.1 (L199) to his word after the smoke.
- **N4. Contact-first order stated and checked in E2.1** (run sheet L118, L127, L168; spec 3.2): each Contact before its record, and the history source of each Contact-fed field read back.
- **N5. A runnable BT/RBT poller-backup create.** Enter NJ-B BT/RBT 1 inside WH-503 (E5.3 a, L201), with no Workday ID. Move LV-26 (L219) to a fresh hand-made BT/RBT. Re-point the ledger poller cells that read LV-29 (matrix L796) and the X07a-6 BT/RBT leg.
- **N6. Zeke's ruling on the duplicate-Workday-at-create rows** LV-29 (L133, L201 b), U-26 (L201 h, L266) and U-32 (L262), and on X07a-2. Either run them as the named exception (U-26 and U-32 create nothing; they only look up), or reclassify BT-030, BCBA-044, BCBA-050, BT-025, TRG-015, TRG-064 and TRG-069 under his ruling.
- **N7. Settle the held rows before the run:**
  - E7.3 (L229; `e2e-plan.mjs:1025-1027`);
  - LV-19 (L264; `:1121-1122`);
  - LV-25 (L264; `:1123-1124`);
  - the GS-1 (b) phone value (L201; `:83`).
- **N8. Align the scripts and the sheet** (run sheet L192, L219; `e2e-plan.mjs:869-876`, `:936`, `:1331`, `:1335`, `:1340`), then run the G0-2 second safety review (L95). Fill the GATE values G0-6, G0-12, G0-15 and G0-18 (`e2e-plan.mjs:60-84`): E2 is held until G0-12 and G0-15 are in.
- **N9. Add `workday_id` (and the checklist) as triggers on the BCBA and BT/RBT refresh workflows to G0-8, and to the preflight** (run sheet L102). Otherwise E4.5 (L192) has no webhook run while the poller is off.
- **N10. LV-40 and LV-34 `case_status` writes must honour G0-15** (`e2e-plan.mjs:1010-1015`, `:1207`; run sheet L227 d, L280). Drive them by a stage move, or name them as Zeke-approved forced values.

### Should-fix

- **SF1.** Pin E7.1 c before E10.1 (run sheet L223, L252, L356): M4 residual.
- **SF2.** Totals: steps 59, not 52 (L351). Recount new CentralReach records after N5 / N6 (L144, L354).
- **SF3.** Zeke's explicit OK for the forced Contact-fed `email` writes: BCBA-102, U2-3, U2-3b, BT-078.
- **SF4.** Preflight STOP (or Zeke unticks by hand) for any record outside the run that has `sandbox_test_field` = true and a gate box true, before E5.1 (C7).
- **SF5.** Guide note owed for the late 11/25 rulings. The guide still says "Two sets" (extract L203) and has Workday-at-create text (G17 L72, G20 L199).
- **SF6.** At E1.1, confirm re-enrolment on the G0-7b creates-box trigger (L101). Expect a first `skipped record_gate gate: create` webhook run from the Entered event in the sandbox (the sandbox entry filter is `sandbox_test_field` only, L100), then the creating run.
- **SF7.** S3: make the worker-level record-gate skip unconditional (a forced window on one webhook workflow filter, or accept as named).
- **SF8.** LV-16: confirm offline that a missing CR-ID key is a failed read before the window (safety risk 3).

## Assumptions (not verified here)

- The scripts on disk are the ones the testers will run. The builder chat may still be editing them (BUILD-PACKAGE L1758).
- The ledger's citation check (Revision 2 log section 3, M1) was not re-run line by line. Only the rows named above were traced.
- "One webhook set per state plus NJ-B" is taken as the client's ruling, as the brief states. The words found in the record are "The Poller is there for a backup check" and the testing chat's note at BUILD-PACKAGE L1757.
