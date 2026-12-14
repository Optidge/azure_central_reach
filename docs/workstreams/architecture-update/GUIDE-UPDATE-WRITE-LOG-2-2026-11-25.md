# Guide update write log 2, 2026-11-25

**Result: WRITTEN 2026-11-25T19:53:50Z, all 15 inserts (15 requests) in two revision-guarded batches (one per tab). Verified.**

Doc: "United Care ABA - CentralReach-HubSpot Integration Guide for Zeke - V 2.0", file ID `1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk`. Source: `GUIDE-UPDATE-PREVIEW-2-2026-11-25.md` (texts, anchors, indexes, what was left out and why).

Authority: Zeke, 2026-11-25, verbatim: "11. Update it before the test starts". One update, insert-only, Docs connector only.

## Revision

| | Revision ID | Drive modified |
|---|---|---|
| Before | `AHj4eMQ3KlsA3f-vzc3kxAr0EVLxMAjOwjP4N4SzYwfucnlnvWAUS4QoVUxQLNga2mbSoH1NF7UTPGq4nggzBTB27I0NsuZMzzsk-LDdLMs` (the first update's "after") | 2026-11-25T16:41:41.061Z |
| After batch 1 (`t.0`) | `AHj4eMRAPAh_RR7Xdb_FPIKxXDVPjpbNeAm7DRkofvP0H-v77-bsjrgl0AE5S6h3Vy7IUY8D7wWNGzzYregZBlxCx33uni7BRyFlhcn2CEg` | |
| After batch 2 (`t.yjiornmys9tz`) | `AHj4eMRYOQW5taDnfvL776HZy5sKCDJ3N2D9G11PaFHlcuCaP0mZxlwwC_On1vk4KOEySz5cPHuGWn8zeM321ZM0aDF16MkDgN7K6OH3HuM` | 2026-11-25T19:53:50.563Z (etag `MjAyNi0xMS0yNVQxOTo1Mzo1MC41NjNa`) |

The doc was read with `read_doc` and checked with Drive metadata twice before the write (modified time unchanged since the first update); the second check was immediately before batch 1.

## Sequence

1. Read the live doc; it was at the first update's "after" revision, so nothing changed under this update.
2. Preview written; privacy and latest-decision self-check (preview sections "Privacy self-check" and "Conflicts and latest-decision checks"): no email, URL, secret, app-setting name or value, or real person's record ID; names "Zeke" only; IDs: field 140495; upper-case words are sync error codes; no insert touches a linked run.
3. Batch 1: `update_doc`, 11 `insertText` requests in `t.0`, highest index first, `requiredRevisionId` = before. Reply: 11 empty replies, no errors, no warnings.
4. Batch 2: `update_doc`, 4 `insertText` requests in `t.yjiornmys9tz`, highest index first, `requiredRevisionId` = the revision returned by batch 1. Reply: 4 empty replies, no errors, no warnings.
5. No formatting, link or delete requests sent.

## Inserts by topic

| Topic | Inserts | Where |
|---|---|---|
| Cutover day counts for the creates workflows | 2 | [G17] 11/24 bullets "how a record enters a segment" and "Decided ... triggers on Entered = Yes" |
| Creates workflows left on; the sandbox gate (record gate property AND path checkbox); production's additional gate property after the E2E test | 1 request (end of the 11/25 B4-PROD bullet, plus one new bullet) | [G17] |
| Care Coordinator `no_owner` clear decided ("Clear (built)") | 4 | Case rows (entity table, section 3); BCBA rows (entity table, section 5) |
| NJ `Aetna` / `Cigna` options now in the sandbox | 3 | The three BCBA credential-label notes of the first update |
| End-to-end test rules, test records, after the test | 1 request (three new bullets) | [G20] after the last bullet |
| Sweep retry exemptions (two approved 11/23, third "1. Recommendation: keep.") | 1 | Architecture tab, "11/17 — Approved design" |
| Fresh label read unproven for a screen edit; label testing paused | 1 | Architecture tab, after the 11/25 fresh-read note |
| SSN not a mapped field | 1 | Architecture tab, end of "Checks that come before any start" |
| Same Function App with a settings switch at cutover | 1 | Architecture tab, end of "11/17 — Start rules" |

## Verification (re-read after the write)

- **Pre-existing text unchanged; each insert present exactly once at its position.** For every tab, the old text with the 15 inserts applied at their indexes (highest first) equals the new text exactly. Holds for all six tabs; Agent Context Index, Change Log, Lucid and Github Repo & Azure are untouched.
  - `t.0`: 191,002 → 195,614 (+4,612)
  - `t.yjiornmys9tz`: 12,564 → 13,454 (+890)
- **Counts in the new text:** the NJ note appears 3 times, the Case and BCBA `no_owner` notes 2 times each, every other insert once (as sent).
- **Headings:** same headingId, style and text in every tab (Agent Context Index 8, `t.0` 33, Change Log 21, Architecture 5). No heading added.
- **New paragraphs:** `t.0` +4 (= the 4 line breaks inserted); empty paragraphs unchanged (157). The gate bullet is NORMAL_TEXT in the [G17] list (`kix.w8e0gpk1ymd3`, same as "Sandbox testing (Zeke, set up 11/17)"); the three E2E bullets are NORMAL_TEXT in the [G20] list (`kix.rf484y703evg`, same as "Each round:"). Architecture tab: no new paragraphs.
- **Links:** the character before each insert carries no link, so no inserted text is linked.

## Not written, and follow-ups

- Left out, with reasons, in the preview: O-29 (no answer), O-61 ("Please log" ambiguous), NM/VA and the 1 PM switch (no new rule; the doc already holds them), the "13 ... deploying for creates only today" plan (conflicts with "Pause here"), the second sandbox user ID (privacy), unlabelled short answers, orchestrator recommendations and readings not confirmed by Zeke.
- **Brief correction:** "SSN ... is never sent or read" was not written. Decision 68 (11/24, "Yes, with SSN guard") sends back on an update the SSN CentralReach already holds and stops the update when it is masked. The insert says only that SSN is not a mapped field and the integration maps no SSN.
- **Status line to update later:** the gate insert says "Status 11/25: being built". Once BUILD-PLAN decision 76 is built and deployed, a later dated note can say so.
- No Agent Context Index lines added: no new section code or heading was created.
- Scripts and both reads: session scratchpad `gw/r2/` (`build.py`, `inserts.json`, `bodies.json`, `before.json`, `after.json`).
