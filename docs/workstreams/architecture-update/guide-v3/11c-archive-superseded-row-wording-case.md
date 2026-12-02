# Archive: superseded wording inside the old Case requirement rows

> Index: 00-start-here.md. Current as of 2026-12-02 (latest decision D-2026-12-02-25).

This file keeps, word for word, the older rule text that sat inside the Case rows of the old guide before the dated notes that replaced it. Nothing here is a requirement: the current rule for each block is in pieces 02 (Case) and 05 (labels), and the dated notes themselves are quoted in 07-decision-log.md. Rules of the archive are in 11-archive.md.

How to read a block: the heading gives the old guide line and the old requirement row; "Old wording" is the text as it stood (only export escape characters, emphasis marks and link addresses removed); "Replaced by" names the decision that replaced it; "Current rule" says where the rule lives now.

Old-guide tables covered: required create fields (client rows, L338-L341), Case requirements (L352-L393), Contact requirements (Guardian rows, L461-L467), section 3 Case field map (L539-L576) and section 4 staffing roles (L593-L603). Dated notes of these rows are not repeated here; they are in the decision log. Superseded label wording of section 7 (L671-L759) is left to the label piece.

## Old "CentralReach required create fields" table (client rows)

### Old guide L341 · Client · DateOfBirth

Old wording:

> [Same wording, kept once: see 11c-archive-superseded-row-wording-btrbt-and-rules.md, old guide L341.]

Replaced by: D-2026-11-24-19 (on a create a blank date of birth is checked first; the run ends as error and no create is sent).

Current rule: 02a-case-fields.md, row for the client date of birth.

## Old "Case / CentralReach Client requirements" table

### Old guide L358 · Primary Email and Guardian

Old wording:

> Read the Case sync properties from the single Parent/Guardian Contact (association type 3).

Replaced by: D-2026-11-19-05 (the first Parent/Guardian Contact on the Case is sent; a Case can hold more than one).

Current rule: 02b-case-staffing-and-rules.md, Guardian rules.

### Old guide L360 · Care Coordinator

Old wording:

> Resolve name and email using GET /crm/v3/owners/{id}. Production crm.objects.owners.read addition pending in the guide.

Replaced by: D-2026-11-23-14 (read from the workflow-set coordinator properties, not the owners API), then D-2026-11-25-010.

Current rule: 02a-case-fields.md, Care Coordinator row.

### Old guide L362 · Supervising BCBA

Old wording:

> Match the typed supplier to the CR provider by name for billing. Use association 82 for the ongoing assignment and Grad Permit check. The guide contains conflicting descriptions of an outgoing BCBA's active status when no removal date is set. See Staffing association read.

Replaced by: D-2026-11-24-26 (the associated BCBA goes first, in a fixed role order; no date logic) and D-2026-11-23-15 (suffix).

Current rule: 02b-case-staffing-and-rules.md, Supervising BCBA row.

### Old guide L363 · Grad Permit Holder

Old wording:

> Compare the typed supplier with the supervising association. CR Grad Permit Holder metadata 136052 exists. How the marker is carried on the Case or automated remains pending.

Replaced by: D-2026-11-23-16 (holder when lba_licensure__ny is Grad Permit; the typed supplier is not compared) and D-2026-11-23-17.

Current rule: 02b-case-staffing-and-rules.md, Grad Permit Holder row.

### Old guide L364 · Primary BT names

Old wording:

> Outgoing BT 1/2 (131/166) remain active until the removal date passes.

Replaced by: D-2026-11-24-26 (no date logic; the association label is the signal).

Current rule: 02b-case-staffing-and-rules.md, BT #1 and BT #2 rows.

### Old guide L365 · Staffing association read

Old wording:

> Outgoing Supervising BCBA 135 is described as leaving and not active, while the same source says an outgoing BCBA with no removal date is still active. Confirm how those statements apply before excluding an outgoing BCBA. SUB BCBA 234 coverage with On Leave BCBA 236 remains open for CR.

Replaced by: D-2026-11-24-26 and D-2026-11-24-45 (role order for Supervising BCBA; the substitute is sent; On Leave BCBA is never sent).

Current rule: 02b-case-staffing-and-rules.md, Supervising BCBA row and staffing rules.

### Old guide L366 · Staffing change signals

Old wording:

> current_primary_bt workflow or custom-code handling is under consideration.

Replaced by: No dated note. It is a status remark, not a rule: the five name properties are the change signals (D-2026-10-28-02), and current_primary_bt is a calculated, read-only property (definition read 2026-11-25).

Current rule: 02b-case-staffing-and-rules.md, change-signal rule; 08b-reference-hubspot-properties.md.

### Old guide L367 · Work Schedule #1 and #2

Old wording:

> Use the corresponding Location #2 variant when the BT works there.

Replaced by: D-2026-11-23-18 (no code for the Location #2 schedules for now).

Current rule: 02c-case-fields-not-mapped.md, Location #2 schedules row.

### Old guide L368 · Client Availability

Old wording:

> Send the availability text and total weekly hours.

Replaced by: D-2026-11-23-20 (only the availability text is sent).

Current rule: 02a-case-fields.md, Client Availability row.

### Old guide L369 · Total Assigned Hours (97153)

Old wording:

> Read the calculated total and per-BT hours as applicable. Exclude older totals total_hours_bt_12_work_schedule and total_hours_btrbt_12.

Replaced by: D-2026-11-21-04 (the integration adds the two hours itself), then D-2026-11-23-21 and D-2026-11-23-22. The old HubSpot column of this row named total_hours_bt1bt2_work_schedule, hours_bt_work_schedule_1 and hours_bt_work_schedule_2; the second hours property that is added is bt_rbt_2_work_schedule.

Current rule: 02b-case-staffing-and-rules.md, Total Assigned Hours row; 02c-case-fields-not-mapped.md.

### Old guide L371 · Auth Period

Old wording:

> Dates read as YYYY-MM-DD and are written at midnight UTC.

Replaced by: D-2026-11-24-29 (for the Auth Period only: sent as text "MM/DD/YYYY - MM/DD/YYYY").

Current rule: 02a-case-fields.md, Auth Period row.

### Old guide L372 · Service Location Address and Address 2

Old wording:

> Child's House uses full_home_address. Other Location uses the service address components. More Than One Location can use service_address__other as Address 2.

Replaced by: D-2026-11-23-24 (built from the structured address parts; full_home_address is not read), then D-2026-11-24-30 and D-2026-11-25-012.

Current rule: 02a-case-fields.md, Service Location Address rows.

### Old guide L383 · Labels · Staffing (label row: the current rule is in 05-labels.md)

Old wording:

> Create these six CentralReach labels and enable sync. Danny approved both on 11/14. Creation, numeric label IDs and enablement remain unverified in the guide. Exact names: Pending 97151 Services, 97151 Services, Pending 97153 Services, Starting 97153 Services, Staffed 97153, X 97153. Match the stored staffing_status value and retire the prior staffing label when the value changes. Remove it on blank. Keep Hot Lead, Warm Lead, Cold Lead and Processing Leads in HubSpot. The old Staffed and X Staffed values are retired. Read staffing_status directly, including the scheduled 5 AM and 1 PM Eastern updates. Paused, Disqualified, Discharged and Closed Lost have blank staffing status. Apply the four Case Cleanup stage exclusions before label sync.

Replaced by: D-2026-11-19-01 (only three staffing labels stay), D-2026-11-18-04 (the labels and their IDs exist) and D-2026-11-24-34 (labels are replaced and removed).

Current rule: 05-labels.md, Case staffing labels.

### Old guide L391 · Production workflows · To create

Old wording:

> Create the production Case entry and linked-record refresh workflows using W4 and W1 as structure. Cover all mapped fields, labels, staffing and association changes under Requirements 1–2. The W1 sandbox snapshot watches 13 properties and does not establish complete mapped-field coverage. Examples absent from its saved trigger list include phi_first_name__cloned_, phi_last_name, phi_date_of_birth, phi_gender, Guardian email and phone, and the five staffing-name signals. Verify production coverage, including sensitive properties and changes propagated from associated records. The saved entry workflow watches known/unknown changes and does not enforce Yes itself. Ensure the create path enforces the Yes requirement. W1 and W4 were captured in 50850427. Zeke is currently creating workflows in sandbox 52311591. Use [SCURRENT] for that account.

Replaced by: D-2026-11-23-28 (the triggers are set up in each sandbox workflow and kept in HubSpot; the integration no longer checks them), D-2026-11-24-37 and D-2026-11-25-006 (everything moved to production is deployed from the sandbox). The sentence on enforcing Yes is still current and is restated.

Current rule: 02b-case-staffing-and-rules.md, workflow trigger rule and create-signal rules; 09-hubspot-workflows.md for the saved W1 and W4 definitions.

### Old guide L392 · Production follow-up · Pending

Old wording:

> Sandbox 52311591 confirms the destination property name shown here, including the final s in address. Create the copy workflow after confirming the source property’s internal name. This workflow is separate from the service_address__other Client mapping.

Replaced by: D-2026-11-23-29 (no copy workflow is needed; the property is never read).

Current rule: 02c-case-fields-not-mapped.md.

### Old guide L393 · Sandbox requirements

Old wording:

> Use if_services_will_be_in_more_than_one_location__list_the_other_address as the alternate-address copy destination.

Replaced by: D-2026-11-23-29 (no copy workflow is needed).

Current rule: 02c-case-fields-not-mapped.md.

## Old "Contact requirements for linked records" table (Guardian rows)

### Old guide L461 · Production object

Old wording:

> [Same wording, kept once: see 11c-archive-superseded-row-wording-bcba.md, old guide L461.]

Replaced by: D-2026-11-21-05 (Contact changes reach Cases only) and D-2026-11-23-01 (the BCBA personal email is read from the BCBA record).

Current rule: 02b-case-staffing-and-rules.md, Guardian rules.

### Old guide L462 · Guardian routing

Old wording:

> Use the single Guardian Contact associated to the Case. Route changes to the linked Case.

Replaced by: D-2026-11-19-05 (the first Parent/Guardian Contact is sent) and D-2026-11-24-41 (a Contact change queues every Case associated with the Contact).

Current rule: 02b-case-staffing-and-rules.md, Guardian rules.

### Old guide L466 · Production workflow · To create

Old wording:

> [Same wording, kept once: see 11c-archive-superseded-row-wording-btrbt-and-rules.md, old guide L466.]

Replaced by: D-2026-11-25-020 (no separate Contact workflow is built for the Guardian fields).

Current rule: 02b-case-staffing-and-rules.md, Guardian rules.

### Old guide L467 · Sandbox requirements

Old wording:

> [Same wording, kept once: see 11c-archive-superseded-row-wording-bcba.md, old guide L467.]

Replaced by: D-2026-11-24-44 (a Guardian change is tested by editing the Guardian Contact and checking the Case; no Contact email change is read for a BCBA).

Current rule: 02b-case-staffing-and-rules.md, sandbox test coverage row.

## Old section 3 "Client (CentralReach) to Case (HubSpot)" field map

### Old guide L540 · Client ID

Old wording:

> client_id_number "Central Reach ID number" (429 cases filled today). Your sheet calls it "Client ID number".

Replaced by: No dated note replaces it. The count is a figure from the first version of the guide; later counts are in D-2026-11-14-02 and D-2026-11-23-04.

Current rule: 02a-case-fields.md, Client ID row.

### Old guide L547 · Care coordinator

Old wording:

> hubspot_owner_id, resolve with the owners API.

Replaced by: D-2026-11-23-14, then D-2026-11-25-010. The old Type cell of this row read "owner".

Current rule: 02a-case-fields.md, Care Coordinator row.

### Old guide L552 · Work Schedule #1

Old wording:

> If the BT works at Location #2: work_schedule_1_details__for_location_2_other.

Replaced by: D-2026-11-23-18 (no code for the Location #2 schedules for now).

Current rule: 02c-case-fields-not-mapped.md, Location #2 schedules row.

### Old guide L553 · Work Schedule #2

Old wording:

> Location #2 version: work_schedule_2_details__for_location_2_other.

Replaced by: D-2026-11-23-18.

Current rule: 02c-case-fields-not-mapped.md, Location #2 schedules row.

### Old guide L554 · Client Availability

Old wording:

> finalized_client_service_hours_post_assessment (text) + client_service_hours_total (weekly hours, number).

Replaced by: D-2026-11-23-20. The old Type cell of this row read "string + number".

Current rule: 02a-case-fields.md, Client Availability row.

### Old guide L555 · Total Assigned Hours (97153)

Old wording:

> Use total_hours_bt1bt2_work_schedule (calculated, filled on 2,617 cases). Two older totals exist (total_hours_bt_12_work_schedule 59 cases, total_hours_btrbt_12 20 cases); ignore them. Per-BT hours: hours_bt_work_schedule_1 and hours_bt_work_schedule_2.

Replaced by: D-2026-11-21-04, then D-2026-11-23-21 and D-2026-11-23-22.

Current rule: 02b-case-staffing-and-rules.md, Total Assigned Hours row; 02c-case-fields-not-mapped.md.

### Old guide L558 · Service Location Address

Old wording:

> Home: full_home_address. Other: service__street_address, service__apt, service__city, service__postal_code (combined in service_address__other).

Replaced by: D-2026-11-23-24.

Current rule: 02a-case-fields.md, Service Location Address row.

## Old section 4 "Staffing: read associations, not fields" role table

### Old guide L593 · Supervising BCBA (82)

Old wording:

> The ongoing BCBA. For the CR Supervising BCBA field itself, Sara wants the typed Ongoing Central Reach Provider Supplier (section 3); use this association to spot grad permit cases. A BCBA marked Outgoing with no removal date is still active (Sara's rule).

Replaced by: D-2026-11-24-26.

Current rule: 02b-case-staffing-and-rules.md, Supervising BCBA row.

### Old guide L596 · SUB BCBA (234)

Old wording:

> Does CR need the substitute?

Replaced by: D-2026-11-24-45 (CentralReach gets the substitute).

Current rule: 02b-case-staffing-and-rules.md, Supervising BCBA row.

### Old guide L597 · Outgoing Supervising BCBA (135)

Old wording:

> Leaving; not the active BCBA.

Replaced by: D-2026-11-24-26 (an Outgoing Supervising BCBA is the fourth choice for the Supervising BCBA field).

Current rule: 02b-case-staffing-and-rules.md, Supervising BCBA row.

### Old guide L602 · Outgoing BT 1 / Outgoing BT 2 (131 / 166)

Old wording:

> Leaving. Still active until a removal date passes.

Replaced by: D-2026-11-24-26 (no date logic; sent while the label is on the Case).

Current rule: 02b-case-staffing-and-rules.md, BT #1 and BT #2 rows.

## Old "Agent context" lines above the Case tables

### Old guide L325 · Agent context line

Old wording:

> [Same wording, kept once: see 11c-archive-superseded-row-wording-bcba.md, old guide L325.]

Replaced by: The rewrite carries no agent-only notes. Reading order and sources are in 00-start-here.md; sandbox IDs are in 08a-reference-ids.md.

Current rule: 00-start-here.md.

### Old guide L347 · Agent context line

Old wording:

> Agent context [GER-CASE] · Read [G01]–[G04], [G07], [G10], [G11], [GAPP] and the 11/14 decisions [C14B] for source details. For sandbox object and staffing association IDs, use [SCURRENT].

Replaced by: The rewrite carries no agent-only notes. Reading order and sources are in 00-start-here.md; sandbox IDs are in 08a-reference-ids.md.

Current rule: 00-start-here.md.

### Old guide L456 · Agent context line

Old wording:

> [Same wording, kept once: see 11c-archive-superseded-row-wording-bcba.md, old guide L456.]

Replaced by: The rewrite carries no agent-only notes. Reading order and sources are in 00-start-here.md; sandbox IDs are in 08a-reference-ids.md.

Current rule: 00-start-here.md.

### Old guide L534 · Agent context line

Old wording:

> Agent context [G03] · Use for the Client/Case field map, Guardian sync properties, and Client ID writeback. Check direction on the relevant row.

Replaced by: The rewrite carries no agent-only notes. Reading order and sources are in 00-start-here.md; sandbox IDs are in 08a-reference-ids.md.

Current rule: 00-start-here.md.

### Old guide L582 · Agent context line

Old wording:

> Agent context [G04] · Use for v4 staffing association reads and label type IDs. The staff-name properties are change signals. The association IDs in this section are production values. Use [SCURRENT] for sandbox 52311591.

Replaced by: The rewrite carries no agent-only notes. Reading order and sources are in 00-start-here.md; sandbox IDs are in 08a-reference-ids.md.

Current rule: 00-start-here.md.

## Rewritten-guide wording replaced by Zeke's answers (2026-11-26) and rulings (2026-12-02)

Wording of the rewritten guide as it stood on 2026-11-26 that Zeke's answers saved on the questions page on 2026-11-26, or his rulings of 2026-12-02, replaced. Each block keeps the old row or line word for word. The decision that replaced it is quoted in 07-decision-log.md; the current rule is in the row named under "Current rule".

### CASE-F-028 (02a-case-fields.md) · Replaced by D-2026-11-26-15

Old wording (the whole row as it stood on 2026-11-26):

> | CASE-F-028 | When several maladaptive behaviors are checked, which separator CentralReach should show is not decided. As built, the value is sent exactly as HubSpot stores it: a semicolon and no space (for example "Aggression;Elopement"). The other option is a comma and a space. | Open (United Care) | `D-2026-11-25-096` · 2026-11-25 · Requirements review (live read) · CentralReach does not force a separator and has not yet been seen holding more than one value. | Case · `maladaptive_behaviors__parentguardian` · several stored values joined by `;`; production and sandbox | `Maladaptive Behaviors` · 126207 · yes | As built: the stored string is sent unchanged. | As built: the stored string is sent unchanged. | yes (code change needed only if United Care wants a comma and a space) | Q-031 |

Current rule: 02a-case-fields.md, CASE-F-028.

### CASE-F-036 (02a-case-fields.md) · Replaced by D-2026-11-26-10

Old wording (the whole row as it stood on 2026-11-26):

> | CASE-F-036 | When the insurance type is Unsure or blank, no physician pair is sent, so the field goes blank (which clears only a value the integration wrote earlier). This is proposed, not yet confirmed. | Proposed | `D-2026-11-24-36` · 2026-11-24 · Optidge integration team (proposal for Zeke to confirm) · Proposed, for Zeke to confirm: a physician pair for an Unsure or blank insurance type is not mapped, because the guide does not mark it required. | Case · `n1_what_type_of_insurance` · `Unsure`, or blank; production and sandbox | `Referring Physician, Credentials & NPI` · 131151 · yes | As built: a blank is sent. | As built: a blank is sent; it clears a value the integration wrote earlier and otherwise leaves CentralReach as it is. | yes (as proposed) | Q-051 |

Current rule: 02a-case-fields.md, CASE-F-036.

### CASE-F-039 (02a-case-fields.md) · Replaced by D-2026-11-26-12

Old wording (the whole row as it stood on 2026-11-26):

> | CASE-F-039 | For the diagnosis option shown as "Yes-F84.0" (stored as `Yes`), which text CentralReach should show is not decided. As built, "Yes-F84.0" is sent, followed by a comma, a space and the Diagnosis Other text when that is filled. The other option is the stored value "Yes". | Open (United Care) | `D-2026-11-25-088` · 2026-11-25 · Requirements review (live read) · Neither the guide nor United Care's workbook says which text to show; the built form is an assumption. | Case · `phi_diagnosis` · `Yes` (shown as "Yes-F84.0"); not readable in production (sensitive) | `Diagnosis` · 144793 · yes | As built: "Yes-F84.0", then ", " and the Diagnosis Other text when filled. | As built: the same. | yes (code change needed only if United Care wants "Yes" shown) | Q-030 |

Current rule: 02a-case-fields.md, CASE-F-039.

### CASE-F-054 (02b-case-staffing-and-rules.md) · Replaced by D-2026-11-26-14

Old wording (the whole row as it stood on 2026-11-26):

> | CASE-F-054 | When both hours are blank, what to send as the total is not decided. The written rule "a blank counts as 0", read literally, gives 0. As built a blank is sent, which clears a value the integration wrote earlier and otherwise leaves CentralReach as it is. | Open (Zeke) | `D-2026-11-25-094` · 2026-11-25 · Requirements review (live read) · The build counts one blank hours value as 0 but sends a blank when both are blank; the question is still with Zeke. | Case · `hours_bt_work_schedule_1` and `bt_rbt_2_work_schedule` · both blank; production and sandbox | `Total Assigned Hours (97153)` · 134331 · yes | As built: a blank is sent. | As built: a blank is sent. | yes (code change needed only if 0 is wanted when both hours are blank) | Q-007 |

Current rule: 02b-case-staffing-and-rules.md, CASE-F-054.

### CASE-R-014 (02b-case-staffing-and-rules.md) · Replaced by D-2026-11-26-13

Old wording (the whole row as it stood on 2026-11-26):

> | CASE-R-014 | Whether the hourly poller may still create a client for an unlinked Case whose webhook was missed is not decided. As built, the poller has a create branch for an unlinked Case whose Entered box contains Yes, behind the creates gate. The other option is to remove that branch so that creates come only from the webhook and the poller only checks linked records. | Open (Zeke) | `D-2026-11-25-071` · 2026-11-25 · Zeke · Production end state: webhooks create and the hourly poller is a backup check; whether the poller's create path stays in the code is still open. | Case · `enter_in_central_reach` · contains `Yes` · `client_id_number` · blank · `centralreach_creates_only` · `true`; the gate checkbox is sandbox only, to be deployed to production | Client create, `POST /contacts/client` | As built: the poller creates the client when the webhook did not. | Does not apply. | yes (code change needed only if Case creates must come from the webhook only: remove or switch off the Case create branch of the poller) | Q-006 |

Current rule: 02b-case-staffing-and-rules.md, CASE-R-014.

### CASE-R-031 (02b-case-staffing-and-rules.md) · Replaced by D-2026-11-26-07

Old wording (the whole row as it stood on 2026-11-26):

> | CASE-R-031 (was U-49) | When the coordinator status is anything other than ready or no owner, or is blank, leave the CentralReach Care Coordinator value unchanged and log a warning. This is proposed and built, not yet confirmed. | Proposed | `D-2026-11-24-22` · 2026-11-24 · Optidge integration team (proposal for Zeke to confirm) · Proposed: any status other than ready or no_owner leaves the CentralReach value unchanged and logs a warning (the no-owner half was decided on 2026-11-25, `D-2026-11-25-011`; build read: `D-2026-11-25-082`). | Case · `coordinator_export_status` · `refreshing`, `missing_match`, `duplicate_match`, `inactive`, `incomplete`, `error`, or blank; sandbox only, to be deployed to production | `Care Coordinator` · 138851 · yes | As built: the field is left out and the warning `care_coordinator_not_ready` is logged. | As built: the field is left out (not sent, not cleared) and the warning is logged. | yes (as proposed) | Q-046 |

Current rule: 02b-case-staffing-and-rules.md, CASE-R-031.

### CASE-R-034 (02b-case-staffing-and-rules.md) · Replaced by D-2026-11-26-11

Old wording (the whole row as it stood on 2026-11-26):

> | CASE-R-034 | Before the first production sync, every coordinator has an active Team Member record and every in-scope Case is enrolled once in the coordinator workflow, so the coordinator status is ready. This is proposed as a go-live step, not yet confirmed. | Proposed | `D-2026-11-24-24` · 2026-11-24 · Optidge integration team (proposal for Zeke to confirm) · Proposed: before the first production sync every coordinator has an active Team Member record and every in-scope Case is enrolled once (facts read: `D-2026-11-25-087`). | Case · `hubspot_owner_id` (label "Case owner"); production and sandbox · Case · `coordinator_export_status` · `ready`; sandbox only, to be deployed to production · Contact · `contact_category` · `Team Member`; production and sandbox · Team Member object `2-72890324` in the sandbox (production ID not read) | `Care Coordinator` · 138851 · yes | Does not apply. | Does not apply. | no (HubSpot data and workflow setup; neither answer changes the code) | Q-047 |

Current rule: 02b-case-staffing-and-rules.md, CASE-R-034.

### CASE-F-063 (02c-case-fields-not-mapped.md) · Replaced by D-2026-12-02-01

Old wording (the whole row as it stood on 2026-11-26):

> | CASE-F-063 (was CASE-113) | Do not send each BT's hours as a separate CentralReach field. They are sent only as their sum in Total Assigned Hours. This is proposed, not yet confirmed: Zeke's rule of 2026-11-23 says a field marked required in the guide must be created and mapped, and the guide does not mark these required. | Proposed | `D-2026-11-24-28` · 2026-11-24 · Optidge integration team (proposal for Zeke to confirm) · Proposed: the per-BT hours are not sent as separate fields, because the guide does not mark them required and CentralReach has no target field for them. | Case · `hours_bt_work_schedule_1`, `bt_rbt_2_work_schedule` · number; production and sandbox | A separate per-BT hours field · no ID · does not exist | As built: not sent as separate fields. | As built: not sent as separate fields. | yes (as proposed) | Q-048 |

Current rule: 02c-case-fields-not-mapped.md, CASE-F-063.

### CASE-F-068 (02c-case-fields-not-mapped.md) · Replaced by D-2026-11-26-08

Old wording (the whole row as it stood on 2026-11-26):

> | CASE-F-068 (was CASE-147) | Do not send a third insurance ID. The property exists in the sandbox and its mapping was recorded as pending; CentralReach has only the primary and the secondary insurance ID fields. This is proposed, not yet confirmed. | Proposed | `D-2026-11-24-36` · 2026-11-24 · Optidge integration team (proposal for Zeke to confirm) · Proposed: `insurance_id_3` and `insurance_id_4` are not mapped, because the guide does not mark them required and CentralReach has no target field for them (facts read: `D-2026-11-25-084`). | Case · `insurance_id_3` (label "Insurance ID 3") · text; not readable in production (sensitive); exists in the sandbox | A third insurance ID field · no ID · does not exist | As built: not sent. | As built: not sent. | yes (as proposed) | Q-049 |

Current rule: 02c-case-fields-not-mapped.md, CASE-F-068.

### CASE-F-069 (02c-case-fields-not-mapped.md) · Replaced by D-2026-11-26-09

Old wording (the whole row as it stood on 2026-11-26):

> | CASE-F-069 (was CASE-148) | Do not send a fourth insurance ID, and leave the property out of sandbox requests: it is not among the sandbox Case properties. This is proposed, not yet confirmed. | Proposed | `D-2026-11-24-36` · 2026-11-24 · Optidge integration team (proposal for Zeke to confirm) · Proposed: `insurance_id_3` and `insurance_id_4` are not mapped, because the guide does not mark them required and CentralReach has no target field for them (facts read: `D-2026-11-25-085`). | Case · `insurance_id_4` · not readable in production (sensitive); not in the sandbox (1,296 Case properties read) | A fourth insurance ID field · no ID · does not exist | As built: not sent. | As built: not sent. | yes (as proposed) | Q-050 |

Current rule: 02c-case-fields-not-mapped.md, CASE-F-069.

### 10-architecture-operations.md, "Design rules in force", row "Who creates" · Replaced by D-2026-11-26-13

Old wording (as it stood on 2026-11-26):

> | Who creates | Webhooks do the creates; the poller is a backup check. In the end-to-end test a Case that the poller creates instead of the webhook is a failure. Whether the poller's own create path for an unlinked Case stays in the code, behind `centralreach_creates_only`, is open (piece 06). |

Current rule: 10-architecture-operations.md, same place.

### 09-hubspot-workflows.md, "Deploying the workflows to production", coordinator bullet · Replaced by D-2026-11-26-11

Old wording (as it stood on 2026-11-26):

> so `coordinator_export_status` is `ready`. This is proposed, not yet confirmed (piece 06).

Current rule: 09-hubspot-workflows.md, same place.

### 02c-case-fields-not-mapped.md, introduction · Replaced by D-2026-12-02-01

Old wording (as it stood on 2026-11-26):

> Three rows are still proposals waiting for Zeke's confirmation; they are marked Proposed and describe what is built today.

Current rule: 02c-case-fields-not-mapped.md, same place.

### 02c-case-fields-not-mapped.md, note 1 · Replaced by D-2026-11-26-10

Old wording (as it stood on 2026-11-26):

> 1. Zeke's rule of 2026-11-23 for the proposed rows, in his words: "if these are marked required on the doc then they need to be created and mapped." (`D-2026-11-23-23`). The three Proposed rows and the physician row CASE-F-036 in 02a-case-fields.md wait on his confirmation that they are not required.

Current rule: 02c-case-fields-not-mapped.md, same place.

## Rewritten-guide wording replaced by Zeke's follow-up answers (2026-12-02)

Wording of the rewritten guide as it stood after the first round of answers of 2026-12-02 that Zeke's follow-up answers of the same day, or the format check of 2026-12-02, replaced. Each block keeps the old row or line word for word. The decision that replaced it is quoted in 07-decision-log.md (D-2026-12-02-04 to D-2026-12-02-25, part file 07a); the current rule is in the piece named under each block.

### CASE-F-021 (02a-case-fields.md) · Replaced by D-2026-12-02-04

Old wording (the whole row as it stood before this change):

> | CASE-F-021 (was C22, CASE-114 to CASE-116) | Send the approved authorization hours. The Case's authorization track chooses the source: with prior authorization, the hours the insurer approved; without prior authorization, the hours from the initial assessment. Any other track, or a blank track, sends a blank. | Decided | `D-2026-11-25-144` · 2026-11-25 · Requirements review (live read) · The value sent stays as mapped from Sara's answer of 2026-10-22 (`D-2026-10-22-03`); the workbook's "approved CPT codes, ongoing" property is not the source. | Case · `initial_auth_tracks` · `Prior Authorization Required` uses `n97153_approved_assessment_hours_auth_req` (text, filled automatically from the approved hours and units) · `No Prior Authorization Required` uses `ia_hours_from_the_ia` (number, entered at QA review); production and sandbox | `Approved Auth Hours` · 132431 · yes (the name ends with a space) | Sent when the chosen source is filled. | Sent when the track or the chosen source changes. | yes |Q-057 |

Current rule: 02a-case-fields.md, CASE-F-021.

### CASE-F-073 (02c-case-fields-not-mapped.md) · Replaced by D-2026-12-02-04

Old wording (the whole row as it stood before this change):

> | CASE-F-073 | Do not read the "approved CPT codes, ongoing" hours text that United Care's workbook names for Approved Auth Hours. The value sent comes from the two properties chosen by the authorization track (CASE-F-021). | Not mapped | `D-2026-11-25-144` · 2026-11-25 · Requirements review (live read) · The workbook's property is `hoursunits__approved_cpt_codes__ongoing`; the value sent stays as mapped. | Case · `hoursunits__approved_cpt_codes__ongoing` (label "Hours/Units - Approved CPT Codes - Ongoing") · multi-line text; production and sandbox | `Approved Auth Hours` · 132431 · filled from other properties | Not sent. | Not sent. | yes |Q-057 |

Current rule: 02c-case-fields-not-mapped.md, CASE-F-073.

### 02-case-requirements.md, Case label list, CASE-L-007 · Replaced by D-2026-12-02-16

Old wording (as it stood before this change):

> | CASE-L-007 | Home | `specific_home_location` · `Child's House` or `More Than One Location` | Open (United Care) |

Current rule: 02-case-requirements.md, same place.

### 02-case-requirements.md, Case label list, CASE-L-037 · Replaced by D-2026-12-02-17

Old wording (as it stood before this change):

> | CASE-L-037 | Service Ready | `dealstage` · `1136629068` (Service Ready) | Open (United Care) |

Current rule: 02-case-requirements.md, same place.

### 02-case-requirements.md, Case label list, CASE-L-038 · Replaced by D-2026-12-02-17

Old wording (as it stood before this change):

> | CASE-L-038 | Restaffing- Paused (no BT) | `dealstage` · `1341412154` (Restaffing- Paused-No BT) | Open (United Care) |

Current rule: 02-case-requirements.md, same place.

### 02-case-requirements.md, Case label list, CASE-L-039 · Replaced by D-2026-12-02-17

Old wording (as it stood before this change):

> | CASE-L-039 | Ongoing | `dealstage` · `1310034488` (Ongoing) | Open (United Care) |

Current rule: 02-case-requirements.md, same place.

### 02-case-requirements.md, Case label list, CASE-L-040 · Replaced by D-2026-12-02-17

Old wording (as it stood before this change):

> | CASE-L-040 | First three days | `dealstage` · `1278121498` (First Three Days) | Open (United Care) |

Current rule: 02-case-requirements.md, same place.

### 02-case-requirements.md, Case label list, CASE-L-041 · Replaced by D-2026-12-02-17

Old wording (as it stood before this change):

> | CASE-L-041 | Ongoing- 2nd BT needed | `dealstage` · `1341412767` (Ongoing-2nd BT Needed) | Open (United Care) |

Current rule: 02-case-requirements.md, same place.

### 02-case-requirements.md, Case label list, CASE-L-042 · Replaced by D-2026-12-02-17

Old wording (as it stood before this change):

> | CASE-L-042 | Restaffing-BCBA Needed | `dealstage` · `1350979584` (Restaffing-BCBA Needed) | Open (United Care) |

Current rule: 02-case-requirements.md, same place.

### 02-case-requirements.md, Case label list, CASE-L-043 · Replaced by D-2026-12-02-17

Old wording (as it stood before this change):

> | CASE-L-043 | Reasessment | `dealstage` · `1348616088` (Reassessment) | Open (United Care) |

Current rule: 02-case-requirements.md, same place.

### 02-case-requirements.md, Case label list, CASE-L-044 · Replaced by D-2026-12-02-18

Old wording (as it stood before this change):

> | CASE-L-044 | Discharged | `dealstage` · `1315313037` (Discharged) | Open (United Care) |

Current rule: 02-case-requirements.md, same place.

### 08b-reference-hubspot-properties.md, workbook wording "Hours/Units - Approved CPT Codes - Ongoing" · Replaced by D-2026-12-02-04

Old wording (as it stood before this change):

> | "Hours/Units - Approved CPT Codes - Ongoing" ("line 2 97153 hours") | Case | `hoursunits__approved_cpt_codes__ongoing` | Hours/Units - Approved CPT Codes - Ongoing | Not read. "Line 2" is a line of text inside this multi-line field. Approved Auth Hours (132431) is sent from `n97153_approved_assessment_hours_auth_req` or `ia_hours_from_the_ia`, chosen by `initial_auth_tracks`. | no |

Current rule: 08b-reference-hubspot-properties.md, same place.
