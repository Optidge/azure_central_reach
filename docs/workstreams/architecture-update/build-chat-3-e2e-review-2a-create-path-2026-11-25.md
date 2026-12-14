# Review 2a: NYW create path (A, B, C)

Code: snapshot `snap/pE2/scripts/sandbox/`, identical to the live tree (diff run). Offline only: the plan modes and the test file were run in `rev-E2a`, a copy with no `local.settings.json`. The `--offline` path returns before any token load or call (CTR = create-test-records.mjs, lines 418 and 747).

## Verdict
| Command | Verdict |
|---|---|
| A dry run | Safe. Reads only: hs() refuses any non-read when `--write` is absent (CTR:92). |
| A `--write` | Safe, but **today it writes nothing**. It is held on G0-12 and G0-15, both null (CTR:465-468), and stops on G0-5 while the filter says 11-26 (CTR:425). **Do not fill G0-15 with `false` until must-fix 1 is in.** |
| B dry run | Safe. GETs only. |
| B `--write` | Safe. Four PATCHes, Entered only. |
| C | Safe for Zeke to run. CentralReach GETs plus the token POST (check-cr-record.mjs:71-76), and one read-only `az` query. Agents must not run C. |

## Confirmed
1. **Portal check:** `/account-info` is the first call and the only one allowed before the check (CTR:89). Production is refused, and the account must be portal 52311591 with `accountType` SANDBOX (CTR:119-126).
2. **A's writes:** 9 POST creates (4 Contacts, BCBA, BCBA 2, BT/RBT 1 and 2, Case) and 8 association PUTs. It also sends up to 10 decoy PATCHes: Case 5, BCBA 3 (one is the HubSpot `external_system_id` property, which `src` never reads), BT/RBT 1 2 (CTR:316-339, 500). The decoy writes are not in Revision 3 and the builder's note leaves them out. Every write sits on the allow-list (CTR:79-85) and needs IDs this run verified (CTR:96).
3. **Record gate:** `sandbox_test_field` is true on the Case, BCBA, BCBA 2 and both BT/RBTs. The 4 Contacts do not carry it. That is harmless: a Contact change only queues its linked Cases, which are gated themselves (contactFanOutWorkflow.mjs:1-11).
4. **Gate checkboxes:** no gate box is ever written (e2e-plan:491; CTR:100). B writes only `entered_in_centralreach`=Yes on BT/RBT 1 and 2 and the BCBA, and `enter_in_central_reach`=Yes on the Case.
5. **Checks before each B write:** every target must be in this run's `round-10.json` (CTR:186, 659). Each is read first: "Azure Test" marker, created after `e2e-run.json`, gate true, and the live required fields (CTR:195-213, 768-778). An existing `round-10.json` stops A (CTR:432-433); none exists now.
6. **Collision check:** searches the Case, both BCBA and both BT/RBT names, and the Contact emails. Any hit stops the run before the first write (CTR:430-445).
7. **Create order and associations:** each Contact is created, then its record, then the association (CTR:368, 490-496). Association IDs are hard-coded but confirmed against the portal's label list (CTR:247-253). They match the repo: config.mjs:107-119, guardian type 3 (ARCHITECTURE-REVIEW:154), BT/RBT "Contact Record" (231) and BCBA unlabeled (191) per the test matrix (lines 36-38). No `workday_id` is written, and the Contact-fed lists match REQUIRED-FIELDS section 4.
8. **Required fields:** checked on the planned values before any network call (CTR:407-422), and on a live read before each Entered write (CTR:777-781). The refusal names the field. NYW fills every C, B and T field.
9. **CentralReach:** A and B make no CentralReach call. C reads only the NYW records by External System ID = HubSpot ID; CO-W and NJ-W show SKIP. SSN is never read out, and the coordinator email is hashed.
10. **Failure part-way:** IDs and links are saved after each create (CTR:492-493). A re-run stops on `round-10.json` or the collision check, so nothing is duplicated, but there is no resume.
11. **Output:** no token, secret or setting is printed. `e2e-record-links.md` holds time, set, record key and URL only.
12. **Stops:** the G0-12, G0-15 and G0-5 stops are enforced in code. `payorStatusPlan` cannot carry the label properties: they are refused at plan time (CTR:386) and again at hs() (CTR:101).
13. **Expected results:** `waiting` `WAITING_FOR_WORKDAY_ID` matches employeeSyncWorkflow.mjs:1221-1226 and syncDecisions.mjs:44. That needs `ALLOW_EMPLOYEE_CREATE`=true and `PUT_ONLY_MODE`=false (config.mjs:339-346). The Case should be `success`, with External System ID = the Case's HubSpot ID (plan:1704).
14. **Offline run:** the plan writes 9 records: Guardian Contact, BCBA Contact, BCBA, BCBA 2, BT/RBT 1 Contact, BT/RBT 1, BT/RBT 2 Contact, BT/RBT 2, Case. Required fields: all present. Held on G0-12 and G0-15. E3 shows 4 Entered edits, each refused offline with "no saved ID". Test file: 17 of 17 pass.

## Findings
| # | Level | Evidence | Fix |
|---|---|---|---|
| 1 | must-fix | If `caseStatusSetByWorkflow` is `false`, the Case body keeps `case_status`. hs() refuses it (workflow-owned, no `workflowValue`; checked offline), so the Case create fails after 8 records exist (CTR:161, 101; plan:240). | Pass an allow flag for `case_status` on the Case create when G0-15 is `false`, or use `true`. |
| 2 | should-fix | check-cr-record.mjs:415 accepts a CentralReach record found by the lookup alone, without the "Azure Test" marker. A HubSpot ID that matches a real record's External System ID would print that person's values. | Require the marker as well (`&&`). |
| 3 | should-fix | E3-W accepts `success` or `waiting` for every record (plan:1324). The HubSpot half would pass an employee whose create was turned off. | Case: `success` only. Employees: `waiting` with `WAITING_FOR_WORKDAY_ID`. |
| 4 | should-fix | `settable` drops read-only properties without stopping (CTR:231). | Stop if a required field is dropped. |
| 5 | note | The C10, B11 and BL6 read-back failures are printed, but B does not enforce them. Only the email check is re-read before Entered. | Tester checks before B. |
| 6 | note | BT/RBT `email` depends on a sandbox Contact-to-record workflow, which is not a G0 item. REQUIRED-FIELDS T-7 says the sandbox sets it on the record. | Confirm the workflow exists, or B refuses the BT/RBT Entered edits. |

## Assumptions (not verified)
- A `/account-info` read on the sandbox token returns SANDBOX (other scripts rely on the same check).
- No R10-named record already exists in the sandbox. If one does, the collision check blocks the run.

## Builder's note: where it is wrong
- It offers `false` as a valid G0-15 value. It is not, until finding 1 is fixed.
- "Every record has `sandbox_test_field` true": the Contacts do not.
- It leaves out the decoy PATCHes.

Commands otherwise correct.
