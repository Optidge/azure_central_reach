# Start here: the CentralReach and HubSpot integration guide for United Care ABA

> Index: 00-start-here.md (this page). Current as of 2026-12-02 (latest decision D-2026-12-02-25).

The integration sends records from HubSpot to CentralReach for United Care ABA: a Case becomes a CentralReach client, and a BCBA or a BT/RBT becomes a CentralReach employee. It creates the CentralReach record when the HubSpot record is marked Entered in CentralReach = Yes and passes the gate, and after that it pushes every change to a mapped field or label. HubSpot is the source: the only values written back to HubSpot are the CentralReach ID, the CentralReach link and six sync properties.

**Current as of 2026-12-02.** The latest entry in the decision log is D-2026-12-02-25 (2026-12-02, the check of the phone, state and gender formats that Zeke asked for). Zeke's answers to the open questions, saved on the questions page on 2026-11-26, his three rulings of 2026-12-02 and his follow-up answers of 2026-12-02 are applied to the requirement rows. Every piece carries the same line under its title, and 07-decision-log.md holds all 454 decision entries.

**If it is not in the body of this guide, it is not decided.** A comment on the document never changes a requirement. Once a comment thread is agreed, the decision is logged as a new entry in 07-decision-log.md, the requirement rows are updated, and the thread is resolved with "Promoted: <ID>".

## How to read a requirement row

Every requirement is one row of a table in pieces 01 to 05. A row stands alone: it says what is required, who decided it, where the value lives in HubSpot and in CentralReach, what happens on a create and on an update, whether it is built, and what is still open. The ten columns, with a real row as the example (BT-F-014 in 04-btrbt-requirements.md):

| Column | What it holds | In row BT-F-014 |
|---|---|---|
| ID | The requirement ID, then the old IDs in brackets as "was ...". | BT-F-014 (was T6) |
| Requirement (plain words) | What the integration must do, in plain words. One current statement; older wording is in the archive. | Work address: the full address is sent; the five HubSpot work address parts are joined into the one CentralReach field "Work address". |
| Status | One of the five statuses below. | Decided |
| Latest decision | The newest decision that sets the rule: its ID, date, who, and one sentence. "original guide" means no dated decision changed the first version. | D-2026-11-26-33 (2026-11-26, Zeke): the full address (as built). |
| HubSpot (object · `property` · stored value; portals) | The object, the internal property name, the stored value the rule reads, and the portals where the property exists. | BT/RBT · `street_address__work_`, `apartment__work`, `city__work_`, `state__work_`, `postal_code__work_`; production and sandbox |
| CentralReach (name · ID · exists) | The exact CentralReach name, its ID, and whether it exists in CentralReach. | Employee metadata · Work address · 133819 · yes |
| On create | What happens when the record is first created in CentralReach. | Joined text sent when any part is filled |
| On update | What happens on a later change. | Joined text sent when any part is filled |
| Built | "yes", "no", or the code change that is needed. | yes |
| Open question | The ID of the question in piece 06 that is still open, or blank. | blank (Q-044 was closed on 2026-11-26) |

The label rows (05a-case-labels.md, 05b-bcba-labels.md, 05c-btrbt-labels.md) have ten columns too. Two differ: "Removed when" and "How HubSpot sets it in production" take the place of "On create" and "On update".

**The five statuses**

| Status | Meaning |
|---|---|
| Decided | A dated decision, or the original guide, sets the rule. |
| Proposed | The team wrote a proposal into the guide and Zeke has not confirmed it. The row describes what is built today. No row has this status since Zeke confirmed the last proposals on 2026-12-02. |
| Open (Zeke) | Not decided. Zeke answers the question named in the row. |
| Open (United Care) | Not decided. United Care answers the question named in the row. |
| Not mapped | Decided: the integration does not send it. "Do not send" is a requirement too. |

A Decided or Not mapped row can still name a question. The rule in the row is then in force, and the question asks for a confirmation or concerns a side point.

**The ID scheme**

- A requirement ID is `ENTITY-TYPE-NNN`. ENTITY is `ALL` (every entity), `CASE`, `BCBA` or `BT` (BT/RBT). TYPE is `F` (field), `R` (rule) or `L` (label). NNN is the row's place in its table. Example: `BT-F-014` is the fourteenth field row of the BT/RBT; the earlier matrix called it T6.
- Label rows (`CASE-L`, `BCBA-L`, `BT-L`) live only in the label piece. Each entity piece ends with a list of its labels by ID.
- Old IDs (C10, CASE-070, B4, BL6, T2 and so on) are listed against the new IDs in 08d-reference-old-ids.md.
- A decision ID is `D-YYYY-MM-DD-NN`: the date and a running number for that date. A question ID is `Q-NNN`.
- Names in backticks are HubSpot internal names and stored option values, which is what the integration reads. United Care's workbook lists the labels staff see on screen; 08b-reference-hubspot-properties.md resolves each to its internal name.

## How to find the latest decision on anything

1. Find the requirement row. Search the entity piece for the property name, the CentralReach name or ID, or the label name. If you only have an old ID, look it up in 08d-reference-old-ids.md.
2. Read the row's **Latest decision** cell. It names the newest decision on that point, with its date, who made it and one sentence.
3. Open 07-decision-log.md and find that ID in the table of all entries (newest first). The table names the part file that holds the entry. The entry quotes the original message or note word for word and names the entries it replaces and the entry that replaced it.
4. If the row's **Open question** cell holds a Q ID, read that question in 06-open-questions.md before you rely on the row.

The newest dated decision wins, and where this guide and the deployed code or a repository file disagree, the guide wins (ALL-R-051 in 01-rules-all-entities.md).

## The pieces of this guide

The guide has twelve pieces, numbered 00 to 11. A piece that would be too long for one page is split into parts by meaning; a part carries the piece number and a letter. All 44 files, 1,391,097 characters in total:

| File | What it holds | Size in characters |
|---|---|---|
| 00-start-here.md | This page: what the guide is, how to read it, the list of pieces and the status of the requirements. | 17,345 |
| 01-rules-all-entities.md | The rules that hold for the Case, the BCBA and the BT/RBT alike: create and update, the gate, blank and unreadable values, labels, testing, sources of truth. | 38,045 |
| 02-case-requirements.md | Case requirements, overview: the parts of the Case piece, the Case at a glance and the list of Case labels. | 9,596 |
| 02a-case-fields.md | Case fields: the CentralReach client profile fields and the custom (metadata) client fields. | 34,017 |
| 02b-case-staffing-and-rules.md | Case staffing (names read from associations, schedules, total hours) and the Case rules. | 37,893 |
| 02c-case-fields-not-mapped.md | Case properties and values that are not sent to CentralReach, each with its reason. | 12,976 |
| 03-bcba-requirements.md | BCBA requirements, part 1: entry, identity and status rules, the BCBA fields and the list of BCBA labels. | 41,334 |
| 03a-bcba-fields-not-mapped.md | BCBA requirements, part 2: the BCBA properties and fields that are not read or sent, each with its reason. | 9,142 |
| 04-btrbt-requirements.md | BT/RBT requirements: entry, identity and status rules, the BT/RBT fields, the fields not mapped and the list of BT/RBT labels. | 39,955 |
| 05-labels.md | Labels, overview: the label rule in short, how to read a label row, labels marked "not in CentralReach yet", workflow gaps, the Case stage reference. | 18,198 |
| 05a-case-labels.md | Case labels: every CentralReach client label, what adds it, what removes it and its ID. | 47,962 |
| 05b-bcba-labels.md | BCBA labels: every CentralReach employee label for a BCBA. | 23,555 |
| 05c-btrbt-labels.md | BT/RBT labels: every CentralReach employee label for a BT/RBT. | 15,320 |
| 06-open-questions.md | Open questions, overview: the counts by owner, the closed questions with the decision that closed each, the checks Zeke requested and the confirm-only items. | 20,055 |
| 06a-open-questions-zeke.md | The open questions waiting on Zeke. | 10,330 |
| 06b-open-questions-united-care.md | The open questions waiting on United Care. | 12,877 |
| 07-decision-log.md | Decision log: its rules and one table of all 454 dated decisions, findings and client messages, newest first. | 46,803 |
| 07a-decision-log-2026-12-02-04-to-2026-12-02-25.md | Decision log entries D-2026-12-02-04 to D-2026-12-02-25, newest first: Zeke's follow-up answers of 2026-12-02, each with the answer quoted, and the format check of that day. | 25,422 |
| 07b-decision-log-2026-11-26-03-to-2026-12-02-03.md | Decision log entries D-2026-11-26-03 to D-2026-12-02-03, newest first: Zeke's answers to the open questions of 2026-11-26 and his rulings of 2026-12-02, each with the answer quoted. | 34,295 |
| 07c-decision-log-2026-11-25-137-to-2026-11-26-02.md | Decision log entries D-2026-11-25-137 to D-2026-11-26-02, newest first, each with the original message quoted. | 45,630 |
| 07d-decision-log-2026-11-25-112-to-2026-11-25-136.md | Decision log entries D-2026-11-25-112 to D-2026-11-25-136, newest first, each with the original message quoted. | 43,147 |
| 07e-decision-log-2026-11-25-079-to-2026-11-25-111.md | Decision log entries D-2026-11-25-079 to D-2026-11-25-111, newest first, each with the original message quoted. | 42,724 |
| 07f-decision-log-2026-11-25-044-to-2026-11-25-078.md | Decision log entries D-2026-11-25-044 to D-2026-11-25-078, newest first, each with the original message quoted. | 43,317 |
| 07g-decision-log-2026-11-24-49-to-2026-11-25-043.md | Decision log entries D-2026-11-24-49 to D-2026-11-25-043, newest first, each with the original message quoted. | 43,942 |
| 07h-decision-log-2026-11-23-38-to-2026-11-24-48.md | Decision log entries D-2026-11-23-38 to D-2026-11-24-48, newest first, each with the original message quoted. | 43,181 |
| 07i-decision-log-2026-11-20-04-to-2026-11-23-37.md | Decision log entries D-2026-11-20-04 to D-2026-11-23-37, newest first, each with the original message quoted. | 43,095 |
| 07j-decision-log-2026-11-17-26-to-2026-11-20-03.md | Decision log entries D-2026-11-17-26 to D-2026-11-20-03, newest first, each with the original message quoted. | 45,061 |
| 07k-decision-log-2026-11-14-06-to-2026-11-17-25.md | Decision log entries D-2026-11-14-06 to D-2026-11-17-25, newest first, each with the original message quoted. | 43,959 |
| 07l-decision-log-2026-10-29-05-to-2026-11-14-05.md | Decision log entries D-2026-10-29-05 to D-2026-11-14-05, newest first, each with the original message quoted. | 40,919 |
| 07m-decision-log-2026-10-22-01-to-2026-10-29-04.md | Decision log entries D-2026-10-22-01 to D-2026-10-29-04, newest first, each with the original message quoted. | 20,599 |
| 08a-reference-ids.md | Reference: HubSpot object, stage and association IDs, and the CentralReach label and field IDs with their exact names. | 35,177 |
| 08b-reference-hubspot-properties.md | Reference: every HubSpot property the integration reads or writes, and the workbook labels resolved to internal names. | 48,563 |
| 08c-reference-option-values-api-rules.md | Reference: stored option values that differ from what staff see, and the HubSpot API rules. | 13,498 |
| 08d-reference-old-ids.md | Reference: the old requirement IDs and the new ID that replaces each. | 21,339 |
| 09-hubspot-workflows.md | The HubSpot workflows the integration depends on, in the sandbox and in production, and what was found wrong on 2026-11-25. | 39,479 |
| 10-architecture-operations.md | How a change in HubSpot reaches CentralReach, what is running today, Azure and the repository, and the status of the old hand-off items. | 28,241 |
| 11-archive.md | Archive, overview: the rules of the archive and the list of archived blocks. | 10,087 |
| 11a-archive-old-index-and-reading-conventions.md | Archive: the old index tab, the old title block and the old reading conventions, verbatim. | 28,522 |
| 11b-archive-retired-tables-and-old-open-items.md | Archive: retired tables, the original text of the old open items and the old edit records, verbatim. | 27,549 |
| 11c-archive-superseded-row-wording-bcba.md | Archive: superseded wording from inside the old BCBA requirement rows, verbatim. | 45,946 |
| 11c-archive-superseded-row-wording-btrbt-and-rules.md | Archive: superseded wording from inside the old BT/RBT rows and the old rules for every entity, verbatim. | 49,332 |
| 11c-archive-superseded-row-wording-case.md | Archive: superseded wording from inside the old Case requirement rows, verbatim. | 35,040 |
| 11c-archive-superseded-row-wording-labels.md | Archive: superseded wording from inside the old label rows, verbatim. | 43,232 |
| 11d-archive-unplaced-lines.md | Archive: old guide lines that no other piece carried, verbatim. | 14,398 |

Pieces 01 to 05 hold the requirements. Piece 06 holds what is undecided. Piece 07 is the record of who decided what and when. Pieces 08 to 10 are reference and operations. Piece 11 keeps old text that is no longer current.

## Status of the requirements

Counted from the requirement tables of pieces 01 to 05 on 2026-12-02, after Zeke's follow-up answers: 364 rows.

| Entity | Decided | Proposed | Open (Zeke) | Open (United Care) | Not mapped | Total |
|---|---|---|---|---|---|---|
| Every entity | 51 | 0 | 1 | 0 | 2 | 54 |
| Case | 105 | 0 | 1 | 1 | 46 | 153 |
| BCBA | 61 | 0 | 0 | 0 | 22 | 83 |
| BT/RBT | 62 | 0 | 0 | 0 | 12 | 74 |
| **All requirement rows** | **279** | **0** | **2** | **1** | **82** | **364** |

The same rows by type:

| Requirement type | Decided | Proposed | Open (Zeke) | Open (United Care) | Not mapped | Total |
|---|---|---|---|---|---|---|
| Rules for every entity (`ALL-R-NNN`) | 51 | 0 | 1 | 0 | 2 | 54 |
| Case fields (`CASE-F-NNN`) | 54 | 0 | 0 | 0 | 19 | 73 |
| Case rules (`CASE-R-NNN`) | 32 | 0 | 0 | 0 | 3 | 35 |
| Case labels (`CASE-L-NNN`) | 19 | 0 | 1 | 1 | 24 | 45 |
| BCBA rules (`BCBA-R-NNN`) | 20 | 0 | 0 | 0 | 0 | 20 |
| BCBA fields (`BCBA-F-NNN`) | 24 | 0 | 0 | 0 | 14 | 38 |
| BCBA labels (`BCBA-L-NNN`) | 17 | 0 | 0 | 0 | 8 | 25 |
| BT/RBT rules (`BT-R-NNN`) | 30 | 0 | 0 | 0 | 0 | 30 |
| BT/RBT fields (`BT-F-NNN`) | 19 | 0 | 0 | 0 | 10 | 29 |
| BT/RBT labels (`BT-L-NNN`) | 13 | 0 | 0 | 0 | 2 | 15 |

One requirement row is Open (United Care): CASE-L-044 (Discharged, Q-035), where the guide's position is the rule in force until United Care answers. United Care's other open questions sit on Decided or Not mapped rows, whose rule stays in force (a Decided or Not mapped row can still name a question).

**Open questions by owner.** Piece 06 holds 26 open questions: 14 are Zeke's to answer or confirm, 10 are United Care's (one of them a confirm item) and 2 are confirm items for Danny. 39 questions are closed (06-open-questions.md, "Closed questions"), one of them (Q-037) as parked; their IDs are not reused. Six checks he asked for are listed there and not run yet.

| Group | Who answers | Questions | Where |
|---|---|---|---|
| Waiting on Zeke | Zeke | 8 | 06a-open-questions-zeke.md |
| Waiting on United Care | United Care | 9 | 06b-open-questions-united-care.md |
| Proposed in the guide, awaiting Zeke's confirmation | Zeke | 0 | 06-open-questions.md |
| Confirm only | Zeke | 6 | 06-open-questions.md |
| Confirm with Danny | Danny | 2 | 06-open-questions.md |
| Confirm with United Care | United Care | 1 | 06-open-questions.md |
| **All** | | **26** | |

One question can hold up several rows, and one row can name several questions, so the question counts and the row counts do not match one to one. United Care's open answers block production only, not the build or sandbox testing (ALL-R-013).

## Where the supporting material lives

| Material | Where | Note |
|---|---|---|
| United Care's workbook (Sara's workbook): the field and label sheets for the Case, the BCBA and the BT/RBT | Google Drive file ID `19z3vue0JSkE0QlBO34_83EirCok4q65i` | Its HubSpot column holds the labels staff see on screen (UI labels), not internal property names, and it gives no CentralReach IDs. Each workbook row is resolved to an internal name in 08b-reference-hubspot-properties.md. |
| CentralReach Integration Live Read Artifacts: each read-only script and its saved output | Google Doc ID `1fbM1ijl4yjBAxFsbxJa49CyBsFKvo0g3nmVl3ld-PE0` | The source of the CentralReach label and field IDs in 08a-reference-ids.md (reads of 2026-11-25). |
| The old guide (Version 2.0) | 11-archive.md and its parts; dated notes in 07-decision-log.md | The rule of the rewrite: every line of the old guide is restated as a current row, quoted in the decision log, or kept word for word in the archive. |

This Markdown set is the rewritten guide. The Google Doc has not been changed yet; when it is, each file becomes one tab, in the same order, with the same content.
