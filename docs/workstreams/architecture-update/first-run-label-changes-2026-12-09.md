# First production run: CentralReach client labels that would change (read-only, 2026-12-09)

For Zeke to send to Sara before go-live. The list is in `first-run-label-changes-2026-12-09.csv` (one row per changed client). It holds IDs, stage, case_status, state and label IDs/names only. No names, dates of birth, addresses or other personal data are in either file.

## Summary

| Count | Clients |
|---|---|
| HubSpot deals read (all pipelines, not archived) | 2,986 |
| Deals with `client_id_number` filled (linked to a CentralReach client) | 523 |
| Skipped by the code's own rules: `client_id_number` not digits (CR_ID_NOT_DIGITS) | 2 |
| Skipped by the code's own rules: a Cleanup / Lost in the Shuffle stage | 2 |
| Skipped: `test_record` = true | 0 |
| **Cases checked (each a different CentralReach client)** | **519** |
| CentralReach label list read | 485 |
| **Changed (a label added or removed)** | **484** |
| Unchanged | **0** |
| Label list read but empty (the integration stops with CR_LABEL_READ_EMPTY and posts nothing) | 1 |
| **Unreadable** (CentralReach answered HTTP 404 on the label read) | **34** |

Every readable client with labels would change. Of the 484: 199 only gain labels; 285 gain and lose labels; none only lose labels.

## Method

1. HubSpot production 50317927, GET only (no search POST). The portal ID was checked before any other read. Read: the deal pipelines, then every deal (100 per page) with `dealstage`, `pipeline`, `case_status`, `location`, `specific_home_location`, `staffing_status`, `client_id_number`, `test_record`, `enter_in_central_reach`.
2. Kept the deals the update path would sync: `client_id_number` filled and digits only (the code treats a filled CR ID as linked, `clientSyncWorkflow.mjs:376-379`), not in `CASE_EXCLUDED_STAGE_IDS`, not `test_record` (`syncEligibility.mjs`).
3. For each Case, ran the repo's own `buildClientMetadata` (branch architecture-update, HEAD c121de9) to get `requiredLabelIds` and `managedLabelIds`. The rules were not copied or re-written. Staff names and owner were passed as empty; they do not affect labels.
4. CentralReach: 1 token request, 1 label catalog read (for label names), then one `GET /contacts/{id}/labels` per client with no-cache headers, about 0.35 s apart.
5. Diff, the same set logic as the sender's `labelSetToPost` (`centralReachClient.mjs:867-873`): added = required and not held; removed = held, managed and not required. Any label outside the managed list is kept and not listed.

Nothing was written to HubSpot, CentralReach, Azure or the repo. The script and raw output (IDs only) stay in the session scratchpad `firstrun/`. Partial results were saved there every 100 clients.

## Calls

| System | Calls |
|---|---|
| HubSpot production | 32 GET for the full run (1 portal check, 1 pipelines, 30 deal pages), plus 32 GET for a 3-client dry run first: 64 in all |
| CentralReach | 521 for the full run (1 token POST, 1 catalog GET, 519 label GET), plus 5 for the dry run (1 token, 1 catalog, 3 labels): **526 in all**, under the 700 cap. No 429 answers were retried beyond the counted calls |

## Changes by label (484 changed clients)

| Label added | Clients | | Label removed | Clients |
|---|---|---|---|---|
| 1052656 Home | 447 | | 1121491 Initial Assessment | 166 |
| 1121488 In-Active Client | 160 | | 1125427 Active Client | 115 |
| 1156746 Staffed 97153 | 155 | | 1052646 Ongoing | 26 |
| 1125427 Active Client | 151 | | 1082206 IA In Process | 13 |
| 1052646 Ongoing | 116 | | 1052664 Restaffing- Paused (no BT) | 9 |
| 1052650 Paused | 82 | | 1082499 NY Client | 4 |
| 1052619 All Clients | 66 | | 1052647 Discharged | 3 |
| 1132635 Service Ready | 64 | | 1052650 Paused | 2 |
| 1156747 X 97153 | 59 | | 1052657 Pending IA Auth | 1 |
| 1132640 Reasessment | 41 | | 1052663 Restaffing-BCBA Needed | 1 |
| 1052647 Discharged | 32 | | 1121488 In-Active Client | 1 |
| 1142656 Active Client IA | 31 | | 1132637 First three days | 1 |
| 1156743 97151 Services | 30 | | | |
| 1082206 IA In Process | 28 | | | |
| 1052664 Restaffing- Paused (no BT) | 22 | | | |
| 1082499 NY Client | 21 | | | |
| 1052663 Restaffing-BCBA Needed | 6 | | | |
| 1132637 First three days | 5 | | | |
| 1132638 Ongoing- 2nd BT needed | 2 | | | |
| 1052657 Pending IA Auth, 1121491 Initial Assessment, 1132634 IA Complete | 1 each | | | |

### By reason (a client can be in more than one)

| Reason | Clients |
|---|---|
| Home added (`specific_home_location` is Child's House or More Than One Location; no client holds Home today) | 447 |
| Stage label added (stage now has a workbook label) | 361 |
| Staffing label added (`staffing_status` equals a label name) | 244 |
| Stale stage label removed (a stage label the current stage does not call for) | 218 |
| Main label added where the client held neither Active nor In-Active Client | 196 |
| Active Client swapped for In-Active Client (Cold, or Paused / Discharged) | 114 |
| All Clients added (missing today) | 66 |
| State label added / removed | 21 / 4 |
| Home removed / staffing removed / retired staffing removed | 0 / 0 / 0 |

## Changes by stage (Client Pipeline; all 519 Cases are in it)

| Stage | Read | Changed | With an add | With a removal |
|---|---|---|---|---|
| 🤖Ongoing | 112 | 112 | 112 | 42 |
| Paused | 85 | 85 | 85 | 80 |
| 🤖Service Ready | 64 | 64 | 64 | 41 |
| 🤖Reassessment | 41 | 41 | 41 | 9 |
| Discharged | 37 | 37 | 37 | 33 |
| IA - in Process | 28 | 28 | 28 | 4 |
| Closed Lost | 26 | 26 | 26 | 25 |
| 🤖Restaffing- Paused-No BT | 22 | 22 | 22 | 12 |
| Disqualified | 14 | 14 | 14 | 14 |
| 🤖Restaffing-BCBA AND BT Needed | 10 | 10 | 10 | 4 |
| 🤖Service Ready w/Start Date | 7 | 7 | 7 | 4 |
| 🤖Restaffing-BCBA Needed | 6 | 6 | 6 | 3 |
| 🤖Intake In Process | 6 | 6 | 6 | 2 |
| Restaffing- Service Ready w/Start Date | 6 | 6 | 6 | 4 |
| Restaffing- First Three Days | 5 | 5 | 5 | 3 |
| 🤖First Three Days | 5 | 5 | 5 | 2 |
| Restaffing-Service Ready | 4 | 4 | 4 | 3 |
| 🤖Ongoing-2nd BT Needed | 2 | 2 | 2 | 0 |
| 🤖Restaffing-BT to be Replaced, Pending IA Auth, Initial Assessment, IA Complete | 1 each | 1 each | 1 each | 0 |

(Stage names as HubSpot shows them; the Restaffing- Paused stage label in HubSpot reads "🤖Restaffing- Paused-No BTBT)".)

## Disqualified and Closed Lost (called out separately)

Neither stage is in the code's stage table, so the client gets the main label only and loses any stage label (`caseStageLabels.mjs` no-row branch).

| | Disqualified | Closed Lost |
|---|---|---|
| Cases read | 14 | 26 |
| `case_status` | Cold: 14 | Cold: 26 |
| Changed | 14 | 26 |
| Added | In-Active Client 14, Home 13 | In-Active Client 26, Home 23, All Clients 1, NY Client 1 |
| Removed | Active Client 12, Initial Assessment 4, Ongoing 2, IA In Process 1 | Active Client 18, Initial Assessment 13, Paused 2, Ongoing 1, Discharged 1 |

All 40 are Cold today, so the 12/04 open point "that these Cases are always Cold" holds for today's data (PASS for 2026-12-09; future Cases NOT PROVEN).

## Other observations

- `case_status` is filled on all 519 Cases (no blank-status rule applied), and no Case gave a case_status/stage mismatch warning.
- State: 474 New York, 6 Colorado, 4 blank (`location` blank: NY Client is removed from 3 of those clients).
- No CentralReach client ID is used by more than one Case.

## Not in the list (IDs only, for follow-up)

**Unreadable, HTTP 404 on `GET /contacts/{id}/labels` (34).** Why CentralReach answered 404 is NOT PROVEN. 33 of the 34 IDs are in the 5,389,000 to 5,413,000 range (clients made recently), and one ID has 8 digits (48610048), which reads as a typo in HubSpot. One possibility, unchecked: the API user was connected to all contacts on 2026-11-23, and contacts made later are not connected. Stages: Initial Assessment 22, IA - in Process 8, Discharged 1, Reassessment 1, Intake Complete 1, Paused 1.

| HubSpot deal | CR client | Stage | case_status |
|---|---|---|---|
| 52824206873 | 4788659 | Discharged | Cold |
| 58025345977 | 48610048 | 🤖Reassessment | Warm |
| 60273525619 | 5389419 | IA - in Process | Warm |
| 60349801276 | 5405888 | Initial Assessment | Warm |
| 60352883813 | 5412263 | ‼️Intake Complete | Warm |
| 63222521262 | 5392988 | IA - in Process | Warm |
| 63925489465 | 5403582 | Initial Assessment | Warm |
| 65168431363 | 5398873 | Initial Assessment | Warm |
| 65489651620 | 5389621 | Paused | Cold |
| 65717812033 | 5392915 | IA - in Process | Warm |
| 65739604650 | 5400313 | IA - in Process | Warm |
| 65739621796 | 5393960 | IA - in Process | Warm |
| 65739916341 | 5393777 | Initial Assessment | Warm |
| 65791371642 | 5389482 | IA - in Process | Warm |
| 65887343215 | 5400446 | Initial Assessment | Warm |
| 65888687275 | 5397202 | Initial Assessment | Warm |
| 65908254122 | 5391204 | Initial Assessment | Warm |
| 66021673375 | 5394289 | Initial Assessment | Warm |
| 66138200901 | 5406549 | Initial Assessment | Warm |
| 66268821514 | 5403652 | Initial Assessment | Warm |
| 66277978141 | 5403311 | Initial Assessment | Warm |
| 66278223795 | 5393552 | IA - in Process | Warm |
| 66467697800 | 5393384 | IA - in Process | Warm |
| 66766322460 | 5393861 | Initial Assessment | Warm |
| 67424086901 | 5404006 | Initial Assessment | Warm |
| 67436893348 | 5405381 | Initial Assessment | Warm |
| 67602248546 | 5402908 | Initial Assessment | Warm |
| 67660690571 | 5404438 | Initial Assessment | Warm |
| 67661372050 | 5405072 | Initial Assessment | Warm |
| 67969941605 | 5405458 | Initial Assessment | Warm |
| 68559090034 | 5404279 | Initial Assessment | Warm |
| 68715635321 | 5403589 | Initial Assessment | Warm |
| 68718846721 | 5408117 | Initial Assessment | Warm |
| 68961007219 | 5408836 | Initial Assessment | Warm |

**Empty label list (1):** HubSpot deal 63027773273, CR client 5208774, 🤖Ongoing, Warm. The integration would stop with CR_LABEL_READ_EMPTY and post nothing (`centralReachClient.mjs:1062-1068`).

**Skipped by the code (4):** 2 Cases with a non-digit `client_id_number` and 2 in an excluded Cleanup stage. Not listed by ID here; in the scratchpad output.

## Limits and NOT PROVEN

- A snapshot of 2026-12-09. Stages and labels move daily; run it again just before go-live (about 32 HubSpot and 521 CentralReach calls).
- Production gate settings: if production sets a record gate or an update-path gate property (`SYNC_RECORD_GATE_PROPERTY` / path gates), Cases without it would not sync. The production setting was not read: NOT PROVEN. This list assumes no gate beyond the code's built-in rules.
- The `CASE_CLIENT_ID_MISMATCH` check (HubSpot CR ID vs the CentralReach client found for the Case) was not run; a Case that fails it would sync nothing. NOT PROVEN per client.
- The sender also checks every ID to post against the live catalog (row L.1); not run per client. All added IDs are in the code's sendable list; that each is in today's catalog is NOT PROVEN beyond the names returned by the catalog read.
- Labels are read about 2 minutes behind writes in CentralReach (11/20 test); a label changed by hand in the last minutes before this read may not show.
- The 34 unreadable clients: what their labels are and what would change is NOT PROVEN.
- "First run" here means the first sync of each linked Case under the current code. When each Case first syncs (webhook, poller or daily sweep) is not part of this list.
