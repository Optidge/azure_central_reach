# R-6: staff labels undone by a stale label read — mechanism and fix options (2026-11-25)

Analysis only. No code changed, no live call made. Written because Zeke answered question 12 (R-6) on 2026-11-25: "no, please resolve this so our labels are added correctly." (`QUESTIONS-FOR-ZEKE-2026-11-25.md:45`).

## 1. Summary

- CentralReach has only one way to write labels: `POST /contacts/{id}/labels`, which **replaces the whole label set**. There is no "add one label" or "remove one label" call (CR API list: `../central_reach_test_integration/central_reach_docs/CentralReach_Enhanced_APIs_Fast_&_Secure.md:845-857` lists only GET and POST for contact labels).
- So every integration label write must include the staff's own labels, and the only place to learn them is a read. If that read is stale, the POST deletes a label staff just added (or re-adds one staff just removed).
- The "about 150 s" is **not a measured limit**. It is a margin chosen above one measured value (122 s). The worst case is not known.
- **The key fact has never been measured:** every lag observation is an API write followed by an API read. Nobody has timed a label added **by hand on the CR screen** and then read through the API. That is the R-6 case.
- The logged observations fit a **read cache** (a read is stale only if the same contact's labels were read through the API in the previous ~2 minutes) better than a **slow database copy** (every read is ~2 minutes behind). This is not proven. It decides which fix works.
- **Recommendation:** run a ~20-call live diagnostic on a test record first (section 5), then build Option 1 or Option 2. If the diagnostic shows a slow database copy, R-6 cannot be fully closed in our code, and United Care should be told that plainly (Option 3).

## 2. The exact mechanism (question 1)

### 2.1 Which call adds and which replaces

| Call | Behaviour | Evidence |
|---|---|---|
| `POST /contacts/{id}/labels` `{ labels: [{ labelId }] }` | Replaces the whole set. Left out = removed. Empty list = all cleared. Unknown ID ignored. | `BUILD-PLAN.md:235-245` (11/20 test on `5338681`); memory note `centralreach-api-from-sandbox.md:21`; code comment `src/lib/centralReachClient.mjs:909-911` |
| `GET /contacts/{id}/labels` | The only source for the staff labels. Can show an old set after a write. | `BUILD-PLAN.md:240, 242` |
| Add-one / remove-one call | **Does not exist** in the documented API. | CR API doc lines 845-857 above |

### 2.2 What the integration reads before it writes

Both entities use the same sender. The client worker calls it at `src/workflows/clientSyncWorkflow.mjs:850-866`; the employee worker at `src/workflows/employeeSyncWorkflow.mjs:1231-1252`. The label step runs on every run that is not a `noop`.

Inside `updateContactLabels` (`src/lib/centralReachClient.mjs:978-1039`):

1. **Inside 150 s of the integration's own last POST** (`:998-1008`, window check `:956-971`, `LABEL_POST_WINDOW_SECONDS = 150` at `src/lib/retry.mjs:21`): no POST at all. Safe.
2. **Otherwise, a fresh read**: `current = GET /contacts/{id}/labels` (`:1010`, reader `:870-889`).
3. **Set to post** = `current` minus every label the integration manages, plus every label it requires now (`labelSetToPost`, `:829-836`).
4. **No POST if nothing changes** (`:1019-1022`). This is the existing guard ("L.2"): if only staff labels differ, nothing is written.
5. Catalog read (`:1026`), then **the POST of the full set** (`:1036`, `postContactLabels` `:916-936`).
6. Three read-backs, 5 s apart (`:1037`, `:940-954`; constants `:817-818`). If they do not show the set, the run ends `CR_LABEL_POST_UNCONFIRMED` and retries after 150 s (`src/lib/retry.mjs:165-173`; workers `clientSyncWorkflow.mjs:886-888`, `employeeSyncWorkflow.mjs:1303-1305`).

### 2.3 Where a stale read deletes a staff label

At step 2. If staff added label S in CentralReach and the read does not show S yet, then `current` has no S, the set to post has no S, and the POST at step 5 replaces CR's set — **S is deleted**. Step 4 does not save it, because the POST is happening anyway (the integration's own labels changed).

The same thing in reverse: if staff **removed** a non-integration label and the read still shows it, the POST puts it back.

There is also a second, much smaller gap that no read can close: a staff edit in the 1-3 seconds between the read (step 2) and the POST (step 5).

### 2.4 The tracker wording is slightly off

The tracker and question 12 say "within about 150 s **of** an integration label write". The real exposure is a staff edit made **within the read lag before** an integration POST (`BUILD-PLAN.md:1200` states it correctly). The 150 s after the integration's own POST is actually protected (step 1), apart from the retry case in 3(a) below.

### 2.5 Is "about 150 s" measured?

No. 150 s is a margin chosen above the 122 s seen on 11/20. The observations, all API write then API read:

| When | What was seen | Source |
|---|---|---|
| 11/20 step 1 | Label added by POST: read showed it **at once** | `BUILD-PLAN.md:239` |
| 11/20 steps 2 and 4 | Read showed the old set until **122 s** | `BUILD-PLAN.md:240, 242` |
| 11/20 step 3 | Old set "straight after", new set "a minute or two later" | `BUILD-PLAN.md:241` |
| 11/23 BT/RBT 1 create | First read straight after create showed the contact form's labels | `sandbox-rounds/round-1-log.md:95` |
| 11/23 BCBA create | Still stale at ~85-90 s; confirmed at ~6.5 min (no read in between) | `round-1-log.md:97-99, 112` |
| 11/23 Case create | Stale at ~15 s, ~57 s and ~66 s; confirmed by ~193 s | `round-1-log.md:116-121` |

`WAVE-2-LOG.md:280` (V39) records the same: "Not shown: 150 s as an upper bound". The planned 8-call lag test (`BUILD-PLAN.md:1099`) did not run; the tracker now says to log confirm times during the retest instead (LC8, `open-items-tracker/review-2-sandbox-retest.md:53`). **A staff edit on the CR screen has never been timed.**

### 2.6 What the pattern suggests (not proven)

Every stale read above came after **an earlier API read of the same contact's labels** within roughly 2 minutes (the read before the POST, or the previous step's polling). Every immediate read (11/20 step 1, the BT/RBT 1 create) had no recent read before it. That fits a response cache that keeps a contact's label answer for about 2 minutes. A slow database copy would have made 11/20 step 1 and the BT/RBT 1 read stale too, and they were not.

If it is a cache, a staff edit is invisible only when our integration read that contact's labels in the previous ~2 minutes. If it is a slow copy, every staff edit is invisible for ~2 minutes or more. The diagnostic in section 5 settles this.

## 3. Is the risk real? (question 2)

| Case | Clients (Case → CR client) | Employees (BCBA, BT/RBT) |
|---|---|---|
| **(a) Create** | First POST: very low. The contact did not exist before the run, so staff cannot have labelled it; only the 1-3 s gap applies. **But the retry is exposed:** creates usually end `CR_LABEL_POST_UNCONFIRMED` (`round-1-log.md:155`) and retry 150 s later. If that retry's read is still stale (the Case was still stale at 66 s; the BCBA at ~90 s), it re-posts the set and deletes any label intake staff added in those 2-3 minutes. That is exactly when staff are likely to be working on a new record. | Same code, same exposure. |
| **(b) Update** | Real when a HubSpot change alters the integration's own labels (Active/Inactive, staffing label) and staff edited that client's labels within the lag before. Updates that do not change integration labels never POST (`centralReachClient.mjs:1019-1022`), so they are safe. | Real when type, credential, state or billing-hold labels change (tests at `src/tests/smoke/laneLLabelSender.test.mjs:264-311`). |
| **(c) Label removals** | Removing an **integration** label is safe: what to remove comes from the mapper, not from the read. A **staff removal** of a non-integration label inside the lag is undone (the label comes back). | Same. |

**Can it drop an integration-written label?** Not through a stale read. Required labels are always added from the mapper (`centralReachClient.mjs:833-834`), whatever the read shows. A stale read that still shows the pre-POST set leads to a repeat POST of the same set, which is harmless for integration labels. Two separate, smaller gaps, outside R-6:
- If a staff member saves labels on the CR screen from a screen opened before our POST, CentralReach may drop our labels (depends on how the CR screen saves; not tested). The integration re-adds them only on the record's next non-`noop` run.
- The run lease is per HubSpot record (`clientSyncWorkflow.mjs:299-300`). Two HubSpot records linked to the same CR contact could post at the same time. This is assumed not to happen.

## 4. Fix options (question 3), simplest first

### Rejected: build the set from our own saved last POST instead of a read

Because the POST replaces the whole set, a set built from our saved `lastLabelPost` would delete **every** staff label added since that POST, not only ones added in the last 2 minutes. That is worse than today. The saved set is already used for the one thing it can do safely: deciding not to post inside the window (`centralReachClient.mjs:998-1008`).

### Rejected: a check read after the write

After our POST, CentralReach's true set **is** our set. A later read can never show the staff label we overwrote, so a check read cannot detect R-6. It only confirms our own write, and that is already done (step 6).

### Option 1 — Force a fresh read (bypass the cache)

**Applies if** the diagnostic shows the staleness is a cache and a no-cache header or a unique query value gets a fresh answer.

- **What changes:** `readContactLabelIds` (`src/lib/centralReachClient.mjs:870-889`) sends `Cache-Control: no-cache` (or a throwaway query value such as `?_t=<ms>`, whichever the test proves). `crSend` (`:316-339`) gets an optional `headers` / `params` pass-through. About 10 lines. The 150 s window, the read-backs and L.2 stay as they are.
- **What it cannot fix:** a slow database copy; the 1-3 s gap between read and POST; a CR screen save from an old screen (section 3).
- **CR calls:** no extra calls. It should **save** calls: read-backs would confirm at once, so most creates and label changes stop needing a retry run (round 1: every create needed 1-2 retries, each about 4-6 calls). It also mostly closes R-19 (`BUILD-PLAN.md:1216`).
- **New failure modes:** CentralReach may refuse an unknown query value (a 400 would stop every label step; the test must show 200). CentralReach may later change its caching and quietly ignore the header; a check in the retest should catch that.
- **Tests:** a unit test that the label GET (and only that call) carries the header or value; the existing `[L.3]` tests stay. **Live proof:** yes, on a test record (section 5, steps C and D).

### Option 2 — Never read labels just after another label read

**Applies if** the diagnostic shows the staleness follows a recent read, but no header or query value bypasses it.

- **What changes:**
  - The link record saves `lastLabelReadAt` per CR contact (`src/lib/linkRecord.mjs:118-180`), next to `lastLabelPost`.
  - Before the read that leads to a POST, if this contact's labels were read less than about 180 s ago, the sender does not read. The run ends with a new temporary code (for example `CR_LABEL_READ_TOO_SOON`), retrying when the 180 s are up.
  - The three immediate read-backs are dropped. They are the reads that make the next read stale, and they never confirmed in round 1. Confirmation moves to the retry, which already happens today.
- **What it cannot fix:** a slow database copy; the 1-3 s gap; reads by other systems using United Care's API key, if the cache is shared between them (unknown).
- **CR calls:** 3 fewer per POST (the read-backs), plus one extra deferred run when two label-changing runs for the same contact come within 3 minutes (rare; about 4-6 calls each). About the same in total.
- **New failure modes:** more Cosmos state per contact; labels reach CentralReach up to about 3 minutes later; one more error code to document and alert on; a failed save of `lastLabelReadAt` must not block the run (treat it as "read just now").
- **Tests:** unit tests for the deferral, the missing read-backs, confirmation on the retry, and saving `lastLabelReadAt` on both workers. **Live proof:** yes, the same R-6 test as Option 1.

### Option 3 — If CentralReach's data is simply behind: ask CentralReach, and reduce exposure

**Applies if** the diagnostic shows every read is behind, whatever we do. Then no read-based code can see a staff edit made in the minutes before our POST, and R-6 cannot be fully closed on our side.

- **3a. Ask CentralReach** (no code): is there a consistent read option, or an add-one / remove-one label call? Either would close R-6 completely.
- **3b. Move label changes to a quiet hour** (code): the worker marks the contact `labelsDirty` instead of posting during the day; a nightly timer posts the changes (for example at 2 AM Eastern). Before posting, it reads twice, at least the lag apart, and puts the contact off another night if non-integration labels changed between the two reads (staff are active).
  - **What it cannot fix:** a staff edit in the minutes before the nightly POST (unlikely at night). Labels reach CentralReach up to a day late. That is a business decision for United Care (staffing dashboards, Active/Inactive).
  - **CR calls:** about 5 per changed contact per night (2 reads, catalog, POST, check); the daytime label reads go away. About neutral.
  - **New failure modes:** a new timer function and a Cosmos query for dirty records; a missed night delays labels another day; more moving parts. This goes against "keep it simple", so only if 3a fails and United Care accepts the delay.
  - **Tests:** unit tests for the flag, the timer and the double read. **Live proof:** partly, by starting the timer by hand on a test record.

## 5. Recommendation (question 4)

1. **Do not change code yet. Run the diagnostic first.** It costs about 20-25 CentralReach calls (against 150,000 a month) and about an hour, including Zeke's hand edits. It answers the two questions no one has measured: does a hand edit lag at all, and is the lag a cache. Use a test record only: test client `5384589` or test employee `5338681`, restored afterwards. A script prints the time of every read; Zeke notes the time of each click.

   | Step | What | Calls | Tells us |
   |---|---|---|---|
   | A | No label read for 5 min. Zeke adds a label by hand. Read at 5 s, 60 s, 180 s. | 3 | Is a hand edit visible at once when nothing read the contact recently? |
   | B | Read once (prime). Within 10 s Zeke removes that label by hand. Read at 5, 30, 60, 90, 120, 150, 180 s. | 8 | Does a recent read make a hand edit invisible, and for how long? (This is the R-6 case.) |
   | C | Prime read, Zeke adds a label by hand, then at once: a read with `Cache-Control: no-cache`, a read with a throwaway query value, a plain read. | 4 | Can the cache be bypassed? Does CR accept the query value? |
   | D | Same as C with an API POST instead of a hand edit, then a restore POST. | about 6 | Same answer for our own writes (read-backs, R-19). |

2. **Then:**
   - A shows at once, B is stale, C shows a bypass works → **Option 1.** Smallest change; it also removes the retry noise from every create.
   - A shows at once, B is stale, no bypass → **Option 2.**
   - A is stale as well → **Option 3a**, and tell United Care plainly that the last few minutes cannot be closed in our code. Option 3b only if they accept next-day labels.
3. **After the fix, a live R-6 test on a test record** (needs Zeke's go-ahead, per the BUILD-PLAN rule for CR writes): prime a read, Zeke adds label School `1052688` by hand, then within 30 s make a HubSpot change that alters an integration label on the same record. Pass: School is still there after the POST, and the integration's label change is applied. Record it against BR19.
4. **Update the tracker wording for R-6** to "a staff label edit made within the read lag **before** an integration label POST, including the retry after a create".

## 6. Assumptions I could not verify from the repo

1. A label added or removed by hand on the CR screen goes through the same lag as an API write. **Never measured**; this is what decides whether R-6 is real at all.
2. The cause of the lag (a cache tied to recent reads, or a slow database copy). The observations fit a cache (section 2.6), but nothing proves it.
3. The longest lag. Seen: none, 122 s, more than 66 s and up to 193 s, more than 90 s and up to about 6.5 min. 150 s is a chosen margin, not a limit.
4. Whether CentralReach honours `Cache-Control: no-cache`, and whether it accepts an unknown query value without a 400.
5. Whether such a cache, if it exists, is shared with other systems using United Care's API key (Option 2 depends on this).
6. That CentralReach has no add-one / remove-one label call. Based on the documented API list only; not confirmed with CentralReach.
7. That no two HubSpot records point at the same CR contact. The run lease is per HubSpot record.
8. How often staff actually change labels on a contact within minutes of an integration label change (frequency, and so the real business impact). No data in the repo.
9. How the CR screen saves labels (the whole set from the screen, or one label at a time). If it saves the whole set, a stale screen can drop integration labels. Separate from R-6, not tested.
10. That the contact form's own labels are always visible on the first read after a create. Seen once (BT/RBT 1, `round-1-log.md:95`).

## 7. Sources read

- `src/lib/centralReachClient.mjs:316-339, 785-1039, 1115-1203`; `src/lib/retry.mjs:21, 36-48, 165-173`; `src/lib/linkRecord.mjs:118-180`
- `src/workflows/clientSyncWorkflow.mjs:299-300, 783-888`; `src/workflows/employeeSyncWorkflow.mjs:1231-1305`
- Tests: `src/tests/smoke/laneLLabelSender.test.mjs` (L.1-L.4), `stage3LabelWorkerSide.test.mjs`, `stage3LabelReviewAdditions.test.mjs`. No test covers a staff label added between the read and the POST; with the replace-only POST no offline test can.
- `BUILD-PLAN.md:235-245, 405-417, 842-845, 1099, 1200, 1216, 1230, 1266`; `WAVE-2-LOG.md:280`; `sandbox-rounds/round-1-log.md:91-155, 183`; `open-items-tracker/review-2-sandbox-retest.md:53, 78, 366-369, 406`; `QUESTIONS-FOR-ZEKE-2026-11-25.md:34, 45`; memory note `centralreach-api-from-sandbox.md:21`
- `../central_reach_test_integration/central_reach_docs/CentralReach_Enhanced_APIs_Fast_&_Secure.md:845-857`
