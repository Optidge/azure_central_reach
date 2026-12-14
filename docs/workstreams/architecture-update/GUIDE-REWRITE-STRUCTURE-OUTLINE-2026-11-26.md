# Guide rewrite: proposed structure (for Zeke's review, 2026-11-26)

Status: APPROVED by Zeke 2026-11-26 (12 pieces; technical detail in the same row; one cross-entity label piece plus a linked label list on each entity piece; ID scheme confirmed; entity field-map tables kept as tables). Working rules: guide-v3/REWRITE-SPEC.md. The Google Doc is untouched.

## What the four sources say, and what it means here

| Finding | Source | What it means for the guide |
|---|---|---|
| Superseded or conflicting text beside the current rule is the one proven cause of wrong answers (correct decisions fell to about a third). | Ferri Benedetti, "Does whispering to agents in docs help?" | Each requirement shows ONE current statement. Older positions move to the decision log, marked superseded. Today the guide stacks dated notes beside older ones. |
| An explicit, current "this is the rule" statement is what works. Addressing agents by name, or a separate agent version, gives no gain. | Ferri Benedetti; Johnson, "Agent-directed notes in doc pages" | One text for every reader. No agent tab, no client tab. |
| Agents silently lose content on long pages: over about 100,000 characters is cut; keep pieces under 50,000. | Carey; agent-docs-spec v0.6.0 | The guide is about 284,000 characters of text (2.7 MB through the Docs connector). It must be split into pieces that each fit. |
| Tabs flatten into one long text; later tabs may never be read. | Carey; agent-docs-spec | Order matters: index and current requirements first, change log and archive last. Nothing required may live only in a late tab. |
| Split by meaning, not by size. Each piece names its subject and starts with real content. | agent-docs-spec | One piece per entity or topic, each opening with a title and a one-line summary. |
| One index listing every piece, and a one-line pointer to it at the top of each piece. | Johnson; Carey; agent-docs-spec | A "Start here" page; every other page begins with a pointer to it. |
| A Markdown copy of the same content is the sanctioned route for a private doc. It must not drift from the source. | Johnson; Carey; agent-docs-spec | The repo Markdown files and the Google Doc hold the same content, piece for piece. |

Limits of the evidence: the experiments are small and mostly on Claude models, and the spec is written for public doc sites, so applying it to a Google Doc plus a repo copy is by analogy. None of the sources covers change logs; the decision-log design below is my own.

## Proposed structure: 12 pieces, same content in both places

Each piece is one Markdown file in the repo and one tab in the new Google Doc, in this order. Each stays under 50,000 characters; a piece that grows past that is split by meaning (for example Case fields and Case labels).

| # | Piece | Holds |
|---|---|---|
| 00 | Start here | What the integration does, "current as of" date, how to read a requirement row and its status, the list of pieces with a one-line description each, count of open questions by owner. |
| 01 | Rules for every entity | Create and update rules, the gate, blank-value and error rules, how labels are managed, required create fields. |
| 02 | Case requirements | Every Case field, staffing rule and Case label as requirement rows. |
| 03 | BCBA requirements | Every BCBA field, status rule and BCBA label as requirement rows. |
| 04 | BT/RBT requirements | Every BT/RBT field, status rule and BT/RBT label as requirement rows. |
| 05 | Labels and how HubSpot sets them | Per label: what adds it, what removes it, the CentralReach ID, whether it exists in CentralReach, and what sets the driving property in production (staff, a named workflow, or a sync). |
| 06 | Open questions | Every undecided item, grouped by who must answer (Zeke, United Care), each linked to its requirement. |
| 07 | Decision log | Dated entries, newest first. Each has an ID, who said it, the original message verbatim, and the requirement IDs it changed. |
| 08 | Reference tables | CentralReach label and field IDs, HubSpot properties and stored option values, object, stage and association IDs, production versus sandbox differences. |
| 09 | HubSpot workflows | Production and sandbox workflows the integration depends on, the webhook definition, what to turn on in the sandbox. |
| 10 | Architecture and operations | Change detection, the poller, Azure and repository references. |
| 11 | Archive | Old text kept verbatim and marked superseded, with a pointer to what replaced it. Nothing is deleted. |

## One requirement row

Plain requirement first, technical detail after it in the same row. The sources argue against putting the technical half somewhere a reader may never reach, so it is not in a separate tab; only lookup tables (piece 08) are separate.

| Part | Example |
|---|---|
| ID (old IDs as aliases) | CASE-F-010 (was C10, CASE-069, CASE-070) |
| Requirement, plain words | Send the care coordinator's first name, last name and email to CentralReach as three lines, only when the coordinator is ready. |
| Status | Decided / Proposed / Open (Zeke) / Open (United Care) / Not mapped |
| Latest decision | 2026-11-25, Zeke, decision log D-2026-11-25-04 |
| HubSpot | Case: `care_coordinator_first_name`, `care_coordinator_last_name`, `care_coordinator_email`, `coordinator_export_status` = `ready` (sandbox only, to be deployed) |
| CentralReach | Client metadata "Care Coordinator", 138851 |
| On create / on update | Sent when ready / updated when any of the four change |
| Built? | Yes, or "code change needed: ..." |
| Open question | Link to piece 06, if any |

ID scheme: `ENTITY-TYPE-NNN`, entity = CASE, BCBA, BT, ALL; type = F (field), L (label), R (rule). Old IDs stay as aliases on the row and in one alias table in piece 08.

## What goes in from this week

The 35 answered and 9 settled cards as decided rows; the 43 undecided cards in piece 06; the live-read ID table and portal differences in piece 08; the label workflow findings in pieces 05 and 09 (after their independent review); the pending guide preview (31 inserts) folded in instead of written to the old doc.

## Decisions needed from Zeke

1. Is this 12-piece structure approved?
2. Technical detail in the same row as the plain requirement (recommended, per the sources), or in its own tab as first asked?
3. Labels: one cross-entity piece (05) plus a short label list on each entity piece that links to it (recommended), or labels only on the entity pieces?
4. ID scheme `CASE-F-010` approved?
