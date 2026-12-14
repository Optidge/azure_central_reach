# Batch 4 verification (2026-11-25)

Scope: questions 25 to 36 of `QUESTIONS-FOR-ZEKE-2026-11-25.md`, checked before they reach Zeke. Read-only. No code change, no HubSpot write (production or sandbox), no CentralReach or Azure call, no git change. `.env` and `local.settings.json` were not opened by hand. No SSN value was read, printed or written.

Sources, in order of authority:
- **Live guide** "United Care ABA - CentralReach-HubSpot Integration Guide for Zeke - V 2.0" (file `1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk`), read in full through the Google Drive connector on 2026-11-25 (2,144 lines in the connector's text export, so it includes the 11/25 inserts). "LG:n" below is a line in that export; each citation also names the guide heading or agent-context ID.
- `BUILD-PLAN.md` (BP) and `BUILD-PACKAGE-DRAFT-2026-11-23.md` (PKG), through "Eighth set, label testing paused (2026-11-25)".
- HubSpot production 50317927 (read-only script) and the sandbox 52311591 (connector, portal confirmed).
- Cached CentralReach evidence: `cr-live-checks-L1-L3-2026-11-24.md` (L1L3), `cr-live-checks-remaining-2026-11-24.md` (CRR), `cr-update-semantics-and-sendback-risks-2026-11-24.md` (SEM).
- Code under `src/`.

Question 28 (B38) is skipped: already settled in PKG "Eighth set, BCBA label group settled and the 1 PM switch".

## Summary

| # | Code | Verdict |
|---|---|---|
| 25 | NL-f | NARROWED |
| 26 | NL-d | NARROWED |
| 27 | SG-5 | NARROWED (fold into 26) |
| 28 | B38 | skipped (settled) |
| 29 | LG-UC | NARROWED |
| 30 | O-29 | NARROWED |
| 31 | O-61 | OPEN |
| 32 | OI-4 | SETTLED |
| 33 | R-41 (+R-4, R-17, R-27, OI-1.11) | SETTLED |
| 34 | PT-56 / PT-55 | SETTLED |
| 35 | GD-LEFT | SETTLED |
| 36 | PT-09 | OPEN (recommend not asking) |

Settled 4, narrowed 5, open 2, deferred 0.

---

## 25. NL-f: pay types and pay codes sent back on an employee update

**NARROWED.**

What is settled:
- **The guide has no pay type or pay code rule.** The full live text has no "pay type", "pay code" or "payTypes" anywhere. The only rule that touches them is the 11/24 decision in the Change detection notes: "before every client and employee update, the integration reads the CentralReach record and sends it back whole with only the mapped fields changed" (LG:2101). So the lists are sent back as read, and that is the built behaviour (BP decision 67; no `payTypes` / `payCodes` handling in `src/`, grep).
- **HubSpot holds no pay type or pay code names**, so option A cannot take them from HubSpot:
  - Production: BCBA and BT/RBT have `current_pay_rate` (a calculation), `pay_rate_notes`, `pt_salary`, `work_status`, and payroll-document fields. There is no pay type or pay code property, and none on the Case or Contact.
  - The sandbox BCBA has the same set (connector).
- **The names exist only in CentralReach.** In the 11/24 sample of 15 production employees, 1 held them (1 pay type, up to 4 pay codes) (L1L3:78-79). The 11/24 follow-up re-read 5 of those 15 and found none (CRR:70). So the holder is one of the 10 employees not re-read.
- **Phase one is exposed.** The integration creates the employee; if United Care then sets up pay in CentralReach, the next HubSpot change sends the lists back. That has not been tested (CRR:24, 99-103).

Remaining question for Zeke: "Should I give you a read-only script that finds one existing pay type and pay code name in CentralReach, so we can test the send-back on test employee 5338681 (option A)? Or should the build stop employee updates whenever those lists are filled (option B)?"

**Recommended: A.**
- The exact read for Zeke's script: `GET /contacts/employee/{id}` on 5237928, 5018605, 4499766, 4979579, 4131473, 4351877, 4181202, 4217475, 4217485, 4217494, stopping at the first record with a non-empty `payTypes` or `payCodes`.
  - Print only `payTypes[].name` and `payCodes[].name`.
  - Never print the rate, the dates, `ssn` or any other key.
  - At most 10 CentralReach calls.
- Then run the test on 5338681: `check-cr-remaining-sendback.mjs --write --entity employee`, about 16 calls. The script's name source must change to take the names found.
- If A shows that leaving the lists out keeps them, leave them out of the echo body instead of adding guard B (review-3).
- This is a cutover condition (retest run sheet P-17), not a retest step.

## 26. NL-d: does United Care keep employee SSNs in CentralReach?

**NARROWED.**

What is settled:
- **The guide is silent on SSNs.** There is no "SSN" or "social security" anywhere in the live text. The guard is a BUILD-PLAN rule only (BP decision 68, "Yes, with SSN guard").
- **United Care does collect BCBA SSNs.** In HubSpot production (count only, no values read), the BCBA property `ssn` ("SSN", text) is filled on **242** BCBAs. Production has 376 BCBAs (batch3-verification). The BT/RBT has no `ssn` property, but `ssn_card_front` is filled on 364 BT/RBTs. The sandbox BCBA has the same `ssn` property.
- **The integration never reads HubSpot `ssn`.** In `src/`, `ssn` appears only in the guard on the CentralReach read (`centralReachClient.mjs:652-683`, `employeeSyncWorkflow.mjs:1143-1147`).
- **CentralReach showed no SSN in the sample.** 0 of the 15 sampled production employees held an SSN. The sample was old, sparse records, and only 2 were BCBAs (L1L3:23, 47, 139).
- So it is now **likely**, not proven, that HR enters SSNs on new BCBAs in CentralReach. If CentralReach masks them on read, every later core update of that BCBA ends in a permanent `error`. That is safe (no overwrite) but visible.

Remaining question for Zeke: "May Danny ask United Care whether HR types employee SSNs into CentralReach, BCBAs especially, since 242 HubSpot BCBAs hold one?" **Recommended: yes, before cutover.**

Observation, outside this question: the production BCBA `ssn` property reports `dataSensitivity = non_sensitive`. Zeke may want United Care to make it a sensitive property. The integration is not affected.

## 27. SG-5: ask CentralReach support whether a filled SSN is returned in full or masked

**NARROWED; fold into 26.**

What is settled:
- The guard passes blank, 9 digits and `ddd-dd-dddd` (review-1).
- The question to CentralReach support is already written: O-75 question 3 (BP O-75; SEM).
- The SG-5 code change is phase two, and only if a zero mask or another key name appears (tracker).
- Because 242 production BCBAs hold an SSN in HubSpot (question 26), a "yes" from United Care is likely.

Remaining question, asked together with 26: "Send CentralReach support O-75 question 3 now, alongside Danny's question, rather than waiting for United Care?" **Recommended: yes, now, before cutover.**
- It costs nothing.
- The other route, a shape-only read of a named production employee who has an SSN, touches a real person's record.

## 29. LG-UC: the 9 United Care questions; accept the built behaviour meanwhile

**NARROWED.**

What is settled:
- **"Accept built behaviour meanwhile" is already in the guide.** Under [G17], the 11/18 build-status note says: "United Care's open answers block production only. The rules in this block are approved for now and may change after United Care answers." (LG:266)
- **Eight of the 9 lines were already sent to United Care.** The live guide still marks them unanswered:

| Ledger line | Already asked where |
|---|---|
| BCBA-058, BCBA-059 | Danny's 11/18 message to Sara [C18], questions 2 and 1; G10B item 12 (LG:852-853, 1656-1662) |
| BCBA-112, BT-086 | [C18] question 6, date of birth (LG:853) |
| BCBA-194 | [C18] question 3, Entered signal (LG:853) |
| TRG-019 | [C18] questions 4 and 5; workflow 1929214033 (LG:853, 1670) |
| BT-143, TRG-065 | G10B item 8 (O-23, one Workday ID on two records). Finding (read 11/23): 1034820 is one CentralReach employee; 2002628 is still not found (LG:848). Existing records, so phase two (LG:262) |

- G10B item 13 still reads "none is answered yet" (LG:853).
- **CLB-050 can be retired.** The 11/06 staffing note says the lead-age timing question does "not change the instruction to read staffing_status" (LG:700, section 7 stage context). So it has no integration effect.

Remaining question for Zeke: "May Danny chase his 11/18 message to Sara (seven questions) and G10B item 8, instead of sending a new list?" **Recommended: yes, a chase.** Retire CLB-050. The 4 O-17 lines no longer need United Care (the BCBA Care Coordinator was settled 11/25, LG:411).

## 30. O-29: staff edit mapped fields in HubSpot, not CentralReach

**NARROWED.**

What is settled, the rule itself:
- HubSpot is the source for every "HS to CR" field ([GREAD], LG:291).
- Every update sends the CentralReach record back "with only the mapped fields changed" (11/24 Decided, LG:2101). A mapped field edited in CentralReach is therefore overwritten by the next update for any change on that record.
- Zeke accepted the overwrite on 11/25 (LG:2101).
- BP A-19 records it as an open assumption to be turned into a staff rule.

Remaining question for Zeke: "May Danny tell United Care staff to edit mapped fields only in HubSpot, because CentralReach edits to those fields are overwritten?" **Recommended: yes, before cutover**, with the mapped-field list from the guide's entity requirements.

## 31. O-61: one JSON line per log call (item 13)

**OPEN.**

Question for Zeke: "Build one-JSON-line logging after phase one, keeping today's log queries for the cutover?" **Recommended: after phase one.**
- Today's KQL files work with the current multi-line logs.
- The change touches every log call and needs all four KQL files rewritten together (PKG item 13).
- The call-count alarm works without it.

Why the record does not settle it:
- The live guide has no logging rule (no "JSON line", "KQL" or "log line" text).
- PKG item 13 still reads "recommended, awaiting Zeke's word".
- Zeke's "apply your recommendation" sentence did not cover it (review-3).

## 32. OI-4: API version migration

**SETTLED. Nothing to ask.**
- **The guide's request is already met by the build.** It comes from Danny's 11/14 note in [C14E] Scopes: the app overview showed calls to "API versions HubSpot stops supporting in September 2027 (probably v1/v2 endpoints). Worth swapping those out during the refactor." (LG:1755)
- Tracked code (`src/` and `scripts/`) now calls only `/crm/v3` and `/crm/v4`. A grep found no v1 or v2 HubSpot path anywhere in the repo's code.
- **HubSpot's developer docs say:** "All legacy APIs using semantic versions (e.g., v4, v3, v2, and v1) are still supported and available at their previous URLs." Date-based versions apply from March 30th 2026 (developers.hubspot.com, "Developer platform and API versioning").
- So no migration is owed for phase one.
- The one follow-up is already BP O-25: after the new build runs in production, confirm that the app overview no longer shows old-version calls. Other tools sharing the same private-app token would also show there.
- Correction: the tracker's "March 2027" target conflicts with the guide's "September 2027". The guide is the source.

## 33. R-41 (+R-4, R-17, R-27, OI-1.11): existing-record matters, decided at phase two

**SETTLED.**
- **Existing records are phase two in the guide.** Under [G17]:
  - 11/23, Zeke: existing records "stay out of both segments at cutover (both checkboxes blank): no create and no update". They are reviewed against CentralReach "after sandbox testing is complete" (LG:262).
  - 11/24, Zeke: "Phase I creates records only … any discrepancy found between HubSpot and CentralReach is a Phase II production build" (LG:263).
- That settles each item for phase one:
  - **R-4**: overwrite on pre-go-live records.
  - **R-17**: unresolved Client IDs. A phase one Case gets its ID from the integration's own create.
  - **R-27**: two records with one CentralReach ID. Also accepted earlier as BP decision 19.
  - **OI-1.11**: checklist ticks on up to 264 existing employees. The guide marks this "to be decided for production" and says "the record gate keeps them out" (LG:238).
- **R-41 is Zeke's own rule.** 11/24, Zeke: "The typed supplier is sent only when none of these is on the Case, and a blank typed supplier sends nothing." (LG:589, 593, section 4 Staffing). So a stale Supervising BCBA name is the accepted result.
- The 186 affected Cases are existing records. The sample read of 10 stays a phase two task.

## 34. PT-56 / PT-55: lighter review of guide lines 705-1280 and 1616-1754

**SETTLED (close both; no question needed).**
- **PT-55: done.**
  - `src/tests/smoke/stage4and5PropertyLists.test.mjs:97` ("[BR5][4.17] the Case mapped list holds exactly the HubSpot sources of the built Case requirements") pins the whole Case request list. So none of the 34 archived "Prior" fields can be requested.
  - Also recorded in `apply-recheck-log-2026-11-24.md:66`.
- **PT-56: covered by later passes.**
  - The guide-to-code trace accounts for all 192 requirement rows with DIFF-U = 0. That includes lines inside the "lighter" ranges, for example L1722 (C03) and L1736 (C14) (`guide-to-code-trace-2026-11-24.md:17, 39, 50`).
  - The coverage ledger classified 354 lines.
  - The 11/25 guide inserts are Zeke's own decisions, already recorded in PKG's eighth set.
- The remaining risk is a missed clause in history text. That is low, and the sandbox end-to-end test covers it.

## 35. GD-LEFT: guide inserts for left-over history lines

**SETTLED: no inserts.**
- **The guide's own rule covers them.** Under "How to use dated evidence": "When notes disagree, apply the latest explicit decision for that item and cite its date and section." (LG:21)
- The lines left alone are Change Log history, instruction lines about the six labels, the funding table, and W2-W6 (`apply-recency-guide-draft-log-2026-11-24.md:64`). In each case the live row they describe already carries the latest dated note. The 11/25 inserts, for example, are at LG:350-462, 543-661, 769, 922-1006 and 2099-2101.
- **X-36a** ("trigger list must hold the Guardian fields") is still a correct requirement. The 11/25 note says a Guardian edit reaches CentralReach through the Case workflow (LG:462, 922). Whether the triggers actually hold those fields is a sandbox test row, not a guide edit.

## 36. PT-09: was anything lost after "I ne..."?

**OPEN. Recommend closing without asking.**
- Nothing on the record can recover the lost text.
- The cut-off sentence was about which model to use for workers. The memory note "Worker models to production" holds the complete rule.
- Many later rulings from Zeke followed, and it cannot affect a record.
- If asked at all: "Your 11/24 message ended at 'I ne'. Was anything lost?" Recommended: skip.

---

## Assumptions

1. The connector's text export is the live guide as of this read. Its line numbers are cited as LG:n; other exports may number differently.
2. An `ssn` count of 242 on production BCBAs means United Care collects BCBA SSNs in HR. It does not prove they are typed into CentralReach.
3. The CentralReach employee holding pay lists in the 11/24 sample is one of the 10 not re-read (L1L3:42 minus CRR:70).
4. Pay type and pay code names are organisation-level payroll settings, so printing a name alone is not personal data. The rate and every other key stay unprinted.
5. "September 2027" (guide, Danny 11/14) is the right OI-4 date. "March 2027" in `OPEN-ITEMS.md:177` is unsourced.
6. No question here is production set-up, so nothing is marked deferred. NL-f's test runs on test employee 5338681. Questions 26, 27, 29 and 30 are messages to United Care or CentralReach, not production builds.

## Reads made

- **Google Drive connector:** 1 (full read of the live guide).
- **HubSpot production 50317927:** 31 calls, from one guarded GET/search-only script in the session scratchpad (`prod-batch4-reads.mjs`, the same guard as `scripts/sandbox/prod-review-reads.mjs`).
  - Portal check: passed.
  - Four property-definition lists: Case, BCBA, BT/RBT, Contact.
  - 26 count-only searches (limit 1, `hs_object_id` only).
  - No record values; no SSN value.
- **HubSpot sandbox 52311591:** 2 connector calls. `get_user_details` returned accountId 52311591; then one `search_properties` on BCBA `2-72890322`. No writes.
- **HubSpot developer docs:** 2 (search and fetch, API versioning page).
- **CentralReach:** 0. One read is needed for NL-f option A (question 25).
