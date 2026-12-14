# Sandbox Team Member record for the second sandbox user (2026-11-25)

Run sheet row G0-11, for test B11-2 / E9.6 (BCBA owner changes to 28317035, so the Care Coordinator values change). Done by a background worker through the HubSpot connector. Portal confirmed as sandbox 52311591 before any write. No production access.

## Was it needed

Yes. The BCBA and Case coordinator workflows (1932723082, 1933886108) match the record owner to a Team Member record on `hubspot_user` and fill `care_coordinator_first_name`, `care_coordinator_last_name`, `care_coordinator_email` and `coordinator_export_status`. The integration reads only those four (`src/mappings/shared/careCoordinator.mjs`). Before this change, owner 28317035 had no Team Member record, so a BCBA moved to that owner would have ended at `missing_match` and not `ready`.

Owner 28317035 exists in the sandbox, is active, and matches the email Zeke gave.

## What was created

| Item | Value |
|---|---|
| Object | Team Members `p52311591_team_members` (`2-72890324`) |
| New record ID | **67339527758** |
| Properties filled | `hubspot_user` (28317035), `hubspot_owner_id` (28317035), `first_name`, `last_name`, `display_name`, `email`, `active` (true), `role` (care_coordinator) |
| Left blank (also blank on the existing record) | `office_extension`, `texting_number` |

It has the same shape as the existing record 67210242697 (owner 161391908): the same set of filled properties and the same role. The name and email values are **test-safe**, as G0-11 and `E2E-READINESS-STEPS-2026-11-25.md` step 8 require: an "Azure Test" name and an `example.com` email, not the user's real details. These values are written to CentralReach test records and the round files. They differ from 67210242697 on all three lines, so B11-2 can see the value change.

Nothing else was created or changed: no workflow, no property, no association, and no Case, BCBA, BT/RBT or Contact record.

## Not changed

- Owner 167266469 still has **no** Team Member record, so U-49 and B11-4 still get `missing_match`.
- The Team Member object now holds 2 records: 67210242697 (161391908) and 67339527758 (28317035).

## Does the create start an integration webhook?

Not as far as the repo shows. The webhook workflows are on Case, BCBA and BT/RBT. The coordinator workflows start when `hubspot_owner_id` changes on the Case or BCBA (step 7.6), and no repo document lists a workflow on `2-72890324`. **Limit:** the connector cannot read workflows, so this was not checked live. The record did not change any Case or BCBA, so it cannot set off their webhooks by itself. The change shows up only when a BCBA or Case owner is set to 28317035 (E9.6).

## How to check

1. Open `https://app.hubspot.com/contacts/52311591/record/2-72890324/67339527758`. HubSpot User should be the second sandbox user, with Active = Yes and the three name and email fields filled.
2. In E9.6, change a test BCBA's owner to 28317035. Expect `coordinator_export_status` = `ready` and the three coordinator fields to hold this record's values.
