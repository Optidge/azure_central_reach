# Archive of the old guide, part C: superseded wording inside the old BCBA requirement rows

> Index: 00-start-here.md. Current as of 2026-12-02 (latest decision D-2026-12-02-25).

Old rule text that sat inside the BCBA rows of the old guide before their dated notes, and that a newer note replaced. It is kept verbatim so that nothing is lost. The current rule for every block is in 03-bcba-requirements.md or 05-labels.md, and the dated notes that followed this text are quoted in 07-decision-log.md. Text is verbatim from the old guide text pull (2,148 lines); each line keeps its old line number. Export escape characters and table cell marks were removed; nothing else was changed. Nothing on this page is a current requirement.

## How the blocks are laid out

Each block names the old line, the old table and the row it belonged to, the place of the current rule, and why the wording is no longer current. Where a cell held dated notes, only the text before the first dated note is shown; the notes themselves are in 07-decision-log.md. A cell that mixes still-current sentences with superseded ones is shown whole, so the old sentence can be read in its setting.

## CentralReach required create fields (old guide L323-L344): BCBA parts

### Old guide L333: row "Employee · ExternalSystemId"

Belonged to: CentralReach required create fields, row "Employee · ExternalSystemId"  
Current rule: BCBA-R-007 (03-bcba-requirements.md); decisions D-2026-11-17-02 and D-2026-11-23-09  
Why it is archived: The planned hold and the "code today" sentences were replaced by the temporary External System ID. The two last sentences (set on create only; an update sends the ID CentralReach holds) are still current and are restated in BCBA-R-007.

```text
L333 [HubSpot property, value or ID]: [same wording, kept once: see 11c-archive-superseded-row-wording-btrbt-and-rules.md, old guide L333]
L333 [Coverage and status, before the dated notes]: [same wording, kept once: see 11c-archive-superseded-row-wording-btrbt-and-rules.md, old guide L333]
```

### Old guide L334: row "Employee · FirstName"

Belonged to: CentralReach required create fields, row "Employee · FirstName"  
Current rule: BCBA-F-002; decision D-2026-11-24-07  
Why it is archived: The "code today" sentence is history: the mapping from first_name is built.

```text
L334 [Coverage and status, before the dated note]: [same wording, kept once: see 11c-archive-superseded-row-wording-btrbt-and-rules.md, old guide L334]
```

### Old guide L335: row "Employee · LastName"

Belonged to: CentralReach required create fields, row "Employee · LastName"  
Current rule: BCBA-F-003; decision D-2026-11-24-07  
Why it is archived: The "code today" sentence is history: the mapping from last_name is built.

```text
L335 [Coverage and status, before the dated note]: [same wording, kept once: see 11c-archive-superseded-row-wording-btrbt-and-rules.md, old guide L335]
```

### Old guide L336: row "Employee · PrimaryEmail"

Belonged to: CentralReach required create fields, row "Employee · PrimaryEmail"  
Current rule: BCBA-F-005 and BCBA-F-024; decisions D-2026-11-21-01 and D-2026-11-24-07  
Why it is archived: The BCBA source, the "code today" sentences, the status blocked and the update sentence were replaced on 11/21. The BT/RBT half of this cell belongs to 04-btrbt-requirements.md.

```text
L336 [HubSpot property, value or ID]: [same wording, kept once: see 11c-archive-superseded-row-wording-btrbt-and-rules.md, old guide L336]
L336 [Coverage and status, before the dated notes]: [same wording, kept once: see 11c-archive-superseded-row-wording-btrbt-and-rules.md, old guide L336]
```

### Old guide L337: row "Employee · DateOfBirth"

Belonged to: CentralReach required create fields, row "Employee · DateOfBirth"  
Current rule: BCBA-F-006; decisions D-2026-11-21-02, D-2026-11-24-15, D-2026-11-24-18 and D-2026-11-25-100  
Why it is archived: The sentence that the production BCBA object has no date_of_birth property and gets "the same property sync" was replaced on 11/21. The placeholder rule is still current and is restated in BCBA-F-006.

```text
L337 [Coverage and status, before the dated notes]: [same wording, kept once: see 11c-archive-superseded-row-wording-btrbt-and-rules.md, old guide L337]
```

## BCBA / CentralReach Employee requirements (old guide L397-L427)

### Old guide L406: row "Employee ID and link · CR → HS"

Belonged to: BCBA / CentralReach Employee requirements, row "Employee ID and link · CR → HS"  
Current rule: BCBA-R-014 and BCBA-F-028; decisions D-2026-11-16-02 and D-2026-11-24-20  
Why it is archived: The 11/14 sweep remark is a point-in-time status. The rest is restated in BCBA-R-014.

```text
L406 [Mapping rule and status, before the dated notes]: Write the CR Employee ID into employee_id. The link property is on the integration's write list. employee_id and external_system_id exist in production. Both were empty at the 11/14 sweep.
```

### Old guide L411: row "Primary Email"

Belonged to: BCBA / CentralReach Employee requirements, row "Primary Email"  
Current rule: BCBA-F-005 and BCBA-F-024; decision D-2026-11-21-01  
Why it is archived: The source ucaba_email_address was replaced by the BCBA email property.

```text
L411 [HubSpot property, value or ID]: ucaba_email_address
L411 [Mapping rule and status, before the dated note]: Use the BCBA work email.
```

### Old guide L412: row "Personal Email"

Belonged to: BCBA / CentralReach Employee requirements, row "Personal Email"  
Current rule: BCBA-F-007 and BCBA-F-034; decision D-2026-11-23-01  
Why it is archived: The Contact read and the planned sync property were replaced by the BCBA record's own personal_email.

```text
L412 [HubSpot property, value or ID]: Contact email BCBA → Contact type 17
L412 [Mapping rule and status, before the dated notes]: Read from the linked Contact. The planned BCBA personal-email sync property is still pending creation confirmation.
```

### Old guide L415: row "Salaried and Care Coordinator"

Belonged to: BCBA / CentralReach Employee requirements, row "Salaried and Care Coordinator"  
Current rule: BCBA-F-019 and BCBA-F-033 (Care Coordinator); 05-labels.md (Salaried); decisions D-2026-11-23-31 and D-2026-11-25-015  
Why it is archived: The owner lookup was replaced by the coordinator properties. Salaried became a label rule.

```text
L415 [HubSpot property, value or ID]: work_status = Salaried hubspot_owner_id
L415 [Mapping rule and status, before the dated notes]: Map Salaried from work_status. Resolve the owner through GET /crm/v3/owners/{id}. Production crm.objects.owners.read addition pending in the guide.
```

### Old guide L418: row "Grad Permit associations"

Belonged to: BCBA / CentralReach Employee requirements, row "Grad Permit associations"  
Current rule: BCBA-R-019; 02-case-requirements.md; decisions D-2026-11-23-16 and D-2026-11-23-17  
Why it is archived: The "outstanding decision on the Case marker" was decided on 11/23.

```text
L418 [Mapping rule and status]: Use the production BCBA-to-BCBA association IDs. See the Case table for the outstanding decision on the Case marker.
```

### Old guide L419: row "Labels · Credentialed insurers"

Belonged to: BCBA / CentralReach Employee requirements, row "Labels · Credentialed insurers"  
Current rule: 05-labels.md; decisions D-2026-11-25-017, D-2026-11-25-061 and D-2026-11-25-062  
Why it is archived: Label row. The option lists are restated in 05-labels.md; the "workflow-maintained" wording is corrected by the finding that the workflow only adds options (D-2026-11-25-156).

```text
L419 [Mapping rule and status, before the dated notes]: Read workflow-maintained state label fields. NY options documented: MCD FFS-NY, Aetna-NY, Cigna-NY, Carelon-NY. Guide lists Aetna-CO, Cigna-CO, Carelon-CO and the NJ values MCD-NJ and Horizon-NJ.
```

### Old guide L420: row "Label targets · Credentialing"

Belonged to: BCBA / CentralReach Employee requirements, row "Label targets · Credentialing"  
Current rule: 05-labels.md; decision D-2026-11-25-017  
Why it is archived: Label row. The open mapping questions in this cell were answered on 11/25.

```text
L420 [HubSpot property, value or ID]: [same wording, kept once: see 11c-archive-superseded-row-wording-labels.md, old guide L420]
L420 [Mapping rule and status, before the dated notes]: [same wording, kept once: see 11c-archive-superseded-row-wording-labels.md, old guide L420]
```

### Old guide L423: row "Production workflows · To create"

Belonged to: BCBA / CentralReach Employee requirements, row "Production workflows · To create"  
Current rule: BCBA-R-018 and BCBA-R-017; 09-hubspot-workflows.md; decisions D-2026-11-23-28, D-2026-11-24-39 and D-2026-11-25-006  
Why it is archived: Production workflows are now deployed from the sandbox, the trigger lists are kept in HubSpot, ucaba_email_address is no longer read and the Contact email is not read for a BCBA.

```text
L423 [HubSpot property, value or ID]: BCBA initial and ongoing workflows
L423 [Mapping rule and status, before the dated notes]: Create the production BCBA entry and linked-record refresh workflows using [W6](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.0#heading=h.pkgryqgs6ydx) and [W3](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.0#heading=h.snaeiks1b6k2) as structure. Cover all mapped fields, labels and relevant associations under Requirements 1–2. The [W3](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.0#heading=h.snaeiks1b6k2) sandbox snapshot does not establish complete mapped-field coverage. Examples absent from its saved trigger list include first_name, last_name, workday_id, ucaba_email_address, co_insurance_labels, assign_states and lba_licensure__ny. Verify associated Contact email and mirror-field changes propagate. The saved entry workflow watches known/unknown changes and does not enforce Yes itself. Ensure the create path enforces the Yes requirement. W3 and W6 were captured in 50850427. Use [[SCURRENT]](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.0#heading=h.i6i3hcu2x8z2) for the BCBA object type and association IDs in sandbox 52311591.
```

### Old guide L424: row "Sandbox requirements"

Belonged to: BCBA / CentralReach Employee requirements, row "Sandbox requirements"  
Current rule: BCBA-R-001, BCBA-R-006, BCBA-R-019 and BCBA-R-020; decision D-2026-11-23-01  
Why it is archived: The test of "personal-email changes from the linked Contact" was replaced: the personal email is the BCBA's own property. The object and association IDs are still current and are restated.

```text
L424 [Mapping rule and status, before the dated note]: Use /crm/v3/objects/2-72890322 and the verified sandbox pipeline and stage IDs. Use BCBA → BCBA 227 for Grad Permit Supervisor and 226 for Grad Permit Supervisee, and BCBA → Contact 191 for the unlabeled link. Use [[SCURRENT]](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.0#heading=h.i6i3hcu2x8z2) for Case → BCBA staffing roles. Test the entry gate, linked employee updates, Grad Permit and other mapped labels, and propagation of personal-email changes from the linked Contact.
```

## Contact requirements for linked records (old guide L454-L476): BCBA parts

### Old guide L461: row "Production object"

Belonged to: Contact requirements for linked records, row "Production object"  
Current rule: BCBA-R-017  
Why it is archived: For a BCBA the Contact is now only the source of the synced address and phone; no Contact change is routed to a BCBA.

```text
L461 [HubSpot property, value or ID]: 0-1 · Contact contact_category
L461 [Mapping rule and status]: /crm/v3/objects/contacts. A linked data source for Case and BCBA updates.
```

### Old guide L464: row "BCBA personal email"

Belonged to: Contact requirements for linked records, row "BCBA personal email"  
Current rule: BCBA-F-007 and BCBA-F-034; decision D-2026-11-23-01  
Why it is archived: The Contact read was replaced by the BCBA record's own personal_email.

```text
L464 [HubSpot property, value or ID]: email BCBA → Contact type 17
L464 [Mapping rule and status, before the dated notes]: Read the associated Contact's email for BCBA Employee personal email. The BCBA personal-email sync property is planned, creation unconfirmed.
```

### Old guide L465: row "Scope and exclusions"

Belonged to: Contact requirements for linked records, row "Scope and exclusions"  
Current rule: BCBA-R-016, BCBA-R-017 and BCBA-F-038; decision D-2026-11-21-05  
Why it is archived: Routing to a "linked Case or BCBA" was narrowed: Contact changes reach Cases only. The test_record rule and the two exclusions are still current and are restated.

```text
L465 [HubSpot property, value or ID]: test_record linked Case or BCBA
L465 [Mapping rule and status]: Skip test_record = true in normal live processing. Deliberate end-to-end test runs may include flagged records. Route changes only to eligible linked entities. Standalone CentralReach Contact creation and dashboard label mappings are outside the Contact requirements.
```

### Old guide L466: row "Production workflow · To create"

Belonged to: Contact requirements for linked records, row "Production workflow · To create"  
Current rule: BCBA-R-017; decision D-2026-11-25-020  
Why it is archived: The fourth (Contact) workflow is not built. The Guardian half of this cell belongs to 02-case-requirements.md.

```text
L466 [HubSpot property, value or ID]: [same wording, kept once: see 11c-archive-superseded-row-wording-btrbt-and-rules.md, old guide L466]
L466 [Mapping rule and status, before the dated notes]: [same wording, kept once: see 11c-archive-superseded-row-wording-btrbt-and-rules.md, old guide L466]
```

### Old guide L467: row "Sandbox requirements"

Belonged to: Contact requirements for linked records, row "Sandbox requirements"  
Current rule: BCBA-R-006 and BCBA-R-017; decision D-2026-11-24-44  
Why it is archived: No Contact email change is read for a BCBA. The Guardian half of this cell belongs to 02-case-requirements.md.

```text
L467 [HubSpot property, value or ID]: 52311591 · Contact 0-1 contact_category
L467 [Mapping rule and status, before the dated note]: Use the Contacts API and the documented Parent/Guardian routing to the linked sandbox Case. Use BCBA → Contact 191 in [[SCURRENT]](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.0#heading=h.i6i3hcu2x8z2) to read the staff Contact. Test that mapped Guardian name, email and phone changes reach the linked Case, and that Contact email changes reach the linked BCBA Employee. Apply the same linked-record eligibility and exclusions as above.
```

## Section 5 "BCBA" field map (old guide L623-L651)

### Old guide L630: row "Trigger"

Belonged to: Section 5 "BCBA" field map, row "Trigger"  
Current rule: BCBA-R-002; decision D-2026-11-24-05  
Why it is archived: The request to confirm the start signal is answered; the count is a point-in-time figure.

```text
L630 [HubSpot internal name and notes]: entered_in_centralreach "Enter BCBA in CentralReach" (only option Yes; 99 BCBAs). Confirm this is the BCBA start signal.
```

### Old guide L633: row "Legal Name"

Belonged to: Section 5 "BCBA" field map, row "Legal Name"  
Current rule: BCBA-F-002, BCBA-F-003 and BCBA-F-027; decision D-2026-10-30-02  
Why it is archived: Kept for the note on corrected names; the mapping is restated.

```text
L633 [HubSpot internal name and notes]: first_name + last_name (also full_name). Danny 10/30: full_name now refreshes automatically whenever first or last name changes; five mismatched BCBA names were corrected. If full_name is sent to CR, expect updates.
```

### Old guide L634: row "Gender"

Belonged to: Section 5 "BCBA" field map, row "Gender"  
Current rule: BCBA-F-004 and BCBA-F-025  
Why it is archived: The count is a point-in-time figure; the rule is restated.

```text
L634 [HubSpot internal name and notes]: gender_new (Male/Female, 251 filled). The old gender is archived-in-place; don't use it.
```

### Old guide L635: row "Primary Email (Work Email)"

Belonged to: Section 5 "BCBA" field map, row "Primary Email (Work Email)"  
Current rule: BCBA-F-005 and BCBA-F-024; decisions D-2026-10-22-05 (superseded) and D-2026-11-21-01  
Why it is archived: Sara's Oct 22 confirmation of ucaba_email_address was replaced on 11/21.

```text
L635 [HubSpot internal name and notes, before the dated notes]: Sara confirmed (Oct 22): ucaba_email_address "UCABA Email Address" (104 filled). No new field.
```

### Old guide L637: row "Credentialed with NY Medicaid / Aetna / CO Medicaid / Cigna"

Belonged to: Section 5 "BCBA" field map, row "Credentialed with NY Medicaid / Aetna / CO Medicaid / Cigna"  
Current rule: BCBA-F-029 and BCBA-F-030; 05-labels.md; decisions D-2026-11-25-017 and D-2026-11-25-156  
Why it is archived: The label each option sends was decided on 11/25, and the workflow was found to add options only, not to keep them "in step".

```text
L637 [HubSpot internal name and notes, before the dated note]: Use the per-state label fields: ny_insurance_labels (MCD FFS-NY, Aetna-NY, Cigna-NY, Carelon-NY), nj_insurance_labels, co_insurance_labels. A live workflow keeps them in step with the payor statuses. Don't use credentialed_insurances__ny (1 BCBA filled). This also answers the three TBD rows and the "not built for NY" note: NY is built.
```

### Old guide L639: row "Personal Email"

Belonged to: Section 5 "BCBA" field map, row "Personal Email"  
Current rule: BCBA-F-007 and BCBA-F-034; decision D-2026-11-23-01  
Why it is archived: The Contact read through association 17 was replaced.

```text
L639 [Object]: Contact
L639 [HubSpot internal name and notes, before the dated note]: email on the BCBA's Contact (BCBA to Contact association 17).
```

### Old guide L641: row "Care Coordinator"

Belonged to: Section 5 "BCBA" field map, row "Care Coordinator"  
Current rule: BCBA-F-019 and BCBA-F-033; decisions D-2026-11-14-03 (superseded) and D-2026-11-25-015  
Why it is archived: The owner lookup was replaced by the coordinator properties.

```text
L641 [HubSpot internal name and notes, before the dated notes]: hubspot_owner_id, resolve with the owners API.
L641 [Type]: owner
```

## Section 8 "BCBA dashboard labels" (old guide L760-L777)

### Old guide L772: row "Aetna / Cigna / Carelon / NY Medicaid / CO Medicaid"

Belonged to: Section 8 "BCBA dashboard labels", row "Aetna / Cigna / Carelon / NY Medicaid / CO Medicaid"  
Current rule: 05-labels.md and BCBA-F-031; decisions D-2026-11-25-017 and D-2026-11-25-156  
Why it is archived: nj_insurance_labels is now a source too, and the workflow was found to add options only, so the fields are not "kept in sync". The stored-value sentence is still current and is restated in BCBA-F-031.

```text
L772 [HubSpot source]: ny_insurance_labels and co_insurance_labels
L772 [Notes]: Easier than reading five status fields: these are kept in sync by a live workflow. If you read the statuses instead, NY Medicaid's "Credentialed" is stored as Credentialing.
```

### Old guide L773: row "(no CR label)"

Belonged to: Section 8 "BCBA dashboard labels", row "(no CR label)"  
Current rule: 05-labels.md; decisions D-2026-11-09-06 and D-2026-11-25-017  
Why it is archived: Aetna-CO, Cigna-CO and Carelon-CO now send the stateless labels; only MCD-NJ and Horizon-NJ send no label.

```text
L773 [CR label]: (no CR label)
L773 [HubSpot source]: nj_insurance_labels (MCD-NJ, Horizon-NJ), Aetna-CO, Cigna-CO, Carelon-CO
L773 [Notes, before the dated notes]: Credentialed in HubSpot but no CR label in the sheet. The sheet's Aetna and Cigna labels also don't say which state.
```

## Old headings and "Agent context" lines of the BCBA sections

Old location: old guide lines L323, L325, L397, L399, L454, L456, L623, L625, L760, L762 (main tab)  
Current place: 03-bcba-requirements.md (headings); 00-start-here.md (how to find a section). The context lines were notes for automated readers and are not carried into the rewritten guide.

```text
L323: ### CentralReach required create fields
L325: Agent context [GER-REQ] · Use for the fields CentralReach requires to create a client or an employee, where each comes from in HubSpot, and what happens when one is blank.
L397: ### BCBA / CentralReach Employee requirements
L399: Agent context [GER-BCBA] · Read [G01], [G04], [G05], [G08], [G10], [G11] and [GAPP] for source details. For sandbox object and association IDs, use [[SCURRENT]](https://docs.google.com/document/d/1TnUrUUUWuTQv9hLOaZdmM9YD9va2eKXIoAtw_puiYyk/edit?tab=t.0#heading=h.i6i3hcu2x8z2).
L454: ### Contact requirements for linked records
L456: Agent context [GER-CONTACT] · Read [G03], [G05], [G10D], [G11] and the November 9 Guardian field update for source details.
L623: # 5. BCBA
L625: Agent context [G05] · Use for the BCBA mapping, Workday-based CR External System ID, and Employee ID writeback.
L760: # 8. BCBA dashboard labels
L762: Agent context [G08] · Use for BCBA state, credentialing, insurance, and billing labels.
```

## Rewritten-guide wording replaced by Zeke's answers (2026-11-26) and rulings (2026-12-02)

Wording of the rewritten guide as it stood on 2026-11-26 that Zeke's answers saved on the questions page on 2026-11-26, or his rulings of 2026-12-02, replaced. Each block keeps the old row or line word for word. The decision that replaced it is quoted in 07-decision-log.md; the current rule is in the row named under "Current rule".

### BCBA-R-013 (03-bcba-requirements.md) · Replaced by D-2026-11-26-26

Old wording (the whole row as it stood on 2026-11-26):

> | BCBA-R-013 (was the G17 status notes and the error notes on the required-field rows) | **When a BCBA is `error`.** `error` means a person needs to act. A BCBA run ends as error when: the `email` is blank or malformed on a create, or malformed on an update (the reason names the property, never the value); a filled `employee_phone`, `state_home` or `gender_new` cannot be converted (ALL-R-037, BCBA-F-023); a filled `workday_id` is not 7 digits; the checklist is ticked while CentralReach still holds the temporary ID, or while `workday_id` is blank (the update is still sent); CentralReach holds a different External System ID (no update is sent); or the lookup finds a CentralReach employee that another HubSpot record holds (no write). Two more cases send nothing: a record with a blank first or last name is not sent, and when `date_of_birth` is blank on an update and CentralReach's answer has no date of birth field, the read counts as failed. The value `blocked` is retired. | Decided | D-2026-11-24-07 · 2026-11-24 · Optidge integration team (finding) · the 11/17 status values, the name mapping and the email check are built. | BCBA · `last_sync_status` · `error`; `last_sync_error` · the reason; production and sandbox | none | See each case. | See each case. | yes | Q-005 (unreadable date of birth only: ALL-R-038) |

Current rule: 03-bcba-requirements.md, BCBA-R-013.

### BCBA-F-005 (03-bcba-requirements.md) · Replaced by D-2026-12-02-03

Old wording (the whole row as it stood on 2026-11-26):

> | BCBA-F-005 (was B4, BCBA-100 to BCBA-104; "Employee · PrimaryEmail"; "Primary Email"; section 5 "Primary Email (Work Email)") | **Primary (work) email.** The CentralReach primary email is the BCBA record's own `email`. A malformed email ends the run as `error`; the reason names the property, never the value. | Decided | D-2026-11-21-01 · 2026-11-21 · Zeke · the BCBA primary email is the BCBA's `email` property, not `ucaba_email_address`. | BCBA · `email` ("Email", single-line text, editable on the record); production and sandbox | PrimaryEmail (`primaryEmail`, core) · no ID · yes | Required. Checked before the create: a blank or malformed email ends the run as `error` and no create is sent. | Sent when filled. Blank: the email CentralReach holds is sent back. | yes | Q-040 |

Current rule: 03-bcba-requirements.md, BCBA-F-005.

### BCBA-F-008 (03-bcba-requirements.md) · Replaced by D-2026-11-26-20

Old wording (the whole row as it stood on 2026-11-26):

> | BCBA-F-008 (new: no rule in the old guide) | **Blank personal email.** What happens in CentralReach when staff blank `personal_email` in HubSpot is not decided. As built: the CentralReach value is cleared only when the integration wrote it earlier; a value staff typed in CentralReach is left alone. | Open (Zeke) | D-2026-11-25-108 · 2026-11-25 · requirements review (live read) · facts only: the guide has no blank-value rule for Personal Email. | BCBA · `personal_email` · blank; production and sandbox | Personal Email · 138069 · yes | Does not apply. | Not decided. | code change needed only if the answer is to always clear or to never clear | Q-013 |

Current rule: 03-bcba-requirements.md, BCBA-F-008.

### BCBA-F-018 (03-bcba-requirements.md) · Replaced by D-2026-11-26-21

Old wording (the whole row as it stood on 2026-11-26):

> | BCBA-F-018 (new: no rule in the old guide) | **Blank Medicaid ID.** What happens in CentralReach when staff blank a Medicaid ID in HubSpot is not decided. As built: the CentralReach field is cleared only when the integration wrote the value earlier. | Open (Zeke) | D-2026-11-25-109 · 2026-11-25 · requirements review (live read) · facts only: the guide gives no rule for a blank Medicaid ID. | BCBA · `medicaid_id__ny`, `medicaid_id__nj`, `medicaid_id__co` · blank; production and sandbox | Medicaid ID # NY · 126216; Medicaid ID # NJ · 138112; Medicaid ID # CO · 138113 · yes | Does not apply. | Not decided. | code change needed only if the answer is to always clear or to never clear | Q-014 |

Current rule: 03-bcba-requirements.md, BCBA-F-018.

### BCBA-F-021 (03-bcba-requirements.md) · Replaced by D-2026-11-26-07

Old wording (the whole row as it stood on 2026-11-26):

> | BCBA-F-021 (new: carried from the Case proposal) | **Care Coordinator with any other status.** When `coordinator_export_status` is anything other than `ready` or `no_owner` (`refreshing`, `missing_match`, `duplicate_match`, `inactive`, `incomplete`, `error`, or blank), the CentralReach value is left unchanged and a warning is logged. This is how it is built; it is not confirmed yet. | Proposed | D-2026-11-24-22 · 2026-11-24 · Optidge integration team (proposal, not yet confirmed) · any status other than ready or no_owner leaves the Care Coordinator unchanged. | BCBA · `coordinator_export_status` · any other value or blank; sandbox only, to be deployed to production | Care Coordinator · 140495 · yes | Nothing is sent. | Left unchanged; a warning is logged. | yes (nothing changes if confirmed) | Q-046 |

Current rule: 03-bcba-requirements.md, BCBA-F-021.

### BCBA-F-023 (03-bcba-requirements.md) · Replaced by D-2026-11-26-26

Old wording (the whole row as it stood on 2026-11-26):

> | BCBA-F-023 (new row; the rule is the old guide's 11/21 note on the Case Mailing Address row) | **A filled value that cannot be converted.** Rule ALL-R-037 (01-rules-all-entities.md) applies to the BCBA unchanged: a filled `employee_phone`, `state_home` or `gender_new` that cannot be converted to the CentralReach format ends the run as `error` and nothing is sent; the reason names the property, never the value. The Case `stateregion` exception (CASE-R-023) does not apply to the BCBA. Date of birth text that cannot be read is open: ALL-R-038. In practice only `date_of_birth` (free text) and the Contact-synced `employee_phone` can hold such a value. | Decided | D-2026-11-21-03 · 2026-11-21 · Zeke · on the Case, the BCBA and the BT/RBT, a filled phone, email, state or gender that cannot be converted ends the run as error and nothing is sent. | BCBA · `employee_phone`, `state_home`, `gender_new` (and `date_of_birth`: ALL-R-038); production and sandbox | PhoneCell, StateProvince, Gender (core) · no ID · yes (PhoneCell and StateProvince: field name not confirmed by a saved read) | `error`, no create. | `error`, nothing sent. | yes | Q-005 (date of birth only) |

Current rule: 03-bcba-requirements.md, BCBA-F-023.

### BCBA-F-024 (03-bcba-requirements.md) · Replaced by D-2026-12-02-03

Old wording (the whole row as it stood on 2026-11-26):

> | BCBA-F-024 (was the first source of B4; section 5 "Primary Email (Work Email)") | **UCABA Email Address.** No longer read. The primary email is the BCBA `email` (BCBA-F-005). | Not mapped | D-2026-11-21-01 · 2026-11-21 · Zeke · the BCBA primary email is the BCBA's `email` property, not `ucaba_email_address`. | BCBA · `ucaba_email_address` ("UCABA Email Address", single-line text); production and sandbox | none | Not sent. | Not sent. | yes (not read) | Q-040 |

Current rule: 03-bcba-requirements.md, BCBA-F-024.

### BCBA-F-028 (03-bcba-requirements.md) · Replaced by D-2026-12-02-02

Old wording (the whole row as it stood on 2026-11-26):

> | BCBA-F-028 (was section 5 "External System ID") | **HubSpot External System ID property.** `external_system_id` is not a source: the integration does not read it and does not write it. The CentralReach External System ID is filled from `workday_id` (BCBA-R-007). Whether the ID CentralReach holds should also be written back here is open with United Care. | Not mapped | D-2026-11-17-03 · 2026-11-17 · Danny · HubSpot `external_system_id` is not a source; the integration does not read it. | BCBA · `external_system_id` ("External System ID", single-line text); production and sandbox | External System ID (core) · no ID · yes | Not read, not written. | Not read, not written. | yes. Code change needed only if United Care wants the write-back. | Q-019 |

Current rule: 03-bcba-requirements.md, BCBA-F-028.

### 09-hubspot-workflows.md, production BCBA workflow "BCBA - Work Email Becomes Primary" (1925711000) · Replaced by D-2026-12-02-03

Old wording (as it stood on 2026-11-26):

> Copies `ucaba_email_address` to `email`. `ucaba_email_address` is no longer read by the integration. |

Current rule: 09-hubspot-workflows.md, same place.

### 09-hubspot-workflows.md, saved workflow W3 (BCBA) trigger list · Replaced by D-2026-12-02-03

Old wording (as it stood on 2026-11-26):

> `ucaba_email_address` (no longer read; the integration now reads `email`, D-2026-11-24-04)

Current rule: 09-hubspot-workflows.md, same place.

### 08b-reference-hubspot-properties.md, workbook wording "United Care Work Email" / "UCABA Work Email" · Replaced by D-2026-12-02-03

Old wording (as it stood on 2026-11-26):

> | "United Care Work Email" / "UCABA Work Email" | BCBA | no property with this label | none | The integration reads the BCBA's `email` as the primary email. Candidates: `email` (label Email) and `ucaba_email_address` (label UCABA Email Address). | open (United Care) |

Current rule: 08b-reference-hubspot-properties.md, same place.

### 08b-reference-hubspot-properties.md, "BCBA properties the integration reads", row `email` · Replaced by D-2026-12-02-03

Old wording (as it stood on 2026-11-26):

> | `email` | Email | single-line text | typed by staff | production and sandbox | Primary email. Required for a create. |
> | `personal_email` |

Current rule: 08b-reference-hubspot-properties.md, same place.

### 08b-reference-hubspot-properties.md, "BCBA properties named in the guide that the integration does not read", row `ucaba_email_address` · Replaced by D-2026-12-02-03

Old wording (as it stood on 2026-11-26):

> | `ucaba_email_address` | UCABA Email Address | single-line text | production and sandbox | No longer read. The primary email is the BCBA `email`. Which property holds the United Care work email is open with United Care. |

Current rule: 08b-reference-hubspot-properties.md, same place.

### BCBA-R-006 (03-bcba-requirements.md), the whole row as it stood on 2026-11-26 · Replaced by D-2026-12-02-03

Old wording (as it stood before this change):

> | BCBA-R-006 (new 2026-11-25; replaces the Contact-first test order) | **Record-first create with `email`.** The BCBA record is created first, with its `email` on the record. A HubSpot workflow then creates the associated Contact, and the BCBA's address and phone fill in as read-only syncs from that Contact. The integration reads the BCBA record only; it never reads the Contact for a BCBA. Test records are made the same way: a synced field is set on the Contact and passes only when it is read back on the BCBA record. | Decided | D-2026-11-25-036 · 2026-11-25 · Zeke · the BCBA is created first and its email populated; a workflow creates and fills the associated Contact. | BCBA · `email` (editable on the record); production and sandbox. BCBA to Contact association · production `17`, sandbox `191` (unlabeled) | none | `email` is on the record before Entered = `Yes` (a blank email is an error, BCBA-F-005). | Address and phone change on the Contact (BCBA-R-017). | yes | |

Current rule: 03-bcba-requirements.md, same place.

### 09-hubspot-workflows.md, finding 11, column "What it means" · Replaced by D-2026-12-02-03

Old wording (as it stood before this change):

> | It does nothing useful: `ucaba_email_address` is no longer read. |

Current rule: 09-hubspot-workflows.md, same place.

## Rewritten-guide wording replaced by Zeke's follow-up answers (2026-12-02)

Wording of the rewritten guide as it stood after the first round of answers of 2026-12-02 that Zeke's follow-up answers of the same day, or the format check of 2026-12-02, replaced. Each block keeps the old row or line word for word. The decision that replaced it is quoted in 07-decision-log.md (D-2026-12-02-04 to D-2026-12-02-25, part file 07a); the current rule is in the piece named under each block.

### BCBA-R-002 (03-bcba-requirements.md) · Replaced by D-2026-12-02-10

Old wording (the whole row as it stood before this change):

> | BCBA-R-002 (was RF:B-3, RF:B-4; GER-BCBA "Entry and updates"; section 5 "Trigger") | **Create signal.** A BCBA is created in CentralReach when `entered_in_centralreach` is `Yes` and the record has no CentralReach ID in `employee_id`. Staff set the property; no production HubSpot workflow sets it (D-2026-11-25-159). | Decided | D-2026-11-24-05 · 2026-11-24 · Optidge integration team (finding) · the create signal stays Entered in CentralReach = Yes. | BCBA · `entered_in_centralreach` ("Enter BCBA in CentralReach", radio select) · `Yes` (its only option), with `employee_id` blank; production and sandbox | Employee create (`POST /contacts/employee`) · no ID · yes | Required. Blank: no create. | Not needed (BCBA-R-003). | yes | Q-023 |

Current rule: 03-bcba-requirements.md, BCBA-R-002.

### BCBA-R-006 (03-bcba-requirements.md) · Replaced by D-2026-12-02-05

Old wording (the whole row as it stood before this change):

> | BCBA-R-006 (new 2026-11-25; replaces the Contact-first test order) | **Record-first create.** The BCBA record is created first. A HubSpot workflow then creates the associated Contact, and the BCBA's address and phone fill in as read-only syncs from that Contact. The BCBA Primary Email is read from `ucaba_email_address` (BCBA-F-005): a blank or malformed value is the error. Whether BCBA records, test records included, still need `email` filled beside it is open (Q-058). The integration reads the BCBA record only; it never reads the Contact for a BCBA. Test records are made the same way: a synced field is set on the Contact and passes only when it is read back on the BCBA record. | Decided | D-2026-12-02-03 · 2026-12-02 · Zeke · the BCBA Primary Email source is `ucaba_email_address`; a blank or malformed value is the error. Record-first create: D-2026-11-25-036. | BCBA · `ucaba_email_address` (primary email, BCBA-F-005); `email` (editable on the record; whether it must be filled is Q-058); production and sandbox. BCBA to Contact association · production `17`, sandbox `191` (unlabeled) | none | `ucaba_email_address` is on the record before Entered = `Yes` (a blank or malformed value is an error, BCBA-F-005). Until that code change is built the integration checks `email`. | Address and phone change on the Contact (BCBA-R-017). | yes; code change needed: BCBA-F-005 | Q-058 |

Current rule: 03-bcba-requirements.md, BCBA-R-006.

### BCBA-R-007 (03-bcba-requirements.md) · Replaced by D-2026-12-02-09

Old wording (the whole row as it stood before this change):

> | BCBA-R-007 (was B2, BCBA-020 to BCBA-025; GER-BCBA "External System ID · HS → CR"; required field "Employee · ExternalSystemId") | **External System ID on a create.** CentralReach rejects an employee create with an empty External System ID. The integration sends `workday_id` when it is filled, and the HubSpot record ID as a temporary External System ID when it is blank, so the create never waits for the Workday ID. When Workday issues the ID, staff enter it in HubSpot, replace the temporary ID on the CentralReach profile by hand (the API cannot change it) and tick the checklist option (BCBA-R-011). | Decided | D-2026-11-17-02 · 2026-11-17 · Zeke · a record with a blank `workday_id` is created with the HubSpot record ID as a temporary External System ID; staff replace it on the CentralReach profile. | BCBA · `workday_id` ("Workday ID#", single-line text), else `hs_object_id`; production and sandbox | External System ID (`externalSystemId`, core) · no ID · yes | Sent. `workday_id` filled: the create ends `success`. Blank: the temporary ID is sent and the create ends `waiting`. | Never changed. An update always sends the External System ID CentralReach already holds; CentralReach rejects a different one (400, tested 11/16). | yes | Q-022; Q-024 |

Current rule: 03-bcba-requirements.md, BCBA-R-007.

### BCBA-F-002 (03-bcba-requirements.md) · Replaced by D-2026-12-02-22

Old wording (the whole row as it stood before this change):

> | BCBA-F-002 (was B3, BCBA-094; "Employee · FirstName"; "Legal Name") | **First name.** The first name is the BCBA record's own `first_name`. | Decided | D-2026-11-24-07 · 2026-11-24 · Optidge integration team (finding) · the name mapping from `first_name` and `last_name` is built. | BCBA · `first_name` ("First Name", single-line text, editable on the record); production and sandbox | FirstName (`firstName`, core) · no ID · yes | Required. A record with a blank name is not sent. | Sent. | yes | Q-041 |

Current rule: 03-bcba-requirements.md, BCBA-F-002.

### BCBA-F-003 (03-bcba-requirements.md) · Replaced by D-2026-12-02-22

Old wording (the whole row as it stood before this change):

> | BCBA-F-003 (was B3, BCBA-095; "Employee · LastName"; "Legal Name") | **Last name.** The last name is the BCBA record's own `last_name`. | Decided | D-2026-11-24-07 · 2026-11-24 · Optidge integration team (finding) · the name mapping from `first_name` and `last_name` is built. | BCBA · `last_name` ("Last Name", single-line text, editable on the record); production and sandbox | LastName (`lastName`, core) · no ID · yes | Required. A record with a blank name is not sent. | Sent. | yes | Q-041 |

Current rule: 03-bcba-requirements.md, BCBA-F-003.

### BCBA-F-007 (03-bcba-requirements.md) · Replaced by D-2026-12-02-22

Old wording (the whole row as it stood before this change):

> | BCBA-F-007 (was B9, BCBA-116 to BCBA-120; "Personal Email"; GER-CONTACT "BCBA personal email"; section 5 "Personal Email") | **Personal email.** The CentralReach Personal Email is the BCBA record's own `personal_email`. It is never the `email` value and it is not read from the Contact. | Decided | D-2026-11-23-01 · 2026-11-23 · Zeke · BCBA Personal Email (138069) is read from the BCBA record's own `personal_email`, not from the linked Contact. | BCBA · `personal_email` ("Personal Email (backup only, never emailed)", single-line text, editable on the record); production and sandbox | Personal Email · 138069 · yes (employee metadata, free text) | Sent when filled. | Sent when filled. Blank: BCBA-F-008. | yes | Q-041 |

Current rule: 03-bcba-requirements.md, BCBA-F-007.

### BCBA-F-023 (03-bcba-requirements.md) · Replaced by D-2026-12-02-06 and D-2026-12-02-25

Old wording (the whole row as it stood before this change):

> | BCBA-F-023 (new row; the rule is the old guide's 11/21 note on the Case Mailing Address row) | **A filled value that cannot be converted.** Rule ALL-R-037 (01-rules-all-entities.md) applies to the BCBA unchanged: a filled `employee_phone`, `state_home` or `gender_new` that cannot be converted to the CentralReach format ends the run as `error` and nothing is sent; the reason names the property, never the value. The Case `stateregion` exception (CASE-R-023) does not apply to the BCBA. Date of birth text that cannot be read also ends the run as `error` (ALL-R-038). In practice only `date_of_birth` (free text) and the Contact-synced `employee_phone` can hold such a value. | Decided | D-2026-11-26-26 · 2026-11-26 · Zeke · an unreadable date of birth also ends the run as error (as built); phone, state and gender: D-2026-11-21-03. | BCBA · `employee_phone`, `state_home`, `gender_new` (and `date_of_birth`: ALL-R-038); production and sandbox | PhoneCell, StateProvince, Gender (core) · no ID · yes (PhoneCell and StateProvince: field name not confirmed by a saved read) | `error`, no create. | `error`, nothing sent. | yes |Q-059 |

Current rule: 03-bcba-requirements.md, BCBA-F-023.

### BCBA-F-030 (03-bcba-requirements.md) · Replaced by D-2026-12-02-23

Old wording (the whole row as it stood before this change):

> | BCBA-F-030 (was section 5 "Credentialed with NY Medicaid / Aetna / CO Medicaid / Cigna") | **CentralReach "Credentialed with" fields.** The four free-text employee fields are left empty. Credentialing is sent as labels only (05-labels.md). Whether United Care also wants these fields filled, and with what text, is open. CentralReach has no "Credentialed with Carelon" field. | Open (United Care) | D-2026-11-25-138 · 2026-11-25 · requirements review (live read) · the four fields exist as free-text fields; credentialing goes out as labels. | none | Credentialed with Medicaid NY · 134444; Credentialed with Aetna · 134445; Credentialed with Medicaid CO · 134446; Credentialed with Cigna · 134466 · yes (employee metadata, free text) | Not sent. | Not sent. | yes (not sent). Filling them would be new code. | Q-042 |

Current rule: 03a-bcba-fields-not-mapped.md, BCBA-F-030 (split off from 03-bcba-requirements.md on 2026-12-02).

### 03-bcba-requirements.md, introduction of "BCBA fields not mapped" (now in 03a-bcba-fields-not-mapped.md) · Replaced by D-2026-12-02-23

Old wording (as it stood before this change):

> Each row is a requirement too: the integration must not read or send it. One row is still open: BCBA-F-030 (the "Credentialed with" fields) is not sent as built, and United Care decides whether to fill them (Q-042). BCBA-F-024 (`ucaba_email_address`) is read again from 2026-12-02 and stays here as a pointer to BCBA-F-005.

Current rule: 03a-bcba-fields-not-mapped.md, introduction.

### 08b-reference-hubspot-properties.md, BCBA properties the integration does not read, row `email` · Replaced by D-2026-12-02-05

Old wording (as it stood before this change):

> | `email` | Email | single-line text | production and sandbox | Not read for the primary email from 2026-12-02: the source is `ucaba_email_address` (BCBA-F-005, D-2026-12-02-03). The code reads it until that change is built. |

Current rule: 08b-reference-hubspot-properties.md, same place.

### Corrections after the independent review of 2026-12-02

First-pass wording of 2026-12-02 that the review corrections replaced, kept word for word (review-answers-applied-2026-12-02.md in _review).

#### 08a-reference-ids.md, CentralReach fields 134445, 134446 and 134466, Note (three rows, same sentence) · Replaced by D-2026-12-02-23 (review correction)

Old wording (first-pass wording of 2026-12-02, as it stood before the review correction):

> | 134445 | `Credentialed with Aetna` | employee metadata | one-line text | yes | no | Named in the United Care workbook. Whether the "Credentialed with" fields are filled is open with United Care. Name ends with a space in CentralReach. |

Current rule: 08a-reference-ids.md, same place.

#### BCBA-R-006 (03-bcba-requirements.md) · Replaced by the review correction (D-2026-12-02-05)

Old wording (the whole row as it stood before this change):

> | BCBA-R-006 (new 2026-11-25; replaces the Contact-first test order) | **Record-first create.** The BCBA record is created first, with both `ucaba_email_address` and `email` filled. A HubSpot workflow then creates the associated Contact, and the BCBA's address and phone fill in as read-only syncs from that Contact. The integration reads the BCBA Primary Email from `ucaba_email_address` (BCBA-F-005): a blank or malformed value is the error. `email` stays filled for the HubSpot Contact-creation workflow. The integration reads the BCBA record only; it never reads the Contact for a BCBA. Test records are made the same way, with both emails filled: a synced field is set on the Contact and passes only when it is read back on the BCBA record. | Decided | D-2026-12-02-05 · 2026-12-02 · Zeke · fill in both `ucaba_email_address` and `email`. Primary Email source: D-2026-12-02-03. Record-first create: D-2026-11-25-036. | BCBA · `ucaba_email_address` (primary email, BCBA-F-005) and `email` (filled for the Contact-creation workflow), both editable on the record; production and sandbox. BCBA to Contact association · production `17`, sandbox `191` (unlabeled) | none | `ucaba_email_address` and `email` are on the record before Entered = `Yes`. A blank or malformed `ucaba_email_address` is an error (BCBA-F-005); until that code change is built the integration checks `email`. | Address and phone change on the Contact (BCBA-R-017). | yes; code change needed: BCBA-F-005 |  |

Current rule: 03-bcba-requirements.md, BCBA-R-006.
