# Label groups (B38 / BL6) and the 1 PM flip (P-10): verification, 2026-11-25

Read-only. No code, guide, HubSpot, CentralReach, Azure or git state was changed.

## Sources read

| Source | How | Result |
|---|---|---|
| Live guide, Google Doc `1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk` ("United Care ABA - CentralReach-HubSpot Integration Guide for Zeke - V 2.0") | Drive connector `read_file_content` + `get_file_metadata` | modifiedTime **2026-11-24T15:58:28.859Z**, last modified by Zeke Swanson, etag `MjAyNi0xMS0yNFQxNTo1ODoyOC44NTla`. The full text came back (220,124 characters, 2,119 lines), from the Agent Context Index through the last tab ("Github Repo & Azure"). Nothing was cut off. The local snapshot was not used. Line numbers below ("live L…") are line numbers in that connector read. |
| HubSpot production 50317927 | `scripts/sandbox/prod-review-reads.mjs` (GET + count-only search, portal check passed) | 81 calls, nothing written. Option values only. |
| HubSpot sandbox 52311591 | HubSpot connector (`get_properties`, `search_properties`), account confirmed 52311591 | Definitions only. |
| CentralReach | `cr-catalog-snapshot.json` (taken 2026-11-20, `GET /contacts/labels`) | **No live CR read today.** The only way to read CR loads the five `CR_` settings from `local.settings.json`. This task forbids opening that file, and memory says to ask Zeke again before reusing it. The label IDs below come from the 11/20 catalog. |
| Repo code | `src/` (read only) | cited by file:line |

---

## Point 1: BCBA insurance / credential labels (B38, BL6)

### (a) What [G07C] says and its status now

[G07C] "Funding source" (live L715-728) is the **Case / client** funding label table:

> "Aetna NY | insurance\_primary = Aetna and Case location = New York" … "Cigna NY / Cigna Colorado" … "Medicaid NY / NJ / Colorado | insurance\_primary = Medicaid FFS and location" … "Carelon | Any of the nine "-Carelon" options" … Anthem BCBS 1052620 and UHC 1052534 (11/09 — Zeke) … "(no CR label) | … Aetna or Cigna in NJ, Aetna in CO, Other. What should CR show?"

The dated notes in order:
- 11/09, Zeke (in the G07C rows and in [G10B] item 1, live L817): Anthem BCBS and UHC were closed. "Payors with no CR label remain open."
- 11/14, Danny ([G10B] item 1): the option values have not changed.
- 11/19, United Care, as received ([C19], live L1587): **"No payor tags in CR for now."**
- 11/20, Zeke's reading of that note ([G19], live L199): **"No payor tags in CentralReach for now. Do not send the client funding-source labels in \[G07C\]. BCBA credential labels in section 8 were not named in this note."**

**Status: [G07C] is suspended. Nothing in it is sent "for now".**

**Code against the note: they agree.** The Case label list `requiredClientLabelIds` (`src/mappings/client/buildClientMetadata.mjs:537-548`) holds only All Clients, state, Home, Active / Inactive and staffing. There is no funding label in `CLIENT_MANAGED_LABEL_IDS` (`:553-562`) or in `CENTRAL_REACH_SENDABLE_LABEL_IDS` (`src/constants/centralReach.mjs:90-133`). No Funding Source ID (1052531 group) appears in `src/`. The smoke test `src/tests/smoke/stage4CaseLabels.test.mjs:206` ("[CL5] no funding-source label is ever required or managed") locks this in.

Side note: the Case still sends `insurance_primary` to the CR **metadata field** Current Insurance (`buildClientMetadata.mjs:698-700`). That is a profile field, not a label/tag, so it is outside the 11/19 note.

**Finding (in the guide, not the code):** the Case requirements table still lists the funding labels as a requirement with no 11/19 note: "Labels · Funding source" and "Unmapped funding labels" (live L358-360, [GER-CASE]). The [G19] note wins, but those rows should get a pointer to [G19] the next time Zeke asks for a guide edit.

### (b) What section 8 requires

Section 8 "BCBA dashboard labels" ([G08], live L732-746):

> L744: "Aetna / Cigna / Carelon / NY Medicaid / CO Medicaid | ny\_insurance\_labels and co\_insurance\_labels | Easier than reading five status fields: these are kept in sync by a live workflow."
>
> L745: "(no CR label) | nj\_insurance\_labels (MCD-NJ, Horizon-NJ), Aetna-CO, Cigna-CO, Carelon-CO | Credentialed in HubSpot but no CR label in the sheet. The sheet's Aetna and Cigna labels also don't say which state. **11/09 — Zeke: CR onboarding labels are stateless: Aetna 1107649, Cigna 1107650, Carelon 1132654. Medicaid: NY 1107647, CO 1107651 (both under Billing Hold Medicaid affiliation). No NJ or state-specific labels.**"

The same requirement appears in two other places:
- [G05] section 5, live L609: "Credentialed with NY Medicaid / Aetna / CO Medicaid / Cigna | HS to CR | BCBA | Use the per-state label fields: ny\_insurance\_labels (MCD FFS-NY, Aetna-NY, Cigna-NY, Carelon-NY), nj\_insurance\_labels, co\_insurance\_labels … This also answers the three TBD rows and the "not built for NY" note: NY is built."
- [GER-BCBA], live L391-392: "Labels · Credentialed insurers … Guide lists Aetna-CO, Cigna-CO, Carelon-CO and the NJ values MCD-NJ and Horizon-NJ." and "Label targets · Credentialing … stateless CR labels Aetna (1107649), Cigna (1107650) and Carelon (1132654). MCD FFS-NY maps to NY Medicaid (1107647). CO Medicaid (1107651) is listed and its exact HubSpot source option needs confirmation. … **Confirm how the NY and CO commercial options map to the stateless labels.** MCD-NJ and Horizon-NJ have no documented CR target."
- Exclusions, live L394: `credentialed_insurances__ny` is excluded. Use the label fields instead.

**TBD rows:** none are left in section 8. [G05] L609 says the three TBD rows are answered. The open items are only the two "confirm" phrases in [GER-BCBA] L392.

**Dated notes after 11/09 that touch section 8:** only the 11/17 add-only note on the Billing Hold row (L746). There is none on the credential row. Labels are no longer add-only: the code sends a managed set.

**Does the 11/20 "no payor tags" note cover section 8?** No. [G19] L199 says so in words: "BCBA credential labels in section 8 were not named in this note." The 11/19 source line ("No payor tags in CR for now.", L1587) names no object. So the guide's recorded reading is that the note covers client funding labels only, and the section 8 requirement stands.

**Which CR group (catalog 2026-11-20):** the client's conclusion is right. The BCBA labels are in **New Employee On-boarding (1052545)**: Aetna 1107649, Cigna 1107650 and Carelon 1132654 are direct children. NY Medicaid 1107647 and CO Medicaid 1107651 sit under Billing Hold Medicaid affiliation 1103437, which is itself under 1052545. The **Funding Source (1052531)** labels (Aetna NY 1082497, Cigna NY 1082498, Cigna Colorado 1124249, Carelon 1107648, Medicaid NY 1052532, Medicaid NJ 1124247, Medicaid Colorado 1124248, and others) are the client labels in [G07C], which are suspended. The two groups must not be mixed.

### Option lists checked today

| Property | Sandbox 52311591 | Production 50317927 |
|---|---|---|
| `ny_insurance_labels` | MCD FFS-NY, Aetna-NY, Cigna-NY, Carelon-NY | MCD FFS-NY, Aetna-NY, Cigna-NY, Carelon-NY |
| `co_insurance_labels` | MCD-CO, Aetna-CO, Carelon-CO, Cigna-CO | MCD-CO, Aetna-CO, Carelon-CO, Cigna-CO |
| `nj_insurance_labels` | MCD-NJ, Horizon-NJ | MCD-NJ, Horizon-NJ, **Aetna, Cigna** |

`nj_insurance_labels` options `Aetna` and `Cigna` exist **only in production**, and the guide does not mention them. The sandbox cannot hold a test value for them until the two options are added there.

### What the code sends today

- `ny_insurance_labels` containing MCD FFS-NY sends NY Medicaid 1107647 (`src/mappings/employees/buildEmployeePayload.mjs:189-191`; constant at `src/constants/centralReach.mjs:34`).
- The other options send nothing. That is BL6, held: the comment is at `buildEmployeePayload.mjs:189`, the four IDs are left out of the sendable list at `centralReach.mjs:84-89`, and the tests are `stageP3SendableLabels.test.mjs:59` and `stage5EmployeeMappings.test.mjs:47`.
- `co_insurance_labels` and `nj_insurance_labels` are not even requested (`src/mappings/employees/employeeProperties.mjs:96-103`; test `stage4and5PropertyLists.test.mjs:339`).
- This is a phase-one gap, not a conflict with the 11/20 note. The note does not cover section 8, and the code holds BL6 only because of the "confirm how … map" phrase.

### (c) Recommendation: BUILD

Why build:
1. Section 8 is a standing requirement that no dated note suspends ([G19] L199 says so in words).
2. CR has exactly **one** label per payor ("stateless", "No NJ or state-specific labels", L745). That answers the guide's only open question ("Confirm how the NY and CO commercial options map to the stateless labels", L392): every state's Aetna option can only go to Aetna 1107649, and the same holds for Cigna and Carelon.
3. The CO Medicaid source option is the only Medicaid option on `co_insurance_labels` (`MCD-CO`, both portals). Its [G08] header row (L744) already pairs CO Medicaid with `co_insurance_labels`.
4. The client's instruction today settles the production-only NJ `Aetna` / `Cigna` options.

Final mapping (all labels are in group New Employee On-boarding 1052545):

| HubSpot property | Option (stored value) | CR label | CR ID | Basis |
|---|---|---|---|---|
| ny_insurance_labels | MCD FFS-NY | NY Medicaid (under Billing Hold Medicaid affiliation 1103437) | 1107647 | built (BL5), L392 |
| ny_insurance_labels | Aetna-NY | Aetna | 1107649 | L744-745 |
| ny_insurance_labels | Cigna-NY | Cigna | 1107650 | L744-745 |
| ny_insurance_labels | Carelon-NY | Carelon | 1132654 | L744-745 |
| co_insurance_labels | MCD-CO | CO Medicaid (under 1103437) | 1107651 | L744-745; the only CO Medicaid option |
| co_insurance_labels | Aetna-CO | Aetna | 1107649 | L745 stateless note |
| co_insurance_labels | Cigna-CO | Cigna | 1107650 | L745 stateless note |
| co_insurance_labels | Carelon-CO | Carelon | 1132654 | L745 stateless note |
| nj_insurance_labels | Aetna (production only) | Aetna | 1107649 | client instruction 2026-11-25 (not yet in the guide) |
| nj_insurance_labels | Cigna (production only) | Cigna | 1107650 | client instruction 2026-11-25 (not yet in the guide) |
| nj_insurance_labels | MCD-NJ | **none** | — | L745 "No NJ or state-specific labels"; L392 "no documented CR target" |
| nj_insurance_labels | Horizon-NJ | **none** | — | same |

Build notes (for the builder, not done here):
- Required labels are the **union** across the three properties. For example, Aetna-NY plus Aetna-CO sends Aetna once.
- Add 1107649, 1107650, 1132654 and 1107651 to `BCBA_MANAGED_LABEL_IDS` and the sendable list. Request `co_insurance_labels` and `nj_insurance_labels`.
- The BCBA ongoing workflow must trigger on `co_insurance_labels`. The guide flags it as missing from W3 (L395). The W3 snapshot lists NY and NJ (L1342-1343).
- Unknown options (MCD-NJ, Horizon-NJ, future options) send nothing and raise a warning, the same pattern as `unmapped_work_state`.

---

## Point 2: the 1 PM switch to "Staffed 97153" (P-10)

### The text in the live guide

- [G19] live L203: **"1 PM switch to Staffed 97153: keep as is. It runs at 1 PM Eastern and it applies to every case. The integration does not rebuild that schedule."** The source as received is [C19] L1591: "1 PM switch to Staffed 97153: keep as is (1 PM Eastern for every case)."
- [G07A] live L672: "daily refreshes run at 5 AM and 1 PM Eastern for every state, including Colorado. The 10/30 note describes Service Ready w/Start Date and Restaffing SR w/Start Date switching to Staffed 97153 at 1 PM the day after the BT 1 start date. **Consume the resulting staffing\_status changes even without a manual Case edit; do not reproduce the schedule or stage rules in the integration.**"
- 10/30 Danny, live L1112: "So your ongoing-update workflow will see changes at those times even when no one touches the case. That's expected."
- [GER-CASE] Labels · Staffing, live L355: "Read staffing\_status directly, including the scheduled 5 AM and 1 PM Eastern updates."
- [G11] item 2, live L933: "Some mapped values change without anyone editing the field: Case Status, Staffing Status … Make sure your change detection catches those."
- W1 (live L1273) watches `staffing_status`, "Property value changed".
- [G07] / [G19]: only 97151 Services 1156743, Staffed 97153 1156746 and X 97153 1156747 are sent.

The guide names no BT 1 start-date property anywhere. No note says the sandbox runs the 1 PM workflow.

### What the integration must do

1. **Property:** Case (Deal) `staffing_status` changes to `Staffed 97153`, set by a HubSpot workflow and not by a person.
2. **Pickup:**
   - **Webhook:** the Case ongoing workflow triggers on `staffing_status` (W1 pattern). HubSpot workflow triggers fire on a property change whatever made it.
   - **Poller:** the hourly poller finds the Deal by `hs_lastmodifieddate` (`src/workflows/intakePollerWorkflow.mjs:137`), so it cannot tell a scheduled change from a hand edit.
   - **Daily sweep:** the fallback.
3. **CR write:** the client label set gets Staffed 97153 **1156746** (`buildClientMetadata.mjs:547`, `CENTRAL_REACH_CLIENT_STAFFING_LABELS`). The previous staffing label (for example X 97153 1156747, or a retired remove-only ID) comes off, because staffing labels are managed (`:553-562`). No field changes; `changedFieldNames` is `["labels"]`.

The integration has no code that depends on who made the change, the time, or the BT 1 start date. So the test only has to prove that a **`staffing_status` change with no webhook delivery** is consumed, in every state.

### The four BLOCKED lines and a step that proves each

| Line | Requirement (requirements-review slice) | Proving step (no workflow internals needed) |
|---|---|---|
| CLB-039 | Consume the scheduled 5 AM / 1 PM `staffing_status` / `case_status` changes without a manual Case edit, all states (05-client-labels.md:69) | **P10-A** below on the R2 (CO) Case. The poller run shows `source` `intakePoller` and CR client label 1156746 is on, with the prior staffing label off. |
| TRG-161 | Change detection catches a Staffing Status change made by the scheduled runs (07-triggers-azure.md:185) | Same run as P10-A. The warning "Change found by the poller or the daily sweep, not delivered by a webhook." is in the run record. |
| TRG-202 | The ongoing workflow sees scheduled changes with no user edit (07-triggers-azure.md:228) | Poller half: P10-A. Webhook half: **P10-B**, which repeats the R2-10 / U-17 `staffing_status` webhook rows with the Case webhook workflow on, so a property change is delivered by the webhook. |
| TRG-274 | Scheduled staffing updates use Eastern time for every state (07-triggers-azure.md:311) | The Eastern clock belongs to HubSpot. The integration has no time logic, so it cannot be tested on the integration side. Prove that all states are handled the same way: run **P10-A on the R2 CO Case and on the R3 NJ Case** (the R1 NY Case is already covered by the stand-ins). List the "Eastern time" half for Zeke as an exception: HubSpot-owned, not testable by the integration. |

**P10-A (poller, no webhook):**
1. Turn the sandbox Case webhook workflows off.
2. On the test Case, which must hold `sandbox_test_field` = true, set `staffing_status` from `X 97153`, or from any value other than Staffed 97153, to `Staffed 97153`, by hand or through the sandbox API.
3. Wait for the next hourly poll.
4. Expect one run with `source` `intakePoller`, `changedFieldNames` `["labels"]`, and the CR client labels holding 1156746 and not 1156747.
5. Allow for the about 122 s CR read lag before checking.
6. Turn the workflows back on.

**P10-B (webhook):** with the workflows on, make the same edit. Expect a webhook run and the same CR label result. If R2-10 / U-17 already run this, no new row is needed.

**Optional, not required:** watch a real 1 PM flip. Move the Case to stage `1342613895` (Service Ready w/Start Date) and set the BT 1 start date to yesterday. Sandbox Deal property **`start_date` ("Start Date 1")** is a likely candidate for that date, but this is **not confirmed**: no workflow definition was read. Zeke's answer to question 24 names "ZZ TEST COPY … BT/RBT - Start Date 1 Compliance (CR Review, EVV, E-Verify)" as ON. By its name that is a BT/RBT compliance workflow, not obviously the Case `staffing_status` flip.

### Can the lines move from BLOCKED to runnable now?

**Yes, once Zeke agrees to the swap.** P10-A and P10-B need no unknown fact: no property name and no sandbox 1 PM workflow. They depend only on the poller being ON in Azure and the Case webhook workflows being switchable, which the retest already assumes. X07b-3b was Zeke's preferred design, so replacing its "wait for the real 1 PM run" with a hand-set value is his call. TRG-274's Eastern-time half goes on the exceptions list.

---

## Assumptions

1. United Care's 11/19 "No payor tags in CR for now" means client funding tags only, as [G19] L199 records. If United Care meant BCBA credentials too, the Point 1 recommendation flips to "do not build". The guide's recorded reading supports building.
2. The CR label IDs are unchanged since the 2026-11-20 catalog (no live CR read today).
3. The client's instruction today, "map to the Aetna and Cigna labels", means NJ `Aetna` → 1107649 and NJ `Cigna` → 1107650. It is not in the guide yet.
4. HubSpot fires a Case workflow's "property value changed" trigger when a workflow changes `staffing_status`. W1 watches it. Not observed live here.
5. The poller is ON for the retest window.

## Questions the record does not settle

1. **Point 2:** does Zeke accept P10-A / P10-B (a hand-set `staffing_status` with the webhook off, then on) in place of waiting for the real 1 PM run, plus TRG-274's Eastern-time half as a HubSpot-owned exception?
2. **Point 1:** should the two production-only `nj_insurance_labels` options `Aetna` and `Cigna` be added to sandbox 52311591 (a sandbox property write) so they can be tested live, or are they proven by unit tests only?
3. **Point 1, guide record:** should the guide get today's NJ `Aetna` / `Cigna` mapping and a [G19] pointer on the [GER-CASE] funding rows (L358-360)? Guide edits are made only on Zeke's explicit request.
