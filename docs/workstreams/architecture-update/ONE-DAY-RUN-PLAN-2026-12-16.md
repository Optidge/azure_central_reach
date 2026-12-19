# One-day run plan, 2026-12-16

The UCA HubSpot to Azure to CentralReach end-to-end run in sandbox 52311591, in one day. The next-morning tail was dropped by Zeke on 2026-12-16 (section 10).

This sheet is built fresh from the testing matrix and the run ledger. The old run sheet (`E2E-RUN-SHEET-2026-11-25.md`) is history and is not followed.

- **Matrix (source of truth):** `D/matrix-v2/case.json`, `bcba.json`, `bt.json`. Every step below names the matrix rows it fills. A step that fills no matrix row is not in this plan.
- **Ledger:** `D/matrix-v2/ledger-results.json`. Keys are described under "Recording results".
- **Tools:** the existing scripts in `scripts/sandbox/`. Nothing new is built for the run.

`D` = `docs/workstreams/architecture-update`. All commands run from the repo root.

## Contents

1. Decisions applied
2. Ground rules
3. Recording results
4. Lanes
5. Before the run
6. Round 1: creates
7. Round 2: updates (main lane W)
8. Check lanes H, K, S and R
9. Zeke steps
10. Next-morning tail (dropped)
11. Matrix rows left out, and why
12. Script limits and risks
13. Questions only Zeke can settle

## 1. Decisions applied

| Decision | Source | What changes in this plan |
|---|---|---|
| No smoke test | Zeke, 2026-12-16: "No smoke test from here on out." | No NY-W smoke step and no stop after it. All four sets are created in one command. `E3-ENTER-W` part 2 follows part 1 at once. The script gate that required an E3-NYW PASS is removed (see section 12). |
| Test only what is in the matrix | Zeke, 2026-12-16 | Every step names its matrix rows. Steps that prove nothing in the matrix are dropped (section 11). |
| Deploy and poller already on | Zeke, 2026-12-16 | The deploy and poller-on happen before the run. The plan starts at the Round 1 creates with the poller on at 5 minutes. Any row may therefore have the poller as its first source: record the source the read shows. |
| B3: BCBA creates carry first name, last name and phone | Zeke, 2026-12-15: "There's a workflow mapping the BCBA fields to the contacts, so we just need to ensure the first name, last name, and phone number." | Every BCBA create body now carries `first_name`, `last_name` and `phone_number` (test 555 numbers; Zeke, 2026-12-16: `employee_phone` is a read-only mirror of the Contact, so it is never written). |
| T2: states are New York, Colorado and New Jersey | Zeke, 2026-12-15 | The plan writes `Colorado;New Jersey` on the BR12 leg (matrix TK-10). No script or matrix value says `Colorado;New York` where New Jersey is meant. The two remaining `Colorado;New York` values are intended two-state legs (BCBA BL-04 and BT/RBT CO-20 in TK-16). |
| Workflows are set | Zeke, 2026-12-15 | No workflow preflight, read-back or question. A row that fails because a flow did not fire is reported as a run result. |
| No time estimate | Zeke, 2026-12-16 | None given. The lanes are ordered so the 5-minute pauses overlap. |
| Inactive signal and re-hire (replaces B6 of 12/17) | Zeke, 2026-12-18: "For now never deactivate the bt's/rbt's. For the bcba's include an option to also never deactivate bcba's once Sara confirms." Re-hire: "We won't need this for bt's/rbt's they'll never be set inactive. For bcba's leave until Sara confirms." Placeholder rule: "Keep as is." | BT/RBT: the signal never sets CentralReach isActive false (create or update) and does not hold back the placeholder activation: U-35 / INS-T1, X01-1 (a), INS-T2 (U2-3b-T), INS-X1 / INS-X2 (NJ-W BT/RBT 1: the start date activates it), INS-C2 (INS-C2-T) and the SDI BT/RBTs (SDI-T1 to SDI-T5, SDI-T2R) expect isActive true. PENDING ZEKE: a placeholder whose signal is on when its start date is filled is assumed activated (INS-X1); one constant, `BT_RBT_SIGNAL_HOLDS_PLACEHOLDER_ACTIVATION` in `src/lib/placeholderActivation.mjs`. BCBA (app setting `BCBA_INACTIVE_SIGNAL_DEACTIVATE` not set = on, the sandbox setting): unchanged, never re-activated: INS-B2, INS-X2 and R-HIRE part 2 expect isActive false. B6 is not built: no B6 NOT PROVEN allowance is left; every read is judged PASS / FAIL. The BT/RBT legs need the 12/18 code deployed before Round 2 (section 11). |
| entered_in_centralreach: No- Made Inactive skips; Yes - Generic / Yes write-back | Zeke, 2026-12-18: "Anything marked No-made inactive does not need updates in Central reach." Scope: "For BT/RBT and BCBA, skip updates for any employee marked 'no - made inactive.'" And: "update the Enter into CentralReach field to Yes - Generic when their start dates are unknown. Then, when start dates are known, flip 'Entered into CentralReach' = yes and the employee record in CentralReach to active." | A linked BCBA or BT/RBT marked `No- Made Inactive` gets no CentralReach call of any kind and no HubSpot write-back (skipped `made_inactive`); creates are unchanged. The integration writes `Yes - Generic` when it creates a BT/RBT placeholder and `Yes` when it activates a placeholder or creates an employee with its start date known; never over `No- Made Inactive`. The BCBA property holds only `Yes` (sandbox and production, read 2026-12-19): no BCBA gets `Yes - Generic`, and no BCBA can be marked `No- Made Inactive` (BK-19 UNIT-ONLY). BR12 (TK-10): the E7c3 leg now expects the skip (its own part of E7-RULES-c, judged in App Insights); the clear sends home_apt E7c4. New reads: TK-22 / TK-23 at `E3-W` / `E3-NYW` and `E4-ACT`, BK-20 at `E4-PH-5`. Needs the 12/18 code deployed before the run reads them (section 11). |
| Record-gate negatives | Zeke, 2026-12-17: "Yes, add both" (CK-22, TK-02) | Two brand-new hand-made records created without `sandbox_test_field`, then their trigger set, in lane H (H7, H8). Expected: no CentralReach record, no HubSpot write-back, a `record_gate` skip or no run in App Insights. The positive half is every Round 1 record. |
| Production create refusal is unit-only here | Zeke, 2026-12-17 (CK-26, BK-15, TK-20) | UNIT-ONLY for the sandbox. Cutover check after go-live (section 11). |

## 2. Ground rules

**Systems**

- HubSpot sandbox 52311591 only. Production HubSpot 50317927 is never written. Its only use here is the GET-only Workday read in P1.
- CentralReach is read with GET only, except the counted FZ-2 label and contact writes in W4. Those touch only records this run created.
- No `az` call by agents. Zeke reads Application Insights and the Function App settings himself.

**Records**

- **Run cutoff (Zeke, 2026-12-16):** "We're starting with brand new records today. Disregard any records built from this time stamp of 12:32 PM of 12/16." Every sandbox record created before 2026-12-16T18:32:00Z (12:32 PM CST) is outside this run. The fresh-record check and the census ignore those records and only count them. This includes the four 11-25 NY-W records that still have a gate box ticked (Case 68722613564, BCBA 67394027576, BT/RBT 67385135681 and 67391717224). No step in this plan edits any of them.
- **Emails:** every email the run writes ends `_1216@optidge.com` (`RUN_TAG`). Guardian, BCBA, BT/RBT and hand-made emails are all tagged. HubSpot Contacts are unique by email, so this stops any of them from matching a Contact made before the cutoff. The BCBA and BT/RBT display names (`bcba_name`, `bt_name`) end in ` 1216` too: HubSpot holds both as unique values, whatever the record's age (W1 stop 2, section 12). Case and Guardian names are not tagged (not unique), and old records with the same name are ignored. The 11-25 run files are in `D/sandbox-rounds/archive-2026-11-25/`. W1 creates the new `e2e-run.json`.
- Brand-new records only, all created today.
- No Workday ID at create.
- BCBA and BT/RBT records are created directly, with `email` and their fields. A workflow makes their Contact.
- Each Case is created after its Guardian Contact.
- No personal data in this sheet or in the ledger notes.

**Commands**

- Every node command starts with `NODE_USE_ENV_PROXY=1`. Without it, `fetch` ignores the sandbox proxy.
- The Bash call must allow the hosts named in the step's Hosts column:
  - **HS:** `api.hubapi.com`.
  - **HS+CR:** `api.hubapi.com` and `*.centralreach.com`. The wildcard covers `login.centralreach.com`, which the token request uses.

| Short name | Full command |
|---|---|
| `CTR` | `NODE_USE_ENV_PROXY=1 node scripts/sandbox/create-test-records.mjs` |
| `CHK` | `NODE_USE_ENV_PROXY=1 bash scripts/sandbox/e2e-check.sh` |
| `CCR` | `NODE_USE_ENV_PROXY=1 node scripts/sandbox/check-cr-record.mjs` |
| `WALK` | `NODE_USE_ENV_PROXY=1 node scripts/sandbox/stage-walk.mjs` |

**Wait rule (Zeke, 2026-12-15; built into the scripts)**

1. After every stage update or trigger edit, wait 5 minutes, then read HubSpot and CentralReach.
2. If a field or label has not settled, recheck every 5 minutes, up to 20 minutes.
3. Record the settle minutes. Not settled at 20 minutes is a FAIL, with the time.
4. One stage update at a time per record, and read the record before its next move.

How the scripts apply it:

- `CTR --e2e-push` pauses 5 minutes after each stage or trigger edit and reads before its next edit.
- `CHK` is run right after the push. It reads, then rechecks every 5 minutes up to minute 20.
- `WALK` does the same after every move.
- In the tables, "script" in the Wait column means the script applies the rule. There is nothing to time by hand.

**Pushes in parts**

`--e2e-push <PUSH> --part N --write` runs one part. Between parts the script prints a MANUAL line: a named pre-read, a read, or a wait. Do that line before the next part.

Pre-reads (`CHK <PRE>` plus `CTR --e2e-status <PRE>`) are named in the step tables. The script refuses the next part without them.

**Resuming a cut-off part (added 2026-12-16)**

If a part stops partway through (an interrupt, a closed terminal), do not re-run it blind. Two flags resume it. Both need `--part N`.

- `--settle-only <KEY,...>` is for a step whose write printed `PASS ... applied` and shows `"status": "done"` in `e2e-pushes.json`, but whose pause, read or STEP line was cut off. Nothing is written to HubSpot again. The script reads the write time from the HubSpot property history (GET only), runs the settle read, and writes the step-ledger line. A step that is not `done` in the log is refused.
- `--only-steps <KEY,...>` writes only the named steps, with every guard, pre-flight, pause and ledger line unchanged.
- KEY is the hand-made key (for example `DOB-B`), `SET.record` (for example `NYW.bt1`) or a created key. A key that is not in the part is refused. So is a step that is already in the log: an Entered write is never sent twice.
- Run the dry run first (no `--write`). Its numbered list shows only what the resume will do. The `SETTLE ONLY` line and the `PASS --settle-only ... applied at` line give the history time.
- Do not edit `e2e-pushes.json` by hand for a cut-off write that printed PASS. Its `done` status is correct.

Example (E3-ENTER-HM part 1, stopped after the Q8-4b-T write at 22:33:17.615Z; HubSpot history, source INTEGRATION; DOB-B and DOB-T not started): `CTR --e2e-push E3-ENTER-HM --part 1 --settle-only Q8-4b-T --only-steps DOB-B,DOB-T --write` (Hosts: HS+CR).

**Roles**

| Role | Model | Does |
|---|---|---|
| Runner | Haiku | Runs the commands exactly as written, and pastes the output. |
| Reader | Sonnet, medium | Compares the reads with the matrix rows, writes ledger results, and rebuilds the ledger page. |
| Judge | Sonnet, high | Steps that need judgement: a STOP line, a hard gate, a pre-read decision, or a walk verdict. |
| Zeke | — | Anything only he can do by hand. These are the only gates (section 9). |

## 3. Recording results

Write results to `D/matrix-v2/ledger-results.json`.

- **`records["<entity>|<recordKey>"]`** = `{hubspotId, crId, createdAt}`.
  - Entity: `case`, `bcba` or `bt`.
  - Record keys: `NY-W`, `CO-W` and `NJ-W` for case and bcba. For bt: `NY-W-1`, `NY-W-2`, `CO-W-1`, `CO-W-2`, `NJ-W-1`, `NJ-W-2`, `NJ-B-1`.
  - The IDs come from the set files and the hand-made file in `D/sandbox-rounds/`, and from `e2e-record-links.md`.
- **`results["<entity>|<round>|<recordKey>|<rowId>"]`** = `{hubspot, centralreach, verdict, settleMinutes, note, checkedAt}`.
  - Behaviour checks use recordKey `checks`.
  - Verdict is PASS, FAIL, NOT PROVEN or NOT RUN. Rows marked `unitOnly` stay NOT PROVEN.
- **Round 1:** every field and label row of each record, from its create read. In the tables, `case|1|NY-W|*` means every CF, CL and SS row for that record. For bcba it means every BF and BL row; for bt, every TF and TLB row.
- **Round 2:** a field or label row may name several legs, such as "U1 (E4.4) ... later E7.1 a ...".
  - Add each leg's read to the note: step, value and settle minutes.
  - Write the verdict once the last leg named for that record has been read.
  - FAIL if any leg failed.
- **Stage walk on WALK-C:** the Round 2 text of CL-07 to CL-21, SS-01, SS-02, SS-04, SS-05 and SS-07 gives the same walk result in every state column. The reader puts the walk read in each state's note. The set Case's own value decides that state's verdict. The walk itself is judged in CK-07 and CK-13.
- **Pages:** after each lane block, run `node scripts/sandbox/build-matrix-v2-pages.mjs` to rebuild the local pages. Republishing the ledger artifact follows the handoff prompt; it is not part of this plan.
- **Logs:** each push and walk writes its UTC window and a paste-ready KQL file to `D/sandbox-rounds/e2e-step-ledger.jsonl` and `D/sandbox-rounds/step-kql/` for Zeke.

## 4. Lanes

Records in different lanes never meet, so their pauses overlap. Each lane runs its own steps in order.

| Lane | Records | Runs |
|---|---|---|
| **W** (main) | The NY-W, CO-W and NJ-W sets (Case, Guardian, BCBA, BCBA 2, BT/RBT 1, BT/RBT 2), the NJ-B set, and the hand-made records that share a push with them (U2-3b-T, LV-32a, PH-NJ-B, LV-31-C, LV-31-T) | Serial: one push at a time. The checks read all of a push's sets together, so a push is run whole and never split by set. |
| **H** (hand-made checks) | E3.3 negatives, CR-400 (then R-HIRE on CR-400-B), Q8-OPT-B, PH-NY-B, PH-CO-B, G-5, the record-gate negatives RG-NEG-C and RG-NEG-T (SIG-C-B withdrawn 12/16, section 11) | Serial, in parallel with W from Round 1 on. |
| **K** (stage walk) | WALK-C | `WALK` segments A then B, in parallel with everything else. |
| **S** (Inactive chain) | SDI-PAU, SDI-DISQ, SDI-DIS, SDI-CL, SDI-2C-A, SDI-2C-B, their employees, INS-C2-T | In parallel with everything else. |
| **R** (restaffing walk) | The CO-W Case | Starts after W16. Runs in parallel with W17 to W20. W21 waits for it. |
| **Z** (Zeke) | — | The hand steps in section 9, at the points marked. |

```
          Round 1               Round 2 (lane W, serial)                                  end of day
P1 P2 Z0 |W1 H0 W2 W3 Z1 |W4 W5 W6 W7(Z2a) Z2 W8 W9 W10 W11 W12 W13 W14(Z3) W15 Z4 W16 W17 W18 W19 W20 | W21 ... W30 F1
                H: H1 H2 H3 H4 H5 H6 R-HIRE H7 H8 ...................................................
                K: K1 (walk A) ........ K2 (walk B) ..........
                S: S1 (E7-SDI, 5 parts) ..........
                                                                    R: R1 (CO-W restaffing) ..|
                                                                         (W21 starts when R1 ends)
```

## 5. Before the run

| ID | Role | Records | What | Command | Hosts | Rows filled | Depends on |
|---|---|---|---|---|---|---|---|
| P1 | Reader | none written | SU-9. The script refuses every `workday_id` write until today's SU-9 PASS: 0 holders of the nine test Workday values in production HubSpot (GET only) and in CentralReach. | `NODE_USE_ENV_PROXY=1 node scripts/sandbox/prod-review-reads.mjs .env --workday-ids 2602941,1774195,1391658,2572936,1938204,2847316,7354186,6512374,5284617` then `CCR --e2e-workday-check` | HS+CR | None. This is the precondition for W9, W22 and W27. | — |
| P2 | Judge | none written | Dry run of the four set creates. With no `--write` it only reads the property definitions and prints the plan. Each BCBA body must show `phone_number` (B3) in HubSpot's format (`+1` and 10 digits, CO-W ` ext 7`) and no `employee_phone`; a `pre-flight: the write door would refuse ... HubSpot's phone format` FAIL means a value would get HTTP 400. A `STOP: ... phone_number is required for the create but HubSpot reports it read-only` line means B3 cannot run: stop and ask Zeke. | `CTR --e2e-sets --only NYW,COW,NJW,NJB --decoys` | HS | None | Deploy and poller-on done |
| Z0 | Zeke | none | Function App settings read-back (E0.2): the record gate and the update gate are set; `SYNC_CREATE_GATE_PROPERTY` is absent. | Azure portal or `az functionapp config appsettings list` (Zeke only) | — | `bcba|1|checks|BK-16`, `bt|1|checks|TK-21` | Deploy done |

## 6. Round 1: creates

| ID | Lane | Role | Records | HubSpot action | Command | Hosts | Wait | Rows filled | Depends on |
|---|---|---|---|---|---|---|---|---|---|
| W1 | W | Runner | NY-W, CO-W, NJ-W, NJ-B: Guardian, Case, BCBA, BCBA 2, BT/RBT 1, BT/RBT 2 | Guardian Contacts first, then the Cases in their planned stages with Entered blank, then the employees. The W-set BCBAs and BT/RBTs carry `send_to_onboarding` = true and `send_to_credentialing` = Yes in the create body, so they go to CentralReach at once. Each BCBA also carries `first_name`, `last_name` and `phone_number` (B3). Every production form-required field is filled (Zeke 12/16, "Yes, fill them"; section 12): BCBA and BCBA 2 `home_state` and `referral_source`, BCBA 2 `email`, `location` and `phone_number`, BT/RBT `phone_number_entry_form` and `referral_source`. NY-W BT/RBT 2 and the NJ-B set are created blank. Decoy PATCHes follow. This command starts the run file. | `CTR --e2e-sets --only NYW,COW,NJW,NJB --decoys --write` | HS | The script reads back (60 s); the 5-minute rule is met by W3 | `case|1|checks|CK-25` (Guardian first, read at W3), CK-06, `bcba|1|checks|BK-09`, `bt|1|checks|TK-12` (decoys, read at W3), TK-04 | P2 clean; C1: Contact workflow 1954352225 (Guardian `other___hear_about_us_` -> every associated Case `referral_other`; ON, built 12/16, `D/referral-other-sandbox-sync-2026-12-16.md`; Zeke 12/16: "test the real sync"; CF-43 CO-W / NJ-W Round 1 reads its copy at W3) |
| W1b | W | Runner | Every pushed BT/RBT: NY-W, CO-W, NJ-W BT/RBT 1 and 2, NJ-B BT/RBT 1 (their workflow-made Contacts) | T2 (Zeke 12/16): the Round 1 Contact `gender_employee` (the source of the BT/RBT `gender` property sync; `male` / `female`). NY-W: BT/RBT 1 `male`, BT/RBT 2 `female`; CO-W: `female`, `male`; NJ-W: `male`, `female`; NJ-B BT/RBT 1 `male`. A Contact the workflow has not made yet is a FAIL line for that record (nothing written): run again. Run again (it writes nothing twice) until every BT/RBT prints `PASS T2/T3 ... holds gender`. | `CTR --e2e-contact-dob --only NYW,COW,NJW,NJB --write`, then the same command again after a minute | HS | Until each BT/RBT reads its gender | Read at W3 (`bt|1|<NY-W-1 ... NJ-W-2>|TF-08`) and W12 (`bt|1|NJ-B-1|TF-08`) | W1 (the workflow made the Contacts) |
| H0 | H | Runner | Every hand-made record used later in the plan (not RG-NEG-C and RG-NEG-T: created at H7, 12/17) | Hand-made creates. U2-3b-T, LV-32a, WALK-C and the SDI Cases carry their trigger at create. Every hand-made Case (CO-30, X01-4 to X01-4d, LV-31-C too) gets its Guardian Contact first, then the association, inside the same key. No hand-made record is created with a required field blank: X02-1, X04-3a, X04-3b, NJ-5, Q8-4b, X03-1a and X03-1b are removed ("Required in HubSpot; CentralReach never receives a blank (Zeke 12/16)"; section 11). PH-CO-B is not in this list (B3, Zeke 12/16): it is created at H0b with the UCA blank. | `CTR --e2e-handmade --only CO-30,X01-4,X01-4b,X01-4c,X01-4d,Q8-4b-T,DOB-B,DOB-T,PH-NY-B,EM-BAD-B,DOB-U-B,R20-T,SIG-C-B,CR-400-B,CR-400-T,CR-400-B2,CR-400-T2,Q8-OPT-B,U2-3b-T,LV-32a,PH-NJ-B,G-5,LV-31-C,LV-31-T,WALK-C,SDI-PAU,SDI-PAU-BCBA,SDI-PAU-BT,SDI-DISQ,SDI-DISQ-BCBA,SDI-DISQ-BT,SDI-DIS,SDI-DIS-BCBA,SDI-DIS-BT,SDI-CL,SDI-CL-BCBA,SDI-CL-BT,SDI-2C-A,SDI-2C-B,SDI-2C-BCBA,SDI-2C-BT,INS-C2-T --write` | HS | Each lane's first read | Filled by the lane steps that use them | W1 (the run file exists) |
| H0b | H | Runner | PH-CO-B | B3 (Zeke 12/16): INA-B1m (the create with a malformed `ucaba_email_address`) is UNIT-ONLY: the sandbox EMAIL validation rule on `ucaba_email_address` refuses the value. PH-CO-B still carries INS-X1 (1), INS-X1 (2) and INS-X2 (H6), which need an Inactive placeholder (no valid UCA at create), not a malformed value, so it is created with the UCA blank like PH-NY-B. A valid UCA would create it Active (not a placeholder) and INS-X1 (2) would no longer test a valid UCA arriving after the signal. | `CTR --e2e-handmade --only PH-CO-B --write` | HS | Its H1 read | Set-up for `bcba|2|checks|BK-04` (INS-X1, INS-X2) | H0; before H1 part 2 |
| W2 | W | Runner | NY-W Case; then NY-W BT/RBT 2, CO-W Case, NJ-W Case | Part 1: Entered = Yes on the NY-W Case. Part 2 follows at once: Send to Onboarding on NY-W BT/RBT 2, then Entered on the CO-W Case, and on the NJ-W Case 3 minutes later. | `CTR --e2e-push E3-ENTER-W --part 1 --write` then `--part 2 --write` | HS+CR | Script (5 min after each trigger) | Read at W3 | W1, W1b (so the NY-W BT/RBT 2 create carries its gender) |
| W3 | W | Reader | The 12 W-set records | Round 1 read of all W records. One webhook create per record; the Case success; employees with External System ID = record ID and 148668 not sent; `employee_id` and link written; promote tick read; NY-W BT/RBT 1 isActive false (M05 HARD GATE for W11). BF-17 (B3; R1 sweep 12/17): the create body carries `phone_number` (`+12125551304`, `+13035551104 ext 7`, `+19735550604`); the workflow copies it to the Contact and clears `phone_number`; HubSpot keeps the raw text, so `employee_phone` reads back that text (`--e2e-status` prints both HubSpot values as stored); CentralReach PhoneCell holds the 10 digits (`2125551304`, `3035551104`, `9735550604`; +1 and the extension dropped). PASS on the CentralReach value. TF-08 (T2, 12/16): after settle each BT/RBT `gender` (`--e2e-status` prints `T3 gender`, synced from the W1b `gender_employee`) and CentralReach Gender (T3) hold the W1b value; the W1 BT/RBTs were created with Send to Onboarding = true, so their gender arrives as the first update (record the source the read shows). | `CHK E3-W` | HS+CR | Script (5 to 20 min) | `case|1|NY-W|*`, `case|1|CO-W|*`, `case|1|NJ-W|*`, `bcba|1|NY-W|*`, `bcba|1|CO-W|*`, `bcba|1|NJ-W|*`, `bt|1|NY-W-1|*` to `bt|1|NJ-W-2|*` (TF-08 included). Checks: `case|1|checks|CK-01`, CK-06, CK-23 (create half), CK-25; `bcba|1|checks|BK-01`, BK-02 (promote tick), BK-05, BK-09; `bt|1|checks|TK-01`, TK-03, TK-04, TK-05, TK-06 (placeholder Inactive), TK-12, TK-22 (NY-W BT/RBT 1 `Yes - Generic`), TK-23 (NY-W BT/RBT 2 `Yes`) | W2 |
| Z1 | Z | Zeke | NY-W client; NY-W and CO-W BT/RBT 1 | CentralReach screen look | — | — | — | `case|1|NY-W|CF-01` (Forms list holds the Public Client Intake Form); `bt|1|NY-W-1|TF-20` and `bt|1|CO-W-1|TF-20` (the form) | W3 |
| H1 | H | Runner | E3.3 hand-made records | Entered or Send to Onboarding on each negative record (CO-30, X01-4 to X01-4d, Q8-4b-T, DOB-B, DOB-T) and fallback record (parts 1 to 3), the clears for records that did not create (stop rule 2). Parts 4 and 5 (INS-C1, SIG-C-B created in Disqualified) only print NOT RUN, "not a real path (Zeke 12/16)", and write nothing (section 11); SIG-C-B is archived. | `CTR --e2e-push E3-ENTER-HM --part 1 --write` to `--part 3 --write` (parts 4 and 5 print the NOT RUN line only). Reads as printed: `CHK E3-HM`, `CHK E3-PH`; `CTR --e2e-status E3-SIGCB-PRE` and `CHK E3-SIGCB` print INS-C1 NOT RUN and read nothing | HS+CR | Script | `case|1|checks|CK-03` (CO-30), CK-04 (create half); `bcba|1|checks|BK-03` (INA-B1: GET isActive false, HARD GATE for H4; PH-CO-B, the INS-X1 set-up, GET isActive false; `CHK E3-PH` prints INA-B1m NOT RUN, "UNIT-ONLY (Zeke 12/16 B3: sandbox EMAIL validation rule)"), BK-04 (INS-C1: NOT RUN, not a real path), BK-07 (DOB-B, DOB-U-B, EM-BAD-B); `bt|1|checks|TK-13` (DOB-T, R20-T, Q8-4b-T). `CHK E3-HM` prints X02-1, X04-3a, X04-3b, NJ-5, Q8-4b, X03-1a and X03-1b NOT RUN ("Required in HubSpot; CentralReach never receives a blank (Zeke 12/16)"): the blank-name / blank-email halves of CK-03, BK-07 and TK-13 | H0 |
| H2 | H | Runner | CR-400-B, CR-400-T, CR-400-B2, CR-400-T2 | Entered on the CentralReach-400 records, then the clears | `CTR --e2e-push E3-CR400 --part 1 --write` to `--part 3 --write`; `CHK E3-CR400` | HS+CR | Script | `bcba|1|checks|BK-07` (CR-400 leg) | H1 |
| H3 | H | Reader | Q8-OPT-B | **NOT RUN** (G0-18, sandbox read 12/16): BCBA `gender_new` holds only Male or Female, so no unreadable value can be stored. Q8-OPT-B is never created and the push stays held. Run only the check, which records Q8-OPT NOT RUN with the reason. | `CHK E3-Q8OPT` | HS+CR | Script | `bcba|1|checks|BK-02` (no trigger, nothing sent), BK-08 (Q8-OPT); `bcba|1|NJ-W|BF-08` note | H2 |

NJ-B BT/RBT 1 has its Round 1 create in W12 (E5-BACKUP), the step the matrix names (TK-01).

## 7. Round 2: updates (main lane W)

Each row is one push (or a short chain of pushes), run in this order. "Parts" means `--part 1 --write` to `--part N --write`, with the MANUAL line done between parts.

| ID | Role | Records | HubSpot action | Command | Hosts | Wait | Rows filled | Depends on |
|---|---|---|---|---|---|---|---|---|
| W4 | Runner | NY-W client, NY-W BCBA, NY-W BT/RBT 1 (CentralReach side) | FZ-2: hand-added labels and a whole-body PUT, on CentralReach records this run created (counted calls) | `CTR --fz2 E4.1 --write --fz2-e41-yes` | HS+CR | Read at W5 | `case|2|NY-W|SS-04` (X 97153 hand-added), `case|2|checks|CK-12`, `bcba|2|checks|BK-10`, BK-11, `bt|2|checks|TK-17` | W3 |
| W5 | Runner | NY-W Case, BCBA, BT/RBT 1 | E4-META: one mapped edit each (HAND-L) | `CTR --e2e-push E4-META --write`; `CHK E4-META` | HS+CR | Script | `case|2|checks|CK-12`; `case|2|NY-W|SS-04` (removed as managed); `bcba|2|checks|BK-10`, BK-11; `bt|2|checks|TK-17` | W4 |
| W6 | Runner | CO-W Case | E4-LB13: case_status Cold on Pending IA Auth (LB13-COLD), then the read | `CTR --e2e-push E4-LB13 --write`; `CHK E4-LB13` | HS+CR | Script | `case|2|CO-W|CL-03`, CL-05, CL-06, CL-07; `case|2|checks|CK-08`, CK-13 | W5 |
| W7 | Runner, Judge for the pre-read | All 12 W records, the 3 Guardians | E4-U1W: the U1 update of every W record (names + U1, DOB, gender, addresses, emails, insurance, associations swapped, BT/RBT type and location swapped, owner change U-49, Guardian K1 / U-48). Part 1 is the W-CHAIN-T pre-read. | `CHK E4-PRE-U1W` and `CTR --e2e-status E4-PRE-U1W`; then `CTR --e2e-push E4-U1W --part 2 --write`; then Z2a (Zeke's hand edit); then `CHK E4-U1W` | HS+CR | Script (a pause per stage edit) | First Round 2 leg of every field and label row: `case|2|<NY-W, CO-W, NJ-W>|*`, `bcba|2|<...>|*`, `bt|2|<NY-W-1 ... NJ-W-2>|*`. Checks: `case|2|checks|CK-08`, CK-18 (K1, U-48), CK-23 (box read before the first update); `bcba|2|checks|BK-11`; `bt|2|checks|TK-17`, TK-19 | W6 |
| Z2a | Zeke | NY-W BCBA, CO-W BCBA | Hand edit in the sandbox, after the W7 part 2 push and before `CHK E4-U1W`. NY-W BCBA `ny_insurance_labels`: remove `MCD FFS-NY` and `Carelon-NY`, keep `Cigna-NY`. CO-W BCBA `co_insurance_labels`: remove `Carelon-CO`. No script writes these: the payor workflow only adds options, and `GATE.payorStatusPlan` U1 is empty. | — | — | Read in W7 | `bcba|2|NY-W|BL-13`, BL-15 (BL6-U3, U-46); `bcba|2|CO-W|BL-13` | W7 part 2 |
| Z2 | Zeke | NY-W client | CentralReach screen look: no other form added | — | — | — | `case|2|NY-W|CF-01` | W7 |
| W8 | Runner | NY-W, CO-W, NJ-W BCBAs | Credential legs, each read: E4-BL6U2, then its restore (with the B4 diff read), E4-CREDRM, E4-CREDADD | `CTR --e2e-push E4-BL6U2 --write`; `CHK E4-BL6U2`; `CTR --e2e-push E4-BL6U2-RESTORE --write`; `CHK E4-BL6U2-RESTORE`; `CHK E4-B4DIFF`; `CTR --e2e-push E4-CREDRM --write`; `CHK E4-CREDRM`; `CTR --e2e-push E4-CREDADD --write`; `CHK E4-CREDADD` | HS+CR | Script | `bcba|2|<NY-W, CO-W, NJ-W>|BL-11`, BL-12, BL-13, BL-14, BL-15 | W7 |
| W9 | Runner | NY-W BCBA, NY-W BT/RBT 1, CO-W BCBA, CO-W BT/RBT 1 | E4-WD: `workday_id` by update (part 2: CO-14) | `CTR --e2e-push E4-WD --part 1 --write`, `--part 2 --write`; `CHK E4-WD` | HS+CR | Script | `bcba|2|NY-W|BF-02`, `bcba|2|CO-W|BF-02`, BF-01; `bcba|2|checks|BK-05`; `bt|2|NY-W-1|TF-18`, `bt|2|CO-W-1|TF-18`, TF-01 | W8, P1 PASS today |
| W10 | Runner | The workflow-made Contacts of the W BT/RBT 1s and BCBAs | E4-MCT1 (MC-T leg 1), then E4-MANB7 legs 1 to 3 (MAN-B7, U-27, MIR-1, X07b-2) | `CTR --e2e-push E4-MCT1 --write`; `CHK E4-MCT1`; `CTR --e2e-push E4-MANB7` parts 1 to 3 `--write`; `CHK E4-MANB7` | HS+CR | Script | `bt|2|<NY-W-1, CO-W-1, NJ-W-1>|TF-08`, TF-11, TF-13, TF-14, TF-15, TF-16; `bcba|2|<NY-W, CO-W, NJ-W>|BF-12` to BF-17; `bcba|2|checks|BK-12` | W9 |
| W11 | Judge, then Runner | NY-W BT/RBT 1, U2-3b-T, LV-32a | E4-ACT: M05 HARD GATE (W3 showed NY-W BT/RBT 1 isActive false, else STOP), pre-read, then start dates (INA-T3a/b/c), then the cleared-date leg (INA-X1 HARD GATE) | `CHK E4-PRE-ACT` and `CTR --e2e-status E4-PRE-ACT`; `CTR --e2e-push E4-ACT --part 2 --write`, `--part 3 --write`; `CHK E4-ACT` after each | HS+CR | Script | `bt|2|NY-W-1|TF-21`; `bt|2|checks|TK-06`, TK-23 (`Yes` after activation) | W10 |
| W12 | Runner | NJ-B BCBA Contact; NJ-B Case, BCBA, BT/RBT 1; PH-NJ-B; CO-W Guardian; the 3 W Cases | E5-B7C: the NJ-B BCBA Contact address before its trigger. E5-BACKUP: the NJ-B Case, BCBA and BT/RBT 1 entered (webhook creates); PH-NJ-B entered (INA-B1); CO-W Guardian edit (GS-1); each W Case to Service Ready (E5.3 g) | `CTR --e2e-push E5-B7C --write`; `CTR --e2e-push E5-BACKUP --write`; `CHK E5-BACKUP` | HS+CR | Script | **NJ-B Round 1:** `bt|1|NJ-B-1|*`; `bt|1|checks|TK-01`, TK-05; `bcba|1|NJ-W|BF-12` to BF-16 note (address on create, B7-C on the NJ-B BCBA); `bcba|1|checks|BK-03` (INA-B1). **Round 2:** `case|2|<NY-W, CO-W, NJ-W>|CL-05`, CL-07, CL-08, CL-09, CL-13, CL-15, CL-16, SS-02, SS-03, SS-05; `case|2|checks|CK-18` (GS-1), CK-19 (E5.3 g part), CK-15 (the NJ-B base) | W11 |
| W13 | Runner | NY-W BT/RBT 2, NY-W BCBA, NY-W Case | E5.6 loop legs, each with its restore | `CTR --e2e-push E5-LOOP --write`; `CHK E5-LOOP`; the same for `E5-LOOP-RESTORE`, `E5-LOOPB`, `E5-LOOPB-RESTORE`, `E5-LOOPC`, `E5-LOOPC-RESTORE` | HS+CR | Check loop | `bt|2|checks|TK-18`; `bcba|2|NY-W|BF-20`; `bcba|2|checks|BK-13`; `case|2|checks|CK-16` | W12 |
| W14 | Runner; Judge for the pre-read; Zeke at part b | W Cases, BCBAs, BT/RBT 1s, BCBA 2s, NY-W Guardian, NJ-B Case | E7-RULES a to d. **a:** part 1 (U-20, WD-2, WD-3, CO-5), the grad-permit link, then part 2 (CO-20, NJ-7, B11-3). **b:** part 1, then FZ-5: Zeke's yes (Z3), the limit raise, LV-05 (i) and (ii) in parts 2 to 5, and the limit restore. **c:** part 1, the N-03 pre-read, then part 2 (N-03, U-38, BR12 `Yes - Generic`), then part 3 (BR12 `No- Made Inactive` with `Colorado;New Jersey`: skipped `made_inactive`, Zeke 12/18; the clear with home_apt E7c4; U2-6). **d:** U-14 and U-48. | **a:** `CTR --e2e-push E7-RULES-a --part 1 --write`; `CTR --grad-permit-link --set COW --write`; `CTR --e2e-push E7-RULES-a --part 2 --write`. **b:** `CTR --e2e-push E7-RULES-b --part 1 --write`; after Z3, `CTR --assoc-limit raise --fz5-zeke-yes --write`; `CTR --e2e-push E7-RULES-b` parts 2 to 5 `--write`, with `CHK E7-RULES` at part 3 as printed; `CTR --assoc-limit restore --write`. **c:** `CTR --e2e-push E7-RULES-c --part 1 --write`; `CHK E7-PRE-N03` and `CTR --e2e-status E7-PRE-N03`; `CTR --e2e-push E7-RULES-c --part 2 --write`; when the BR12 `Yes - Generic` run shows success, `CTR --e2e-push E7-RULES-c --part 3 --write`. **d:** `CTR --e2e-push E7-RULES-d --write`. Then `CHK E7-RULES`. | HS+CR | Script | `case|2|checks|CK-02` (U-20), CK-15 (U2-6), CK-18, CK-20, CK-21 (U-14); `case|2|NY-W|CL-02`, CL-04 (U-48); `case|2|NJ-W|CF-12` (owner removed); `case|2|<...>|CF-15`, CF-16; `bcba|2|NY-W|BL-16` (WD-3); `bcba|2|CO-W|BL-09`, BL-10; `bcba|2|NJ-W|BF-21`; `bcba|2|checks|BK-03`, BK-04 (N-03), BK-05 (WD-2); `bt|2|checks|TK-05` (U-38), TK-10 (BR12), TK-16 (CO-20, NJ-7) | W13 |
| W15 | Runner | W BT/RBT 1 Contacts, CO-W BCBA, NY-W Guardian | E7-MCT2 (MC-T leg 2), E7-UNFB and its restore, E7-UNFC and its restore | `CTR --e2e-push E7-MCT2 --write`; `CHK E7-MCT2`; then for each of `E7-UNFB`, `E7-UNFB-RESTORE`, `E7-UNFC`, `E7-UNFC-RESTORE`: `CTR --e2e-push <PUSH> --write`; `CHK <PUSH>` | HS+CR | Check loop | `bt|2|<NY-W-1, CO-W-1, NJ-W-1>|TF-11`, TF-15, TF-16; `bcba|2|CO-W|BF-11`, BF-12; `bcba|2|checks|BK-12`; `case|2|NY-W|CF-43` (UNF-C: Contact workflow 1954352225 copies the Guardian value to the Case; C3 closed by Zeke 12/16, "The workflows are set up to catch any updated field down the object": Case workflow 1931927833 is not changed); `case|2|checks|CK-18` | W14 |
| Z4 | Zeke | NY-W BCBA, NY-W BT/RBT 1 | E7.6 CentralReach screen look | — | — | — | `bcba|1|NY-W|BF-22` and `bcba|2|NY-W|BF-22` (Admin, unchanged); `bt|2|NY-W-1|TF-20` (LV-27: still Behavior Technician NY) | W15 |
| W16 | Runner, Judge for part 1 | The 3 W Cases | E7-STAGE: the workflow route to First Three Days (part 1 checks the start conditions, else STOP), the read, then `case_fail` cleared | `CTR --e2e-push E7-STAGE` parts 1 to 3 `--write`; `CHK E7-STAGE` | HS+CR | Script | `case|2|<NY-W, CO-W, NJ-W>|CL-13`, CL-15, CL-16, SS-03, SS-05; `case|2|checks|CK-19` | W15 |
| W17 | Runner | NJ-W Case | E7-STAGE-NOLABEL: a stage outside the label table, then back | `CTR --e2e-push E7-STAGE-NOLABEL --part 1 --write`, `--part 2 --write`; `CHK E7-STAGE-NOLABEL` | HS+CR | Script | `case|2|NJ-W|SS-06` | W16 (R1 may run alongside) |
| W18 | Runner | NJ-W Case | E7-2D (MCD-END, C20-BLANK, C27-MULTI), then its restore | `CTR --e2e-push E7-2D --write`; `CHK E7-2D`; `CTR --e2e-push E7-2D-RESTORE --write`; `CHK E7-2D-RESTORE` | HS+CR | Check loop | `case|2|NJ-W|CF-22`, CF-29, CF-37 | W17 |
| W19 | Runner | NY-W Case, NY-W BCBA | E7-OWNER: owner change, a deactivated owner, then the test owner back | `CTR --e2e-readback --only NYW`; `CTR --e2e-push E7-OWNER` parts 1 to 4 `--write`, with `--e2e-readback --only NYW` and `CHK E7-OWNER` as the MANUAL lines say. **Runner note (FZ-1 = a):** owner 53599323 is archived, so HubSpot may answer HTTP 400 on a part-2 owner leg. The script then prints `UNIT-ONLY` for that leg (BF-21 or CF-12 R2 NY), logs it `refused` (not a pending intent) and goes on to the next edit; no retry. Run part 3 only if a part-2 owner leg landed (the record reads `53599323`); always run part 4 (a refused BCBA leg has nothing to put back: "nothing to restore") | HS+CR | Check loop | `case|2|NY-W|CF-12`; `bcba|2|NY-W|BF-21` | W18 |
| W20 | Runner | U2-3b-T | E11-R89: Hiring In Process, then Paused, each with a mapped edit | `CTR --e2e-push E11-R89` parts 1 to 4 `--write`; `CHK E11-R89` | HS+CR | Script | `bt|2|checks|TK-09` | W19 |
| W21 | Runner, Judge for the pre-reads | NY-W, CO-W, NJ-W records, NJ-W Guardian, NJ-W BT/RBT 1 Contact, U2-3b-T | E11-ERR-A: unreadable values (C8, B9, U-39), test_record (U-29, U-29b), U-14b, U-35 / INS-T1. NAME-B and its restore are removed ("Required in HubSpot; CentralReach never receives a blank (Zeke 12/16)"); `CHK E11-ERR-A` prints NAME-B NOT RUN. Then E11-RESTORE-A. | `CHK E11-PRE-ERRA` and `CTR --e2e-status E11-PRE-ERRA`; `CTR --e2e-push E11-ERR-A` parts 2 and 3 `--write`; `CHK E11-ERR-A`. Then `CHK E11-PRE-RESTA` and `CTR --e2e-status E11-PRE-RESTA`; `CTR --e2e-push E11-RESTORE-A` parts 2 to 4 `--write`; `CHK E11-RESTORE-A`, and after part 3 `CHK E11-INST2` (INS-T2: isActive true; Zeke 12/18, U2-3b-T is never set Inactive, so U-35 / INS-T1 and X01-1 (a) read true too) | HS+CR | Script | `case|2|checks|CK-05`, CK-14, CK-21; `case|2|NJ-W|CF-09`, CF-10, CF-11 (C8 and its restore); `bcba|2|NJ-W|BF-06` (blank half NOT RUN: NAME-B), BF-11; `bcba|2|checks|BK-08`; `bt|2|NJ-W-1|TF-16`; `bt|2|checks|TK-07` (U-35, INS-T1, INS-T2 by `E11-INST2`), TK-11, TK-14 | W20 and R1 finished (the CO-W Case) |
| W22 | Runner | CO-W BCBA, CO-W BT/RBT 1, NY-W Case | E11-ERR-B: U-25, U-34, U-14c, then E11-RESTORE-B. The X04-3 update leg (NJ-W BT/RBT 2 `first_name` blank) and its restore are removed ("Required in HubSpot; CentralReach never receives a blank (Zeke 12/16)"); `CHK E11-ERR-B` prints it NOT RUN | `CTR --e2e-push E11-ERR-B --write`; `CHK E11-ERR-B`; `CTR --e2e-push E11-RESTORE-B --write`; `CHK E11-RESTORE-B` | HS+CR | Check loop | `bcba|2|CO-W|BF-02`; `bcba|2|checks|BK-05`; `bt|2|CO-W-1|TF-18`; `case|2|checks|CK-21`. NOT RUN (X04-3 update leg): the blank half of `bt|2|NJ-W-2|TF-05` and `bt|2|checks|TK-13` | W21, P1 PASS today |
| W23 | Runner, Judge for the pre-reads | CO-W BCBA, NJ-W BT/RBT 1, CO-W BT/RBT 2 Contact, NJ-W Case, NJ-W BCBA, CO-W Guardian, NY-W Case; then NY-W BCBA and NY-W BT/RBT 2 | E11-FORCED-LV18: forced unreadable values with paired good edits. Then E11-FORCED-LV18-MAL (BT-078 only: BCBA-102, the NY-W BCBA malformed `ucaba_email_address`, its paired good edit and its restore are UNIT-ONLY, B3 Zeke 12/16; part 1 prints the line and `CHK E11-FORCED-MAL` prints BCBA-102 NOT RUN). BT-088 (Zeke 12/16, T2 "test the real sync"): in part 2, after the W-CHAIN-T pre-read, the CO-W BT/RBT 2 Contact `gender_employee` goes from `male` to `female` (a real change: the BT/RBT `gender` sync and CentralReach Gender become Female; no paired edit; the pre-read rides on this leg and only its CentralReach read decides). Its unreadable-value half is NOT RUN: "gender_employee is a male/female select; no unreadable value can be stored (Zeke 12/16: test the real sync)". G0-18 (sandbox read 12/16): the NJ-W Case, NJ-W BCBA, CO-W Guardian and NY-W Case legs (CASE-045, BCBA-098, CASE-050, CASE-112) are dropped with their paired good edits, and the check prints them NOT RUN with the reason. | `CTR --e2e-push E11-FORCED-LV18 --part 1 --write`; `CHK E11-PRE-LV18` and `CTR --e2e-status E11-PRE-LV18` as the MANUAL line says; `--part 2 --write`; `CHK E11-FORCED-LV18`. Then `CHK E11-PRE-LV18MAL` and `CTR --e2e-status E11-PRE-LV18MAL`; `CTR --e2e-push E11-FORCED-LV18-MAL` parts 2 to 4 `--write`; `CHK E11-FORCED-MAL` | HS+CR | Script | `bcba|2|CO-W|BF-09` (BCBA-110), `bcba|2|NJ-W|BF-08` (BCBA-098), `bcba|2|NY-W|BF-10` (BCBA-102: NOT RUN, UNIT-ONLY B3); `bcba|2|checks|BK-08`; `bt|2|NJ-W-1|TF-07` (BT-084), `bt|2|CO-W-2|TF-08` (BT-088, real sync: Female), `bt|2|NY-W-2|TF-09` (BT-078); `bt|2|checks|TK-14`; `case|2|checks|CK-14` | W22; G0-18 filled |
| W24 | Runner | The records W23 changed; NY-W Case | E12-RESTORE: puts back the W23 values (BT-088: the CO-W BT/RBT 2 Contact `gender_employee` back to `male`, CentralReach Gender Male; "nothing to restore" if BT-088 did not land), and X01-2 | `CTR --e2e-push E12-RESTORE --write`; `CHK E12-RESTORE` | HS+CR | Check loop | `case|2|<...>|CF-15` (X01-2); restore notes on the W23 rows; `bt|2|checks|TK-14` | W23. The restores of the dropped G0-18 legs have no saved value and only print a note |
| W25 | Runner, Judge for the pre-read and TL3 | The 3 W Cases, CO-W BCBA, NJ-W BT/RBT 1, NY-W BT/RBT 1 | E12-LINKED: each linked Case through the four Cleanup stages (skipped), then back; X06-1, U-37, U-18; TL3 U1d ('BT to RBT') and its restore. X06-2 (location blank) and TL3 U1c (`bt_rbt_type` blank) are removed ("Required in HubSpot; CentralReach never receives a blank (Zeke 12/16)"); `CHK E12-LINKED` prints them NOT RUN | `CTR --e2e-push E12-LINKED --part 1 --write`; `CHK E12-PRE-LINKED` and `CTR --e2e-status E12-PRE-LINKED`; parts 2 to 4 `--write`; `CHK E12-LINKED` | HS+CR | Script | `case|2|checks|CK-02` (U-18), CK-04 (update half); `bcba|2|CO-W|BL-09`, BL-10 (X06-1); `bt|2|NY-W-1|TF-18` (U-37); `bt|2|NJ-W-1|TLB-07` to TLB-10 (TL3 U1d); `bt|2|checks|TK-15` (U-37), TK-16 (U1d; blank halves NOT RUN) | W24 |
| W26 | Runner | NJ-W BCBA, NJ-W BT/RBT 1 | E12-UNLINK (LV-10 a): `employee_id` and link cleared, one mapped edit, found by record ID and linked again | `CTR --e2e-push E12-UNLINK --write`; `CHK E12-UNLINK` | HS+CR | Check loop | `bcba|2|NJ-W|BF-03`, BF-04; `bcba|2|checks|BK-06`; `bt|2|NJ-W-1|TF-02`, TF-03 | W25 |
| W27 | Runner | NJ-W BCBA, NJ-W BT/RBT 1 | E12-NJWD (`workday_id`), then E12-WDF (off-format value) and its restore | `CTR --e2e-push E12-NJWD --write`; `CHK E12-NJWD`; `CTR --e2e-push E12-WDF --write`; `CHK E12-WDF`; `CTR --e2e-push E12-WDF-RESTORE --write`; `CHK E12-WDF-RESTORE` | HS+CR | Check loop | `bcba|2|NJ-W|BF-02`; `bcba|2|checks|BK-05`; `bt|2|NJ-W-1|TF-18` | W26, P1 PASS today |
| W28 | Runner, Judge at the "reads back blank" gates | NY-W Case, Guardian and BCBA; NJ-W Case; LV-31-C, LV-31-T; NY-W BCBA Contact | E13.1 blanks: E13-BLANK-b (U2-7a), E13-U23B (U2-3), E13-BLANK-d (LV-34 and the case_status blank), E13-BLANK-SRC (LV-31), E13-MANB7 (U2-7b). E13-BLANK-c (X02-2, Case first name blank) and the U2-3b legs (U2-3b-T `email` blank) are removed ("Required in HubSpot; CentralReach never receives a blank (Zeke 12/16)"); `CHK E13-BLANK` and `CHK E13-SRC-BLANK` print them NOT RUN | `CTR --e2e-push E13-BLANK-b --write`; `CTR --e2e-push E13-U23B` parts 1 to 3 `--write` (`CHK E13-U23B` after each); `CTR --e2e-push E13-BLANK-d --write`; `CHK E13-BLANK`; `CTR --e2e-push E13-BLANK-SRC` parts 1 to 5 `--write` (`CHK E13-SRC`, `CHK E13-SRC-BLANK` as printed); `CTR --e2e-push E13-MANB7 --write`; `CHK E13-MANB7` | HS+CR | Script | `bcba|2|NY-W|BF-10` (U2-3), BF-11 (U2-7a), BF-13 (U2-7b); `case|2|checks|CK-09` (LV-34); `bt|2|checks|TK-06`, TK-07, TK-09; `bt|2|<...>|TF-19` (LV-31 source). NOT RUN: `case|2|checks|CK-03` (X02-2), `bt|2|checks|TK-15` (U2-3b) | W27 |
| W29 | Runner | NJ-W BT/RBT 2 | E13-T6BLANK (the work address blank), then its restore | `CTR --e2e-push E13-T6BLANK --write`; `CHK E13-T6BLANK`; `CTR --e2e-push E13-T6RESTORE --write`; `CHK E13-T6RESTORE` | HS+CR | Check loop | `bt|2|NJ-W-2|TF-17` | W28 |
| W30 | Runner, Judge for the INA read | NJ-W BT/RBT 1 | E13-SIG: Disqualified (part 1 reads `inactive`, else STOP), a start date (INS-X1: isActive true, the placeholder activates with the signal on; Zeke 12/18, PENDING ZEKE on this edge). Then E13-INSX2: back to Hiring In Process with an edit (INS-X2: isActive true) | `CTR --e2e-push E13-SIG` parts 1 and 2 `--write`, with `CTR --e2e-status E13-SIG-INA` and `CHK E13-SIG` as printed; the pre-read `CHK E13-PRE-SIG` and `CTR --e2e-status E13-PRE-SIG` when the script asks for it; then `CTR --e2e-push E13-INSX2 --write`; `CHK E13-INSX2` | HS+CR | Script | `bt|2|NJ-W-1|TF-21`; `bt|2|checks|TK-07` (INS-X1, INS-X2) | W29 |
| F1 | Reader | The 12 W records | Closing read, with property history: `employee_id` written once (twice on NJ-W BT/RBT 1 after LV-10 a); only the listed write-back properties changed; External System ID still the record ID; 140495 never sent for a BT/RBT | `CTR --e2e-status E12-RESTORE`, then `CCR --e2e E12-RESTORE` (use the history and ID lines only; the step's value lines are the W24 expectations) | HS+CR | None | `bt|2|<all W>|TF-02`; `bt|2|checks|TK-03`, TK-18; `bcba|2|<...>|BF-23`; `case|2|<...>|CF-02`, CF-03 | W30 |

## 8. Check lanes H, K, S and R

H1 to H3 are in section 6.

| ID | Lane | Role | Records | HubSpot action | Command | Hosts | Wait | Rows filled | Depends on |
|---|---|---|---|---|---|---|---|---|---|
| H4 | H | Runner, Judge at the HARD GATE parts | PH-NY-B | E4-PH legs (INA-B2 to INA-B5, EMAIL-CASE, INA-X1, INA-X1b), each with its read. Leg 4 (INA-B3c, a malformed `ucaba_email_address`) is UNIT-ONLY (B3, Zeke 12/16): part 5 only prints "INA-B3c UNIT-ONLY (Zeke 12/16 B3: sandbox EMAIL validation rule)" and writes nothing; the part numbers are unchanged. | `CTR --e2e-push E4-PH --part 1 --write` to `--part 11 --write`; `CHK E4-PH-1` to `CHK E4-PH-10` as printed (`CHK E4-PH-4` prints INA-B3c NOT RUN with the reason and reads nothing) | HS+CR | Script | `bcba|2|checks|BK-03`, BK-20 (`E4-PH-5`: PH-NY-B `Yes`) | H3; H1 HARD GATE PASS |
| H5 | H | Runner | G-5 and its Guardian | E6-G5: a Guardian first-name edit on an unlinked Case with Entered blank | `CTR --e2e-push E6-G5 --write`; `CHK E6-NEG` | HS+CR | Check loop | `case|1|checks|CK-24` | H4 |
| H6 | H | Runner, Judge for the pre-read | PH-NY-B, PH-CO-B | E11-TERM: Terminated with an edit (U-28) and restore, X01-1 / X07b-2, INS-B2, then PH-CO-B INS-X1 and INS-X2 (PH-CO-B: the placeholder made at H0b with the UCA blank). Zeke 12/18: INS-B2 and INS-X2 expect isActive false (no re-activation; re-hire pending Sara) | `CHK E11-PRE-TERM` and `CTR --e2e-status E11-PRE-TERM`; `CTR --e2e-push E11-TERM` parts 2 to 8 `--write`; `CHK E11-TERM`, `CHK E11-INSB2` (after part 5), `CHK E11-PH` and `CHK E11-INSX2` (after part 8) as printed | HS+CR | Script | `bcba|2|checks|BK-04` (U-28, INS-B2, INS-X1, INS-X2) | H5 |
| R-HIRE | H | Runner; Judge reads the verdicts | CR-400-B (hs 69136877098, CentralReach 5429404) | Re-hire (Zeke 12/16: "A Disqualified record can be re-hired, send this"). Part 1: BCBA Disqualified; flow 1925691739 sets `inactive` = Inactive, expected CentralReach isActive false. Part 2: Send to Onboarding; flow 1925711012 moves it to Hiring In Process 1275697158, flow 1925730618 clears `inactive`, expected isActive false (stays Inactive: no re-activation, re-hire pending Sara, Zeke 12/18), success, the same `employee_id` (no second POST). CR-400-B is the CR-400 candidate 1 that CentralReach created by accident at H2; no later step uses it. The 12/16 conflict and B6 (12/17) are replaced by Zeke 12/18: part 2 and its check expect false. Part 2 must run on CR-400-B's create day (US/Eastern, the same-day rule for Send to Onboarding). | `CTR --e2e-push E3-RHIRE --part 1 --write`; `CHK E3-RHIRE-1`; `CTR --e2e-push E3-RHIRE --part 2 --write`; `CHK E3-RHIRE-2` | HS+CR | Script (5 to 20 min after each part) | `bcba|2|checks|BK-17` | H2 (CR-400-B linked; E3-CR400 read recorded) |
| H7 | H | Runner; Judge reads the verdicts | RG-NEG-C (new) and its Guardian | CK-22 negative (Zeke 12/17, "Yes, add both"). Create both record-gate negatives first, the same day as their triggers: RG-NEG-C, a brand-new Case with NY-W values and its Guardian made first, and RG-NEG-T (H8), both with `sandbox_test_field` left out (the create guard's one allowance, `RECORD_GATE_NEGATIVE`), every required field filled, no Workday ID, no trigger at create. Then part 1: Entered = Yes on RG-NEG-C. Expected: CentralReach lookup by HubSpot ID none; HubSpot `last_sync_status`, `last_sync_at`, `last_sync_error` and `client_id_number` blank; App Insights (Zeke, the KQL printed in the part 1 MANUAL line): a `record_gate` skip or no run at all (record which), never a run with outcome success or error. The positive half of CK-22 is every Round 1 record. | `CTR --e2e-handmade --only RG-NEG-C,RG-NEG-T` (dry run), then the same with `--write`; `CTR --e2e-push E6-RGNEG --part 1 --write`; `CHK E6-RGNEG-C` | HS+CR | Script (5-minute pause after the trigger) | `case|2|checks|CK-22` | R-HIRE |
| H8 | H | Runner; Judge reads the verdicts | RG-NEG-T (new, created at H7) | TK-02 negative (Zeke 12/17). Part 2: Send to Onboarding with `send_to_credentialing` Yes on RG-NEG-T, on its create day (US/Eastern; the script refuses another day). Expected: CentralReach lookup by HubSpot ID none; HubSpot `last_sync_status`, `last_sync_at`, `last_sync_error` and `employee_id` blank; App Insights (the KQL in the part 2 MANUAL line): a `record_gate` skip or no run. The positive half of TK-02 is every Round 1 record. | `CTR --e2e-push E6-RGNEG --part 2 --write`; `CHK E6-RGNEG-T` | HS+CR | Script (5-minute pause after the trigger) | `bt|2|checks|TK-02` | H7 |
| K1 | K | Runner; Judge reads the verdicts | WALK-C | Stage walk segment A: Intake Complete to Ongoing (API and workflow moves). The script judges the labels after each move. | `WALK --walk case --case <WALK-C HubSpot ID> --live` | HS+CR | Script (5 to 20 min per move) | `case|2|checks|CK-07`, CK-13; the WALK-C notes of `case|2|<state>|CL-07` to CL-13, SS-01, SS-02 | H0 (WALK-C created) |
| K2 | K | Runner; Judge | WALK-C | Segment B: after Ongoing (B1 to B6; B7 to B10, each with a move back to Ongoing) | `WALK --walk after-ongoing --case <WALK-C HubSpot ID> --live` | HS+CR | Script | `case|2|checks|CK-07`, CK-13; WALK-C notes of CL-14, CL-17 to CL-21, SS-04, SS-05, SS-07 | K1 |
| S1 | S | Runner; Judge at the chain reads | The SDI Cases and employees, INS-C2-T | E7-SDI: set-up associations; INS-C2-T Inactive pre-read; the Case moves SDI-C1 to SDI-C5 (SDI-2C in two steps); chain reads at about 10 and 20 minutes; SDI-C6 back to Ongoing with edits. Zeke 12/18: the BCBAs go isActive false; INS-C2-T and every SDI BT/RBT stay isActive true | `CTR --e2e-push E7-SDI --part 1 --write`; then `CTR --e2e-status E7-SDI-INSPRE` and `CHK E7-SDI-1`; `--part 2 --write` to `--part 5 --write`, with `CHK E7-SDI-INS`, `CHK E7-SDI-5a`, `CHK E7-SDI-2` (at about 10 and 20 minutes) and `CHK E7-SDI-6` as printed | HS+CR | Script plus the timed chain reads | `case|2|checks|CK-11`; `bcba|2|checks|BK-04`; `bt|2|checks|TK-07` (INS-C2), TK-08 | H0 |
| R1 | R | Runner; Judge | CO-W Case | Restaffing walk R1 to R4 and back to First Three Days | `WALK --walk restaffing --case <CO-W Case HubSpot ID> --live` | HS+CR | Script | `case|2|CO-W|SS-04` (WALK-R2 / R4), CL-15, CL-16; `case|2|checks|CK-07`, CK-13 | W16 (CO-W Case on First Three Days, read settled). W21 waits for R1 to end. |

## 9. Zeke steps

These are the only gates. Each is something only Zeke can do by hand.

| ID | When | What Zeke does | Rows |
|---|---|---|---|
| Z0 | Before W1 | Reads the Function App settings: the record gate and the update gate set; `SYNC_CREATE_GATE_PROPERTY` absent. | BK-16, TK-21 |
| Z1 | After W3 | CentralReach screen look: the NY-W client's Forms list; the NY-W and CO-W BT/RBT 1 form. | CF-01 (R1), TF-20 (R1) |
| Z2a | Inside W7, after part 2 | Hand edit of the BCBA insurance labels: NY-W remove `MCD FFS-NY` and `Carelon-NY`; CO-W remove `Carelon-CO`. | BL-13, BL-15 |
| Z2 | After W7 | CentralReach screen look: the NY-W client has no other form. | CF-01 (R2) |
| Z3 | Inside W14, before part b | FZ-5 yes for the Supervising 247 limit raise (`--fz5-zeke-yes`). If HubSpot refuses the limit write, CK-20 stays NOT PROVEN (unit only, as the matrix says). | CK-20; BL-09 and BL-10 (NJ, LV-05) |
| Z4 | After W15 | E7.6 CentralReach screen look: the NY-W BCBA form, and the NY-W BT/RBT 1 form after LV-27. | BF-22, TF-20 (R2) |

Zeke also reads Application Insights from the step KQL files whenever he wants. No step waits on that.

## 10. Next-morning tail (dropped)

Zeke dropped the next-morning tail on 2026-12-16. N1, N2, N3, Z5 and W31 (E8-SETUP) are not run. Two legs are recorded NOT RUN in the ledger with the note "Next-morning tail dropped by Zeke 2026-12-16":

- `bt|2|NJ-W-1|TF-05`: the LV-42 daily-sweep leg. Since the 12/16 required-field ruling LV-42 is also removed from the plan module (section 11), and so is the W22 X04-3 leg: the TF-05 blank half is NOT RUN; the U1 value is still read at W7.
- `case|2|checks|CK-19`: the 05:00 leg. The 1 PM leg was already NOT PROVEN.

## 11. Matrix rows left out, and why

**Live rows with no live step**

| Row | Why |
|---|---|
| BK-14 | Its step is the E1.1 workflow preflight. Zeke: do not recheck the workflows. The row is recorded NOT RUN with that note. |

**Unit-only rows (NOT PROVEN by rule; no step)**

CK-10, CK-17, CK-26, CK-27, BK-15, BK-18, BK-19 and TK-20. CK-22 and TK-02 left this list on 12/17: each now has a Round 2 negative leg (H7, H8; Zeke "Yes, add both"). CK-26, BK-15 and TK-20 are UNIT-ONLY for the sandbox (Zeke 12/17) and carry the cutover check below. BK-18 (the `BCBA_INACTIVE_SIGNAL_DEACTIVATE` option, Zeke 12/18) is UNIT-ONLY too: the sandbox keeps the setting on. BK-19 (a BCBA marked `No- Made Inactive`, Zeke 12/18) is UNIT-ONLY: the BCBA property has no such option.

**Cutover and after-run items (Zeke, 2026-12-17; 12/18 rows replace the B6 code change)**

| Item | Rows | What | When |
|---|---|---|---|
| Inactive signal, 12/18 code (replaces the B6 code change) | TK-07 (U-35 / INS-T1, X01-1 (a), INS-T2, INS-X1, INS-X2, INS-C2), TK-08, TF-21, CK-11 (BT/RBT half); BK-04, BK-17, BK-18 | Deploy the 12/18 change (`src/lib/placeholderActivation.mjs` `inactiveSignalCovers`, `src/lib/config.mjs` `BCBA_INACTIVE_SIGNAL_DEACTIVATE`): BT/RBT never set Inactive for the signal; BCBA unchanged by default (no re-activation; re-hire pending Sara). Before Round 2 reads the BT/RBT legs above on brand-new records; the deployed 12/17 code still sends isActive false to a BT/RBT, so those reads FAIL until it is deployed. The BCBA reads (INS-B2, INS-X2, R-HIRE part 2: false) need no deploy. PENDING ZEKE: a BT/RBT placeholder whose signal is on when its start date is filled (assumed activate; one constant, `BT_RBT_SIGNAL_HOLDS_PLACEHOLDER_ACTIVATION`). | Deploy before Round 2 (Zeke's go-ahead) |
| entered_in_centralreach, 12/18 code | TK-10, TK-22, TK-23; BK-19, BK-20 | Deploy the 12/18 change (`src/lib/enteredInCentralReach.mjs`, the `made_inactive` gate in `src/lib/syncEligibility.mjs`, the write-back in `src/workflows/employeeSyncWorkflow.mjs`). Until it is deployed, the BR12 E7c3 leg still lands (FAIL) and the TK-22 / TK-23 / BK-20 reads show no value (FAIL). BCBA: if United Care adds `Yes - Generic` / `No- Made Inactive` to the BCBA property, add `Yes - Generic` to `ENTERED_IN_CENTRALREACH_WRITABLE` (`src/constants/hubspot.mjs`) and run the BK-19 cutover check. | Deploy before the run reads these rows (Zeke's go-ahead) |
| BCBA option: Sara to confirm | BK-18 (BK-04) | Sara to confirm; set off to never deactivate BCBAs: app setting `BCBA_INACTIVE_SIGNAL_DEACTIVATE` = `false` (not set or `true` = the signal sets a BCBA Inactive, the default; any other value stops the queue workers at configuration validation). UNIT-ONLY in the sandbox (the setting stays on). Cutover check: read the setting back. | Cutover |
| Production create refusal | CK-26, BK-15, TK-20 | Cutover check: after go-live, a read-only production App Insights query shows an unlinked create attempt logs a refusal and makes no CentralReach POST. | After go-live |

**Run-sheet pushes dropped: they prove no matrix row**

| Push | Its legs | Why it is out |
|---|---|---|
| E4-DUPWD | DUPWD | BK-06: duplicate legs are unit-only; the one live leg is LV-10 a (W26). |
| E4-MANB7P | MAN-B7 leg 5 | No matrix row |
| E6-G4 | G-4 | No matrix row |
| E7-RELABEL | X01-2, BR17 | HELD in the plan module; X01-2 runs in W24 |
| E8-FZ2 | LV-03 | No matrix row |
| E10-NJ20 | NJ-20, MR-02 | No matrix row |
| E11-FORCED-LV19, E11-FORCED-LV25 | LV-19, LV-25 | No matrix row |
| E13-BLANK-a | U2-1, U2-2 | No matrix row |
| E13-BLANK-e | LV-39 | No matrix row |
| E8-SETUP, E9-SWEEP, E9-0500 | U-15, the 05:00 counter leg | Next-morning tail dropped by Zeke on 2026-12-16 (section 10). LV-42 and E9-RESTORE (its restore) are removed: see below |

**Legs removed: required fields (Zeke, 2026-12-16)**

Zeke: "For each entity, the required fields do not need to be tested as blank because those required fields have to be filled in in HubSpot first before a record is created in HubSpot." Each leg below is removed from the plan module with its restore and MANUAL line, the rest of its push stays, and its check prints it NOT RUN with the note "Required in HubSpot; CentralReach never receives a blank (Zeke 12/16)" (`REQUIRED_BLANK_DROPPED` in `e2e-plan.mjs`). The required-field check itself is unit-only for these halves.

Required fields (sandbox GET of the definitions 12/16): BCBA `first_name`, `last_name`, `email`, `home_state` (Home State), `location` (Work State(s)), `phone_number`, `referral_source`; BT/RBT `first_name`, `last_name`, `email`, `phone_number_entry_form` (Phone #), `bt_rbt_type`, `referral_source`, `location`; Case `dealname`, `pipeline`, `dealstage`, `phi_first_name__cloned_`, `phi_last_name` and an associated Contact.

| Leg | Was in | What it did | Matrix cells (blank half NOT RUN) | Printed by |
|---|---|---|---|---|
| X02-1 | H0, H1 (E3-ENTER-HM) | Hand-made Case created with `phi_last_name` blank | CK-03 (create half), CF-04 | `CHK E3-HM` |
| X04-3a | H0, H1 | Hand-made BT/RBT created with `email` blank | TK-13, TF-09 | `CHK E3-HM` |
| X04-3b | H0, H1 | Hand-made BT/RBT with `last_name` blank | TK-13, TF-06 | `CHK E3-HM` |
| NJ-5 | H0, H1 | Hand-made BCBA with `email` and `ucaba_email_address` blank | BK-07 (no usable primary email) | `CHK E3-HM` |
| Q8-4b | H0, H1 | Hand-made BCBA with `email` blank and a malformed `ucaba_email_address` | BK-07 | `CHK E3-HM` |
| X03-1a, X03-1b | H0, H1 | Hand-made BCBAs with `first_name` / `last_name` blank | BK-07, BF-06 | `CHK E3-HM` |
| LV-42 | E8-SETUP, E9-RESTORE (already off: section 10) | NJ-W BT/RBT 1 `first_name` blank for the sweep | TF-05 | `CHK E9-SWEEP` |
| NAME-B | W21 (E11-ERR-A part 4) | NJ-W BCBA `first_name` blank, then restored | BF-06 | `CHK E11-ERR-A` |
| X04-3 (update leg) | W22 (E11-ERR-B, E11-RESTORE-B) | NJ-W BT/RBT 2 `first_name` blank, then restored | TF-05, TK-13 | `CHK E11-ERR-B` |
| X06-2 | W25 (E12-LINKED) | NJ-W BT/RBT 2 `location` blank, then restored | TK-16 (blank Work State) | `CHK E12-LINKED` |
| TL3 (U1c) | W25 (E12-LINKED) | NJ-W BT/RBT 1 `bt_rbt_type` blank | TK-16 (blank type) | `CHK E12-LINKED` |
| X02-2 | W28 (E13-BLANK-c, whole push) | NJ-W Case first name blank, then restored | CK-03 (update half), CF-04 | `CHK E13-BLANK` |
| U2-3b | W28 (E13-BLANK-SRC parts 3 to 5) | U2-3b-T `email` blank, then restored | TK-15, TF-09 | `CHK E13-SRC-BLANK` |

The create bodies now fill every other form-required field too (Zeke 12/16, "Yes, fill them"; section 12), and every hand-made Case has a Guardian.

**Legs made UNIT-ONLY: B3, the sandbox EMAIL validation rule (Zeke, 2026-12-16)**

The sandbox BCBA `ucaba_email_address` has an EMAIL validation rule, so HubSpot refuses a malformed value at write. Zeke (B3): these legs are UNIT-ONLY, not FAIL and not refused, and the run carries on; the rule stays. Each push prints the line where the leg was, and its check prints the row NOT RUN with the note "UNIT-ONLY (Zeke 12/16 B3: sandbox EMAIL validation rule)" (`B3_UNIT_ONLY` in `e2e-plan.mjs`).

| Leg | Was in | What it did | Matrix cells | Printed by |
|---|---|---|---|---|
| INA-B1m | H0, H1 (E3-ENTER-HM) | PH-CO-B created with a malformed `ucaba_email_address` (create from `email`, skip note) | BK-03 | `CHK E3-PH` |
| INA-B3c | H4 (E4-PH part 5, leg 4) | PH-NY-B `ucaba_email_address` set malformed (noop and skip note, never activates) | BK-03 | `CHK E4-PH-4` |
| BCBA-102 | W23 (E11-FORCED-LV18-MAL) | NY-W BCBA `ucaba_email_address` set malformed, its paired good edit and its restore | BF-10 (NY Round 2), BK-08 | `CHK E11-FORCED-MAL` |

PH-CO-B is kept: it also carries INS-X1 (1), INS-X1 (2) and INS-X2 (H6). It is created at H0b with the UCA blank (an Inactive placeholder, like PH-NY-B), so those legs prove the same thing. BT-078 (the NY-W BT/RBT 2 malformed `email`) still runs: the BT/RBT `email` has no such rule (Q8-4b-T and EM-BAD-B were created with a malformed `email` at H0).

**Legs removed: not a real path (Zeke, 2026-12-16)**

Zeke: a BCBA or BT/RBT is never created in HubSpot in an inactive stage. INS-C1 (an employee created with the Inactive signal already on) is not a real process path, so it leaves the live run with the note "not a real path (Zeke 12/16)" (`NOT_REAL_PATH` in `e2e-plan.mjs`). E3-ENTER-HM parts 4 and 5 keep their numbers but only print the NOT RUN line. SIG-C-B (hs 69154462786) was archived in the sandbox on 12/16 with `--e2e-archive` (it is `withdrawn`: never written or re-created); its CentralReach employee 5429389 is left as is. The create-with-signal behaviour stays unit-tested (`src/tests/smoke/inactiveSignal.test.mjs:341`). No test sets `inactive` by hand (Zeke 12/16).

| Leg | Was in | What it did | Matrix cells | Printed by |
|---|---|---|---|---|
| INS-C1 (set-up) | H1 (E3-ENTER-HM part 4) | SIG-C-B moved to BCBA Disqualified before its first run, then `inactive` read | BK-04 (INS-C1) | `CTR --e2e-status E3-SIGCB-PRE` |
| INS-C1 | H1 (E3-ENTER-HM part 5) | SIG-C-B Entered with the Inactive signal on (POST, then PUT isActive false) | BK-04 (INS-C1) | `CHK E3-SIGCB` |

**Run-sheet steps dropped**

- The NY-W smoke and its stop.
- E0.0 census, E0.1 deploy, E5.1 poller-on: done before the run.
- E1.1 workflow preflight: Zeke's rule.
- E4.2 E4-BASE: UW-3 is not a matrix row.
- E14.1 to E14.4 (E14-HISTORYLOG, LV-36, LV-38): not matrix rows. The history the matrix needs is read in F1.

**Kept pushes that also carry non-matrix legs**

A push runs whole, so these legs still run. Their reads are not judged in the ledger:

- U-06, U-10, U-07, U-08, U-13, U-09, U-11, U-12, X02-4, CO-31, OBJ-021, BCBA-003, NJ-8 and CO-29 (E4-U1W, E7-RULES).
- LV-06, LV-40 and X07b-1b (E7-RULES-d).
- CO-10 (E7-STAGE).
- CO-12 and CASE-164 (E12-LINKED).
- X02-6, LV-13 and LV-39 (E13-BLANK-d).

## 12. Script limits and risks

**Changes made for this plan** (scripts tests: `node --test scripts/sandbox/*.test.mjs`, 196 of 196 pass on 12/19)

- **12/19 (Zeke 12/18: entered_in_centralreach).**
  - `e2e-plan.mjs`: `ENTERED_GENERIC`, `ENTERED_ACTIVE`, `ENTERED_MADE_INACTIVE` (equal to `src/constants/hubspot.mjs` `ENTERED_IN_CENTRALREACH`, a test says so). E7-RULES-c: the BR12 `No- Made Inactive` leg is `crUnchanged` with `expectsMissing` "skipped made_inactive" and is its own part (stop rule 8: a MANUAL line before it, so E7-RULES-c has three parts); the clear leg also sends home_apt E7c4. `H.fields` takes a `{ set, only }` scope; `H.entered` reads `entered_in_centralreach`: `E3-W` / `E3-NYW` (NY-W BT/RBT 1 `Yes - Generic`, TK-22; NY-W BT/RBT 2 `Yes`, TK-23), `E4-ACT` (`Yes`, TK-23), `E4-PH-5` (PH-NY-B `Yes`, BK-20). Matrix: TK-10 rewritten; TK-22, TK-23, BK-19 (UNIT-ONLY), BK-20 new.
  - The skipped run writes nothing to HubSpot: its verdict is the App Insights `Sync run summary.` (outcome skipped, reasonCode `made_inactive`, no crCalls). Risk: a HubSpot workflow that triggers on `entered_in_centralreach` sends one more webhook after the integration's write; that run finds nothing changed (noop, no CentralReach call, no HubSpot write).
- **12/18 (Zeke: Inactive signal BCBA only; B6 replaced).**
  - `B6_PENDING_CHECKS` and `B6_PENDING_REASON` removed from `e2e-plan.mjs`; `activeDowngrade` takes the record's object and no longer downgrades a BT/RBT for HubSpot `inactive` = Inactive (`check-cr-record.mjs` passes it). BCBA reads `E11-INSB2`, `E11-INSX2`, `E3-RHIRE-2` want false; BT/RBT reads `E11-ERR-A` / `E11-RESTORE-A` (U2-3b-T), `E11-INST2`, `E13-SIG`, `E13-INSX2`, `E7-SDI-INS`, and the SDI BT/RBTs in `E7-SDI-2` / `E7-SDI-6` want true. `ACTIVE_TIMELINE` NJ-W BT/RBT 1 true from `E13-SIG` (INS-X1). Matrix: TF-21, TK-07, TK-08, BK-04, BK-17, CK-11 changed; BK-18 new (UNIT-ONLY, cutover).
- **12/17 (Zeke B6, "Yes, add both", UNIT-ONLY cutover; R1 sweep).** B6 below is replaced by 12/18.
  - **B6.** `B6_PENDING_CHECKS` and `B6_PENDING_REASON` in `e2e-plan.mjs`: the four re-hire reads expect isActive true and print NOT PROVEN (never FAIL) on false through `activeDowngrade`; a set-up change keeps its own reason. New checks `E11-INSB2`, `E11-INSX2`, `E11-INST2`, `E13-INSX2`; new push `E13-INSX2` (the old E13-SIG part 3; E13-SIG now has two parts); `ACTIVE_TIMELINE` NJ-W BT/RBT 1 true from `E13-INSX2`; the U-28 and E13.3 pre-reads also cover the new checks. The other INS reads (INS-X1, U-28, X01-1) are unchanged.
  - **Record-gate negatives.** HANDMADE `RG-NEG-C` (Case, Guardian first) and `RG-NEG-T` (BT/RBT), `noRecordGate`; `RECORD_GATE_NEGATIVE` is the create guard's one allowance (`createRecordGateProblems` / `writeViolations` `recordGateNegative`, passed by `--e2e-handmade` for exactly these keys; the push pre-flight reads their `sandbox_test_field` as blank). Push `E6-RGNEG` (part 1 Case Entered = Yes, part 2 BT/RBT trigger pair); checks `E6-RGNEG-C`, `E6-RGNEG-T`; the App Insights KQL (`RECORD_GATE_SKIP_KQL`) is in each MANUAL line.
  - **BF-17.** `--e2e-status` prints BCBA `phone_number` and `employee_phone` as stored (raw text), no longer as 10 digits. No check asserted HubSpot `employee_phone` = 10 digits.

- **Field-format fixes (2026-12-16 evening, format only; checker and review reports in `D/sandbox-rounds/field-format-check-2026-12-16/`).**
  - **Required properties.** The pre-flight reads each object's schema once (`requiredProperties`: BCBA and BT/RBT `first_name`, `last_name`; Case and Contact none) and STOPs a set or hand-made step, Guardian included, when a create body lacks one. No record is an exception (the required-field ruling below).
  - **Required fields (Zeke 12/16; replaces the B1 / T1 / B2 create-then-clear plan).** "For each entity, the required fields do not need to be tested as blank because those required fields have to be filled in in HubSpot first before a record is created in HubSpot." The 14 legs in section 11 are removed (`REQUIRED_BLANK_DROPPED`), and each check prints its legs NOT RUN with "Required in HubSpot; CentralReach never receives a blank (Zeke 12/16)". Removed with them: the `clearByUpdate` records and helpers, the trigger re-read (`requiresBlank`) and the refusal result text; E9-RESTORE and E13-BLANK-c (they held only removed legs); the `E11-NAMEB` check. The other legs of each push are unchanged. H0 and the `--only` hint no longer name the removed records. A test fails if any push writes a blank to a required field.
  - **Fewer calls, no separate dry run.** The definition, required-property and unique-value checks run inside the `--write` command before its first write. They now read the definitions once per object type (all properties in one GET), the schema once per object type, and search names and unique values with one IN search per object type and property. Pre-flight HubSpot calls: `--e2e-sets --only NYW,COW,NJW,NJB --decoys` 196 before, 20 after; H0 186 before, 16 after.
  - **Push legs.** At the start of each `--e2e-push` part, every value the part writes (literal, `$tag`, `$stage`, `$open`, `$g018`, `$caseStatus`, `$dayAhead`, `$firstOptionNot`, `$payorU1`; `$before` / `$readFrom` and clears for exists and writable only) is checked against its definition (exists, writable, option, number / date / datetime / bool shape, custom phone format) and each stage against the object's only pipeline. A refusal STOPs the part before its first write. The deactivated owner (no option list) is not blocked: it is the test.
  - **Stage edits carry the pipeline.** Every BCBA and BT/RBT `hs_pipeline_stage` edit is sent with the object's only pipeline (`hs_pipeline` BCBA `855656544`, BT/RBT `822050166`, confirmed by GET 12/16). No BT/RBT and 2 of 19 BCBAs hold a pipeline. A Case always sits in the one deal pipeline (`default`), so Case stage edits are unchanged.
  - **E7-OWNER (FZ-1 = a).** An HTTP 400 on a part-2 deactivated-owner leg is logged `refused` and printed `UNIT-ONLY` (no pending intent, no saved value); the part goes on. Part 4's BCBA test-owner-back leg has `optionalBefore`. Runner note on W19.
  - **PH-NY-B emails.** UCA legs 5 and 6 carry the run tag (`..._Azure_Test_13_1216@Optidge.com`, same spaces and case).

- **T2 gender (Zeke 12/16: "verify what the correct value needs to come in as on each entity for gender ... send the proper value each time").** Sandbox GET 12/16 (definitions and history, no writes):

  | Entity | Property the script writes | Object | Options (exact) | Values the run writes |
  |---|---|---|---|---|
  | Case | `phi_gender` (writable; the integration reads it) | Case | `male`, `female` | Create NY-W `male`, CO-W `female`, NJ-W `male`, NJ-B blank (on purpose). U1 (W7) NY-W `female`, CO-W `male`, NJ-W `female` (the first other option, resolved at push time). |
  | Guardian | none (no gender property is read for the client) | Contact | — | — |
  | BCBA | `gender_new` (writable; the integration reads it) | BCBA | `Male`, `Female` | Create NY-W `Male`, CO-W `Female`, NJ-W `Male`, NJ-B `Male`; hand-made BCBAs their set's value. U1 NY-W `Female`, CO-W `Male`, NJ-W `Female`. BCBA `gender` ("Gender - ARCHIVED") and Contact `gender_new` are calculated syncs: never written. |
  | BCBA Contact | none (Contact `gender_new` is a calculated sync) | Contact | — | — |
  | BT/RBT | none: BT/RBT `gender` is a calculated sync (history `sourcePropertyName=gender_employee`) | BT/RBT | `male`, `female` | — |
  | BT/RBT Contact | `gender_employee` (the sync source; Contact `gender` "Gender Meta" feeds nothing and is no longer written) | Contact | `male`, `female` | Round 1 (W1b, `--e2e-contact-dob`): NY-W BT/RBT 1 `male`, BT/RBT 2 `female`; CO-W `female`, `male`; NJ-W `male`, `female`; NJ-B BT/RBT 1 `male`. MC-T leg 1 (W10, E4-MCT1, BT/RBT 1): NY-W `female`, CO-W `male`, NJ-W `female`. BT-088 (W23): CO-W BT/RBT 2 `female`; restore (W24) `male`. |

  - Script changes: `--e2e-contact-dob` now writes the Round 1 `gender_employee` on each pushed set BT/RBT's workflow-made Contact (and the date only when `E2E_BTRBT_DOB_VIA_CONTACT`), then reads back the BT/RBT `gender`; E4-MCT1 no longer writes Contact `gender`; BT-088 and its E12-RESTORE leg write `gender_employee`; `GATE.g018.contactGender` = false with Zeke's reason; the T3 check compares CentralReach Gender with the Contact `gender_employee`, from Round 1 on; `--e2e-status` prints each BT/RBT `gender`.
- **Form-required fields filled (Zeke 12/16: "Yes, fill them").** Every production form-required field the create bodies left blank is filled with a value that passes its definition (sandbox GET 12/16):

  | Entity | Field | Value |
  |---|---|---|
  | BCBA (sets, BCBA 2, hand-made BCBAs by their set) | `home_state` | The set's state: NY-W `New York`, CO-W `Colorado`, NJ-W / NJ-B `New Jersey` |
  | BCBA, BT/RBT | `referral_source` | `LinkedIn` (a real option; not `Other`, so no `referral_source__other` text; not the Apploi source) |
  | BCBA 2 | `email` | `zeke+bcba2_azure_test_<N>_1216@optidge.com` (N 13, 11, 6, 3) |
  | BCBA 2 | `location` (Work State(s)) | The set BCBA's value: `New York`, `Colorado;New York`, `New Jersey`, `New Jersey` |
  | BCBA 2 | `phone_number` | `+1<area>555<N>09`: `+12125551309`, `+13035551109`, `+19735550609`, `+19735550309` |
  | BT/RBT (sets; hand-made BT/RBTs copy BT/RBT 1) | `phone_number_entry_form` (text) | BT/RBT 1 `<area>-555-<NN>07`, BT/RBT 2 `<area>-555-<NN>08` (NY-W `212-555-1307` / `1308`, CO-W `303-555-1107` / `1108`, NJ-W `973-555-0607` / `0608`, NJ-B `973-555-0307` / `0308`) |
  | Hand-made Cases CO-30, X01-4, X01-4b, X01-4c, X01-4d, LV-31-C | Associated Contact | A Guardian made first and associated (Parent/Guardian), as for G-5, WALK-C and the SDI Cases: `Don Azure Test R11 HM <key>` / `Swanson`, no referral answer |

  Why no leg changes: the integration reads none of these for CentralReach (`home_state` was replaced by the Contact mirror `state_home`; employee `referral_source` and `phone_number_entry_form` have no `src/` mapping; the Case reads only the names of associated BCBAs; the client validator does not need a Guardian). The form phone line suffixes 07 to 09 are not used by any Contact value, so if the BT/RBT Contact workflow copies Phone # to the Contact, MC-T leg 1 is still a real phone change, and the Round 1 T4 row stays SKIP. The hand-made Guardians carry no referral answer or "Other" text, so workflow 1954352225 copies nothing to those Cases. CO-30 still proves the blank date of birth, X01-4 to X01-4d the Cleanup skip, LV-31-C the association end. Assumption, not read (sandbox workflows are not rechecked): no workflow acts on these values beyond copying them to the Contact.
- **C1 (Zeke 12/16: "We need to test this for real sync then").** Built: Contact workflow 1954352225 copies the Guardian `other___hear_about_us_` to `referral_other` on every associated Case (ON; `D/referral-other-sandbox-sync-2026-12-16.md`). It is a workflow copy, not a HubSpot property sync. The script still writes only the Guardian `other___hear_about_us_`, never the Case property (CK-25).
- **C3 (closed by Zeke 12/16: "The workflows are set up to catch any updated field down the object").** Case workflow 1931927833 is not changed; W15 (UNF-C, `case|2|NY-W|CF-43`) runs as planned.
- **No smoke.**
  - `setRunOrderProblem` now only asks that the sets be named with `--only`. The E3-NYW PASS gate is gone for the sets and for hand-made records with Yes at create.
  - The `E3-ENTER-W` part 1 MANUAL line no longer stops for Zeke.
- **B3.**
  - Each set BCBA create body carries `phone_number` (Zeke, 2026-12-16; `employee_phone` is a read-only mirror and is never written): NY-W `+12125551304`, CO-W `+13035551104 ext 7`, NJ-W `+19735550604`, NJ-B `+19735550304`. These are the same 10 digits (and CO-W extension) MAN-B7 leg 1 later writes on the Contact in its own forms (`+1 212.555.1304`, `303-555-1104 ext 7`, `(973) 555-0604`, `(973) 555-0304`; unchanged). Hand-made BCBAs inherit their set's value.
  - **Format fix (2026-12-16, after W1 stopped at ~19:26 UTC).** BCBA `phone_number` is a HubSpot `phonenumber` field. The first W1 BCBA create got HTTP 400 `INVALID_PHONE_NUMBER`: the number must match `+18884827768` or `+18884827768 ext 123` (a plus, the country code and the digits with no spaces or marks, then an optional ` ext N`). The Contact `phone` (MAN-B7) is not affected. `createValues` now sends `hubspotPhoneNumber(...)` of the B7 value, and the write door (`writeViolations`, so both the P2 pre-flight and every live create) refuses a BCBA `phone_number` that does not match `HUBSPOT_PHONE_FORMAT`. B7 / BF-17 still compare the 10 digits.
  - **W1 stop 2 (2026-12-16, ~19:50 UTC).** The NY-W BCBA create got HTTP 400 "Cannot set PropertyValueCoordinates ... propertyName=bcba_name". Cause (sandbox GET of the definition): `bcba_name` has `hasUniqueValue` true (not calculated, not read-only), and the 11-25 NY-W BCBA 67394027576 already holds the same name. `bt_name` is unique too (and BCBA `full_name`, which nothing writes). All 16 set BCBA / BT/RBT names were held by 11-25 records; the fresh-record check had found them and ignored them under the run cutoff, and the definition read did not look at `hasUniqueValue`. Fix: the names end in ` 1216` (`NAME_TAG` = `RUN_TAG`, sets and hand-made). The integration no longer reads `bcba_name` or `bt_name` (CentralReach gets `first_name` + `last_name`), so no check or CentralReach comparison changes. Orphan Guardian 270731649111 held the NY-W Guardian email; Zeke removed it on 2026-12-16 (not read back, by his rule).
  - **No third surprise: definition pre-flight (dry run and live, sets and hand-made).** Before the first create of any set (the Guardian included), every property of every create body, decoy PATCH and hand-made Guardian body is read against its definition. The run STOPs, nothing written, on a property that is missing, calculated or read-only, a value that is not an allowed option / not a number / not a YYYY-MM-DD date / not true or false, a custom `phonenumber` value outside `+<digits>[ ext N]`, a unique value already held by any record (any age), or the same unique value planned twice. A fresh-record STOP no longer skips this pre-flight. It flagged two more, now fixed: Case `total_hours_btrbt_12` (NY-W, CO-W create bodies; calculated: `hours_bt_work_schedule_1 + bt_rbt_2_work_schedule`) is no longer sent, and the Case decoy `total_hours_bt_12_work_schedule` (calculated) is no longer PATCHed. Both totals are still on every set Case, calculated from the hours in the create body, so CK-06 still compares them. Not seen by a definition read: workflow actions that fail after the create, and validation HubSpot applies beyond the definition.
  - The write door allows `phone_number` on a BCBA create only (`CREATE_ONLY_PROPERTIES`); an update is refused. `employee_phone` stays refused everywhere.
  - It is required for the create. If HubSpot reports it read-only, the create STOPs before any write (P2 shows it first).
  - B7 compares CentralReach PhoneCell with the create `phone_number`. `--e2e-status` also prints `phone_number` and the `employee_phone` read-back for each BCBA.
  - The matrix row BF-17 Round 1 now says this.
- **T2.** The BR12 leg already wrote `Colorado;New Jersey`. The matrix TK-10 text no longer points at the old run sheet.
- **Run cutoff and email tag (Zeke, 2026-12-16).** `RUN_CUTOFF` = 2026-12-16T18:32:00Z and `RUN_TAG` = 1216 are in `e2e-plan.mjs`.
  - The `--e2e-sets` fresh-record check ignores a same-name record made before the cutoff. A match on email still STOPs. A unique-value property (`bcba_name`, `bt_name`, Contact `email`) is never ignored: the pre-flight searches it (W1 stop 2 below).
  - The census prints "ignored (before cutoff)" counts in sections (1), (2), (4) and (5).
- **G0-18.** `GATE.g018` is filled from the 12/16 read. The false legs are dropped, and their checks print NOT RUN with the reason (see the limits below).

**Limits the plan works around without new code**

- **Pushes cannot be split by set.**
  - `--only <SET>` drops hand-made edits.
  - Each check (`CHK`) reads every set of its push at once.
  - So lane W runs each push whole, and the script serialises its stage pauses within that push. The overlap comes from the other lanes, which hold different records.
- **Parallel lanes share local files.** Lanes W and H both run `--e2e-push`, and every push updates `D/sandbox-rounds/e2e-pushes.json` (and `e2e-hubspot-state.json`, `e2e-checks.json`) by read-then-write.
  - The scripts were built for one process at a time. Two writes in the same instant could lose a log line.
  - Mitigation: start lane commands a few seconds apart. After each part, the runner checks that the part's edits show in `e2e-pushes.json`. No lock exists in the scripts.
- **G0-18 legs.** `GATE.g018` is filled from the 12/16 sandbox read; every entry is false. BT-088 is a real `gender_employee` change (T2 above); its unreadable-value half is NOT RUN (`gender_employee` is a male/female select). Case `phi_gender` and BCBA `gender_new` are Male/Female selects, and Case `hours_bt_work_schedule_1` is a number. Guardian `email` is format-checked at write; this was not tested, so it is set to false to be safe. Those legs are dropped with their paired good edits and records, and the checks print CASE-045, BCBA-098, CASE-050, CASE-112 and Q8-OPT as NOT RUN with the reason.
- **Workday writes** (W9, W22, W27) need P1's SU-9 PASS on the same New York day.
- **No script removes a BCBA insurance label at U1.** BL-13 and BL-15 need Zeke's hand edit (Z2a), as the plan module's own note says.

**Risks**

- **The poller is on from the start.** A row's first source may be the poller rather than the webhook. Record the source the read shows; the matrix asks for the source, not a forced webhook.
- **Restaffing walk.** The CO-W Case restaffing walk must not overlap any lane W step that writes the CO-W Case. W17 to W20 do not; W21 waits for R1.

## 13. Questions only Zeke can settle

1. **B3 phone property.** Answered by Zeke on 2026-12-16: the create writes `phone_number`; `employee_phone` is the read-back.
2. **G0-18 property reads.** Answered by a sandbox read on 2026-12-16 (property definitions, GET only); `GATE.g018` is filled. CASE-045, BCBA-098, CASE-050, CASE-112, Q8-OPT and the unreadable-value half of BT-088 are NOT RUN because HubSpot cannot store their values (see section 12); BT-088 runs as a real `gender_employee` change (T2).
3. **Next-morning tail.** Answered by Zeke on 2026-12-16: dropped (section 10).
4. **Field-format check (2026-12-16).** These change what a test proves, so the scripts do not decide them:
   - Blank required fields (X02-1, X04-3a, X04-3b, NJ-5, Q8-4b, X03-1a, X03-1b, LV-42, NAME-B, the W22 X04-3 leg, X06-2, TL3 U1c, X02-2, U2-3b): answered by Zeke on 2026-12-16 (required fields are never tested as blank). The legs are removed and recorded NOT RUN. Done: sections 11 and 12. This replaces the earlier B1 / T1 / B2 answer (create with both names, then clear).
   - T2 gender / BT-088: answered by Zeke on 2026-12-16 ("If gender comes from the property sync field, then the associated contact gender field needs to be filled in, and then the sync will work"; "send the proper value each time"). Done: section 12, T2.
   - C1, CF-43 / Case `referral_other`: answered by Zeke on 2026-12-16 ("We need to test this for real sync then"). Built as Contact workflow 1954352225 (ON); no script value changes. C3 (the Case refresh workflow 1931927833 trigger for UNF-C): closed by Zeke on 2026-12-16, no change.
5. **Unread required fields in the create bodies.** Answered by Zeke on 2026-12-16: "Yes, fill them." Done: section 12 (form-required fields filled; a Guardian on every hand-made Case).
