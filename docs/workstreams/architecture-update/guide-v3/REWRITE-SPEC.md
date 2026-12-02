# Guide rewrite spec (v3), 2026-11-26

Working rules for every drafter and reviewer of the rewritten CR-HubSpot Integration Guide. Approved by Zeke 2026-11-26 (structure, same-row technical detail, cross-entity label piece, ID scheme). The Google Doc is NOT touched: the rewrite is Markdown files in this folder.

## Sources (read-only)
S = /private/tmp/claude-501/-Users-zeke-Desktop-projects-client-projects-Optidge-azure-central-reach/8785865d-d08b-450c-8ff8-7e39a70e1ed8/scratchpad
N = /Users/zeke/Library/Application Support/Claude/side-session-notes/local_bc98707f-3df0-4ef6-b29b-7ab5307a38d4
W = this repo folder's parent: docs/workstreams/architecture-update
- OLD GUIDE (the content to carry over; authority): $S/guide.txt, 2148 lines. Tabs in it: Agent Context Index L1-174; main guide L175-1571; Change Log L1572-1986; Change detection Architecture L1987-2127; Lucid L2128-2133; Github Repo & Azure L2134-2148. Long lines are tables.
- Row extractions already made from the old guide (use them, verify against guide.txt): $N/worker-A-case-draft.md, worker-B-bcba-draft.md, worker-C-btrbt-draft.md; Sara's workbook rows: $N/worker-D-workbook-draft.md.
- This week's reviewed results: $N/final-cards.json (87 cards: status ANSWERED / PARTLY / OPEN, who, answer, citations, conflict, code_change, facts, hubspot, centralreach); $N/recheck-3.json card O4 (93 CentralReach IDs verified).
- $W/LABEL-FLOW-PRODUCTION-2026-11-25.md (production workflows that set label-driving properties; independently reviewed).
- $W/GUIDE-UPDATE-PREVIEW-3-2026-11-25.md (31 confirmed inserts + ID table, never written to the old doc: fold in).
- Live definitions: $S/hs-defs/*.json (HubSpot properties, both portals), /Users/zeke/Desktop/projects/client_projects/Optidge/central_reach_test_integration/output_files/*.json (CentralReach labels and metadata fields).
- Design inputs: $W/GUIDE-REWRITE-STRUCTURE-OUTLINE-2026-11-26.md, $N/source-1..5 notes.

## Hard rules
- Read-only everywhere except the files your prompt names. No network calls. No Google Drive edit. No git writes. Never open .env or local.settings.json. No secrets, tokens, emails or a person's record values in any file. First names that the old guide already uses for the people who made decisions (Zeke, Danny, Sara) are allowed in the decision log.
- NOTHING IS LOST. Every line of the old guide ends up either (a) restated as a current requirement / rule / reference row, (b) quoted verbatim in the decision log, or (c) verbatim in the archive. You record where each old line range went in your coverage file.
- NOTHING IS INVENTED. Every statement traces to the old guide, a reviewed card, a live read, or the label-flow file. Where sources disagree and no dated note settles it, the row's status is Open and both texts go to piece 06.
- ONE CURRENT STATEMENT per requirement. Superseded text never sits beside the current rule: it lives only in the decision log or archive. Newest dated note wins.

## The 12 pieces (file = future Google Doc tab, same order)
00-start-here.md, 01-rules-all-entities.md, 02-case-requirements.md, 03-bcba-requirements.md, 04-btrbt-requirements.md, 05-labels.md, 06-open-questions.md, 07-decision-log.md, 08-reference-tables.md, 09-hubspot-workflows.md, 10-architecture-operations.md, 11-archive.md
Each file: under 50,000 characters (hard limit; if a piece cannot fit, split by meaning into e.g. 02a-case-fields.md / 02b-case-staffing-labels.md and say so in your final message). Starts with: `# <Title naming the entity or topic>`, then one line `> Index: 00-start-here.md. Current as of <date of last material change> (latest decision <ID>).`, then a 1-3 sentence summary, then real content. Headings name the entity ("BCBA fields", not "Fields"). Plain language a non-developer HubSpot admin can read; internal names, option values and IDs exact, in backticks. No agent-only notes, no "for agents" wording.

## Requirement rows (pieces 01-05)
The entity field-map TABLES of the old guide are KEPT AS TABLES (Zeke's instruction): one Markdown table per group (e.g. "Case core fields", "Case metadata fields", "Case staffing", "Case labels"), one row per requirement, with these columns in this order:
| ID | Requirement (plain words) | Status | Latest decision | HubSpot (object · `property` · stored value; portals) | CentralReach (name · ID · exists) | On create | On update | Built | Open question |
- ID: ENTITY-TYPE-NNN. ENTITY = CASE, BCBA, BT, ALL. TYPE = F (field), L (label), R (rule). Three digits, in table order, e.g. CASE-F-010. Old IDs (C10, CASE-070, B4, BL6, T2, U-26, LV-41, ...) go in parentheses after the new ID as "was ...", and in the alias table in piece 08.
- Status: exactly one of Decided / Proposed / Open (Zeke) / Open (United Care) / Not mapped.
- Latest decision: decision ID + date + who + one sentence, so the row stands alone. Decision IDs are defined in 07-decision-log.md (format D-YYYY-MM-DD-NN); use the ID from that file; if no logged decision exists write "original guide" .
- Portals: "production and sandbox" / "sandbox only, to be deployed to production" / "production only" / "not readable in production (sensitive)".
- Built: "yes" / "no" / "code change needed: ..." (from the cards' code_change).
- Open question: the piece-06 question ID (Q-NNN) or blank.
- Rows the guide explicitly marks not mapped stay in the table with status Not mapped (they are requirements too: "do not send").
Below a table, short notes are allowed only for rules that do not fit a cell (formats, examples). No dated history there.

## Decision log (piece 07) — rules from the change-log review
Append-only, newest first. One entry per decision: `### D-YYYY-MM-DD-NN — <one-line decision>`, then: Date; Who; Source (email / call / chat / comment / doc note / live read); Changes (requirement IDs); Supersedes / Superseded by (decision IDs); Status (current / superseded); the original message or note VERBATIM as a quote. An old entry is never edited except to set "Superseded by". Findings from live reads are logged as source "live read" with who = the reader. Entity pieces carry no change log.
Piece 00 states: "If it is not in the body of this guide, it is not decided" and the comment rule (a comment never changes a requirement; once agreed it is logged in piece 07, rows are updated, the thread is resolved with "Promoted: <ID>").

## Coverage file
Write guide-v3/_coverage/<your-piece>.md: a table of old-guide line ranges you were responsible for and where each went (file + heading or ID), plus anything you could not place.

## Wave 2 addendum (entity, rule and label drafters)
- Decision IDs exist now: guide-v3/07-decision-log.md (table of all 390 entries) and guide-v3/_decision-index.json (one object per line: id, date, who, one_line, status, topics, old_guide_lines, related_old_guide_lines, supersedes, superseded_by, file). Find the latest CURRENT decision for a row by grepping that JSON for the row's old guide line number, old requirement ID or property name; cite its ID. Never invent a decision ID. If a row has no logged decision, write "original guide".
- LABEL ROWS WITH IDs LIVE ONLY IN 05-labels.md (IDs CASE-L-NNN, BCBA-L-NNN, BT-L-NNN). Each entity piece ends with a short section "<Entity> labels" listing the label names in one compact table (label | driving property | see 05-labels.md) with no IDs; the linking pass adds them.
- Open question column: write the card id from final-cards.json (e.g. "card A13") for every row whose card is PARTLY or OPEN; the linking pass swaps in Q-NNN.
- Superseded wording that sits inside an old requirement row BEFORE its dated notes (older rule text the newest note replaced) must not be lost and must not sit beside the current rule: put it verbatim in guide-v3/11c-archive-superseded-row-wording-<your-entity>.md, each block headed with its old guide line and the requirement it belonged to.
- Field-map tables are kept whole as Markdown tables (Zeke's instruction). A cell may be long; do not split a requirement across rows.
