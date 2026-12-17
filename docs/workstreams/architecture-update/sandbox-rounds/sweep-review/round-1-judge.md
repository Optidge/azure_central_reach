# Round 1 coverage-sweep judge (high effort)

Inputs: ledger-results.json (checkers), blind reviews round-1-case/bcba/bt.md, matrix rows (round 1 or both). Read-only targeted GETs on sandbox 52311591 at about 02:3xZ 12/17 (BT active_cases_count + history + associations, flow definitions 1925715753 / 1925723829, lists 1463 / 1465, BCBA phone history, BT last_sync_hash/gender history). No writes. IDs and roles only. Written into matrix-v2/ledger-results.json with source "R1 sweep judge" (15 new entries, 13 changed); pages rebuilt.

## Counts (Round 1, from the rebuilt matrix)

| entity | PASS | FAIL | NOT PROVEN | NOT RUN |
|---|---|---|---|---|
| Case | 214 | 0 | 6 | 10 |
| BCBA | 124 | 0 | 5 | 4 |
| BT/RBT | 197 | 0 | 13 | 33 |

## Disagreements and how settled

| row x record | ledger | blind | settled | reason |
|---|---|---|---|---|
| TF-19, six BT/RBTs | PASS | NOT PROVEN | NOT PROVEN | Ledger compared expected "" to actual "" (T7 reads HubSpot, which is blank). Blank = blank never sends a value; the row expects 1 on BT/RBT 1. Property history is empty. Not an integration FAIL (finding 1) |
| CK-04 X01-4..4d | PASS | NOT PROVEN | PASS | Z fact: skip proven in App Insights 22:13-22:28Z; Entered now blank by the H1 part-3 clears, by design |
| BK-04 | NOT RUN | NOT PROVEN | NOT RUN | INS-C1 not a real path (Zeke 12/16) |
| BF-17, three W BCBAs | PASS (HS text: employee_phone = 10 digits) | PASS on CR rule, HS raw | PASS, HS evidence text corrected | Read: employee_phone holds the raw input, phone_number blank after the workflow copy; CR PhoneCell is the 10 digits. Row text needs correcting (finding 2) |
| CF-01 CO-W, NJ-W | NOT PROVEN | NOT PROVEN | NOT PROVEN | Screen-only (Z1 looked at NY-W only); NY-W is PASS (Z1) |
| TF-20 | NY-W-1, CO-W-1 PASS (Z1); others NOT PROVEN | NOT PROVEN | unchanged | Z1 |
| BF-22 | NOT PROVEN x3 | NOT PROVEN | unchanged | Screen-only, not looked at |

All other rows with both a ledger and a blind verdict agree (every CF, CL, SS, BF, BL, TF, TLB row on the three W sets; CK-01, CK-03, CK-06, CK-25; BK-01, 03, 05, 07, 09; TK-01, 03, 04, 05, 06, 12, 13). Contradictory note text in BK-07 and TK-13 (older "NOT PROVEN until App Insights" wording) rewritten to the settled state.

## Rows with no ledger verdict, now written

| row | verdict | reason |
|---|---|---|
| CK-24 (G-5) | PASS | HS: Entered blank, no CR id, Guardian edited after create; CR lookup none. Log sub-check (entry_not_yes line) not read |
| BK-10 | PASS | Round 1 leg: no forbidden label on the three W BCBAs; unmanaged Admin 1052549 kept. Hand-add leg is E4.1 (Round 2) |
| TK-18 | PASS | HS property history shows only the listed writes; CR 140495 blank on all six; the 21:10Z second hash write explained (finding 4). Log sub-check not read |
| TK-19 | PASS | centralreach_updates_only true on all six, set by the promote workflow 15-20 s after the ID write |
| CK-12 | NOT RUN | hand-add leg (E4.1 / E4.3) is Round 2; the never-sent half holds |
| BK-14 | NOT RUN | fact row, recorded not judged (boxes true on the three W BCBAs; flows not re-read) |
| CK-17, CK-22, CK-26, CK-27, BK-15, TK-02, TK-20 | NOT PROVEN | unit-only, no live path |
| BK-16, TK-21, CK-27 | NOT PROVEN | Azure app settings not readable here; E0.2 read-back is Zeke's |

Round 2 rows (BK-06, 08, 11, 12, 13, 17, CK-19 etc.) untouched. The R-HIRE run on CR-400-B was not read.

## NOT PROVEN list for Zeke

- CF-01 CO-W, NJ-W (Case form): screen-only.
- BF-22 NY-W, CO-W, NJ-W (BCBA form): screen-only.
- TF-20 NY-W-2, CO-W-2, NJ-W-1, NJ-W-2 (BT/RBT form): screen-only (NJ also unit-only).
- TF-19 all six BT/RBTs: active_cases_count never populated (finding 1).
- CK-17, CK-22, CK-26, CK-27, BK-15, TK-02, TK-20: unit-only.
- BK-16, TK-21 (and CK-27): Azure settings read-back (E0.2).

NOT RUN with reasons already settled: BK-04 (INS-C1 not a real path), BK-08 (Q8-OPT, G0-18), required-blank legs, SS-05/06/07 (Round 2), CK-12 (Round 2), BK-14 (fact row), all NJ-B-1 rows (create at W12).

Log sub-checks not read (verdicts stand on HubSpot + CR): CK-01, CK-24, CK-03 and BK-07 log lines, BK-01 webhook count, BK-03 POST/PUT counts, TK-01 first source, TK-05 one create call, TK-18 no-loop window.

## Findings

### 1. TF-19 active_cases_count blank on all six BT/RBTs

Facts read: property is a plain number (not calculated, not a rollup); property history is empty on all six, so nothing ever wrote it. Each BT/RBT is associated to its Warm Case with the right label (BT/RBT 1 holds Primary BT 1 (239), BT/RBT 2 holds Primary BT 2 (241)). Both syncing workflows are ON: "BT - Active Cases Sync" 1925715753 (BT object) and "Case - Active Cases Sync on BTs" 1925723829 (Case object), edited 12/04. They are event-triggered, not list-state triggered: the Case flow enrols when case_status changes to Cold or Warm and the Case is in list 1463; the BT flow enrols when an association-derived property (primary_bt_1 / primary_bt_2 case name or most recent) becomes known and the BT is in list 1465. All three Cases and the BTs are in those lists now.
Conclusion: set-up gap, not an integration FAIL and not a mapping defect. The Cases were created already Warm (case_status history: one write at create) and the associations were made at create, so the flows evidently did not fire (most likely the list-1463 / 1465 refinement was not yet true at the create event, or a creation write is not a "changed" event); the history cannot be read from the API, so this is inferred. The run sheet's own G0-14 / step 7.4 gate (read back not blank, else hand-set fallback) was not applied. The ledger's earlier PASS was vacuous (blank equals blank).
Recommended action: (a) Round 2 CO-W goes Cold then Warm at E4.4, which should fire the Case flow and give a real non-blank count on the CO-W BT/RBT 1: read HubSpot first, then CR 147882, then judge TF-19 CO-W from that. NY-W and NJ-W will not fire (NJ-W goes Cold at U1, expected 0 only if a flow fires). (b) If Zeke wants Round 1 proven now, one status toggle on a sandbox test Case (Warm to Cold to Warm) would populate its BTs, then one update push to read CR; this needs Zeke's go (it changes the Case labels and is a write). (c) Fix the row text: "expected 1" is only true once the workflow has fired; add the G0-14 gate to the run.

### 2. BF-17 row text vs actual

Actual: the create body writes phone_number raw ('+12125551304', '+13035551104 ext 7', '+19735550604', INTEGRATION 20:56Z); the workflow copies it to the Contact and clears phone_number (AUTOMATION_PLATFORM); employee_phone is a CALCULATED sync from the Contact phone and holds the same raw text. CR PhoneCell = the 10 digits. HubSpot never normalises; the integration does, on the way to CR.
Proposed correction (all three records, with the matching digits): "B3 (Zeke 12/16): the BCBA create body carries phone_number '+12125551304' (writable; employee_phone is read-only and never written). The workflow copies it to the Contact and clears phone_number; HubSpot keeps the raw text, so employee_phone reads back '+12125551304'. CentralReach PhoneCell = 2125551304 (the integration sends the 10 digits: +1 and any extension dropped). PASS on the CR value." The ledger HubSpot text for BF-17 was corrected to match; the row text in bcba.json is not edited (instruction).

### 3. CK-06 NY-W decoy equals the real value

On NY-W the decoy n2_what_type_of_insurance value (Medicaid FFS) equals the real Primary Insurance. It still proves the rule: the decoy's leak target is Secondary Insurance (144600), whose real value on NY-W is Cigna (CF-34, PASS). Had the decoy leaked, 144600 would read Medicaid FFS; it reads Cigna. What it cannot prove on NY-W is a value-scan ("decoy text appears nowhere in the CR answer"), since Medicaid FFS is legitimately present in Primary Insurance. CO-W and NJ-W decoys are distinct from the real values and cover the scan. Verdict stays PASS; recommend setting the NY-W decoy to a value different from the real Primary Insurance in the next run.

### 4. Second last_sync_hash write at 21:10Z on five BT/RBTs

Explained, not a loop. W1b (21:10-21:11Z, poller off) synced gender on the BT/RBT from the Contact gender_employee (CALCULATED writes 21:10:14-21:10:23Z on all six). The gender change triggered one update run on each linked record: last_sync_hash and last_sync_at written once at 21:10:39-21:10:47Z on NY-W-1, CO-W-1, CO-W-2, NJ-W-1, NJ-W-2 (two writes each in total: create 20:57Z, this one). NY-W-2 had no CR record yet (created 21:31:40Z; its single hash write is 21:31:46Z with gender already set). No third write on any record up to the 02:19Z read, status success and error blank, so no loop. W1b is listed in e2e-step-ledger.jsonl (E5-POLLON3 note: W1b ran 21:10-21:11Z). TK-18 PASS; the exact one-update-run count is an App Insights sub-check (window 21:10:30-21:11:00Z).
