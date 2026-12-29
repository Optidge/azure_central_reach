# One-way launch: requirements (2026-12-29)

HubSpot to CentralReach, new records only. The fields themselves are in the requirements matrix.

## Create

| Object | Create trigger |
|---|---|
| Case | At Intake Complete (stage `1213733979`), or has been |
| BCBA | `ucaba_email_address` holds a valid United Care email |
| BT/RBT | `checkpoints__hiring` holds "1. Cleared to be Assigned" and a final confirmed start date is filled |

- Every create also needs `exist_in_central_reach` = false. True or blank: nothing is created.
- In the sandbox every record also needs `sandbox_test_field` = true.
- Both boxes work only with the app setting `SYNC_UPDATE_GATE_PROPERTY` = `eligible_for_cr_integration_update`. Production refuses to run without it.
- HubSpot workflows start the creates. In production the hourly check and the daily sweep start none.
- HubSpot's record ID is the External System ID. If the client confirms the Workday ID instead, the app setting `EMPLOYEE_EXTERNAL_SYSTEM_ID` = `workday_id` switches it for new employees.

## Contact form of a new employee, from the work location (`location`)

| | New York | Colorado | New Jersey |
|---|---|---|---|
| BT/RBT | CentralReach Integration Behavior Technician NY | CentralReach Integration RBT CO | CentralReach Integration RBT NJ |
| BCBA | CentralReach Integration BCBA NY | CentralReach Integration BCBA CO | CentralReach Integration BCBA NY |

- The New Jersey BCBA form is to be confirmed for production.
- Only the work location counts, never the home state or the Contact's state.
- No location, or several states: the create waits (status `waiting`) until exactly one state is selected. More states can be added after the create.

## Update

- Needs a CentralReach ID, `exist_in_central_reach` = true and `eligible_for_cr_integration_update` = true.
- A retry of an unfinished create does not wait for the exist box.
- A record found in CentralReach that the integration did not create gets its ID and link in HubSpot. It is not updated until the eligible box is ticked.

## What the integration writes to HubSpot

- The CentralReach ID and link, the sync status fields, `entered_in_centralreach` on a new employee, and `eligible_for_cr_integration_update` = true, only after its own create and in the same write as the ID.
- It never writes `exist_in_central_reach`. HubSpot workflows do.

## Field rules changed on 2026-12-28 and 2026-12-29

- Total Assigned Hours (134331): the BT 2 hours count only when `primary_bt_2__record_id__for_automation` is filled and the Case is not at "Ongoing-2nd BT Needed" or "Paused".
- Workday ID (148668): sent only when it is 7 digits starting with 1 or 2. Anything else is not sent.
- A field cleared in HubSpot is cleared in CentralReach with an empty (null) value. A clear that CentralReach refuses is an error.
- Client and employee primary email: CentralReach's API cannot change it after the create. A difference is logged as a warning, and staff change it by hand.

## Employee status

- `entered_in_centralreach` = "No- Made Inactive" sets the employee Inactive; "Yes" sets it Active again.
- For a BCBA only that field counts: `BCBA_INACTIVE_SIGNAL_DEACTIVATE` = `false` (also the default).
