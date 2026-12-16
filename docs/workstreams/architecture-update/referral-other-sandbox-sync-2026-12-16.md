# Referral - Other: Guardian to Case sync, sandbox 52311591 (2026-12-16)

Zeke, 2026-12-16: "Create a workflow and set this sync up for me, please, in the sandbox." This replaces the hand steps in `referral-other-sandbox-sync-2026-11-25.md` for the sandbox run. Matrix row CF-43 (C36, UNF-C); run plan C1.

## Summary

One contact-based workflow now copies the Guardian Contact's `other___hear_about_us_` ("Referral - Other") to `referral_other` on every associated Case. It was created through the Automation v4 API, is **ON**, and only reacts to new events on Contacts created after 2026-12-16 18:32 UTC. No existing workflow and no record was changed.

| Item | Value |
|---|---|
| Portal | 52311591, SANDBOX (checked by `/account-info/v3/details` before every call) |
| Workflow | `1954352225`, "CR sandbox - Guardian Referral - Other to Case referral_other (CF-43)" |
| Link | https://app.hubspot.com/workflows/52311591/platform/flow/1954352225/edit |
| Object | Contact (`CONTACT_FLOW`, objectTypeId 0-1) |
| State | `isEnabled: true`, revision 2 (read back by GET 2026-12-16 ~20:36Z) |

## What it does

```
Guardian Contact                                  Case (deal)
other___hear_about_us_  --(workflow 1954352225)-->  referral_other
   ^ trigger 1: text set or changed                   (every Case associated to the Contact)
   ^ trigger 2: text cleared
num_associated_deals    ^ trigger 3: a Case gets associated
```

**Enrolment (event based, re-enrolment ON).** Any one of these "property value changed" events (event `4-655002`):

1. `other___hear_about_us_` changed to a value.
2. `other___hear_about_us_` cleared.
3. `num_associated_deals` changed to a value (HubSpot recounts it when a Case is associated).

**Refinement.** Contact `createdate` is after 2026-12-16 18:32:00 UTC. Contacts made before the cutoff never enrol, whatever happens to them. An event-based workflow has no "enrol existing records" step, so nothing old is backfilled.

**Actions.**

| # | Action | Detail |
|---|---|---|
| 1 | Branch | "Referral - Other is known" goes to 2. "Text blank, referral answer known" (`other___hear_about_us_` unknown AND `how_did_you_hear_about_us_` known) goes to 3. Otherwise nothing happens. |
| 2 | Edit records (0-5), all associated deals (contact to deal, HUBSPOT_DEFINED 4) | `referral_other` = the Contact's `other___hear_about_us_` |
| 3 | Edit records (0-5), all associated deals | `referral_other` = blank (clear) |

## Why this design

- **Both timings in one workflow.** W1 creates the Guardian first, then the Case, then associates them (`create-test-records.mjs:884-891`, `SET_CREATE_ORDER`). At the Guardian create there is no Case to copy to. The association changes the Contact's `num_associated_deals` (11-25 evidence: Guardian 265597373203 shows `num_associated_deals` = 1, source CALCULATED, 4 seconds after its create). Trigger 3 catches that moment. Triggers 1 and 2 catch later Guardian edits.
- **The copy pushes from the Contact.** The v4 edit-record action can write the enrolled record's value onto associated records directly. A deal-based workflow would have to pull from the Contact through a data-panel fetch and could not see a later Guardian edit. So the Contact is the source of truth and the Case gets a copy.
- **The clear is a separate action.** HubSpot does not promise that copying a blank source clears the target. So a blank text clears `referral_other` explicitly. Only a Contact with a "How did you hear about us" answer clears it, so an employee Contact associated to a Case can never wipe the Guardian's text.
- **Copying the text when the option is not Other is harmless.** `optionOrOtherText` (`src/mappings/client/buildClientMetadata.mjs:74-83`) sends the text only when `referral_source` is Other.
- **The scripts still never write the Case property (CK-25).** The workflow writes it, so its property history shows a workflow source, not the integration.

This is a workflow copy, not a native HubSpot "property sync" property. It is the sandbox build Zeke asked for on 12/16. Production still needs its own decision (BUILD-PLAN 9.6).

## How the run proves it

| Leg | Records | What happens | Expected |
|---|---|---|---|
| W1 (Round 1 create) | CO-W, NJ-W Guardians and Cases | Guardian made with `Other` + text. Enrols on trigger 1 (no Case yet, so nothing is written). Case associated, then enrols on trigger 3 and copies the text. | Case `referral_other` = `AzT 11 referral other` (CO-W) / `AzT 6 referral other` (NJ-W). Read at W3. |
| W2 `E3-ENTER-W` | CO-W, NJ-W Cases | The CentralReach create reads the Case. | Meta 126222 = the text (CF-43 R1 CO, NJ). |
| W1 | NY-W | Guardian referral blank. Nothing is copied. | 126222 blank (CF-43 R1 NY). |
| W1 | NJ-B | Guardian `Other` with a blank text. Branch 2 clears a value that is already blank. | No change. No CF-43 column. |
| E4-U1W (Round 2) | CO-W, NJ-W | The text gets ` U1` and the option changes. The workflow copies the new text. | 126222 = the new option (text ignored because the option is not Other). |
| W15 `E7-UNFC` | NY-W Guardian | Text set to `AzT 13 referral other UNF` (option already `Other` from E4-U1W). Trigger 1 copies it. | Case `referral_other` = the new text; 126222 = the new text (CF-43 NY R2). **See risk 1.** |
| W15 `E7-UNFC-RESTORE` | NY-W Guardian | Text cleared. Trigger 2, branch 2 clears the Case. | Case `referral_other` blank; 126222 = `Other`. |

## Probe result (2026-12-16, before W1)

A live probe in sandbox 52311591 (portal and SANDBOX type checked before every call) answered risk 2 and risk 3 before W1. The probe mirrored `createSet`: Guardian created first, then the Case (`pipeline` default, `dealstage` 1348616086 pendingIaAuth as CO-W, `sandbox_test_field` true, nothing Entered, so nothing went to CentralReach), then `PUT /crm/v4/objects/0-3/{case}/associations/0-1/{guardian}` with HUBSPOT_DEFINED 3 (`P.ASSOC.parentGuardian`).

| Path | Records | Event (UTC) | Case `referral_other` written (UTC) | Settle | Result |
|---|---|---|---|---|---|
| Create (W1 order) | Guardian 270866047380 (created 20:43:56, `Other` + `Probe referral text 1`), Case 70012000044 | Associated 20:44:12; `num_associated_deals` 0 to 1 at 20:44:13 | 20:44:21, source AUTOMATION_PLATFORM, enrolment 3063104475189 | 9 s | **PASS** (still set at the 5-minute read, 20:49:26) |
| Trigger 3 alone | Same Guardian, second Case 70019347755 | Associated 20:44:47; `num_associated_deals` 1 to 2 at 20:44:49 | 20:45:25, new enrolment 3063104481351 | 38 s | **PASS** |
| Edit | Same Guardian, both Cases | Guardian text PATCHed to `Probe referral text 2` at 20:49:53 | 20:50:26 on both Cases, enrolment 3063104539008 | 33 s | **PASS** (read at 20:54:56) |

**What it proves.**

- **Trigger 3 fires on the rollup.** The second Case was associated after the create enrolment had already run, and the Guardian's text did not change. The only event was `num_associated_deals` going from 1 to 2, and it started a new enrolment that copied the text. So a calculated rollup change does enrol the Contact. In the first Case's create, the copy may have come from trigger 1 or trigger 3; either way W1 gets the value.
- **Risk 3 is closed.** The probe Guardian was created at 20:43Z on 12/16 and enrolled, so the create-date filter is read with its time (18:32 UTC), not as "after the whole of 12/16".
- **No workflow change was needed.** The fallback deal-based workflow was not built.
- The legacy v2 enrolment read (`GET /automation/v2/workflows/enrollments/contacts/{id}`) returned an empty list; it shows only current enrolments, so it was not used as evidence. The `referral_other` property history (enrolment ID, AUTOMATION_PLATFORM source) is the evidence. No other workflow in the 12/16 flow dump (831 flows) mentions `referral_other`.

**Clean-up.** Case 70012000044, Case 70019347755 and Guardian 270866047380 were archived at 20:55:05 to 20:55:07Z (Zeke allowed archiving sandbox records 12/16); each GET then returned 404.

**Settle time.** HubSpot says event triggers can take a few minutes to process. The copy runs at once after enrolment (no delay action). The run's 5-minute wait after each edit, with rechecks up to 20 minutes, covers it. For W1, the W1 read-back after 60 seconds may still show `referral_other` blank. That is not a failure. The CentralReach create happens later, at W2.

## Risks and assumptions

1. **Closed by Zeke 12/16 (C3 complete: "The workflows are set up to catch any updated field down the object."); no change to 1931927833.** Original note: The Case refresh workflow "CR - Case Ongoing Refresh" `1931927833` does not trigger on `referral_other`. I read its definition on 12/16 (last updated 2026-12-04, 142 trigger branches). `referral_source` is there; `referral_other` is not. So the workflow fills the Case, but no webhook is sent for a text-only Guardian edit. The only other route is the intake poller, if it picks up the Case change. **Fix: before W15, Zeke adds `referral_other` to 1931927833.** Use the same pair of branches the other properties use: property changed, value known, and value unknown. I was not allowed to change an existing workflow. This was already listed as O-70 (b) and E2E-READINESS 7.2.
2. **Trigger 3 is a calculated property. Resolved by the 12/16 probe: it fires (see Probe result).** `num_associated_deals` is a HubSpot rollup. The API accepted it as a property-change trigger, and its property history records each change. HubSpot does not document whether rollup changes fire workflow events; the probe showed they do in this sandbox. Still check at W3 as a run step: if the CO-W / NJ-W Case `referral_other` is blank after 20 minutes, open the workflow's history in HubSpot to see whether the Guardian enrolled when the Case was associated. If it did not, the fallback is to re-save the Guardian's text after the association, which fires trigger 1. That is a record write and needs Zeke's yes.
3. **The cutoff filter's time. Resolved by the 12/16 probe:** a Guardian created at 20:43Z on 12/16 enrolled, so the time is honoured. The refinement stores 18:32 UTC on 2026-12-16. HubSpot's own list example uses the hour and minute fields for "is after". If HubSpot read the filter as a date only (after the whole of 12/16), today's Guardians would not enrol. Check in HubSpot: the trigger card should read "Create date is after 12/16/2026 1:32 PM" (Eastern time), or the same moment shown another way.
4. **Leftover Guardian from the stopped W1.** Contact 270731649111 (19:36Z) is after the cutoff, so it can enrol. It has no Case, so nothing is written unless a Case gets associated with it.
5. **Every associated Case gets the copy.** A Guardian with several Cases copies the text to all of them. That matches the meaning of the field. A Case created before the cutoff and associated to a new Guardian would also be written. The run does not do that.
6. **Enrolment needs the Guardian `how_did_you_hear_about_us_` only for the clear.** NY-W is `Other` from E4-U1W onwards (R14), so the E7-UNFC-RESTORE clear runs.

## Validation steps

1. In HubSpot, open workflow 1954352225 and confirm it is ON with the three triggers and the create-date filter (risk 3).
2. At W3, read the CO-W and NJ-W Case `referral_other` (`--e2e-status`) and check its history source is the workflow.
3. At W15, `CHK E7-UNFC` reads 126222. At the restore, the Case `referral_other` should be blank.

## Change log

- 2026-12-16 20:34Z: created 1954352225 (ON, revision 1, default branch = clear).
- 2026-12-16 ~20:36Z: revision 2, the clear limited to Contacts with a "How did you hear about us" answer; Contacts without one change nothing. Read back by GET.
- 2026-12-16 20:43Z to 20:55Z: live probe (Guardian 270866047380, Cases 70012000044 and 70019347755). Create path PASS (9 s), trigger 3 alone PASS (38 s), edit path PASS (33 s). Risks 2 and 3 closed. No workflow created or changed. Probe records archived.
