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

## 2. Ground rules

**Systems**

- HubSpot sandbox 52311591 only. Production HubSpot 50317927 is never written. Its only use here is the GET-only Workday read in P1.
- CentralReach is read with GET only, except the counted FZ-2 label and contact writes in W4. Those touch only records this run created.
- No `az` call by agents. Zeke reads Application Insights and the Function App settings himself.

**Records**

- **Run cutoff (Zeke, 2026-12-16):** "We're starting with brand new records today. Disregard any records built from this time stamp of 12:32 PM of 12/16." Every sandbox record created before 2026-12-16T18:32:00Z (12:32 PM CST) is outside this run. The fresh-record check and the census ignore those records and only count them. This includes the four 11-25 NY-W records that still have a gate box ticked (Case 68722613564, BCBA 67394027576, BT/RBT 67385135681 and 67391717224). No step in this plan edits any of them.
- **Emails:** every email the run writes ends `_1216@optidge.com` (`RUN_TAG`). Guardian, BCBA, BT/RBT and hand-made emails are all tagged. HubSpot Contacts are unique by email, so this stops any of them from matching a Contact made before the cutoff. Names are not tagged, because old records with the same name are ignored. The 11-25 run files are in `D/sandbox-rounds/archive-2026-11-25/`. W1 creates the new `e2e-run.json`.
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
| **H** (hand-made checks) | E3.3 negatives, CR-400, Q8-OPT-B, PH-NY-B, PH-CO-B, SIG-C-B, G-5 | Serial, in parallel with W from Round 1 on. |
| **K** (stage walk) | WALK-C | `WALK` segments A then B, in parallel with everything else. |
| **S** (Inactive chain) | SDI-PAU, SDI-DISQ, SDI-DIS, SDI-CL, SDI-2C-A, SDI-2C-B, their employees, INS-C2-T | In parallel with everything else. |
| **R** (restaffing walk) | The CO-W Case | Starts after W16. Runs in parallel with W17 to W20. W21 waits for it. |
| **Z** (Zeke) | — | The hand steps in section 9, at the points marked. |

```
          Round 1               Round 2 (lane W, serial)                                  end of day
P1 P2 Z0 |W1 H0 W2 W3 Z1 |W4 W5 W6 W7(Z2a) Z2 W8 W9 W10 W11 W12 W13 W14(Z3) W15 Z4 W16 W17 W18 W19 W20 | W21 ... W30 F1
                H: H1 H2 H3 H4 H5 H6 ................................................................
                K: K1 (walk A) ........ K2 (walk B) ..........
                S: S1 (E7-SDI, 5 parts) ..........
                                                                    R: R1 (CO-W restaffing) ..|
                                                                         (W21 starts when R1 ends)
```

## 5. Before the run

| ID | Role | Records | What | Command | Hosts | Rows filled | Depends on |
|---|---|---|---|---|---|---|---|
| P1 | Reader | none written | SU-9. The script refuses every `workday_id` write until today's SU-9 PASS: 0 holders of the nine test Workday values in production HubSpot (GET only) and in CentralReach. | `NODE_USE_ENV_PROXY=1 node scripts/sandbox/prod-review-reads.mjs .env --workday-ids 2602941,1774195,1391658,2572936,1938204,2847316,7354186,6512374,5284617` then `CCR --e2e-workday-check` | HS+CR | None. This is the precondition for W9, W22 and W27. | — |
| P2 | Judge | none written | Dry run of the four set creates. With no `--write` it only reads the property definitions and prints the plan. Each BCBA body must show `phone_number` (B3) and no `employee_phone`. A `STOP: ... phone_number is required for the create but HubSpot reports it read-only` line means B3 cannot run: stop and ask Zeke. | `CTR --e2e-sets --only NYW,COW,NJW,NJB --decoys` | HS | None | Deploy and poller-on done |
| Z0 | Zeke | none | Function App settings read-back (E0.2): the record gate and the update gate are set; `SYNC_CREATE_GATE_PROPERTY` is absent. | Azure portal or `az functionapp config appsettings list` (Zeke only) | — | `bcba|1|checks|BK-16`, `bt|1|checks|TK-21` | Deploy done |

## 6. Round 1: creates

| ID | Lane | Role | Records | HubSpot action | Command | Hosts | Wait | Rows filled | Depends on |
|---|---|---|---|---|---|---|---|---|---|
| W1 | W | Runner | NY-W, CO-W, NJ-W, NJ-B: Guardian, Case, BCBA, BCBA 2, BT/RBT 1, BT/RBT 2 | Guardian Contacts first, then the Cases in their planned stages with Entered blank, then the employees. The W-set BCBAs and BT/RBTs carry `send_to_onboarding` = true and `send_to_credentialing` = Yes in the create body, so they go to CentralReach at once. Each BCBA also carries `first_name`, `last_name` and `phone_number` (B3). NY-W BT/RBT 2 and the NJ-B set are created blank. Decoy PATCHes follow. This command starts the run file. | `CTR --e2e-sets --only NYW,COW,NJW,NJB --decoys --write` | HS | The script reads back (60 s); the 5-minute rule is met by W3 | `case|1|checks|CK-25` (Guardian first, read at W3), CK-06, `bcba|1|checks|BK-09`, `bt|1|checks|TK-12` (decoys, read at W3), TK-04 | P2 clean |
| H0 | H | Runner | Every hand-made record used later in the plan | Hand-made creates. U2-3b-T, LV-32a, WALK-C and the SDI Cases carry their trigger at create. | `CTR --e2e-handmade --only CO-30,X02-1,X04-3a,X04-3b,X01-4,X01-4b,X01-4c,X01-4d,NJ-5,Q8-4b,Q8-4b-T,X03-1a,X03-1b,DOB-B,DOB-T,PH-NY-B,PH-CO-B,EM-BAD-B,DOB-U-B,R20-T,SIG-C-B,CR-400-B,CR-400-T,CR-400-B2,CR-400-T2,Q8-OPT-B,U2-3b-T,LV-32a,PH-NJ-B,G-5,LV-31-C,LV-31-T,WALK-C,SDI-PAU,SDI-PAU-BCBA,SDI-PAU-BT,SDI-DISQ,SDI-DISQ-BCBA,SDI-DISQ-BT,SDI-DIS,SDI-DIS-BCBA,SDI-DIS-BT,SDI-CL,SDI-CL-BCBA,SDI-CL-BT,SDI-2C-A,SDI-2C-B,SDI-2C-BCBA,SDI-2C-BT,INS-C2-T --write` | HS | Each lane's first read | Filled by the lane steps that use them | W1 (the run file exists) |
| W2 | W | Runner | NY-W Case; then NY-W BT/RBT 2, CO-W Case, NJ-W Case | Part 1: Entered = Yes on the NY-W Case. Part 2 follows at once: Send to Onboarding on NY-W BT/RBT 2, then Entered on the CO-W Case, and on the NJ-W Case 3 minutes later. | `CTR --e2e-push E3-ENTER-W --part 1 --write` then `--part 2 --write` | HS+CR | Script (5 min after each trigger) | Read at W3 | W1 |
| W3 | W | Reader | The 12 W-set records | Round 1 read of all W records. One webhook create per record; the Case success; employees with External System ID = record ID and 148668 not sent; `employee_id` and link written; promote tick read; NY-W BT/RBT 1 isActive false (M05 HARD GATE for W11). BF-17 (B3): each BCBA's `phone_number` at create, then after settle `employee_phone` (the Contact mirror; `--e2e-status` prints both) and CentralReach PhoneCell carry the same 10 digits. | `CHK E3-W` | HS+CR | Script (5 to 20 min) | `case|1|NY-W|*`, `case|1|CO-W|*`, `case|1|NJ-W|*`, `bcba|1|NY-W|*`, `bcba|1|CO-W|*`, `bcba|1|NJ-W|*`, `bt|1|NY-W-1|*` to `bt|1|NJ-W-2|*`. Checks: `case|1|checks|CK-01`, CK-06, CK-23 (create half), CK-25; `bcba|1|checks|BK-01`, BK-02 (promote tick), BK-05, BK-09; `bt|1|checks|TK-01`, TK-03, TK-04, TK-05, TK-06 (placeholder Inactive), TK-12 | W2 |
| Z1 | Z | Zeke | NY-W client; NY-W and CO-W BT/RBT 1 | CentralReach screen look | — | — | — | `case|1|NY-W|CF-01` (Forms list holds the Public Client Intake Form); `bt|1|NY-W-1|TF-20` and `bt|1|CO-W-1|TF-20` (the form) | W3 |
| H1 | H | Runner, then Judge at parts 4 and 5 | E3.3 hand-made records | Entered or Send to Onboarding on each negative and fallback record (parts 1 to 3), the clears for records that did not create (stop rule 2), and SIG-C-B created in Disqualified (part 4 reads its `inactive`). | `CTR --e2e-push E3-ENTER-HM --part 1 --write` to `--part 5 --write`. Reads as printed: `CHK E3-HM`, `CHK E3-PH`, `CTR --e2e-status E3-SIGCB-PRE`, `CHK E3-SIGCB` | HS+CR | Script | `case|1|checks|CK-03`, CK-04 (create half); `bcba|1|checks|BK-03` (INA-B1, INA-B1m: GET isActive false, HARD GATE for H4), BK-04 (INS-C1), BK-07, BK-08 (Q8-4b); `bt|1|checks|TK-13` | H0 |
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
| W11 | Judge, then Runner | NY-W BT/RBT 1, U2-3b-T, LV-32a | E4-ACT: M05 HARD GATE (W3 showed NY-W BT/RBT 1 isActive false, else STOP), pre-read, then start dates (INA-T3a/b/c), then the cleared-date leg (INA-X1 HARD GATE) | `CHK E4-PRE-ACT` and `CTR --e2e-status E4-PRE-ACT`; `CTR --e2e-push E4-ACT --part 2 --write`, `--part 3 --write`; `CHK E4-ACT` after each | HS+CR | Script | `bt|2|NY-W-1|TF-21`; `bt|2|checks|TK-06` | W10 |
| W12 | Runner | NJ-B BCBA Contact; NJ-B Case, BCBA, BT/RBT 1; PH-NJ-B; CO-W Guardian; the 3 W Cases | E5-B7C: the NJ-B BCBA Contact address before its trigger. E5-BACKUP: the NJ-B Case, BCBA and BT/RBT 1 entered (webhook creates); PH-NJ-B entered (INA-B1); CO-W Guardian edit (GS-1); each W Case to Service Ready (E5.3 g) | `CTR --e2e-push E5-B7C --write`; `CTR --e2e-push E5-BACKUP --write`; `CHK E5-BACKUP` | HS+CR | Script | **NJ-B Round 1:** `bt|1|NJ-B-1|*`; `bt|1|checks|TK-01`, TK-05; `bcba|1|NJ-W|BF-12` to BF-16 note (address on create, B7-C on the NJ-B BCBA); `bcba|1|checks|BK-03` (INA-B1). **Round 2:** `case|2|<NY-W, CO-W, NJ-W>|CL-05`, CL-07, CL-08, CL-09, CL-13, CL-15, CL-16, SS-02, SS-03, SS-05; `case|2|checks|CK-18` (GS-1), CK-19 (E5.3 g part), CK-15 (the NJ-B base) | W11 |
| W13 | Runner | NY-W BT/RBT 2, NY-W BCBA, NY-W Case | E5.6 loop legs, each with its restore | `CTR --e2e-push E5-LOOP --write`; `CHK E5-LOOP`; the same for `E5-LOOP-RESTORE`, `E5-LOOPB`, `E5-LOOPB-RESTORE`, `E5-LOOPC`, `E5-LOOPC-RESTORE` | HS+CR | Check loop | `bt|2|checks|TK-18`; `bcba|2|NY-W|BF-20`; `bcba|2|checks|BK-13`; `case|2|checks|CK-16` | W12 |
| W14 | Runner; Judge for the pre-read; Zeke at part b | W Cases, BCBAs, BT/RBT 1s, BCBA 2s, NY-W Guardian, NJ-B Case | E7-RULES a to d. **a:** part 1 (U-20, WD-2, WD-3, CO-5), the grad-permit link, then part 2 (CO-20, NJ-7, B11-3). **b:** part 1, then FZ-5: Zeke's yes (Z3), the limit raise, LV-05 (i) and (ii) in parts 2 to 5, and the limit restore. **c:** part 1, the N-03 pre-read, then part 2 (N-03, U-38, BR12 `Colorado;New Jersey`, U2-6). **d:** U-14 and U-48. | **a:** `CTR --e2e-push E7-RULES-a --part 1 --write`; `CTR --grad-permit-link --set COW --write`; `CTR --e2e-push E7-RULES-a --part 2 --write`. **b:** `CTR --e2e-push E7-RULES-b --part 1 --write`; after Z3, `CTR --assoc-limit raise --fz5-zeke-yes --write`; `CTR --e2e-push E7-RULES-b` parts 2 to 5 `--write`, with `CHK E7-RULES` at part 3 as printed; `CTR --assoc-limit restore --write`. **c:** `CTR --e2e-push E7-RULES-c --part 1 --write`; `CHK E7-PRE-N03` and `CTR --e2e-status E7-PRE-N03`; `CTR --e2e-push E7-RULES-c --part 2 --write`. **d:** `CTR --e2e-push E7-RULES-d --write`. Then `CHK E7-RULES`. | HS+CR | Script | `case|2|checks|CK-02` (U-20), CK-15 (U2-6), CK-18, CK-20, CK-21 (U-14); `case|2|NY-W|CL-02`, CL-04 (U-48); `case|2|NJ-W|CF-12` (owner removed); `case|2|<...>|CF-15`, CF-16; `bcba|2|NY-W|BL-16` (WD-3); `bcba|2|CO-W|BL-09`, BL-10; `bcba|2|NJ-W|BF-21`; `bcba|2|checks|BK-03`, BK-04 (N-03), BK-05 (WD-2); `bt|2|checks|TK-05` (U-38), TK-10 (BR12), TK-16 (CO-20, NJ-7) | W13 |
| W15 | Runner | W BT/RBT 1 Contacts, CO-W BCBA, NY-W Guardian | E7-MCT2 (MC-T leg 2), E7-UNFB and its restore, E7-UNFC and its restore | `CTR --e2e-push E7-MCT2 --write`; `CHK E7-MCT2`; then for each of `E7-UNFB`, `E7-UNFB-RESTORE`, `E7-UNFC`, `E7-UNFC-RESTORE`: `CTR --e2e-push <PUSH> --write`; `CHK <PUSH>` | HS+CR | Check loop | `bt|2|<NY-W-1, CO-W-1, NJ-W-1>|TF-11`, TF-15, TF-16; `bcba|2|CO-W|BF-11`, BF-12; `bcba|2|checks|BK-12`; `case|2|NY-W|CF-43`; `case|2|checks|CK-18` | W14 |
| Z4 | Zeke | NY-W BCBA, NY-W BT/RBT 1 | E7.6 CentralReach screen look | — | — | — | `bcba|1|NY-W|BF-22` and `bcba|2|NY-W|BF-22` (Admin, unchanged); `bt|2|NY-W-1|TF-20` (LV-27: still Behavior Technician NY) | W15 |
| W16 | Runner, Judge for part 1 | The 3 W Cases | E7-STAGE: the workflow route to First Three Days (part 1 checks the start conditions, else STOP), the read, then `case_fail` cleared | `CTR --e2e-push E7-STAGE` parts 1 to 3 `--write`; `CHK E7-STAGE` | HS+CR | Script | `case|2|<NY-W, CO-W, NJ-W>|CL-13`, CL-15, CL-16, SS-03, SS-05; `case|2|checks|CK-19` | W15 |
| W17 | Runner | NJ-W Case | E7-STAGE-NOLABEL: a stage outside the label table, then back | `CTR --e2e-push E7-STAGE-NOLABEL --part 1 --write`, `--part 2 --write`; `CHK E7-STAGE-NOLABEL` | HS+CR | Script | `case|2|NJ-W|SS-06` | W16 (R1 may run alongside) |
| W18 | Runner | NJ-W Case | E7-2D (MCD-END, C20-BLANK, C27-MULTI), then its restore | `CTR --e2e-push E7-2D --write`; `CHK E7-2D`; `CTR --e2e-push E7-2D-RESTORE --write`; `CHK E7-2D-RESTORE` | HS+CR | Check loop | `case|2|NJ-W|CF-22`, CF-29, CF-37 | W17 |
| W19 | Runner | NY-W Case, NY-W BCBA | E7-OWNER: owner change, a deactivated owner, then the test owner back | `CTR --e2e-readback --only NYW`; `CTR --e2e-push E7-OWNER` parts 1 to 4 `--write`, with `--e2e-readback --only NYW` and `CHK E7-OWNER` as the MANUAL lines say | HS+CR | Check loop | `case|2|NY-W|CF-12`; `bcba|2|NY-W|BF-21` | W18 |
| W20 | Runner | U2-3b-T | E11-R89: Hiring In Process, then Paused, each with a mapped edit | `CTR --e2e-push E11-R89` parts 1 to 4 `--write`; `CHK E11-R89` | HS+CR | Script | `bt|2|checks|TK-09` | W19 |
| W21 | Runner, Judge for the pre-reads | NY-W, CO-W, NJ-W records, NJ-W Guardian, NJ-W BT/RBT 1 Contact, U2-3b-T | E11-ERR-A: unreadable values (C8, B9, U-39), test_record (U-29, U-29b), U-14b, U-35 / INS-T1, NAME-B and its restore. Then E11-RESTORE-A. | `CHK E11-PRE-ERRA` and `CTR --e2e-status E11-PRE-ERRA`; `CTR --e2e-push E11-ERR-A` parts 2 to 5 `--write` (`CTR --e2e-status E11-NAMEB` at part 4); `CHK E11-ERR-A`. Then `CHK E11-PRE-RESTA` and `CTR --e2e-status E11-PRE-RESTA`; `CTR --e2e-push E11-RESTORE-A` parts 2 to 4 `--write`; `CHK E11-RESTORE-A` | HS+CR | Script | `case|2|checks|CK-05`, CK-14, CK-21; `case|2|NJ-W|CF-09`, CF-10, CF-11 (C8 and its restore); `bcba|2|NJ-W|BF-06` (NAME-B), BF-11; `bcba|2|checks|BK-08`; `bt|2|NJ-W-1|TF-16`; `bt|2|checks|TK-07` (U-35, INS-T1, INS-T2), TK-11, TK-14 | W20 and R1 finished (the CO-W Case) |
| W22 | Runner | CO-W BCBA, CO-W BT/RBT 1, NY-W Case, NJ-W BT/RBT 2 | E11-ERR-B: U-25, U-34, U-14c, X04-3 (update leg), then E11-RESTORE-B | `CTR --e2e-push E11-ERR-B --write`; `CHK E11-ERR-B`; `CTR --e2e-push E11-RESTORE-B --write`; `CHK E11-RESTORE-B` | HS+CR | Check loop | `bcba|2|CO-W|BF-02`; `bcba|2|checks|BK-05`; `bt|2|CO-W-1|TF-18`; `bt|2|NJ-W-2|TF-05`; `bt|2|checks|TK-13`; `case|2|checks|CK-21` | W21, P1 PASS today |
| W23 | Runner, Judge for the pre-reads | CO-W BCBA, NJ-W BT/RBT 1, CO-W BT/RBT 2 Contact, NJ-W Case, NJ-W BCBA, CO-W Guardian, NY-W Case; then NY-W BCBA and NY-W BT/RBT 2 | E11-FORCED-LV18: forced unreadable values with paired good edits. Then E11-FORCED-LV18-MAL. G0-18 (sandbox read 12/16): the CO-W BT/RBT 2 Contact `gender` leg (BT-088) runs with `unspecified-x`; the NJ-W Case, NJ-W BCBA, CO-W Guardian and NY-W Case legs (CASE-045, BCBA-098, CASE-050, CASE-112) are dropped with their paired good edits, and the check prints them NOT RUN with the reason. | `CTR --e2e-push E11-FORCED-LV18 --part 1 --write`; `CHK E11-PRE-LV18` and `CTR --e2e-status E11-PRE-LV18` as the MANUAL line says; `--part 2 --write`; `CHK E11-FORCED-LV18`. Then `CHK E11-PRE-LV18MAL` and `CTR --e2e-status E11-PRE-LV18MAL`; `CTR --e2e-push E11-FORCED-LV18-MAL` parts 2 to 4 `--write`; `CHK E11-FORCED-MAL` | HS+CR | Script | `bcba|2|CO-W|BF-09` (BCBA-110), `bcba|2|NJ-W|BF-08` (BCBA-098), `bcba|2|NY-W|BF-10` (BCBA-102); `bcba|2|checks|BK-08`; `bt|2|NJ-W-1|TF-07` (BT-084), `bt|2|CO-W-2|TF-08` (BT-088), `bt|2|NY-W-2|TF-09` (BT-078); `bt|2|checks|TK-14`; `case|2|checks|CK-14` | W22; G0-18 filled |
| W24 | Runner | The records W23 changed; NY-W Case | E12-RESTORE: puts back the W23 values, and X01-2 | `CTR --e2e-push E12-RESTORE --write`; `CHK E12-RESTORE` | HS+CR | Check loop | `case|2|<...>|CF-15` (X01-2); restore notes on the W23 rows; `bt|2|checks|TK-14` | W23. The restores of the dropped G0-18 legs have no saved value and only print a note |
| W25 | Runner, Judge for the pre-read and TL3 | The 3 W Cases, CO-W BCBA, NJ-W BT/RBT 1 and 2, NY-W BT/RBT 1 | E12-LINKED: each linked Case through the four Cleanup stages (skipped), then back; X06-1, X06-2, U-37, U-18; TL3 (U1c / U1d) and its restore | `CTR --e2e-push E12-LINKED --part 1 --write`; `CHK E12-PRE-LINKED` and `CTR --e2e-status E12-PRE-LINKED`; parts 2 to 4 `--write`; `CHK E12-LINKED` | HS+CR | Script | `case|2|checks|CK-02` (U-18), CK-04 (update half); `bcba|2|CO-W|BL-09`, BL-10 (X06-1); `bt|2|NY-W-1|TF-18` (U-37); `bt|2|NJ-W-1|TLB-07` to TLB-10 (TL3); `bt|2|checks|TK-15`, TK-16 | W24 |
| W26 | Runner | NJ-W BCBA, NJ-W BT/RBT 1 | E12-UNLINK (LV-10 a): `employee_id` and link cleared, one mapped edit, found by record ID and linked again | `CTR --e2e-push E12-UNLINK --write`; `CHK E12-UNLINK` | HS+CR | Check loop | `bcba|2|NJ-W|BF-03`, BF-04; `bcba|2|checks|BK-06`; `bt|2|NJ-W-1|TF-02`, TF-03 | W25 |
| W27 | Runner | NJ-W BCBA, NJ-W BT/RBT 1 | E12-NJWD (`workday_id`), then E12-WDF (off-format value) and its restore | `CTR --e2e-push E12-NJWD --write`; `CHK E12-NJWD`; `CTR --e2e-push E12-WDF --write`; `CHK E12-WDF`; `CTR --e2e-push E12-WDF-RESTORE --write`; `CHK E12-WDF-RESTORE` | HS+CR | Check loop | `bcba|2|NJ-W|BF-02`; `bcba|2|checks|BK-05`; `bt|2|NJ-W-1|TF-18` | W26, P1 PASS today |
| W28 | Runner, Judge at the "reads back blank" gates | NY-W Case, Guardian and BCBA; NJ-W Case; LV-31-C, LV-31-T, U2-3b-T; NY-W BCBA Contact | E13.1 blanks: E13-BLANK-b (U2-7a), E13-U23B (U2-3), E13-BLANK-c (X02-2), E13-BLANK-d (LV-34 and the case_status blank), E13-BLANK-SRC (LV-31, U2-3b), E13-MANB7 (U2-7b) | `CTR --e2e-push E13-BLANK-b --write`; `CTR --e2e-push E13-U23B` parts 1 to 3 `--write` (`CHK E13-U23B` after each); `CTR --e2e-push E13-BLANK-c` parts 1 and 2 `--write`; `CTR --e2e-push E13-BLANK-d --write`; `CHK E13-BLANK`; `CTR --e2e-push E13-BLANK-SRC` parts 1 to 5 `--write` (`CHK E13-SRC`, `CHK E13-SRC-BLANK` as printed); `CTR --e2e-push E13-MANB7 --write`; `CHK E13-MANB7` | HS+CR | Script | `bcba|2|NY-W|BF-10` (U2-3), BF-11 (U2-7a), BF-13 (U2-7b); `case|2|checks|CK-03` (X02-2), CK-09 (LV-34); `bt|2|checks|TK-06`, TK-07, TK-09, TK-15 (U2-3b); `bt|2|<...>|TF-19` (LV-31 source) | W27 |
| W29 | Runner | NJ-W BT/RBT 2 | E13-T6BLANK (the work address blank), then its restore | `CTR --e2e-push E13-T6BLANK --write`; `CHK E13-T6BLANK`; `CTR --e2e-push E13-T6RESTORE --write`; `CHK E13-T6RESTORE` | HS+CR | Check loop | `bt|2|NJ-W-2|TF-17` | W28 |
| W30 | Runner, Judge for the INA read | NJ-W BT/RBT 1 | E13-SIG: Disqualified (part 1 reads `inactive`, else STOP), a start date, back with an edit | `CTR --e2e-push E13-SIG` parts 1 to 3 `--write`, with `CTR --e2e-status E13-SIG-INA` and `CHK E13-SIG` as printed; the pre-read `CHK E13-PRE-SIG` and `CTR --e2e-status E13-PRE-SIG` when the script asks for it | HS+CR | Script | `bt|2|NJ-W-1|TF-21`; `bt|2|checks|TK-07` (INS-X1, INS-X2) | W29 |
| F1 | Reader | The 12 W records | Closing read, with property history: `employee_id` written once (twice on NJ-W BT/RBT 1 after LV-10 a); only the listed write-back properties changed; External System ID still the record ID; 140495 never sent for a BT/RBT | `CTR --e2e-status E12-RESTORE`, then `CCR --e2e E12-RESTORE` (use the history and ID lines only; the step's value lines are the W24 expectations) | HS+CR | None | `bt|2|<all W>|TF-02`; `bt|2|checks|TK-03`, TK-18; `bcba|2|<...>|BF-23`; `case|2|<...>|CF-02`, CF-03 | W30 |

## 8. Check lanes H, K, S and R

H1 to H3 are in section 6.

| ID | Lane | Role | Records | HubSpot action | Command | Hosts | Wait | Rows filled | Depends on |
|---|---|---|---|---|---|---|---|---|---|
| H4 | H | Runner, Judge at the HARD GATE parts | PH-NY-B | E4-PH legs (INA-B2 to INA-B5, EMAIL-CASE, INA-X1, INA-X1b), each with its read | `CTR --e2e-push E4-PH --part 1 --write` to `--part 11 --write`; `CHK E4-PH-1` to `CHK E4-PH-10` as printed | HS+CR | Script | `bcba|2|checks|BK-03` | H3; H1 HARD GATE PASS |
| H5 | H | Runner | G-5 and its Guardian | E6-G5: a Guardian first-name edit on an unlinked Case with Entered blank | `CTR --e2e-push E6-G5 --write`; `CHK E6-NEG` | HS+CR | Check loop | `case|1|checks|CK-24` | H4 |
| H6 | H | Runner, Judge for the pre-read | PH-NY-B, PH-CO-B | E11-TERM: Terminated with an edit (U-28) and restore, X01-1 / X07b-2, INS-B2, then PH-CO-B INS-X1 and INS-X2 | `CHK E11-PRE-TERM` and `CTR --e2e-status E11-PRE-TERM`; `CTR --e2e-push E11-TERM` parts 2 to 8 `--write`; `CHK E11-TERM`, `CHK E11-PH` as printed | HS+CR | Script | `bcba|2|checks|BK-04` (U-28, INS-B2, INS-X1, INS-X2) | H5 |
| K1 | K | Runner; Judge reads the verdicts | WALK-C | Stage walk segment A: Intake Complete to Ongoing (API and workflow moves). The script judges the labels after each move. | `WALK --walk case --case <WALK-C HubSpot ID> --live` | HS+CR | Script (5 to 20 min per move) | `case|2|checks|CK-07`, CK-13; the WALK-C notes of `case|2|<state>|CL-07` to CL-13, SS-01, SS-02 | H0 (WALK-C created) |
| K2 | K | Runner; Judge | WALK-C | Segment B: after Ongoing (B1 to B6; B7 to B10, each with a move back to Ongoing) | `WALK --walk after-ongoing --case <WALK-C HubSpot ID> --live` | HS+CR | Script | `case|2|checks|CK-07`, CK-13; WALK-C notes of CL-14, CL-17 to CL-21, SS-04, SS-05, SS-07 | K1 |
| S1 | S | Runner; Judge at the chain reads | The SDI Cases and employees, INS-C2-T | E7-SDI: set-up associations; INS-C2-T Inactive pre-read; the Case moves SDI-C1 to SDI-C5 (SDI-2C in two steps); chain reads at about 10 and 20 minutes; SDI-C6 back to Ongoing with edits | `CTR --e2e-push E7-SDI --part 1 --write`; then `CTR --e2e-status E7-SDI-INSPRE` and `CHK E7-SDI-1`; `--part 2 --write` to `--part 5 --write`, with `CHK E7-SDI-INS`, `CHK E7-SDI-5a`, `CHK E7-SDI-2` (at about 10 and 20 minutes) and `CHK E7-SDI-6` as printed | HS+CR | Script plus the timed chain reads | `case|2|checks|CK-11`; `bcba|2|checks|BK-04`; `bt|2|checks|TK-07` (INS-C2), TK-08 | H0 |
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

- `bt|2|NJ-W-1|TF-05`: the LV-42 daily-sweep leg. TF-05 for New Jersey is still proven on NJ-W BT/RBT 2 in W22.
- `case|2|checks|CK-19`: the 05:00 leg. The 1 PM leg was already NOT PROVEN.

## 11. Matrix rows left out, and why

**Live rows with no live step**

| Row | Why |
|---|---|
| BK-14 | Its step is the E1.1 workflow preflight. Zeke: do not recheck the workflows. The row is recorded NOT RUN with that note. |

**Unit-only rows (NOT PROVEN by rule; no step)**

CK-10, CK-17, CK-22, CK-26, CK-27, BK-15, TK-02 and TK-20.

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
| E8-SETUP, E9-SWEEP, E9-0500, E9-RESTORE | LV-42, U-15, the 05:00 counter leg | Next-morning tail dropped by Zeke on 2026-12-16 (section 10) |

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
- NJ-5 (E3-ENTER-HM).

## 12. Script limits and risks

**Changes made for this plan** (scripts tests: `node --test scripts/sandbox/*.test.mjs`, 167 of 167 pass)

- **No smoke.**
  - `setRunOrderProblem` now only asks that the sets be named with `--only`. The E3-NYW PASS gate is gone for the sets and for hand-made records with Yes at create.
  - The `E3-ENTER-W` part 1 MANUAL line no longer stops for Zeke.
- **B3.**
  - Each set BCBA create body carries `phone_number` (Zeke, 2026-12-16; `employee_phone` is a read-only mirror and is never written): NY-W `+1 212.555.1304`, CO-W `303-555-1104 ext 7`, NJ-W `(973) 555-0604`, NJ-B `(973) 555-0304`. These are the same test numbers MAN-B7 leg 1 later writes on the Contact. Hand-made BCBAs inherit their set's value.
  - The write door allows `phone_number` on a BCBA create only (`CREATE_ONLY_PROPERTIES`); an update is refused. `employee_phone` stays refused everywhere.
  - It is required for the create. If HubSpot reports it read-only, the create STOPs before any write (P2 shows it first).
  - B7 compares CentralReach PhoneCell with the create `phone_number`. `--e2e-status` also prints `phone_number` and the `employee_phone` read-back for each BCBA.
  - The matrix row BF-17 Round 1 now says this.
- **T2.** The BR12 leg already wrote `Colorado;New Jersey`. The matrix TK-10 text no longer points at the old run sheet.
- **Run cutoff and email tag (Zeke, 2026-12-16).** `RUN_CUTOFF` = 2026-12-16T18:32:00Z and `RUN_TAG` = 1216 are in `e2e-plan.mjs`.
  - The `--e2e-sets` fresh-record check ignores a same-name record made before the cutoff. A match on email still STOPs.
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
- **G0-18 legs.** `GATE.g018` is filled from the 12/16 sandbox read. Contact `gender` is free text, so BT-088 runs with `unspecified-x`. Case `phi_gender` and BCBA `gender_new` are Male/Female selects, and Case `hours_bt_work_schedule_1` is a number. Guardian `email` is format-checked at write; this was not tested, so it is set to false to be safe. Those legs are dropped with their paired good edits and records, and the checks print CASE-045, BCBA-098, CASE-050, CASE-112 and Q8-OPT as NOT RUN with the reason.
- **Workday writes** (W9, W22, W27) need P1's SU-9 PASS on the same New York day.
- **No script removes a BCBA insurance label at U1.** BL-13 and BL-15 need Zeke's hand edit (Z2a), as the plan module's own note says.

**Risks**

- **The poller is on from the start.** A row's first source may be the poller rather than the webhook. Record the source the read shows; the matrix asks for the source, not a forced webhook.
- **Restaffing walk.** The CO-W Case restaffing walk must not overlap any lane W step that writes the CO-W Case. W17 to W20 do not; W21 waits for R1.

## 13. Questions only Zeke can settle

1. **B3 phone property.** Answered by Zeke on 2026-12-16: the create writes `phone_number`; `employee_phone` is the read-back.
2. **G0-18 property reads.** Answered by a sandbox read on 2026-12-16 (property definitions, GET only); `GATE.g018` is filled. Only BT-088 runs. CASE-045, BCBA-098, CASE-050, CASE-112 and Q8-OPT are NOT RUN because HubSpot cannot store their values (see section 12).
3. **Next-morning tail.** Answered by Zeke on 2026-12-16: dropped (section 10).
