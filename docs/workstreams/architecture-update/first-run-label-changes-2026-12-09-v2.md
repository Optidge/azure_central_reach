# First production run: CentralReach client labels that would change, FINAL 12/09 rules (v2, offline recompute, 2026-12-09)

Second version of `first-run-label-changes-2026-12-09.md` (the "first list"). Same Cases, same CentralReach label read, recomputed with the FINAL 12/09 label rules (`zeke-answers-chat5-2026-12-09.md`, "Readings of Message S"). The list is in `first-run-label-changes-2026-12-09-v2.csv`: the first list's eight columns in the same order, plus `labels_kept`, `changed`, `changed_since_first_list` and `reason`. IDs, stages, case_status, state and label IDs/names only; no personal data in either file.

**As of:** the HubSpot production and CentralReach reads made on 2026-12-09 for the first list (the morning run). No new read was made. Stages, case_status and labels that moved after that read are not reflected.

**Rule engine:** the working-tree mapper `src/mappings/client/` (branch architecture-update, uncommitted on top of HEAD c121de9). HEAD c121de9, which is deployed, still runs the old rules: this list describes the first run once the final-rules code is deployed.

## Summary

| Count | First list (old rules) | v2 (final 12/09 rules) |
|---|---|---|
| Cases checked (each a different CentralReach client) | 519 | 519 |
| CentralReach label list read | 485 | 485 (same read) |
| **Changed (a label added or removed)** | **484** | **484** |
| Unchanged | 0 | 0 |
| Only gain labels / gain and lose / only lose | 199 / 285 / 0 | 199 / 285 / 0 |
| Empty label list (CR_LABEL_READ_EMPTY, nothing posted) | 1 | 1 (carried forward) |
| Unreadable (CentralReach HTTP 404) | 34 | 34 (carried forward, NOT PROVEN) |
| **Cases whose add / remove set differs from the first list** | | **31** |

The total does not move: every Case that changed under the old rules still changes. 31 Cases change differently: one label fewer is added (Active Client).

## What differs from the first list (31 Cases)

**One rule causes all 31: an IA stage with `case_status` Warm sends no main label** (Zeke 12/09, Q2 a; `MAIN_LABEL_BY_STAGE_GROUP.ia`). Under the old rules these Cases were sent Active Client from their Warm `case_status`. Now Active Client is not added. None of the 31 holds Active Client or In-Active Client today, so nothing new is removed. Each still changes (Active Client IA, the IA stage label, Home and so on are still added), so none drops out of the list.

| Stage | Cases | Before | Now |
|---|---|---|---|
| IA - in Process | 28 | Active Client added | Active Client not added |
| Initial Assessment | 1 | same | same |
| Pending IA Auth | 1 | same | same |
| IA Complete | 1 | same | same |

After the first run these 31 clients hold Active Client IA and their IA stage label, and neither Active Client nor In-Active Client. That is the 12/09 rule as written (Q2 a); worth showing Sara, since the first list told her these clients would gain Active Client.

HubSpot deal / CentralReach client of the 31: 57939067260 / 5361905, 61205722413 / 5381879, 62045131154 / 5382845, 62444287024 / 5359976, 62450990632 / 5384979, 64576787007 / 5298079, 64627508588 / 5293993, 65027151151 / 5284612, 65027227979 / 5382607, 65076754869 / 5297057, 65204353029 / 5381595, 65211165546 / 5380193, 65489564487 / 5325418, 65580526868 / 5379381, 65717901370 / 5376043, 65739652163 / 5376739, 65739714921 / 5350896, 65740018479 / 5336308, 65740135729 / 5366152, 66137827182 / 5327869, 66475869328 / 5344254, 66766268528 / 5350375, 67167654682 / 5362997, 67307186050 / 5363801, 67505114884 / 5379501, 67505174114 / 5363798, 67609860097 / 5368225, 67661183493 / 5382429, 67661783688 / 5375862, 67969981474 / 5379578, 67997091998 / 5385213. In the CSV each has `changed_since_first_list` = "yes: ...".

### Final rules that change nothing on this data

| Final rule | Cases it would touch in the 12/09 read | Why no difference |
|---|---|---|
| Active stage + Cold sends Active Client (Q1 b) | 0 | All 252 readable Cases on the seven Active stages are Warm |
| Paused + Warm sends no main label (C2 a) | 0 | All 85 readable Paused Cases are Cold; Cold still gets In-Active Client |
| IA stage + Cold sends In-Active Client (C1 b) | 0 | All 31 readable IA Cases are Warm |
| Discharged sends In-Active Client | 37 | Unchanged from 12/04 |
| No workbook row: main label follows case_status | 79 | Unchanged (as built, C3) |
| Staffing, base (All Clients), Home, state labels | all | Rules unchanged; the managed list is identical in both versions for every Case |
| Funding, Clinic, billing hold, hand-added labels | all | Not managed in either version, so never listed as added or removed |

## Main label outcome by stage group (485 readable Cases)

| Stage group | case_status | Cases | Old main label | Final main label |
|---|---|---|---|---|
| Active (seven stages, workbook rows 18-24) | Warm | 252 | Active Client | Active Client |
| IA (five stages, rows 10-15) | Warm | 31 | Active Client | none |
| Paused | Cold | 85 | In-Active Client | In-Active Client |
| Discharged | Cold | 37 | In-Active Client | In-Active Client |
| No workbook row (incl. Disqualified, Closed Lost) | Warm | 39 | Active Client | Active Client |
| No workbook row (incl. Disqualified, Closed Lost) | Cold | 40 | In-Active Client | In-Active Client |

(The empty-list Case is Ongoing / Warm: required labels identical under both rule sets.)

## By reason class (484 changed Cases; a Case can be in more than one)

| Reason class | First list | v2 |
|---|---|---|
| Main label (Active / In-Active Client added or removed) | 312 | **281** |
| - main label added | 311 | **280** |
| - main label removed | 116 | 116 |
| Stage label (added 361, removed 218) | 404 | 404 |
| Home (added) | 447 | 447 |
| Staffing (added) | 244 | 244 |
| Base label All Clients (added) | 66 | 66 |
| Other: state label (added 21, removed 4) | 25 | 25 |

## Changes by label (v2)

| Label added | v2 | First list | | Label removed | v2 | First list |
|---|---|---|---|---|---|---|
| 1052656 Home | 447 | 447 | | 1121491 Initial Assessment | 166 | 166 |
| 1121488 In-Active Client | 160 | 160 | | 1125427 Active Client | 115 | 115 |
| 1156746 Staffed 97153 | 155 | 155 | | 1052646 Ongoing | 26 | 26 |
| **1125427 Active Client** | **120** | **151** | | 1082206 IA In Process | 13 | 13 |
| 1052646 Ongoing | 116 | 116 | | 1052664 Restaffing- Paused (no BT) | 9 | 9 |
| 1052650 Paused | 82 | 82 | | 1082499 NY Client | 4 | 4 |
| 1052619 All Clients | 66 | 66 | | 1052647 Discharged | 3 | 3 |
| 1132635 Service Ready | 64 | 64 | | 1052650 Paused | 2 | 2 |
| 1156747 X 97153 | 59 | 59 | | 1132637 First three days | 1 | 1 |
| 1132640 Reasessment | 41 | 41 | | 1052663 Restaffing-BCBA Needed | 1 | 1 |
| 1052647 Discharged | 32 | 32 | | 1121488 In-Active Client | 1 | 1 |
| 1142656 Active Client IA | 31 | 31 | | 1052657 Pending IA Auth | 1 | 1 |
| 1156743 97151 Services | 30 | 30 | | | | |
| 1082206 IA In Process | 28 | 28 | | | | |
| 1052664 Restaffing- Paused (no BT) | 22 | 22 | | | | |
| 1082499 NY Client | 21 | 21 | | | | |
| 1052663 Restaffing-BCBA Needed | 6 | 6 | | | | |
| 1132637 First three days | 5 | 5 | | | | |
| 1132638 Ongoing- 2nd BT needed | 2 | 2 | | | | |
| 1052657 Pending IA Auth, 1121491 Initial Assessment, 1132634 IA Complete | 1 each | 1 each | | | | |

## Changes by stage (Client Pipeline; group = `MAIN_LABEL_BY_STAGE_GROUP` key)

| Stage | Group | Read | Changed | With an add | With a removal | Differs from first list |
|---|---|---|---|---|---|---|
| 🤖Ongoing | active | 112 | 112 | 112 | 42 | 0 |
| Paused | paused | 85 | 85 | 85 | 80 | 0 |
| 🤖Service Ready | active | 64 | 64 | 64 | 41 | 0 |
| 🤖Reassessment | active | 41 | 41 | 41 | 9 | 0 |
| Discharged | discharged | 37 | 37 | 37 | 33 | 0 |
| IA - in Process | ia | 28 | 28 | 28 | 4 | 28 |
| Closed Lost | no row | 26 | 26 | 26 | 25 | 0 |
| 🤖Restaffing- Paused-No BT | active | 22 | 22 | 22 | 12 | 0 |
| Disqualified | no row | 14 | 14 | 14 | 14 | 0 |
| 🤖Restaffing-BCBA AND BT Needed | no row | 10 | 10 | 10 | 4 | 0 |
| 🤖Service Ready w/Start Date | no row | 7 | 7 | 7 | 4 | 0 |
| 🤖Restaffing-BCBA Needed | active | 6 | 6 | 6 | 3 | 0 |
| 🤖Intake In Process | no row | 6 | 6 | 6 | 2 | 0 |
| Restaffing- Service Ready w/Start Date | no row | 6 | 6 | 6 | 4 | 0 |
| Restaffing- First Three Days | no row | 5 | 5 | 5 | 3 | 0 |
| 🤖First Three Days | active | 5 | 5 | 5 | 2 | 0 |
| Restaffing-Service Ready | no row | 4 | 4 | 4 | 3 | 0 |
| 🤖Ongoing-2nd BT Needed | active | 2 | 2 | 2 | 0 | 0 |
| 🤖Restaffing-BT to be Replaced | no row | 1 | 1 | 1 | 0 | 0 |
| Pending IA Auth, Initial Assessment, IA Complete | ia | 1 each | 1 each | 1 each | 0 | 1 each |

(The Restaffing- Paused stage reads "🤖Restaffing- Paused-No BTBT)" in HubSpot; the CSV keeps the HubSpot text.)

By group: active 252 read / 252 changed / 0 differ; ia 31 / 31 / 31; paused 85 / 85 / 0; discharged 37 / 37 / 0; no workbook row 79 / 79 / 0.

## Disqualified and Closed Lost

Neither stage has a workbook row, so under the final rules both are in the "no workbook row" group: no stage label is sent (any held stage label is removed) and the main label follows `case_status` (as built; C3 left blank by Zeke). All 40 are Cold, so all 40 get In-Active Client, exactly as in the first list. **No difference from the first list.**

| | Disqualified | Closed Lost |
|---|---|---|
| Cases read | 14 | 26 |
| `case_status` | Cold: 14 | Cold: 26 |
| Changed | 14 | 26 |
| Differs from first list | 0 | 0 |
| Added | In-Active Client 14, Home 13 | In-Active Client 26, Home 23, All Clients 1, NY Client 1 |
| Removed | Active Client 12, Initial Assessment 4, Ongoing 2, IA In Process 1 | Active Client 18, Initial Assessment 13, Paused 2, Ongoing 1, Discharged 1 |

A Disqualified or Closed Lost Case with a Warm `case_status` would get Active Client under the final rules (as built). None exists in the 12/09 read; future Cases NOT PROVEN.

## Method

1. **Inputs reused, no live call.** The first list's run saved, per Case: HubSpot deal ID, CentralReach client ID, stage ID and name, pipeline, `case_status`, state (`location`), the old required label list, and from the CentralReach read the labels added, removed and already held (held labels that were required or managed). Source: the 12/09 run's scratchpad `firstrun/results-final.json`, copied unchanged to the v2 scratchpad. Read on 2026-12-09 (morning run).
2. **Two inputs rebuilt from the saved data.** `specific_home_location` and `staffing_status` were not saved raw. Home is in the old required list exactly when the location is Child's House or More Than One Location, and a staffing label exactly when `staffing_status` equals its name, so both were rebuilt from the old required list. **Check: the HEAD c121de9 mapper, run on the rebuilt inputs, reproduces the saved old required list for 519 of 519 Cases (0 mismatches).**
3. **Final rules applied.** The working-tree `buildClientMetadata` was run per Case for `requiredLabelIds` and `managedLabelIds`. The managed list is identical to the old one for all 519 Cases, so every held label the code manages is in the saved data, and a label the code does not manage is never listed as removed.
4. **Diff,** the sender's set logic as in the first list: added = required and not held; removed = held, managed and not required; kept = required and already held. Labels the code does not manage (funding, Clinic, billing hold, hand-added) are not in the saved data and are not listed in `labels_kept`; the code leaves them in place.
5. **Reason class** per Case from the labels added or removed: main label (Active / In-Active Client), stage label (the stage-label group), staffing (staffing and retired staffing labels), Home, base label (All Clients), other (state label).
6. **Compared** each Case's v2 added / removed set with the first list's; a difference is tagged with the stage group and `case_status` rule that caused it.

Helper script (offline, no network code): `/private/tmp/claude-501/s/464340635874/scratchpad/firstrun-v2/recompute-first-run-labels-v2.mjs` (session scratchpad, under $TMPDIR), with its inputs and outputs in the same folder (IDs only).

## Live calls

| System | Calls |
|---|---|
| HubSpot production | **0** |
| CentralReach | **0** |

Everything came from the saved 12/09 read. Nothing was written to HubSpot, CentralReach, Azure or the repo code.

## NOT PROVEN and limits

- **34 unreadable clients (CentralReach HTTP 404), carried forward, not re-requested.** Their labels and what would change: NOT PROVEN; why CentralReach answered 404: NOT PROVEN. Under the final rules 30 of the 34 are IA stages with Warm, so their expected labels no longer include Active Client; the other 4 (Discharged / Cold, Reassessment / Warm, Intake Complete / Warm, Paused / Cold) expect the same labels as before. IDs are in the first list's "Not in the list" table.
- **1 empty label list,** HubSpot deal 63027773273 / CentralReach client 5208774 (🤖Ongoing, Warm), carried forward: the integration stops with CR_LABEL_READ_EMPTY and posts nothing. Its required labels are the same under both rule sets.
- **Snapshot of the 2026-12-09 read.** Stages, `case_status` and labels move daily; a fresh read just before go-live (about 32 HubSpot and 521 CentralReach calls) is needed for a current list.
- **Code not deployed.** The final rules are in the uncommitted working tree; deployed HEAD c121de9 would still produce the first list.
- Carried from the first list, unchanged: production gate settings not read; `CASE_CLIENT_ID_MISMATCH` not run per client; each added ID in today's live catalog beyond the names returned; the 4 Cases skipped by the code; labels changed by hand in the minutes before the read. All NOT PROVEN.
- Future Cases on Disqualified / Closed Lost, on an Active stage with Cold, on Paused with Warm, or on an IA stage with Cold: none in this read, so their first-run result is covered by the rules but NOT PROVEN on live data.
