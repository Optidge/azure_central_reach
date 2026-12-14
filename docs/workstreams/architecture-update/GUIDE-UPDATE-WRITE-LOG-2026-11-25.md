# Guide update write log, 2026-11-25

**Result: WRITTEN 2026-11-25T16:41:41Z, all 146 inserts (132 requests) in one revision-guarded batch. Verified.**

Doc: "United Care ABA - CentralReach-HubSpot Integration Guide for Zeke - V 2.0", file ID `1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk`. Source: `GUIDE-UPDATE-PREVIEW-2026-11-25.md` (texts and request body updated to the final wording below).

Authority: Zeke, 2026-11-25: "Also, please update the Google Drive doc with the background worker with our most recent updates from this week." and "have it written as soon as it's ready". The orchestrator's rulings of 11/25 (below) only remove or soften content inside that update.

## Revision

| | Revision ID | Drive modified |
|---|---|---|
| Before | `AHj4eMRPezFuAAC4e20nsGnogSdORej3tkyX6RHwJuU9tHx6rVqOKBnzzsccHRuoEd7F3bFyxU-LekcqPb9Pd0FZt_AsCwXigOu49rOqZqM` | 2026-11-24T15:58:28.859Z |
| After | `AHj4eMQ3KlsA3f-vzc3kxAr0EVLxMAjOwjP4N4SzYwfucnlnvWAUS4QoVUxQLNga2mbSoH1NF7UTPGq4nggzBTB27I0NsuZMzzsk-LDdLMs` | 2026-11-25T16:41:41.061Z (etag `MjAyNi0xMS0yNVQxNjo0MTo0MS4wNjFa`) |

The doc was read twice before the write (the second read immediately before sending); both reads were byte-identical and at the "before" revision, so the preview's indexes were used unchanged.

## Sequence

1. **First pass of step 1 (16:36Z): stopped, nothing written.** Flagged: request 125 named a CentralReach API user in full with their CentralReach ID (not in the doc); request 113 carried app-setting name = value pairs; request 126 named an app setting; B4-FAIL carried an email address that is not in the doc. Step 2 found X-24 stated the 150-second wait as a rule.
2. **Orchestrator rulings applied** (texts below), body regenerated from the edited texts, preview updated to match (the preview's JSON body was checked equal to the regenerated body).
3. **Step 1 re-run in full: zero findings** (details below).
4. **Step 3:** re-read; revision unchanged.
5. **Step 4:** one `update_doc` call, 132 `insertText` requests, `writeControl.requiredRevisionId` = the before revision. Reply: 132 empty replies, no errors, no warnings.
6. **Formatting requests: none sent.** Checked after the write. Each insert took the style of the text before it: the eight new [G17] paragraphs are bullets in the same list as "Sandbox testing (Zeke, set up 11/17)" (`kix.w8e0gpk1ymd3`). The eight new Agent Context Index lines are NORMAL_TEXT like their neighbours. X-21b filled the empty italic grey 10pt paragraph after the SCURRENT table and took its style. No inserted text carries a link, and no new paragraph became a heading.
7. **Step 5:** verified (below).

## Wording changed before the write

| Request (0-based position in the body) | Insert | Before | After |
|---|---|---|---|
| 125 (t.yjiornmys9tz 8643) | API user note | "acts as one user, [full name] (CR [ID]), now connected …" / "auto-connect from her profile to all new clients" | "acts as one user, one production employee record, now connected …" / "auto-connect from that employee record to all new clients" |
| 113 (t.0 19486, [G17] gating) | Production gating | "sandbox_test_field (app setting SYNC_RECORD_GATE_PROPERTY = sandbox_test_field), with segments" | "sandbox_test_field, with segments" |
| 113 (same) | Production gating | "App settings at cutover: SYNC_CREATE_GATE_PROPERTY = centralreach_creates_only and SYNC_UPDATE_GATE_PROPERTY = centralreach_updates_only; … with any other value every run fails and alerts." | "The creates gate property is centralreach_creates_only and the updates gate property is centralreach_updates_only; in production the integration requires these exact two names, and with any other names every run fails and alerts." |
| 126 (t.yjiornmys9tz 8282) | Poller schedule | "(app setting INTAKE_POLLER_SCHEDULE)" | "(set by the poller's schedule setting)". The Github Repo & Azure tab names no settings, so the setting is described in words. |
| 129 (t.yjiornmys9tz 6380) | B4-FAIL | "alert emails go to [Zeke's email address] for now." | "alert emails go to Zeke (Optidge), for now." |
| 127 (t.yjiornmys9tz 7602) | X-24 | "CentralReach can take about 150 seconds to show a label change, so after an unconfirmed label POST the first retry waits at least that long." | "CentralReach can take a while to show a label change. Current retry behaviour of the build (not a requirement): after an unconfirmed label POST, the first retry waits about 150 seconds." |

Unchanged after checking:
- **Cutover:** "created after the cutover date" is kept as approved, and "filtered on the cutover date" is in B4-PROD. No insert says whether the cutover day itself counts.
- **B4-LBLREAD:** "The integration reads the contact's labels immediately before every label write, so labels staff add by hand in CentralReach are kept." It gives no delay length and makes no cache-bypass claim.

## Step 1 re-run (final body)

- There are 132 requests, all `insertText` with only `location {index, tabId}` and `text`. By tab: t.0 118, t.yt4axx5fffdf 7, t.yjiornmys9tz 7. Indexes are strictly descending within each tab, and every location carries its tabId. The batch is 56,501 UTF-16 units (56,528 before the rulings shortened four texts).
- There is no deleteContentRange, no replaceAllText and no range request.
- All 132 "Follows" anchors match the live text. N-G02 differs only in how a line break is shown.
- None of these were found: SSN-shaped values, email addresses, URLs, secrets or tokens, `SETTING = value` forms, or upper-case setting names. The full name, the CentralReach user ID and the pronoun are all gone. The only `x = y` forms are HubSpot conditions ("Entered = Yes", "work_status = Salaried").
- **Remaining names:**
  - "Danny" and "Sara" are project stakeholders, each already named many times in the doc.
  - "Bassy-Americare" is a referral_source option value, not a person record.
- No inserted range touches a linked run.

## Step 5 verification

- **Pre-existing text unchanged; each insert present exactly once at its position.** For every tab, the old text with the 132 inserts applied at their indexes (highest first) equals the new text exactly, character for character including table structure positions. That holds for all six tabs; the Change Log, Lucid and Github Repo & Azure tabs are untouched.
  - t.yt4axx5fffdf: 13,221 → 15,708 (+2,487)
  - t.0: 139,607 → 191,002 (+51,395)
  - t.yjiornmys9tz: 9,945 → 12,564 (+2,619)
- **Right tab and heading.** Every insert sits at its anchor, so each is under the heading the preview names. [G17] shows eight new bullets after "Sandbox testing (Zeke, set up 11/17)": A's seven plus B4-PROD. The callout is at the top of t.0 and in the Agent Context Index.
- **Heading IDs.** Every heading in every tab has the same headingId, named style and text as before: Agent Context Index 8, t.0 33, Change Log 21, Architecture 5. No heading was added.
- **No stray empty paragraphs.**
  - Agent Context Index: new paragraphs +8, which equals the 8 line breaks inserted. Empty paragraphs stay at 0.
  - t.0: new paragraphs +8, which equals the 8 line breaks inserted. Empty paragraphs go from 158 to 157, because X-21b filled one as planned.
  - Architecture tab: no new paragraphs, and empty paragraphs are unchanged at 7.

## Not written, and follow-ups

- Nothing from the preview was left unwritten. The exclusions listed in the preview stay excluded.
- **Follow-up, not done:** the eight new Agent Context Index codes ([GBR], [GER] … [GER-CONTACT], [SCURRENT]) are plain text. The existing index entries have their code as a blue underlined link to the heading in t.0. The preview did not include link requests, so none were added. Linking them is a separate, style-only change that needs its own go-ahead.
- The scripts used for the checks are in the session scratchpad: `gw/docparse.py`, `gw/step1.py` and `gw/verify.py`.
