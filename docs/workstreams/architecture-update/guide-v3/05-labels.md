# Labels for the Case, BCBA and BT/RBT (CentralReach labels driven by HubSpot)

> Index: 00-start-here.md. Current as of 2026-12-02 (latest decision D-2026-12-02-25).

This piece lists every CentralReach label that the old guide, United Care's workbook or a live read names, for all three entities: what adds it, what removes it, how HubSpot gets the value in production, the exact CentralReach name and ID, and whether it is built. As one file the piece would pass the 50,000-character limit, so the three label tables are in their own files. This file holds the label rule in short, how to read a label row, the labels that were marked "not in CentralReach yet", the HubSpot workflow gaps that affect labels, and the Case stage reference.

## Where the label rows are

| File | Table | Rows | IDs | Decided | Open (Zeke) | Open (United Care) | Not mapped |
|---|---|---|---|---|---|---|---|
| 05a-case-labels.md | Case labels | 45 | CASE-L-001 to CASE-L-045 | 19 | 1 | 1 | 24 |
| 05b-bcba-labels.md | BCBA labels | 25 | BCBA-L-001 to BCBA-L-025 | 17 | 0 | 0 | 8 |
| 05c-btrbt-labels.md | BT/RBT labels | 15 | BT-L-001 to BT-L-015 | 13 | 0 | 0 | 2 |
| Total |  | 85 |  | 49 | 1 | 1 | 34 |

No row has the status Proposed. One row is Open (Zeke) since 2026-12-02: CASE-L-007 (Home, Q-032). One row is Open (United Care): CASE-L-044 (Discharged, Q-035). Label rows and their IDs live only in these three files; the entity pieces (02, 03, 04) list the label names and point here.

## The label rule in short (all entities)

The rule itself is in 01-rules-all-entities.md. The label rows are read with it:

1. The integration never reads a "label" in HubSpot. It reads a property value that a person or a HubSpot workflow set, and turns that value into a CentralReach label (D-2026-11-25-152).
2. Every label the integration maps is managed: it is on the CentralReach client or employee only while its HubSpot source says so, and the integration removes it when the source no longer does. Labels the integration does not map, including labels staff add by hand in CentralReach, are kept (D-2026-11-24-13, Zeke).
3. The base labels are always sent: a client gets All Clients; a BCBA or a BT/RBT gets All Employees and Clinical (D-2026-11-25-048).
4. A label write replaces the whole label set of a record, so a label is removed by leaving it out. The integration reads the record's labels immediately before every label write (D-2026-11-24-34, D-2026-11-25-024).
5. A label that the guide or the workbook names and that is not in CentralReach is a requirement when it is marked "not in CentralReach yet" and the guide or the workbook shows it as to be added (D-2026-11-26-06, Zeke). Every other such label is listed for Zeke, who decides label by label whether it is created in CentralReach or the question goes to United Care. No label is created in CentralReach without his word (D-2026-11-25-049).

## How to read a label row

- **One row per label.** A row whose name starts with "(no label)" is a HubSpot value that sends nothing; it is listed because a source rules on it.
- **Label requirement** says in plain words what adds the label. Where United Care's workbook and the guide differ, both are summarised in this cell.
- **Removed when** is the managed-label rule applied to that label. "Remove-only" means the label is never added and is taken off a record that still holds it. "Not managed" means the integration neither adds nor removes it.
- **Status** is one of Decided, Proposed, Open (Zeke), Open (United Care), Not mapped. Not mapped covers three cases, and the row says which: not sent by decision (the client funding labels and, since 2026-12-02, the seven Active Client sub-labels), deferred (NM Employee, VA Employee, School, Clinic), and parent labels or categories that are never put on a record.
- **Latest decision** names the newest current entry of 07-decision-log.md for that label. "original guide" means the row comes from the old guide with no dated decision.
- **HubSpot** gives object, property, stored value and the portals where the property exists. Every label-driving property exists in production (50317927) and in the sandbox (52311591); the only stored values that differ are the New Jersey options of `nj_insurance_labels`.
- **How HubSpot sets it in production** comes from the read-only review of the production workflows of 2026-11-25 (independently reviewed 2026-11-26). Flow IDs are production IDs. The full workflow tables are in 09-hubspot-workflows.md.
- **CentralReach** gives the name as CentralReach stores it, trimmed. Where the stored name starts or ends with a space, the cell says so; a check should compare IDs or trim the names. "Exists" is from the label read of 2026-11-25 (102 labels).
- **Open question** holds the ID (Q-NNN) of the question in 06-open-questions.md that is still open. A review card named inside a cell with the word "answered" (for example "card D8, answered") is a settled question of the requirements review of 2026-11-25; it is named only as the source, and 07-decision-log.md names the same card in the entry shown under Latest decision.
- "was CL1", "was BL4", "was TL3" and similar are IDs of the earlier requirements matrix. "workbook row CL-01", "BL-01", "TL-01" are rows of the three label sheets of United Care's workbook.

## Labels marked "not in CentralReach yet"

Every label or stage that the old guide or the workbook marked as missing in CentralReach, checked against the CentralReach label read of 2026-11-25 (D-2026-11-25-162). Old guide line numbers are lines of the old guide text pull.

| Label | Who marked it and where | In CentralReach on 2026-11-25? | What is needed |
|---|---|---|---|
| (no label name) the stages Contact Client, Established Contact, Sent Application, Intake In Process | Old guide L713, October 22 stage table, column "Sara's CR labels": "not in CR yet" | No label is involved. The client is created in CentralReach at Intake Complete. | Nothing. |
| (no label name) the stages Restaffing-BCBA AND BT Needed, Reassessment, Closed Lost and the four Cleanup stages | Old guide L720, L721, L725, L726, same column: "not in Sara's list" | No label was named. For Reassessment, CentralReach holds `Reasessment` (1132640), which the workbook asks for (CASE-L-043: not sent by Zeke's decision of 2026-12-02; asked of United Care, Q-060). No label exists for the others. | Nothing. Labels come from `case_status` and `staffing_status`; Cleanup Cases are skipped. |
| School | Workbook row CL-27: "does not yet exist but we will need for future"; old guide L739: "Sheet marks these as future" | yes, 1052688 | A HubSpot option is needed (deferred until United Care needs it; CASE-L-008). |
| Clinic | Workbook row CL-28, same wording; old guide L739 | yes, 1052655 | A HubSpot option is needed (deferred until United Care needs it; CASE-L-009). |
| Client funding label for Aetna in New Jersey | Old guide L388 and L756: "(no CR label)" | no | Nothing while payor labels are off. United Care creates it first if funding labels are turned on (CASE-L-028; Q-037, parked on 2026-12-02). |
| Client funding label for Cigna in New Jersey | Old guide L388 and L756: "(no CR label)" | no | Same as the row above. |
| Client funding label for Aetna in Colorado | Old guide L388 and L756: "(no CR label)" | no | Same as the row above. |
| Client funding label for Other | Old guide L388 and L756: "(no CR label)" | no | Same as the row above. |
| BCBA credential label for `MCD-NJ` | Old guide L773: "(no CR label)"; L420: "no documented CR target" | no | Nothing. Decided: the option sends no label (BCBA-L-020). |
| BCBA credential label for `Horizon-NJ` | Old guide L773 and L420, same wording | no | Nothing. Decided: the option sends no label (BCBA-L-020). |
| BCBA credential label for `Aetna-CO` | Old guide L773: "Credentialed in HubSpot but no CR label in the sheet" | yes, the stateless label `Aetna` 1107649 | Nothing. Resolved on 11/09 and 11/25 (BCBA-L-017). |
| BCBA credential label for `Cigna-CO` | Old guide L773, same wording | yes, the stateless label `Cigna` 1107650 | Nothing. Resolved (BCBA-L-018). |
| BCBA credential label for `Carelon-CO` | Old guide L773, same wording | yes, the stateless label `Carelon` 1132654 | Nothing. Resolved (BCBA-L-019). |
| 97151 Services, Staffed 97153, X 97153 | Old guide L681, 11/09 note: the live label catalog "has none of the six staffing labels"; L675: confirmation that the six labels exist was pending | yes: 1156743, 1156746, 1156747 (created 11/18) | Nothing. Sent (CASE-L-012 to CASE-L-014). |
| Pending 97151 Services | Old guide L214: "Labels Zeke is removing, per Sara" | yes, 1156742 (still present) | Nothing from the integration (remove-only, CASE-L-015). The label is still to be removed in CentralReach. |
| Pending 97153 Services | Old guide L681 (created 11/18) and L214 (being removed) | no (1156744 is gone) | Nothing. It is not to be created again (CASE-L-016). |
| Starting 97153 Services | Old guide L681 (created 11/18) and L214 (being removed) | no (1156745 is gone) | Nothing. It is not to be created again (CASE-L-017). |
| NM Employee | Old guide L416, L446, L767, L785: first "skip for now", then "exist in CentralReach but are not sent yet" | yes, 1157030 | Nothing until United Care begins work in New Mexico; then a code change (BCBA-L-007, BT-L-007). |
| VA Employee | Old guide L416, L446, L767, L785, same wording | yes, 1157031 | Nothing until United Care begins work in Virginia; then a code change (BCBA-L-008, BT-L-008). |

Not marked "not in CentralReach yet" by any source, and found missing by the live read: a client state label for New Mexico or Virginia (CentralReach has only the employee labels), a label for Assign NY, a licence label for In Process, and a stage label for Disqualified or Closed Lost. None is needed today; each is covered by a row or a note in the label files.

**Zeke's rule of 2026-11-26 applied to this table** (D-2026-11-26-06): a label marked "not in CentralReach yet" that the guide or the workbook maps as to be added is a requirement. No label row changes status under it. The stages with no label name have no label to add. School and Clinic exist in CentralReach (1052688, 1052655); what is missing is the HubSpot source, which waits on Q-032 (CASE-L-008, CASE-L-009). The four client funding combinations have no label name in the guide or the workbook to add (the old guide asks United Care what to show; Q-037 is parked, D-2026-12-02-19); the funding labels that exist in CentralReach are off by United Care's note of 2026-11-19 (CASE-L-028). `MCD-NJ` and `Horizon-NJ` are mapped to no label (BCBA-L-020). Aetna, Cigna and Carelon for Colorado, and the three staffing labels created on 11/18, already exist and are sent. Pending 97151, Pending 97153 and Starting 97153 Services were retired by United Care. NM Employee and VA Employee exist in CentralReach and are deferred by Zeke's decision of 2026-11-23 until United Care works in those states (BCBA-L-007, BCBA-L-008, BT-L-007, BT-L-008).

## Workflow gaps that affect labels

From the read-only review of the production workflows (portal 50317927, 2026-11-25). Each gap is a difference between what the label rows assume and what HubSpot does today. Flow IDs are production IDs.

1. **The credential workflow only adds.** Workflow 1901062145 ("BCBA Credentialing - Payor Credentialed -> Insurance Labels (NY/NJ/CO)", on) ticks an option on `ny_insurance_labels`, `nj_insurance_labels` or `co_insurance_labels` when a payor status becomes Credentialed. Its code runs in add-only mode and never unticks an option. A credential that ends keeps its option, and so its CentralReach label (BCBA-L-015 to BCBA-L-019), until staff untick it. The old guide said these properties were "kept in sync by a live workflow"; that is true for adding only (D-2026-11-25-156).
2. **`assign_states` is only appended.** Workflow 1894057529 ("BCBA Credentialing/Enrollment - Assign States (NY / NJ / CO, additive)", on) adds Assign NY, Assign NJ or Assign CO and never removes one. BCBA Colorado and BCBA LBA NJ (BCBA-L-009, BCBA-L-010) stay on until staff untick the option. Three older workflows that are off (1893055136, 1893056019, 1893056028) would replace the whole value if they were turned on (D-2026-11-25-157).
3. **A Colorado BT is moved to "BT to RBT".** Workflow 1925181512 ("Alert to make a Bt into BT to RBT for Colorado add any states that has that requirement", on) changes a Colorado BT with `rbt_bacb_verification` = Yes to `bt_rbt_type` = `BT to RBT`. That value has no role label: none is added, and a role label the person already holds is left alone (BT-L-015; D-2026-11-25-158).
4. **The staffing code writes ten values; seven give no label.** Workflows 1894002331, 1894072613 and 1912980087 (all on) write `staffing_status` as `Hot Lead`, `Warm Lead`, `Cold Lead`, `Processing Leads`, `Pending 97151 Services`, `97151 Services`, `Pending 97153 Services`, `Starting 97153 Services`, `Staffed 97153`, `X 97153`, or blank. Only `97151 Services`, `Staffed 97153` and `X 97153` send a label. The property options and the workflows still carry the three retired values (D-2026-11-25-154).
5. **No workflow sets the gate checkboxes in production.** No production workflow touches `centralreach_creates_only` or `centralreach_updates_only`, and the two properties do not exist in production yet; there is no flow ID. Their workflows exist in the sandbox and are deployed from there. This matters for labels because a label is written only for a record that passes the gate. The gate rule is in 01-rules-all-entities.md and the workflows are in 09-hubspot-workflows.md.

Other findings of the same review that touch a label row:

6. Workflow 1897621134 sets `case_status` to `Cold` on the Cleanup stage Lost in the Shuffle and to `Warm` on the three other Cleanup stages. The integration skips all four stages, so no label is sent for them.
7. The Case `location` (state label, CASE-L-004 to CASE-L-006) is calculated; the source of the calculation is not visible in the property definition (D-2026-11-25-155).
8. The School and Clinic labels exist in CentralReach and nothing in HubSpot sets them (D-2026-11-25-160).
9. The recruiting workflows 1901442210 and 1923107146 (on) can create a BT/RBT record with a Work State of New Mexico or Virginia, which gets no state label yet.
10. The custom-code workflows hard-code production object IDs (for example in 1901062145) and use the production token secret, so they do not run in the sandbox unchanged. The sandbox steps are in 09-hubspot-workflows.md.

Not verified by the review (D-2026-11-25-163): four Case workflows returned an error on every read (1798910285, 1874505830, 1874505846, 1885300553), so whether they touch a label property is not confirmed; the 5 AM and 1 PM run times are not in the workflow definitions; and whether 1901062145 ticks the New Jersey options Aetna and Cigna is not confirmed.

## Case stage, Case Status and the staffing value (reference only)

The integration does not read the stage to pick a label. It reads `case_status` and `staffing_status`, which HubSpot workflows keep current (D-2026-11-06-01, Danny: "read staffing_status directly; do not derive staffing labels from stages"). The table shows what HubSpot writes, as United Care described it on 10/30 and corrected on 11/06, so that a tester knows which label to expect. It is not integration logic. Stage IDs are in 08a-reference-ids.md.

| Case stage | `staffing_status` HubSpot writes | Staffing label sent |
|---|---|---|
| Contact Client | `Hot Lead` (0 to 30 days), `Warm Lead` (31 to 90), `Cold Lead` (91 and over) | none (the client is not in CentralReach before Intake Complete) |
| Established Contact, Sent Application, Intake In Process | `Processing Leads` | none |
| Intake Complete | `Pending 97151 Services` | none (retired label) |
| Initial Assessment, Pending IA Auth, IA - in Process, Pending Ongoing Auth | `97151 Services` | 97151 Services |
| IA Complete, Service Ready w/Start Date | `Starting 97153 Services` | none (retired label) |
| Service Ready | `Pending 97153 Services` | none (retired label) |
| Restaffing-Service Ready | `Staffed 97153` if the Case has a Primary BT 1, otherwise `X 97153` | Staffed 97153 or X 97153 |
| Restaffing-BCBA AND BT Needed | `X 97153` | X 97153 |
| Reassessment | worked out by HubSpot from the Case's staffing | whatever the value says |
| Paused, Disqualified, Discharged, Closed Lost, the four Cleanup stages | blank | none |

- The stages not listed here are not described in this part of the old guide; the value in `staffing_status` decides.
- **Scheduled changes.** HubSpot refreshes `staffing_status` every day at 5 AM and 1 PM Eastern, for every state including Colorado (D-2026-10-30-03, Danny; D-2026-11-06-05, Sara). At 1 PM on the day after the BT 1 start date, Service Ready w/Start Date and Restaffing- Service Ready w/Start Date switch to `Staffed 97153`; this applies to every Case and stays as it is (D-2026-11-19-04, United Care). The integration consumes the changed value and does not rebuild the schedule or the stage rules.
- **Case Status by stage.** Workflow 1897621134 sets `Cold` on Lost in the Shuffle and `Warm` on the three other Cleanup stages. Cleanup Cases are skipped, so no label follows. United Care said on 10/29 that the Cleanup stages are left out of CentralReach while those Cases are moved to Inactive in HubSpot; the old guide did not confirm that the move was finished (D-2026-10-29-02). Active or Inactive is separate from staffing, whatever the staffing value (D-2026-11-06-01, Danny).
- **Two 10/30 questions were closed on 2026-12-02**: the basis of the lead-age timing (0 to 30, 31 to 90, 91 and over) and the Restaffing- Service Ready w/Start Date switch (D-2026-11-06-06). Zeke: the lead values stay in HubSpot (D-2026-12-02-20, Q-038), and no confirmation is needed for the switch because a HubSpot workflow sets the value (D-2026-12-02-21, Q-039). The rule to read `staffing_status` is unchanged.
- The stage table of October 22, with its retired Staffed and X Staffed values, is kept verbatim in 11b-archive-retired-tables-and-old-open-items.md.
