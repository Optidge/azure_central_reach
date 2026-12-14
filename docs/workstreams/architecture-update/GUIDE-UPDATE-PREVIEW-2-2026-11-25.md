# Guide update preview 2, 2026-11-25 (decisions after the 16:41:41Z write)

Doc: "United Care ABA - CentralReach-HubSpot Integration Guide for Zeke - V 2.0", file ID `1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk`.

Authority: Zeke, 2026-11-25, verbatim: "11. Update it before the test starts" (answer to "The Google Doc doesn't yet hold today's later decisions (the gate rule, run-everything-live, the end-to-end rules). Update it before the test starts?"). One update, insert-only, Docs connector only.

## Revision read

- Revision `AHj4eMQ3KlsA3f-vzc3kxAr0EVLxMAjOwjP4N4SzYwfucnlnvWAUS4QoVUxQLNga2mbSoH1NF7UTPGq4nggzBTB27I0NsuZMzzsk-LDdLMs`, Drive modified 2026-11-25T16:41:41.061Z: the revision written by the first update. Nothing changed since.

- Sources: `BUILD-PACKAGE-DRAFT-2026-11-23.md` "Eighth set" sections (to "end-to-end configuration answers (2026-11-25, evening)"), `build-chat-3-handover-2026-11-25.md`, `BUILD-PLAN.md` decisions 70 to 75, `GUIDE-UPDATE-PREVIEW-2026-11-25.md` and its write log (to skip what is already in the doc).

## Counts

15 inserts, 15 `insertText` requests, two revision-guarded batches (one per tab, highest index first): `t.0` 11, `t.yjiornmys9tz` 4. 5502 UTF-16 units. No delete, replace, style or link request. No Agent Context Index change: the earlier update added index lines only for new section codes, and no new code or heading is added here.

## Already in the doc, not inserted again

- Care Coordinator three lines on 138851 and 140495, blank part skipped, ready only (first update).
- BCBA credential labels, group "New Employee On-boarding", full mapping incl. NJ Aetna/Cigna (first update).
- Fresh label read before every label write (first update, B4-LBLREAD).
- One retry for daily-sweep runs (11/23 note) and "the daily sweep does not skip records in error" (first update).
- 1 PM switch: "keep as is ... The integration does not rebuild that schedule." ([G19]); section 7 heading "sync reads staffing_status". Zeke's 11/25 words on it restate the doc; "consumed through staffing_status only" is the orchestrator's reading. No insert.
- New Mexico / Virginia: the 11/23 note (not sent until the client works there) is in [G19]; no new 11/25 words. No insert.

## Left out

- **Mapped fields edited only in HubSpot (question 30, O-29):** Zeke gave no answer ("30" alone); being asked again.
- **JSON logging after phase one (question 31, O-61):** "31. Please log" is ambiguous (build now, or note it); being asked.
- **SSN "never sent or read":** not inserted as worded in the brief. Decision 68 (11/24, "Yes, with SSN guard") sends back on an update the SSN CentralReach already holds, as read, and sends no update when it is masked, so "never sent or read" would be wrong. Only Zeke's 11/25 words and "the integration maps no SSN" are inserted. The SSN guard itself was not in the first update and is not added here (not an 11/25 decision).
- **"13 I plan on deploying for creates only today - if I do I'll update the date on the create and update workflows in prod for cut over."** A plan, not a rule; it also reads against "Pause here. We don't need to build or test anything in the HubSpot production until the full end-to-end test in the sandbox is completed." and "after the full, complete end-to-end test ... we will then push the workflows into production". Conflict listed for the orchestrator; not inserted.
- **Second sandbox user ID and "remove the email":** a person's user record ID (privacy rule); context of "remove the email" unclear.
- **"5. yes"** (pay lists and languages set by hand on a test employee), **"4. Ok", "6. Yes", "14. Yes", "16. confirmed", "17 Yes"**: the questions are not recorded in the package beside the answers, or they are test procedure, not guide rules.
- **"run the actual form" - disregard**; R-10 admin fallback (not applied); the label screen-edit test as a gate row and the 45 old-build cells (orchestrator recommendations, unanswered); 1 PM flip on day 2 (reading); CC-1, CC-3; the four-label holder review before cutover and the BCBA webhook triggers on co/nj_insurance_labels (owed set-up, not Zeke's words); production alert receivers.
- **Cost note for the third sweep exemption** (about 210 CentralReach calls a day for a stuck Case until item 21): the team's estimate, not a rule.

## Conflicts and latest-decision checks

- Gate: the 11/23 note "the sandbox gate stays sandbox_test_field" is superseded by the 11/25 rule (record gate property AND path checkbox); the insert says "This replaces ... above". No later Zeke answer contradicts it.
- Cutover: "created after the cutover date" in the two 11/24 [G17] bullets is superseded by "Keep cutover day itself as counting." / "Yes to cutover day."; both bullets get a note.
- B4-PROD said the creates workflows "are being built"; the later 11/25 words say they are on and staying on; inserted as "11/25 (later)".
- The only conflict found between Zeke answers is the "13 ... deploying for creates only today" plan against "Pause here" (above); left out.

## Privacy self-check

No email address, URL, secret, app-setting name or value, or real person's record ID. Names: "Zeke" only. IDs: CentralReach field 140495. Upper-case words are sync error codes (SYNC_IN_PROGRESS, CR_CREATE_PENDING, CR_LABEL_POST_UNCONFIRMED), not settings. "sandbox_test_field = yes" is Zeke's HubSpot condition. No insert touches a linked run.

## Every insert, in document order

"Index" is the position in the revision above; the anchor words are the authority. A leading space or line break is part of the text; a line break starts a new paragraph that takes the bullet of the paragraph it splits.

### Tab: CentralReach to HubSpot Integration (`t.0`)

**I-E2E** · index 6224 · End-to-end test rules, test records, after the test  
Under: [G20] "11/20 — Sandbox test record requirements (Zeke)", three new bullets after the last bullet.  
Follows: "…Workday test values are any 7 digits."

```text

11/25 — Zeke: the full end-to-end test in the sandbox. "I expect every line that can run in the sandbox to be run live, with exceptions only where it is physically impossible." "This needs to be as thorough as possible. What I want is to make sure that every requirement is handled for each entity in the three states listed." "Run the whole test in the production configuration - yes." The records are created with the repo's test-record script; "everything else will run in the prod config".
11/25 — Zeke: test records for the end-to-end test. The test starts with fresh test records, named by the conventions in this section. Each entity is created in New York, in Colorado and in New Jersey, and the same records are then used for the update tests, "so we save calls". Zeke: "Two sets" (the team's reading: two record sets per state, one created through the webhook and one through the poller). Each set has a Case, a BCBA and a BT/RBT, plus the Contacts whose associations are needed to fill the workflows that copy Contact fields into the objects' property sync fields.
11/25 — Zeke: after the sandbox test. "after the full, complete end-to-end test is confirmed, checked, and completed, we will then push the workflows into production in the fields and do one final round of testing with test records in production as well."
```

**I-CUT1** · index 24615 · Creates workflow: cutover day counts (pointer)  
Under: [G17] "11/17 — Updates from Danny and Zeke", bullet "11/24 — Zeke: how a record enters a segment".  
Follows: "…only on records created after the cutover date with Entered = Yes and no CR ID."

```text
 11/25 — Zeke: records created on the cutover day itself count ("Keep cutover day itself as counting."); see the 11/25 notes below.
```

**I-CUT2** · index 27971 · Creates workflow: cutover day counts  
Under: [G17], bullet "11/24 — Decided (Zeke approved the recommendation): the creates workflow triggers on Entered = Yes".  
Follows: "…New records created after the cutover need no further hold."

```text
 11/25 — Zeke: "Day of sandbox deploy. Keep cutover day itself as counting." and "Yes to cutover day." The sandbox cutover date is the day of the sandbox deploy, and records created on the cutover day itself are enrolled: the filter is "created on or after the cutover date". This replaces "created after the cutover date" in this note and in the 11/24 note above.
```

**I-B4PROD** · index 28654 · Creates workflows left on; the sandbox gate (record gate property AND path checkbox); production gate property after the E2E test  
Under: [G17], end of the 11/25 B4-PROD bullet; the gate text starts a new bullet in the same list.  
Follows: "…are being built in the sandbox by a script Zeke runs."

```text
 11/25 (later) — Zeke, on the three creates workflows being on in the sandbox: "if they're going to block the full end-to-end test in any way, then I will turn them off. They are not. I'm leaving them on."
11/25 — Zeke: the sandbox gate is the record gate property and the path checkbox together. sandbox_test_field must be Yes on every test record: "That's a requirement, so the gate needs to be" centralreach_creates_only and sandbox_test_field for creates, and for updates "sandbox_test_field = yes and centralreach_updates_only". "The sandbox test field, yes, must be enforced. Otherwise, actual records in the HubSpot portal will be updated in CentralReach. I need the simplest possible solution here." So in the sandbox a record is created in CentralReach only when sandbox_test_field and centralreach_creates_only are both true, and updated only when sandbox_test_field and centralreach_updates_only are both true; the integration enforces both. This replaces "the sandbox gate stays sandbox_test_field" above. Status 11/25: being built. Production: "once we're ready for production, I will probably update this field to something else so that we are meticulous about not overwriting any values in CentralReach that don't need to be overwritten. mark this as for final production deploy, meaning after the end-to-end sandbox test, we will confirm the additional property to gate with." The additional production gate property is confirmed after the sandbox end-to-end test, for the final production deploy.
```

**I-CC-CASE-A** · index 48093 · Care Coordinator no_owner clear (Case)  
Under: "Case / CentralReach Client requirements" table, Care Coordinator row (notes cell).  
Follows: "…It is written only when coordinator_export_status is ready."

```text
 11/25 — Zeke, on the no_owner clear: "Clear (built)". The no_owner half of the 11/24 proposal above is decided: when coordinator_export_status is no_owner, a Care Coordinator value the integration wrote earlier is cleared. The same holds for the BCBA field (140495).
```

**I-CC-BCBA-A** · index 73855 · Care Coordinator no_owner clear (BCBA)  
Under: "BCBA / CentralReach Employee requirements" table, Care Coordinator / Salaried row (notes cell).  
Follows: "…This replaces the owner note above."

```text
 11/25 — Zeke: when the BCBA's coordinator_export_status is no_owner, a value the integration wrote earlier is cleared ("Clear (built)"), as on the Case.
```

**I-NJ-A** · index 75866 · NJ Aetna/Cigna options now in the sandbox  
Under: "BCBA / CentralReach Employee requirements" table, credential label row 1.  
Follows: "…The New Jersey options Aetna and Cigna exist in production only."

```text
 11/25 — Zeke: "Aetna and Cigna added on the New Jersey insurance labels." The two options now also exist on nj_insurance_labels in the sandbox.
```

**I-NJ-B** · index 77091 · NJ Aetna/Cigna options now in the sandbox  
Under: "BCBA / CentralReach Employee requirements" table, credential label row 2.  
Follows: "…The New Jersey options Aetna and Cigna exist in production only."

```text
 11/25 — Zeke: "Aetna and Cigna added on the New Jersey insurance labels." The two options now also exist on nj_insurance_labels in the sandbox.
```

**I-CC-CASE-B** · index 101129 · Care Coordinator no_owner clear (Case)  
Under: Section 3 table, Care Coordinator row (notes cell).  
Follows: "…It is written only when coordinator_export_status is ready."

```text
 11/25 — Zeke, on the no_owner clear: "Clear (built)". The no_owner half of the 11/24 proposal above is decided: when coordinator_export_status is no_owner, a Care Coordinator value the integration wrote earlier is cleared. The same holds for the BCBA field (140495).
```

**I-CC-BCBA-B** · index 117962 · Care Coordinator no_owner clear (BCBA)  
Under: Section 5 "BCBA" table, Care Coordinator row (notes cell).  
Follows: "…This replaces the owner note above."

```text
 11/25 — Zeke: when the BCBA's coordinator_export_status is no_owner, a value the integration wrote earlier is cleared ("Clear (built)"), as on the Case.
```

**I-NJ-C** · index 134800 · NJ Aetna/Cigna options now in the sandbox  
Under: Section 8 "BCBA dashboard labels", the "(no CR label)" credential row.  
Follows: "…The New Jersey options Aetna and Cigna exist in production only."

```text
 11/25 — Zeke: "Aetna and Cigna added on the New Jersey insurance labels." The two options now also exist on nj_insurance_labels in the sandbox.
```

### Tab: Change detection Architecture (`t.yjiornmys9tz`)

**I-SWEEP** · index 6999 · Sweep retry cap exemptions  
Under: Architecture tab, bullet "11/17 — Approved design".  
Follows: "…and one retry (not five) for daily-sweep runs."

```text
 Decided (Zeke approved the recommendation, 11/23): on a daily-sweep run, two waiting reasons keep the full retry schedule, so a waiting record does not go to the dead-letter queue: a sync already in progress (SYNC_IN_PROGRESS) and a CentralReach create still pending (CR_CREATE_PENDING). 11/25 — Zeke: a third, a label POST that CentralReach has not yet confirmed (CR_LABEL_POST_UNCONFIRMED), also keeps the full schedule: "1. Recommendation: keep."
```

**I-LBL** · index 9282 · Fresh label read: screen edit unproven  
Under: Architecture tab, bullet "11/17 — Checks that come before any start", right after the 11/25 fresh-read note.  
Follows: "…so labels staff add by hand in CentralReach are kept."

```text
 Not yet proven for a label changed by hand on the CentralReach screen: label testing is paused (11/25 — Zeke: "Pause on the label testing please").
```

**I-SSN** · index 9672 · SSN not mapped  
Under: Architecture tab, same bullet, at its end (after the 11/25 X-7 note).  
Follows: "…made in the few seconds between that read and the update is overwritten."

```text
 11/25 — Zeke: "Unless SSN is marked as a field that we are mapping in google drive don't include it." SSN is not a mapped field in this guide, so the integration maps no SSN.
```

**I-APP** · index 10596 · Same Function App, settings switch at cutover  
Under: Architecture tab, bullet "11/17 — Start rules", at its end.  
Follows: "…At cutover the setting is removed, so production polls hourly."

```text
 11/25 — Zeke: production runs on the same Function App as the sandbox: "same app with a settings switch at cutover".
```

## Request bodies

Sent as two `update_doc` calls: `t.0` first with `writeControl.requiredRevisionId` = the revision above; then `t.yjiornmys9tz` with `requiredRevisionId` = the revision returned by the first call. Bodies: scratchpad `gw/r2/bodies.json` (generated from the texts above).
