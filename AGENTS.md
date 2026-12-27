# UCA: HubSpot to CentralReach (this repo)

The Optidge `AGENTS.md` in the folder above also applies. The start steps, hard limits and state file rules live here only; state entries, memories and other docs point here. Standing rules in memory, and a workstream's own rules in its newest entry, still apply. Where a workstream's rule is stricter, follow it. Change a rule here, one line at a time, only on Zeke's word.

## Session start, and after every compact

1. Work in the main checkout: `/Users/zeke/Desktop/projects/client_projects/Optidge/azure_central_reach`. The active branch is `architecture-update`. `NOTES/` is not in this repo's git, so other worktrees don't have it.
2. Find your workstream in `docs/SOURCE-OF-TRUTH.md`. Read only the state its table names, normally the last `## ENTRY`.
3. Run `git status -sb` and `git log -3 --oneline`. If they disagree with the state, trust git and tell Zeke.
4. Tell Zeke the goal, their intent and the next step. Ask all your clarifying questions, then wait for the OK.

## Hard limits

- HubSpot production (`50317927`) is read-only. HubSpot writes and tests go to the sandbox (`52311591`). `50850427` is retired.
- HubSpot sandbox: writes to test records need no ask. Other sandbox changes, such as workflows or properties, need Zeke's go (Zeke, 2026-12-25; replaces "sandbox writes need Zeke's go" in the 2026-12-24 Create triggers entry).
- CentralReach has no sandbox. Read-only calls need no ask; report the call count. Writes go only to new test records made for the run or records Zeke named, with no ask at each step (Zeke, 2026-12-25).
- Never open the CentralReach screen in a browser; ask Zeke for a screenshot.
- No deploy, Azure change or production write without Zeke's go. CentralReach test-record writes under the rule above are the one exception.
- Commit only on Zeke's word. Push only to `origin/architecture-update`, never `main`, and never force-push (one exception: Zeke approved a force-push on 2026-12-27 to remove client information from this branch's history). Never merge PR #2 or PR #3.
- The GitHub repo is public. Never commit or push client information: names, contact details, dates of birth or identifiers of real clients, guardians or staff, or any per-person HubSpot production or CentralReach record, even with no name. This covers code, docs, data exports, test output, screenshots, file names and commit messages. Keep it local, in `NOTES/` or a git-ignored path. Before every commit and push, check the staged files for it; if unsure, hold the file and ask Zeke (Zeke, 2026-12-27).
- Stage files by path, never `git add -A`. Never commit `NOTES/`, `.env`, `local.settings.json`, `.claude/`, `hs-lib.mjs`, `hs-props.mjs` or `cutover-backlog-intent-2026-12-16.html`.
- The checkout holds uncommitted work from more than one chat. Don't revert, stash or commit it.
- The two guide Docs: edits are paused by Zeke since 12/23. Check the newest Create triggers entry before editing.
- Never open or print `.env`, `local.settings.json`, tokens or credentials.
- CentralReach quota: 150,000 calls a month.
- Never write down Social Security-shaped values. No names, emails or identifiers of real people in reports: counts and value patterns only.

## Main chat and workers

- The main chat only orchestrates. It reads the newest state entry, worker reports and the lines it is about to edit. Anything over 100 lines or two files, and any skill, goes to a background worker, which saves details to a file and returns under 300 words (Zeke, 2026-12-25).

## State files

- Append-only. Add a new `## ENTRY <date, time UTC>` at the end; never edit or delete an earlier one.
- Goal and intent stay in Zeke's exact words. Project rules are not restated; the entry points here and lists only its workstream's own rules.
- One chat writes to a state file at a time.
- `NOTES/` is its own local git repo, with no remote (Zeke, 2026-12-25). After each new entry there, commit it in that repo, with no ask; it is the only commit that needs none, and `add -A` is allowed only there. The commit limits above still apply to this repo. First check that `git -C NOTES rev-parse --show-toplevel` ends in `/NOTES`; if it doesn't, stop, because the command would act on this repo.
