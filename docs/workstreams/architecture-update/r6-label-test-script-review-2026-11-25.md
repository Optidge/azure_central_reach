# R-6 label read-lag test: independent script review (2026-11-25)

Reviewed: `scripts/sandbox/test-cr-label-read-lag.mjs` (684 lines) and `r6-label-test-run-note-2026-11-25.md`. Background read: `r6-label-read-lag-options-2026-11-25.md`, `src/lib/centralReachClient.mjs:316-339, 810-1039`, `scripts/sandbox/check-cr-remaining-sendback.mjs:117-200, 280-296`, `scripts/sandbox/check-cr-record.mjs:108-145`, `BUILD-PLAN.md:230-248`, `cr-catalog-snapshot.json`, `requirements-review-2026-11-24/05-client-labels.md:98-100`, memory note `centralreach-api-from-sandbox.md`.

What I ran: `node --check` only (passes). The dry run was refused by the session's permission classifier, so I did not run it. Its code path (`main` at :634-638 calls `dryRun` at :570-606) loads no settings, makes no call and writes no file. It reads only the repo's catalog snapshot (:114-120) and checks whether the restore file exists (:575). No credentials were loaded and no network call was made.

## 1. Summary

**Verdict: SAFE AFTER LISTED FIXES.**

The request door is sound. Every call goes through one guard, the contact ID is fixed to 5338681, the record check runs before any write, every POST body is checked against the original list, and secrets are never printed.

Two problems remain:

- **Wrong restore target (safety).** The "original list" comes from a single plain read, and nothing checks it against the record's known resting labels. If Part 2 runs within about 2 minutes of Part 1, as the run note invites, that read can be stale and still show School. The same happens in reverse if Part 1 runs soon after Part 2 (stale Clinic). The script then treats the stale list as the original, restores to it, and deletes the restore file, so the record ends with a test label. That breaks the "end exactly as it started" rule.
- **Misleading verdicts (result validity).** The verdict can wrongly name Option 1 (a cache expiry between reads looks like a bypass), Option 3a (polling cut short), or "no fix proven needed" (prime read too old).

## 2. Findings by question

### Q1. Request guard, contact ID and record check

| Check | Result | Evidence |
|---|---|---|
| One door for every request | Yes. `fetch` appears only once, inside `send`, which calls `checkAllowed` first. | `:202`, `:212` (grep: no other `fetch`, `http`, `request` or `process.env`) |
| Non-GET calls allowed | Two only. The token POST, when the URL exactly equals `CR_TOKEN_URL`. The label POST, when the path equals `/contacts/5338681/labels` and the body matches an allowed set. Everything else is refused. | `:181`, `:184-189`, `:190` |
| GETs allowed | The contact record, the labels (plain, or with the `?_t=<digits>` query), and the catalog. | `:183`, `:110` |
| Empty POST | Refused. | `:186` |
| Contact ID override | Not possible to a non-test record. `--contact` must be on a frozen one-entry allow-list, and no environment variable is read. | `:46`, `:90`, `:94-96`; no `process.env` |
| Record check before the first write | Yes. `checkTestRecord` runs before Part 1 or Part 2 (`:626`) and before `--restore` (`:619`). It requires the contactId to match and "Azure Test" in the last name (type is checked only if present). | `:273-282` |
| What the record check reads | `GET /contacts/employee/5338681` returns the whole record. The 11/24 run showed it includes an `ssn` key (blank then; `sandbox-rounds/cr-unmapped-fields-run-2026-11-24.txt:56`). The script looks only at `contactId`, `lastName` and `type`, and prints only yes/no. The status is the only thing `send` prints (`:230`). | `:275-280` |

Wording to correct: ":27 The SSN is never read" and run note :73 are not literally true. The record GET returns the `ssn` key in memory. It is not inspected, kept or printed, the same as the established `check-cr-remaining-sendback.mjs:285`. The client should decide whether that is acceptable. If not, the only alternative is to drop the record check, which is the less safe choice.

Unverified: whether 5338681's last name holds "Azure Test". Nothing in the repo shows it; the 11/24 run shows only `lastName:text(22)`. If it does not, the script stops safely after 2 calls (run note :78).

### Q2. The label POST body

- **Body shape: correct.** The guard compares the IDs actually sent with `allowedPostSets` (`:185-187`). Part 1 sends `original + School` (`:463`). A restore sends `original` (`:407`). Part 2 allows only `original` (`:491`), so Clinic is never posted by API.
- **The original list is captured before any write, and saved before any write.** Part 1 reads it at `:450-453` and saves the file at `:459` before the POST at `:463`. Part 2 reads it at `:481-485` and saves the file at `:492` before the prompt. The file is mode 600, IDs only, and refuses to overwrite (`:322`).
- **MUST-FIX: the original list comes from one plain read that may be stale.** This is the very bug under test.
  - Part 1 then Part 2 (the order in the run note). Part 1 stops polling once the plain read shows School (`:359`). The restore is then confirmed with a bypass kind (`:380-388`), so the plain cache can still hold `original + School` for about 2 minutes. If Part 2 starts in that window:
    - `:484` takes `original + School` as the original. Only Clinic is checked (`:490`).
    - The restore file and every restore then post `original + School`, and the confirmation succeeds against that wrong list.
    - The file is deleted (`:630`) and **the record ends with School**.
  - Part 2 then Part 1 (reverse order). The stale read holds Clinic. `:457` checks only School, so Part 1 posts `original + Clinic + School`. That makes Clinic real, and the record ends with Clinic.
  - The same stale prime read also distorts Part 2's own measurement: the cache timer started at Part 1's read, not the prime read.

### Q3. Restore and verification

| Path | Behaviour | Evidence |
|---|---|---|
| Normal end, Part 1 | POST the original list, then confirm by read. If not confirmed, stop. | `:473-475` |
| Normal end, Part 2 | Zeke removes the label by hand, then the script confirms by read. If not confirmed, it restores by API. | `:510-523` |
| Error, call cap, time cap, Ctrl-C, no Enter in 5 min | All of these throw and land in the `main` catch, which restores once if a write may exist (`dirty` is set before the write: `:462`, `:494`). The restore uses the 5-call reserve and is not aborted by the run timer. | `:657-664`, `:203`, `:208`, `:386`, `:394` |
| `--restore --run` | Reads the file, runs the record check, POSTs, then confirms with a plain read at +240 s. | `:613-622` |
| Hard limit (38 min) | Exits with code 2 and prints the path of the restore file. | `:650-653` |

**Is the verification reliable?** Mostly.

- A read kind that showed the change earlier cannot fall back to the pre-change answer, so a later read of that kind showing the original list is genuine (`:376-390`).
- When no kind ever showed the change, the fallback is a plain read 240 s after the restore (`:392-397`). With a lag longer than about 7 minutes, that read could show the old list and confirm falsely. This only matters when the true state is not the original list.
- After an API restore POST, a false confirmation needs a 200 answer that was not applied, which is unlikely.
- **The weak path is Part 2's hand removal.** If Zeke's save fails and no kind is trusted, a stale read can "confirm", and the record ends with Clinic (`:514-520`).

**What the client sees if the restore cannot be confirmed:**

- A `FAIL ... restore confirmed: NO` line, then `FAIL final list equals the original: NO ...; restore file kept ...; run --restore --run`, and exit code 2 (`:418`, `:673-677`).
- The original list is printed at `:454` and `:670`. The manual fix is `--restore --run`, or setting the labels on the CR screen.
- Fallback if the temp file is gone (for example after a reboot): the resting set from `BUILD-PLAN.md:235`, which is 1052618, 1052630, 1052643, 1132655.

**Gap:** a Ctrl-C pressed once *during* a restore exits immediately with code 130, without the confirmation (`:642-644`). The run note says one press restores (:56) and lists no code 130 (:66).

### Q4. The two test labels (School 1052688, Clinic 1052655)

- **Neither drives anything in the integration.**
  - Neither ID appears in `src` outside a smoke test, where School is used as a kept staff label (`src/tests/smoke/laneLLabelSender.test.mjs:41`).
  - Neither is in `CENTRAL_REACH_SENDABLE_LABEL_IDS` (`src/constants/centralReach.mjs:90-120`).
  - Neither is mapped (guide-extract-2026-11-24 L386, L666; `05-client-labels.md:98-99`: "Not mapped, not managed, not sendable").
  - The poller is off (`05-client-labels.md:376`).
- **The script's checks:**
  - School: it checks the live catalog (`:295-299`, Part 1 runs only, `:627`) and that the record does not hold it (`:457`).
  - Clinic: it checks only that the record does not hold it (`:490`). A Part 2-only run never checks the catalog. That is acceptable, because the API never posts Clinic.
- **Risk:** both are children of **"Client Service Location" 1052616** (`cr-catalog-snapshot.json:71-73, 156-158, 181-183`), and 5338681 is an *employee*. Two unknowns follow:
  - CentralReach may silently ignore a client-category label on an employee, as it ignores unknown IDs (`BUILD-PLAN.md:245`). School would then never show, which gives a false "Option 3a".
  - The employee label editor on the CR screen may not offer Clinic at all.

### Q5. Does the test answer the question?

- **Fresh read possible?** Partly. Plain, header and query reads are compared every round.
  - **False-"no-cache works" risk (MUST-FIX):** `bypassOf` (`:544-549`) and the printout at `:538` count any round where a bypass kind saw the change before plain did. Within a round, the reads are made a fraction of a second apart, plain first (`:366-371`). Part 1's POST comes about 1 s after the prime read, and the suspected cache lifetime is about 120-122 s, so the **+120 s round sits on the expiry boundary**. Plain at 120.0 s can be stale while header at 120.5 s is fresh only because the cache expired in between. That would yield "Option 1" from a timing accident.
  - Option 1 is only useful if the bypass gives a fresh read straight away, so the right test is "bypass shown in the +3 s round while plain was not".
- **Lag length:** coarse. Rounds at 3, 45, 120 and 200 s only bound it (`:61`).
  - Once a bypass kind shows the change it is no longer read (`:358`). But a bypass read in round N may refresh a shared cache, which would shorten plain's measured lag in round N+1.
  - If the cache lifetime resets on every read (a sliding cache), the plain reads at 45 and 120 s keep it alive (gaps of 42, 75 and 80 s, all under 120 s). Plain may then never show within 200 s, which gives a false "Option 3a" when the real answer is Option 2.
- **Hand edit compared with API write:** both parts produce `firstSeen` values, but the verdict uses only Part 2 when it ran (`:552`), and no line compares Part 1 with Part 2.
- **The verdict maps to the fix options correctly in principle** (`:551-567` matches options doc §5 and run note :44-49). There are three gaps besides the +120 s boundary:
  - **MUST-FIX, false "Option 3a" with `--part both`.** Part 1 can use up to 21 calls. Part 2 then has `normalLeft()` of 25 − 22 = 3, which equals `PART2_CONFIRM_RESERVE`, so polling makes **zero reads** (`:360-362`). `firstSeen.plain` stays null and the verdict says "Option 3a ... within 200 s" (`:566`, `:528` uses `ROUND_OFFSETS_S.at(-1)` even for rounds never run). Zeke has also already been prompted to hand-edit.
  - **MUST-FIX, false "no fix proven needed".** The age of the prime read (`primeAgeS`, `:505`) is printed but never used. If Zeke takes more than about 120 s to save, the cache has expired and plain shows the label at +3 s.
  - **Minor.** The header variant sends both `Cache-Control: no-cache` and `Pragma: no-cache` (`:305`), but the Option 1 text names only the first.

### Q6. Output hygiene, caps and the run note

- **Output hygiene: clean.**
  - Settings: only missing *names* are printed, and the JSON parse error is not passed on (`:130-141`).
  - Never printed: the token, sent headers, `BASE` or the token URL. Refusal messages print an internal path or "(another host)" (`:190`).
  - Responses: only the status code, label IDs and names, and the *names* of cache headers (`:193-198`, `:230`, `:312`).
  - Unexpected errors: `error.name` only (`:658`, `:681`).
- **Caps.**
  - Calls: 30 in total, including the token, with 5 kept for a restore (`:56-57`, `:203-204`). The call count is printed at `:675`.
  - Time: 30 minutes, plus 8 minutes for a restore (`:58-59`, `:649-653`).
- **The run note matches the script** in commands, offsets, call ranges (10-21 / 7-18 / 22), the 5-minute Enter wait, the 240 s restore check and the file path. Mismatches and omissions:
  - :56 "Ctrl-C (press it once)" restores. That is not true during a restore phase, and code 130 is undocumented.
  - :27 "Part 2 may poll less" understates the problem: it may not poll at all, and still gives a verdict.
  - It is missing: wait between parts; reload the CR screen before touching it after an API restore; check that the employee label editor offers Clinic; and the resting four labels as the manual fallback.
  - :3 claims offline runs against a fake CentralReach. No such harness is in the repo, so I could not verify that claim.
- **Input handling.** An extra Enter typed at prompt 1 stays buffered while stdin is paused, and on resume it answers prompt 2 at once (`:426-445`). The result is an API restore while Zeke is still editing (end state still correct; unnecessary calls).

## 3. Must-fix (before running)

| # | Line | Change |
|---|---|---|
| M1 | `:457` and `:490` | Stop if the first label read of either part shows **School or Clinic**: `if (ctx.original.includes(PART1_LABEL.id) \|\| ctx.original.includes(PART2_LABEL.id)) stop("A test label shows: a lagging read from an earlier part. Wait 5 min, rerun.")`. Also add `const RESTING = [1052618, 1052630, 1052643, 1132655]` (`BUILD-PLAN.md:235`) and stop on any difference from the first read, printing both lists. That way the restore target is never taken from a stale read. |
| M2 | `:486-488` | In `--part both`, stop instead of printing a NOTE when the prime read differs from the original list. Simpler still: remove `both` from `:93` and run note :27. |
| M3 | `:360-362`, `:373`, `:528`, `:556-566` | Record the last round actually read (`lastOffset` = the offset of the last completed round). If the plain read was never made, or rounds were skipped for budget, the verdict is "no result (polling cut short)", never "Option 3a". Check the Part 2 budget *before* the prompt at `:495` and stop if it cannot cover all four rounds. |
| M4 | `:547` and `:538` | Count a bypass as working only if it showed the change in the **+3 s round** while plain did not (`p.firstSeen[v] !== null && p.firstSeen[v] <= ROUND_OFFSETS_S[0] + 5 && plainLag`). If a bypass showed the change sooner but in a later round, print "bypass shortened the lag but gave no fresh read: not Option 1" and fall through to the Option 2 / 3a branches. |
| M5 | `:556-560` | If `ctx.p2.primeAgeS > 90`, the verdict is "inconclusive: the prime read was N s before the edit; repeat with the edit within 60 s", not "no fix proven needed". |

## 4. Should-fix

| # | Line | Change |
|---|---|---|
| S1 | `:514-521` | After the hand removal, always POST the original list (idempotent), then confirm. The end state then depends on the POST's 200, not on Zeke's click or a possibly stale read. It costs one call from the reserve. |
| S2 | `:642-644` | A Ctrl-C during a restore should print "restore in progress; Ctrl-C again to abandon" and exit with code 2, not 130. Or update run note :56 and :66 to match. |
| S3 | `:61` | Make the last gap longer than the suspected cache lifetime, for example `[3, 45, 120, 320]`, so that a sliding cache kept alive by the polling still shows the change. Without this, the result is a false "Option 3a". Update run note :9 and :33 (about 2 minutes longer). |
| S4 | `:305`, `:70` | Test `Cache-Control` and `Pragma` as two separate kinds, or name both in the Option 1 verdict, so the fix sends exactly what was proven. |
| S5 | `:52-53` and run note | Before running, Zeke confirms on the CR screen that 5338681's label editor offers School and Clinic (they are client "Client Service Location" labels; the test record is an employee). The "Option 3a" text at `:566` should add "or CentralReach ignored the label: check the screen". If either is not offered, pick an employee-category label that is in neither the sendable nor the managed lists. |
| S6 | `:426-445` | Clear any typed input when a prompt starts (ignore data that arrives within 1 s of `resume`), so an extra Enter cannot answer the next prompt. |
| S7 | `:27`, run note :73 | Correct the wording to: "The record GET returns the whole record, including an `ssn` key (blank on 11/24). The script never inspects, keeps or prints it." |
| S8 | `:676` | Add one line comparing Part 1 and Part 2 `firstSeen` (API write vs hand edit), which is the third question the test is meant to answer. |
| S9 | Run note | Add these instructions:<br>- wait at least 5 minutes between Part 1 and Part 2, with no label reads in between;<br>- reload the CR screen before any edit after an API restore, and never save from an old screen;<br>- list the resting four labels as the manual fallback;<br>- drop or substantiate the "offline runs against a fake CentralReach" claim (:3). |

## 5. Risks and assumptions not settled here

- 5338681's last name contains "Azure Test" (unverified; if not, the script stops safely).
- 5338681 has no HubSpot record and nothing else reads its labels during the test (taken from the script's comment `:44` and run note :12; not verified against HubSpot).
- The cache-lifetime and boundary reasoning in Q5 rests on the options doc's hypothesis (§2.6), which is itself unproven. The fixes above make the verdict robust to it either way.

## 6. Validation after the fixes

- `node --check`, then the dry runs for `--part 1`, `--part 2` and `--restore`, then the offline fake-CR runs. Run these cases:
  - first read showing School;
  - first read showing Clinic;
  - first read different from the resting four;
  - `--part both` with the budget exhausted;
  - bypass first seen at +120 s only;
  - prime age of 150 s;
  - Ctrl-C during a restore.
- Each case should produce a stop, or "no result" / "inconclusive", never an Option verdict. Each should end with the record equal to the original list.
- Report the call count from each real run (cap 150,000 a month).
