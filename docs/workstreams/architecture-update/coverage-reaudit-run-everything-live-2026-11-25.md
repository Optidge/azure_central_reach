# Coverage re-audit: run everything live (2026-11-25)

## 1. Summary

Zeke, 2026-11-25: "I expect every line that can run in the sandbox to be run live, with exceptions only where it is physically impossible." This re-audit re-judged every guide-requirement line that was not proven by a live row on the new build, against the code under `src/` and the scripts under `scripts/sandbox/`. It was done offline: no HubSpot, CentralReach or Azure call, no script run, nothing under `src/` edited, no SSN read or written, and no row writes an SSN-like value or touches HubSpot production 50317927.

**Result.** 122 lines changed class: 112 move to COVERED on live rows, 8 to RETIRED, 1 to DEFERRED and 1 from PRODUCTION-ONLY to BLOCKED. The 45 old-build cells now cite rows that run on the new build. 252 lines stay exceptions, each with one named reason (section 4). That exception table is what Zeke approves.

| Class | Before | After | Change |
|---|---|---|---|
| COVERED | 900 | **1012** | +112 |
| OFFLINE-ONLY | 156 | **59** | −97 (90 to COVERED, 7 to RETIRED) |
| PRODUCTION-ONLY | 33 | **32** | −1 (TRG-298 to BLOCKED: runnable once item 19 is built) |
| PHASE-TWO | 20 | **14** | −6 (to COVERED: hand-link / unlink legs run in the sandbox) |
| DEFERRED | 23 | **24** | +1 (GC-059: item 13 after phase one) |
| RETIRED | 108 | **116** | +8 (7 Contact fan-out lines, CLB-050) |
| DOCUMENTATION | 7 | **7** | 0 |
| BLOCKED | 35 | **18** | −17 (16 to COVERED, CLB-050 to RETIRED, GC-059 to DEFERRED; +TRG-298) |
| ACCEPTED-UNTESTED, GAP-OPEN | 0 | 0 | 0 |
| **Total** | **1282** | **1282** | |

Counted by script from the ledger rows after the edit. Files edited:
- `sandbox-coverage-ledger-2026-11-24.md`: classes, cells, the BLOCKED table, the named-exception lists, the totals and the gap statement. Each changed line carries "[reaudit-live 2026-11-25]".
- `sandbox-test-matrix.md`: the new section "Rows added by the run-everything-live re-audit (2026-11-25)", plus two notes in the offline table.
- `sandbox-rounds/retest-run-sheet-2026-11-24.md`: the header, P-5, P-10, P-17, the new P-22 to P-27, S0 item 9 (the R6-2 gate), section 5b and the totals.

**New run totals (whole retest):**

| Measure | Before | After |
|---|---|---|
| Pushes | 33 | **about 64** |
| New CentralReach test records | 18 | **23** (LV-26, LV-29, LV-30, LV-32a, LV-32b); 28 to inactivate at S13 |
| CentralReach calls | about 1,935 | **about 2,510** (range 2,100 to 2,900) |
| Hands-on hours | about 12.25 | **about 26** |
| Calendar days | 2 | **3** |
| Zeke at-step actions added | — | about 12 Azure setting writes, 4 HubSpot sandbox schema or app changes (one with 5 archive windows), about 10 CentralReach screen edits on test records, 2 runs of his own scripts (PT-1, PT-2), the R6-2 hand edit |

## 2. Zeke's answers of 2026-11-25, applied

His words are quoted exactly.

| # | His answer | Applied as |
|---|---|---|
| 1 | Conventions: "once per line, and per state or per path only where the rule actually reads the state or the path differs." | Option (a) kept, so option (b) is not priced in detail (section 6). Four lines read the state and now name their own per-state rows: CASE-058, CASE-124, CLB-063, CLB-064 (LV-39, LV-40, R3-8). No "path n/a" cell was found where the path changes the rule (section 6). |
| 2 | New Mexico / Virginia: "not a requirement today" | The 12 NM / VA DEFERRED lines stay exceptions with the reason "not a requirement today (Zeke 2026-11-25)". This is his ruling, not a physical limit; they are listed on their own in section 4. The NM / VA skip behaviour (no label, warning) still runs live in BL3, TL2, R2-22 and R3-12. |
| 3 | Pay types (NL-f): "yes" | New rows: PT-1 (a read-only script over the 10 employees named in `batch4-verification-2026-11-25.md`, run by Zeke, names only), PT-2 (the send-back test on 5338681, about 16 calls) and PT-3 (the same lists echoed by the deployed pipeline on 5384530 at S2, so the proof is not only a script). |
| 4 | JSON logging (item 13, GC-059): built after phase one | GC-059 moves BLOCKED → DEFERRED, with the reason "not built in phase one". |
| 5 | SSN: not mapped, not included | No SSN question is added. The SSN guard rows (UW-3, N1-SSN) stay. PT-1's script must never inspect, keep or print `ssn`. |
| 6 | The three creates workflows exist and are ON (1936103707 Case, 1936137336 BCBA, 1936103012 BT/RBT). They enrol records created on or after 2026-11-26 (America/New_York). BCBA and BT/RBT enrol on Entered = "Yes" only. | TRG-084 BLOCKED → COVERED by LV-41. Run-sheet impact is in section 7. |
| 7 | "the end-to-end test must run the actual production code path, not test code" | Every row whose proof is not the deployed build's own behaviour, read back from CentralReach or HubSpot, is marked in section 8. No COVERED line rests on an offline test alone: a script found no COVERED line whose cells cite only a test file. |

## 3. Lines moved to live rows (122)

"Rows" = the ledger's NY cell after the edit. The matrix holds each row's record, step, who and expected result. "Conditional" means the line runs live only if a check at the step passes. If the check fails, the line goes back to OFFLINE-ONLY with the named reason (the list follows the table).

| Line | Was | Now | Rows | Conditional |
|---|---|---|---|---|
| OBJ-033 | OFFLINE-ONLY | COVERED | K1, LV-24 |  |
| OBJ-035 | OFFLINE-ONLY | COVERED | K1, X02-5 |  |
| API-003 | OFFLINE-ONLY | COVERED | LV-07 | yes |
| API-033 | BLOCKED | COVERED | S8-3, S8-3c |  |
| STF-018 | OFFLINE-ONLY | COVERED | LV-05 |  |
| STF-084 | OFFLINE-ONLY | COVERED | LV-08 |  |
| STF-085 | OFFLINE-ONLY | COVERED | LV-06 |  |
| CASE-005 | OFFLINE-ONLY | COVERED | U-01, LV-12 |  |
| CASE-012 | OFFLINE-ONLY | COVERED | LV-13 | yes |
| CASE-028 | OFFLINE-ONLY | COVERED | LV-14 |  |
| CASE-029 | OFFLINE-ONLY | COVERED | LV-15 |  |
| CASE-030 | OFFLINE-ONLY | COVERED | LV-16 |  |
| CASE-040 | OFFLINE-ONLY | COVERED | LV-17 |  |
| CASE-045 | OFFLINE-ONLY | COVERED | LV-18 | yes |
| CASE-050 | OFFLINE-ONLY | COVERED | LV-18 | yes |
| CASE-089 | OFFLINE-ONLY | COVERED | LV-05 |  |
| CASE-090 | OFFLINE-ONLY | COVERED | LV-05 |  |
| CASE-091 | OFFLINE-ONLY | COVERED | LV-19, LV-08 |  |
| CASE-112 | OFFLINE-ONLY | COVERED | LV-18 | yes |
| CASE-125 | OFFLINE-ONLY | COVERED | LV-21 |  |
| CASE-126 | OFFLINE-ONLY | COVERED | LV-21 |  |
| CASE-135 | OFFLINE-ONLY | COVERED | LV-23 | yes |
| CASE-141 | OFFLINE-ONLY | COVERED | LV-22 |  |
| CASE-152 | OFFLINE-ONLY | COVERED | LV-22 |  |
| CASE-174 | OFFLINE-ONLY | COVERED | K1, LV-24 |  |
| CASE-175 | OFFLINE-ONLY | RETIRED | — |  |
| CASE-176 | OFFLINE-ONLY | RETIRED | — |  |
| CASE-182 | OFFLINE-ONLY | RETIRED | — |  |
| CASE-183 | OFFLINE-ONLY | RETIRED | — |  |
| CASE-185 | OFFLINE-ONLY | COVERED | LV-24 |  |
| CASE-198 | BLOCKED | COVERED | S8-3, S8-3c, BR14 |  |
| CASE-203 | OFFLINE-ONLY | COVERED | LV-09 |  |
| BCBA-014 | OFFLINE-ONLY | COVERED | LV-25 |  |
| BCBA-024 | OFFLINE-ONLY | COVERED | R2-2, R3b-2, R1c-2, R3-3, R2b-2, R1b-2 |  |
| BCBA-039 | OFFLINE-ONLY | COVERED | LV-12 | yes |
| BCBA-040 | OFFLINE-ONLY | COVERED | LV-12 | yes |
| BCBA-043 | OFFLINE-ONLY | COVERED | LV-10 |  |
| BCBA-045 | PHASE-TWO | COVERED | LV-10 |  |
| BCBA-046 | PHASE-TWO | COVERED | LV-10 |  |
| BCBA-047 | OFFLINE-ONLY | COVERED | LV-11 |  |
| BCBA-048 | OFFLINE-ONLY | COVERED | LV-26 |  |
| BCBA-071 | OFFLINE-ONLY | COVERED | LV-10 |  |
| BCBA-079 | OFFLINE-ONLY | COVERED | LV-17 |  |
| BCBA-093 | OFFLINE-ONLY | COVERED | LV-27 |  |
| BCBA-098 | OFFLINE-ONLY | COVERED | LV-18 | yes |
| BCBA-102 | OFFLINE-ONLY | COVERED | LV-18 |  |
| BCBA-110 | OFFLINE-ONLY | COVERED | LV-18 |  |
| BCBA-111 | OFFLINE-ONLY | COVERED | LV-19 | yes |
| BCBA-120 | OFFLINE-ONLY | COVERED | LV-19 | yes |
| BCBA-142 | OFFLINE-ONLY | COVERED | LV-23 |  |
| BCBA-144 | OFFLINE-ONLY | COVERED | LV-23 |  |
| BCBA-145 | OFFLINE-ONLY | COVERED | LV-19 |  |
| BCBA-151 | OFFLINE-ONLY | COVERED | LV-28 |  |
| BCBA-152 | OFFLINE-ONLY | COVERED | G-9 |  |
| BT-026 | OFFLINE-ONLY | COVERED | LV-10 |  |
| BT-027 | OFFLINE-ONLY | COVERED | LV-11 |  |
| BT-028 | OFFLINE-ONLY | COVERED | LV-26 |  |
| BT-030 | OFFLINE-ONLY | COVERED | LV-29 |  |
| BT-031 | PHASE-TWO | COVERED | LV-10, LV-45, LV-15 |  |
| BT-041 | OFFLINE-ONLY | COVERED | LV-30 | yes |
| BT-049 | OFFLINE-ONLY | COVERED | LV-17 |  |
| BT-078 | OFFLINE-ONLY | COVERED | LV-18 | yes |
| BT-084 | OFFLINE-ONLY | COVERED | LV-18 |  |
| BT-085 | OFFLINE-ONLY | COVERED | LV-19 | yes |
| BT-088 | OFFLINE-ONLY | COVERED | LV-18 | yes |
| BT-106 | OFFLINE-ONLY | COVERED | LV-31 |  |
| BT-111 | OFFLINE-ONLY | COVERED | LV-32 |  |
| BT-112 | OFFLINE-ONLY | COVERED | LV-32 |  |
| BT-113 | OFFLINE-ONLY | COVERED | LV-27 |  |
| BT-133 | OFFLINE-ONLY | COVERED | LV-25 |  |
| BT-137 | OFFLINE-ONLY | COVERED | LV-33 |  |
| BT-138 | BLOCKED | COVERED | S8-3 |  |
| BT-139 | OFFLINE-ONLY | COVERED | G-9 |  |
| BT-155 | OFFLINE-ONLY | COVERED | LV-19 | yes |
| CLB-015 | OFFLINE-ONLY | COVERED | LV-34 | yes |
| CLB-028 | OFFLINE-ONLY | COVERED | R1F-5, R1c-1 |  |
| CLB-039 | BLOCKED | COVERED | S4 hand-set (R2, R3 Cases), X07b-3b |  |
| CLB-050 | BLOCKED | RETIRED | — |  |
| CLB-120 | OFFLINE-ONLY | COVERED | S8-3c |  |
| CLB-132 | OFFLINE-ONLY | COVERED | LV-03 |  |
| CLB-158 | OFFLINE-ONLY | COVERED | S8-3, S8-3c |  |
| CLB-159 | OFFLINE-ONLY | COVERED | S8-3, S8-3c |  |
| CLB-160 | OFFLINE-ONLY | COVERED | LV-04 |  |
| LBL-036 | OFFLINE-ONLY | COVERED | LV-23 |  |
| LBL-044 | OFFLINE-ONLY | COVERED | BL4, BL6, B10 |  |
| LBL-069 | OFFLINE-ONLY | COVERED | TL3, U-21b |  |
| LBL-079 | OFFLINE-ONLY | COVERED | LV-03 |  |
| LBL-080 | OFFLINE-ONLY | RETIRED | — |  |
| LBL-082 | BLOCKED | COVERED | U-46 |  |
| TRG-062 | OFFLINE-ONLY | COVERED | LV-12 |  |
| TRG-068 | OFFLINE-ONLY | COVERED | LV-10 |  |
| TRG-070 | OFFLINE-ONLY | COVERED | LV-10 |  |
| TRG-071 | OFFLINE-ONLY | COVERED | LV-26 |  |
| TRG-072 | PHASE-TWO | COVERED | LV-10 |  |
| TRG-077 | OFFLINE-ONLY | COVERED | LV-09 |  |
| TRG-081 | OFFLINE-ONLY | COVERED | LV-35 |  |
| TRG-082 | OFFLINE-ONLY | COVERED | LV-35 |  |
| TRG-084 | BLOCKED | COVERED | LV-41 |  |
| TRG-104 | PHASE-TWO | COVERED | LV-10 |  |
| TRG-128 | OFFLINE-ONLY | RETIRED | — |  |
| TRG-129 | OFFLINE-ONLY | COVERED | LV-25 |  |
| TRG-146 | OFFLINE-ONLY | COVERED | LV-24 |  |
| TRG-161 | BLOCKED | COVERED | S4 hand-set (R2, R3 Cases), X07b-3b |  |
| TRG-171 | BLOCKED | COVERED | S8-3 |  |
| TRG-202 | BLOCKED | COVERED | S4 hand-set (R2, R3 Cases), X07b-3b |  |
| TRG-263 | OFFLINE-ONLY | RETIRED | — |  |
| TRG-274 | BLOCKED | COVERED | S4 hand-set (R2, R3 Cases), X07b-3b |  |
| TRG-285 | BLOCKED | COVERED | S11 |  |
| TRG-288 | PHASE-TWO | COVERED | LV-45 |  |
| TRG-294 | OFFLINE-ONLY | COVERED | LV-36 |  |
| TRG-295 | BLOCKED | COVERED | S8-3 |  |
| TRG-296 | BLOCKED | COVERED | S8-3 |  |
| TRG-297 | OFFLINE-ONLY | COVERED | LV-04 |  |
| TRG-298 | PRODUCTION-ONLY | BLOCKED | — |  |
| TRG-305 | OFFLINE-ONLY | COVERED | LV-10 |  |
| TRG-309 | OFFLINE-ONLY | COVERED | LV-37 |  |
| TRG-312 | OFFLINE-ONLY | COVERED | LV-08 |  |
| TRG-321 | BLOCKED | COVERED | S8-3 |  |
| TRG-323 | BLOCKED | COVERED | LV-42 |  |
| TRG-330 | BLOCKED | COVERED | S8-3 |  |
| TRG-333 | OFFLINE-ONLY | COVERED | LV-38 |  |
| GC-059 | BLOCKED | DEFERRED | — |  |
**Conditional lines (21), each with its fallback reason:**
- Archive allowed: BCBA-111, BCBA-120, BCBA-145, BT-085, BT-155, CASE-091 (missing-key leg). If HubSpot refuses to archive a property that a workflow or list uses: P4, the key cannot be removed.
- HubSpot can hold the value (P-22 read): CASE-045, BCBA-098, BT-088 (an unreadable gender option exists), CASE-050 (HubSpot accepts an email that `readEmail` rejects), CASE-112 (the hours input is text), BT-078 (the BT/RBT email mirror does not refill the record), CASE-135 (the clinical copies exist and can be found). Fallback: P3 or P4.
- The CentralReach screen allows a blank External System ID: BCBA-039, BCBA-040. Fallback: P2.
- HubSpot applies a validation rule to private-app writes: BT-041. Fallback: P2-type (a HubSpot rejection cannot be induced).
- The API can clear the property: CASE-012, CLB-015. Fallback: P3.
- The burst uses the function app's own token: API-003. Zeke runs it if the tester's token belongs to another app; this is not a fallback.
- A label POST read-back is unconfirmed at the create: BCBA-152, BT-139 (stop rule 6 expects this). Fallback: P2.

**Main techniques** (the matrix has the details):
- **Unlink in HubSpot, re-run** (LV-09, LV-10, LV-11). The script clears the HubSpot CR ID on a test record, so the record-ID and Workday-ID lookups meet a CentralReach record with no HubSpot holder. This replaces the X07a-10 design, which could not give that outcome. It needs no record outside the test set.
- **CentralReach screen edits on test records** (S8-3c, LV-03, LV-04, LV-12). Labels are removed so the label read comes back empty, or the External System ID is changed. In particular, all labels removed before the 08:00 UTC sweep makes the sweep run fail temporarily, which the earlier plan said could not be done. That proves the item 20 cap live (CLB-160, TRG-297).
- **Forced settings or schema in the sandbox** (LV-05, LV-07, LV-08, LV-16, LV-19, LV-25, LV-26, LV-28, LV-30, LV-35). The deployed code runs; only a sandbox setting is changed for one window, then restored.

## 4. Lines that stay exceptions (Zeke approves this table)

Reason codes:
- **P1** Production only: a production object or association ID, a production portal guard, a production workflow, scope or data, or a production population. The sandbox does not hold it, and hard stop 2 bars pointing the sandbox app at portal 50317927.
- **P2** A CentralReach failure that cannot be made to happen on one test record: a 5xx, a timeout or a 400 / 409 on a chosen call, a lost create answer after CentralReach applied the create, a label POST never confirmed, or a read missing a key. CentralReach has no sandbox and offers no fault injection, and the integration calls it directly. Making one happen would need a new man-in-the-middle proxy holding the CentralReach credentials and PHI.
- **P3** A value the HubSpot field type will not store, such as a date picker or a dropdown with no such option. Live proof would need the sandbox property's type changed away from production, which production can never have either.
- **P4** Nothing to observe: the property is archived or absent, or a read has no CentralReach target. App Insights logs no request bodies or property lists, so an absent read cannot be seen.
- **P5** Cannot arise from any input: the base labels are always required, so the label set is never empty.
- **P6** Needs United Care's answer; the behaviour is not defined.
- **P7** Needs a change to CentralReach's shared label catalog. It is production-wide (CentralReach has no sandbox) and would touch real records.
- **Z1** Not a requirement today (Zeke 2026-11-25, New Mexico / Virginia). This is his ruling, not a physical limit.
- **Z2** Not built in phase one, by decision.
- **N1** No integration behaviour to run: a reference ID no code reads, an optional item, a scope statement, or a repo tool.

### 4a. OFFLINE-ONLY (59): each line has its offline test, named in the ledger

| Line(s) | Reason | Why, in one line |
|---|---|---|
| OBJ-017, OBJ-019, OBJ-023, OBJ-025 | P1 | Production BCBA / BT/RBT object IDs and paths (`2-48354212`, `2-48354559`); the sandbox holds its own. |
| STF-007, STF-010, STF-020, STF-023, STF-026, STF-029, STF-032, STF-033, STF-036, STF-039, STF-041, STF-043, STF-045, STF-047, STF-050, STF-058, STF-061, STF-064, STF-066, STF-068, STF-070 | P1 | Production association type IDs (82, 86, 145, 234, 236, 135, 288, 286, 80, 153, 20, 76, 143, 131, 166, 74, 164, 64, 151) and the production read path. The sandbox IDs are proven by the role rows. |
| BCBA-012, TRG-079, TRG-080 | P1 | The production guard acts only when `HUBSPOT_PORTAL_ID` = 50317927; the sandbox app is never given it (hard stop 2). |
| BCBA-185 | P1 | The sandbox has no sensitive-property tier. |
| CASE-066 | P2 | CentralReach answering a client read without a core key, or with another contact ID. |
| CASE-204, BCBA-049, BT-029 | P2 | A create CentralReach applied but whose answer was lost (needs the response dropped after delivery). |
| BCBA-150, BT-154, TRG-301 | P2 | CentralReach answering 400 / 409 on an employee create with valid input. |
| CLB-122 | P2 | A label POST that CentralReach never confirms on read-back. |
| CLB-150 | P2 | A 400 on a label POST whose set is valid and in the catalog. |
| CLB-157 | P2 | A timeout or 5xx on the label POST only, after the earlier calls of the same run succeeded. |
| CASE-013, CASE-121 | P3 | Case dates are HubSpot date pickers (YYYY-MM-DD only). If P-22 shows `phi__policy_holder_dob` is text, that leg of CASE-121 runs in LV-18. |
| API-035, CASE-162 | P4 | The 34 "Prior" fields are archived: no value can be set and no CentralReach target exists. |
| BCBA-143 | P4 | The archived `gender` cannot hold a decoy. |
| BCBA-057 | P4 | The property does not exist on the BCBA. |
| BCBA-056, BT-052, TRG-020, TRG-038 | P4 | Entered-in-Workday properties have no CentralReach target, and the HubSpot request list is not logged, so "not read" cannot be seen. |
| BCBA-096 | P4 | `full_name` equals first + last, so sending it or not shows no difference in CentralReach. |
| CASE-003 | P4 | The client ContactForm is the same value on create and update, and request bodies are not logged, so a re-send cannot be seen. The employee twins (BCBA-093, BT-113) run live in LV-27. |
| CLB-112, LBL-071 | P5 | The base labels are always required, so an empty set cannot be built. |
| CLB-113, CLB-123, LBL-072 | P7 | A required or held label missing from CentralReach's catalog needs a label deleted from the shared production catalog. The "outside the sendable list" branch cannot arise (P5): the required set is built from the sendable list. |
| TRG-273 | N1 | Guide L1238 states that execution windows, retries and the like are "not asserted": there is no required behaviour. |
| TRG-282 | N1 | History Log reuse is not built (optional). The "never writes it" half is TRG-333, now live (LV-38). |
| GC-102 | N1 | `check-triggers.mjs` is a repo tool, not part of the deployed integration (decision 51). |

### 4b. PRODUCTION-ONLY (32): all 33 were checked (step 4)

| Line(s) | Reason | Note |
|---|---|---|
| API-002, API-012, CASE-047, API-036 | P1 | Production private app token and scopes; the sandbox has no sensitive tier. API-036's "code makes no schema or owners call" half would be visible only if App Insights dependency telemetry recorded HubSpot URLs. This is not assumed, so the line stays. |
| SBX-002, SBX-004, TRG-117, BCBA-001, BT-156 | P1 | Production IDs, association limits and routing. |
| STF-087, CASE-072, CASE-169, CASE-170, BCBA-160, BCBA-163, BT-064, TRG-132, TRG-135, TRG-137, TRG-210, TRG-224, TRG-236, TRG-272, TRG-284 | P1 | Production workflow configuration; the sandbox equivalents are proven by the trigger rows (X07b-1, X07b-2, U-21, U-36). |
| CASE-092, BCBA-081, BCBA-181 | P1 | Production data fixes and property facts. |
| CLB-051, TRG-086 | P1 | Production data reads. Read-only production reads are allowed now (hard stop 2), so these two can be done before cutover. They are still not sandbox runs. |
| TRG-094, TRG-307 | P1 | Production go-live conditions. |
| N1-SSN | P1 | The production SSN read format; the SSN guard rows stay (Zeke 2026-11-25). |
| ~~TRG-298~~ | moved | **Can run in the sandbox:** the daily CR-call KQL and alert (item 19) can be built on the sandbox App Insights and fired with a test threshold (LV-46). Now BLOCKED until item 19 is built. |

### 4c. PHASE-TWO (14)

| Line(s) | Reason |
|---|---|
| CASE-025, CASE-032, CASE-208, TRG-063, TRG-165, TRG-087 | P1: the 475 / 122 / 74 existing production Cases and their Client IDs; the review is production data. |
| BCBA-051, BCBA-053, BT-142, BT-144 | P1: named production records with shared or malformed Workday or External System IDs. |
| BCBA-063, BCBA-178, BT-035, BT-036 | P1: the go-live review of production employees already in CentralReach (264 checklist ticks, 181 name / email matches, 6 hand-linked). |

Moved to live rows: BCBA-045, TRG-072, TRG-104 (LV-10 b, S7, phase one); BCBA-046, BT-031 (LV-10 c, LV-45, S12); TRG-288 (LV-45, S12).

### 4d. DEFERRED (24)

| Line(s) | Reason |
|---|---|
| BCBA-L03, BCBA-L07, BCBA-196, BT-120, BT-121, CLB-067, CLB-068, LBL-006, LBL-007, LBL-050, LBL-051, TRG-192 | **Z1: not a requirement today (Zeke 2026-11-25).** For the record, the sandbox could hold NM / VA employees (R2-22, R3-12 add the options; the mailing-state reader takes all 50 states). It cannot hold an NM / VA Case: there is no Case `location` option. |
| OBJ-036, OBJ-037, STF-054, STF-056, STF-072, STF-073, STF-079 | N1: reference IDs or an optional item that no code reads. |
| CLB-073, CLB-074 | P3: there is no HubSpot School / Clinic option to set. Hand-added School is kept live in R1F-5. |
| CLB-118, LBL-084 | Z2: item 21 (label-only retry) is not built (dated "before the existing-records phase"). |
| GC-059 | Z2: item 13, built after phase one (Zeke 2026-11-25). |

### 4e. BLOCKED (18): not exceptions, but open until their owner acts

| Line(s) | Cause | Runnable once |
|---|---|---|
| BCBA-058, BCBA-059, BCBA-112, BCBA-194, BT-086, BT-143, BT-146, TRG-019, TRG-065 | P6: United Care's answer (sent via Danny) | never as written; the built behaviour stands meanwhile |
| BT-153, TRG-168, TRG-169a, TRG-169b, TRG-169c, TRG-170 | N6 views not built (P-12) | Zeke builds them; U-40 / BR15 in S7 |
| BT-151 | P-7 enrolment | Zeke fixes it; R3-8 |
| TRG-298 | item 19 not built | Zeke builds the KQL and alert; LV-46 |
| TRG-322 | O-HS-JOURNAL research decision | Zeke decides (or "after cutover") |

### 4f. RETIRED (116) and DOCUMENTATION (7)

**RETIRED: 16 of 116 spot-checked** (OBJ-016, API-029, STF-012, CASE-067, CASE-109, BCBA-099, BCBA-174, BT-007, CLB-002, CLB-024, CLB-081, CLB-099, TRG-074, TRG-142, TRG-222, TRG-299). Each describes behaviour a later decision replaced. The replacing behaviour has its own COVERED line, and "never sent" checks ride CL5, R1F-5 and similar rows. No RETIRED line can run in the sandbox: running it would test behaviour that is not built. Added: CASE-175, CASE-176, CASE-182, CASE-183, TRG-128, TRG-263, LBL-080. These are the Contact fan-out route, superseded by Zeke's 2026-11-25 "1 yes" (O-21: no Contact workflow). The fan-out code cannot be reached without a Contact webhook. The statements that still hold without it run live instead (CASE-174, CASE-185, TRG-146, OBJ-033, OBJ-035). Also added: CLB-050, retired by batch 4 question 29.

**DOCUMENTATION: all 7 checked** (RD-002, RD-003, RD-004, BCBA-060, BT-145, LBL-009, TRG-001). Reading conventions, an answered question and guide-text conflicts. None has behaviour.

### 4g. Legs that stay offline inside COVERED lines (named so they are not counted as live)

| Line | Live leg | Offline leg and reason |
|---|---|---|
| CLB-158 | empty label read → no POST (S8-3, S8-3c) | HTTP-failure read (P2) |
| CLB-160, TRG-297 | the 1-retry cap on a sweep run (LV-04 a); the SYNC_IN_PROGRESS exemption if the runs overlap (LV-04 b) | the `CR_CREATE_PENDING` and `CR_LABEL_POST_UNCONFIRMED` exemptions (P2), and SYNC_IN_PROGRESS if no overlap |
| CLB-132, LBL-079 | CentralReach-side difference repaired by the sweep (LV-03) | a HubSpot-side change "missed by the poll" cannot be made: the poll always sees `hs_lastmodifieddate` first (physical) |
| TRG-333 | the integration writes no History Log record (LV-38) | "never reads it": code search (P4) |
| BT-133 | the sandbox includes flagged records (LV-25) | the production refusal (TRG-080, P1) |
| BT-030 | one CentralReach employee (LV-29) | the create-lock branch, if the two runs do not overlap (recorded) |
| CASE-005 | both branches live (U-01, LV-12) | none |

## 5. The 45 old-build cells (step 2)

Each cell now cites rows that run on the new build. All of them are already in the run sheet, so there are no new rows or calls. The ledger cell says "was `...`, 2026-11-23 build". Ten of these lines are label lines, and their code changed (R-6, BL6), so a re-run was needed in any case. One cell (TRG-012) now cites SU-9, a script lookup. It is a test-data rule, not behaviour (section 8).

| Line | Cell | Was | Now |
|---|---|---|---|
| OBJ-001 | NY | `not state-dependent: R1-1` | R1b-1, R1c-1, R2-1, R2b-1, R3-1, R3b-1, U-05 |
| OBJ-003 | NY | `not state-dependent: R1-1` | R1b-1, R1c-1, R2-1, R2b-1, R3-1, R3b-1, U-01, U-05 |
| OBJ-004 | NY | `not state-dependent: R1-1` | R1b-1, R1c-1, R2-1, R2b-1, R3-1, R3b-1, U-01, U-05 |
| OBJ-007 | NY | `not state-dependent: R1-1` | R1b-1, R1c-1, R2-1, R2b-1, R3-1, R3b-1 |
| OBJ-018 | NY | `not state-dependent: R1-2` | R1b-2, R1c-2, R2-2, R2b-2, R3-3, R3b-2, U-03, U-23 |
| OBJ-020 | NY | `not state-dependent: R1-2` | R1b-2, R1c-2, R2-2, R2b-2, R3-3, R3b-2, U-03, U-23 |
| OBJ-024 | NY | `not state-dependent: R1-3` | R1b-3, R1c-3, R2-3, R2b-3, R3-6, R3b-3, U-02, U-36 |
| OBJ-026 | NY | `not state-dependent: R1-3` | R1b-3, R1c-3, R2-3, R2b-3, R3-6, R3b-3, U-02, U-36 |
| CASE-020 | NY | `not state-dependent: R1-1` | R1b-1, R1c-1, R2-1, R2b-1, R3-1, R3b-1 |
| BT-002 | NY | `not state-dependent: BR20` | R1b-3, R1c-3, R2b-3, R3-6, R3b-3 |
| BT-062 | NY | `not state-dependent: R1-3` | R1b-3, R1c-3, R2b-3, R3-6, R3b-3 |
| BT-063 | NY | `not state-dependent: R1-3` | R1c-3, R3b-3, U-02 |
| CLB-022 | NJ | `not state-dependent: R1-1` | CL4, R1c-1, R2-10, R2-5, R3b-1 |
| CLB-040 | NJ | `not state-dependent: R1-1` | CL4, R1c-1, R2-24, R3b-1 |
| CLB-114 | NY | `not state-dependent: BR19` | U-01, U-05 |
| CLB-116 | NY | `not state-dependent: BR19` | R1c-1, R3b-1, U-43 |
| CLB-121 | NY | `not state-dependent: R1-1` | R1b-1, R1c-1, R2b-1, R3-1, R3b-1 |
| LBL-016 | CO | `not state-dependent: R1-2` | BL4, R1b-2, R1c-2, R2b-2, R3-3, R3b-2 |
| LBL-020 | NJ | `not state-dependent: R1-2` | BL4, R1c-2, R2-21, R3b-2 |
| LBL-038 | CO | `not state-dependent: R1-2` | BL7, R1c-2, R3b-2, WD-3 |
| LBL-038 | NJ | `not state-dependent: R1-2` | BL7, R1c-2, R3b-2, WD-3 |
| LBL-042 | CO | `not state-dependent: R1-2` | B10, R1b-2, R1c-2, R2b-2, R3-3, R3b-2 |
| LBL-083 | NY | `not state-dependent: R4-1` | G-2, R1F-5, R3-13d |
| TRG-003 | NY | `not state-dependent: R1-1` | R1b-1, R2-1, R2b-1, R3-1, R3b-1 |
| TRG-005 | NY | `not state-dependent: BR20` | R1b-1, R2-1, R2b-1, R3-1, R3b-1 |
| TRG-006 | NY | `not state-dependent: BR20` | S3a / S3c creates (rounds 5-10 names hold "Azure Test" + round) |
| TRG-007 | NY | `not state-dependent: BR20` | S3a / S3c creates (rounds 5-10) |
| TRG-012 | NY | `not state-dependent: R4-1` | SU-9 (S0) |
| TRG-013 | NY | `not state-dependent: R4-2` | R1b-2, R1c-2, R1c-3, R2b-2, R3-3, R3b-2, R3b-3 |
| TRG-116 | NY | `not state-dependent: BR20` | SU-1 (S0-D) |
| TRG-150 | NY | `not state-dependent: R1-1` | R1c-1, R2-1, R3b-1 |
| TRG-234 | NY | `not state-dependent: BR12` | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); U-38 |
| TRG-234 | Webhook | `BR14 (duplicate signals), BR12` | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); BR14 re-run: old line 1 (S4); U-43 (S4); U-38 |
| TRG-249 | NY | `not state-dependent: R1-1` | R1c-1, R2-1, R3-1, R3b-1 |
| TRG-252 | NY | `not state-dependent: R1-3` | R1c-3, R2-3, R3-6, R3b-3 |
| TRG-253 | NY | `not state-dependent: BR12` | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); U-38 |
| TRG-253 | Webhook | `BR12` | BR12 re-run: old lines 1-2 (S4, webhook), 3-4 (S5a, poller); U-38 |
| TRG-255 | NY | `not state-dependent: R1-2` | R1c-2, R2-2, R3-3, R3b-2 |
| TRG-256 | NY | `not state-dependent: BR5` | BR5 re-run: old lines 19-20 (S4), 75-76 (S7); U-23 (S5a); U-23 |
| TRG-256 | Webhook | `BR5` | BR5 re-run: old lines 19-20 (S4), 75-76 (S7); U-23 (S5a); U-23 |
| TRG-265 | NY | `not state-dependent: R1-1` | R1c-1, R3b-1 |
| TRG-311 | NY | `not state-dependent: BR3` | BR3/BR14 re-run: old line 1 (S4); G-1 (S3a) |
| TRG-311 | Webhook | `BR14 (duplicate signals)` | BR14 re-run: old line 1 (S4); U-43 (S4) |
| TRG-319 | NY | `not state-dependent: BR3` | BR3/BR14 re-run: old line 1 (S4); G-1 (S3a) |
| TRG-319 | Webhook | `BR14 (duplicate signals)` | BR14 re-run: old line 1 (S4); U-43 (S4) |
## 6. The two conventions (step 3, after Zeke's answer)

Zeke chose option (a): "once per line, and per state or per path only where the rule actually reads the state or the path differs."

**Option (b) was not priced in detail. Rough size for the record:**
- 433 of the 607 "not state-dependent" lines have no existing row in at least one of CO / NJ. The other 174 already have CO and NJ rows in their path cells, so they could be re-cited at no cost.
- Option (b) would mean re-running the New York update, staffing, error and blank rounds in CO and NJ, and on both paths in each state.
- Estimate: about 50 extra pushes, about 2,000 extra CentralReach calls and about 18 extra hours. This is not adopted.

**Lines whose rule reads the state, now with their own rows:**
- **CASE-058.** The StateProvince fallback maps the state name to a code. NY and CO legs added (LV-39); NJ was C8 (R3).
- **CASE-124.** The Other Location state code. NJ leg added (LV-39).
- **CLB-063.** The state-label swap. CO leg added (LV-40).
- **CLB-064.** The state label kept across Active / Inactive. NY (LV-40) and NJ (R3-8) named.

**Checked and left as they are:**
- **Per-state sibling lines already exist:** BT-108, BT-109, BT-110; CLB-060, CLB-061, CLB-062; LBL-045, LBL-046, LBL-047.
- **The line is one state by definition:** LBL-015 to LBL-024, TRG-245.
- **The rule does not read the record's state:** for example the ESID rules and the Admin form of BCBA-090.

**"Path n/a" (150 cells; 142 on COVERED lines).** All reasons were classed. None names a rule that behaves differently on the other path:
- **Webhook-only or poller-only mechanics (about 120 cells):** the webhook body, endpoint, signature, trigger lists and enrolment; the poller or sweep rules; and an association-only change, which sends no webhook. These are true physical limits: the other path does not run that code or receive that signal.
- **Process or test-data steps (about 25 cells):** no run at all.
- **Choices (about 7 cells):** "queue retry delay / schedule is the same after either source" (CLB-117 and the S8-3 lines). Under Zeke's rule these are correct as "once per line", because the path does not change the rule.

## 7. Creates workflows ON: run-sheet rows checked (Zeke's point 6)

| Row / step | Assumed before | Needs now |
|---|---|---|
| TRG-084 / P-5 | "no creates workflow", BLOCKED | Runnable: **LV-41** in S3c. Rounds 3, 5, 7 are created **on or after 2026-11-26** with the creates box **blank** (script option owed, P-27); the workflow ticks it after Entered = Yes. |
| G-3, G-8 (S3b), G-4 (S3b), U-45 (S3e) | Entered = Yes with the creates box blank on R2 BT/RBT 2, R2 BCBA 2, R4 BT/RBT 2 | No change. These records were created 2026-11-23, before the cutover date, so they are never enrolled. They now also prove the date filter (LV-41 negative). |
| X02-3 (S3b, S3e) | hand-made Case, created in S1, creates box blank, Entered = Yes | **Case creates workflow OFF** from X02-3's Entered = Yes until it is cleared, in both S3b and S3e. Otherwise the workflow ticks the box and, with `sandbox_test_field` true in S3b, a real create follows (stop rule 1). |
| X04-2, X04-2b | `Yes - Generic`, `No- Made Inactive` on BT/RBTs | No change: BT/RBT enrols on "Yes" only. |
| Hand-made create-error records (R2-30, X02-1, X04-3a/b, X01-4, R3-5, X03-1a/b, U-26, U-32) | the script ticks creates | No change: the workflow sets a value that is already true. |
| S3a / S3c round creates | the script ticks creates | No change, except rounds 3, 5, 7 (LV-41). |
| LV-09 | clears the creates box on a new Case | Case creates workflow OFF for that step. |
| Stop rule 2 (Entered = Yes on unlinked records) | — | Stricter now: on any record created on or after 2026-11-26, Entered = Yes is followed by a tick and a create. Set it only where the row expects a create. |
| P-5b / S3a "promote OFF" | — | Not part of this audit; still owed. The promote workflows are ON, event-based, on purpose (Zeke). Every row that assumes them OFF (S3a no promote tick, BR4-P) still needs that check. |

## 8. Rows whose proof is not the deployed build's own run (Zeke's point 7)

Every other COVERED row is the deployed build's run, read back from CentralReach (check-cr-record, GET) and HubSpot (status, property history, App Insights for that run).

| Kind | Rows | What they prove instead |
|---|---|---|
| **Offline test only** (not live) | the 59 OFFLINE-ONLY lines and the offline legs in 4g | code paths that cannot be induced; listed as exceptions, never counted live |
| **Script, not the pipeline** | R6-2, R6-1 (CentralReach read behaviour the build relies on), PT-1, PT-2, the L1 / latitude-longitude runs (P-16), SU-9 (Workday collision lookups; TRG-012 cites it) | CentralReach's behaviour or test data. Each has a pipeline twin where the guide line is behaviour: every `labelRead` (R-6), PT-3 and UW-1 / UW-2 (send-back), and the creates (ESIDs). |
| **Screen read by Zeke of a pipeline result** | LV-27, LV-32 forms, CC-1 (three lines in 138851 / 140495) | the deployed build's result, read by eye because the GET does not return it |
| **Azure or HubSpot configuration read** | SU-1 to SU-11, LV-36 (Cosmos TTL), LV-38 (History Log), LV-46 (alert) | deployed configuration or store state |
| **HubSpot platform behaviour** (sandbox workflows, not integration code) | LV-41 (creates workflow), BR4-P (promote), X07b-3b (1 PM test copy), U-46 (payor workflow), GS-1 / K1 (property sync) | the production-path HubSpot automation feeding the integration |
| **Deployed build under a forced, sandbox-only condition** | LV-05, LV-07, LV-08, LV-16, LV-19, LV-25, LV-26, LV-28, LV-30, LV-35 | the real code path, with one setting or schema item changed for one window |
| **Process or test-data lines** (no run) | TRG-006, TRG-007, TRG-012, TRG-116, TRG-285 and the other "path n/a: process step" lines | a convention or programme step, not behaviour |

## 9. Step 5: the label read-lag gate

Row **R6-2** (matrix) is placed in S0 item 9: after S0-D, before S1, where the first label-dependent row (R1F-5, BL6) runs.
- **Script:** `scripts/sandbox/test-cr-label-read-lag.mjs --part 2` on test employee 5338681. Zeke adds Clinic 1052655 on the CentralReach screen.
- **Pass:** a fresh read form shows the label at the first read after Enter; then R6-1 (the combined form the build uses) → 200.
- **Fail:** no S1 step starts, and R-6 returns to Zeke.
- **Cost:** about 17 CentralReach calls.
- **Needs his word to resume label testing.** On 2026-11-25 he said "Pause on the label testing please", and his reply on whether this test is part of the gate is blank.

## 10. Assumptions

1. **Creating records.** The sandbox records for rounds 3, 5, 7 and the LV hand-made records are created on or after 2026-11-26 (S1 runs after S0-D).
2. **CentralReach screen (Zeke, test records):**
   - The screen lets him remove all labels from a test client or employee (as P-11).
   - It lets him change a test client's External System ID.
   - Clearing an employee's ESID is conditional (BCBA-039 / 040).
3. **HubSpot sandbox changes:**
   - Raising the Supervising 247 association limit and editing private-app scopes keep the same token.
   - Archived properties come back with their values when restored.
   - Validation rules may not apply to private-app writes (LV-30 is conditional).
4. **Pointing `CR_BASE_URL` at an unroutable address:**
   - The token request (`CR_TOKEN_URL`) still works.
   - Every API call gets no answer, which the code treats as unclear (`status` null).
   - The app restart that the setting change causes is accepted inside the window.
5. **The daily sweep:**
   - It runs every linked record and reads labels with no HubSpot change (S8-2), so a CentralReach-side label removal makes the sweep run fail with `CR_LABEL_READ_EMPTY`.
   - The managed-label sender re-adds a managed label removed by hand.
6. **The 429 burst (LV-07)** shares the function app's rate-limit bucket only if it uses the same private app.
7. **Call figures** follow the run sheet's estimate method (H1 rates plus about 5 calls per `check-cr-record` read). The hours are estimates.

## 11. Questions the record does not settle

1. **R6-2.** Resume label testing for the gate row, with the hand add of Clinic 1052655 on 5338681? Your answer to "part of this gate" was left blank.
2. **Forced conditions.** Do you accept them as "can run live"? They are about 12 sandbox app-setting writes, the 247 limit, a scope removal, five property archives and a validation rule, each restored right after. If not, those 23 lines (LV-05, 07, 08, 16, 19, 25, 26, 28, 30, 35) go back to OFFLINE-ONLY with the reason "only by a sandbox-only setting".
3. **LV-45.** May the hand-link leg write HubSpot values onto test employee 5338681 (its fields and labels change; restored after)?
4. **TRG-322 (O-HS-JOURNAL research).** Decide it, or mark it "after cutover"?
