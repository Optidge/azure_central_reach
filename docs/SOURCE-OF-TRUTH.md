# Source of truth: where to start

Last checked: 2026-12-27. This file is an index. It says where things live, not what their status is. When a workstream gets a new state file, or a path or the branch below changes, update this page.

**Active branch: `architecture-update`.** The start steps, hard limits and state file rules are in [`AGENTS.md`](../AGENTS.md) at the repo root. Read it first if it isn't already loaded.

**Reading this on GitHub?** The repo is public, so client information stays off it (see `AGENTS.md`, hard limits). Everything under `NOTES/`, `TWO-WAY-SYNC-STATE-2026-12-23.md` and `SANDBOX-TESTING-HANDOFF.md` are on Zeke's Mac only, so their links don't open here. On 2026-12-27 40 files with client information were taken out of this branch and its history, so some links in older docs don't open either.

## Active workstreams

| Workstream | State file | Where the newest state is |
| --- | --- | --- |
| Two-way sync (review and plan) | [`TWO-WAY-SYNC-STATE-2026-12-23.md`](workstreams/architecture-update/TWO-WAY-SYNC-STATE-2026-12-23.md) | Last `## ENTRY`, plus its items in [`CLOSING-ENTRY-GAPS.md`](../NOTES/rules-review-2026-12-25/CLOSING-ENTRY-GAPS.md) until the next entry picks them up |
| Create triggers and Active/Inactive status | [`HANDOFF-CREATE-TRIGGERS-2026-12-22.md`](../NOTES/HANDOFF-CREATE-TRIGGERS-2026-12-22.md) | Last `## ENTRY`, plus its items in [`CLOSING-ENTRY-GAPS.md`](../NOTES/rules-review-2026-12-25/CLOSING-ENTRY-GAPS.md) until the next entry picks them up |
| Reply to Sara | [`SARA-REPLY-STATE-2026-12-23.md`](../NOTES/SARA-REPLY-STATE-2026-12-23.md) | COMPLETE (Zeke, 2026-12-25). Last `## ENTRY` |
| Cutover backlog list | [`HANDOFF-CUTOVER-BACKLOG-2026-12-17.md`](../NOTES/HANDOFF-CUTOVER-BACKLOG-2026-12-17.md) | Last `## ENTRY`, plus its items in [`CLOSING-ENTRY-GAPS.md`](../NOTES/rules-review-2026-12-25/CLOSING-ENTRY-GAPS.md) until the next entry picks them up |
| Sandbox end-to-end run | [`NEW-CHAT-PROMPT-RUN-2026-12-16-B.md`](workstreams/architecture-update/NEW-CHAT-PROMPT-RUN-2026-12-16-B.md) | The "PAUSED by Zeke, 2026-12-19" section at the top (only in the newer copy on Zeke's Mac). Steps are in [`ONE-DAY-RUN-PLAN-2026-12-16.md`](workstreams/architecture-update/ONE-DAY-RUN-PLAN-2026-12-16.md). `SANDBOX-TESTING-HANDOFF.md` is older. Before resuming, read the newest Create triggers entry: `scripts/sandbox/e2e-plan.mjs` still uses the old rules |
| Context handling (no build work) | [`CONTEXT-HANDLING-STATE-2026-12-25.md`](../NOTES/CONTEXT-HANDLING-STATE-2026-12-25.md) | Last `## ENTRY` |

## Current create and status rules (12/22)

The code follows these, with 2,326 of 2,326 offline tests passing on 2026-12-27. Not deployed, and not tested live. Details: [`README.md`](../README.md), "The create signal" and the two bullets after it.

- **Client (Case):** created at Intake Complete.
- **BCBA:** created when a valid `@unitedcareaba.com` email is entered.
- **BT/RBT:** created when Hiring Checkpoint is Cleared to be Assigned and a confirmed start date is filled.
- **Status:** everyone enters Active. A change of `entered_in_centralreach` between `Yes` and `No- Made Inactive` is sent to CentralReach.

## Out of date: don't work from these as they are

| File | What is out of date |
| --- | --- |
| `scripts/sandbox/e2e-plan.mjs`, `e2e-plan.test.mjs`, `create-test-records.mjs`, `create-creates-workflow.mjs` | Create triggers, placeholders and status rules from before 12/22 |
| `matrix-v2/bcba.json`, `bt.json`, `ledger-results.json`, `uca-sandbox-matrix.html`, `uca-run-ledger.html` | Same. `case.json` doesn't have the 12/22 rule yet. On GitHub these are also the 12/19 copies; newer ones are on Zeke's Mac |
| `NEW-CHAT-PROMPT-RUN-2026-12-16-B.md`, `ONE-DAY-RUN-PLAN-2026-12-16.md` | A paused run on the old rules. The GitHub copies are from 12/19; newer ones are on Zeke's Mac |
| `BUILD-PLAN.md` | Create, placeholder and status rules from before 12/22. Requirement IDs are still used |
| `requirement-tests.json` | No 12/22 rules, and line 27 names a test that no longer exists. JSON can't hold a comment, so it is noted here |

## Business rules and mappings

When these and the repo disagree, follow these and tell Zeke. The Google links are kept off GitHub: they are in `NOTES/GOOGLE-LINKS.md` on Zeke's Mac.

| Source | Role |
| --- | --- |
| Requirements / Open Questions (Google Doc) | The working requirements since 2026-12-02. The newest dated note in a cell wins. |
| Changelog / Config (Google Doc) | Change log, setup and configuration. |
| Sara's metadata workbook | Decides which CentralReach labels are sent and removed. |
| [`matrix-v2/`](workstreams/architecture-update/matrix-v2/) | Sandbox test matrix per entity (`case.json`, `bcba.json`, `bt.json`). |

The earlier single guide, "CentralReach to HubSpot Integration (Optidge V2, Oct 2026)", was replaced by the two Docs on 2026-12-02. Don't add a copy of the guide to this repo unless Zeke asks.

## Older reference (check against the code before relying on it)

| File | Last commit | What it holds |
| --- | --- | --- |
| [`BUILD-PLAN.md`](workstreams/architecture-update/BUILD-PLAN.md) | 2026-12-15 (out-of-date note added 2026-12-27) | Build rules and requirement IDs. Names the earlier guide as its authority |
| [`hubspot-centralreach-field-mappings-current-state.md`](hubspot-centralreach-field-mappings-current-state.md) | 2026-11-16 | Field mappings in the code at that date |
| [`Sandbox props & labels_summary.md`](Sandbox%20props%20%26%20labels_summary.md) | 2026-10-27 | Sandbox property and label tracker, and the production sensitive-data list |
| [`centralreach-metadata-and-labels-discovery.md`](centralreach-metadata-and-labels-discovery.md) | 2026-10-27 | CentralReach metadata field and label IDs, and the scripts that found them |

## Historical: don't use unless Zeke asks

- `docs/workstreams/session-run/` and `docs/workstreams/sandbox-integration/`. They describe the earlier `sandbox-integration` / PR #6 line, whose commits are already in `architecture-update`.
- Every other folder in `docs/workstreams/` except `architecture-update/`. Inside `architecture-update/`, use the files named above and the ones the newest state entry names.
- `docs/plans/`, `docs/session-logs/`
- `docs/Azure_repo_recovery_handoff.md`, `docs/Change Detection Completion Phase.md`, `docs/open-items.md`
