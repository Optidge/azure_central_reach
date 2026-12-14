# CentralReach live checks: the remaining send-back points (2026-11-24)

Approval: Zeke, 2026-11-24: "use the central reach api to update and test where necessary to test each of these please use 5384589". Earlier the same day: "Live calls from test records are ok."

Scope: the four points still untested after `cr-live-checks-L1-L3-2026-11-24.md` (addendum):
1. a filled diagnosis code, additional contact and secondary payor on a client;
2. pay types and pay codes on an employee;
3. latitude and longitude;
4. how CentralReach returns a filled SSN.

Script: `scripts/sandbox/check-cr-remaining-sendback.mjs` (new). Nothing else in the repo changed. No HubSpot call, no Azure call, no git write. No label or metadata call.

> **NOT RESTORED: `latitude` and `longitude` on test client 5384589.** The client had neither key at the start. They now hold the test values 40.123456 / -75.654321, read back as numbers. The API cannot remove them: a PUT with `null` and a PUT with `""` both returned 200 and left them in place. **Zeke: either accept them as resting test data, or clear them by hand on the CentralReach screen (client 5384589, address / map location).** Every other non-list key on the client equals the starting baseline. The restore file was deleted because re-running a restore cannot clear them.

---

## 1. Summary

| Point | Result | What it means for the send-back fix before the phase one launch |
|---|---|---|
| **1a. Diagnosis code** (client) | **PASS** | A diagnosis was added through the documented PUT field `ClientDiagnosisCode`. It survived the build's full-echo PUT and a PUT with the lists left out. The echo cannot remove or change diagnoses. |
| **1b. Additional contact** (client) | **PASS** | Added through `AdditionalContact`. Survived both PUTs. |
| **1c. Secondary payor** (client) | **PASS** | Added through `SecondaryPayor`. CentralReach created a second payor record (`SecondaryInsurance`). Survived both PUTs; the primary payor was untouched. |
| **2. Pay types / pay codes** (employee) | **Not testable (stopped before any write)** | The API needs a pay type name and a pay code name. The spec gives no list of allowed names and no lookup endpoint. None of the 5 production employees read held any, so no name was available and none was invented. **This is the one send-back point still open, and it matters: unlike the client lists, `payTypes` / `payCodes` are real PUT fields and the build sends them back.** |
| **3. Latitude / longitude** (client) | **PASS, but not restorable** | Sent as strings (as documented), stored and read back as numbers. The build's full echo sent them back as numbers: HTTP 200, unchanged after 20 s. So the echo is safe for the 10 of 10 production clients that hold them. The API cannot clear them (see the box above). |
| **4. Filled SSN read form** | **Not testable by API write under the safety rule** | No SSN was written, read out or printed. Needs CentralReach support or a shape-only read of an employee Zeke names (section 4). |

**Bottom line for the launch**
- **Client:** the full echo is now proven safe for every list a client can hold (diagnoses, additional contacts, primary and secondary payors) and for latitude/longitude. No build change is needed for clients.
- **Employee:** only pay types / pay codes remain unproven. They are on 1 of 15 sampled production employees. Settle them before launch (section 3, item 3).
- **SSN:** unchanged. The guard stays as built.

---

## 2. Per-point detail

### How each value is added (spec `cr-api-list-100826.json`)

| Value | Endpoint | Body field and shape | Required fields | Read-back key |
|---|---|---|---|---|
| Diagnosis code | `PUT contacts/client/{ContactId}` (only way) | `ClientDiagnosisCode`: **one string**. No start date field exists anywhere in the spec, so the requested start date 2026-01-01 **could not be sent** | none | `clientDiagnosisCodes`: list of strings |
| Additional contact | `PUT contacts/client/{ContactId}` (only way) | `AdditionalContact`: one `ImportAdditionalContact` object (`type`, `firstName`, `lastName`, `gender`, `email`, `phone`, `cell`, `phoneWork`, `company`, address fields). `type` is free text; no relationship-type ID or lookup exists | none | `additionalContacts`: list of objects |
| Secondary payor | `PUT contacts/client/{ContactId}` field `SecondaryPayor` (`ImportPayor`), **or** `POST contacts/clients/{ContactId}/payors` (needs `companyId`/`planId` and a numeric `payorType`) | The PUT field was used: names only, no IDs needed | ImportPayor: insurance company, plan, copay amount, coverage start, insurance phone, subscriber name and address (11 fields) | `secondaryPayors`; also a payor record in `GET contacts/clients/{id}/payors` |
| Pay types / pay codes | `PUT contacts/employee/{ContactId}` fields `PayTypes` / `PayCodes` (only way) | lists of `{name, startDate, endDate}` and `{name, rate}`. **`name` is a free string; no list of valid names in the spec** (`payroll/settings` returns labels and periods only) | name + startDate; name + rate | `payTypes`, `payCodes` |
| Latitude / longitude | client and employee PUT `Latitude` / `Longitude` | documented as **string** | none | `latitude` / `longitude`, documented and read as **number** |

### Point 1: client 5384589 (25 CR calls, run `--write --entity client`)

Baseline: 26 keys; `primaryPayors` 1 entry (22 keys, now incl. `coverageEndDate`); the other three lists empty; no latitude/longitude; payor sub-resource 1 payor (`PrimaryInsurance`).

**A. Set-up PUT** = the build's full-echo body plus `ClientDiagnosisCode` "F84.0", `AdditionalContact` {type Other, Test Contact, phone 5555550100, no email}, `SecondaryPayor` (the primary entry copied in memory, subscriber ID TEST000002). **HTTP 200.**

| List | After set-up (3 reads, 20 s apart) | Detail |
|---|---|---|
| `clientDiagnosisCodes` | 0 -> **1** string | CentralReach stores the code with its catalogue description: 25 characters, form `(A99.9) AAAAAAAA AAAAAAAA`, contains "F84.0". So the read form is **not** the sent form. (The script's exact-match check said "NO" for this reason; the entry is there.) |
| `additionalContacts` | 0 -> **1** object `{firstName, gender, lastName, phone, type}` | Test Contact, type Other, phone equal to the test value, email absent |
| `secondaryPayors` | 0 -> **1** object (22 keys) | subscriberId TEST000002; every other key equal to the primary entry |
| payor sub-resource | 1 -> **2** payors | 1 `PrimaryInsurance`, 1 `SecondaryInsurance`, neither deleted |
| every other key | equal | 23 of 26 keys equal to the baseline |

**B. Latitude/longitude set-up PUT** (point 3, below).

**C. Full-echo PUT** (the build's body: `buildEchoBody` = `keepHeldClientCoreFields` + `updateBodyFromRead` from `src/lib/mappedState.mjs`). 28 keys; the four lists sent back under the plural keys as read; `Latitude` / `Longitude` sent back as **numbers**. **HTTP 200. Both reads (20 s apart): 28 of 28 keys equal by shape and by value.**

**D. Subset PUT** (`ClientDiagnosisCodes`, `AdditionalContacts`, `PrimaryPayors`, `SecondaryPayors` left out; 24 keys). **HTTP 200. Both reads: 28 of 28 keys equal.** Omitted lists are not cleared.

### Point 2: employee 5338681 (7 CR calls, run `--write --entity employee`)

- Baseline: 28 keys; `payTypes` and `payCodes` empty; `languages` 1 entry (resting since earlier today); ssn blank.
- Lookup for an existing pay type / pay code name: GET of 5 production employees from the survey of earlier today (4366334, 4351884, 4351881, 4351880, 4351879), shapes only. **All 5 have both lists empty.** The 5-read limit was reached.
- **No PUT was sent. The employee is unchanged** (final read: same 28 keys and shapes as the baseline).
- Why not use a test name: the spec takes a free-text `name`. An unknown name could be rejected, or stored as a pay type CentralReach payroll does not recognise, or create org-level payroll set-up. The brief forbids inventing it.

### Point 3: latitude / longitude (client 5384589)

- The test client had **no** latitude/longitude keys (production clients: 10 of 10 have them, as numbers; employees 5 of 15).
- **B. Set-up PUT** = full-echo body + `Latitude` "40.123456", `Longitude` "-75.654321" (strings, as documented). **HTTP 200.** First read: both keys present, type **number**, equal to the test values as numbers.
- **C. Full echo** sent them back as numbers: HTTP 200, both reads equal. **D. Subset PUT** (they were still in the body): equal.
- **Restore:** a PUT with `Latitude`/`Longitude` `null`, then one with `""`: both HTTP 200, both left the values in place (3 reads each, 20 s apart). **The API cannot clear them**, the same pattern as the employee `languages` list.
- Not tested: a PUT that leaves the two keys out entirely. Since `null` and `""` are ignored, leaving them out is very likely ignored too (inference). The build never leaves them out (it echoes every read key).

### Point 4: SSN

**Not testable by API write under the safety rule.** No SSN or SSN-like value was written to any record, and no ssn value was read out or printed. The test employee's ssn is blank and clients have no ssn key.

To settle it, one of:
- **Ask CentralReach support:** "Does `GET /enterprise/v1/contacts/employee/{ContactId}` return the `ssn` field in full (9 digits) or masked (for example `***-**-1234`) when the employee has an SSN on file? If masked, what does a `PUT /contacts/employee/{ContactId}` that sends that masked value back in `SSN` do: is it ignored, rejected, or saved over the real SSN? And does a PUT that leaves `SSN` out (or sends it empty) clear a stored SSN?"
- **Or a shape-only read:** Zeke names one employee known to have an SSN on file. One GET of that employee, printing only the ssn key's type, length, digit count, dash count, count of mask characters (`*`, `X`, `#`, bullet) and a class pattern (digits as 9), never the value. `check-cr-l1-l3.mjs` already has this output (`charClasses` / `ssnForm`); it would need that one ID added to its read list. 1 token + 1 GET.

---

## 3. Recommendations for the build

1. **Clients: keep the full echo as built. No change.**
   - Why: every client list (diagnoses, additional contacts, primary and secondary payors) and latitude/longitude now round-trip unchanged on the build's own body, read twice 20 s apart, and also survive being left out.
   - The plural list keys the build sends (`ClientDiagnosisCodes` etc.) are not PUT-model names, so CentralReach ignores them. Optional tidy-up, not a fix: leave them out of the body so the integration does not carry payor data it never changes.
2. **Never send the singular client keys** (`ClientDiagnosisCode`, `AdditionalContact`, `PrimaryPayor`, `SecondaryPayor`).
   - Why: each one **adds** an entry (a diagnosis, an additional contact, a payor record). They are not removable through the API (payors can only be archived). The build does not send them today. Any future mapping of diagnosis or insurance must be designed separately, not added to the echo.
3. **Employee pay types / pay codes: settle before launch (the one open send-back risk).**
   - What the build does: it sends `payTypes` / `payCodes` back as read. These ARE PUT-model fields (`PayTypes` / `PayCodes`), unlike `languages`. A send-back may keep, duplicate or replace them; untested.
   - Exposure: 1 of 15 sampled production employees holds them (up to 1 pay type and 4 pay codes).
   - Option A (preferred, cheapest): Zeke names one existing pay type name and one pay code name (or the production employee who holds them; 6 unread candidates remain from the survey: 4131473, 4181202, 4217475, 4217485, 4217494, 4351877). Then rerun `NODE_USE_ENV_PROXY=1 node scripts/sandbox/check-cr-remaining-sendback.mjs --write --entity employee` (about 16 calls; the script would need the name source changed accordingly).
   - Option B (fail-safe interim if A cannot happen before launch): the SSN-guard pattern. When `payTypes` or `payCodes` is non-empty in the read, send no core PUT and fail the record with a named reason. It blocks updates for a small group rather than risk payroll data.
4. **Latitude / longitude: no change.** The echo sends the read numbers back and CentralReach accepts them unchanged. The API ignores null and "", so the echo cannot damage them.
5. **SSN guard: keep as built.** Unchanged by this run.

---

## 4. Unsettled items and who settles them

| Item | Who | How |
|---|---|---|
| Latitude/longitude left on test client 5384589 | **Zeke** | Accept as resting test data, or clear by hand on the CR screen. The API cannot clear them |
| Pay types / pay codes survive the echo | **Zeke** (name source), then build chat runs it | Section 3, item 3, option A; or decide on option B |
| Filled SSN read form | **Zeke** | CentralReach support question, or name one employee for the shape-only read (section 2, point 4) |
| Whether `AdditionalContact` also created a separate CentralReach contact record | Zeke (screen check, optional) | Look at client 5384589's contacts on the CR screen. Not checked by API (it would mean reading other records) |
| Diagnosis start date | none needed | The API has no diagnosis start date field; it cannot be sent |
| A PUT leaving `Latitude`/`Longitude` out entirely | none needed for the build | The build always sends them; null and "" are proven ignored |

---

## 5. CentralReach calls and final record states

| Run | Token | GET | PUT | Total |
|---|---|---|---|---|
| Dry run (GET only) | 1 | 3 | 0 | 4 |
| Client write (`--write --entity client`) | 1 | 18 | 6 | 25 |
| Employee write (`--write --entity employee`, stopped at lookup) | 1 | 6 (incl. 5 production lookups) | 0 | 7 |
| Final verification read (GET only) | 1 | 3 | 0 | 4 |
| **Total** | **4** | **30** | **6** | **40** (budget 70) |

Production reads: 5 (employee lookup, shapes only, limit 5). Client PUTs: set-up lists, set-up latitude/longitude, full echo, subset, restore with null, restore with "". All HTTP 200.

**Client 5384589, final state vs the starting baseline (28 keys now, 26 at start)**

| Key | State |
|---|---|
| `clientDiagnosisCodes` | CHANGED: 0 -> 1 entry (test code F84.0, stored with its description). **Test entry added, stays** |
| `additionalContacts` | CHANGED: 0 -> 1 entry (Test Contact, Other, 5555550100). **Test entry added, stays** |
| `secondaryPayors` | CHANGED: 0 -> 1 entry (copy of the primary, subscriber TEST000002). **Test entry added, stays**; also a `SecondaryInsurance` payor record in the payor sub-resource |
| `latitude`, `longitude` | **NEW, NOT RESTORED** (test values, numbers; API cannot clear) |
| `primaryPayors` and the other 22 keys | equal |

**Employee 5338681:** no PUT; unchanged (28 keys, same shapes; `payTypes` and `payCodes` still empty; `languages` 1 resting entry from earlier).

Restore file: deleted (`/tmp/claude-501/cr-remaining-restore-client-5384589-2026-11-24T21-30-15-591Z.json`). Run outputs, shapes only, outside the repo: `/private/tmp/claude-501/-Users-zeke-Desktop-projects-client-projects-Optidge-azure-central-reach/a10d6dd3-e47b-4b8d-ba53-c53f8d2f9c9f/scratchpad/remaining-{dry-run,client-run,employee-run,final-read}.txt`. No raw response was saved.
