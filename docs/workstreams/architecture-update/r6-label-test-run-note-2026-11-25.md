# R-6 label read-lag test: run note (2026-11-25)

Script: `scripts/sandbox/test-cr-label-read-lag.mjs`. Plan: `r6-label-read-lag-options-2026-11-25.md` section 5, in the two parts agreed on 2026-11-25. Review: `r6-label-test-script-review-2026-11-25.md` (verdict SAFE AFTER LISTED FIXES); every must-fix (M1-M5) and should-fix (S1-S9) in it is applied. **Production calls** (CentralReach has no sandbox), on test employee **5338681** only.

Not run by Claude against CentralReach. Checked with `node --check`, the dry runs, and 15 offline runs against a fake CentralReach (a throwaway harness in the session's temp folder, not in the repo: fake settings, a stand-in `fetch`, time sped up 50 times, no credentials, no network). Cases and results are at the end of this note.

## What it does

| Part | What happens | Your clicks | CR calls | Time |
|---|---|---|---|---|
| 1 | Reads the labels (the original list), adds **School 1052688** by API, then reads at +3, +45, +120 and +320 s three ways: plain (as the integration reads), with the headers `Cache-Control: no-cache` and `Pragma: no-cache`, and with a throwaway `?_t=<ms>`. Then posts the original list back and confirms it by read. | none | 10 to 21 | 1 to 10 min |
| 2 | Reads the labels once (the "prime" read), then asks you to add **Clinic 1052655** by hand. Reads the same three ways at +3, +45, +120 and +320 s after you press Enter. Then asks you to remove it, posts the original list by API anyway, and confirms it by read. | 2 | 8 to 19 | 2 to 12 min, plus your clicks |

The two parts use different labels on purpose: a stale answer left over from Part 1 can never look like a Part 2 result. Neither label is mapped, managed or sent by the integration, and 5338681 has no HubSpot record, so no integration run touches its labels during the test.

## Step 0: check the CentralReach screen first (before Part 1)

Open test employee **5338681** on the CentralReach screen and check two things:

1. **The labels it holds now** are exactly the four it rested on in the 2026-11-20 label test (BUILD-PLAN section 4): **All Employees 1052618, Behavior Technician NY 1052630, Clinical 1052643, NY Employee 1132655**. The script stops before any write if its first read shows anything else.
   - If the screen shows a different list on purpose (someone changed the record since 11/20), add `--expect-labels <the IDs on the screen, comma-separated>` to both commands. Never include School or Clinic; the script refuses them.
2. **The label editor offers both School and Clinic.** Both are client labels (under "Client Service Location" 1052616) and 5338681 is an employee, so CentralReach may not offer them, or may silently ignore them, on an employee.
   - If either is not offered: **do not run.** Tell Claude which labels the editor does offer. The fix is to pick an employee-category label that is in neither the integration's sendable nor its managed list, and change the script's test label.

Close or leave the screen; reload it before you touch it again (see Part 2).

## Commands (from the repo root)

```bash
# Dry runs: print the planned calls. Load no settings, make no call.
node scripts/sandbox/test-cr-label-read-lag.mjs --part 1
node scripts/sandbox/test-cr-label-read-lag.mjs --part 2

# Part 1 (no clicks)
NODE_USE_ENV_PROXY=1 node scripts/sandbox/test-cr-label-read-lag.mjs --part 1 --run

# WAIT at least 5 minutes (10 is safer), with no label reads or edits on 5338681 in between.

# Part 2 (two clicks). Have employee 5338681 open on the CentralReach screen first.
NODE_USE_ENV_PROXY=1 node scripts/sandbox/test-cr-label-read-lag.mjs --part 2 --run
```

Run the two parts as two commands. `--part both` is retired: the script refuses it.

### The gap between Part 1 and Part 2

A label read can show an answer up to about 3 minutes old (lags seen: 122 to 193 s). If Part 2 started right after Part 1, its first read could still show School, and the script would take that stale list as the list to restore. Two guards stop this:

- **The script enforces the gap.** Every label call writes its time to a state file in the OS temp folder (`cr-label-lag-state-5338681.json`, mode 600, a timestamp and Part 1's lag seconds only). A run refuses to start, with zero calls, until 300 s after the last label call, and prints how long to wait. If the state file is missing (for example after a reboot), the run prints a NOTE and relies on the next guard.
- **The first read must equal the resting list.** If it shows School or Clinic, or differs in any way from the four expected labels, the run stops before any write, prompt or restore file.

## What you click, and when (Part 2)

1. Before you start, open test employee **5338681** on the CentralReach screen, on the labels section, ready to edit.
2. Start the command. When the terminal prints `>>> ZEKE, NOW`, **reload the screen**, add the label **Clinic**, save, and **press Enter the moment the save completes**. Do it within 60 seconds of that line. Over 90 seconds, the result is `INCONCLUSIVE` (a cache may have expired first) and Part 2 has to be repeated after another 5-minute gap.
3. Wait. The script reads for about 5.5 minutes and prints the results. Do not press Enter in this time; a stray Enter is ignored at the next prompt.
4. When it prints `>>> ZEKE, NOW` again, **reload the screen**, remove **Clinic**, save, and press Enter. The script then always posts the original list by API (it changes nothing if your removal worked) and confirms it by read.

Never save from a screen that was open before an API change: reload first, or the old screen can write the old label set back.

If you press nothing for 5 minutes at either prompt, the script restores the original list by API and stops.

## How to read the output

- Each read line: seconds since the change, the read kind, whether the label is `SHOWN`, the full label list (IDs and names), and the names of any cache headers CentralReach returned.
- `PASS` / `FAIL` lines: the gap, the record check, the first read against the resting list, the POST, whether the plain read showed the change in the first round, whether each bypass kind showed it in the first round while plain did not, and whether the original list was confirmed at the end.
- After a Part 2 run, one line compares the plain-read lag of the API write (Part 1, from the state file) with that of the hand edit (Part 2).
- The last line, `VERDICT:`, names the fix option or says why there is none:

| Verdict starts with | Meaning | Next step |
|---|---|---|
| `Option 1` | A bypass read showed the change in the first round (+3 s) while the plain read did not. The verdict names exactly what to send (both no-cache headers, or the query value). | Build Option 1 with the named read kind. |
| `Option 2` | No bypass showed it sooner; the plain read caught up later. | Option 2, but only after plan step A (a hand edit with no label read in the 5 minutes before it) shows at once. If step A is also stale, Option 3a. |
| `Option 3a` | No read showed the change within 320 s, or CentralReach ignored the label on this employee. | Check the screen: if the label is there, ask CentralReach (Option 3a). If it is not, the label was ignored; see step 0. |
| `no fix proven needed` | The plain read showed the change at once, after a prime read made just before it. | R-6 was not reproduced; decide whether to repeat the test. |
| `INCONCLUSIVE` | The data cannot support a verdict. The reason is printed: polling was cut short or made no round; a plain read failed; the prime read was more than 90 s before the hand edit; or a bypass first showed the change only in a later round (a cache expiring between two reads looks the same, so it is not Option 1). | Repeat the part after a 5-minute gap. No fix option follows from it. |

The verdict comes from the part that ran. A Part 1 verdict is tagged "Part 1 only": it covers an API write, not the R-6 hand-edit case.

## Restore

- Before the first write (or the first prompt), the script saves the original label IDs to a mode-600 file in the OS temp folder: `cr-label-lag-restore-5338681.json`. The script prints the exact path. The original list is only ever the first read after it passed the resting-list check.
- On an error, Ctrl-C (press it once), the call cap or the time cap, it posts the original list back and says whether a read confirmed it.
- **Ctrl-C during a restore** does not stop it: the script prints that the restore continues. A second Ctrl-C abandons the restore and exits with code 2, keeping the file.
- A second Ctrl-C before the restore starts quits at once: code 2 if something was written, 1 if not.
- The file is deleted only after the original list is confirmed. If it is still there, the next run refuses to start.
- To restore from the file:

```bash
NODE_USE_ENV_PROXY=1 node scripts/sandbox/test-cr-label-read-lag.mjs --restore --run
```

This takes about 4 minutes. It confirms with a plain read 240 s after the POST, because before then a lagging read could still show the old list.

- **Manual fallback** (the file is gone, for example after a reboot, or the restore keeps failing): reload the CentralReach screen and set 5338681's labels to the resting four: **All Employees 1052618, Behavior Technician NY 1052630, Clinical 1052643, NY Employee 1132655** (or the list you gave with `--expect-labels`).

Exit codes: 0 done, 1 stopped with nothing left to undo, 2 restore **not** confirmed (including a restore abandoned with a second Ctrl-C). On exit code 2, run `--restore --run`, or set the labels on the CentralReach screen.

## Limits built in

- Contact allow-list: 5338681 only. The run stops unless a read shows the same contactId and "Azure Test" in the last name.
- The only non-GET calls are the token POST and the label POST on 5338681. The POST body must be the original list, or the original list plus School. An empty list is never sent. Clinic is never sent by API.
- At most 30 CentralReach calls per run (5 of them kept for a restore). At most 30 minutes, plus 8 minutes for a restore. Each part checks before its write or prompt that it has calls for every read round.
- Nothing printed but label IDs and names, timings, and HTTP status codes. No token, settings value, header sent or raw response.
- The record check's GET returns the whole record, including an `ssn` key (blank on 11/24). The script never inspects, keeps or prints it; it looks only at the contactId, last name and type, and prints yes/no. Dropping the record check would avoid that read, but is the less safe choice.

## Not covered

- Plan **step A** (a hand edit with no label read in the 5 minutes before it) is not in the two agreed parts. It is needed only if the verdict is `Option 2`.
- If 5338681's last name does not hold "Azure Test" (not verified in the repo), the script stops after 2 calls and writes nothing.
- The cache-lifetime reasoning (about 120 s) is a hypothesis from the options doc. The last read round at +320 s and the INCONCLUSIVE rules keep the verdict sound whichever way it falls.

## Offline checks (2026-11-25)

`node --check` passes. Dry runs of `--part 1`, `--part 2` and `--restore` make no call and write no file; `--part both`, a non-allow-listed contact, and `--expect-labels` holding School are refused. Fake CentralReach runs (each in a fresh temp folder):

| Case | Result |
|---|---|
| First read shows School (Part 1) | Stopped, 0 label POSTs, no restore file |
| First read shows Clinic (Part 2) | Stopped before the prompt, 0 label POSTs |
| First read differs from the resting four | Stopped, 0 label POSTs |
| Part 2 started 60 s after the last label call | Stopped with 0 calls ("wait N s more") |
| Ctrl-C right after the Part 1 POST (zero read rounds) | Restored and confirmed; `INCONCLUSIVE - no read round` |
| Bypass first seen at the +120 s round, plain at +320 s | `INCONCLUSIVE`, not Option 1; restored |
| Cache expiring between the plain and bypass reads of the +120 s round | `INCONCLUSIVE`, not Option 1; restored |
| Plain reads fail while polling | `INCONCLUSIVE - a plain read failed`; restored |
| Prime read 150 s before the hand edit, plain shows at once | `INCONCLUSIVE - the prime read was ...`, not "no fix"; restored |
| Ctrl-C once during a restore | Restore continued and was confirmed; exit 0 |
| Ctrl-C twice during a restore | Abandoned; exit 2; restore file kept |
| Normal Part 1 (bypass fresh at +3 s, plain at +320 s) | `Option 1` naming both headers; 13 calls; restored |
| Normal Part 2 after a 6-minute gap | `Option 1`; comparison line with Part 1; one POST after the removal; 11 calls; restored |
| Extra Enter typed during polling | Ignored at the removal prompt; restored |

## Result of Part 2 (2026-11-25): INCONCLUSIVE, then paused

Part 1 (API write of School 1052688 on test employee 5338681): 10 CentralReach calls, 7.9 s; plain read showed the change at +3.2 s, no-cache headers +3.3 s, query param +3.4 s. Lag not reproduced for an API write. Restore confirmed.

Zeke then said: "Pause on the label testing please".

Part 2 (hand-add of Clinic 1052655 on the CentralReach screen) was started but no Enter was pressed within the 5-minute wait. The script re-posted the original four labels and stopped: 5 CentralReach calls, 542.4 s. Verdict: INCONCLUSIVE, the test did not reach its reads. No label was changed by hand. Final list confirmed equal to the resting four [1052618, 1052630, 1052643, 1132655].

The R-6 screen-edit case is still untested. Label testing is paused on Zeke's word. The chosen fix (a fresh label read immediately before every label write) stands as the builder item. CentralReach calls today: 17.
