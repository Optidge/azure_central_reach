# Reference: HubSpot stored option values and API rules

> Index: 00-start-here.md. Current as of 2026-12-02 (latest decision D-2026-12-02-25).

Lookup tables for the values HubSpot stores behind its dropdowns and checkboxes, where they differ from what staff see and where the two portals differ, followed by the HubSpot API rules as a numbered list. The properties themselves are listed in 08b-reference-hubspot-properties.md; object, stage, association and CentralReach IDs are in 08a-reference-ids.md.

Source for the option values: read-only reads of the property definitions of production (50317927) and the sandbox (52311591) on 2026-11-25. No record was read.

## Dropdown options whose stored value differs from the label

The API and the workflows use the stored value, never the label (API rule 3). Every other option on the properties in this guide stores exactly what it shows.

| Object | Property | Label shown to staff and the value the API stores | Portals |
|---|---|---|---|
| Case | `case_status` | "Active" stores `Warm`; "Inactive" stores `Cold` | production and sandbox |
| Case | `enter_in_central_reach` | "Yes- Completed" stores `Yes`. The other options (IEP's & Evals, CDE, Insurance Card(s), Payment Plan) store what they show. | production and sandbox |
| Case | `n1_what_type_of_insurance` | "Medicaid FFS - NY" stores `Medicaid FFS`; "Medicaid - CO" stores `Medicaid FFS - CO` | production and sandbox |
| Case | `n2_what_type_of_insurance` | "Medicaid FFS - NY" stores `Medicaid FFS` | production and sandbox |
| Case | `phi_diagnosis` | "Yes-F84.0" stores `Yes` | read in the sandbox; not readable in production (sensitive) |
| Case | `allergies` | "Yes" stores `Confirmed`; "No" stores `Denial` | production and sandbox |
| Case | `maladaptive_behaviors__parentguardian` | "Aggression-Uses Physical Force on Themselves or Others" stores `Aggression`; "Self-Injurious-Hurts Themselves On Purpose Repeatedly" stores `Self-Injury`; "Tantrums/Meltdowns-Emotional Outburst with Crying/Screaming" stores `Tantrums/Meltdowns`; "Property Destruction-Breaks, Throws, or Damages Items" stores `Property Destruction`; "Elopement Risk-Wanders/Leaves Room or Area Without Permission" stores `Elopement`; "Mouthing Non Food Items-Frequently Puts Objects In Mouth" stores `Mouthing Non Food Itemsth`; "Repetitive Behaviors-Repeats The Same Movements, Sounds, Or Actions" stores `Repetitive Behaviors`. An eighth option, "Other", stores `Other`. | production and sandbox |
| Case | `service__stateregion_2` | The 2-letter state code is shown; the full state name is stored ("NY" stores `New York`) | production and sandbox |
| Case | `coordinator_export_status` | "Refreshing" stores `refreshing`; "Ready" stores `ready`; "No owner" stores `no_owner`; "Missing directory match" stores `missing_match`; "Duplicate directory match" stores `duplicate_match`; "Inactive owner or directory entry" stores `inactive`; "Incomplete directory entry" stores `incomplete`; "Error" stores `error` | sandbox only, to be deployed to production (same options on the BCBA) |
| Case | `updated_by_integration` | "Yes" stores `true`; "No" stores `false` (a Yes / No checkbox list on the Case) | production and sandbox |
| Case, BCBA, BT/RBT | `centralreach_creates_only`, `centralreach_updates_only`, `sandbox_test_field` | "True" stores `true`; "False" stores `false` | sandbox only |
| Case, BCBA, BT/RBT, Contact | `test_record` | "Yes" stores `true`; "No" stores `false` | production and sandbox |
| BCBA | `ny_medicaid__status` | "Credentialed" stores `Credentialing` | production and sandbox |
| BCBA | `lba_licensure__ny` | "Will Apply" stores `No` | production and sandbox |
| BCBA | `nj_insurance_labels` | Production: "Aetna-NJ" stores `Aetna`; "Cigna-NJ" stores `Cigna`. Sandbox: "Aetna-NJ" stores `Aetna-NJ`; "Cigna-NJ" stores `Cigna-NJ`. `MCD-NJ` and `Horizon-NJ` store what they show in both. | differs by portal |
| BCBA | `bcba_in_cr_checklist` | "External System ID (Workday)" stores `External System ID` | production and sandbox |
| BCBA | `state_home` | The 2-letter state code is shown; the full state name is stored ("NY" stores `New York`) | production and sandbox |
| BCBA | `hiring_checkpoints` | "HR & Workday Completed" stores `Payroll Docs Completed`. Read by a production workflow, not by the integration. | production and sandbox |
| BT/RBT | `entered_in_centralreach` | "Yes - Active" stores `Yes`. `Yes - Generic` and `No- Made Inactive` store what they show. | production and sandbox |
| BT/RBT | `btrbt_in_cr_checklist` | "External System ID (Workday)" stores `External System ID` | production and sandbox |
| BT/RBT | `entered_in_workday` | "Yes- Active" stores `true`; "No- Inactive" stores `false` | production and sandbox |
| BT/RBT | `state_home` | The 2-letter state code is shown; the full state name is stored ("NY" stores `New York`) | production and sandbox |
| Contact | `state_dropdown` | The 2-letter state code is shown; the full state name is stored ("NY" stores `New York`) | production and sandbox |

Gender is stored in three ways, with the label equal to the stored value each time: the Case `phi_gender` stores `male` and `female` (sandbox read); the BT/RBT `gender` and the Contact `gender_employee` store `male` and `female` in lower case; the BCBA `gender_new` stores `Male` and `Female`.

### NJ insurance labels: production and sandbox store different values

`nj_insurance_labels` shows the options Aetna-NJ and Cigna-NJ in both portals, but production stores `Aetna` and `Cigna` and the sandbox stores `Aetna-NJ` and `Cigna-NJ`. All four stored values send the stateless CentralReach label: `Aetna` and `Aetna-NJ` send Aetna (1107649); `Cigna` and `Cigna-NJ` send Cigna (1107650). This mapping is built and unit-tested, not deployed. The properties `nj_aetna__status` and `nj_cigna__status` exist in production only and are not read. Before the sandbox configuration is deployed to production, check the records and the label workflow that use production's stored values, so the sandbox option values do not replace them unchecked.

## Option lists the rules depend on

Stored values, the same in production and in the sandbox unless the row says otherwise (live read 2026-11-25).

| Object | Property | Stored options |
|---|---|---|
| Case | `location` | `New York`, `New Jersey`, `Colorado` |
| Case | `specific_home_location` | `Child's House`, `Other Location`, `More Than One Location` |
| Case | `staffing_status` | `Hot Lead`, `Warm Lead`, `Cold Lead`, `Processing Leads`, `Pending 97151 Services`, `97151 Services`, `Pending 97153 Services`, `Starting 97153 Services`, `X 97153`, `Staffed 97153` |
| Case | `insurance_primary` | `Medicaid FFS`, `Aetna`, `Cigna`, `Other`, `UHC`, `Anthem BCBS`, and the nine Carelon options: `Beacon-Carelon`, `NY State Empire-Carelon`, `Emblem non HMO-Carelon`, `Emblem HMO-Carelon`, `Unicare Commercial-Carelon`, `Providence-Carelon`, `Anthem NY Commercial-Carelon`, `Child Health Plan-Carelon`, `Independence Health Association-Carelon` |
| Case | `insurance_2` | The same list as `insurance_primary` without `UHC` and `Anthem BCBS` |
| Case | `n1_what_type_of_insurance` | `Medicaid FFS`, `Medicaid FFS - NJ`, `Medicaid FFS - CO`, `Commercial Enrolled`, `Commercial OON`, `Unsure` |
| Case | `initial_auth_tracks` | `No Prior Authorization Required`, `Prior Authorization Required` |
| Case | `severity_level_clinical` | `Level 1`, `Level 2`, `Level 3` |
| Case | `referral_source` | `Denver Health-Co`, `Superior Psychological Services-CO`, `Salud Family Health Center-CO`, `Family/friend`, `Google`, `Facebook`, `Care manager`, `School`, `Insurance provider`, `Other`; four more options are hidden in HubSpot: `Americare`, `Bassy-Americare`, `McCarthon Center`, `JemCare` |
| Case | `phi_diagnosis` | `Yes`, `No`, `Unsure`, `Other`; one more option is hidden: `Yes- Down's Syndrome` (sandbox read) |
| BCBA, BT/RBT | `location` (Work State(s)) | `New York`, `New Jersey`, `Colorado`, `New Mexico`, `Virginia` |
| BCBA | `assign_states` | `Assign NY`, `Assign NJ`, `Assign CO` |
| BCBA | `lba_licensure__ny` | `Yes`, `In Process`, `No`, `Grad Permit` |
| BCBA | `ny_insurance_labels` | `MCD FFS-NY`, `Aetna-NY`, `Cigna-NY`, `Carelon-NY` |
| BCBA | `co_insurance_labels` | `MCD-CO`, `Aetna-CO`, `Carelon-CO`, `Cigna-CO` |
| BCBA | `nj_insurance_labels` | Production: `MCD-NJ`, `Horizon-NJ`, `Aetna`, `Cigna`. Sandbox: `MCD-NJ`, `Horizon-NJ`, `Aetna-NJ`, `Cigna-NJ` |
| BCBA | `work_status` | `Salaried`, `Hourly` |
| BCBA | `cr_billing_hold_label` | `Yes`, `No` |
| BCBA | `entered_in_centralreach` | `Yes` (the only option) |
| BCBA | `bcba_in_cr_checklist` | `NPI`, `External System ID`, `Billing Hold NY Medicaid Label` |
| BCBA | `ny_medicaid__status` | `Ready for Enrollment`, `New Enrollment`, `Affiliation`, `Application in Process`, `Credentialing` |
| BT/RBT | `bt_rbt_type` | `RBT`, `BT`; a third option, `BT to RBT`, is hidden in HubSpot and still set by a production workflow |
| BT/RBT | `entered_in_centralreach` | `Yes`, `Yes - Generic`, `No- Made Inactive` |
| BT/RBT | `btrbt_in_cr_checklist` | `External System ID`, `Medicaid ID Claim Settings` |
| Contact | `contact_category` | `Parent/Guardian`, `BT/RBT`, `BCBA`, `Not a Lead`, `Grad Permit`, `Applicant`, `Team Member`, `Billing Partner` |
| Contact | `location` | `New York`, `New Jersey`, `Colorado` |

## HubSpot API rules

Technical rules for every read and write against HubSpot. Each rule is the current rule only; how it was reached is in the decision log (piece 07).

1. **The integration uses its own private app token.** United Care's 500+ workflows share one token and already come close to HubSpot's limit of 190 requests per 10 seconds. A separate app keeps the sync and the workflows from throttling each other and gives the integration its own call log.
2. **The child's identity fields are in HubSpot's sensitive-data tier.** Child first name `phi_first_name__cloned_`, last name `phi_last_name`, gender `phi_gender`, date of birth `phi_date_of_birth`, the mapped insurance IDs `insurance_id_1` and `insurance_id_2`, policy holder date of birth `phi__policy_holder_dob` and diagnosis `phi_diagnosis` only come back if the app has the sensitive-data scope for deals (`crm.objects.deals.sensitive.read`, plus `.write` if they are ever written). Without the scope they are silently missing from the response. A sensitive-data request without the scope can also return 403; a failed or unauthorized read is never treated as a blank value and never clears CentralReach.
3. **Send internal option values, not labels.** Several dropdowns store a value that differs from what staff see. The table "Dropdown options whose stored value differs from the label" above lists every one on the properties in this guide.
4. **Many fields are read-only to the API.** Calculated and synced fields reject writes, and the whole PATCH fails. On the Case: `location`, the staff name fields (`supervising_bcba_name`, `current_primary_bt`, `current_primary_bt_2`), `referral_source`, the total-hours fields and the Guardian sync properties. On the BCBA and the BT/RBT: the home address, home city, state and postal code, the phone and the BT/RBT gender mirror the linked Contact. The integration reads these and never writes them.
5. **Staffing is associations, not fields.** Who the Supervising BCBA or Primary BT 1 is lives on the Case to BCBA and Case to BT/RBT associations. Read them with the v4 associations API, `GET /crm/v4/objects/deals/{caseId}/associations/{toObjectType}`, and filter on `associationTypes[].typeId`. Each labeled association also carries a plain unlabeled one; ignore those. The type IDs are in 08a-reference-ids.md.
6. **The Care Coordinator is read from workflow-kept properties, not from the record owner.** The integration reads `care_coordinator_first_name`, `care_coordinator_last_name`, `care_coordinator_email` and `coordinator_export_status` on the Case and on the BCBA. HubSpot workflows fill them from the record owner. The integration does not read `hubspot_owner_id` and does not call the owners API, so the scope `crm.objects.owners.read` is not needed by the integration.
7. **One property has a typo in its internal name.** The end date of the ongoing auth period is `ongoing_autrh_period_end_date`.
8. **Ignore the "F" twins.** Properties ending in `_f` (for example `ongoing_auth_period_start_date_f`) are the upcoming-auth copies staff fill before a new auth starts. The plain property is the one mapped.
9. **Date properties** come back as `YYYY-MM-DD` and must be written as midnight UTC.
10. **HIPAA rule on outbound messages.** United Care never puts a child's full name in an email or message; staff use Case Initials, `case_initials`. This matters only if something sends notifications. Sync status and error text name the property, never the value.
11. **A missing property breaks the whole write.** If the integration writes to a property that is later renamed or archived, HubSpot rejects the entire call. The properties the integration writes are listed in 08b-reference-hubspot-properties.md so they are protected in clean-ups.
12. **Archived "Prior" fields are not mapped.** The 34 "Prior" fields United Care archived on 2026-11-03 are not in the map and need no action.
13. **Only v3 and v4 API paths are used.** No HubSpot v1 or v2 path remains in the integration code or its scripts (code read 2026-11-25). HubSpot stops supporting the old versions in September 2027.
