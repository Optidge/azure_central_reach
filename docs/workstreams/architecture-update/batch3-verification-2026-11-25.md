# Batch 3 verification and builder spec (2026-11-25)

Scope: Zeke's three answers of 2026-11-25 (Care Coordinator field, BCBA insurance labels, the 1 PM flip). Read-only. No code change, no HubSpot write, no CentralReach or Azure call, no git change, `.env` and `local.settings.json` not opened by hand.

Reads made:
- HubSpot connector: `get_user_details` answered `accountId 52311591`, so every connector read below is the **sandbox**. Property definitions, count-only searches and property history on test records and sandbox Cases.
- HubSpot production `50317927`: one guarded GET/search-only script (same guard as `scripts/sandbox/prod-review-reads.mjs`, kept in the session scratchpad as `prod-bcba-coordinator-reads.mjs`), 29 calls. Portal check passed. Definitions and counts only.
- Sandbox workflows: **not readable.** The connector has no workflow tool, and the in-app browser's HubSpot session had expired (login page). I did not sign in or use the sandbox token. So I could not read either named workflow. Everything said about them below comes from Zeke's word, or is inferred from property history.

Short names: BP = `BUILD-PLAN.md`, PKG = `BUILD-PACKAGE-DRAFT-2026-11-23.md`, GX = `guide-extract-2026-11-24.md`, CF = `FEEDBACK-REVIEW-COORDINATOR-FORMATS-2026-11-23.md`, LED = `sandbox-coverage-ledger-2026-11-24.md`.

---

## Task A. Care Coordinator on the BCBA and the Case (O-17, B11, C10). Updated 2026-11-25 after questions 11, 11.a, 11.b, A

### A1. How the Case Care Coordinator is built today, before this change (C10, decision 64)

| Point | What the code does | Where |
|---|---|---|
| Target | Client Meta `CARE_COORDINATOR: 138851` | `src/constants/centralReach.mjs:153` |
| HubSpot properties read | `care_coordinator_first_name`, `care_coordinator_last_name`, `coordinator_export_status`. `care_coordinator_name` is no longer read. `care_coordinator_email` is not read at all | `src/mappings/client/clientProperties.mjs:86-92` |
| Value format | `ready`: `"<first> <last>"`, each part trimmed, joined with one space. If one name is blank, the other is sent | `src/mappings/client/buildClientMetadata.mjs:503-516` (`careCoordinatorValue`) |
| Blank handling | `no_owner` gives `null`, which clears only a value the integration wrote (`metadataClearFieldIds`, `src/lib/mappedState.mjs:194-209`; client call `src/workflows/clientSyncWorkflow.mjs:846`). `ready` with both names blank, any other status, or a blank status leaves the field out (`OMIT`). The warning `care_coordinator_not_ready` names the status (or `blank` / `unknown`), never a name | `buildClientMetadata.mjs:477-501` |
| Omit list | `omitFieldIdsFor` adds 138851 when the value is omitted, so the field is not compared, not sent and not cleared, and its saved hash is kept (row 3.18) | `src/workflows/clientSyncInputs.mjs:214-221` |
| Confirm re-map | The confirm mapping builds its own omit list from the confirm read. A status change between the two reads ends the run as `SYNC_STALE` (decision 66a) | `clientSyncWorkflow.mjs:579-590` |
| Create versus update | The same mapper and omit list run on both. On a create there is no saved hash, so `no_owner` sends nothing and clears nothing | `clientSyncWorkflow.mjs:587-590`, `:846` |
| Status options | `refreshing`, `ready`, `no_owner`, `missing_match`, `duplicate_match`, `inactive`, `incomplete`, `error`, compared case-sensitively | `buildClientMetadata.mjs:479-488` |
| Tests | `[C10]` in `src/tests/smoke/clientMetadataMapping.test.mjs:99-165` and `laneDCaseReads.test.mjs:369-648` | |

The "not omitted" decision (open question 25, item 6): PKG:25 and PKG:330 record Zeke's answer of 2026-11-24 afternoon. 138851 is **not** omitted: item 6 is built now, replaces decision 39 (`care_coordinator_name`), and the 69 hand-entered CentralReach values are left for phase two. BP:203 (decision 64) records the build. PKG:342 says: "The integration does not read the owner, the Team Member object, `care_coordinator_email` or `coordinator_export_source_snapshot`."

### A2. The three properties on the BCBA object

| Property | Sandbox BCBA `2-72890322` | Production BCBA `2-48354212` |
|---|---|---|
| `care_coordinator_first_name` | exists, string. Filled on **1 of 7** BCBAs | **404** (does not exist) |
| `care_coordinator_last_name` | exists, string. Filled on **1 of 7** | **404** |
| `care_coordinator_email` | exists, string. Filled on **1 of 7** | **404** |
| `coordinator_export_status` (not named by Zeke) | exists, enumeration, the same 8 options as the Case. Filled on **1 of 7** (`ready`) | **404** |

Production has 376 BCBAs.

The property descriptions say each value is "derived exclusively from this BCBA record's owner through the unique active Team Member HubSpot User mapping … Never BCBA Liaison, associated Case owner…".

The one filled sandbox BCBA is not one of the three R-round test BCBAs. Its history shows `coordinator_export_status` going `refreshing` → `ready`, with the names written in the same second (2026-11-23 15:31 ET) by the app token. That fits a running BCBA coordinator workflow. I did not read the workflow itself.

### A3. What the guide and the decisions say

- The guide still names the owners API for the BCBA:
  - GX:412 (GER-BCBA "Salaried and Care Coordinator"): `hubspot_owner_id` … "Resolve the owner through GET /crm/v3/owners/{id}."
  - GX:582 (section 5): "Care Coordinator | HS to CR | BCBA | hubspot_owner_id, resolve with the owners API."
- The guide has no "coordinator email" row for the BCBA. The Case row GX:361 says "Resolve name and email".
- BP:691 (B11): `hubspot_owner_id` | "none recorded" | **open**, "Zeke: the CR employee field (O-17)".
- BP:1039 (O-17): "a target for the email (Case); the CR employee field (BCBA)".
- The unsent guide insert X-43+16 (`GUIDE-INSERT-DRAFT-PRODUCTION-GATING-2026-11-23.md:338`) says CentralReach "has no employee Care Coordinator field (138851 is client-only). 11/24 — Proposed … the BCBA Care Coordinator is not sent until Danny or United Care create one." **That is now out of date.**
- CF §1.3 (CF:103-127) is the earlier B11 spec: same rule as C10; the email only if a CentralReach email field is created; it lists the code points. CF:80 says the Case email is not sent because CentralReach has no field for it.
- **Fact about 140495.** The 2026-11-20 catalog (`cr-catalog-snapshot.json`) already held `{fieldId: 140495, fieldName: "New meta data field", type: "input"}`. CF:115 listed it as "not a coordinator field". Zeke's read of today shows it as "Care Coordinator", Employee, `input`. So he **renamed an existing field**; it is not a new ID. I made no CentralReach call to see whether any employee already holds a value in it.

### A4. Builder spec: Care Coordinator on the Case (138851) and the BCBA (140495)

**Updated 2026-11-25 after questions 11, 11.a, 11.b, A.** This replaces the A4 spec of earlier today (one "First Last" line, email never sent), which was written before these answers. A1 to A3 above are kept as the record of the code and the reads before the change.

#### A4.1 Decisions (Zeke's words: PKG "Eighth set", batch 3 and its follow-ups)

| Point | Zeke, verbatim | Where |
|---|---|---|
| Targets and sources | the "question 11" property tables (Case and BCBA: `care_coordinator_first_name`, `care_coordinator_last_name`, `care_coordinator_email`) and the pasted output "140495 \| Care Coordinator \| type: input \| contact type: Employee" | PKG:1420-1441 |
| Format | "#11 Insert the care coordinator's first name, last name, and email into the metadata field. Separate each with a line. First Name / Last Name / email" | PKG:1487-1490 |
| Case changes too | "11.a - Change it" (asked: change the Case 138851 to the same three lines, or leave it as built) | PKG:1518, 1522 |
| Blank part | "11b. Yes, skip it" (asked: skip a blank line rather than leave an empty one) | PKG:1520, 1522 |
| Gate | "A. Yes" (asked: write the BCBA coordinator only when `coordinator_export_status` is `ready`, as on the Case) | PKG:1537, 1545 |

Checked against the orchestrator's list: no difference. The package's reading of 11b adds "All three blank follows the existing blank rule for the field" (PKG:1527), which this spec follows (A4.5).

#### A4.2 Inputs

| HubSpot object | Properties read (all four go in the mapped list) | CentralReach target | CR field type, request key |
|---|---|---|---|
| Case `0-3` | `care_coordinator_first_name`, `care_coordinator_last_name`, `care_coordinator_email`, `coordinator_export_status` | Client metadata `138851` "Care Coordinator" (`CARE_COORDINATOR`, `src/constants/centralReach.mjs:153`) | `input`, sent as `{ inputValue }` |
| BCBA `2-72890322` | the same four | Employee metadata `140495` "Care Coordinator" (new constant) | `input`, sent as `{ inputValue }` |

Not read, on either object: `hubspot_owner_id`, the owners API, the Team Member object, `care_coordinator_name`, `coordinator_export_source_snapshot`.

#### A4.3 Output rule (one function, used by both objects)

`careCoordinatorValue(props)` returns `{ value }`, `{ value: null }` or `{ omit: true, warning }`:

1. `status` = `coordinator_export_status`, trimmed (compared case-sensitively, as today).
2. `status === "no_owner"`: `{ value: null }` (see A4.4).
3. `status !== "ready"` (any other option, blank, or an unknown value): left out, warning `care_coordinator_not_ready` naming the status (`blank` / `unknown` / the option), never a name or email. Unchanged from today.
4. `ready`: take the parts in this order: first name, last name, email. Each part: `String(...)`, trimmed, every run of whitespace (spaces, tabs, line breaks) collapsed to one space (`singleSpaced`), so no part can carry its own line break. Drop a blank part.
5. No part left: same as rule 3, with status `ready` (A4.5).
6. Otherwise `value = parts.join("\n")`.

So: separator **LF (`"\n"`) only**, never `"\r\n"`; no leading or trailing line break; never an empty line; one to three lines. The email is sent as stored after trimming (no lowercasing, no format check: it is display text inside a name field, not a CentralReach email field). Names keep their case.

**What the repo says about line breaks in CentralReach.** The only multi-line value the code sends today is the C24 Service Location Address `137697`: `twoLineAddress` joins with `"\n"` (`src/mappings/client/buildClientMetadata.mjs:204-221`), and the read of 52 real CR values found LF and no CRLF (CF:430). But 137697 is a **textarea**: `TEXT_AREA_METADATA_FIELD_IDS` (`src/constants/centralReach.mjs:174`) makes `metadataPutBody` send `{ textAreaValue }` (`src/lib/centralReachClient.mjs:776-783`). 138851 and 140495 are **input** fields (catalog; Zeke's read), sent as `{ inputValue }`. `metadataPutBody` trims only the two ends (`String(value).trim()`), so the inner `"\n"` does reach CentralReach. **Not knowable from the repo:** whether CentralReach keeps an LF in an `input` field, and whether its screen shows three lines (a single-line input box usually shows them run together). None of the 75 real 138851 values read on 11/23 (CF:459) is multi-line. This is open point CC-1; the sandbox GET and a screen look prove it (A4.8, row C10 / B11-1). If CentralReach drops or flattens the LF, the builder does not choose a workaround: it goes back to Zeke (for example, Danny changes both fields to textarea, and both IDs then go in `TEXT_AREA_METADATA_FIELD_IDS`).

**Examples** (JS string notation):

| first | last | email | status | Result |
|---|---|---|---|---|
| "Ann" | "Lee" | "ann.lee@example.com" | `ready` | `"Ann\nLee\nann.lee@example.com"` |
| "  Ann " | " Lee  " | " ann.lee@example.com " | `ready` | `"Ann\nLee\nann.lee@example.com"` |
| "Mary  Ann" | "Lee" | "ann.lee@example.com" | `ready` | `"Mary Ann\nLee\nann.lee@example.com"` |
| "Ann\nMarie" | "Lee" | "" | `ready` | `"Ann Marie\nLee"` |
| "" | "Lee" | "ann.lee@example.com" | `ready` | `"Lee\nann.lee@example.com"` |
| "Ann" | " " | "ann.lee@example.com" | `ready` | `"Ann\nann.lee@example.com"` |
| "Ann" | "Lee" | null | `ready` | `"Ann\nLee"` |
| null | "" | "ann.lee@example.com" | `ready` | `"ann.lee@example.com"` |
| "Ann" | "" | "" | `ready` | `"Ann"` |
| " " | "" | null | `ready` | left out, warning status `ready` |
| "Ann" | "Lee" | "ann.lee@example.com" | `no_owner` | `null` |
| "Ann" | "Lee" | "ann.lee@example.com" | `missing_match` / `refreshing` / blank / "Ann Lee" | left out, warning status `missing_match` / `refreshing` / `blank` / `unknown` |

#### A4.4 When the status is not `ready`

What the Case code does today (`careCoordinatorValue`, `buildClientMetadata.mjs:503-516`; omit list `src/workflows/clientSyncInputs.mjs:214-220`; clear rule `src/lib/mappedState.mjs:194-209`):
- Any status other than `ready` or `no_owner`, or blank: **send nothing.** The field is left out, not compared, not sent, not cleared; its saved hash is kept; warning `care_coordinator_not_ready`.
- `no_owner`: `null`, which **clears 138851 only if the integration wrote it** (a saved hash exists); with no saved copy, no PUT and no DELETE.

This spec keeps both rules, unchanged, and applies them to 140495. "A. Yes" (write only when `ready`) matches the first rule. **Decision flag (CC-2):** the `no_owner` clear is built, but the guide text still carries it as "11/24 — Proposed, for Zeke to confirm" (`GUIDE-UPDATE-PREVIEW-2026-11-25.md:480`), and no package line records his yes. "Only when ready" could also be read as "never clear on `no_owner`". The build keeps the clear until he says otherwise.

#### A4.5 All three parts blank

`ready` with first, last and email all blank is treated as not ready: left out, not cleared, hash kept, warning `care_coordinator_not_ready` with status `ready`. This is the existing Case rule (`buildClientMetadata.mjs:515`) and the package's reading of 11b (PKG:1527). One change in effect: with the email added, a `ready` record with both names blank but an email filled now sends the email alone (today it is left out).

#### A4.6 Files and functions that change

| # | File | Change |
|---|---|---|
| 1 | new `src/mappings/shared/careCoordinator.mjs` | Move `COORDINATOR_STATUS_PROPERTY`, `COORDINATOR_STATUSES`, `coordinatorNotReady` and `careCoordinatorValue` here from `buildClientMetadata.mjs:471-516` (with a local `OMIT` and the trim / `singleSpaced` helpers, or import them if they are moved to a shared helper). Export `CARE_COORDINATOR_PROPERTIES` (the four names, in order) and `COORDINATOR_LINE_SEPARATOR = "\n"`. Apply A4.3 rules 4 and 6 (add the email part; join with the separator instead of `" "`) |
| 2 | `src/mappings/client/buildClientMetadata.mjs` | Import from the shared module; re-export `careCoordinatorValue` so `clientSyncInputs.mjs:11` and the tests keep their imports. The call at `:732` is unchanged. Update the C10 comment (`:471-476`) and the contract comment (`:600-601`) to the three-line rule |
| 3 | `src/mappings/client/clientProperties.mjs:86-92` | Add `care_coordinator_email` to the mapped list (Case). Update the comment |
| 4 | `src/constants/centralReach.mjs` | `CENTRAL_REACH_EMPLOYEE_METADATA_FIELDS` (`:39`): add `BCBA_CARE_COORDINATOR: 140495`. It is **not** added to `TEXT_AREA_METADATA_FIELD_IDS`, so it is `Input` |
| 5 | `src/mappings/employees/employeeProperties.mjs` | `BCBA_PROPERTIES.mapped` (`:75`): add the four properties (spread `CARE_COORDINATOR_PROPERTIES`). `knownMetadataFieldIds` (`:141-158`): add 140495 to the BCBA list only |
| 6 | `src/mappings/employees/buildEmployeePayload.mjs`, `buildBcbaPayload` (`:289`) | `const coordinator = careCoordinatorValue(properties)`; push `coordinator.warning` to `warnings` when present; when not `coordinator.omit`, set `metadataValues[BCBA_CARE_COORDINATOR] = coordinator.value` |
| 7 | `src/workflows/employeeSyncWorkflow.mjs:781-799`, `:1320` | Required: the employee worker sends every known field the mapper leaves out as a blank, and a blank can become a clear. Make the omit list a function of the mapping (`omitFieldIdsOf(mapped)`) that adds 140495 when the mapping holds `care_coordinator_not_ready`, and use the confirm re-map's own list in `comparedStateOf` at `:1320` (the Case pattern, decision 66a), so a status change between the two reads ends `SYNC_STALE` |
| 8 | `src/lib/centralReachClient.mjs` | **No change.** `metadataPutBody` already sends `{ inputValue }` with the inner `"\n"` kept |
| 9 | `src/lib/mappedState.mjs:7` | No bump needed for correctness: the 138851 field hash changes with the new value, so each linked `ready` Case re-sends 138851 once. Follow the package rule (one bump per deploy, PKG:18). If the version string changes, the run sheet S0-D literal `MAPPING_VERSION = "stage7-2026-11-23"` changes with it |
| 10 | Webhook trigger expectations (`npm run check:triggers`) | Derived from the mapped lists, so `care_coordinator_email` joins the Case list and the four join the BCBA list on their own. Zeke adds `care_coordinator_email` to the sandbox Case trigger list and the four to the BCBA list (decision 51) |
| 11 | Production pre-deploy property check (PKG:131, Zeke's list PKG:749) | Add `care_coordinator_email` on the Case, and all four on BCBA `2-48354212` (404 on 11/24-25). Production is paused by Zeke until the sandbox end-to-end test is done (PKG:1443); a mapped property missing in production would end every run `HUBSPOT_PROPERTY_MISSING` |

Field rule check: 138851 and 140495 are guide requirements (Case C10 row; the BCBA rows GX:412, GX:582; the 11/25 notes B4-CC and the Case 11/25 note in `GUIDE-UPDATE-PREVIEW-2026-11-25.md`). No SSN or SSN-like value is involved: the parts are a name and an email copied by the coordinator workflow from the Team Member record; no extra guard is added.

#### A4.7 Offline tests

Tag Case tests `[C10]` and BCBA tests `[B11]` so `npm run check:requirements` counts them.

Mapper (both objects; table-driven over Case and BCBA):
1. Every row of the A4.3 examples table gives exactly the result shown.
2. Property check over all combinations of blank / filled parts: the value never starts or ends with `"\n"`, never holds `"\n\n"` or `"\r"`, and has as many lines as filled parts.
3. `no_owner` with all three filled: key present, value `null`.
4. The warning, the run summary and the logs hold the status only, never a name or the email (extend `br21NoValuesInLogs.test.mjs:61` and `laneDRunSummary.test.mjs:71` with a distinct email).
5. `metadataPutBody(138851, "Ann\nLee\nann.lee@example.com")` and the same for 140495 give `{ inputValue: "Ann\nLee\nann.lee@example.com" }` (inner LF kept, no `textAreaValue`).

Case worker (`laneDCaseReads.test.mjs`):
6. A changed email alone (names the same) sends one PUT to 138851 with the new three-line value.
7. A saved hash of the old one-line value "Ann Lee" and a `ready` run: 138851 is sent once as `"Ann\nLee\nann.lee@example.com"`, the next run is `noop`.
8. Rewrite the tests that expect "<first> <last>" (`clientMetadataMapping.test.mjs:106-119`; `laneDCaseReads.test.mjs:526`, `:535` and the stale-run tests from `:619` that use "X One" / "Old One") to the three-line value. Rewrite the tests that assert the email is never requested (`laneDCaseReads.test.mjs:782-810`, `:1052-1055`; `stage4and5PropertyLists.test.mjs:175-187`): `care_coordinator_email` is now requested; `care_coordinator_name`, `hubspot_owner_id` and `coordinator_export_source_snapshot` still are not, and the owners API is never called.
9. A missing `care_coordinator_email` key in the HubSpot answer is a failed read (`HUBSPOT_PROPERTY_MISSING`, row 4.18) with no CentralReach call.

BCBA worker (new, for example `src/tests/smoke/stage8BcbaCareCoordinator.test.mjs`):
10. `ready` sends 140495 = `"Ann\nLee\nann.lee@example.com"`; a create with `ready` sends it too.
11. `ready` with all three blank, each other status, and a blank status: 140495 left out, warning, no PUT and no DELETE, saved hash kept.
12. `no_owner` after a value was written: DELETE. `no_owner` with no saved copy: no PUT, no DELETE.
13. Not ready after a value was written: no write, no clear, hash kept; a later `no_owner` still clears.
14. A status that turns ready (or not ready) between the first read and the confirm read ends `SYNC_STALE`.
15. A missing key for any of the four properties is a failed read with no CentralReach call.
16. A BT/RBT payload never carries 140495; `knownMetadataFieldIds(BT_RBT)` excludes it; the BT/RBT request list holds none of the four properties.
17. The `check-triggers` expected lists hold `care_coordinator_email` for the Case and the four properties for the BCBA.

#### A4.8 Sandbox rows

Expected value for the sandbox test coordinator: **`"<first>\n<last>\n<email>"`** from the Case's (or BCBA's) own `care_coordinator_first_name`, `care_coordinator_last_name`, `care_coordinator_email` as the round read-back shows them. The test plan expects first "Zeke", last "Swanson" (`create-test-records.mjs:712-713`), so `"Zeke\nSwanson\n<care_coordinator_email>"`. See open point CC-3.

| Row | Step | Expect | Ledger |
|---|---|---|---|
| C10 (R1F-1, R2-1, R3-1) | Case owner 161391908 re-saved, status `ready` | GET Meta 138851 = the exact three-line string (byte compare, LF); Zeke looks at the CR screen once: three lines shown (CC-1) | CASE-070 (email now sent) |
| U-49 | Case owner → 167266469 → `missing_match` | 138851 not sent, CR keeps the three-line value, warning `care_coordinator_not_ready` | |
| R3-16 | Case owner removed → `no_owner` | 138851 cleared | |
| B11-1 | A test BCBA (gate on, linked) gets owner 161391908; the coordinator workflow sets `ready` and the three fields (no hand edit) | GET Employee Meta 140495 = `"Zeke\nSwanson\n<care_coordinator_email>"`; one changed field | BCBA-137, BCBA-184 |
| B11-2 | Change the owner to another Team Member (or change that Team Member's email) | Webhook on the coordinator properties; 140495 holds the new three-line value | TRG-243 |
| B11-3 | Remove the owner (`no_owner`) | 140495 cleared (written in B11-1) | BCBA-184 |
| B11-4 | An owner with no Team Member match (`missing_match`) | No PUT or DELETE on 140495; warning `care_coordinator_not_ready` / `missing_match`; the B11-2 value is kept | BCBA-184 |
| B11-5 | Any step above | Test BT/RBTs never get 140495; no coordinator value in any other CR field | |

Precondition: the sandbox BCBA coordinator workflow (1932723082) is on and enrols the test BCBA. History suggests it runs; it was not read.

#### A4.9 Test-side scripts (not edited here; owed by the testing chat)

- `scripts/sandbox/check-cr-record.mjs:182-191`: C10 expects `meta(138851, "Zeke Swanson")`; change to the three-line value built from the round read-back (first, last, email). Add the same check for BCBA 140495.
- `scripts/sandbox/create-test-records.mjs:707-713`: add `care_coordinator_email` to `COORDINATOR_FIELDS` and to the `coordinator` read-back, so the expected email comes from the record; the stop before the push (stop rule 10) also requires the email filled, so the C10 row proves all three lines.

---

## Task B. BCBA insurance labels

### B1. What the code reads today

| State | Property read | Option → CentralReach label | Where |
|---|---|---|---|
| NY | `ny_insurance_labels` (in `BCBA_PROPERTIES.mapped`) | `MCD FFS-NY` → NY Medicaid `1107647` (BL5). `Aetna-NY`, `Cigna-NY`, `Carelon-NY` → nothing (BL6) | `src/mappings/employees/employeeProperties.mjs:101`; `src/mappings/employees/buildEmployeePayload.mjs:188-191` |
| NJ | `nj_insurance_labels`: **not read** | none | test `[BL6][5.6]`, `src/tests/smoke/stage4and5PropertyLists.test.mjs:339-342` |
| CO | `co_insurance_labels`: **not read** | none | same test |
| — | `credentialed_insurances__ny`: **not read** anywhere in `src/`. Meta 134444 is excluded | — | `src/constants/centralReach.mjs:47`; tests `[B13]` `stage4and5PropertyLists.test.mjs:309`, `stage5EmployeeMappings.test.mjs:101` |

NY Medicaid `1107647` is a managed label (`BCBA_MANAGED_LABEL_IDS`, `buildEmployeePayload.mjs:157-166`), so it is removed when `MCD FFS-NY` goes away. Aetna `1107649`, Cigna `1107650`, Carelon `1132654` and CO Medicaid `1107651` are not in `CENTRAL_REACH_SENDABLE_LABEL_IDS`; the comment at `centralReach.mjs:81-82` names them as BL6, not sendable.

`credentialed_insurances__ny`, `co_insurance_labels` and `nj_insurance_labels` appear only as **decoys** in `scripts/sandbox/create-test-records.mjs:397-399`: values set on the test records to prove they are never sent.

### B2. Does his statement need a code change?

**No.**
- He says to use the label fields and not `credentialed_insurances__ny`. The code already does both.
- "NY is built" matches BL5 (NY Medicaid from `MCD FFS-NY`).
- His statement gives no mapping for `co_insurance_labels`, `nj_insurance_labels` or the NY commercial options, so decision 25 ("credential labels the guide does not document are not built", BP:164) still holds.

His quoted text is **not new**. It is word for word the existing guide row GX:578, which was already in the first docs commit `f3d9a1d` (2026-10-25, `docs/client-v1-in-state-integration-guide-v2.md:141`). The only new fact today is that the payor workflow is on in the sandbox.

**"The three TBD rows" and the "not built for NY" note.** Neither phrase appears in any guide snapshot or any committed doc. They pre-date the repo, and GX:578 is the only place either phrase appears. Most likely reading, which is an inference: the guide row heading "Credentialed with NY Medicaid / Aetna / CO Medicaid / Cigna" matches four CentralReach Employee fields in the catalog: 134444 Credentialed with Medicaid NY, 134445 Credentialed with Aetna, 134446 Credentialed with Medicaid CO, 134466 Credentialed with Cigna. So the three TBD rows would be Aetna, CO Medicaid and Cigna, and "not built for NY" would be the NY Medicaid row. His answer moved those four from metadata fields to labels. The lines that answer it in the snapshot:
- GX:578: "Use the per-state label fields … This also answers the three TBD rows and the "not built for NY" note: NY is built."
- GX:691: "Aetna / Cigna / Carelon / NY Medicaid / CO Medicaid | ny_insurance_labels and co_insurance_labels | … kept in sync by a live workflow."
- GX:692: "(no CR label) | nj_insurance_labels (MCD-NJ, Horizon-NJ), Aetna-CO, Cigna-CO, Carelon-CO | … 11/09 — Zeke: CR onboarding labels are stateless: Aetna 1107649, Cigna 1107650, Carelon 1132654. Medicaid: NY 1107647, CO 1107651 … No NJ or state-specific labels."
- GX:417: "CO Medicaid (1107651) is listed and its exact HubSpot source option needs confirmation … Confirm how the NY and CO commercial options map to the stateless labels."

### B3. Property check

| Property | Sandbox options | Production options (hidden excluded) | Production counts (376 BCBAs) |
|---|---|---|---|
| `ny_insurance_labels` (checkbox) | MCD FFS-NY, Aetna-NY, Cigna-NY, Carelon-NY | same | filled 106: MCD FFS-NY 76, Aetna-NY 62, Cigna-NY 41, Carelon-NY 20 |
| `nj_insurance_labels` (checkbox) | MCD-NJ, Horizon-NJ | MCD-NJ, Horizon-NJ, **Aetna, Cigna** | filled 24: MCD-NJ 19, Horizon-NJ 20, Aetna 9, Cigna 1 |
| `co_insurance_labels` (checkbox) | MCD-CO, Aetna-CO, Carelon-CO, Cigna-CO | same | filled 51: MCD-CO 48, Aetna-CO 11, Carelon-CO 2, Cigna-CO 3 |
| `credentialed_insurances__ny` | Aetna, Cigna, Medicaid | same | filled **1** (matches "1 BCBA filled") |

- The sandbox has 3 BCBAs with these fields filled: the R1, R2 and R4 test records. Their values were written by the test-record script through the app token on 2026-11-23, not by a workflow (property history).
- `MCD-CO` exists in both portals. It is the likely CO Medicaid source the guide asks to confirm (GX:417).
- Production `nj_insurance_labels` has `Aetna` and `Cigna` options that the sandbox lacks.
- The payor workflow "BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO)" could not be read; its existence and on/off state rest on Zeke's word. The payor status properties it likely reads exist in the sandbox, for example `ny_medicaid__status` with the option value `Credentialing` labelled "Credentialed", `co_medicaid__status`, `nj_medicaid__status`, `enrollment_status__ny_aetna`, `ny_cigna__status`, `ny_carelon__status`, `co_aetna__status`, `co_cigna__status`, `co_carelon__status`.

### B4. Effect on the tracker

| Item | Verdict | Why |
|---|---|---|
| **P-8** | **Close (answered).** | The only open fact was whether the workflow is in the sandbox. Zeke: "workflow is turned on in sandbox to test". This rests on his word; the workflow was not read |
| **LBL-082** (U-46) | **BLOCKED → runnable (PLANNED, S4).** Not PRODUCTION-ONLY. | Test step: on a test BCBA, change `ny_medicaid__status` by hand to `Credentialing` ("Credentialed"), with no edit to `ny_insurance_labels`. Wait for the workflow to add `MCD FFS-NY` (check the property history shows a Workflow source). The integration then sends NY Medicaid `1107647` (GET labels). Reverse: move the status off Credentialed; the workflow removes `MCD FFS-NY` and `1107647` is removed. The S4 "old line 28 by hand" fallback is no longer needed |
| **B38** (mapping of Aetna, Cigna, Carelon, CO Medicaid) | **Still open, changed in substance.** | Zeke's answer settles the source fields and that `credentialed_insurances__ny` is unused. It does not say which option goes to which label; GX:417 still asks for that, and decision 25 keeps BL6 unbuilt. The record already holds Zeke's 11/09 note that the labels are stateless (GX:692). So the remaining question is a one-line confirmation Zeke can likely give himself, rather than a United Care question: see question 2 below. No build until confirmed |

---

## Task C. P-10, the 1 PM flip

What the record says:
- The flip is on the **Case**: "Service Ready w/Start Date and Restaffing SR w/Start Date switching to Staffed 97153 at 1 PM the day after the BT 1 start date" (GX:633, GX:943).
- "The integration does not rebuild that schedule" (GX:230).

Sandbox evidence (property history on a sandbox Case):
- Case `confirmed_start_date` ("🤖Final Confirmed Start Date 1", date; description "Date the case is starting for the first time") was 2026-11-09.
- On **2026-11-10 at 13:04:53 ET**, `dealstage` moved to First Three Days with the source "Workflow".
- At **13:05:15 ET**, `staffing_status` changed to Staffed 97153, written through the app token `masterAppToken` (custom code).
- That is exactly 1 PM the day after the start date.
- A second Case did not show the pattern: its flip was at 10:56 ET, probably by hand.

So **the BT 1 start-date property is most likely Case `confirmed_start_date`.** This is inferred from one Case and still needs Zeke's word.

Other candidates I ruled out:
- `start_date` "Start Date 1" is an enumeration whose only option is `Confirmed`, not a date.
- `btrbt_start_date` "Date BT/RBT 1 Available From?" did not match the flip date.
- BT/RBT `final_confirmed_start_date_1` is on the wrong object for a Case flip.

**Is the named workflow the flip?** Unclear.
- "ZZ TEST COPY (delete later) - BT/RBT - Start Date 1 Compliance (CR Review, EVV, E-Verify) - [Custom Code]" reads by its name as a BT/RBT compliance workflow (CentralReach review, EVV, E-Verify).
- The `staffing_status` description says it is "Automated (Case - Board View - Stage Detail)".
- The workflow could not be read.

**Can the 4 lines (CLB-039, TRG-161, TRG-202, TRG-274) run now?** Yes, provided Zeke confirms the property and that the workflow that makes the 1 PM Case change is on in the sandbox. The 11/10 history shows the sandbox has run such a flip.

Test step (X07b-3b, unchanged design):
1. Day 1, end of day (after S8): set the R2 Case to stage `1342613895` (Service Ready w/Start Date) and set `confirmed_start_date` = day 1.
2. Day 2, 12:55 ET: Zeke turns every Case webhook workflow off.
3. 13:00 to 13:10 ET: confirm that `dealstage` and/or `staffing_status` change with a Workflow or app-token source and no user edit. The `intakePoller` run logs "Change found by the poller" with `changedFieldNames` `["labels"]`, and Staffed 97153 `1156746` is on the CentralReach test client.
4. Turn the workflows back on.

Note: on 11/10 the stage moved to First Three Days, not only the staffing status. The expected labels should allow for that stage.

---

## Assumptions

1. The connector portal is the sandbox (confirmed: `get_user_details` returned 52311591).
2. 140495 is the right target. It was renamed from "New meta data field"; whether any employee holds an old value in it is unchecked (no CentralReach call). Phase one writes only BCBAs the integration creates, so the risk is low.
3. ~~The BCBA uses `coordinator_export_status` as the readiness gate~~ **Settled 2026-11-25 ("A. Yes", PKG:1537).**
4. ~~The BCBA value format is the Case format, "First Last".~~ **Superseded 2026-11-25:** both fields carry three lines, first name, last name, email, blank parts skipped ("#11 … Separate each with a line", "11.a - Change it", "11b. Yes, skip it"; A4).
5. ~~The email is not sent.~~ **Superseded 2026-11-25:** the email is the third line of 138851 and 140495 (A4).
5a. (2026-11-25, A4) The separator is LF (`"\n"`), following the only multi-line value the code sends (137697, LF on real CR); whether an `input` field keeps it is open (CC-1).
5b. (2026-11-25, A4) The email is sent as stored, trimmed, with no format check and no lowercasing; a part's own line breaks are collapsed to a space.
5c. (2026-11-25, A4) The `no_owner` clear stays as built on the Case and is applied to 140495 (CC-2).
6. Both named workflows are on in the sandbox, on Zeke's word only; neither was read.
7. The "three TBD rows" are the Aetna, CO Medicaid and Cigna credential rows (inferred from the four CentralReach "Credentialed with …" fields; the original source is not in the repo).
8. The BT 1 start date is Case `confirmed_start_date` (inferred from one sandbox Case's history).

## Risks found

- **Production:** the four BCBA coordinator properties do not exist (404). Mapping them blocks every production BCBA run until Zeke creates them. This is consistent with his "pause" on production. (2026-11-25, A4: the Case now also maps `care_coordinator_email`; its production existence was not checked, so it joins the pre-deploy check.)
- **Sandbox:** with the payor workflow now on, the script-set `ny_insurance_labels` on test BCBAs (R1 and R4 hold `MCD FFS-NY` with blank payor statuses) may be rewritten by the workflow if it re-evaluates them. That would remove NY Medicaid from those test records mid-retest. Check the R1 and R4 BCBA `ny_insurance_labels` before S4.
- **Production NJ options:** `nj_insurance_labels` holds `Aetna` (9) and `Cigna` (1), which the sandbox lacks. Any B38 mapping must say whether they map to the stateless labels too.

## Questions the record does not settle

1. ~~**O-17:** Confirm that `care_coordinator_email` is not sent for the BCBA …~~ **Answered 2026-11-25** (11, 11.a, 11.b, A). Still open from A4:
   - **CC-1:** Does CentralReach keep the line breaks in the two `input` fields (138851, 140495) and show three lines on screen? Not knowable from the repo; proven by the C10 / B11-1 GET plus one screen look. If not, back to Zeke (for example, Danny makes both fields textarea).
   - **CC-2:** On `no_owner`, keep clearing a value the integration wrote (built on the Case; still "Proposed" in the guide text), or send nothing at all?
   - **CC-3:** Which names and email does the sandbox Team Member for owner 161391908 hold now? The round-1 log (line 534) records it created as "Test" / "Coordinator" / `care-coordinator-test@example.com`; the run sheet's stop rule 10 and `create-test-records.mjs:712-713` expect "Zeke" / "Swanson". The C10 and B11 expected value follows whichever it holds (a read, not a Zeke question).
2. **B38:** Confirm this mapping: Aetna-NY / Aetna-CO → Aetna `1107649`; Cigna-NY / Cigna-CO → Cigna `1107650`; Carelon-NY / Carelon-CO → Carelon `1132654`; MCD-CO → CO Medicaid `1107651`; MCD-NJ and Horizon-NJ → no label. And the production-only NJ `Aetna` / `Cigna` options: Aetna / Cigna labels or nothing? Until confirmed, BL6 stays unbuilt (decision 25).
3. **P-10:** Is the BT 1 start date the Case property `confirmed_start_date` ("Final Confirmed Start Date 1")? Is the workflow that moves the Case at 1 PM (stage or `staffing_status`) on in the sandbox, whether that is the "ZZ TEST COPY … Start Date 1 Compliance" workflow or another?
