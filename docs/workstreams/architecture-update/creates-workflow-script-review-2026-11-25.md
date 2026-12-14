# Creates workflow script: independent review (2026-11-25)

Reviewed: `scripts/sandbox/create-creates-workflow.mjs` (501 lines) and `creates-workflow-script-note-2026-11-25.md`. Review only. No file other than this one was changed. Nothing that loads credentials or reaches the network was run. `local.settings.json` and `.env` were not opened.

Run here: `node --check` passed. The dry run (`--cutover-date 2026-11-25`) was run with `globalThis.fetch` replaced by a stub that throws. It exited 0 and the stub never fired, so the dry run makes no network call.

Sources checked: BUILD-PACKAGE-DRAFT-2026-11-23.md (:7, :82, :115, :794-:825, :943, :950, :1052), PROMOTE-WORKFLOW-PROMPT-2026-11-24.md (:28-:59, :116, :182-:193), guide-extract-2026-11-24.md (:354, :429, :818), `src/lib/syncEligibility.mjs`, `src/lib/config.mjs:152-155`, `src/constants/hubspot.mjs:34-38`, `src/workflows/clientSyncWorkflow.mjs:360-364`, `src/workflows/employeeSyncWorkflow.mjs:515-518`, `sandbox-rounds/retest-run-sheet-2026-11-24.md` (:45, :126, :162-:175), `scripts/sandbox/create-test-records.mjs` (:258, :533, :790-:807).

HubSpot docs were fetched on 2026-11-25 through the HubSpotDev tools:
- Workflows v4 guide: `api-reference/legacy/automation/workflows/guide`.
- Action and enrolment reference: `.../action-enrollment-reference`.
- List filters, legacy: `api-reference/legacy/crm/lists/list-filters`.
- Segment filters, latest: `api-reference/latest/crm/lists/filters/guide`.

The v4 flows API is documented only under "legacy" and is marked beta. No dated (2026-xx) flows API was found.

## Verdict

**SAFE TO RUN AS IS** against sandbox 52311591, in all three modes, as far as the hard constraints go:
- no production write;
- no workflow enabled, updated or deleted;
- no CRM record write.

Every correctness risk found fails closed: preflight stops, or the first POST returns HTTP 400 before anything is created. No must-fix item. The should-fix items below make the run more robust and the note more accurate. Should-fixes 6 and 7 matter for TRG-084 and for production, not for the safety of this run.

## 1. Safety

| Question | Finding | Evidence |
|---|---|---|
| Write to a portal other than 52311591? | No. Before any other call, `GET /account-info/v3/details` must return portalId 52311591 and accountType `SANDBOX`. A production token stops at that GET, which is a read. The same guard passes in `create-test-records.mjs:533`, which has already run against this sandbox. | script :274-280, :430, :484 |
| Host fixed? | Yes. `API_BASE` is a constant, and every path is a literal starting with `/` and containing only numeric ids or an `encodeURIComponent` cursor, so the origin cannot change. The guard itself checks only `url.pathname`, not the origin (should-fix 2). | :36, :257, :327, :373 |
| Allow-list applied to every request? | Yes. The only `fetch` is :261 inside `send`, and `assertAllowed` runs at :258 before it. Allowed: GETs for account-info, flows list, a flow by id, properties of the three object types, and a list by id; `POST .../flows/batch/read` (a read); and `POST /automation/v4/flows` only when mode is `write` **and** `body.isEnabled === false`. Everything else throws. | :225-245 |
| Enable, update or delete a flow? | No. No PUT, PATCH or DELETE path exists. Create is gated twice, at :241 and :455, and every payload is built with `isEnabled: false` (:183). Read-back flags any flow that reads back ON and exits 1 (:469-474). | |
| CRM record write? | No. No `/crm/v3/objects` path is on the allow-list. | :225-233 |
| Dry run avoids credentials and network? | Yes. `main` returns at :480, before `loadToken()` at :482. `printDryRun` only logs. This was confirmed by the fetch stub. | :417-427, :480 |
| `--preflight` and `--write` together | Rejected in `readArgs` before any I/O. | :97 |
| Secrets printable? | The token is used only in the header at :263 and is never logged. HTTP errors print up to 600 characters of the HubSpot response body, which does not echo the request token. **One narrow path:** if `local.settings.json` were malformed, the `JSON.parse` SyntaxError (:248) is printed at :499. Current V8 includes a snippet of the source text in that message, so part of the settings file could reach the terminal. This is unlikely because the Function App reads the same file, but it is real (should-fix 1). | :248, :263, :267, :499 |
| Redirects | `fetch` follows redirects by default. Node's fetch drops `Authorization` on a cross-origin redirect, but `redirect: "error"` would remove the question (should-fix 2). | :261 |

## 2. Specification against the record

| Part | Script | Record | Result |
|---|---|---|---|
| Objects | Deal `0-3`, BCBA `2-72890322`, BT/RBT `2-72890325`, one workflow each; no Contact | package :805, :815, :822, :825 | Matches |
| Created after cutover | `createdate` (Deal) and `hs_createdate` (custom objects), IS_AFTER the end of D | package :815, :820, :822, :1052 | Matches. Preflight confirms both are datetime (:306) |
| Entered = Yes | Case `enter_in_central_reach` CONTAINS_ALL [Yes]; employees `entered_in_centralreach` IS_ANY_OF [Yes] | `caseEntryIsYes` (contains Yes) and `employeeEntryIsYes` (exactly Yes), `syncEligibility.mjs:18-27`; guide :354, :429 | Matches the code. "Yes - Generic" and "No- Made Inactive" are excluded, as in the code |
| No CR ID | `client_id_number` / `employee_id` IS_UNKNOWN | the code's create path is "HubSpot CR ID blank after trim" (`clientSyncWorkflow.mjs:360-364`, `employeeSyncWorkflow.mjs:515-518`); package :799, :815 | Matches. Edge: a whitespace-only CR ID is "known" to HubSpot but blank to the code. That record is not enrolled and stays ungated, which is the safe direction |
| Other conditions | None | package :815, :820, :822 name exactly these three | Correct. No unsupported extra filter |
| Action property and value | `centralreach_creates_only` = `"true"` on the enrolled record | `PRODUCTION_GATE_PROPERTIES` (`config.mjs:152-155`); gate read as `true` / `"true"` (`syncEligibility.mjs:29-31`, `:59-62`) | Matches. A HubSpot single checkbox stores `"true"` |
| Re-enrolment | Off | Not stated for the creates workflow. Promote is "Re-enrollment: OFF" (PROMOTE prompt :36) | Reasonable, and stated as an assumption in the note |
| Time zone | `CUSTOM` America/New_York, 23:59:59.999, `EXCLUSIVE` | Not in the record. Package :1052 says only "the date is set at cutover" | Explicit, and the portal zone is printed (:281-284). Edge: a Colorado record created 22:00-23:59 Mountain time on D counts as D+1. Harmless if D is the day before go-live |
| Naming | `CR creates after cutover - Case/BCBA/BT/RBT` | Follows "CR promote after create - ..." (PROMOTE :28, :40, :51) | Fine; the note labels it a choice |

## 3. Payloads against the HubSpot docs

| Item | Script | Docs | Result |
|---|---|---|---|
| Flow type | `type: PLATFORM_FLOW`, `flowType: WORKFLOW` | "For contact-based workflows, set the type to CONTACT_FLOW. For all other workflow types (e.g., deal-based...) PLATFORM_FLOW" (v4 guide) | Correct for the deal and both custom objects |
| Disabled flag | `isEnabled: false` | `isEnabled` is a top-level field in the create body (v4 guide example) | Correct |
| Actions | One action: `actionId "1"`, `SINGLE_CONNECTION`, `actionTypeVersion 0`, no `connection`, `startActionId "1"`, `nextAvailableActionId "2"` | The last action in the guide's example has no `connection` | Correct |
| Set property | `actionTypeId "0-5"`, `fields.property_name`, `fields.value.staticValue`, no `association` | Reference: "Edit records `0-5`". Its example also has `association`, which is for associated records | Plausible. **Most likely preflight stop:** a set-property action built on the screen may store `value: {type: "STATIC_VALUE", staticValue: ...}`. Then the key-set comparison at :363 fails, preflight stops and prints both shapes, and the fix is one line at :177. This fails closed |
| Enrolment | `LIST_BASED`, `listFilterBranch`, `shouldReEnroll false`, `unEnrollObjectsNotMeetingCriteria false`, `reEnrollmentTriggersFilterBranches []` | Identical to the reference's "Filter-based enrollment" example | Correct |
| Branch structure | Root OR with no filters, one AND child with three filters, both with `filterBranchOperator` | "All filter definitions must start with a root-level OR ... one or more AND sub-filter branches"; the OR branch "Cannot have any filters" | Correct |
| Date filter | `TIME_POINT` / `IS_AFTER` / `timeType DATE` / `timezoneSource CUSTOM` / `zoneId` / y-m-d 23:59:59.999 / `EXCLUSIVE` / `propertyParser VALUE` / `type TIME_POINT` | Field for field the same as the "Is After Date" example in both filter guides | Correct |
| Enumeration | `operationType ENUMERATION`, `IS_ANY_OF` / `CONTAINS_ALL`, `values` | The v4 guide's own example uses upper-case `ENUMERATION`; the latest guide lists `IS_ANY_OF` and `CONTAINS_ALL` | Correct |
| Unknown | `operationType ALL_PROPERTY`, `IS_UNKNOWN`, `includeObjectsWithNoValueSet true` | The legacy guide's table names `ALL_PROPERTY`, but its text gives `IS_KNOWN` / `IS_NOT_KNOWN`. The latest guide gives `IS_UNKNOWN` (with `alltypes`). The docs disagree | **The one real API-rejection risk.** All three payloads share this filter, so a rejection is an HTTP 400 on the **first** POST and nothing is created. It cannot be silently accepted with another meaning, because neither name means "known" |

Nothing was found that would be silently accepted with a different meaning.

## 4. Idempotence and failure behaviour

- **Duplicate detection.** All flows are listed with paging (:323-331). The list endpoint returns only key fields, which the v4 guide confirms ("will only include key fields ... id, isEnabled, objectTypeId, and the latest revisionId"). The script therefore fills in missing names with `batch/read` (:332-342), and stops if any name is still missing (:343-344). An exact-name match stops the whole run before any create (:438-441, :485-488). Correct.
- **Partial creation.** The flows are created one at a time (:454-460). If flow 2 fails:
  - The client has already seen `Created "... - Case": id N`.
  - He then sees `Stopped: POST /automation/v4/flows -> HTTP 4xx: <body>` and exit 1.
  - Read-back is skipped, so the one that was created is not re-confirmed as OFF. It was sent with `isEnabled: false` (should-fix 3).
- **Re-running.** A plain re-run stops at the duplicate check: "already exists: id N". The client re-runs with `--only` for the missing objects, as note section 3 says.
- **A create that succeeds at HubSpot but loses its response.** The duplicate-name check catches it on the re-run.
- **Likely failure points.** The 400 on `IS_UNKNOWN` and the 403 for a missing `automation` scope both fail on the first POST or the first flows GET, so a partial run is unlikely.

## 5. Enrolling existing records at switch-on

- **List-based, re-enrolment off.** When the workflow is switched on, HubSpot asks whether to enrol records that already meet the criteria.
  - If the client chooses **No**, only records that newly meet all three conditions afterwards are enrolled.
  - If he chooses **Yes**, every record that currently meets them is ticked at once. That is every record created after D with Entered = Yes and no CR ID.
- **What the note says.** Note §5 step 2 says to choose **not** to enrol existing records. It also asks for a census before switch-on, and open question 4 asks to widen that census to records not flagged with `sandbox_test_field`. That is right for the sandbox.
- **The sandbox order works.** The S3b Entered values are cleared at S3c-0 (run sheet :162, :165). Switch-on is S3c-0b. Entered = Yes is set at S3c (:175), after switch-on, so the R3 / round 5 / round 7 / hand-made records newly qualify and are enrolled.
  - X02-3 (creates blank, `create-test-records.mjs:807`) must have Entered cleared before S3c-0b. Otherwise it would be enrolled later only if Entered is set again; with "No" it is not enrolled at switch-on.
  - X04-2's "Yes - Generic" and "No- Made Inactive" do not match `IS_ANY_OF [Yes]`.
- **The gap the note does not cover is production (should-fix 7).** With "No", a record created between the end of D and the switch-on moment that already has Entered = Yes is **never** enrolled. It already meets the criteria and does not "newly" meet them, so it stays out of the creates segment.
  - In production the date filter already bounds the population, so "Yes, enrol existing" is the safe choice there: nothing created before the cutover can qualify.
  - The alternative is switching on before the end of D.

## Must-fix

None.

## Should-fix

1. **Line 248.** Wrap the parse so that a malformed settings file cannot echo its contents:
   `let settings; try { settings = JSON.parse(readFileSync(resolve("local.settings.json"), "utf8")); } catch { throw new Error("local.settings.json could not be read as JSON (contents not shown)."); }`
2. **Line 236**, after `const path = url.pathname;`, add `if (url.origin !== API_BASE) throw new Error(\`Refused ${method} ${url.origin}: not ${API_BASE}.\`);`. **Line 261**, add `redirect: "error"` to the `fetch` options. This is defence in depth; no current path can reach another host.
3. **Lines 454-460.** Put the create loop in a try/catch. On error:
   - print `Created so far: <ids>. Not created: <names>. Re-run with --only <keys> after fixing.`;
   - read back the ones already created, so that isEnabled is confirmed;
   - then rethrow.
4. **Line 363.** Also require `String(theirs.fields?.value?.staticValue) === GATE_TICKED_VALUE`. If the promote action stores `value.type`, add the same key at :177. Today only the key names are compared, not the stored true value.
5. **Lines 370-377 (optional).** In preflight, also print the stored `operationType` and `operator` of the promote list's "ID is known" filter. Those lists were built on the screen, so this shows whether this portal stores `ALL_PROPERTY` / `IS_KNOWN` (and therefore `IS_UNKNOWN`) before `--write`.
6. **Note §3 and §5 ("If S1's date is not known when `--write` runs, use today's date").** If S1 runs today, today's date excludes every S1 record, and TRG-084 would fail silently because nothing is enrolled.
   - Say: "use the day before S1. If S1 may run today, use yesterday, and run the widened census first."
   - Change the placeholder date in §3 the same way.
7. **Note §5 / §8.** Add a production line on enrolling existing records:
   - choose "Yes, enrol existing" when switching on after the end of the cutover date (the create-date filter is the bound);
   - otherwise, records created in the gap with Entered = Yes are never ticked.
8. **Note §5 step 1.** Make "untick creates on the R3 records" a precondition, not a proposal. With the box already true (the script ticks it, `create-test-records.mjs:258`), the workflow's set is a true-to-true no-op. Property history may then show no workflow source, so the TRG-084 proof in §5 cannot be read.
9. **Note §5 step 3.** Add: if the 5-minute poll reads a record after Entered = Yes but before the workflow tick, the run ends `skipped`, `record_gate`, `gate: create`. Expected, not a stop; the next poll creates it.

## Assumptions and limits of this review

- Not verified live: the actual stored shape of the promote workflows' action and lists, the portal time zone, and that the private app has the `automation` scope. Preflight reads all three before anything is created.
- The `IS_UNKNOWN` versus `IS_NOT_KNOWN` question is settled only by HubSpot's response, because the two guides disagree.
- The token source (`HUBSPOT_PRIVATE_APP_TOKEN` in `local.settings.json`) was not opened. The portal guard makes the token's portal irrelevant to safety.
